'use strict';
// El instalador local no acepta semillas, resultados ni códigos por HTTP.
const {randomUUID}=require('node:crypto');
const {sample}=require('./piloto.cjs');
const {replay,version}=require('./motor.cjs');
const {token,hash}=require('./reglas.cjs');
module.exports=function({db,game,prizes,clock,acc}){
 const now=clock();
 if(db.prepare('SELECT 1 FROM players').get()||db.prepare('SELECT 1 FROM prize_campaigns').get())throw Error('Las muestras requieren un laboratorio nuevo.');
 const fixtures=['available','redeemed'].map((name,hero)=>{
  const {uid}=acc.actor({subject:'test:'+name,role:'player'}),profile=game.row(uid).profile,runId=randomUUID();
  profile.actor=hero;
  const setup={hero,map:0,seed:307,profile},trace=sample(setup,36),r=replay({...setup,...trace.body});
  if(!r.valid||r.boxes<1||r.profile.earned!==r.boxes)throw Error('El ejemplo debe volver a validarse con esta versión.');
  const started=now-Math.ceil(r.ticks*1000/120)-100;
  db.prepare("INSERT INTO runs(id,uid,map,hero,level,started,finished,status,score,skill,boxes,eligible,seed,version,snapshot,nonce_hash,inputs,ticks,coins,meters) VALUES(?,?,0,?,1,?,?,'done',?,?,?,1,307,?,?,?,?,?,?,?)")
   .run(runId,uid,hero,started,now,r.score,r.skill,r.boxes,version,JSON.stringify(profile),hash(token()),JSON.stringify(trace.inputs),r.ticks,r.coins,r.distance);
  r.profile.opened=1;r.profile.revision=1;
  db.prepare('UPDATE players SET profile=?,rev=1 WHERE uid=?').run(JSON.stringify(r.profile),uid);
  return {uid,runId,level:1,boxes:r.boxes,redeem:hero===1}
 });
 return require('./fixture-premios.cjs')({db,prizes,now,fixtures})
};
