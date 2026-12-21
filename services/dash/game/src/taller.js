'use strict';
// El taller no depende de la conexión ni de la ciudad seleccionada.
const workshopRules={
 bike:'Un 25 % más de velocidad con Firulais detrás. Los golpes siguen contando.',
 magnet:'Empieza a atraer monedas desde más lejos.',
 shield:'Absorbe un solo choque. El efecto termina al recibirlo.',
 turbo:'Cruza obstáculos a un 29 % más de velocidad. El ritmo de la bici y el turbo no se suma.',
 double:'Duplica tus puntos durante unos segundos. Tu multiplicador permanente se conserva.',
 box:'Aumenta los premios de monedas. Las fichas y su conversión por duplicados mantienen su valor.'
};
function benefit(k,n){
 const es=x=>x.toLocaleString('es-ES',{maximumFractionDigits:2});
 if(k==='box')return n?'+'+Math.round(n*dashEconomy.bonus*100)+' % de monedas':'Premio base';
 return es(duration(k,n))+' s'+(k==='magnet'?' · '+es(magnetRange(n))+' m':'')
}
function tierBar(n){
 return '<div class="tierBar">'+Array.from({length:5},(_,i)=>'<i class="'+(i<n?'lit':'')+'"></i>').join('')+'</div>'
}
function accountBanner(message=''){
 return '<div class="account"><span>'+svg('coin')+'<b id="balance">'+fmt(prefs.coins)+'</b></span><strong aria-live="polite">'+(message||'Para Dani y Leo en toda Cuba')+'</strong></div>'
}
function workshop(message='',offset=0){
 reconcile();updateHome();
 const tiles=upgradeIds.map(k=>{
  const n=upgradeLevel(k),maxed=n===5,price=upgradePrices[n],afford=prefs.coins>=price;
  return '<article class="part" style="--paint:#'+col(boosts[k][1]).getHexString()+'"><div class="partTop">'+pic(k)+'<div><b>'+boosts[k][0]+'</b>'+tierBar(n)+'</div><small>'+n+' / 5</small></div>'+
   '<div class="gain">'+benefit(k,n)+(maxed?'':svg('next')+'<strong>'+benefit(k,n+1)+'</strong>')+'</div>'+
   '<button id="inspect-'+k+'" class="quote '+(afford?'can':'')+'" '+(maxed?'disabled':'')+'>'+(maxed?svg('star')+'Nivel máximo':(afford?'Mejorar':'Ver mejora')+'<span>'+svg('coin')+fmt(price)+'</span>')+'</button></article>'
 }).join('');
 openCard('shop','Taller DLA',panelClose()+accountBanner(message)+'<div class="parts">'+tiles+'</div><p>Las mejoras son permanentes. Gana monedas corriendo y abriendo cajas.</p>'+btn('back','Volver'));
 $('card').scrollTop=offset
}
let order=null;
function inspectUpgrade(k){
 const level=upgradeLevel(k),cost=upgradePrices[level];
 if(dialog!=='shop'||!upgradeIds.includes(k)||level===5)return;
 order={k,target:level+1,offset:$('card').scrollTop};
 const enough=prefs.coins>=cost;
 openCard('purchase',boosts[k][0],panelClose()+accountBanner('Nivel '+level+' → '+(level+1))+
 '<div class="quoteInfo">'+pic(k)+'<p>'+workshopRules[k]+'</p></div>'+
 '<div class="twins"><div>Ahora<strong>'+benefit(k,level)+'</strong></div>'+svg('next')+'<div>Con la mejora<strong>'+benefit(k,level+1)+'</strong></div></div>'+
 '<p>'+(enough?'Después de la compra te quedarán '+fmt(prefs.coins-cost)+' monedas.':'Te faltan '+fmt(cost-prefs.coins)+' monedas para esta mejora.')+'</p>'+
 (enough?btn('buy-'+k+'-'+(level+1),'Comprar por '+svg('coin')+fmt(cost),true):'')+
 btn('cancelUpgrade',enough?'Cancelar':'Volver al taller'))
}
function workshopButton(id){
 if(mode!=='home')return false;
 if(id==='shop'){workshop();return true}
 if(id.startsWith('inspect-')){inspectUpgrade(id.slice(8));return true}
 if(dialog!=='purchase'||!order)return false;
 const {k,target,offset}=order;
 if(id==='cancelUpgrade'||id==='closePanel'){order=null;workshop('',offset);return true}
 if(id!=='buy-'+k+'-'+target)return false;
 order=null;
 (globalThis.dashAccount?.active?dashAccount.buy('upgrade',{key:k,target}):walletTurn(()=>purchaseUpgrade(k,target))).catch(()=>'storage').then(status=>{
 if(status==='ok')sound.cue('mission');
 const msg={ok:'¡'+boosts[k][0]+' al nivel '+target+'!',storage:'No se pudo guardar. Conservas tus monedas.',low:'Saldo insuficiente',changed:'La mejora ya cambió. Revisa el nivel.'};
 if(dialog==='purchase')workshop(msg[status],offset);else {if(dialog!=='skins')wearSkin(selected,prefs.equipped[selected]);updateHome()}});return true
}
window.addEventListener('storage',ev=>{
 if(ev.key!==keyName||mode!=='home'||!ev.newValue)return;
 if(reconcile()){
  if(dialog==='shop'||dialog==='purchase'){order=null;workshop('Saldo actualizado')}
  else updateHome()
 }
});
