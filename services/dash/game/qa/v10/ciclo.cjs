'use strict';
// Proceso efímero de QA. Se recorre el flujo HTTP completo con la franja de prueba
// de $10 en memoria, sin un endpoint de emisión, bases persistentes ni ventas.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {createApp}=require('../../integracion/servidor.cjs'),{client}=require('../../integracion/pruebas.cjs'),
 {token}=require('../../integracion/reglas.cjs'),{sample}=require('../../integracion/piloto.cjs');
const random=crypto.randomInt;
crypto.randomInt=n=>n===100000?99999:random(n);
try{require('../../integracion/premios.cjs')}finally{crypto.randomInt=random}
(async()=>{
 const testKey=token();let now=Date.now();
 const app=createApp({testKey,clock:()=>now}),checks=[];
 try{
  const host=await app.listen(0),api=()=>client(host,testKey);
  const a=api(),b=api(),office=api(),teller=api(),other=api();
  const {user}=await a.login('player');await b.login('player');await office.login('admin');
  await teller.login('staff');await other.login('staff2');
  const {defaults}=await office('admin/campaigns',{});
  const {config}=await office('admin/configure',{...defaults,active:true,budget:1000,perPlayer:2});
  const settings={alias:'Cuba10',city:2,team:12,quality:1,actor:0,mute:true,music:50,fx:50};
  let id=null;
  for(let i=0;i<12;i++){
   const p=await a('profile',{});
   const start=await a('start',{settings,rev:p.rev,rules:'10.0',op:token(),equal:false});
   const trace=sample({...start,map:2,hero:0,profile:p.profile},72);
   now+=Math.ceil(trace.ticks*1000/120)+500;
   const result=await a('finish',{...trace.body,retire:false});
   assert.equal(result.receipt.boxes,trace.boxes);
   if(trace.boxes>0&&app.db.prepare('SELECT campaign FROM prize_runs WHERE runId=?').get(start.id).campaign===config.id){id=start.id;break}
  }
  assert(id,'El piloto no consiguió una carrera con caja promocional de ensayo');
  checks.push('Caja asociada a una partida elegible realmente reproducida por el servidor');
  const p=await b('profile',{}),op={rev:p.rev,op:token(),data:{first:p.wallet.pending[0],amount:p.wallet.pending.length}};
  const [x,y]=await Promise.all([a('open',op),b('open',op)]);
  assert.deepEqual(x.wallet,y.wallet);assert.equal(x.wallet.coupons.length,1);
  const [c]=x.wallet.coupons;assert.equal(c.cents,1000);assert.equal(c.product,'DLA-15');
  assert.equal(c.runId,id);assert(c.test&&c.code.startsWith('PRUEBA'));assert.equal(c.owner,user.uid);
  assert.equal(c.version,'v10.1');assert.equal(x.receipt.coupons,1);assert.equal(x.wallet.pending.length,0);
  checks.push('Reintento simultáneo, emisión única NO CANJEABLE de 15×15×15, franja 99999 elegida solo en esta prueba');
  await office('admin/configure',{...config,active:false,terms:'Nuevas condiciones de prueba sin valor comercial'});
  assert.deepEqual((await b('profile',{})).wallet.coupons[0],c);
  checks.push('La revisión posterior y la pausa de la campaña no alteran el cupón ya emitido');
  const query=async api=>(await api('staff/query',{code:c.code})).ticket;
  const [one,two]=await Promise.all([query(teller),query(other)]);
  const pay=(ticket,reference)=>({ticket,reference,owner:user.uid,confirm:true});
  await teller('staff/redeem',{...pay(one,'TEST-1'),owner:'distinto'},409);
  await other('staff/redeem',{...pay(two,'TEST-2'),confirm:false},422);
  assert.equal((await b('profile',{})).wallet.coupons[0].state,'available');
  const outcomes=await Promise.all([teller('staff/redeem',pay(one,'TEST-1')).catch(e=>e),other('staff/redeem',pay(two,'TEST-2')).catch(e=>e)]);
  assert.equal(outcomes.filter(s=>s.coupon?.state==='redeemed').length,1);
  const fail=outcomes.find(s=>s instanceof Error);assert.equal(fail?.actual,409);
  assert.equal((await b('profile',{})).wallet.coupons[0].state,'redeemed');assert.equal(await query(teller),null);
  checks.push('Sin descuento al consultar, titular erróneo o falta de confirmación. Dos empleados simultáneos, un solo canje de ensayo y cartera actualizada');
  fs.writeFileSync(path.join(__dirname,'ciclo.json'),JSON.stringify({isolated:true,source:'HTTP + SQLite en memoria',checks},null,2));
  console.log(checks)
 }finally{await app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
