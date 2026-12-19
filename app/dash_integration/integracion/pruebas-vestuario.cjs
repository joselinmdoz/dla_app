'use strict';
// Dos clientes aislados y un servidor efímero en 127.0.0.1 con SQLite en memoria.
const assert=require('node:assert/strict');
const {createApp}=require('./servidor.cjs'),{client}=require('./pruebas.cjs');
const {token}=require('./reglas.cjs'),{sample}=require('./piloto.cjs');
const economy=require('../src/economia.js');
const {suitNames}=require('../src/perfil.js');
const op=(rev,hero,id,method)=>({rev,op:token(),data:{hero,id,method}});
async function test(){
 const testKey=token();let now=Date.now();
 const app=createApp({testKey,clock:()=>now});
 try{
  const url=await app.listen(0),device=()=>client(url,testKey);
  const a=device(),b=device(),admin=device();
  const {user}=await a.login('player');await b.login('player');await admin.login('admin');
  const legacy={
   owned:[[0,2],[0,5]],equipped:[2,5],coins:1150000,tickets:80,
   fragments:[[0,1,0,4,5,21],[0,2,5,7,11,0]]
  };
  // Solo afecta a la base sintética en memoria. Ningún saldo llega por HTTP.
  const before=(await a('profile',{})).profile;
  app.db.prepare('UPDATE players SET profile=? WHERE uid=?')
   .run(JSON.stringify({...before,...legacy}),user.uid);
  let state=await b('profile',{});
  for(const [key,value] of Object.entries(legacy))assert.deepEqual(state.profile[key],value);
  const initial=state.rev;
  await a('skin',op(initial,0,11,'coins'),400);
  await b('skin',op(initial,1,10,'equip'),409);
  await a('skin',op(initial,0,6,'fragments'),400);
  assert.equal((await a('profile',{})).rev,initial);
  let remaining=legacy.coins;
  const costs=[15000,35000,75000,150000,300000];
  for(const hero of [0,1])for(let id=6;id<=10;id++){
   const order=op(state.rev,hero,id,'coins');
   const results=await Promise.all([a('skin',order),b('skin',order)]);
   assert.equal(results.filter(r=>r.repeated).length,1);
   state=await b('profile',{});remaining-=costs[id-6];
   assert.equal(state.profile.coins,remaining);
   assert.equal(state.profile.tickets,legacy.tickets);
   assert.deepEqual(state.profile.fragments,legacy.fragments);
   assert.equal(state.profile.equipped[hero],id);
   assert.ok(state.profile.owned[hero].includes(id));
   await a('skin',op(state.rev,hero,id,'coins'),409)
  }
  assert.equal(remaining,0);
  await a('skin',op(state.rev,0,1,'coins'),422);
  await a('logout',{});await a.login('player');
  const reread=await a('profile',{});
  assert.deepEqual(reread.profile,state.profile);
  for(const hero of [0,1])for(const id of [legacy.equipped[hero],10]){
   state=await a('skin',op(state.rev,hero,id,'equip'));
   assert.equal(state.profile.equipped[hero],id)
  }
  for(const actor of [0,1]){
   const settings={actor,city:0,quality:1,alias:'',team:-1,music:20,fx:20,mute:true};
   const start=await b('start',{rev:state.rev,settings,rules:economy.version});
   const trace=sample({...start,profile:state.profile,hero:actor,map:0},10);
   now+=Math.ceil(trace.body.ticks*1000/120)+500;
   state=await b('finish',{...trace.body,retire:false});
   assert.deepEqual(state.profile.equipped,[10,10]);assert.deepEqual(state.profile.fragments,legacy.fragments);
   assert.deepEqual(state.profile.owned,reread.profile.owned)
  }
  const report=await admin('admin/stats',{});
  assert.equal(report.coinsSkins,1150000);assert.equal(report.skinsAcquired,10);
  assert.equal(report.skins.length,10);
  assert.deepEqual(report.heroes.map(x=>x.name),['Dani','Leo']);
  for(const d of report.skins){
   assert.equal(d.name,['Dani','Leo'][d.hero]);assert.equal(d.design,suitNames[d.hero][d.skin]);
   assert.equal(d.rarity,economy.rarities[d.skin-5]);
   assert.equal(d.bought,1);assert.equal(d.collected,0)
  }
  const {csv}=app.tx(()=>app.prizes.admin('admin/export',{table:'skins'},{role:'admin',uid:'prueba'},now));
  for(const name of ['Dani','Leo','Dragón Imperial','Fénix'])assert.ok(csv.includes(name));
  const simulator=require('./simulador.cjs');
  assert.equal(simulator.forecast(simulator.defaults).skins.length,5);
  for(let roll=0;roll<100;roll++)for(const hero of [0,1]){
   const sequence=[roll,hero,0],drop=economy.draw(()=>sequence.shift());
   assert.ok(drop.id>=1&&drop.id<=5);assert.equal(drop.hero,hero)
  }
  console.log('OK · perfil V10, diez diseños, compras simultáneas, reingreso, dos carreras, estadísticas y CSV. Fichas limitadas a 1–5.')
 }finally{await app.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
