'use strict';
// Dos clientes aislados en memoria, sin tocar ninguna carpeta de cuentas.
// Solo en este proceso de pruebas fijamos los índices de los lotes de fichas.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {createApp}=require('../../integracion/servidor.cjs'),{client}=require('../../integracion/pruebas.cjs'),
 {token}=require('../../integracion/reglas.cjs'),{sample}=require('../../integracion/piloto.cjs');
const random=crypto.randomInt;
crypto.randomInt=n=>n===100000?91799:n===100||n===2?0:random(n);
try{require('../../integracion/premios.cjs')}finally{crypto.randomInt=random}
(async()=>{
 const testKey=token();let now=Date.now();
 const app=createApp({testKey,clock:()=>now}),checks=[];
 try{
  const host=await app.listen(0),a=client(host,testKey),b=client(host,testKey),other=client(host,testKey);
  const {user:{uid}}=await a.login('player');await b.login('player');await other.login('other');
  const initial=app.game.row(uid).profile;
  initial.coins=80000;initial.fragments[0][1]=3;initial.fragments[1][1]=5;
  app.db.prepare('UPDATE players SET profile=? WHERE uid=?').run(JSON.stringify(initial),uid);
  const op=(rev,data)=>({rev,op:token(),data});
  const nick=(rev,alias,price)=>op(rev,{alias,team:7,price,visible:true});
  await other('identity',nick(0,'Tamarindo',0));
  const first=await a('identity',nick(0,'Coral10',0));assert.equal(first.profile.coins,80000);
  const suit=(rev,hero,id,method)=>op(rev,{hero,id,method});
  await b('skin',suit(1,0,1,'fragments'),422);
  await b('skin',suit(1,1,2,'fragments'),422);
  await b('skin',suit(1,1,5,'coins'),422);
  await b('skin',op(1,{hero:0,id:5,method:'coins',price:1}),400);
  const buy=suit(1,0,1,'coins');
  const receipts=await Promise.all([a('skin',buy),b('skin',buy)]);
  assert.equal(receipts.filter(x=>x.repeated).length,1);
  for(const x of receipts){
   assert.equal(x.profile.coins,65045);assert.equal(x.profile.fragments[0][1],0);assert.deepEqual(x.profile.owned[0],[0,1]);
   assert.equal(x.receipt.converted,45);assert.equal(x.rev,2)
  }
  await a('skin',suit(2,0,1,'coins'),409);
  await b('skin',suit(1,1,1,'fragments'),409);
  const y=await b('skin',suit(2,1,1,'fragments'));
  assert.equal(y.profile.coins,65045);assert.equal(y.profile.fragments[1][1],0);
  assert.deepEqual(y.profile.equipped,[1,1]);assert.equal(y.profile.tickets,0);
  checks.push('Compra concurrente única, coste íntegro, conversión de 3 fichas, método, revisión, canje exclusivo y saldo');
  await a('identity',nick(3,'Tamarindo',50000),409);
  await b('identity',nick(3,'Limon10',0),409);
  assert.equal((await a('profile',{})).profile.coins,65045);
  const name=nick(3,'Limon10',50000);
  await Promise.all([a('identity',name),b('identity',name)]);
  const g=await b('profile',{});assert.equal(g.rev,4);assert.equal(g.profile.coins,15045);
  assert.deepEqual(g.profile.equipped,[1,1]);assert.equal((await a('session')).user.uid,uid);
  await a('identity',nick(4,'Cilantro',50000),422);
  checks.push('Nombre ocupado, precio manipulado y saldo insuficiente sin cargos. Cambio válido con reintento único');
  const settings={city:15,actor:1,quality:1,music:40,fx:55,mute:false,alias:'Limon10',team:7};
  for(let i=0;i<10;i++){
   const p=await a('profile',{});if(p.wallet.pending.length)break;
   const start={settings,op:token(),rev:p.rev,equal:false,rules:'10.0'};
   const grant=await a('start',start),again=await a('start',start);
   assert(again.repeated);assert.equal(again.id,grant.id);assert.equal(again.nonce,grant.nonce);
   await b('start',start,409);await b('skin',suit(grant.rev,1,0,'equip'),409);
   const trace=sample({...grant,profile:p.profile,hero:1,map:15},60);
   const body={...trace.body,retire:false};now+=Math.ceil(body.ticks*1000/120)+500;
   const final=await a('finish',body);
   assert.equal(final.receipt.score,trace.score);assert.equal(final.receipt.boxes,trace.boxes);
   await a('start',start,409);
  }
  checks.push('Reintento de salida de la misma sesión, bloqueo entre dispositivos y reproducción de carrera de Leo con skin');
  const x=await b('profile',{}),n=x.wallet.pending.length;assert(n>0);
  const open=op(x.rev,{first:x.wallet.pending[0],amount:n});
  const [z,retry]=await Promise.all([a('open',open),b('open',open)]);
  assert(z.repeated||retry.repeated);assert.deepEqual(retry.receipt,z.receipt);
  assert.equal(z.profile.coins,x.profile.coins+n*30);assert.equal(z.profile.opened,n);assert.equal(z.wallet.pending.length,0);
  assert.equal(z.receipt.drops[0].converted,n*30);assert.equal(z.receipt.drops[0].amount,2*n);
  assert.equal(app.db.prepare("SELECT COUNT(*) n FROM prize_boxes WHERE kind='tickets' AND converted=30 AND version='v10.1'").get().n,n);
  await b('open',op(z.rev,open.data),409);
  checks.push('Lote de fichas de skin ya adquirida, v10.1, recibo y libro consistentes. Reapertura y pago duplicado bloqueados');
  const audit=await a('archive',op(z.rev,{metres:10000,best:90000000,goals:288,runs:700,hero:1,city:15}));
  assert.equal(audit.profile.coins,z.profile.coins);assert.equal(audit.profile.record,z.profile.record);
  assert.equal((await other('profile',{})).profile.coins,0);
  checks.push('El historial no verificado nunca concede saldo ni altera la marca oficial');
  fs.writeFileSync(path.join(__dirname,'comercio.json'),JSON.stringify({db:'memory',checks},null,2));console.log(checks)
 }finally{await app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
