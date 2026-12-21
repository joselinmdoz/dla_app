'use strict';
// Reglas virtuales compartidas por el cliente, el motor y el laboratorio.
// Los importes y permisos comerciales se definen exclusivamente en el servidor.
const dashEconomy=(()=>{
 const prices=Object.freeze([400,1200,3000,6000,11000]);
 const values=Object.freeze([10,15,20,25,30,35,45,60]);
 const bonus=.12,ticketWeight=8000;
 // El id estable del traje es distinto de su rareza. Los ids de V10 conservan
 // las seis columnas del libro original. Aventuras no participa en los sorteos.
 const byId=values=>Object.freeze([...values,...values.slice(1)]);
 const duplicateValue=byId([0,15,20,25,35,45]);
 const tier=id=>id>5?id-5:id;
 const rarities=Object.freeze(['Original','Común','Rara','Épica','Legendaria','Mítica']);
 const skinPrices=byId([0,15000,35000,75000,150000,300000]);
 const skins=byId([0,5,10,15,25,40]),legacy=Object.freeze([0,1,2,3,4,6]);
 // Se sortea la rareza, luego el protagonista y el tamaño del lote.
 // Incluso contando la ficha extra, el flujo por diseño baja con la rareza.
 const skinWeights=Object.freeze([0,33,25,17,15,10]),batch=Object.freeze([0,2,2,3,3,4]);
 const fragmentSlots=skinWeights.length;
 const hasDrops=id=>Number.isInteger(id)&&id>0&&id<fragmentSlots;
 const valid=(hero,id)=>[0,1].includes(hero)&&Number.isInteger(id)&&id>=0&&id<skins.length;
 const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
 function migrate(p){
  p.owned=[0,1].map(h=>[...new Set([0,...(Array.isArray(p.owned?.[h])?p.owned[h]:[]).filter(id=>valid(h,id))])]);
  p.equipped=p.owned.map((list,h)=>list.includes(p.equipped?.[h])?p.equipped[h]:0);
  p.tickets=count(p.tickets);
  p.fragments=p.owned.map((list,h)=>skins.slice(0,fragmentSlots).map((limit,id)=>list.includes(id)?0:Math.min(limit,count(p.fragments?.[h]?.[id]))));
  return p
 }
 function total(p){return p.fragments.flat().reduce((a,b)=>a+b,0)}
 function coin(randomInt,upgrade=0){return Math.round(values[randomInt(values.length)]*(1+bonus*upgrade))}
 function draw(randomInt){
  let roll=randomInt(100),id=1;
  while(roll>=skinWeights[id])roll-=skinWeights[id++];
  return {hero:randomInt(2),id,amount:batch[id]+randomInt(2)}
 }
 function expectedBoxes(id){
  if(!valid(0,id)||!id)return 0;
  if(!hasDrops(id))return null;
  const packs=[0],size=batch[id];
  for(let i=1;i<=skins[id];i++)packs[i]=1+((packs[i-size]||0)+(packs[i-size-1]||0))/2;
  return packs[skins[id]]/(ticketWeight/100000*skinWeights[id]/200)
 }
 // El monedero antiguo se conserva una sola vez. Cada ticket cubre 1/precioV9
 // de la skin solicitada. Solo se consume lo que falte al confirmar el canje.
 function quote(p,hero,id){
  if(!hasDrops(id))return {have:0,need:skins[id],price:skinPrices[id],tickets:0,used:0,canRedeem:false,canBuy:valid(hero,id)&&p.coins>=skinPrices[id]};
  const have=p.fragments[hero][id],need=skins[id],price=skinPrices[id];
  const tickets=need?Math.ceil((need-have)*legacy[id]/need):0;
  const used=need?need-Math.floor(tickets*need/legacy[id]):0;
  return {have,need,price,tickets,used,canRedeem:p.tickets>=tickets,canBuy:p.coins>=price}
 }
 function purchase(p,hero,id,method){
  if(!valid(hero,id)||!['equip','coins','fragments'].includes(method))return 'invalid';
  const list=p.owned[hero],own=list.includes(id);
  if(own!==(method==='equip'))return 'changed';
  const r={kind:'skin',hero,id,method,coins:0,tickets:0,fragments:0,converted:0};
  if(!own){
   const q=quote(p,hero,id),buy=method==='coins';
   if(buy?!q.canBuy:!q.canRedeem)return 'low';
   r.converted=(q.have-(buy?0:q.used))*duplicateValue[id];
   r.coins=r.converted-(buy?q.price:0);
   if(!buy&&q.tickets)r.tickets=-q.tickets;
   if(q.have)r.fragments=-q.have;
   if(!Number.isSafeInteger(p.coins+r.coins))return 'invalid';
   p.coins+=r.coins;p.tickets+=r.tickets;if(hasDrops(id))p.fragments[hero][id]=0;
   list.push(id)
  }
  p.equipped[hero]=id;
  return r
 }
 function conversion(p,hero,id,amount){
  if(!valid(hero,id)||!hasDrops(id))throw Error('Diseño fuera del reparto de fichas');
  const room=p.owned[hero].includes(id)?0:skins[id]-p.fragments[hero][id];
  return Math.max(0,amount-room)*duplicateValue[id]
 }
 const receipt=()=>({amount:0,coins:0,tickets:0,coupons:0,drops:[]});
 function addDrop(r,{hero,id,amount,converted}){
  const row=r.drops.find(x=>x.hero===hero&&x.id===id);
  if(row){row.amount+=amount;row.converted+=converted}
  else r.drops.push({hero,id,amount,converted})
 }
 function merge(r,part){
  for(const k of ['amount','coins','tickets','coupons'])r[k]+=part[k]||0;
  for(const d of part.drops||[])addDrop(r,d);
  return r
 }
 // El servidor origina cada premio y controla la reserva de su caja. El
 // llamador incrementa opened en la misma transacción que guarda el perfil.
 function grant(p,r,prize){
  const {kind,hero,id,amount}=prize;
  let coins=0;
  if(kind==='coupon')r.coupons++;
  else if(kind==='coins'&&count(amount))coins=amount;
  else if(kind==='tickets'&&valid(hero,id)&&hasDrops(id)&&count(amount)){
   coins=conversion(p,hero,id,amount);
   prize={...prize,converted:coins}
  }else throw Error('Premio virtual no válido');
  if(!Number.isSafeInteger(p.coins+coins))throw Error('Saldo fuera de rango');
  if(kind==='tickets'){
   p.fragments[hero][id]+=amount-coins/duplicateValue[id];
   addDrop(r,prize)
  }
  p.coins+=coins;r.coins+=coins;r.amount++;
  return prize
 }
 return Object.freeze({
  version:'10.0',prices,values,bonus,ticketWeight,duplicateValue,renamePrice:50000,
  rarities,skinPrices,skins,skinWeights,batch,tier,fragmentSlots,hasDrops,valid,migrate,total,coin,draw,expectedBoxes,
  quote,purchase,conversion,receipt,merge,grant,
  seconds:Object.freeze({bike:4,magnet:1.2,shield:.6,turbo:.32,double:1.6,box:0}),
  range:8.21,rangeAdd:.95,standardRank:30
 })
})();
if(typeof module!=='undefined'&&module.exports)module.exports=dashEconomy;
