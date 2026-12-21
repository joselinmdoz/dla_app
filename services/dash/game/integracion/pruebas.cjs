'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createApp}=require('./servidor.cjs'),{token}=require('./reglas.cjs'),{sample}=require('./piloto.cjs');
function client(origin,key){
 const cookies=new Map();let csrf='';
 async function api(route,data,status=200,extra={}){
  const r=await fetch(origin+'/api/'+route,{method:data?'POST':'GET',headers:{
   'content-type':'application/json',origin,'x-csrf':csrf,cookie:[...cookies.entries()].map(([k,v])=>k+'='+v).join('; '),...extra
  },body:JSON.stringify(data)});
  for(const h of r.headers.getSetCookie()){
   const [k,v]=h.split(';')[0].split('=');cookies.set(k,v);assert.match(h,/HttpOnly; SameSite=Strict/)
  }
  const b=await r.json();
  assert.equal(r.status,status,route+' '+r.status+' '+(b.error||''));
  assert.match(r.headers.get('Cache-Control'),/no-store/);
  if(route==='session')csrf=b.csrf;
  return b
 }
 api.login=async as=>{await api(as?'test/login':'guest',as?{key,as}:{});return api('session')};
 return api
}
const op=(rev,data)=>({rev,data,op:token()});
async function test(){
 const key=token();let now=Date.now();
 const app=createApp({testKey:key,clock:()=>now});
 const checks=[],ok=x=>{checks.push(x);console.log(x)};
 try{
  await app.fixtures();
  const origin=await app.listen(0),device=()=>client(origin,key);
  const a=device(),b=device(),c=device(),un=device(),guest=device(),staff=device();
  assert.equal((await a('session')).user,null);
  await a('profile',{},401);await a('test/login',{as:'player',key:'invalid'},403);
  const s=await a.login('player'),s2=await b.login('player'),s3=await c.login('other');assert.equal(s.user.uid,s2.user.uid);assert.notEqual(s.user.uid,s3.user.uid);
  await a('profile',{},403,{'x-csrf':''});await a('profile',{},403,{origin:'null'});
  await a('profile',{uid:s3.user.uid},400);await a('admin/stats',{},403);
  await un.login('none');await un('profile',{},403);await un('staff/query',{},403);
  await staff.login('staff');await staff('admin/stats',{},403);await staff('profile',{},403);
  ok('Sesiones aisladas, permisos, origen, CSRF, campos e identidad');
  const cfg={alias:'Luna7',team:12,city:0,actor:0,quality:1,music:40,fx:55,mute:false};
  await a('preferences',op(0,{...cfg,coins:1000}),400);
  await a('preferences',op(0,{...cfg,alias:'oficial'}),422);
  const cmd=op(0,cfg);
  await a('preferences',cmd);assert((await a('preferences',cmd)).repeated);
  await b('preferences',op(0,{...cfg,city:1}),409);
  await b('preferences',{...cmd,data:{...cfg,city:1}},409);
  await c('preferences',op(0,cfg),409);
  assert.equal((await c('profile',{})).profile.alias,'');
  assert.equal((await b('profile',{})).profile.alias,cfg.alias);
  await a('upgrade',op(1,{key:'bike',target:1}),422);await a('skin',op(1,{hero:0,id:1,method:'coins'}),422);
  ok('Lectura en otro dispositivo, alias, escritura obsoleta, reintento y saldo insuficiente');
  const race=async(api,settings,sec,negative=false)=>{
   const p=await api('profile',{}),grant=await api('start',{settings,rev:p.rev});
   const trace=sample({...grant,profile:p.profile,hero:settings.actor,map:settings.city},sec),body={...trace.body,retire:false};
   if(negative){
    await b('start',{rev:grant.rev,settings},409);await c('cancel',{id:grant.id},409);
    await c('finish',body,404);await api('finish',{...body,score:555,boxes:2},400);
    await api('finish',body,422);await api('finish',{...body,inputs:[[2,1],[1,1]]},422)
   }
   now+=Math.ceil(body.ticks*1000/120)+500;
   if(negative)await api('finish',{...body,ticks:1,inputs:[]},422);
   const res=await api('finish',body);
   assert.equal(res.receipt.score,trace.score);assert.equal(res.receipt.boxes,trace.boxes);
   if(negative){
    const again=await b('finish',body);
    assert(again.repeated);assert.deepEqual(again.profile,res.profile);
    await api('finish',{...body,retire:true},409)
   }
   return res
  };
  let result=await race(a,cfg,45,true);
  assert.equal(result.profile.stats.runs,1);
  ok('Motor a 120 Hz, tiempo y controles, doble final y resultado declarado rechazado');
  const q={period:'all',metric:'points',group:'province',map:null};
  const row=(await b('ranking',q)).rows[0];
  assert.equal(row.team,12);assert.equal(row.map,0);assert.equal(row.alias,cfg.alias);assert(!('uid'in row));
  assert.equal((await a('ranking',{...q,group:'map',metric:'skill',period:'month',map:0})).rows[0].skill,row.skill);
  assert.equal((await a('ranking',{...q,group:'map',period:'week',map:1})).rows.length,0);
  ok('Ranking local de resultados reproducidos, mapa y representación independientes');
  for(let i=1;i<16;i++)result=await race(a,{...cfg,actor:i%2,city:i},27);
  assert.equal(result.provinceRecords.length,16);assert.equal(result.profile.heroes[1].runs,8);
  ok('16 mapas y ambos personajes con una cuenta, estadísticas y récords');
  assert(result.wallet.pending.length>0);
  const open=op(result.rev,{first:result.wallet.pending[0],amount:result.wallet.pending.length});
  const [once,twice]=await Promise.all([a('open',open),b('open',open)]);
  assert(once.repeated||twice.repeated);assert.deepEqual(once.profile,twice.profile);assert.equal(once.wallet.pending.length,0);
  assert.equal(once.profile.coins,result.profile.coins+once.receipt.coins);
  await a('open',op(once.rev,open.data),409);
  ok('Apertura concurrente idempotente y entrega virtual contabilizada una vez');
  let state=once;
  if(state.profile.coins<500||state.profile.tickets<1){
   // Crédito de ensayo solo en la BD efímera, nunca expuesto por la API.
   app.db.prepare("UPDATE players SET profile=json_set(profile,'$.tickets',2,'$.coins',2000) WHERE uid=?").run(s.user.uid);
   state=await a('profile',{})
  }
  const bike=op(state.rev,{key:'bike',target:1}),up=await a('upgrade',bike),again=await b('upgrade',bike);
  assert(again.repeated);assert.equal(up.profile.coins,state.profile.coins-400);
  const wear=op(up.rev,{hero:1,id:1,method:'fragments'}),outfit=await b('skin',wear);
  // La caja anterior puede haber completado la colección. No gastar un ticket si ya hay 5 fichas.
  const have=up.profile.fragments[1][1],due=have===5?0:1;
  assert.equal(outfit.profile.tickets,up.profile.tickets-due);
  assert.equal(outfit.profile.coins,up.profile.coins+(due?15*have:0));
  assert.equal(outfit.profile.fragments[1][1],0);assert.equal((await a('profile',{})).profile.equipped[1],1);
  assert((await a('skin',wear)).repeated);
  ok('Persistencia de taller, vestuario y cobro único por operación');
  const av=device(),used=device();await av.login('available');await used.login('redeemed');
  const avp=await av('profile',{}),usp=await used('profile',{});
  assert.equal(avp.wallet.coupons[0].state,'available');assert.equal(usp.wallet.coupons[0].state,'redeemed');
  assert(!JSON.stringify(usp).includes(avp.wallet.coupons[0].code));await av('staff/query',{code:avp.wallet.coupons[0].code},403);
  ok('Carteras separadas y cupones inaccesibles a otro jugador');
  const visitor=await guest.login();const data=await race(guest,{...cfg,alias:'',team:-1},36);
  assert.equal(data.wallet.terms,null);
  assert((await guest.login('other')).linkable);
  const linked=await guest('link',{confirm:true});assert.equal(linked.profile.coins,data.profile.coins);
  await guest('link',{confirm:true},409);assert.equal((await c('profile',{})).profile.stats.runs,1);
  const stable=(await guest('session')).user.uid;
  assert.equal(stable,s3.user.uid);assert.notEqual(stable,visitor.user.uid);
  const booking=app.db.prepare("SELECT uid FROM identities WHERE account_uid=?").get(stable).uid;
  assert.equal(booking,visitor.user.uid);
  assert.equal(app.db.prepare("SELECT count(*) n FROM runs WHERE uid=?").get(booking).n,1);
  assert.equal(app.db.prepare("SELECT count(*) n FROM runs WHERE uid=? AND eligible=1").get(booking).n,0);
  await guest.login();await guest.login('other');await guest('link',{confirm:true},409);
  ok('Vinculación de invitado único a cuenta vacía, sin elegibilidad retroactiva');
  const arch={metres:12,best:3,runs:1,goals:0,hero:1,city:0};
  const old=await b('profile',{});
  const attached=await b('archive',op(old.rev,arch));
  assert.deepEqual(attached.archive,arch);assert.equal(attached.profile.coins,old.profile.coins);
  await b('archive',op(attached.rev,arch),409);
  ok('Ficha V6 no competitiva, aislada del saldo y de un solo uso');
  await a('logout',{});await a('profile',{},401);await b('profile',{});
  now+=31*60000;await b('profile',{},401);
  ok('Cierre de sesión por dispositivo y vencimiento');
  const sp=device();await sp.login('player');for(let i=0;i<180;i++)await sp('profile',{});await sp('profile',{},429);
  ok('Límite por sesión');
  const {integrateDLA}=require('./cuentas.cjs');
  let id={subject:'ficticio',sessionId:token(),permissions:['manager','play'],mfa:false,expires:Date.now()+60000,csrf:token()};
  const auth=integrateDLA({namespace:'fixture',permissions:{admin:'manager',staff:'clerk',player:'play'},resolveSession:async()=>id,endSession:async()=>{}});
  const low=await auth.verify({});assert.equal(low.role,'player');assert.notEqual(low.subject,id.subject);
  id.mfa=true;assert.equal((await auth.verify({})).role,'admin');
  id.expires=1;assert.equal(await auth.verify({}),null);
  ok('Adaptador externo simulado, permisos, segundo factor y caducidad');
  let logged=true;
  const external={opaqueUserId:'cliente-ficticio',opaqueSessionId:token(),expiresAtMs:Date.now()+300000,grants:['usuario'],dashCsrf:token()};
  const provider=require('./adaptador-ejemplo.cjs').connect({
   env:{DLA_DASH_NAMESPACE:'ensayo-v10',DLA_DASH_ROLE_PLAYER:'usuario',DLA_DASH_ROLE_ADMIN:'gestor',DLA_DASH_ROLE_STAFF:'empleado'},
   identity:{validateRequest:async()=>logged?external:null,logout:async()=>{logged=false}}
  });
  const hosted=createApp({provider});
  try{
   const site=client(await hosted.listen(0),key);
   await site('test/login',{as:'admin',key},404);
   await site('guest',{},404);
   const actual=await site('session');
   assert.equal(actual.user.role,'player');assert.notEqual(actual.user.uid,external.opaqueUserId);
   await site('preferences',op(0,cfg));
   external.opaqueSessionId=token();
   assert.equal((await site('session')).user.uid,actual.user.uid);
   assert.equal((await site('profile',{})).profile.alias,cfg.alias);
   external.grants=['empleado'];await site('admin/campaigns',{},403);await site('staff/query',{},403);
   external.strongAuthentication=true;assert.equal((await site('session')).user.role,'staff');
   await site('admin/campaigns',{},403);
   await site('logout',{});assert.equal((await site('session')).user,null)
  }finally{await hosted.close()}
  ok('Adaptador de ejemplo por HTTP, continuidad de cuenta, revocación y rutas de ensayo bloqueadas');
  const dest=path.join(__dirname,'../qa/v10');fs.mkdirSync(dest,{recursive:true});
  fs.writeFileSync(path.join(dest,'api.json'),JSON.stringify({time:new Date(),sqlite:'memory',checks},null,2))
 }finally{await app.close()}
}
module.exports={client};
if(require.main===module)test().catch(e=>{console.error(e);process.exitCode=1})
