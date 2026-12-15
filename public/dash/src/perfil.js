'use strict';
// Datos puramente locales. El servicio de competición nunca importa este libro.
const suitNames=[['Original','Guajiro','Deportista','Aviador','Tropical','Élite'],['Original','Guajiro','Explorador','Aviador','Tropical','Élite']];
const ticketCost=[0,1,2,3,4,6];
function aliasOf(value){
 if(typeof value!=='string')return '';
 const alias=value.normalize('NFKC').trim().replace(/ +/g,' ');
 if(!/^[a-záéíóúüñ0-9_ ]{2,16}$/i.test(alias))return '';
 const plain=alias.normalize('NFD').replace(/[\u0300-\u036f _]/g,'').toLowerCase().replace(/0/g,'o').replace(/1/g,'i').replace(/3/g,'e').replace(/4/g,'a');
 return !plain||/admin|moderador|oficial|soporte|dlaenvios|mierda|puta|pendejo|maricon|singao/.test(plain)?'':alias
}
const validRegion=n=>Number.isInteger(n)&&n>=0&&n<16;
function periods(when){
 const d=new Date(when),ym=d.toISOString().slice(0,7);
 d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);
 return ['all',ym,d.toISOString().slice(0,10)]
}
// Conservamos la unión de los cinco mejores por mapa y del mejor por
// representación, para dos escalas y tres períodos. Cada carrera se guarda una vez.
function scoreBook(input,now=Date.now()){
 const dates=periods(now),rows=[],seen=new Set(),best=new Set();
 if(!Array.isArray(input))return [];
 for(const r of input){
  if(!r||!validRegion(r.map)||!Number.isSafeInteger(r.at)||r.at<=0||r.at>8640000000000000||seen.has(r.at)||!validGoalNumber(r.points)||!validGoalNumber(r.skill))continue;
  seen.add(r.at);
  rows.push({map:r.map,hero:r.hero===1?1:0,level:max(1,goalInt(r.level)),at:r.at,alias:aliasOf(r.alias),team:validRegion(r.team)?r.team:-1,points:goalInt(r.points),skill:goalInt(r.skill)})
 }
 for(const key of ['points','skill']){
  rows.sort((a,b)=>b[key]-a[key]||a.at-b.at);
  const sizes=new Map();
  for(const r of rows)for(const p of periods(r.at))if(dates.includes(p)){
   const map=p+'m'+r.map,team=p+'t'+r.team;
   if((sizes.get(map)||0)<5){sizes.set(map,(sizes.get(map)||0)+1);best.add(r)}
   if(r.team>=0&&!sizes.has(team)){sizes.set(team,1);best.add(r)}
  }
 }
 return [...best].sort((a,b)=>b.at-a.at)
}
function recordLocal(s){
 if(s.ranked||!s.loss||!s.time)return;
 s.ranked=true;
 const row={at:Date.now(),map:s.area,team:prefs.team,alias:prefs.alias,hero:s.logbook.hero,level:s.startLevel,points:Math.floor(s.score),skill:skillScore(s)};
 prefs.ranking=scoreBook([row,...prefs.ranking])
}
function rewardState(src={}){
 const owned=[0,1].map(i=>[...new Set([0,...(Array.isArray(src.owned?.[i])?src.owned[i]:[]).filter(k=>Number.isInteger(k)&&k>0&&k<6)])]);
 const earned=goalInt(src.earned),opened=min(earned,goalInt(src.opened));
 const guestRewards=(Array.isArray(src.guestRewards)?src.guestRewards:[]).slice(0,150).map(x=>({coins:goalInt(x?.coins),tickets:goalInt(x?.tickets),amount:goalInt(x?.amount),opened:min(8640000000000000,goalInt(x?.opened))}));
 return {guestRewards,alias:aliasOf(src.alias),team:validRegion(src.team)?src.team:-1,ranking:scoreBook(src.ranking),
  mastery:[0,1,2].map(i=>goalInt(src.mastery?.[i])),tickets:goalInt(src.tickets),earned,opened,owned,
  equipped:owned.map((v,i)=>v.includes(src.equipped?.[i])?src.equipped[i]:0),
  lastPrize:src.lastPrize?{amount:goalInt(src.lastPrize.amount),coins:goalInt(src.lastPrize.coins),tickets:goalInt(src.lastPrize.tickets)}:null}
}
function syncRewards(saved,base){
 const db=rewardState(saved);
 db.earned+=max(0,prefs.earned-(base.earned||0));
 db.ranking=scoreBook([...db.ranking,...prefs.ranking]);
 db.mastery=db.mastery.map((n,i)=>max(n,prefs.mastery[i]));
 for(const k of ['alias','team'])if(prefs[k]!==base[k])db[k]=prefs[k];
 Object.assign(prefs,db)
}
function pendingCount(){return prefs.earned-prefs.opened}
function fairInt(size){
 const x=new Uint32Array(1),bound=4294967296-4294967296%size;
 do{crypto.getRandomValues(x)}while(x[0]>=bound);
 return x[0]%size
}
const virtualAmounts=[10,15,20,25,30,35,45,60];
function rollBoxes(amount){
 let coins=0,tickets=0;
 for(let i=0;i<amount;i++){
  if(fairInt(100)<5){const t=fairInt(100);tickets+=t<65?1:t<90?2:3}
  else coins+=prizeValue(virtualAmounts[fairInt(virtualAmounts.length)])
 }
 return {amount,coins,tickets}
}
// La apertura reclama un intervalo de números consecutivos. Un segundo
// clic que intentase usar el mismo inicio ya no puede consumirlo.
function claimBoxes(start,amount){
 reconcile();
 if(start!==prefs.opened||!Number.isSafeInteger(amount)||amount<1||amount>pendingCount())return 'changed';
 const prize=rollBoxes(amount),prior=prefs.lastPrize,log=prefs.guestRewards;
 prefs.guestRewards=[{...prize,opened:Date.now()},...log.slice(0,149)];
 prefs.opened+=amount;prefs.coins+=prize.coins;prefs.tickets+=prize.tickets;prefs.lastPrize=prize;
 if(storePrefs(true))return prize;
 prefs.guestRewards=log;prefs.opened-=amount;prefs.coins-=prize.coins;prefs.tickets-=prize.tickets;prefs.lastPrize=prior;
 return 'storage'
}
function wearPurchase(hero,id){
 reconcile();
 if(![0,1].includes(hero)||!Number.isInteger(id)||id<0||id>5)return 'invalid';
 const list=prefs.owned[hero],cost=list.includes(id)?0:ticketCost[id],prior=prefs.equipped[hero];
 if(prefs.tickets<cost)return 'low';
 if(cost){prefs.tickets-=cost;list.push(id)}
 prefs.equipped[hero]=id;
 if(storePrefs(true))return 'ok';
 if(cost){prefs.tickets+=cost;list.pop()}
 prefs.equipped[hero]=prior;return 'storage'
}
// Web Locks en HTTPS, una transacción de escritura exclusiva en la LAN HTTP.
function walletTurn(work){
 if(navigator.locks?.request)return navigator.locks.request(keyName,work);
 if(!globalThis.indexedDB)return Promise.resolve().then(work);
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open(keyName+'.turn',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('turn');
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
   const db=open.result,tx=db.transaction('turn','readwrite'),req=tx.objectStore('turn').get('mutex');
   req.onsuccess=()=>{try{resolve(work())}catch(e){reject(e)}};
   tx.onabort=()=>reject(tx.error);tx.oncomplete=()=>db.close()
  }
 })
}
