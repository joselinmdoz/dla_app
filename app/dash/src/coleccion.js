'use strict';
// El vestuario utiliza el mismo rig que la carrera. Solo se mantiene la
// apariencia visible de cada protagonista, incluso mientras se compara.
let outfitYaw=-.21,suitIndex=0,opening=false,purchaseBusy=false;
function fitPreview(){
 const x=podium.position.x;
 camera.clearViewOffset();camera.fov=36;
 const z=vertical?max(8.72,3.26/camera.aspect):max(5.75,7.6/camera.aspect);
 camera.position.set(0,1.38,z);camera.lookAt(0,1.35,0);
 const horizontal=vertical?0:x/(camera.aspect*z*.65)-.206;
 camera.setViewOffset(width,height,width*horizontal,height*(vertical?.207:.03),width,height);
 camera.updateProjectionMatrix()
}
function showroom(id=prefs.equipped[selected],confirm=false,message=''){
 document.body.dataset.studio='skins';
 suitIndex=id;wearSkin(selected,id);fitPreview();
 const own=prefs.owned[selected].includes(id),on=id===prefs.equipped[selected],price=ticketCost[id],enough=prefs.tickets>=price;
 const prompt=confirm?'Te quedarán '+fmt(prefs.tickets-price)+' tickets.':on?'Llevas esta apariencia.':own?'En tu colección':enough?'Solo cambia el aspecto.':'Consigue tickets al abrir cajas.';
 const label=on?'Listo':own?'Equipar':(confirm?'Confirmar':'Desbloquear')+' · '+svg('ticket')+price;
 openCard('skins','Vestuario',panelClose()+'<div class="studioLine">'+names[selected]+'<span>'+svg('ticket')+fmt(prefs.tickets)+'</span><button id="turnSuit" aria-label="Girar modelo">Girar ↻</button></div>'+
 '<div class="row browse">'+circle('prev','suitPrev','Anterior')+'<span><b>'+suitNames[selected][id]+'</b><small>'+(id+1)+' / 6</small></span>'+circle('next','suitNext','Siguiente')+'</div>'+
 '<div class="strip">'+suitNames[selected].map((name,i)=>'<button aria-label="'+name+'" id="suit'+i+'" class="'+(i===id?'on':'')+'">'+(prefs.owned[selected].includes(i)?'✓':svg('lock'))+'</button>').join('')+'</div>'+
 '<p role="status">'+(message||prompt)+'</p>'+(!own&&!enough?btn('needTickets',svg('ticket')+price+' · Ver cajas'):btn(on?'back':confirm||own?'applySuit':'confirmSuit',label,true))+
 (confirm?btn('cancelSuit','Cancelar'):''))
}
let parcelStage,parcelClock=0,parcelOpen=-1,parcelPrize=null;
function unpackStage(){
 const world=new T.Scene(),lens=new T.PerspectiveCamera(37,1,.1,32);
 world.background=col(0x071328);
 put(world,new T.HemisphereLight(0xfff9ef,0xf7bdff,1.77));
 put(world,new T.DirectionalLight(0xfff4cf,2.63),3,6,4);
 put(world,new T.DirectionalLight(0x9ddfff,2.2),-3,2,-3);
 const aura=plane(world,radial(0x236fd5,1),0,.17,-2,12,12);
 const shine=plane(world,radial(0xffb51a,.91),0,.2,-.86,4.2,4.2);
 const root=group(world),body=group(root),lid=group(root,0,.245,-.69);
 const amber=0xfa7d08,band=0xffc123,trim=0xffed91,night=0x13274a;
 soft(body,amber,0,-.28,0,1.75,1.05,1.45,.19);
 soft(body,night,0,.226,0,1.73,.085,1.45,.18);
 soft(body,band,0,-.76,0,1.83,.172,1.51,.21);
 soft(lid,amber,0,.211,.69,1.91,.37,1.61,.18);
 soft(lid,band,0,.05,.69,1.914,.15,1.626,.2);
 for(let side of sides){
  soft(body,band,.681*side,-.27,0,.246,1.14,1.506);
  soft(lid,band,.681*side,.25,.69,.254,.419,1.63);
  for(let y of [-.66,.12])ball(body,trim,.681*side,y,.759,.042);
  line(lid,trim,[[0,.47,.69],[side*.365,.758,.679],[side*.486,.608,.71],[0,.45,.69]],.072,22,8)
 }
 soft(lid,band,0,.465,.69,.16,.189,1.44);
 for(const [r,c,z] of [[.397,trim,.765],[.36,night,.79]])cyl(body,c,0,-.222,z,r,r,.055,48).rotation.x=PI/2;
 badge(body,0,-.222,.822,.333);batch(body);batch(lid);
 const bonus=group(root),money=group(bonus),ticket=group(bonus);
 token(money,'coin');
 soft(ticket,0x782cc8,0,0,0,1.05,.62,.079);
 soft(ticket,0xce8bff,0,0,.041,.956,.535,.032);
 for(let i=-2;i<=2;i++)box(ticket,0x642a94,.232,i*.104,.061,.028,.061,.023);
 badge(ticket,-.127,0,.073,.22);ticket.rotation.z=.3;
 const burst=Array.from({length:mobileDevice?30:60},(_,i)=>{
  const b=box(root,[trim,0xff9930,0xf8566d,0x2ee6ff,0xffffff][i%5],0,0,0,.063,.107,.027);
  b.castShadow=false;return b
 });
 return {world,lens,aura,shine,root,lid,burst,bonus,ticket,money}
}
function renderParcel(dt){
 const {world,lens,shine,root,lid,burst,bonus,ticket,money}=parcelStage||(parcelStage=unpackStage());
 const t=parcelClock+=dt,age=parcelOpen<0?-1:t-parcelOpen;
 const f=age<0?0:ease(clamp((age-.12)*2.71)),shake=age>0&&age<.28?sin(age*64)*.09*(1-f):0;
 lens.aspect=width/height;lens.position.set(0,1,max(6,4.65/lens.aspect));lens.lookAt(0,.17,0);
 lens.setViewOffset(width,height,0,height*(vertical?.164:.037),width,height);
 lens.updateProjectionMatrix();
 root.position.set(0,.033*sin(t*3)-.299*f,0);
 root.rotation.set(.108,-.352+.193*sin(t*1.58)+.29*f,shake);
 lid.rotation.x=-1.94*f;shine.visible=f>0;shine.material.opacity=.42*f+.12*sin(age*4);
 bonus.visible=f>0;bonus.position.y=.37+1.01*f+.065*sin(t*4);
 money.visible=!!parcelPrize?.coins;ticket.visible=!!parcelPrize?.tickets;
 money.position.x=ticket.visible?-.486:0;money.rotation.y=.55*sin(t*3);
 ticket.position.x=money.visible?.486:0;ticket.rotation.y=.308*cos(t*3);
 burst.forEach((b,i)=>{
  const u=(age-.187-(i%6)*.039)*.855;
  b.visible=u>0&&u<1;
  if(!b.visible)return;
  b.position.set(sin(i*7)*u*2.83,.45+u*((i%7)*.54+3.56)-6*u*u,cos(i*11)*u*2.83);
  b.rotation.set(u*16,i,u*7+i)
 });
 renderer.render(world,lens)
}
function prizeSummary(p){
 if(!p)return '';
 return [p.coupons?p.coupons+' cupón de prueba · NO CANJEABLE':'',p.coins?'+'+fmt(p.coins)+' monedas':'',p.tickets?'+'+fmt(p.tickets)+' ticket'+(p.tickets===1?'':'s'):''].filter(Boolean).join(' · ')
}
function parcelDialog(message=''){
 document.body.dataset.studio='boxes';
 const n=pendingCount();
 openCard('boxes','Recompensas',panelClose()+
 '<div class="studioLine"><span>'+svg('coin')+fmt(prefs.coins)+'</span><span>'+svg('ticket')+fmt(prefs.tickets)+'</span></div>'+
 '<strong class="parcelResult" role="status">'+(message||(n?fmt(n)+' caja'+(n===1?' pendiente':'s pendientes'):'Sin cajas pendientes'))+'</strong>'+
 (n?'<div class="row">'+btn('oneBox','Abrir una',true)+(n>1?btn('allBoxes','Todas · '+fmt(n)):'')+'</div>':'<p>Busca las cajas doradas en las rampas y en la calle.</p>')+
 (globalThis.dashAccount?.active?'<p>Ensayo gratuito · Ningún premio tiene valor comercial.</p>':'<p>95 % monedas · 5 % tickets<br>Solo premios virtuales. Participación gratuita.</p>')+
 (!message&&prefs.lastPrize?'<small>Último premio · '+prizeSummary(prefs.lastPrize)+'</small>':'')+
 btn('walletBoxes','Mis recompensas')+btn('back',mode==='end'?'Volver a resultados':'Volver'))
}
async function claimSelection(all){
 if(opening||!pendingCount())return;
 opening=true;
 const start=prefs.opened,amount=all?pendingCount():1;
 const result=await (globalThis.dashAccount?.active?dashAccount.open(amount):walletTurn(()=>claimBoxes(start,amount))).catch(()=>'storage');
 opening=false;updateHome();
 if(dialog!=='boxes')return;
 if(typeof result==='string'){parcelDialog(result==='changed'?'Cajas actualizadas. Revisa el saldo.':'No se pudo guardar. Conservas las cajas.');return}
 parcelOpen=parcelClock;parcelPrize=result;
 sound.cue(result.tickets?'unlock':'box');
 parcelDialog(prizeSummary(result))
}
function collectionButton(id){
 if(id==='skins'){reconcile();outfitYaw=-.21;showroom();return true}
 if(id==='endBoxes'||id==='boxes'||id==='needTickets'){
  if(dialog==='skins'){closeCard();layoutMenu()}
  reconcile();parcelPrize=null;parcelOpen=-1;parcelClock=0;parcelDialog();return true
 }
 if(dialog==='boxes'&&['oneBox','allBoxes'].includes(id)){claimSelection(id==='allBoxes');return true}
 if(dialog!=='skins')return false;
 if(id==='turnSuit')outfitYaw+=PI*.5;
 else if(id==='suitPrev'||id==='suitNext'||/^suit[0-5]$/.test(id)){
  const which=id==='suitPrev'?suitIndex+5:id==='suitNext'?suitIndex+1:+id[4];
  showroom(which%6)
 }else if(id==='cancelSuit'||id==='confirmSuit')showroom(suitIndex,id==='confirmSuit');
 else if(id==='applySuit'){
  if(purchaseBusy)return true;
  purchaseBusy=true;
  const hero=selected,which=suitIndex;
  (globalThis.dashAccount?.active?dashAccount.buy('skin',{hero,id:which}):walletTurn(()=>wearPurchase(hero,which))).catch(()=>'storage').then(result=>{
   purchaseBusy=false;
   if(dialog!=='skins'||selected!==hero||which!==suitIndex)return;
   if(result==='ok')sound.cue('mission');
   showroom(which,false,result==='ok'?'¡Apariencia equipada!':result==='low'?'Tickets insuficientes.':'No se pudo guardar la compra.')
  })
 }else return false;
 return true
}
