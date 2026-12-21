'use strict';
// Solo usa el motor local y perfiles efímeros. Comparte controles y semillas
// del laboratorio V8 para distinguir los cambios de economía de los de pista.
const fs=require('node:fs'),path=require('node:path'),engine=require('../../../integracion/motor.cjs');
const rng=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
const simulateRace=new Function('payload','agent','rand','tier','level',engine.source.replace(/resetRun\(initialSeed[^;]*;/,'')+`
 prefs.done=missions.slice(0,(level-1)*3).map(m=>m.id);prefs.level=level;
 prefs.active=[];openMissions();for(const k of upgradeIds)prefs.upgrades[k]=tier;
 resetRun(initialSeed);
 let allow=false,last=-1,ticksRun=0;
 const err=[.078,.027,.006][agent],lead=[.413,.48,.512][agent],step=[15,10,8][agent],take=[.31,.58,.8][agent];
 while(mode==='run'&&ticksRun<330*120){
  const s=run;
  if(ticksRun%step===0){
   const r=s.rows.filter(x=>x.upper===(s.branch>=0)&&x.d>s.d).sort((a,b)=>a.d-b.d)[0];
   const u=routeOffset(s.d),zone=Math.floor(s.d/routeSpan()),vel=travelSpeed(s);
   if(last!==zone){allow=rand()<take;last=zone}
   if(allow&&u>=-18&&u<0){
    if(s.lane!==1)inputAction(1)
   }else if(r&&!r.issued){
    const t=(r.d-s.d)/vel;
    if(r.lapse===undefined){r.lapse=rand()<err;r.delay=rand()*[.084,.048,.024][agent]}
    if(t<lead-r.delay&&s.branch<0&&r.safe!==s.lane&&!r.lapse)inputAction(Math.sign(r.safe-s.lane));
    if(t<.36-r.delay){
     if(!r.lapse&&r.action==='J')inputAction('jump');
     if(!r.lapse&&r.action==='S')inputAction('slide');
     r.issued=true
    }
   }
  }
  simulate(tickStep);ticksRun++
 }
 return [run.time,run.coins,run.boxes,run.d,run.completed.length,+(mode==='run')]
`);
function group(agent,level,tier,n){
 const rows=Array.from({length:n},(_,i)=>{
  const input=JSON.stringify({hero:i%2,map:i%16,seed:10211+i*811+agent*17,inputs:[]});
  return simulateRace(input,agent,rng(38308+i*951+agent*983),tier,level)
 });
 return {agent,level,tier,rows}
}
const data={engine:engine.version,columns:['seconds','coins','boxes','metres','goals','truncated'],profiles:[],levels:[]};
for(const [agent,level] of [[0,1],[1,20],[1,30],[2,57],[2,97]])for(const tier of [0,5]){
 data.profiles.push(group(agent,level,tier,64));
 console.log('Perfil',agent,'nivel',level,'Taller',tier)
}
// El desglose 1–97 mantiene fijo el piloto medio en los 16 territorios.
for(let level=1;level<=97;level++){
 data.levels.push(group(1,level,0,16));
 if(level%10===0)console.log('Nivel',level)
}
fs.writeFileSync(path.join(__dirname,'pista.json'),JSON.stringify(data)+'\n');
