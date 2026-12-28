'use strict';
// El libro de Cuba tiene su propio formato. Las dos generaciones anteriores
// y sus copias de seguridad siguen intactas en el mismo perfil del navegador.
const missions=missionCatalog;
const keyName='dlaDash.cuba.v6',cuba5='dlaDash.cuba.v5',cuba4='dlaDash.cuba.v4',oldKey='dlaDash.caribe.v2',cityLevels=Array(16).fill(1);
const validGoalNumber=n=>Number.isFinite(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER;
const goalInt=n=>validGoalNumber(n)?Math.floor(n):0;
const cumulativeGoalStats=['runs','meters','coins','dodges','powers','boxes','jumps','slides','lanes','ramps','bikes','dogs','escapes','holes','wet','cars','motos','gates','skipHole','airLanes','sideLand','rampLand','vehicles','wetEscapes'];
function newGoalStats(source){
 const obj={};
 for(const k of ['record','distance','seconds','clean',...cumulativeGoalStats])obj[k]=goalInt(source?.[k]);
 return obj
}
const upgradeIds=['bike','magnet','shield','turbo','double','box'];
const upgradePrices=dashEconomy.prices;
const tiers=raw=>Object.fromEntries(upgradeIds.map(k=>[k,min(5,goalInt(raw?.[k]))]));
const upgradeLevel=k=>equalRace?0:prefs.upgrades[k]||0;
const secondsPerLevel=dashEconomy.seconds;
function duration(k,n=upgradeLevel(k)){return Math.round((boosts[k][2]+secondsPerLevel[k]*n)*100)/100}
function magnetRange(n=upgradeLevel('magnet')){return dashEconomy.range+n*dashEconomy.rangeAdd}
function prizeValue(v,n=upgradeLevel('box')){return Math.round(v*(1+dashEconomy.bonus*n))}
const prefs={...rewardState(),version:6,upgrades:tiers(),revision:0,quality:mobileDevice||innerWidth<768?1:2,music:45,fx:70,record:0,coins:0,mute:false,actor:0,city:0,
 level:1,legacy:0,migrated:0,stats:newGoalStats(),heroes:[newGoalStats(),newGoalStats()],done:[],active:[],carried:{},access:cityLevels.map(()=>true)};
let persistent=true;
const countDone=()=>prefs.done.length;
const completed=()=>countDone()===missions.length;
const entitled=validRegion;
const available=i=>entitled(i);
function timeLabel(seconds){
 let t=max(0,Math.floor(seconds+1e-7));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
}
const guestBook=new Map();
function legacyProfile(){
 for(const key of [keyName,keyName+'.backup']){
  try{const data=JSON.parse(localStorage.getItem(key));if(validV6(data))return data}catch{}
 }
 return null
}
function readSave(k){
 let raw;
 try{raw=guestBook.get(k)}catch{persistent=false;return null}
 try{return JSON.parse(raw||'null')}catch{return null}
}
let lastWrite=null;
const cubaProfile=x=>x&&Array.isArray(x.done)&&Array.isArray(x.active)&&x.stats&&Array.isArray(x.heroes)&&validGoalNumber(x.coins);
const validV5=x=>cubaProfile(x)&&x.version===5&&upgradeIds.every(k=>Number.isInteger(x.upgrades?.[k])&&x.upgrades[k]>=0&&x.upgrades[k]<=5);
// V10 amplía el libro de Cuba. La ausencia de fragments identifica el formato
// anterior. Si falta parte de una matriz nueva, se intenta leer la copia.
const fragmentBook=x=>x.fragments===undefined||(Array.isArray(x.fragments)&&x.fragments.length===2&&
 x.fragments.every(row=>Array.isArray(row)&&row.length===dashEconomy.fragmentSlots&&
  row.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=dashEconomy.skins[i])));
const validV6=x=>cubaProfile(x)&&x.version===6&&[x.earned,x.opened,x.tickets].every(n=>Number.isSafeInteger(n)&&n>=0)&&x.opened<=x.earned&&Array.isArray(x.owned)&&Array.isArray(x.equipped)&&fragmentBook(x)&&upgradeIds.every(k=>Number.isInteger(x.upgrades?.[k])&&x.upgrades[k]>=0&&x.upgrades[k]<=5);
function currentProfile(){
 const a=readSave(keyName);
 if(validV6(a))return a;
 const b=readSave(keyName+'.backup');
 return validV6(b)?b:null
}
// Una pestaña antigua sólo aporta lo ganado desde su última escritura.
// Nunca sustituye la cartera nueva por un saldo sin descontar.
function reconcile(){
 if(globalThis.dashAccount?.active)return false;
 const saved=currentProfile();
 if(!saved||saved.stamp===lastWrite?.stamp)return false;
 const base=lastWrite||{coins:0,stats:newGoalStats(),heroes:[newGoalStats(),newGoalStats()]};
 syncRewards(saved,base);
 prefs.coins=saved.coins+max(0,prefs.coins-base.coins);
 prefs.upgrades=tiers(saved.upgrades);prefs.revision=goalInt(saved.revision);
 for(const [j,row] of [prefs.stats,...prefs.heroes].entries()){
  const prev=j?base.heroes[j-1]:base.stats,other=newGoalStats(j?saved.heroes[j-1]:saved.stats);
  for(const k in row)row[k]=cumulativeGoalStats.includes(k)?other[k]+max(0,row[k]-prev[k]):max(row[k],other[k])
 }
 prefs.record=max(prefs.record,prefs.stats.record);
 prefs.level=max(prefs.level,goalInt(saved.level));
 prefs.access=prefs.access.map((v,i)=>v||saved.access?.[i]===true);
 prefs.done=[...new Set([...saved.done.filter(id=>missionIndex.has(id)),...prefs.done])];
 prefs.active=prefs.active.filter(a=>!prefs.done.includes(a.id));
 for(const a of prefs.active){
  const b=saved.active.find(b=>b.id===a.id);
  if(b){a.best=max(a.best,goalInt(b.best));if(missionById(a.id).scope==='total'&&b.value>a.value)Object.assign(a,b)}
 }
 renewRights();openMissions();lastWrite=saved;return true
}
function storePrefs(sale=false){
 if(globalThis.dashAccount?.active){globalThis.dashAccount.schedule();return true}
 try{
  if(sale&&currentProfile()?.stamp!==lastWrite?.stamp)return false;
  if(!sale){
   reconcile();
   if(persistent&&lastWrite&&JSON.stringify(prefs)===JSON.stringify(lastWrite)&&guestBook.get(keyName)===JSON.stringify(lastWrite))return true
  }
  const oldStamp=prefs.stamp,oldRev=prefs.revision;
  prefs.revision++;prefs.stamp=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  const json=JSON.stringify(prefs);
  try{guestBook.set(keyName,json)}catch(error){prefs.revision=oldRev;prefs.stamp=oldStamp;throw error}
  lastWrite=JSON.parse(json);persistent=true;
  try{guestBook.set(keyName+'.backup',json)}catch{}
  return true
 }catch{persistent=false;return false}
}
// Cada confirmación identifica el nivel destino. La moneda y la pieza
// comprada se escriben juntas en un único documento de localStorage.
function purchaseUpgrade(k,target){
 if(!upgradeIds.includes(k)||!Number.isInteger(target)||target<1||target>5)return 'invalid';
 reconcile();
 if(target!==upgradeLevel(k)+1)return 'changed';
 const price=upgradePrices[target-1];
 if(prefs.coins<price)return 'low';
 prefs.upgrades[k]=target;prefs.coins-=price;
 if(storePrefs(true))return 'ok';
 prefs.upgrades[k]--;prefs.coins+=price;return 'storage'
}
function renewRights(){
 prefs.level=max(prefs.level,1+Math.floor(countDone()/3));
 for(let i=0;i<cityLevels.length;i++)prefs.access[i]=entitled(i)
}
// Evita asignar variantes del mismo objetivo o encargos opuestos a la vez.
// Los retos de dos protagonistas se pueden hacer en cualquier orden.
function compatibleMissions(a,b){
 if(a.metric===b.metric||a.actor>=0&&b.actor>=0&&a.actor!==b.actor)return false;
 for(const [m,n] of [[a,b],[b,a]]){
  if(m.metric==='pureFinish'&&/bike|powers|double|shield|turbo|magnet|kinds|trios|dog|both/i.test(n.metric))return false;
  if(['dryMeters','noCoinRows'].includes(m.metric)&&/coin|bank|dry/i.test(n.metric))return false;
  if(m.metric==='noJump'&&/jump|vehicles|cars|motos|barrels|fences|skipHole|air|land|cross|steps|traffic/i.test(n.metric))return false;
  if(['clean','pairClean','coinChain','cleanDog'].includes(m.metric)&&/wet|holes|escape|closeSeconds|rebound|both/i.test(n.metric))return false
 }
 return true
}
function openMissions(){
 prefs.active=prefs.active.filter(a=>!a.id.startsWith('m')||a.id==='m'+a.id[1]+'-'+(1+prefs.mastery[+a.id[1]]));
 const taken=new Set([...prefs.done,...prefs.active.filter(a=>!a.id.startsWith('m')).map(a=>a.id)]);
 while(prefs.active.length<3&&taken.size<missions.length){
  const m=missions.find(m=>!taken.has(m.id)&&prefs.active.every(a=>compatibleMissions(m,missionById(a.id))));
  // Con una lista casi agotada, quedan los retos de distintas partidas.
  const next=m||missions.find(m=>!taken.has(m.id));
  if(!next)break;
  const best=min(next.target,goalInt(prefs.carried[next.id]));
  prefs.active.push({id:next.id,value:next.scope==='total'?best:0,best,mask:0,parts:[]});
  delete prefs.carried[next.id];taken.add(next.id)
 }
 for(let i=0;i<3&&prefs.active.length<3;i++){
  const id='m'+i+'-'+(prefs.mastery[i]+1);
  if(!prefs.active.some(a=>a.id===id))prefs.active.push({id,value:0,best:0,mask:0,parts:[]})
 }
}
function activeMissions(){
 const live=typeof mode!=='undefined'&&(mode==='run'||mode==='pause'||mode==='hit');
 return prefs.active.map(slot=>{
  const m=missionById(slot.id);
  const best=Math.floor(slot.best+1e-7);
  const value=live||m.scope==='total'?Math.floor(slot.value+1e-7):best;
  let label=m.label;
  if(m.pair&&slot.mask&&slot.mask!==3)label+=' · Falta '+(slot.mask===1?'Leo':'Dani');
  if((m.scope==='total'||live)&&slot.parts.length){
   const parts={trios:['Escudos','imanes','dobles'],balanceRun:['Izq.','centro','der.'],balancedCoins:['Izq.','centro','der.'],steps:['Saltos','deslizamientos']}[m.metric];
   const distinct={kinds:['escudo','imán','doble','turbo','bici'],tripleJump:['auto','moto','bache']}[m.metric];
   if(parts)label+=' · '+parts.map((k,j)=>k+' '+min(m.target,slot.parts[j]||0)).join(', ');
   if(distinct)label+=' · Ya tienes '+distinct.filter((_,j)=>slot.parts[j]).join(', ')
  }
  return {...m,value,best,mask:slot.mask,parts:[...slot.parts],label}
 })
}
function missionHistory(){
 return prefs.done.slice().reverse().map(id=>{const m=missionById(id);return {...m,value:m.target,best:m.target}})
}
function migrateGoals(src){
 const archive=Array.from({length:4},(_,i)=>newGoalStats(src.book[i]));
 const byEdition=[['h016','h017','h013'],['h047','h024','h039'],['h075','h027','h086'],['h108','h117','h129']];
 const metrics={meters:'distance',bank:'coins'};
 for(let i=0;i<archive.length;i++){
  const old=archive[i];
  for(const id of byEdition[i]){
   const m=missionById(id),val=old[metrics[m.metric]||m.metric];
   if(val>=m.target)prefs.done.push(id);
   else if(val>0)prefs.carried[id]=val
  }
  for(const k of ['coins','boxes','dodges','powers'])prefs.stats[k]+=old[k];
  for(const k of ['record','distance','seconds','clean'])prefs.stats[k]=max(prefs.stats[k],old[k])
 }
 prefs.coins=max(prefs.coins,prefs.stats.coins);
 prefs.migrated=prefs.done.length;
 prefs.archive=archive
}
function restorePrefs(src){
 if(src.version===6)Object.assign(prefs,rewardState(src));
 prefs.upgrades=tiers(src.upgrades);
 prefs.stats=newGoalStats(src.stats);prefs.heroes=[newGoalStats(src.heroes?.[0]),newGoalStats(src.heroes?.[1])];
 if(Array.isArray(src.archive))prefs.archive=src.archive.slice(0,4).map(newGoalStats);
 prefs.done=[...new Set(src.done.filter(id=>missionIndex.has(id)))];
 prefs.migrated=min(goalInt(src.migrated),prefs.done.length);
 prefs.level=max(1,goalInt(src.level));
 prefs.access=cityLevels.map((n,i)=>src.access?.[i]===true);
 for(const m of missions)if(validGoalNumber(src.carried?.[m.id])&&!prefs.done.includes(m.id))prefs.carried[m.id]=min(m.target-1,goalInt(src.carried[m.id]));
 for(const item of src.active){
  const m=missionById(item?.id);
  if(!m||prefs.done.includes(m.id)||prefs.active.some(a=>a.id===m.id)||prefs.active.length>=3)continue;
  const value=validGoalNumber(item.value)?min(item.value,m.target):0;
  const best=max(value,validGoalNumber(item.best)?min(item.best,m.target):0),mask=goalInt(item.mask)&3;
  const parts=Array.isArray(item.parts)?item.parts.slice(0,5).map(goalInt):[];
  prefs.active.push({id:m.id,value,best,mask,parts})
 }
}
function loadProgress(){
 const getValid=(key,check)=>{
  const a=readSave(key);
  if(a&&check(a))return a;
  const b=readSave(key+'.backup');
  return b&&check(b)?b:null
 };
 const live=currentProfile(),current=live||getValid(cuba5,validV5)||getValid(cuba4,x=>x.version===4&&cubaProfile(x));
 if(live){lastWrite=live;prefs.revision=goalInt(live.revision);prefs.stamp=live.stamp;prefs.upgrades=tiers(live.upgrades)}
 const prior=!current&&getValid(oldKey,x=>Array.isArray(x.book)&&x.book.length>=1);
 const src=current||prior||getValid('dlaDash.caribe.v1',x=>validGoalNumber(x.record)||validGoalNumber(x.coins));
 if(src){
  for(const k of ['record','coins','quality','music','fx','actor','legacy'])if(validGoalNumber(src[k]))prefs[k]=goalInt(src[k]);
  prefs.quality=clamp(prefs.quality,0,2);prefs.actor=clamp(prefs.actor,0,1);
  prefs.music=clamp(prefs.music,0,100);prefs.fx=clamp(prefs.fx,0,100);prefs.mute=!!src.mute;
  if(current)restorePrefs(current);
  else if(prior)migrateGoals(prior);
  else prefs.legacy=prefs.record;
  prefs.record=prefs.stats.record=max(prefs.record,prefs.stats.record,prefs.legacy);
  if(!current)prefs.stats.coins=max(prefs.stats.coins,prefs.coins)
 }
 renewRights();openMissions();
 if(available(src?.city))prefs.city=src.city;
 if(src&&(!live||live.fragments===undefined))storePrefs()
}
for(const base of [keyName,cuba5,cuba4,oldKey,'dlaDash.caribe.v1'])for(const suffix of ['','.backup']){
 const key=base+suffix;
 try{const value=localStorage.getItem(key),archive='dlaDash.archivo.v102.'+key;
 if(value!==null&&localStorage.getItem(archive)===null)localStorage.setItem(archive,value)}catch{}
}
loadProgress();

// Sólo contabilizamos los eventos posteriores a la activación de la meta.
// No se arrastra distancia ni una racha anterior a la misión que acaba de entrar.
function beginProgress(){
 const s=run,hero=selected===1?1:0;
 s.previous={...prefs.stats};s.startLevel=prefs.level;
 s.completed=[];s.unlock='';s.awards=[];s.awardTime=0;s.savedAt=0;
 s.logbook={hero,personal:{...prefs.heroes[hero]},ended:false,started:false,dirty:false,
  prevTime:0,prevD:0,prevScore:0,prevRows:0,prevStreak:0,previousLane:0,seenRamp:-1,landAt:-9,slideAt:-9,afterJump:-9,gateAt:-9,sideAt:-9,switchAt:-9,prevSkill:0,fromAir:null,
  close:false,stumbles:0,closeAt:0,recoveredAt:null,rebound:false,hole:null,dog:null,
  boxes:0,vehicles:0,escapes:0,seconds:0};
 for(const slot of prefs.active)if(missionById(slot.id).scope==='run'){
  slot.value=slot.mask=0;slot.parts=[]
 }
}
// Progreso compuesto. parts guarda los subtotales (p. ej. moneda por carril)
// para que una misión nueva no borre un componente de otra aún en curso.
function goalPulse(metric,n=1,part=-1){
 const q=run.logbook;
 for(const slot of prefs.active){
  const m=missionById(slot.id);
  if(m.metric!==metric||m.actor>=0&&m.actor!==q.hero||slot.value>=m.target)continue;
  if(m.pair){
   slot.mask|=1<<q.hero;
   slot.value=slot.mask===3?2:1
  }else if(part>=0){
   while(slot.parts.length<=part)slot.parts.push(0);
   slot.parts[part]+=n;
   if(metric==='kinds'||metric==='tripleJump')slot.value=slot.parts.filter(x=>x>0).length;
   else slot.value=min(slot.parts[0]||0,slot.parts[1]||0,metric==='steps'?Infinity:slot.parts[2]||0)
  }else slot.value+=n;
  if(slot.value+1e-7>=m.target)slot.value=m.target;
  slot.best=max(slot.best,slot.value)
 }
}
function breakGoal(metric){
 for(const slot of prefs.active){
  const m=missionById(slot.id);
  if(m.metric===metric&&slot.value<m.target)slot.value=0
 }
}
function goalCount(k,n=1){
 prefs.stats[k]+=n;prefs.heroes[run.logbook.hero][k]+=n;
 goalPulse(k,n)
}
function goalLane(s){return clamp(Math.round(s.x/laneW),-1,1)}
function goalRamp(s){return s.floor>.36&&abs(s.x)>laneW*.68}
function goalLanding(s){
 const q=s.logbook,f=q.fromAir;
 if(!f)return;
 q.fromAir=null;q.afterJump=q.landAt=s.time;
 const l=goalLane(s);
 if(goalRamp(s))goalPulse('landHigh');
 if(f.lane!==l&&abs(s.x-l*laneW)<laneW*.43){
  goalCount('sideLand');q.sideAt=s.time;
  if(f.high)goalCount('rampLand');
  if(abs(l-f.lane)===2)goalPulse('cross')
 }
}
const goalBoosts=['shield','magnet','double','turbo','bike'];
function goalEvent(event,key){
 const s=run,q=s?.logbook;
 if(!q||q.ended)return;
 const cycling=s.power.bike>0;
 if(event==='jump'){
  if(q.fromAir)goalLanding(s);
  q.fromAir={lane:goalLane(s),high:goalRamp(s)||s.edgeTime>0&&s.altitude>.36};
  breakGoal('noJump');goalCount('jumps');goalPulse('steps',1,0);
  if(cycling)goalPulse('bikeJump');
  if(s.power.shield>0)goalPulse('shieldJump');
  if(s.time-q.slideAt<=2){goalPulse('slideJump');q.slideAt=-9}
 }else if(event==='slide'){
  q.slideAt=s.time;goalCount('slides');goalPulse('steps',1,1);
  if(!s.grounded)goalPulse('drops');
  else if(s.time-q.landAt<=2){goalPulse('jumpSlide');q.landAt=-9}
 }else if(event==='pickup'){
  if(key==='coin'){
   const lane=goalLane(s);
   goalPulse('coins');goalPulse('coinChain');breakGoal('dryMeters');breakGoal('noCoinRows');
   goalPulse('balancedCoins',1,lane+1);goalPulse('balanceRun',1,lane+1);
   if(s.time-q.afterJump<=.6)goalPulse('landingCoins');
   if(s.time-q.gateAt<=1)goalPulse('afterGate');
   if(s.time-q.sideAt<=1){goalPulse('stunt');q.sideAt=-9}
   if(q.fromAir&&cycling)goalPulse('dogAir');
   if(s.brake>0)goalPulse('rainCheck');
   if(q.fromAir&&s.power.double>0)goalPulse('doubleAir');
   if(s.power.shield>0)goalPulse('shieldCoins');
   if(s.pursuit?.close)goalPulse('closeCoins');
   if(s.power.magnet>0&&s.slide>0)goalPulse('magnetSlide');
   if(lane===0)goalPulse('midCoins');
   if(lane===1)goalPulse('rightCoins');
   if(s.power.magnet>0)goalPulse('magnetCoins');
   if(s.power.double>0)goalPulse('doubleCoins');
   if(goalRamp(s))goalPulse('highCoins');
   if(s.slide>0)goalPulse('slideCoins');
   if(q.fromAir)goalPulse('airCoins');
   if(cycling)goalPulse('bikeCoins')
  }else if(key==='box'){
   prefs.earned++;
   if(goalRamp(s))goalPulse('rampBox');
   if(s.time>90)goalPulse('lateBoxes');
   if(q.recoveredAt!==null&&s.d-q.recoveredAt<300)goalPulse('boxEscape');
   goalCount('boxes');q.boxes++;q.dirty=true;
   if(q.boxes===3)goalPulse('pairBoxes');
   if(cycling)goalPulse('bikeBox');
   if(q.fromAir)goalPulse('airBox')
  }else{
   const index=goalBoosts.indexOf(key);
   if(index<0)return;
   goalCount('powers');goalPulse('kinds',1,index);
   if(index<3)goalPulse('trios',1,index);
   if(key==='bike'){
    breakGoal('cleanBike');goalCount('bikes');q.dog={since:s.time,clean:true,both:false}
   }else goalPulse(key)
  }
 }else if(event==='hole'){
  // El golpe cuenta en las estadísticas, el reto sólo al dejar atrás a La Jefa.
  prefs.stats.holes++;prefs.heroes[q.hero].holes++;
  if(key){prefs.stats.wet++;prefs.heroes[q.hero].wet++}
  q.hole=!!(q.hole||key)
 }else if(event==='clear'){
  if(key==='car'||key==='moto'){
   goalCount(key==='car'?'cars':'motos');goalCount('vehicles');
   if(++q.vehicles===5)goalPulse('pairCars');
   if(cycling)goalPulse('bikeVehicle');
   goalPulse('traffic');goalPulse('tripleJump',1,key==='car'?0:1)
  }else if(key==='hole'){
   if(cycling)goalPulse('rainOrShine');goalCount('skipHole');goalPulse('traffic');goalPulse('tripleJump',1,2)
  }else if(key==='gate'){
   q.gateAt=s.time;if(s.time-q.afterJump<=2)goalPulse('jumpGate');
   goalPulse('gateChain');goalCount('gates');if(cycling)goalPulse('bikeGate')
  }else if(key==='barrel')goalPulse('barrels');
  else if(key==='fence')goalPulse('fences')
 }
}
function chaseProgress(s,q,dt){
 const close=!!s.pursuit?.close,count=s.pursuit?.count||0;
 if(count!==q.stumbles||s.streak<q.prevStreak){
  breakGoal('cleanBike');breakGoal('noBrake');breakGoal('gateChain');breakGoal('clean');breakGoal('noJump');breakGoal('noCoinRows');
  q.stumbles=count;
  if(close){
   breakGoal('coinChain');
   q.recoveredAt=null;
   if(q.dog)q.dog.clean=false
  }
 }
 q.prevStreak=s.streak;
 if(close){
  if(!q.close)q.closeAt=s.time;
  goalPulse('closeSeconds',dt)
 }else if(q.close&&!s.loss&&s.time-q.closeAt>.2){
  goalPulse('escapeRun');goalCount('escapes');q.recoveredAt=s.d;q.rebound=false;
  if(++q.escapes===2)goalPulse('pairEscape');
  if(q.hole!==null){
   goalPulse('holes');if(q.hole){goalPulse('wet');goalCount('wetEscapes')}
   q.hole=null
  }
  if(q.dog&&s.power.bike>0)q.dog.both=true
 }
 q.close=close;
 if(q.dog&&s.power.bike<=0){
  if(!s.loss&&s.time-q.dog.since>=1){
   goalCount('dogs');goalPulse('pairDog');
   if(q.dog.clean)goalPulse('cleanDog');
   if(q.dog.both)goalPulse('both')
  }
  q.dog=null
 }
}
function trackProgress(s,q){
 const dt=max(0,s.time-q.prevTime),meters=Math.floor(s.d),seconds=Math.floor(s.time+1e-7),score=Math.floor(s.score);
 if(!q.started&&s.time>0){q.started=true;goalCount('runs')}
 const dx=meters-q.prevD,points=score-q.prevScore,rows=s.dodges-q.prevRows;
 const previousTime=q.prevTime;
 q.prevD=meters;q.prevScore=score;q.prevRows=s.dodges;q.prevTime=s.time;
 if(q.fromAir&&s.grounded)goalLanding(s);
 const l=goalLane(s);
 if(q.previousLane!==l&&abs(s.x-l*laneW)<laneW*.37){
  if(s.time-q.switchAt<1)goalPulse('quickSwitch');q.switchAt=s.time;
  if(q.fromAir&&s.power.bike>0)goalPulse('sideAir');
  goalCount('lanes');
  if(q.fromAir)goalCount('airLanes');
  if(s.slide>0)goalPulse('slideLane');
  if(s.power.bike>0)goalPulse('bikeLane');
  q.previousLane=l
 }
 const high=goalRamp(s);
 if(high&&s.grounded){
  const id=Math.floor(s.d/routeSpan());
  if(q.seenRamp!==id){
   q.seenRamp=id;goalCount('ramps');
   if(s.power.bike>0)goalPulse('bikeRamp')
  }
 }
 chaseProgress(s,q,dt);
 if(!s.grounded&&q.fromAir)goalPulse('midair',dt);
 if(dx>0||rows>0||s.coins>s.collect||s.boxes!==q.lastBoxes){
  const normalized=skillScore(s);
  if(normalized>q.prevSkill)goalPulse('skill',normalized-q.prevSkill);
  q.prevSkill=normalized;q.lastBoxes=s.boxes
 }
 if(dx>0){
  if(!s.brake&&!s.stun)goalPulse('noBrake',dx);
  goalCount('meters',dx);goalPulse('dryMeters',dx);
  if(l===-1)goalPulse('left',dx);
  if(high)goalPulse('highMeters',dx);
  if(s.slide>0)goalPulse('slideMeters',dx);
  if(q.fromAir)goalPulse('airMeters',dx);
  if(s.power.bike>0)goalPulse('bikeMeters',dx);
  if(s.power.turbo>0)goalPulse('turboMeters',dx);
  if(q.recoveredAt!==null&&s.d>q.recoveredAt){
   goalPulse('afterEscape',dx);
   if(!q.rebound&&s.d-q.recoveredAt>=100){q.rebound=true;goalPulse('rebound')}
  }
  if(meters-dx<450&&meters>=450)goalPulse('pair450');
  if(meters-dx<1500&&meters>=1500)goalPulse('pair1500');
  if(meters-dx<3500&&meters>=3500)goalPulse('pair3500');
  if(meters===2500||meters>q.personal.distance&&meters-dx<=q.personal.distance&&q.personal.distance>0)goalPulse('pairDistance')
 }
 if(seconds>q.seconds){
  goalPulse('seconds',seconds-q.seconds);q.seconds=seconds;
  if(previousTime<135&&seconds>=135)goalPulse('pairTime')
 }
 if(points>0){
  goalPulse('score',points);
  if(score>q.personal.record&&score-points<=q.personal.record&&q.personal.record>0)goalPulse('pairRecord')
 }
 if(dx>0&&meters-dx<1800&&meters>=1800)goalPulse('pairRecord');
 if(rows>0){
  if(s.power.bike>0){goalPulse('cleanBike',rows);goalPulse('dogRows',rows)}
  if(s.power.double>0)goalPulse('doubleRows',rows);
  if(!s.power.shield&&!s.power.turbo)goalPulse('quietRows',rows);
  if(s.time>60)goalPulse('lateRows',rows);
  if(abs(s.x-l*laneW)<.2)goalPulse('exactLane',rows);
  goalCount('dodges',rows);goalPulse('clean',rows);goalPulse('noJump',rows);goalPulse('noCoinRows',rows);
  if(s.streak===40)goalPulse('pairClean')
 }
 if(s.coins>s.collect){
  const coins=s.coins-s.collect;
  prefs.coins+=coins;s.collect=s.coins;
  prefs.stats.coins+=coins;prefs.heroes[q.hero].coins+=coins;goalPulse('bank',coins)
 }
 for(const b of [prefs.stats,prefs.heroes[q.hero]]){
  b.record=max(b.record,score);b.distance=max(b.distance,meters);b.seconds=max(b.seconds,seconds);b.clean=max(b.clean,s.clean)
 }
 prefs.record=prefs.stats.record;
 if(s.loss>0){
  if(meters>=250&&s.powers===0)goalPulse('pureFinish');
  if(meters>=650)goalPulse('finish650');
  if(meters>=1000)goalPulse('finish1000');
  recordLocal(s);q.ended=true
 }
}

function resolveMissions(s){
 for(let i=0;i<prefs.active.length;){
  const slot=prefs.active[i],m=missionById(slot.id);
  if(slot.value<m.target){i++;continue}
  prefs.active.splice(i,1);
  if(m.recurring)prefs.mastery[+m.id[1]]++;
  else prefs.done.push(m.id);
  s.completed.push(m.id);
  s.awards.push('✓ '+m.name);
  s.logbook.dirty=true
 }
 if(s.logbook.dirty){
  const level=prefs.level;
  renewRights();openMissions();
  if(level<prefs.level){
   s.unlock='Multiplicador ×'+prefs.level;
   s.awards.push('★ '+s.unlock)
  }
 }
}
function updateProgress(force=false){
 const s=run,q=s?.logbook;
 if(!q)return;
 if(!q.ended){
  trackProgress(s,q);resolveMissions(s);
  if(!q.ended&&s.time>=s.awardTime&&s.awards.length){
   s.award=s.awards.shift();s.awardTime=s.time+1.95;
   const level=s.award.startsWith('★');
   sound.cue(level?'unlock':'mission');pop(s.x,1.84,level?40:12)
  }
 }
 if(force||q.dirty||s.time-s.savedAt>=.8){
  q.dirty=false;storePrefs();s.savedAt=s.time
 }
}
function saveProgress(){updateProgress(true)}

