'use strict';
// Simulación reproducible de la economía virtual. No usa cuentas ni red.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const econ=require('../../../src/economia.js'),data=require('./pista.json');
const seed=16122026,draws=1000000,paths=1000;
function randomInt(s){
 return max=>{
  s=(s+0x6D2B79F5)>>>0;
  let x=Math.imul(s^(s>>>15),1|s);
  x^=x+Math.imul(x^(x>>>7),61|x);
  return Math.floor(((x^(x>>>14))>>>0)/4294967296*max)
 }
}
const sum=arr=>arr.reduce((s,x)=>s+x,0),round=x=>Math.round(1000*x)/1000;
const rate=econ.ticketWeight/100000,tierIds=econ.skins.map((_,i)=>i).filter(econ.hasDrops);
const skins=tierIds.map(id=>({
 id,rarity:econ.rarities[id],coins:econ.skinPrices[id],fragments:econ.skins[id],duplicate:econ.duplicateValue[id],
 probability:rate*econ.skinWeights[id]/200,expectedBoxes:round(econ.expectedBoxes(id)),
 fragmentsPer1000:round(1000*rate*econ.skinWeights[id]/200*(econ.batch[id]+.5))
}));
const mature=sum(skins.map(s=>s.fragmentsPer1000*s.duplicate*2))/1000;
const allSkins=2*sum(econ.skinPrices),workshop=6*sum(econ.prices);
for(let i=1;i<skins.length;i++){
 assert.ok(skins[i].fragmentsPer1000<skins[i-1].fragmentsPer1000);
 assert.ok(skins[i].expectedBoxes>skins[i-1].expectedBoxes)
}
function describe({agent,level,tier,rows}){
 const total=i=>sum(rows.map(r=>r[i])),n=rows.length,minutes=total(0)/60,boxes=total(2),coins=total(1);
 const coinValue=(1-rate)*sum(econ.values.map((_,i)=>econ.coin(()=>i,tier)))/econ.values.length;
 const income=coins+boxes*coinValue,perMin=income/minutes,bpm=boxes/minutes;
 return {agent,level,tier,n,truncated:total(5),seconds:round(total(0)/n),metres:round(total(3)/n),goals:round(total(4)/n),
  coinsRun:round(coins/n),coinsMin:round(coins/minutes),boxesRun:round(boxes/n),boxesMin:round(bpm),
  totalRun:round(income/n),totalMin:round(perMin),withPausesMin:round(income/(minutes+n/15)),
  duplicateMin:round(bpm*mature),inflationPct:round(100*boxes*mature/income),
  minutesFirstPack:round(1/(rate*bpm)),renameMinutes:round(econ.renamePrice/perMin),
  workshopMinutes:round(workshop/perMin),upgradeMinutes:econ.prices.map(c=>round(c/perMin)),
  directCatalogueHours:round(allSkins/perMin/60),
  bySkin:skins.map(({id,coins})=>({id,coinMinutes:round(coins/perMin),fragmentMinutes:round(econ.expectedBoxes(id)/bpm)}))}
}
const profiles=data.profiles.map(describe),levels=data.levels.map(describe);
const columns=['level','n','seconds','coinsRun','coinsMin','boxesRun','boxesMin','totalRun','totalMin','goals','inflationPct'];
fs.writeFileSync(path.join(__dirname,'niveles.tsv'),[columns,...levels.map(r=>columns.map(k=>r[k]))].map(row=>row.join('\t')).join('\n')+'\n');
function sample(){
 const int=randomInt(seed),byHero=[Array(6).fill(0),Array(6).fill(0)],units=Array(6).fill(0);
 let packs=0,coins=0,converted=0;
 for(let i=0;i<draws;i++){
  if(int(100000)<econ.ticketWeight){
   const {hero,id,amount}=econ.draw(int);
   byHero[hero][id]++;units[id]+=amount;converted+=amount*econ.duplicateValue[id];packs++
  }else coins+=econ.coin(int)
 }
 assert.ok(Math.abs(packs/draws-rate)<.001);
 for(const s of skins)for(const h of byHero)assert.ok(Math.abs(h[s.id]/draws-s.probability)<.0005);
 return {draws,packs,byHero,units,coins,convertedIfAllOwned:converted}
}
function stats(a){
 a.sort((a,b)=>a-b);
 return {mean:round(sum(a)/a.length),p50:round(a[Math.ceil(.5*a.length)-1]),p90:round(a[Math.ceil(.9*a.length)-1])}
}
// Mantener la misma secuencia para las dos decisiones. Se compran primero las
// apariencias ya canjeables, luego las más baratas que se puedan pagar.
const designs=tierIds.flatMap(id=>[0,1].map(hero=>({id,hero})));
function scenario({rows,level,tier,agent}){
 const int=randomInt(seed+level*100+tier),measures={},track=(key,val)=>(measures[key]??=[]).push(val);
 for(let j=0;j<paths;j++){
  const mixed=econ.migrate({coins:0}),only=econ.migrate({coins:0});
  const unlocked=()=>mixed.owned[0].length+mixed.owned[1].length-2;
  let done=0,played=0,time=0,first=false,earned=0,fromExtras=0;
  const met=new Set(),costs={rename:econ.renamePrice,workshop,firstUpgrade:econ.prices[0]};
  while(done<10||!met.has('workshop')){
   const [sec,coins,boxes]=rows[int(rows.length)];
   if(played++)time+=4;time+=sec;earned+=coins;mixed.coins+=coins;only.coins+=coins;
   const minute=time/60;
   for(let k=0;k<boxes;k++){
    if(int(100000)<econ.ticketWeight){
     const prize={kind:'tickets',...econ.draw(int)};
     econ.grant(only,econ.receipt(),prize);
     const {hero,id}=prize;
     if(only.fragments[hero][id]===econ.skins[id]){
      assert.equal(econ.purchase(only,hero,id,'fragments').kind,'skin');
      if(!done++)track('firstFragments',minute);
      if(hero===0)track('id'+id,minute);
      if(done===10)track('allFragments',minute)
     }
     fromExtras+=econ.grant(mixed,econ.receipt(),prize).converted
    }else{
     const amount=econ.coin(int,tier);earned+=amount;mixed.coins+=amount;only.coins+=amount
    }
   }
   for(const [label,price] of Object.entries(costs))if(!met.has(label)&&earned>=price){
    track(label,minute);met.add(label)
   }
   if(unlocked()<10){
    for(const method of ['fragments','coins'])for(const {hero,id} of designs){
     if(mixed.owned[hero].includes(id))continue;
     if(method==='coins'?mixed.coins<econ.skinPrices[id]:mixed.fragments[hero][id]<econ.skins[id])continue;
     const r=econ.purchase(mixed,hero,id,method);
     assert.equal(r.kind,'skin');fromExtras+=r.converted
    }
    if(!first&&unlocked()){track('firstMixed',minute);first=true}
    if(unlocked()===10){track('allMixed',minute);track('convertedUntilMixed',fromExtras);track('balanceAfterMixed',mixed.coins)}
   }
   if(played>100000)throw Error('Progresión inesperadamente lenta')
  }
 }
 for(const values of Object.values(measures))assert.equal(values.length,paths);
 return {agent,level,tier,...Object.fromEntries(Object.entries(measures).map(([k,v])=>[k,stats(v)]))}
}
const runs=data.profiles.filter(p=>p.tier===0&&p.level!==30).map(scenario);
const result={scenarioScope:"Diseños con fichas 1–5 por héroe. El coste directo del catálogo incluye también los diseños 6–10.",seed,paths,engine:data.engine,economy:econ,allSkins,workshop,extraPerBox:mature,skins,profiles,runs,sample:sample()};
fs.writeFileSync(path.join(__dirname,'balance.json'),JSON.stringify(result,null,2)+'\n');
console.table(profiles.map(({agent,level,tier,seconds,coinsRun,coinsMin,boxesRun,boxesMin,totalRun,totalMin,inflationPct})=>({agent,level,tier,seconds,coinsRun,coinsMin,boxesRun,boxesMin,totalRun,totalMin,inflationPct})));
console.table(runs.map(r=>({level:r.level,firstMixed:r.firstMixed.p50,allMixed:r.allMixed.p50,allFragments:r.allFragments.p50,mythic:r.id5.p50})));
console.log(result.sample)
