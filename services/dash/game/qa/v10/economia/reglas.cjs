'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const e=require('../../../src/economia.js'),engine=require('../../../integracion/motor.cjs');
const newWallet=(props={})=>e.migrate({coins:0,...props});
const report={engine:engine.version,profiles:0,insufficient:0,legacy:0,duplicates:0,exactWeights:[],replays:0};
const old=[0,1,2,3,4,6],initial=engine.fresh();
assert.equal(e.total(initial),0);assert.deepEqual(initial.owned,[[0],[0]]);
assert.deepEqual(e.prices,[400,1200,3000,6000,11000]);assert.equal(e.renamePrice,50000);
for(const [hero,id,method] of [[0,5,'equip'],[1,0,'coins'],[0,-1,'coins'],[true,1,'coins'],[1,1,'cash'],[0,1.5,'coins']]){
 const p=newWallet(),before=structuredClone(p);
 assert.ok(['changed','invalid'].includes(e.purchase(p,hero,id,method)));
 assert.deepEqual(p,before)
}
for(const hero of [0,1]){
 for(let id=1;id<=5;id++){
  const price=e.skinPrices[id],need=e.skins[id],factor=e.duplicateValue[id];
  const previous={coins:2900,tickets:old[id],earned:190,opened:33,owned:[[0],[0]],equipped:[0,0]};
  previous.owned[1-hero].push(id);previous.equipped[1-hero]=id;
  const p=e.migrate(structuredClone(previous)),copy=structuredClone(p);
  assert.deepEqual(e.migrate(p),copy);delete copy.fragments;assert.deepEqual(copy,previous);
  assert.equal(e.purchase(p,hero,id,'fragments').tickets,-old[id]);assert.equal(p.tickets,0);
  assert.equal(e.purchase(e.migrate(p),hero,id,'fragments'),'changed');assert.equal(p.coins,2900);
  for(const method of ['coins','fragments']){
   const w=newWallet({coins:method==='coins'?price:0}),other=1-hero;
   w.fragments[other][id]=need;
   w.fragments[hero][id]=method==='coins'?need-1:need;
   const r=e.purchase(w,hero,id,method);
   assert.equal(r.kind,'skin');assert.equal(w.equipped[hero],id);assert.equal(w.fragments[other][id],need);
   assert.equal(w.fragments[hero][id],0);assert.equal(w.coins,method==='coins'?factor*(need-1):0);
   assert.deepEqual(r,JSON.parse(JSON.stringify(r)));
   const bought=structuredClone(w);
   for(const path of ['coins','fragments'])assert.equal(e.purchase(w,hero,id,path),'changed');
   assert.deepEqual(w,bought);report.replays+=2;
   assert.equal(e.purchase(w,hero,0,'equip').coins,0);assert.equal(e.purchase(w,hero,id,'equip').coins,0);
   assert.deepEqual(w,bought);report.profiles++;
   const reward=e.receipt();
   assert.equal(e.grant(w,reward,{kind:'tickets',hero,id,amount:2}).converted,2*factor);
   assert.equal(w.coins,bought.coins+2*factor);assert.equal(w.fragments[hero][id],0);report.duplicates++
  }
  for(let have=0;have<=need;have++){
   const w=newWallet({coins:price-1});w.fragments[hero][id]=have;w.fragments[1-hero][id]=need;
   const before=structuredClone(w);
   assert.equal(e.purchase(w,hero,id,'coins'),'low');assert.deepEqual(w,before);report.insufficient++;
   if(have<need){
    assert.equal(e.purchase(w,hero,id,'fragments'),'low');assert.deepEqual(w,before);report.insufficient++;
   }
   const tickets=Math.ceil((need-have)*old[id]/need);
   w.tickets=tickets;
   const result=e.purchase(w,hero,id,'fragments');
   assert.equal(result.kind,'skin');assert.equal(w.tickets,0);assert.equal(w.fragments[hero][id],0);
   assert.equal(result.converted,factor*(have+Math.floor(tickets*need/old[id])-need));
   assert.equal(w.coins,price-1+result.converted);assert.equal(w.fragments[1-hero][id],need);
   assert.deepEqual(e.migrate(structuredClone(w)),w);report.legacy++
  }
  const v=newWallet(),batch=e.receipt(),a=e.receipt(),b=e.receipt();
  v.fragments[hero][id]=need-1;
  for(const receipt of [a,b])e.grant(v,receipt,{kind:'tickets',hero,id,amount:3});
  e.merge(batch,a);e.merge(batch,b);
  assert.deepEqual(batch.drops,[{hero,id,amount:6,converted:5*factor}]);
  assert.equal(v.fragments[hero][id],need);assert.equal(v.coins,5*factor);assert.equal(batch.coins,v.coins);
  assert.equal(e.purchase(v,hero,id,'fragments').coins,0);assert.equal(v.coins,5*factor);report.duplicates++
 }
}
// Enumeración exacta de los 400 resultados de la rama de fichas.
for(let i=0;i<100;i++)for(let h=0;h<2;h++)for(let j=0;j<2;j++){
 const seq=[i,h,j],drop=e.draw(()=>seq.shift());
 assert.equal(drop.hero,h);assert.equal(drop.amount,e.batch[drop.id]+j);
 report.exactWeights[drop.id-1]=(report.exactWeights[drop.id-1]||0)+1
}
assert.deepEqual(report.exactWeights,e.skinWeights.slice(1).map(w=>4*w));
const all=newWallet({tickets:32});
for(const hero of [0,1])for(let id=1;id<6;id++)assert.equal(e.purchase(all,hero,id,'fragments').kind,'skin');
assert.equal(all.tickets,0);assert.equal(all.owned.flat().length,12);
fs.writeFileSync(path.join(__dirname,'reglas.json'),JSON.stringify(report,null,2)+'\n');console.log(report)
