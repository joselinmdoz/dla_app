'use strict';
// V10, implementación de referencia en bucle local. No acepta modo producción.
const {DatabaseSync}=require('node:sqlite');
const http=require('node:http'),path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
const {check,fields,token,hash}=require('./reglas.cjs');
const {accounts,localIdentity}=require('./cuentas.cjs'),{storage}=require('./juego.cjs');
const content={'.css':'text/css','.html':'text/html','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
function rate(clock){
 const buckets=new Map();
 return (key,cap)=>{
  const now=clock();
  if(buckets.size>128)for(const [k,v] of buckets)if(v.until<=now)buckets.delete(k);
  let v=buckets.get(key);
  if(!v||v.until<=now){v={until:now+60000,n:0};buckets.set(key,v)}
  check(++v.n<=cap,429,'Demasiadas solicitudes. Vuelve a intentarlo en un minuto.')
 }
}
async function json(req){
 check(/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type']||''),415,'Se requiere JSON.');
 check(!req.headers['content-encoding'],415);
 let size=0;const parts=[];
 for await(const chunk of req){
  size+=chunk.length;check(size<=262144,413,'Solicitud demasiado grande.');parts.push(chunk)
 }
 try{
  const obj=JSON.parse(Buffer.concat(parts).toString('utf8'));
  if(obj&&typeof obj==='object'&&!Array.isArray(obj))return obj
 }catch{}
 check(false,400,'Objeto JSON no válido.')
}
function createApp({dbPath=':memory:',testKey=token(),clock=Date.now,provider=null}={}){
 check(process.env.NODE_ENV!=='production'&&typeof testKey==='string'&&testKey.length>=32,500,'El laboratorio solo admite datos ficticios.');
 const db=new DatabaseSync(dbPath);
 db.exec('PRAGMA foreign_keys=ON;PRAGMA journal_mode=WAL;PRAGMA synchronous=FULL;PRAGMA busy_timeout=3600;PRAGMA recursive_triggers=ON;');
 const tx=fn=>{
  db.exec('BEGIN IMMEDIATE');
  try{const r=fn();if(r?.then)throw Error('No se admite E/S asíncrona en una transacción');db.exec('COMMIT');return r}
  catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
 };
 check(db.prepare('PRAGMA user_version').get().user_version<=4,500,'Versión no soportada.');
 tx(()=>{
  const rev=db.prepare('PRAGMA user_version').get().user_version;
  check(Number.isInteger(rev)&&rev>=0&&rev<=4,500,'Versión de base de datos desconocida. Prueba sobre una copia compatible.');
  for(const [i,file] of ['001-juego.sql','002-modalidad.sql','003-identidad.sql','004-continuidad.sql'].entries()){
   if(i>=rev)db.exec(fs.readFileSync(path.join(__dirname,'migraciones',file),'utf8'))
  }
  // Antes de aceptar tráfico persistimos las fichas sobre los perfiles V8/V9.
  // La revisión no cambia por esta ampliación de formato.
  if(rev<4){
   const migrate=require('../src/economia.js').migrate;
   for(const row of db.prepare('SELECT uid,profile FROM players').all()){
    const profile=JSON.parse(row.profile);
    check(Number.isSafeInteger(profile.coins)&&profile.coins>=0&&Number.isSafeInteger(profile.tickets)&&profile.tickets>=0,500,'Saldo previo no válido.');
    db.prepare('UPDATE players SET profile=? WHERE uid=?').run(JSON.stringify(migrate(profile)),row.uid)
   }
  }
 });
 const prizes=require('./premios.cjs').install(db);
 // El invitado verificable es opcional. Con adaptador no existen sesiones
 // sintéticas de clientes, de empleados ni de administración.
 const visitors=localIdentity(testKey,clock,!!provider);
 const identity=provider?{
  async verify(req){
   const account=await provider.verify(req);
   if(account)return account;
   const v=visitors.verify(req);
   return v?.role==='guest'?v:null
  },
  async logout(req,res){
   visitors.logout(req,res);
   if(await provider.verify(req))await provider.logout(req,res)
  }
 }:visitors;
 const acc=accounts(db,clock,visitors,!!provider),game=storage(db,prizes,clock),limit=rate(clock);
 let origin;
 const deliver=(res,status,data,type='application/json')=>{
  res.writeHead(status,{'Content-Type':type+'; charset=utf-8'});
  res.end(type==='application/json'?JSON.stringify(data):data)
 };
 const go=(res,where)=>{res.writeHead(302,{Location:where});res.end()};
 const auth=(a,role)=>check(a&&role.includes(a.role),a?403:401,a?'No tienes permiso para esta acción.':'Inicia sesión de nuevo.');
 const server=http.createServer({maxHeaderSize:12288,requestTimeout:15000,headersTimeout:10000},async(req,res)=>{
  let actor,route='';
  res.setHeader('DLA-API-Version','2.0');
  res.setHeader('Cache-Control','no-store, private');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  try{
   check('http://'+req.headers.host===origin&&req.socket.remoteAddress==='127.0.0.1',403);
   const name=req.url.split('?')[0];
   check(name.length<=128&&/^\/[a-zA-Z0-9_.\/-]*$/.test(name)&&!name.includes('..')&&!name.includes('//'),404);
   const admin=name.startsWith('/panel/');
   res.setHeader('Permissions-Policy','camera='+(admin?'(self)':'()')+', microphone=(), geolocation=()');
   let csp="default-src 'none'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; media-src 'self' blob:; worker-src 'self'";
   if(name.startsWith('/dash/')){
    const shell=fs.readFileSync(path.join(__dirname,'../web/dash/index.html'),'utf8');
    const inline=Array.from(shell.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>"'sha256-"+crypto.createHash('sha256').update(m[1].replace(/\r\n/g,'\n')).digest('base64')+"'");
    csp=csp.replace("script-src 'self'","script-src 'self' "+inline.join(' ')).replace("style-src 'self'","style-src 'self' 'unsafe-inline'")
   }
   res.setHeader('Content-Security-Policy',csp);
   if(!name.startsWith('/api/')){
    check(req.method==='GET'||req.method==='HEAD',405);
    if(name==='/dash'||name==='/panel')return go(res,name+'/');
    if(admin){
     const s=await identity.verify(req);
     if(!['admin','staff'].includes(s?.role))return go(res,'/')
    }
    let key=name==='/'?'acceso/index.html':name.slice(1);
    if(key.endsWith('/'))key+='index.html';
    const root=key.startsWith('dash/')?path.join(__dirname,'../web'):__dirname;
    const ext=path.extname(key);
    check(content[ext]&&/^(?:dash\/(?:assets\/|vendor\/|src\/)?|acceso\/|panel\/|qr\/)[a-zA-Z0-9_.-]+$/.test(key),404);
    const file=path.join(root,key);
    check(fs.existsSync(file)&&fs.statSync(file).isFile(),404);
    const buf=await fs.promises.readFile(file);
    res.writeHead(200,{'Content-Type':content[ext]});return res.end(req.method==='HEAD'?undefined:buf)
   }
   route=name.slice(5);
   limit('requests',600);
   check(req.method==='POST'||(req.method==='GET'&&route==='session'),405);
   check(!req.headers['sec-fetch-site']||req.headers['sec-fetch-site']==='same-origin',403);
   if(req.method==='POST')check(req.headers.origin===origin&&!req.url.includes('?'),403,'Origen no válido.');
   const b=req.method==='POST'?await json(req):{};
   if(route==='test/login'||route==='guest'||route==='guest/verified'){
    check(req.method==='POST',405);
    check(!provider||route==='guest/verified',404);
    if(route==='guest/verified')check(!(await identity.verify(req)),409,'Ya existe una sesión activa.');
    limit('test-login',30);
    const result=tx(()=>{
     if(route!=='test/login')fields(b,[]);
     const s=route!=='test/login'?acc.visitor(req,res):visitors.login(req,res,b);
     actor=acc.actor(s);prizes.audit(actor.uid,'sesion.inicio',{role:actor.role},clock());
     return {role:actor.role}
    });
    return deliver(res,200,result)
   }
   const s=await identity.verify(req);
   if(route==='session'){
    check(req.method==='GET'&&!req.url.includes('?'),405);
    actor=tx(()=>acc.actor(s));
    return deliver(res,200,{user:actor?{uid:actor.accountUid||actor.uid,role:actor.role}:null,csrf:s?.csrf||'',expires:s?.until||0,
     apiVersion:'2.0',rules:require('../src/economia.js').version,linkable:!!(actor?.role==='player'&&acc.pendingGuest(req)),test:true})
   }
   check(s,401,'La sesión venció. Vuelve a identificarte.');
   check(req.headers['x-csrf']===s.csrf,403,'La sesión cambió. Recarga el juego.');
   actor=tx(()=>acc.actor(s));const {uid,role}=actor;
   limit('session:'+s.sid,180);limit('user:'+uid,240);
   if(route==='logout'){
    fields(b,[]);await identity.logout(req,res);prizes.audit(uid,'sesion.salida',{},clock());
    return deliver(res,200,{ok:true})
   }
   if(route.startsWith('staff/')||route.startsWith('admin/')){
    auth(actor,route.startsWith('staff/')?['staff','admin']:['admin']);
    limit('panel:'+uid,90);
    if(route==='admin/alias')return deliver(res,200,tx(()=>game.adminIdentity(actor,b)));
    if(route==='admin/simulate'){
     limit('forecast:'+uid,45);
     const model=require('./simulador.cjs');
     if(!Object.keys(b).length)return deliver(res,200,{test:true,defaults:model.defaults});
     const comparison=model.simulate(b);
     tx(()=>prizes.audit(uid,'simulacion.privada',{boxesA:comparison.a.n,boxesB:comparison.b.n},clock()));
     return deliver(res,200,comparison)
    }
    const result=tx(()=>prizes.admin(route,b,{uid,role,sid:s.sid},clock()));
    if(typeof result?.csv==='string'){
     res.setHeader('Content-Disposition','attachment; filename="DLA-PRUEBA.csv"');
     return deliver(res,200,result.csv,'text/csv')
    }
    return deliver(res,200,result)
   }
   auth(actor,['player','guest']);
   if(route==='finish'){
    limit('check:'+uid,22);
    check(!game.verifier.busy,503,'Validación ocupada. Reintenta.');
    const c=tx(()=>game.challenge(actor,b));
    if(c.already)return deliver(res,200,{...tx(()=>game.view(actor)),receipt:c.receipt,repeated:true});
    let result;
    try{result=await game.verifier.verify(c.data)}catch{check(false,503,'No se pudo reproducir la partida.')}
    const current=await identity.verify(req);
    check(current&&current.sid===actor.sid&&current.role===role&&current.subject===s.subject&&current.csrf===s.csrf,401);
    return deliver(res,200,tx(()=>game.accept(actor,c,result)))
   }
   const response=tx(()=>{
    if(route==='profile'){fields(b,[]);return game.view(actor)}
    if(route==='ranking')return game.ranking(actor,b);
    if(route==='start')return game.start(actor,b);
    if(route==='cancel')return game.cancel(actor,b);
    if(route==='link'){
     fields(b,['confirm']);check(b.confirm===true);
     const id=acc.link(req,res,actor,game.active);prizes.audit(id,'invitado.vinculado',{},clock());
     return game.view(actor)
    }
    return game.action(actor,route,b)
   });
   deliver(res,200,response)
  }catch(e){
   const status=Number.isInteger(e.status)&&e.status>=400&&e.status<=599?e.status:500;
   try{if(status!==429)prizes.audit(actor?.uid||'anónimo','denegado',{path:route.slice(0,65),status},clock())}catch{}
   if(status===500)console.error('Error interno de laboratorio',e.code||e.name);
   if(!res.headersSent)deliver(res,status,{error:status===500?'Error interno del entorno de ensayo.':e.message})
  }
 });
 async function listen(port=8787){
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve)});
  origin='http://127.0.0.1:'+server.address().port;
  return origin
 }
 async function close(){server.closeAllConnections();if(server.listening)await new Promise(done=>server.close(done));await game.verifier.close();db.close()}
 async function fixtures(){
  check(!provider,403);return tx(()=>require('./perfiles.cjs')({db,game,prizes,clock,acc}))
 }
 return {listen,close,fixtures,db,game,prizes,tx}
}
module.exports={createApp};
