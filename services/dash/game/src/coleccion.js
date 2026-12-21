'use strict';
// El vestuario utiliza el mismo rig que la carrera. Solo se mantiene la
// apariencia visible de cada protagonista, incluso mientras se compara.
let outfitYaw=-.21,suitIndex=0,opening=false,purchaseBusy=false,suitOrder=null;
function fitPreview(){
 const x=podium.position.x;
 camera.clearViewOffset();camera.fov=36;
 const room=vertical?clamp($('card').getBoundingClientRect().top/height,.35,.56):1;
 const z=vertical?max(4.88/room,3.26/camera.aspect):max(5.75,7.6/camera.aspect);
 camera.position.set(0,1.38,z);camera.lookAt(0,1.35,0);
 const horizontal=vertical?0:x/(camera.aspect*z*.65)-.206;
 camera.setViewOffset(width,height,width*horizontal,height*(vertical?.5-.506*room:.03),width,height);
 camera.updateProjectionMatrix()
}
const suitLabel=(hero,id)=>['Dani','Leo'][hero]+' · '+suitNames[hero][id];
const suitRarity=id=>dashEconomy.rarities[dashEconomy.tier(id)];
const oldTickets=n=>fmt(n)+(n===1?' ticket anterior':' tickets anteriores');
function suitDeal(id,method,message){
 const {have,need,price,tickets,used,canRedeem,canBuy}=dashEconomy.quote(prefs,selected,id);
 const owned=prefs.owned[selected].includes(id),on=id===prefs.equipped[selected];
 const buy=method==='coins',refund=(have-(buy?0:used))*dashEconomy.duplicateValue[id];
 const status=text=>'<p class="suitNote" role="status">'+(message||text)+'</p>';
 suitOrder=null;
 if(owned){
  if(!on)suitOrder={method:'equip',revision:prefs.revision};
  return status((id?'En tu colección':'Gratis')+(on?' · Equipada':'')+' · Solo cambia tu aspecto.')+
   btn(on?'back':'applySuit',on?'Listo':'Equipar',true)
 }
 if(method&&(buy?canBuy:canRedeem)){
  suitOrder={method,revision:prefs.revision,refund};
  const payment=buy?fmt(price)+' monedas':[used?fmt(used)+' fichas':'',tickets?oldTickets(tickets):''].filter(Boolean).join(' + ');
  const remaining=buy?fmt(prefs.coins-price+refund)+' monedas':fmt(prefs.coins+refund)+' monedas'+(tickets?' y '+oldTickets(prefs.tickets-tickets):'');
  return '<div class="suitCost">Desbloquear y equipar por '+payment+'</div>'+
   status((refund?'Las fichas sobrantes te dan '+fmt(refund)+' monedas. ':'')+'Saldo final de '+remaining+'.')+
   '<div class="row suitConfirm">'+btn('cancelSuit','Cancelar')+btn('applySuit','Confirmar',true)+'</div>'
 }
 const coinButton='<button id="buySuit" '+(canBuy?'':'disabled')+'><b>'+svg('coin')+fmt(price)+'</b><small>'+
  (canBuy?'Comprar con monedas':'Faltan '+fmt(price-prefs.coins))+'</small></button>';
 if(!dashEconomy.hasDrops(id))return '<div class="suitWays">'+coinButton+'</div>'+status('Aventuras · Solo con monedas del juego.');
 const legacy=prefs.tickets?'Tienes '+oldTickets(prefs.tickets)+'. '+(tickets?'Completar el canje requiere '+oldTickets(tickets)+'.':'Se conservarán al canjear.'):'';
 return '<div class="suitProgress"><span>Fichas de '+suitLabel(selected,id)+'</span><b>'+have+' / '+need+'</b>'+
  '<progress value="'+have+'" max="'+need+'" aria-label="Fichas de '+suitLabel(selected,id)+'"></progress></div>'+
  '<div class="suitWays">'+coinButton+'<span>o</span>'+
  '<button id="confirmSuit" '+(canRedeem?'':'disabled')+'><b>'+svg('ticket')+need+' fichas</b><small>'+
  (canRedeem?'Canjear':'Faltan '+(need-have))+'</small></button></div>'+
  status(legacy||(canRedeem?'¡Ya tienes las fichas! Canjea sin gastar monedas.':'Consigue las fichas de esta apariencia en las cajas.'))+
  '<button id="needTickets">'+svg('box')+'Ver cajas'+(pendingCount()?' · '+fmt(pendingCount()):'')+svg('next')+'</button>'
}
function showroom(id=prefs.equipped[selected],method='',message=''){
 document.body.dataset.studio='skins';
 suitIndex=id;wearSkin(selected,id);
 const list=prefs.owned[selected];
 const looks=suitNames[selected].map((name,i)=>{
  const owned=list.includes(i),on=prefs.equipped[selected]===i,ready=!owned&&dashEconomy.quote(prefs,selected,i).canRedeem;
  const state=on?'Equipada':owned?'Adquirida':ready?'Canje disponible':'Bloqueada';
  return '<button aria-label="'+name+', '+suitRarity(i)+', '+state+'" title="'+name+'" aria-pressed="'+(i===id)+'" id="suit'+i+'" data-tier="'+dashEconomy.tier(i)+'">'+
   (i?'<small>'+i+'</small>':'')+(on?svg('shirt'):owned?'✓':ready?svg('star'):svg('lock'))+(i?'':'<small>Base</small>')+'</button>'
 }).join('');
 openCard('skins','Vestuario',panelClose()+'<div class="suitSheet" data-tier="'+dashEconomy.tier(id)+'">'+
  '<div class="studioLine"><button id="suitHero" aria-label="Cambiar a '+names[1-selected]+'">'+names[selected]+' '+list.length+'/'+suitNames[selected].length+' ⇄</button>'+
  '<span aria-label="Saldo de monedas">'+svg('coin')+fmt(prefs.coins)+'</span><button id="turnSuit" aria-label="Girar modelo">Girar ↻</button></div>'+
  '<div class="row browse">'+circle('prev','suitPrev','Anterior')+'<span><b>'+suitNames[selected][id]+'</b><small>'+(id?suitRarity(id):'Gratis')+'</small></span>'+
  circle('next','suitNext','Siguiente')+'</div><div class="strip">'+looks+'</div>'+suitDeal(id,method,message)+'</div>');
 fitPreview()
}
let parcelStage,parcelClock=0,parcelOpen=-1,parcelPrize=null,parcelRoom=0,parcelHeight=0,parcelWidth=0;
function unpackStage(){
 const world=new T.Scene(),lens=new T.PerspectiveCamera(37,1,.1,32);
 world.background=col(0x071328);
 put(world,new T.HemisphereLight(0xfff9ef,0xf7bdff,1.77));
 put(world,new T.DirectionalLight(0xfff4cf,2.63),3,6,4);
 put(world,new T.DirectionalLight(0x9ddfff,2.2),-3,2,-3);
 const aura=plane(world,radial(0x236fd5,1),0,.17,-2,12,12);
 const shine=plane(world,radial(0xffb51a,.91),0,.2,-.86,4.2,4.2);
 const root=group(world),body=group(root),lid=group(root,0,.245,-.69);
 const amber=0x233452,band=0xefa228,trim=0xffe3a0,night=0x0b1228;
 soft(body,amber,0,-.28,0,1.75,1.05,1.45,.19);
 soft(body,night,0,.226,0,1.73,.085,1.45,.18);
 // Maleta de mensajería. Se hornea cada parte rígida por separado.
 soft(body,0x774729,0,-.238,.729,1.61,.79,.054,.15);
 soft(body,night,0,-.238,.752,1.55,.732,.054,.15);
 soft(body,trim,0,.167,0,1.795,.035,1.483);
 for(let j=0;j<15;j++)for(const y of [-.556,.068])box(body,0xe1a956,-.711+.101*j,y,.783,.047,.012,.012);
 for(let a of sides){
  for(let b of sides){
   soft(body,band,a*.816,-.659,b*.666,.201,.211,.188);
   soft(lid,band,a*.855,.335,.69+b*.716,.21,.177,.2);
   ball(lid,trim,a*.863,.34,.69+b*.815,.042,.042,.022);
  }
  line(body,band,[[.874*a,-.1,-.28],[1.025*a,-.24,-.24],[1.025*a,-.24,.24],[.874*a,-.1,.28]],.044,12);
  rod(body,0x81442c,[1.025*a,-.24,-.17],[1.025*a,-.24,.17],.069);
  for(const y of [-.398,-.177,.045])ball(body,trim,.678*a,y,.807,.022,.022,.015);
  box(lid,trim,.681*a,.247,1.509,.063,.369,.031)
 }
 const clasp=group(root,0,.18,.842);
 soft(clasp,band,0,.02,0,.216,.247,.072);
 soft(clasp,night,0,-.012,.038,.127,.093,.022);
 batch(clasp);
 const rim=new T.MeshPhongMaterial({color:0xffbf36,specular:0xffcf80,shininess:29});
 mesh(body,new T.TorusGeometry(.373,.021,8,44),rim,0,-.232,.822);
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
 badge(body,0,-.222,.822,.333,emblem);batch(body);batch(lid);
 const bonus=group(root),money=group(bonus),ticket=group(bonus),voucher=group(bonus);
 soft(voucher,band,0,0,0,1.19,.73,.085);
 soft(voucher,night,0,0,.051,1.096,.642,.042);
 badge(voucher,0,0,.094,.266,emblem);
 for(const s of sides)for(let j=0;j<4;j++)ball(voucher,trim,.46*s,(j-1.5)*.122,.083,.026);
 batch(voucher);
 token(money,'coin');
 soft(ticket,0x782cc8,0,0,0,1.05,.62,.079);
 soft(ticket,0xce8bff,0,0,.041,.956,.535,.032);
 for(let i=-2;i<=2;i++)box(ticket,0x642a94,.232,i*.104,.061,.028,.061,.023);
 badge(ticket,-.127,0,.073,.22);ticket.rotation.z=.3;
 batch(ticket);
 const spark=new T.Object3D(),count=mobileDevice?36:67;
 const burst=put(root,new T.InstancedMesh(new T.BoxGeometry(.063,.107,.027),new T.MeshBasicMaterial(),count));
 burst.frustumCulled=false;
 for(let i=0;i<count;i++)burst.setColorAt(i,col([trim,0xff9930,0xf8566d,0x2ee6ff,0xffffff][i%5]));
 return {world,lens,aura,shine,root,lid,burst,bonus,ticket,money,voucher,clasp,spark,count}
}
function renderParcel(dt){
 const {world,lens,shine,root,lid,burst,bonus,ticket,money,voucher,clasp,spark,count}=parcelStage||(parcelStage=unpackStage());
 const t=parcelClock+=dt,age=parcelOpen<0?-1:t-parcelOpen;
 const f=age<0?0:ease(clamp((age-.12)*2.71)),shake=age>0&&age<.28?sin(age*64)*.09*(1-f):0;
 if(vertical&&(!parcelRoom||parcelHeight!==height||parcelWidth!==width)){
  parcelRoom=clamp($('card').getBoundingClientRect().top/height,.35,.62);parcelHeight=height;parcelWidth=width
 }
 lens.aspect=width/height;lens.position.set(0,1,max(6,4.65/lens.aspect,vertical?5.32/parcelRoom:0));lens.lookAt(0,.17,0);
 lens.setViewOffset(width,height,0,height*(vertical?.5-.52*parcelRoom:.037),width,height);
 lens.updateProjectionMatrix();
 root.position.set(0,.033*sin(t*3)-.299*f,0);
 root.rotation.set(.108,-.352+.193*sin(t*1.58)+.29*f,shake);
 const bump=age>0?.18*sin(PI*clamp((age-.13)*2.3)):0;
 root.scale.set(1+bump*.27,1-bump*.46,1+bump*.18);
 clasp.rotation.x=1.46*ease(clamp(age*8.7));
 lid.rotation.x=-1.94*f-bump;shine.visible=f>0;shine.material.opacity=.42*f+.12*sin(age*4);
 bonus.visible=f>0;bonus.position.y=.37+1.01*f+.065*sin(t*4);
 money.visible=!!parcelPrize?.coins;ticket.visible=!!parcelPrize?.drops?.length;
 voucher.visible=!!parcelPrize?.coupons;
 const shown=+money.visible+ +ticket.visible+ +voucher.visible;
 bonus.scale.setScalar((shown===3?.73:1)*(.74+.26*f)+bump);
 money.position.x=-(shown-1)*.55;money.rotation.y=.55*sin(t*3)+(1-f)*PI;
 ticket.position.x=money.visible?.55:0;ticket.rotation.y=.308*cos(t*3);
 voucher.position.set(0,shown===1?0:.65,.33);voucher.rotation.z=-.15+.09*sin(t*3);
 if(shown===2&&voucher.visible){ticket.position.x=money.position.x=-.58;voucher.position.set(.6,.07,0)}
 let visible=0;
 if(age>0&&age<1.7)for(let i=0;i<count;i++){
  const u=(age-.166-(i%6)*.039)*.855;
  if(u<=0||u>=1)continue;
  spark.position.set(sin(i*7)*u*2.83,.45+u*((i%7)*.54+3.56)-6*u*u,cos(i*11)*u*2.83);
  spark.rotation.set(u*16,i,u*7+i);spark.scale.setScalar(clamp(4*(1-u)));spark.updateMatrix();
  burst.setMatrixAt(visible++,spark.matrix)
 }
 burst.count=visible;burst.visible=visible>0;
 if(visible)burst.instanceMatrix.needsUpdate=true;
 renderer.render(world,lens)
}
function dropSummary(d){
 const doubled=(d.converted||0)/dashEconomy.duplicateValue[d.id],kept=d.amount-doubled;
 return [suitLabel(d.hero,d.id)+' ('+suitRarity(d.id)+')',kept?'+'+fmt(kept)+(kept===1?' ficha':' fichas'):'',
  doubled?fmt(doubled)+(doubled===1?' repetida':' repetidas')+' → +'+fmt(d.converted)+' monedas':''].filter(Boolean).join(' · ')
}
function prizeSummary(p){
 if(!p)return '';
 if(p.kind==='coins')return '+'+fmt(p.amount)+' monedas';
 if(p.kind==='tickets')return p.id&&dashEconomy.valid(p.hero,p.id)?dropSummary(p):'+'+oldTickets(p.amount);
 if(p.kind==='skin'&&dashEconomy.valid(p.hero,p.id)){
  const extras=p.converted/dashEconomy.duplicateValue[p.id],used=-p.fragments-extras;
  return ['Desbloqueada',suitLabel(p.hero,p.id),p.method==='coins'?'−'+fmt(dashEconomy.skinPrices[p.id])+' monedas':'',
   used?'−'+fmt(used)+(used===1?' ficha':' fichas'):'',p.tickets?'−'+oldTickets(-p.tickets):'',extras?fmt(extras)+(extras===1?' sobrante':' sobrantes')+' → +'+fmt(p.converted)+' monedas':''].filter(Boolean).join(' · ')
 }
 const drops=p.drops||[],coins=p.coins-drops.reduce((sum,d)=>sum+d.converted,0);
 return [p.coupons?p.coupons+(p.coupons===1?' cupón de prueba':' cupones de prueba')+' · NO CANJEABLE':'',coins?'+'+fmt(coins)+' monedas':'',
  p.tickets?'+'+oldTickets(p.tickets):'',...drops.map(dropSummary)].filter(Boolean).join(' · ')
}
function parcelDialog(message=''){
 document.body.dataset.studio='boxes';
 parcelRoom=0;
 const n=pendingCount(),drop=parcelPrize?.drops?.[0],link=drop&&mode==='home';
 const chance=dashEconomy.ticketWeight/1000;
 openCard('boxes','Recompensas',panelClose()+
 '<div class="studioLine"><span>'+svg('coin')+fmt(prefs.coins)+'</span><span>'+svg('ticket')+fmt(dashEconomy.total(prefs))+' fichas</span></div>'+
 '<strong class="parcelResult" role="status">'+(message||(n?fmt(n)+' caja'+(n===1?' pendiente':'s pendientes'):'Sin cajas pendientes'))+'</strong>'+
 (link?'<button id="dropSuit" data-tier="'+dashEconomy.tier(drop.id)+'">Ver '+suitLabel(drop.hero,drop.id)+svg('next')+'</button>':'')+
 (n?'<div class="row">'+btn('oneBox','Abrir una',true)+(n>1?btn('allBoxes','Todas · '+fmt(n)):'')+'</div>':'<p>Busca las cajas doradas en las rampas y en la calle.</p>')+
 (globalThis.dashAccount?.player?'<p>Ensayo gratuito · Ningún premio tiene valor comercial.</p>':'<p>'+(100-chance)+' % monedas · '+chance+' % fichas de una apariencia<br>Solo premios virtuales. Participación gratuita.</p>')+
 (!message&&prefs.lastPrize?'<small class="lastDrop">Último premio · '+prizeSummary(prefs.lastPrize)+'</small>':'')+
 '<div class="row parcelNav">'+btn('walletBoxes','Mis recompensas')+btn('back',mode==='end'?'Ver resultados':'Volver')+'</div>')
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
 sound.cue(result.drops?.length?'unlock':'box');
 parcelDialog((result.amount>1?fmt(result.amount)+' cajas · ':'')+prizeSummary(result))
}
function collectionButton(id){
 if(id==='dropSuit'&&dialog==='boxes'&&mode==='home'&&parcelPrize?.drops?.length){
  const drop=parcelPrize.drops[0];closeCard();reconcile();if(selected!==drop.hero)switchHero();
  outfitYaw=-.21;showroom(drop.id);return true
 }
 if(id==='skins'){reconcile();outfitYaw=-.21;showroom();return true}
 if(id==='endBoxes'||id==='boxes'||id==='needTickets'){
  if(dialog==='skins'){closeCard();layoutMenu()}
  reconcile();parcelPrize=null;parcelOpen=-1;parcelClock=0;parcelDialog();return true
 }
 if(dialog==='boxes'&&['oneBox','allBoxes'].includes(id)){claimSelection(id==='allBoxes');return true}
 if(dialog!=='skins')return false;
 if(id==='suitHero'){
  wearSkin(selected,prefs.equipped[selected]);switchHero();showroom(suitIndex)
 }else if(id==='turnSuit')outfitYaw+=PI*.5;
 else if(id==='suitPrev'||id==='suitNext'||/^suit\d+$/.test(id)){
  const count=suitNames[selected].length;
  const which=id==='suitPrev'?(suitIndex+count-1)%count:id==='suitNext'?(suitIndex+1)%count:Number(id.slice(4));
  if(dashEconomy.valid(selected,which))showroom(which)
 }else if(id==='cancelSuit'||id==='confirmSuit'||id==='buySuit'){
  reconcile();showroom(suitIndex,id==='confirmSuit'?'fragments':id==='buySuit'?'coins':'')
 }
 else if(id==='applySuit'){
  if(purchaseBusy||!suitOrder)return true;
  purchaseBusy=true;
  const hero=selected,which=suitIndex,{method,revision,refund}=suitOrder;
  suitOrder=null;
  (globalThis.dashAccount?.active?dashAccount.buy('skin',{hero,id:which,method}):walletTurn(()=>wearPurchase(hero,which,method,revision))).catch(()=>'storage').then(result=>{
   purchaseBusy=false;updateHome();
   if(dialog!=='skins'||selected!==hero||which!==suitIndex){
    if(mode==='home'&&dialog!=='skins')wearSkin(selected,prefs.equipped[selected]);
    return
   }
   if(result==='ok')sound.cue('mission');
   const msg={ok:'¡Apariencia equipada!'+(refund?' +'+fmt(refund)+' monedas por las fichas sobrantes.':''),low:'Saldo insuficiente.',
    changed:'La colección cambió. Revisa el saldo y vuelve a elegir.'};
   showroom(which,'',msg[result]||'No se pudo guardar la compra.')
  })
 }else return false;
 return true
}
