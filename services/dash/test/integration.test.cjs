'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
const {randomBytes,createHash}=require('node:crypto');
const {database}=require('../db.cjs');
const {migrate}=require('../migrate.cjs');
const {createApp}=require('../server.cjs');
const {sample}=require('../game/integracion/piloto.cjs');
const token=()=>randomBytes(32).toString('base64url');

test('PostgreSQL, account bridge, economy and independence from DLA',async t=>{
  const connection=process.env.DASH_TEST_DATABASE_URL;
  assert.ok(connection,'Set DASH_TEST_DATABASE_URL to a disposable database ending in _test');
  assert.match(new URL(connection).pathname, /_test$/);
  let db=database(connection);
  await db.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public');
  await migrate(db);await migrate(db);
  const bridge=token(),nonce=token(),codes=new Map(),disabled=new Set(),admins=new Set(['admin-one']);let subject='user-one',upstreamCalls=0;
  const dla=http.createServer(async(req,res)=>{
    upstreamCalls++;
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/api/dash/authorize'){
      const code=token();codes.set(code,{subject,challenge:url.searchParams.get('challenge')});
      const to=new URL('/auth/callback',cfg.origin);to.searchParams.set('code',code);to.searchParams.set('state',url.searchParams.get('state'));
      res.writeHead(303,{Location:to.href});res.end();return;
    }
    assert.equal(req.headers.authorization,'Bearer '+bridge);
    const parts=[];for await(const part of req)parts.push(part);
    const b=JSON.parse(Buffer.concat(parts));
    if(url.pathname==='/api/dash/accounts'){
      res.writeHead(200,{'Content-Type':'application/json'});
      res.end(JSON.stringify({accounts:b.subjects.map(subject=>({subject,active:!disabled.has(subject),canManageDash:admins.has(subject)}))}));return;
    }
    const old=codes.get(b.code);codes.delete(b.code);
    if(!old||old.challenge!==createHash('sha256').update(b.verifier).digest('base64url')){res.writeHead(401);res.end('{}');return;}
    res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({subject:old.subject,canManageDash:admins.has(old.subject)}));
  });
  await new Promise(r=>dla.listen(0,'127.0.0.1',r));
  const cfg={origin:'http://127.0.0.1:0',dlaOrigin:'http://127.0.0.1:'+dla.address().port,
    bridgeSecret:bridge,nonceSecret:nonce,sessionDays:30,secure:false,port:0,databaseUrl:connection};
  let app=createApp(cfg,{db});await app.listen();cfg.port=app.server.address().port;cfg.origin='http://127.0.0.1:'+cfg.port;
  function client(){
    const jar=new Map();let session;
    async function request(path,body,extra={}){
      const response=await fetch(new URL(path,cfg.origin),{redirect:'manual',...extra,
        method:body===undefined?'GET':'POST',headers:{Origin:cfg.origin,Cookie:[...jar].map(([k,v])=>k+'='+v).join('; '),
          'Content-Type':'application/json','Connection':'close','X-CSRF':session?.csrf||'',...extra.headers},body:body===undefined?undefined:JSON.stringify(body)});
      for(const value of response.headers.getSetCookie()){
        const [k,v]=value.split(';')[0].split('=');jar.set(k,v);
      }
      return response;
    }
    async function api(route,body,status=200){
      const response=await request('/api/'+route,body);const data=await response.json();
      assert.equal(response.status,status,route+': '+JSON.stringify(data));return data;
    }
    return {request,api,
      acceptCookies(values){for(const value of values){const [k,v]=value.split(';')[0].split('=');jar.set(k,v);}},
      async session(){session=await api('session');return session;},
      async adminLogin(expected=303){
        const a=await request('/auth/admin/login');assert.equal(a.status,303);
        const b=await fetch(a.headers.get('location'),{redirect:'manual'});
        const c=await request(b.headers.get('location'));assert.equal(c.status,expected,await c.text());
        if(expected===303)session=await (await request('/panel-api/session')).json();
      },
      async login(){
        const a=await request('/auth/login');assert.equal(a.status,303);
        const b=await fetch(a.headers.get('location'),{redirect:'manual'});
        const callback=b.headers.get('location');const c=await request(callback);assert.equal(c.status,303,await c.text());
        session=await api('session');assert.equal(session.user.role,'player');return callback;
      }};
  }
  const a=client(),b=client();let uid;
  const settings=p=>Object.fromEntries(['actor','city','quality','music','fx','mute','alias','team'].map(k=>[k,p[k]]));
  const order=(rev,data)=>({rev,op:token(),data});
  const admin=async(path,body)=>{
    const r=await fetch(cfg.origin+'/internal/'+path,{method:'POST',headers:{Authorization:'Bearer '+bridge,'Content-Type':'application/json'},body:JSON.stringify(body)});
    const data=await r.json();assert.equal(r.status,200,JSON.stringify(data));return data;
  };
  try{
    await t.test('static files are public; private source and synthetic login are not',async()=>{
      assert.equal((await a.session()).user,null);
      const html=await a.request('/dash/');assert.equal(html.status,200);assert.match(await html.text(),/name="dla-api" content="\/api\/"/);
      assert.equal((await a.request('/integracion/local.cjs')).status,404);
      assert.equal((await a.request('/dash/../server.cjs')).status,404);
      assert.equal((await a.request('/internal/status',{})).status,401);
      await a.api('test/login',{as:'admin',key:'fake'},401);
    });
    await t.test('login uses state, one-time exchange and independent persistent sessions',async()=>{
      const callback=await a.login();assert.equal((await a.request(callback)).status,403);
      await b.login();uid=(await a.session()).user.uid;
      assert.equal((await b.session()).user.uid,uid);
      assert.equal((await a.request('/api/profile',{}, {headers:{'X-CSRF':'wrong'}})).status,403);
      assert.equal((await a.request('/api/profile',{}, {headers:{Origin:'https://another.example'}})).status,403);
    });
    await t.test('identity, purchases, duplicate operations and conflicts are atomic',async()=>{
      let state=await a.api('profile',{});
      state=await a.api('identity',order(state.rev,{alias:'CorredorUno',team:0,price:0,visible:true}));
      assert.equal(state.identity.alias,'CorredorUno');
      // Test-only fixture; production has no arbitrary balance endpoint.
      await db.query("UPDATE players SET profile=jsonb_set(profile::jsonb,'{coins}','1150000')::text WHERE uid=$1",[uid]);
      state=await a.api('profile',{});
      let remaining=1150000;
      for(const hero of [0,1])for(let id=6;id<=10;id++){
        const cmd=order(state.rev,{hero,id,method:'coins'});
        const responses=await Promise.all([a.api('skin',cmd),b.api('skin',cmd)]);
        assert.equal(responses.filter(r=>r.repeated).length,1);
        remaining-=[15000,35000,75000,150000,300000][id-6];
        state=await a.api('profile',{});assert.equal(state.profile.coins,remaining);
      }
      assert.equal(remaining,0);
      await a.api('skin',order(state.rev,{hero:0,id:1,method:'coins'}),422);
      await a.api('skin',order(state.rev,{hero:0,id:6,method:'fragments'}),400);
      const x=await Promise.all([a.request('/api/preferences',order(state.rev,settings(state.profile))),b.request('/api/preferences',order(state.rev,settings(state.profile)))]);
      assert.deepEqual(x.map(r=>r.status).sort(),[200,409]);
    });
    await t.test('independent panel enforces administrator grants and reads real PostgreSQL data',async()=>{
      subject='user-one';const regular=client();await regular.adminLogin(403);
      const forbidden=await regular.request('/panel-api/players',{search:''});assert.equal(forbidden.status,401);
      subject='admin-one';const panel=client();await panel.adminLogin();
      const html=await panel.request('/panel/');assert.equal(html.status,200);
      const results=await panel.request('/panel-api/players',{search:'CorredorUno'});
      assert.equal(results.status,200);const list=await results.json();assert.equal(list.players.length,1);
      assert.equal(list.players[0].uid,uid);
      const stats=await panel.request('/panel-api/stats',{from:0,to:Date.now()+1000});assert.equal(stats.status,200);
      assert.equal((await stats.json()).summary.registered,1);
      const noCsrf=await panel.request('/panel-api/players',{search:''},{headers:{'X-CSRF':'wrong'}});assert.equal(noCsrf.status,403);
      const badOrigin=await panel.request('/panel-api/settings',{},{headers:{Origin:'https://evil.example'}});assert.equal(badOrigin.status,403);
      const sim=await panel.request('/panel-api/simulate',{});assert.equal(sim.status,200);
      const profile=await (await panel.request('/panel-api/alias',{uid})).json();
      const rename={uid,rev:profile.rev,alias:'CorredorDos',reason:'Corrección solicitada',op:randomBytes(16).toString('hex')};
      const saved=await panel.request('/panel-api/alias',rename);assert.equal(saved.status,200);
      const repeated=await panel.request('/panel-api/alias',rename);assert.equal((await repeated.json()).repeated,true);
      assert.equal((await a.api('profile',{})).identity.alias,'CorredorDos');
      admins.delete('admin-one');await app.reconcile();
      assert.equal((await panel.request('/panel-api/players',{search:''})).status,401);
      subject='user-one';
    });
    await t.test('restart retains sessions, profiles, reservations and idempotent start',async()=>{
      const before=await a.api('profile',{});
      const cmd={rev:before.rev,op:token(),settings:settings(before.profile),rules:'10.0',equal:false};
      const first=await a.api('start',cmd);
      await app.close();db=database(connection);app=createApp(cfg,{db});await app.listen();
      assert.equal((await a.session()).user.uid,uid);
      const repeated=await a.api('start',cmd);assert.equal(repeated.nonce,first.nonce);assert.equal(repeated.repeated,true);
      await a.api('cancel',{id:first.id});
      assert.deepEqual((await a.api('profile',{})).profile.owned,before.profile.owned);
    });
    await t.test('verified runs, virtual boxes, ranking, duplicate finish and restart persistence',async()=>{
      let state=await a.api('profile',{});
      const start=await a.api('start',{rev:state.rev,op:token(),settings:settings(state.profile),rules:'10.0',equal:false});
      const trace=sample({...start,profile:state.profile,hero:state.profile.actor,map:state.profile.city},36);
      const finish={...trace.body,retire:false};
      await a.api('finish',finish,422);
      // Advance the reservation timestamp in this test fixture, without sleeping a whole race.
      await db.query('UPDATE runs SET started=started-$1 WHERE id=$2',[Math.ceil(trace.body.ticks*1000/120)+500,start.id]);
      state=await a.api('finish',finish);assert.ok(state.receipt.coins>=0);
      const replay=await b.api('finish',finish);assert.equal(replay.repeated,true);
      assert.equal(replay.profile.coins,state.profile.coins);
      assert.ok(state.wallet.pending.length>0,'fixture race must collect boxes');
      const open=order(state.rev,{first:state.wallet.pending[0],amount:state.wallet.pending.length});
      const results=await Promise.all([a.api('open',open),b.api('open',open)]);
      assert.equal(results.filter(r=>r.repeated).length,1);
      assert.equal(results[0].wallet.pending.length,0);assert.deepEqual(results[0].wallet.coupons,[]);
      assert.ok(results[0].wallet.history.every(row=>typeof row.id==='string'&&row.id.length===36));
      const status=await admin('status',{});
      await admin('settings',{revision:status.settings.revision,rankingEnabled:true,maintenance:false,message:'',actor:'test-admin'});
      const rank=await a.api('ranking',{period:'all',metric:'points',group:'individual',map:null});assert.ok(rank.rows.length);
      const after=await a.api('profile',{});
      await app.close();db=database(connection);app=createApp(cfg,{db});await app.listen();
      assert.deepEqual((await a.api('profile',{})).profile,after.profile);
    });
    await t.test('DLA outage does not prevent sessions, profile changes or finishing races',async()=>{
      subject='user-disabled';const suspended=client();await suspended.login();disabled.add(subject);
      await app.reconcile();await suspended.api('profile',{},401);
      admins.add('admin-one');subject='admin-one';const panel=client();await panel.adminLogin();
      await new Promise(r=>dla.close(r));const count=upstreamCalls;
      await app.reconcile();
      assert.equal((await panel.request('/panel-api/stats',{from:0,to:Date.now()+1000})).status,200);
      assert.equal((await a.session()).user.uid,uid);
      const state=await a.api('profile',{});
      const start=await a.api('start',{rev:state.rev,op:token(),settings:settings(state.profile),rules:'10.0',equal:false});
      await db.query('UPDATE runs SET started=started-2000 WHERE id=$1',[start.id]);
      await a.api('finish',{nonce:start.nonce,ticks:120,inputs:[],retire:true});
      assert.equal(upstreamCalls,count);
      await admin('account',{subject:'user-one',blocked:true,actor:'test-admin'});
      await a.api('profile',{},401);await b.api('profile',{},401);
    });
    await t.test('verified guest linking transfers only to an empty account',async()=>{
      const guest=client();await guest.api('guest/verified',{});await guest.session();
      const before=await guest.api('profile',{});
      await guest.api('preferences',order(before.rev,settings(before.profile)));
      // Emulate a previously verified account exchange while upstream is offline.
      await db.tx(async()=>{
        const h={getHeader:()=>[],setHeader:(_,values)=>{guest.cookieValues=values;}};
        await app.acc.actor({subject:'linked-user',role:'player'});await app.acc.issue(h,'linked-user');
      });
      const cookieHeader=guest.cookieValues.map(v=>v.split(';')[0]).join('; ');
      // Keep guest link cookie while replacing the authenticated session through the test transport.
      const session=await (await guest.request('/api/session',undefined,{headers:{Cookie:cookieHeader}})).json();
      const response=await guest.request('/api/link',{confirm:true},{headers:{Cookie:cookieHeader,'X-CSRF':session.csrf}});
      // Link cookie is deliberately missing: cannot steal another visitor's progress.
      assert.equal(response.status,409);
      guest.acceptCookies(guest.cookieValues);await guest.session();
      const linked=await guest.api('link',{confirm:true});
      assert.equal(linked.rev,2);
      assert.equal(linked.profile.coins,before.profile.coins);
      await guest.api('link',{confirm:true},409);
    });
  } finally {
    if(dla.listening)await new Promise(r=>dla.close(r));
    await app.close();
  }
});
