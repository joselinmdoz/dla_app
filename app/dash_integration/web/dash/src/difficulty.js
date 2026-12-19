'use strict';
// segundos, velocidad, intervalo objetivo, probabilidad de cerrar dos carriles, vehículos en marcha
const pacing=[
 [0,13.4,1.68,.16,0],[30,16.4,1.29,.51,.11],[60,19.5,1.12,.74,.24],
 [120,22.6,.943,.91,.38],[180,25.1,.842,.97,.51],[300,28.1,.736,1,.69],[510,30.2,.669,1,.84]
];
function grade(time){
 let n=0;while(n<5&&time>=pacing[n+1][0])n++;
 return n
}
function param(time,column){
 const i=grade(time),a=pacing[i],b=pacing[i+1];
 return mix(a[column],b[column],clamp((time-a[0])/(b[0]-a[0])))
}
// La Copa usa el mismo ritmo, mejoras base y puntuación por habilidad.
let equalRace=false;
function roadRank(){return equalRace?dashEconomy.standardRank:clamp(run?.startLevel||prefs.level||1,1,97)}
function masteryPace(){return ease(clamp((roadRank()-57)/40))}
function skillScore(s){return Math.floor(s.d+12*s.dodges+6*s.coins+35*s.boxes+3*s.clean)}
function expertWeight(){return ease(clamp((roadRank()-30)/27))}
function courseTime(t){return t+expertWeight()*(42+.42*t)+masteryPace()*(19+.27*t)}
function baseSpeed(t){
 const rank=min(57,roadRank()),pace=param(t,1);
 return pace+(1-Math.exp(-(rank-1)/18))*(5.25-.177*(pace-13.4))
  +masteryPace()*(1.2+1.8*(1-Math.exp(-t/86)))+expertWeight()*(3.25+7.92*(1-Math.exp(-t/119)))
}
function travelSpeed(s){
 const boost=s.power.turbo>0?1.29:s.power.bike>0?1.25:1;
 return baseSpeed(s.time)*boost*(1-.29*ease(clamp(s.brake/1.65)))
}
// L alterna huecos, X cruza dos carriles, J salta, S desliza, M combina carril y maniobra.
const sequences=[
 ['LLLJL','LLSLL','LLJSL'],
 ['LLJSL','JLLSL','LSLJL','JLXLL'],
 ['LJLSL','XLSJL','LSJLJ','JLMLL','XLLSL'],
 ['XLJSL','SLMXL','LJSJL','XLMLS','SJLXL','XSLJL'],
 ['XLSJML','JSLXML','XMSLXL','JLXLSM','LXSJSL','LJMXSL'],
 ['XMLSJL','SJXLSM','LMLXSL','JLXSJM','XSMJLX','SLXJSL','XLMLSM','MXSMJL','XMXSLM','JSMXSM','MXLMSX','SJMXML','XMSJMX']
];
const localBlocks=[
 ['car','car','car','cart'],['crate','barrel','cart','car'],
 ['moto','barrel','cart','car'],['moto','moto','cart','car'],
 ['cart','crate','barrel'],['car','cart','barrel'],['crate','cart','moto'],['car','barrel','car'],
 ['cart','car','moto'],['car','moto','crate'],['cart','barrel','crate'],['moto','car','barrel'],
 ['moto','cart','car'],['cart','car','moto'],['cart','barrel','moto'],['car','crate','barrel']
];
const routeStart=191,routeLen=47;
const routeSpan=()=>[518,432,561,480,475,558,501,428,465,537,496,523,440,502,437,471][run.area];
const routeOffset=d=>d%routeSpan()-routeStart;
function nextPattern(s,stage){
 if(!s.pattern.length||stage!==s.patternStage){
  let choices=sequences[stage].filter(x=>x!==s.lastPattern);
  s.patternStage=stage;s.lastPattern=s.pattern=choose(choices,random)
 }
 const key=s.pattern[0];s.pattern=s.pattern.slice(1);
 return key
}
function block(row,key,lane,moving=false,raised=false){
 const a=spawn(key,lane,row.d,0,raised);
 a.row=row;a.moving=moving;
 if(a.headlights)a.headlights.visible=moving;
 row.pieces.push(a);return a
}
function rowAt(d,safe,action,stage,upper=false){
 const row={d,safe,action,stage,upper,pieces:[],hit:false};
 run.rows.push(row);return row
}
function lowObject(city){
 return choose([['fence','barrel'],['barrel','crate'],['fence','crate'],['crate','barrel']][city%4],random)
}
function placeRow(s,d,time,i){
 const pressure=courseTime(time);
 let stage=grade(pressure),u=routeOffset(d),near=u>=-15&&u<routeLen+22;
 // Tras la bifurcación, ambos recorridos tienen una salida a la vista.
 let action=i<6?['L','L','L','J','L','S'][i]:nextPattern(s,stage);
 if(stage>=2&&action==='L'&&masteryPace()>0&&random()<.37*masteryPace())action='M';
 if(near)action='L';
 const giveBike=!near&&d>=s.nextBike&&!s.power.bike;
 const pothole=!near&&!giveBike&&d>=s.nextHole;
 if(giveBike||pothole)action='L';
 let safe=s.safe;
 if(i===0)safe=-1;
 else if(i===1)safe=0;
 else if(near)safe=safe===0?-1:0;
 else if(action==='X')safe=safe===0?choose(sides,random):-safe;
 else if(action==='L'||action==='M'||stage>2&&random()<.4)
  safe=safe===0?choose(sides,random):0;
 let forced=action==='M',move=forced?choose(['J','S'],random):action;
 if(s.lastMove==='J'&&move==='J')move='S';
 const maneuver=move==='J'||move==='S';
 const row=rowAt(d,safe,maneuver?move:'L',stage);
 if(giveBike){
  spawn('bike',safe,d,.86);s.nextBike=d+baseSpeed(time+30)*(59+random()*19+upgradeLevel('bike')*2.5);
  s.powerDue=d+121;
 }else if(pothole){
  // En las filas de baches siempre queda libre una alternativa a nivel del suelo.
  const lane=choose([-1,0,1].filter(a=>a!==safe),random);
  block(row,'hole',lane);s.nextHole=d+53+random()*67;
 }
 let other=[-1,0,1].filter(l=>l!==safe&&(!near||l!==1));
 if(other[1]===s.safe)other.reverse();
 if(pothole){
  if(stage>=1)block(row,choose(['crate','barrel','fence'],random),other.find(l=>l!==row.pieces[0].lane))
 }else if(i===0)block(row,'fence',0);
 else if(i===1)block(row,s.area>=2?'moto':'car',-1);
 else if(maneuver&&!forced){
  const key=move==='S'?'gate':lowObject(s.area);
  for(let l=-1;l<=1;l++)block(row,key,l)
 }else{
  if(forced)block(row,move==='S'?'gate':lowObject(s.area),safe);
  for(let [j,l] of other.entries()){
   if(j>0&&!forced&&random()>param(pressure,3))continue;
   const moving=stage>0&&!near&&random()<param(pressure,4);
   const kind=moving?(random()<[.24,.16,.36,.78,.15,.32,.4,.27,.22,.43,.34,.48,.54,.45,.68,.19][s.area]?'moto':'car')
     :random()<(stage>1?.73:.48)?choose(localBlocks[s.area],random):choose(['gate',lowObject(s.area)],random);
   // En la bifurcación, la vía central queda entre dos taludes. Evitar
   // soportes de arcos y carrocerías que invadan sus bordes.
   block(row,near&&l===0?'crate':kind,l,moving)
  }
 }
 // El arco de monedas sobre un almendrón enseña el salto largo como alternativa.
 if(i===1)for(let j=-2;j<=2;j++)spawn('coin',-1,d+j*1.8,3.64-.238*j*j);
 // Mantener una pista de monedas legible sin ocultar el objeto que hay que superar.
 if(i!==0){
  for(let j=-2;j<=2;j++){
   if(maneuver&&Math.abs(j)<2&&move==='S')continue;
   if(j===0&&!maneuver&&stage>2&&i%3===0)continue;
   let height=move==='J'?1.19+1.48*cos(j*.622):move==='S'?.52:.91;
   const pos=d+j*2.26;
   if(giveBike&&abs(j)<2)continue;
   if(j===2&&!giveBike&&d>s.powerDue&&time>=s.nextPower){
    const k=['magnet','double','shield','box','turbo','magnet','box','double','shield','turbo'][s.powerIndex++%10];
    spawn(k,safe,pos,move==='J'?1.8:1.06);
    s.nextPower=time+8.3+random()*3.9+stage*.58
   }else spawn('coin',safe,pos,height)
  }
 }
 s.safe=safe;s.lastMove=move;
 let gap=max(.64,param(pressure,2)*(.964+.083*random())-.023*expertWeight()-.021*masteryPace());
 if(action==='X'||forced)gap+=.079;
 if(move==='J')gap=max(.874,gap);
 if(giveBike)gap=max(1.23,gap);
 // Reservar el espacio antes de que se recoja la bici. El turbo no se acumula con ella.
 if(d<s.powerDue||s.power.bike>0)gap*=1.25;
 // Margen longitudinal al combinar dos cambios de carril con la salida de un salto.
 s.next+=baseSpeed(time+.5)*gap
}
function addRoute(z){
 const d=z*routeSpan()+routeStart,stage=grade(courseTime(run.time+(d-run.d)/baseSpeed(run.time)));
 const variant=z%sideRamps.length;
 const o=prop(track,'route'+variant,g=>routeMesh(g,variant));branches.push({d,o});
 const duck=stage>=3&&z%3===1;
 if(stage>=2)block(rowAt(d+24,1,duck?'S':'J',stage,true),duck?'gate':'fence',1,false,true);
 for(let i=0;i<=15;i++)spawn(i===11?'box':'coin',1,d+i*3,duck&&abs(i-8)<2?.42:stage>=2&&abs(i-8)<3?1.14+1.43*cos((8-i)*.653):.92,true)
}
function layout(){
 while(run.next<run.d+115){
  const u=routeOffset(run.next);
  // Zona de reincorporación. También se respeta cuando la salida cae entre dos filas.
  if(u>=-22&&u<6)run.next+=6-u;
  if(u>=routeLen-4&&u<routeLen+24)run.next+=routeLen+24-u;
  const t=run.time+(run.next-run.d)/(baseSpeed(run.time)*(run.power.turbo?1.29:run.power.bike?1.25:1));
  placeRow(run,run.next,t,run.index++)
 }
 while(run.routeNext*routeSpan()+routeStart<run.d+111)addRoute(run.routeNext++)
}
// El modelo y el volumen de contacto comparten la posición del vehículo que se aproxima.
function actualDistance(a,d){return a.moving?a.d+clamp((a.d-d)*.189,-1,9.8):a.d}
function creditRows(s){
 for(let i=s.rows.length-1;i>=0;i--){
  const r=s.rows[i];
  if(s.d>=r.d&&r.onPath===undefined)r.onPath=r.upper===(s.branch>=0);
  if(s.d<r.d+2.54)continue;
  s.rows.splice(i,1);
  if(r.hit||!r.onPath)continue;
  s.dodges++;s.streak++;s.clean=max(s.clean,s.streak);s.score+=12*multiplier()
 }
}
const tickStep=1/120;
let remaining=0;
function simulateClock(dt){
 remaining+=dt;
 while(remaining+1e-10>=tickStep){
  simulate(tickStep);remaining-=tickStep
 }
}
