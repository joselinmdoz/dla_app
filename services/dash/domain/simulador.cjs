'use strict';
// Modelo sin acceso a la base. Los valores del ensayo nunca pasan al emisor.
const policy=require('../game/src/economia.js');
const {check,fields,integer}=require('./reglas.cjs');
const {policy:distribution}=require('./distribucion.cjs');
const {boxes:names,total}=distribution,face=distribution.cents.map(n=>n/100);
const defaults={players:1000,runs:5,seconds:60,boxes:2,coins:205,redeem:60,budget:500,max:100,per:2,tier:0};
function forecast(s){
 fields(s,Object.keys(defaults));
 const {players,runs,seconds,boxes,coins,redeem,budget,max,per,tier}=s;
 const [coinW,ticketWeight,...weights]=distribution.weights,prob=weights.map(v=>v/total);
 const dec=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
 check(integer(players,1,1e7)&&integer(runs,1,1e4)&&dec(seconds,1,1800)&&dec(boxes,0,1e3)&&dec(coins,0,1e5)&&dec(redeem,0,100)
  &&integer(budget,0,1e9)&&integer(max,0,1e9)&&integer(per,0,1e6)&&integer(tier,0,5),
  422,'Revisa los límites de actividad y presupuesto.');
 const couponW=weights.reduce((a,b)=>a+b,0);
 const games=players*runs,n=Math.round(games*boxes);
 check(n<=1e9&&games<=1e9,422,'Usa hasta mil millones de cajas o partidas en el escenario.');
 const categories=names.map((box,i)=>({box,face:face[i],chance:prob[i],units:n*prob[i],usd:n*prob[i]*face[i],sigma:Math.sqrt(n*prob[i]*(1-prob[i]))}));
 const expected=categories.reduce((a,b)=>a+b.usd,0),count=n*couponW/total;
 const sigma=Math.sqrt(n*Math.max(0,prob.reduce((a,p,j)=>a+p*face[j]**2,0)-(expected/(n||1))**2));
 const cap=Math.min(max,per*players,n),ceiling=Math.min(Math.floor(budget/5)*5,cap*Math.max(...face));
 const meanC=policy.values.reduce((a,v)=>a+Math.round(v*(1+tier*policy.bonus)),0)/policy.values.length;
 const meanT=policy.skinWeights.reduce((a,w,i)=>a+w*(policy.batch[i]+.5)/100,0);
 const virtual=games*coins+n*coinW/total*meanC,tickets=n*ticketWeight/total*meanT,mins=games*seconds/60;
 const cm=virtual/mins,tm=tickets/mins,wait=(x,y)=>y>0?x/y:null;
 const hit=wait(1,n*ticketWeight/total/mins);
 return {version:distribution.version,games,n,coinW,ticketWeight,expected,count,sigma,redeemed:expected*redeem/100,ceiling,cap,
  // Cota unilateral de Cantelli sin topes ni redondeos a categorías.
  risk95:Math.min(n*Math.max(...face),expected+Math.sqrt(19)*sigma),categories,
  virtual,tickets,cm,tm,upgrade:policy.prices.map(cost=>({cost,minutes:wait(cost,cm)})),
  skins:policy.skins.slice(1,policy.fragmentSlots).map((cost,i)=>({cost,rarity:policy.rarities[i+1],
    price:policy.skinPrices[i+1],minutes:wait(policy.expectedBoxes(i+1),n/mins)})),
  firstPack:hit,
  allUpgrades:wait(6*policy.prices.reduce((x,y)=>x+y),cm),test:true}
}
function simulate(b){
 fields(b,['a','b']);
 return {a:forecast(b.a),b:forecast(b.b),test:true}
}
module.exports={simulate,forecast,defaults,face,names};
