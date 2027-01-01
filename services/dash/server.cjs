'use strict';
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {createHash,timingSafeEqual}=require('node:crypto');
const {database}=require('./db.cjs');
const {accounts,cookie,setCookie}=require('./accounts.cjs');
const {storage}=require('./domain/juego.cjs');
const {rewards}=require('./domain/rewards.cjs');
const {check,fields,hash,token,isToken}=require('./domain/reglas.cjs');
const {version:rules}=require('./game/src/economia.js');

async function readJson(req) {
  check(/^application\/json(?:;\s*charset=utf-8)?$/i.test(req.headers['content-type']||''),415,'Se requiere JSON.');
  check(!req.headers['content-encoding'],415);
  let length=0;const parts=[];
  for await(const part of req){length+=part.length;check(length<=262144,413);parts.push(part);}
  let body;
  try{body=JSON.parse(Buffer.concat(parts).toString('utf8'));}catch{check(false,400,'JSON no válido.');}
  check(body&&typeof body==='object'&&!Array.isArray(body),400);return body;
}
const equal=(a,b)=>timingSafeEqual(Buffer.from(hash(a)),Buffer.from(hash(b)));
function createApp(config,{db=database(config.databaseUrl)}={}) {
  const acc=accounts(db,config),prizes=rewards(db),game=storage(db,prizes,Date.now,config.nonceSecret);
  const panel=require('./panel.cjs').makePanel(db,game,prizes);
  const reconcile=require('./reconcile.cjs').reconciler(db,config,prizes.audit);
  const reconciliation=setInterval(reconcile,300000);reconciliation.unref();
  const root=path.join(__dirname,'game/web/dash');
  const shell=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const inline=[...shell.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>"'sha256-"+createHash('sha256').update(m[1].replace(/\r\n/g,'\n')).digest('base64')+"'");
  const buckets=new Map();
  function limit(key,cap) {
    const now=Date.now();let b=buckets.get(key);
    if(!b||b.until<=now){b={until:now+60000,n:0};buckets.set(key,b);}
    check(++b.n<=cap,429,'Demasiadas solicitudes; espera un minuto.');
  }
  const cleanup=setInterval(()=>{
    for(const [key,b] of buckets)if(b.until<=Date.now())buckets.delete(key);
    db.query('DELETE FROM sessions WHERE expires<$1',[Date.now()]).catch(()=>{});
    db.query('DELETE FROM login_attempts WHERE expires<$1',[Date.now()]).catch(()=>{});
    db.query('DELETE FROM panel_sessions WHERE expires<$1',[Date.now()]).catch(()=>{});
  },60000);cleanup.unref();
  const send=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
  const go=(res,where)=>{res.writeHead(303,{Location:where});res.end();};
  const stateName=config.secure?'__Host-dashLogin':'dashLogin';
  const server=http.createServer({maxHeaderSize:12288,requestTimeout:15000,headersTimeout:10000},async(req,res)=>{
    res.setHeader('Cache-Control','no-store, private');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('DLA-API-Version','2.0');
    res.setHeader('Content-Security-Policy',`default-src 'none'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' ${inline.join(' ')}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; media-src 'self' blob:; worker-src 'self'`);
    try{
      const url=new URL(req.url,config.origin),name=url.pathname;
      if(name==='/healthz'){
        check(req.method==='GET',405);
        await db.query('SELECT 1');return send(res,200,{ok:true,service:'dla-dash'});
      }
      check(req.headers.host===new URL(config.origin).host,403,'Host no válido.');
      if(name.startsWith('/internal/')){
        check(req.method==='POST',405);
        check(equal(req.headers.authorization||'','Bearer '+config.bridgeSecret),401);
        const b=await readJson(req);
        const result=await db.tx(async()=>{
          if(name==='/internal/status'){
            fields(b,[]);
            return {settings:(await db.query('SELECT * FROM game_settings WHERE id=1')).rows[0],
              counts:(await db.query(`SELECT (SELECT count(*) FROM players WHERE guest=0) AS players,
                (SELECT count(*) FROM runs WHERE status='done') AS runs,
                (SELECT count(*) FROM runs WHERE status='active') AS active`)).rows[0],
              players:(await db.query(`SELECT i.account_uid AS id,i.subject,i.blocked,i.dla_disabled AS "dlaDisabled",p.rev,
                p.profile::jsonb->>'alias' AS alias,p.profile::jsonb->>'coins' AS coins,p.updated
                FROM identities i JOIN players p ON p.uid=i.uid ORDER BY p.updated DESC LIMIT 50`)).rows,
              audit:(await db.query('SELECT at,actor,event,details FROM audit ORDER BY id DESC LIMIT 30')).rows};
          }
          if(name==='/internal/settings'){
            fields(b,['revision','rankingEnabled','maintenance','message','actor']);
            check(Number.isInteger(b.revision)&&typeof b.rankingEnabled==='boolean'&&typeof b.maintenance==='boolean'
              &&typeof b.message==='string'&&b.message.length<=300&&typeof b.actor==='string');
            const r=await db.query(`UPDATE game_settings SET revision=revision+1,ranking_enabled=$1,maintenance=$2,message=$3,updated_at=$4
              WHERE id=1 AND revision=$5 RETURNING *`,[b.rankingEnabled,b.maintenance,b.message,Date.now(),b.revision]);
            check(r.rowCount===1,409,'La configuración cambió. Recarga antes de guardar.');
            await prizes.audit(b.actor,'configuracion.actualizada',b);return r.rows[0];
          }
          if(name==='/internal/account'){
            fields(b,['subject','blocked','actor']);
            check(typeof b.subject==='string'&&b.subject.length<=128&&typeof b.blocked==='boolean'&&typeof b.actor==='string');
            await db.query('UPDATE identities SET blocked=$1 WHERE subject=$2',[b.blocked,b.subject]);
            if(b.blocked)await db.query('DELETE FROM sessions WHERE subject=$1',[b.subject]);
            await prizes.audit(b.actor,'cuenta.acceso',{subject:b.subject,blocked:b.blocked});return {ok:true};
          }
          check(false,404);
        });
        return send(res,200,result);
      }
      if(name==='/auth/start'){
        check(req.method==='POST',405);
        check(req.headers.origin===config.origin,403,'Origen no válido.');
        check(!req.headers['sec-fetch-site']||req.headers['sec-fetch-site']==='same-origin',403,'Origen no válido.');
        const b=await readJson(req);fields(b,[]);limit('credential-start',60);
        const state=token(),verifier=token();
        await db.query('INSERT INTO login_attempts(state_hash,verifier,expires,purpose) VALUES($1,$2,$3,$4)',[hash(state),verifier,Date.now()+600000,'player']);
        setCookie(res,stateName,state,600,config.secure);
        return send(res,200,{state,challenge:createHash('sha256').update(verifier).digest('base64url'),dlaOrigin:config.dlaOrigin});
      }
      if(name==='/auth/credentials'){
        check(req.method==='POST',405);
        check(req.headers.origin===config.origin,403,'Origen no válido.');
        check(!req.headers['sec-fetch-site']||req.headers['sec-fetch-site']==='same-origin',403,'Origen no válido.');
        const b=await readJson(req),register=b.mode==='register';
        fields(b,register?['mode','email','password','name','state','challenge']:['mode','email','password','state','challenge']);
        check((b.mode==='login'||register)&&typeof b.email==='string'&&typeof b.password==='string'&&isToken(b.state)&&isToken(b.challenge),400,'Datos de acceso no válidos.');
        const email=b.email.trim();
        check(email.length>0&&email.length<=254&&b.password.length>0&&b.password.length<=1024,400,'Revisa el email y la contraseña.');
        if(register)check(typeof b.name==='string'&&b.name.trim().length<=120,400,'El nombre no es válido.');
        limit('credential:'+hash(email.toLowerCase()),register?5:10);
        let response;
        try{response=await fetch(new URL('/api/dash/credentials',config.dlaOrigin),{method:'POST',redirect:'error',cache:'no-store',
          headers:{'Content-Type':'application/json',Authorization:'Bearer '+config.bridgeSecret},
          body:JSON.stringify({...b,email,...(register?{name:b.name.trim()}: {})}),signal:AbortSignal.timeout(10000)});}catch{
          return send(res,503,{error:'DLA no está disponible. Vuelve a intentarlo.'});
        }
        const result=await response.json().catch(()=>null);
        if(!response.ok){
          if(response.status===401)return send(res,401,{error:'Email o contraseña incorrectos.'});
          if(response.status===403)return send(res,403,{error:'La cuenta DLA está inactiva.'});
          if(register&&response.status===409)return send(res,409,{error:'El email ya está registrado en DLA.'});
          if(response.status===429)return send(res,429,{error:'Demasiados intentos. Espera un minuto.'});
          return send(res,503,{error:'DLA no pudo validar la cuenta. Inténtalo de nuevo.'});
        }
        check(isToken(result?.code)&&result.state===b.state,502,'DLA devolvió un código no válido.');
        return send(res,200,{code:result.code,state:result.state});
      }
      if(name==='/auth/login'||name==='/auth/admin/login'){
        check(req.method==='GET',405);limit('login',60);
        const purpose=name==='/auth/admin/login'?'admin':'player';
        const state=token(),verifier=token();
        await db.query('INSERT INTO login_attempts(state_hash,verifier,expires,purpose) VALUES($1,$2,$3,$4)',[hash(state),verifier,Date.now()+600000,purpose]);
        setCookie(res,stateName,state,600,config.secure);
        const to=new URL('/api/dash/authorize',config.dlaOrigin);
        to.searchParams.set('state',state);to.searchParams.set('challenge',createHash('sha256').update(verifier).digest('base64url'));
        return go(res,to.href);
      }
      if(name==='/auth/callback'){
        check(req.method==='GET',405);limit('callback',60);
        const state=url.searchParams.get('state'),code=url.searchParams.get('code');
        check(typeof state==='string'&&/^[\w-]{43}$/.test(state)&&typeof code==='string'&&/^[\w-]{43}$/.test(code)
          &&equal(cookie(req,stateName),state),403,'Inicio de sesión no válido. Vuelve a entrar desde el juego.');
        const pending=(await db.query('DELETE FROM login_attempts WHERE state_hash=$1 AND expires>$2 RETURNING verifier,purpose',[hash(state),Date.now()])).rows[0];
        check(pending,403,'El acceso venció. Vuelve a iniciar sesión.');
        let response;
        try{response=await fetch(new URL('/api/dash/token',config.dlaOrigin),{method:'POST',redirect:'error',
          headers:{'Content-Type':'application/json',Authorization:'Bearer '+config.bridgeSecret},
          body:JSON.stringify({code,verifier:pending.verifier}),signal:AbortSignal.timeout(8000)});}catch{
          check(false,503,'DLA no está disponible para identificarte. Puedes seguir como invitado en /dash/.');
        }
        check(response.ok,401,'DLA no pudo confirmar la cuenta. Inicia sesión otra vez.');
        const user=await response.json();check(typeof user.subject==='string'&&user.subject.length>0&&user.subject.length<=128,502);
        if(pending.purpose==='admin'){
          check(user.canManageDash===true,403,'Tu cuenta no tiene el permiso DLA Dash.');
          await db.tx(async()=>{await acc.logoutAdmin(req,res);await acc.issueAdmin(res,user.subject);await prizes.audit(user.subject,'panel.sesion.inicio',{});});
          setCookie(res,stateName,'',0,config.secure);return go(res,'/panel/');
        }
        await db.tx(async()=>{
          // The code exchange has just revalidated this user at DLA; manual game suspension remains intact.
          await db.query('UPDATE identities SET dla_disabled=false WHERE subject=$1',[user.subject]);
          await acc.actor({subject:user.subject,role:'player'});
          await acc.logout(req,res);await acc.issue(res,user.subject);
          await prizes.audit(user.subject,'sesion.inicio',{});
        });
        setCookie(res,stateName,'',0,config.secure);return go(res,'/dash/');
      }
      if(name.startsWith('/panel-api/')){
        const route=name.slice('/panel-api/'.length);
        check(!url.search,400);
        check(req.method==='POST'||(req.method==='GET'&&route==='session'),405);
        check(!req.headers['sec-fetch-site']||req.headers['sec-fetch-site']==='same-origin',403);
        const session=await acc.verifyAdmin(req);
        if(route==='session')return send(res,200,{user:session?{subject:session.subject}:null,csrf:session?.csrf||'',expires:session?.until||0});
        check(req.headers.origin===config.origin,403,'Origen no válido.');
        check(session,401,'Inicia sesión con una cuenta autorizada.');
        check(equal(req.headers['x-csrf']||'',session.csrf),403,'La sesión cambió. Recarga el panel.');
        limit('panel:'+session.sid,180);
        const body=await readJson(req);
        if(route==='logout'){
          fields(body,[]);await acc.logoutAdmin(req,res);return send(res,200,{ok:true});
        }
        const result=await db.tx(async()=>{
          const current=await acc.verifyAdmin(req);check(current?.sid===session.sid,401,'Sesión vencida.');
          return panel.handle(route,body,current);
        });
        return send(res,200,result);
      }
      if(name.startsWith('/api/')){
        const route=name.slice(5);limit('api',2400);
        check(req.method==='POST'||(req.method==='GET'&&route==='session'),405);
        check(!url.search,400);
        check(!req.headers['sec-fetch-site']||req.headers['sec-fetch-site']==='same-origin',403);
        if(req.method==='POST')check(req.headers.origin===config.origin,403,'Origen no válido.');
        const body=req.method==='POST'?await readJson(req):{};
        if(route==='session'){
          const result=await db.tx(async()=>{
            const s=await acc.verify(req),a=await acc.actor(s);
            return {user:a?{uid:a.accountUid||a.uid,role:a.role}:null,csrf:s?.csrf||'',expires:s?.until||0,
              apiVersion:'2.0',rules,linkable:!!(a?.role==='player'&&await acc.pendingGuest(req)),test:false};
          });return send(res,200,result);
        }
        check(req.method==='POST',405);
        if(route==='guest/verified'){
          fields(body,[]);limit('guests',60);
          await db.tx(async()=>{check(!await acc.verify(req),409);await acc.visitor(req,res);});
          return send(res,200,{role:'guest'});
        }
        const s=await acc.verify(req);check(s,401,'Inicia sesión para sincronizar.');
        check(equal(req.headers['x-csrf']||'',s.csrf),403,'Recarga la sesión.');limit(s.sid,240);
        const authenticated=async(fn)=>db.tx(async()=>{
          const current=await acc.verify(req);check(current&&current.sid===s.sid,401,'La sesión venció.');
          return fn(await acc.actor(current));
        });
        if(route==='logout'){
          fields(body,[]);await acc.logout(req,res);return send(res,200,{ok:true});
        }
        if(route==='finish'){
          check(!game.verifier.busy,503,'Verificador ocupado; vuelve a intentar.');limit('verify:'+s.sid,22);
          const c=await authenticated(a=>game.challenge(a,body));
          if(c.already)return send(res,200,await authenticated(async a=>({...await game.view(a),receipt:c.receipt,repeated:true})));
          let replay;
          try{replay=await game.verifier.verify(c.data);}catch{check(false,503,'No se pudo verificar la partida.');}
          return send(res,200,await authenticated(a=>game.accept(a,c,replay)));
        }
        const result=await authenticated(async a=>{
          if(route==='profile'){fields(body,[]);return game.view(a);}
          if(route==='cancel')return game.cancel(a,body);
          if(route==='link'){fields(body,['confirm']);check(body.confirm===true);await acc.link(req,res,a,game.active);return game.view(a);}
          const settings=(await db.query('SELECT * FROM game_settings WHERE id=1')).rows[0];
          if(route==='ranking'){
            if(!settings.ranking_enabled)return {test:false,public:false,rows:[]};
            return game.ranking(a,body);
          }
          check(!settings.maintenance,503,settings.message||'Mantenimiento del juego. Puedes jugar como invitado local.');
          if(route==='start')return game.start(a,body);
          check(['preferences','identity','upgrade','skin','open','archive'].includes(route),404);
          return game.action(a,route,body);
        });return send(res,200,result);
      }
      check(req.method==='GET'||req.method==='HEAD',405);
      if(name==='/panel')return go(res,'/panel/');
      if(name==='/panel/'||name==='/panel/index.html'||name==='/panel/panel.js'||name==='/panel/panel.css'){
        const file=name==='/panel/'?'index.html':name.slice('/panel/'.length);
        const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
        const data=await fs.promises.readFile(path.join(__dirname,'panel',file));
        res.writeHead(200,{'Content-Type':mime[path.extname(file)]});return res.end(req.method==='HEAD'?undefined:data);
      }
      if(name==='/'||name==='/dash')return go(res,'/dash/');
      const file=name==='/dash/'?'index.html':name.slice('/dash/'.length);
      check(name.startsWith('/dash/')&&/^(?:(?:assets|src|vendor)\/)?[\w.-]+$/.test(file),404);
      const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png',
        '.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.webmanifest':'application/manifest+json','.txt':'text/plain'};
      const type=mime[path.extname(file)];check(type,404);
      let data;try{data=await fs.promises.readFile(path.join(root,file));}catch{check(false,404,'Archivo no encontrado.');}
      res.setHeader('Cache-Control','public, max-age=0, must-revalidate');
      res.writeHead(200,{'Content-Type':type});res.end(req.method==='HEAD'?undefined:data);
    }catch(e){
      const status=Number.isInteger(e.status)?e.status:['23505','23503'].includes(e.code)?409:500;
      if(status===500)console.error('Dash request failed:',e.code||e.name);
      if(status===429)res.setHeader('Retry-After','60');
      if(!res.headersSent)send(res,status,{error:status===500?'Error interno del juego.':status===409&&!e.status?'La operación entra en conflicto. Actualiza el perfil.':e.message});
      else res.end();
    }
  });
  return {db,game,acc,prizes,server,reconcile,
    listen:()=>new Promise((resolve,reject)=>{server.once('error',reject);server.listen(config.port,'0.0.0.0',resolve);}),
    async close(){clearInterval(cleanup);clearInterval(reconciliation);server.closeAllConnections();if(server.listening)await new Promise(r=>server.close(r));await game.verifier.close();await db.close();},
  };
}
if(require.main===module){
  const app=createApp(require('./config.cjs').config());
  app.listen().then(()=>console.log('DLA Dash ready')).catch(()=>{console.error('Cannot listen');process.exitCode=1;});
  for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>app.close().catch(()=>{process.exitCode=1;}));
}
module.exports={createApp};
