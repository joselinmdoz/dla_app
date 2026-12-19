'use strict';
// Ejecutar con Node 24. Solo usa SQLite en memoria y clientes de bucle local.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {randomUUID,randomBytes}=require('node:crypto'),{DatabaseSync}=require('node:sqlite');
const {createApp}=require('../../../integracion/servidor.cjs');
const {client}=require('../../../integracion/pruebas.cjs');
const {fresh,replay}=require('../../../integracion/motor.cjs'),{sample}=require('../../../integracion/piloto.cjs');
const {token,nickname}=require('../../../integracion/reglas.cjs');
const {version}=require('../../../src/economia.js');
const checks=[],ok=x=>{checks.push(x);console.log(x)};
const cmd=(rev,data)=>({rev,op:token(),data});
const entry=(rev,alias,team=12,price=0,visible=true)=>cmd(rev,{alias,team,price,visible});
const config=(profile,city=0)=>({actor:0,quality:1,city,mute:true,music:0,fx:50,alias:profile.alias,team:profile.team});
const board=(group='province',period='all',metric='points',map=null)=>({group,period,metric,map});
function migrate(){
 const db=new DatabaseSync(':memory:');
 try{
  const step=file=>db.exec(fs.readFileSync(path.join(__dirname,'../../../integracion/migraciones',file),'utf8'));
  step('001-juego.sql');step('002-modalidad.sql');
  for(const [guest,alias] of [[0,'Luna7'],[1,'Mango']]){
   const profile={...fresh(),alias,coins:777};
   db.prepare('INSERT INTO players(uid,profile,rev,created,updated,guest,alias_key) VALUES(?,?,1,0,0,?,?)')
    .run(randomUUID(),JSON.stringify(profile),guest,nickname(alias).key)
  }
  const before=db.prepare('SELECT profile FROM players ORDER BY guest').all();
  step('003-identidad.sql');
  assert.deepEqual(db.prepare('SELECT profile FROM players ORDER BY guest').all(),before);
  assert.equal(db.prepare('SELECT count(*) n FROM alias_history').get().n,1);
  assert.equal(db.prepare('SELECT board_visible FROM players WHERE guest=0').get().board_visible,1);
  assert.equal(db.prepare('SELECT alias_key FROM players WHERE guest=1').get().alias_key,null);
  assert.equal(db.prepare('PRAGMA user_version').get().user_version,3);
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
  ok('Migración de esquema 2 a 3 conserva perfiles y saldo. Un invitado no reserva nombres.')
 }finally{db.close()}
}
async function test(){
 migrate();
 const key=token();
 let now=Date.UTC(2026,11,31,20);
 const app=createApp({testKey:key,clock:()=>now}),{db,game,tx}=app;
 try{
  const origin=await app.listen(0),device=()=>client(origin,key);
  const a=device(),b=device(),c=device(),guest=device(),staff=device(),admin=device(),first=device();
  const {uid}=(await a.login('player')).user;
  await b.login('player');await c.login('other');await guest.login();await admin.login('admin');await staff.login('staff');
  await first('ranking',board(),401);await staff('ranking',board(),403);await guest('ranking',board(),403);
  await guest('identity',entry(0,'Invitado'),403);await guest('preferences',cmd(0,config({alias:'Invitado',team:1})),403);
  assert.equal((await a('profile',{})).identity.visible,false);
  await a('identity',entry(0,'Corredor'),403,{'x-csrf':''});
  for(const alias of ['admin','Adm_1n','d_l_á','D1AEnvios','S0p0rte','Of1cial','DLA_Dash','m1erda','abc12345','12Racer','Niño\u202e','A..b','A@b','Ｋiki','Аbc']){
   await a('identity',entry(0,alias),422)
  }
  const firstPick=entry(0,'Lúna');
  const joined=await a('identity',firstPick);
  assert.equal(joined.profile.coins,0);assert.equal(joined.identity.price,50000);
  assert.equal((await b('identity',firstPick)).repeated,true);
  for(const alias of ['lUna','L_U_N_A','Lun4','Lúná','Luna\u0301'])await c('identity',entry(0,alias),409);
  const linkedAccount=await guest.login('other');
  const linked=await guest('link',{confirm:true});
  assert.equal((await guest('session')).user.uid,linkedAccount.user.uid);
  assert.equal(linked.identity.alias,'');assert.equal(linked.identity.price,0);
  await guest('identity',entry(linked.rev,'Luna'),409);
  const compat=await c('preferences',cmd(linked.rev,config({alias:'Coral',team:6})));
  assert.equal(compat.identity.alias,'Coral');assert.equal(compat.identity.price,50000);
  ok('Sesiones, CSRF, invitado vinculado, primer apodo gratuito, cliente anterior, moderación y variantes similares.');
  await a('preferences',cmd(joined.rev,config({alias:'',team:12})),409);
  await a('start',{rev:joined.rev,settings:config({alias:'Gratuito',team:12})},409);
  await a('identity',entry(joined.rev,'',12,0,false),422);
  await a('identity',entry(joined.rev,'Brisa',12,0),409);
  await a('identity',entry(joined.rev,'Brisa',12,50000),422);
  assert.equal((await a('profile',{})).rev,joined.rev);
  const race=async(equal=false,city=0)=>{
   const initial=await a('profile',{}),start=await a('start',{settings:config(initial.profile,city),rev:initial.rev,equal,rules:version});
   const result=sample({...start,profile:initial.profile,map:city,hero:0},7);
   await a('identity',entry(start.rev,'Antillas',12,50000),409);
   now+=Math.ceil(result.ticks*1000/120)+200;
   const end=await a('finish',{...result.body,retire:false});
   return {end,start,result}
  };
  const normal=await race(),cup=await race(true,1);
  const read=async(...args)=>{
   const res=await b('ranking',board(...args));assert.equal(res.public,false);return res.rows
  };
  for(const period of ['all','month','week'])for(const group of ['province','map','individual']){
   for(const metric of ['points','skill','equal']){
    const rows=await read(group,period,metric);
    assert.equal(rows.length,1);
    const [r]=rows;
    assert.deepEqual(Object.keys(r).sort(),['alias','at','hero','level','map','points','skill','team']);
    assert.equal(r.team,12);assert.equal(r.alias,'Lúna');
    assert.equal(r.map,metric==='equal'?1:0);
    assert.equal(r.skill,(metric==='equal'?cup:normal).result.skill)
   }
  }
  assert.equal((await read('map','all','points',1)).length,0);
  assert.equal((await read('map','all','equal',0)).length,0);
  assert.equal(cup.end.identity.lockedUntil,Date.UTC(2027,0,4));
  await a('identity',entry(cup.end.rev,'Lúna',7),409);
  await a('preferences',cmd(cup.end.rev,config({alias:'Lúna',team:-1})),409);
  await a('start',{rev:cup.end.rev,settings:config({alias:'Lúna',team:4})},409);
  ok('Dos partidas por HTTP reproducidas, 27 tablas, Copa aislada, representación y mapa independientes. Sin UUID ni sesión.');
  const hidden=await a('identity',entry(cup.end.rev,'Lúna',12,0,false));
  assert(!hidden.identity.visible);assert.equal((await read()).length,0);
  const silent=await race(false,8);
  await a('identity',entry(silent.end.rev,'Lúna',0),409);
  const visible=await a('identity',entry(silent.end.rev,'Lúna'));
  assert.equal((await read('map','all','points',8)).length,0);assert.equal((await read()).length,1);
  // Crédito sintético reservado a esta prueba, sin ruta HTTP.
  db.prepare("UPDATE players SET profile=json_set(profile,'$.coins',100001) WHERE uid=?").run(uid);
  await a('identity',entry(visible.rev,'Coral',12,50000),409);
  const paid=entry(visible.rev,'Brisa',12,50000);
  const [x,y]=await Promise.all([a('identity',paid),b('identity',paid)]);
  assert(x.repeated||y.repeated);assert.equal(x.profile.coins,50001);assert.equal(y.profile.coins,50001);
  assert.equal(x.receipt.coins,-50000);assert.equal((await read())[0].alias,'Brisa');
  await a('identity',{...paid,data:{...paid.data,alias:'Otro'}},409);
  await c('identity',entry(compat.rev,'Luna',6,50000),409);
  await a('identity',entry(visible.rev,'Cambiado',12,50000),409);
  await a('identity',entry(x.rev,'Brisa',12,50000),409);
  ok('Privacidad reversible, marcas ocultas sin retroactividad, saldo insuficiente, cobro de 50.000 una vez, reintento y revisión obsoleta.');
  const correction={uid,rev:x.rev,alias:'Brisas',reason:'Corrección tipográfica solicitada',op:randomBytes(16).toString('hex')};
  for(const denied of [a,staff])await denied('admin/alias',correction,403);
  await admin('admin/alias',{...correction,reason:'  '},422);
  await admin('admin/alias',{...correction,alias:'Coral'},409);
  const fix=await admin('admin/alias',correction);
  assert.equal((await admin('admin/alias',correction)).repeated,true);
  await admin('admin/alias',{...correction,reason:'Otro cambio'},409);
  const after=await a('profile',{});
  assert.equal(after.profile.coins,50001);assert.equal(after.rev,fix.rev);
  const log=await admin('admin/alias',{uid});
  assert.deepEqual(log.history.map(r=>r.cost),[0,50000,0]);
  assert.equal(log.history[0].admin,true);assert.equal(log.history[0].reason,correction.reason);
  assert.equal(db.prepare("SELECT count(*) n FROM prize_audit WHERE event='alias.correccion'").get().n,1);
  assert.throws(()=>db.exec("UPDATE alias_history SET reason='alterado'"));
  assert.throws(()=>db.exec('DELETE FROM alias_history'));
  assert.equal((await read())[0].alias,'Brisas');
  ok('Corrección exclusivamente administrativa, gratis, con motivo, historial inmutable y auditoría de un único asiento.');
  const reauth=async()=>{await a.login('player');await b.login('player')};
  now=Date.UTC(2027,0,1);await reauth();
  assert.equal((await read('province','month')).length,0);
  assert.equal((await read('province','week')).length,1);
  await a('identity',entry(after.rev,'Brisas',13),409);
  // El acceso del portal caduca en ocho horas. Tras adelantar varios días,
  // continuar directamente con el almacén privado de esta base en memoria.
  now=Date.UTC(2027,0,4);
  const actor={uid,role:'player',sid:token()};
  const rows=(...args)=>tx(()=>game.ranking(actor,board(...args))).rows;
  function simulate(who,profile,city){
   const start=tx(()=>game.start(who,{rev:profile.rev,settings:config(profile.profile,city)}));
   const trace=sample({...start,profile:profile.profile,map:city,hero:0},3);
   now+=Math.ceil(trace.ticks*1000/120)+200;
   const job=tx(()=>game.challenge(who,{...trace.body,retire:false}));
   const validated=replay(job.data);
   return {start,end:tx(()=>game.accept(who,job,validated))}
  }
  assert.equal(rows('province','week').length,0);
  const next=tx(()=>game.action(actor,'identity',entry(after.rev,'Brisas',13)));
  assert.equal(next.profile.coins,50001);
  assert.equal(rows()[0].team,12);
  const jan=simulate(actor,next,14);
  assert.equal(jan.end.identity.lockedUntil,Date.UTC(2027,1,1));
  assert.equal(rows('province','month')[0].team,13);
  assert.equal(rows('individual').length,1);
  db.prepare("UPDATE run_rules SET contract='8.1' WHERE id=?").run(normal.start.id);
  assert.equal(rows('map','all','points',0).length,0);
  db.prepare('UPDATE runs SET digest=NULL WHERE id=?').run(jan.start.id);
  assert.equal(rows().length,0);
  db.prepare("UPDATE runs SET digest='sintetico',abandoned=1 WHERE id=?").run(jan.start.id);
  assert.equal(rows().length,0);
  ok('Cortes UTC de semana y mes, sin traslado de marcas antiguas, contratos previos, retiradas y carreras sin comprobante excluidas.');
  // Más perfiles ficticios usando el mismo motor local. Sin añadir sujetos al portal.
  for(let team=0;team<16;team++){
   const who={uid:randomUUID(),role:'player',sid:token()};
   db.prepare('INSERT INTO players(uid,profile,rev,created,updated) VALUES(?,?,0,?,?)').run(who.uid,JSON.stringify(fresh()),now,now);
   const joined=tx(()=>game.action(who,'identity',entry(0,'Prueba'+team,team)));
   simulate(who,joined,5)
  }
  const provinces=rows(),individual=rows('individual'),top=rows('map','week','points',5);
  assert.equal(provinces.length,16);assert.equal(new Set(provinces.map(r=>r.team)).size,16);
  assert.equal(individual.length,16);assert.equal(top.length,5);
  assert.deepEqual(top,provinces.slice(0,5));assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
  ok('16 territorios con carreras reproducidas, clasificación individual y cinco primeras marcas de un mapa.');
  fs.writeFileSync(path.join(__dirname,'servidor.json'),JSON.stringify({sqlite:'memory',version,checks},null,2)+'\n')
 }finally{await app.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1});
