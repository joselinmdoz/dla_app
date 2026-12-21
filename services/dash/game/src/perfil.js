'use strict';
// Datos puramente locales. El servicio de competición nunca importa este libro.
const suitNames=[['Original','Guajiro','Deportista','Aviador','Tropical','Élite','Aventurero','Pelotero','Corsario del Caribe','Samurai','Dragón Imperial'],['Original','Guajiro','Explorador','Aviador','Tropical','Élite','Marinerito','Chef','Hechicero','Guardián de Hielo','Fénix']];
if(typeof module!=='undefined'&&module.exports)module.exports={suitNames};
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
  rows.push({...(r.equal===true?{equal:true}:{} ),map:r.map,hero:r.hero===1?1:0,level:max(1,goalInt(r.level)),at:r.at,alias:aliasOf(r.alias),team:validRegion(r.team)?r.team:-1,points:goalInt(r.points),skill:goalInt(r.skill)})
 }
 for(const key of ['points','skill']){
  rows.sort((a,b)=>b[key]-a[key]||a.at-b.at);
  const sizes=new Map();
  for(const r of rows)for(const p of periods(r.at))if(dates.includes(p)){
   const group=p+Number(!!r.equal),map=group+'m'+r.map,team=group+'t'+r.team,person=group+'u'+(r.alias||'').toLowerCase();
   if(!sizes.has(person)){sizes.set(person,1);best.add(r)}
   if((sizes.get(map)||0)<5){sizes.set(map,(sizes.get(map)||0)+1);best.add(r)}
   if(r.team>=0&&!sizes.has(team)){sizes.set(team,1);best.add(r)}
  }
 }
 return [...best].sort((a,b)=>b.at-a.at)
}
function recordLocal(s){
 if(s.ranked||!s.loss||!s.time)return;
 s.ranked=true;
 const row={...(s.equal?{equal:true}:{}),at:Date.now(),map:s.area,team:prefs.team,alias:prefs.alias,hero:s.logbook.hero,level:s.startLevel,points:Math.floor(s.score),skill:skillScore(s)};
 prefs.ranking=scoreBook([row,...prefs.ranking])
}
function savedPrize(r){
 if(r?.kind==='skin'&&dashEconomy.valid(r.hero,r.id)&&['coins','fragments'].includes(r.method)){
  return {kind:'skin',hero:r.hero,id:r.id,method:r.method,coins:Number.isSafeInteger(r.coins)?r.coins:0,
   tickets:-goalInt(-r.tickets),fragments:-goalInt(-r.fragments),converted:goalInt(r.converted)}
 }
 const drops=(Array.isArray(r?.drops)?r.drops:[]).slice(0,10)
  .filter(d=>d?.id&&dashEconomy.valid(d.hero,d.id)&&dashEconomy.hasDrops(d.id))
  .map(d=>({hero:d.hero,id:d.id,amount:goalInt(d.amount),converted:goalInt(d.converted)}));
 return {amount:goalInt(r?.amount),coins:goalInt(r?.coins),tickets:goalInt(r?.tickets),coupons:0,drops}
}
function rewardState(src={}){
 const earned=goalInt(src.earned),opened=min(earned,goalInt(src.opened));
 const guestRewards=(Array.isArray(src.guestRewards)?src.guestRewards:[]).slice(0,150)
  .map(x=>({...savedPrize(x),opened:min(8640000000000000,goalInt(x?.opened))}));
 return dashEconomy.migrate({guestRewards,alias:aliasOf(src.alias),team:validRegion(src.team)?src.team:-1,ranking:scoreBook(src.ranking),
  mastery:[0,1,2].map(i=>goalInt(src.mastery?.[i])),earned,opened,owned:src.owned,equipped:src.equipped,
  tickets:src.tickets,fragments:src.fragments,lastPrize:src.lastPrize?savedPrize(src.lastPrize):null})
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
function walletCopy(){
 return dashEconomy.migrate({owned:prefs.owned,equipped:prefs.equipped,fragments:prefs.fragments,tickets:prefs.tickets,coins:prefs.coins})
}
function rollBoxes(amount,wallet=walletCopy(),randomInt=fairInt){
 const prize=dashEconomy.receipt();
 for(let i=0;i<amount;i++){
  const draw=randomInt(100000)<dashEconomy.ticketWeight?
   {kind:'tickets',...dashEconomy.draw(randomInt)}:{kind:'coins',amount:dashEconomy.coin(randomInt,upgradeLevel('box'))};
  dashEconomy.grant(wallet,prize,draw)
 }
 return prize
}
// Se prepara en una copia y se confirma en una sola escritura, incluido el historial.
function saveWallet(wallet,receipt){
 const prev=Object.fromEntries(Object.keys(wallet).map(k=>[k,prefs[k]]));
 if(receipt){
  prev.guestRewards=prefs.guestRewards;
  wallet.guestRewards=[{...receipt,opened:Date.now()},...prefs.guestRewards.slice(0,149)]
 }
 Object.assign(prefs,wallet);
 if(storePrefs(true))return true;
 Object.assign(prefs,prev);return false
}
// La apertura reclama un intervalo de números consecutivos. Un segundo
// clic que intentase usar el mismo inicio ya no puede consumirlo.
function claimBoxes(start,amount){
 reconcile();
 if(start!==prefs.opened||!Number.isSafeInteger(amount)||amount<1||amount>pendingCount())return 'changed';
 const wallet=walletCopy(),prize=rollBoxes(amount,wallet);
 wallet.opened=start+amount;wallet.lastPrize=prize;
 return saveWallet(wallet,prize)?prize:'storage'
}
function wearPurchase(hero,id,method,revision=prefs.revision){
 reconcile();
 if(revision!==prefs.revision)return 'changed';
 const wallet=walletCopy(),receipt=dashEconomy.purchase(wallet,hero,id,method);
 if(typeof receipt==='string')return receipt;
 return saveWallet(wallet,method==='equip'?null:receipt)?'ok':'storage'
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
