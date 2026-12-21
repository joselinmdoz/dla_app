'use strict';
// Genera registros de controles únicamente para ensayos automatizados.
// El servidor nunca importa este módulo ni acepta código del navegador.
const vm=require('node:vm');
const {source}=require('./motor.cjs');
const script=new vm.Script(source+`
let t=0;
function input(a){inputs.push([t,a]);inputAction(a)}
while(mode==='run' && t<30000){
  if(t<stop*120 && t%6===0){
    const s=run, speed=travelSpeed(s), u=routeOffset(s.d);
    const r=s.rows.filter(x=>x.upper===(s.branch>=0)&&x.d>s.d).sort((a,b)=>a.d-b.d)[0];
    if(u>=-18 && u<0){if(s.lane!==1)input(1)}
    else if(r&&!r.issued){
      const lead=(r.d-s.d)/speed;
      if(s.branch<0&&s.lane!==r.safe&&lead<.53)input(Math.sign(r.safe-s.lane));
      if(lead<.36){
        if(r.action==='J')input('jump');
        if(r.action==='S')input('slide');
        r.issued=true;
      }
    }
  }
  simulate(tickStep); t++;
}
JSON.stringify({ticks:t,inputs,boxes:run.boxes,distance:Math.floor(run.d),score:Math.floor(run.score),skill:skillScore(run)})
`,{filename:'registro-de-pruebas.js'});
function sample(r,seconds=18){
  const data=JSON.parse(script.runInNewContext({payload:JSON.stringify({...r,inputs:[]}),stop:seconds},{timeout:8000}));
  return {body:{nonce:r.nonce,ticks:data.ticks,inputs:data.inputs},...data};
}
module.exports={sample};
