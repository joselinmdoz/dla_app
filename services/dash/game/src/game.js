'use strict';
const $=id=>document.getElementById(id),fmt=n=>Math.floor(n).toLocaleString('es-DO').replaceAll(',','.');
const svg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="'+paths[k]+'"/></svg>';
const circle=(k,h,title)=>'<button class="circle" id="'+h+'" aria-label="'+title+'" title="'+title+'">'+svg(k)+'</button>';
const pic=k=>'<i class="pic" style="--tint:#'+col(boosts[k][1]).getHexString()+'">'+svg(k)+'</i>';
Object.assign(paths,{
 ticket:'M1 5h22v5a2 2 0 0 0 0 4v5H1v-5a2 2 0 0 0 0-4zM15 7h2v3h-2zm0 5h2v2h-2zm0 4h2v2h-2zM8 8l1.25 2.5 2.75.42-2 2 .5 2.8L8 14.4l-2.5 1.32.5-2.8-2-2 2.75-.42Z',
 shirt:'M8 2a4 4 0 0 0 8 0l7 4-3 6-2-1v11H6V11l-2 1-3-6z',
 podium:'M2 12h5v10H2zM9 9h6v13H9zm8 6h5v7h-5zM12 0l1.2 2.5 2.8.4-2 2 .5 2.8L12 6.4 9.5 7.7l.5-2.8-2-2 2.8-.4z',
 share:'M18 2a3.5 3.5 0 1 1-2.37 6.08L9.2 11.4a4 4 0 0 1 0 1.2l6.43 3.32A3.5 3.5 0 1 1 14.5 18l.04-.45-6.33-3.29a3.5 3.5 0 1 1 0-4.52l6.33-3.29A3.5 3.5 0 0 1 18 2',
 expand:'M3 3h7v2.6H5.6V10H3zm11 0h7v7h-2.6V5.6H14zM3 14h2.6v4.4H10V21H3zm15.4 0H21v7h-7v-2.6h4.4z',
 shrink:'M10 10H3V7.4h4.4V3H10zm4 0V3h2.6v4.4H21V10zM10 14v7H7.4v-4.4H3V14zm4 0h7v2.6h-4.4V21H14z'
});
selected=prefs.actor===1?1:0;
const names=['DANI','LEO'],ui=$('ui');
ui.innerHTML=`
<section class="screen" id="home">
 <div class="top">
  <div class="row"><button id="records" class="pill" title="Récords y estadísticas">${svg('trophy')}<span><small>Récord</small><b id="best">0</b></span></button><button id="shop" class="pill" title="Mejora tus potenciadores">${svg('coin')}<span><small>Taller DLA</small><b id="bank">0</b></span>${svg('next')}</button><button id="mission" class="pill"></button></div>
  <div class="row tools"><button id="miPerfil" class="circle">Perfil</button>${circle('share','share','Compartir el juego')}${hasFullscreen()?circle('expand','full','Pantalla completa'):''}${circle('pad','help','Cómo jugar')}${circle('sound','audio','Sonido')}${circle('gear','settings','Ajustes')}</div>
 </div>
 <button class="agenda" id="agenda" aria-label="Ver las misiones activas"></button>
 <nav id="dock" aria-label="Colección y competición">
  <button id="skins">${svg('shirt')}<span>Skins<small>${svg('ticket')} <b id="suitBank">0</b></small></span></button>
  <button id="boxes">${svg('box')}<span>Cajas<small id="pending">0</small></span></button>
  <button id="ranking">${svg('podium')}<span>Ranking<small>de Cuba</small></span></button>
  <button id="wallet" aria-label="Mis recompensas y cuenta">${svg('ticket')}<span>Premios<small id="identity">Invitado</small></span></button>
 </nav>
 <img id="title" src="assets/title.svg" alt="DLA DASH">
 <div class="actions"><button class="primary" id="play">${svg('play')}JUGAR</button><button id="map" aria-label="Seleccionar provincia"></button></div>
 <div class="row" id="choose">${circle('prev','prev','Anterior')}<div><b id="actorName"></b><div id="dots"></div></div>${circle('next','next','Siguiente')}</div>
</section>
<section class="screen" id="hud">
 <div class="top"><div class="row"><div class="stripe"><b id="score">0</b><span id="multi">×1</span></div><div class="stripe">${svg('coin')}<b id="cash">0</b></div></div>${circle('pause','pause','Pausa')}</div>
 <div id="meters"></div><div id="award"></div><div id="pace"></div><div id="effects">${Object.keys(boosts).map(k=>'<div id="p'+k+'" class="effect" style="--tint:#'+col(boosts[k][1]).getHexString()+'">'+pic(k)+'<div><b>'+boosts[k][0]+'</b><div class="time"><div></div></div></div></div>').join('')}</div>
 <div id="banner"></div><div id="tip"></div>
</section>
<section id="story" aria-live="polite"><button type="button" id="skipScene">Omitir ${svg('next')}</button></section>
<div id="veil"><section role="dialog" aria-modal="true" class="card" id="card"></section></div><div id="party"></div>`;
const calmWelcome=matchMedia('(prefers-reduced-motion: reduce)');
let welcomeAge=0;
let mode='home',dialog='',turn=0,homeTime=.56,lastStamp=0,clockGame=0;
const podium=plaza.getObjectByName('podium');
function modeTo(m){mode=m;document.body.dataset.mode=m}
// Resolución interna adaptativa. Se mantienen coordenadas CSS y pasos físicos.
let rasterStep=0,rasterTime=0,rasterFrames=0,fastWindows=0;
function adaptRaster(dt){
 if(!mobileDevice||!prefs.quality||mode!=='run'||run.time<2||dt<=0){
  rasterTime=rasterFrames=fastWindows=0;return
 }
 rasterTime+=dt;rasterFrames++;
 if(rasterTime<2.4)return;
 const ms=rasterTime*1000/rasterFrames,prior=rasterStep;
 rasterTime=rasterFrames=0;
 fastWindows=ms<19?fastWindows+1:0;
 if(ms>34)rasterStep=min(2,rasterStep+1);
 else if(fastWindows>=3){rasterStep=max(0,rasterStep-1);fastWindows=0}
 if(prior!==rasterStep)configure()
}
function configure(){
 lastMirror=-2;
 let q=prefs.quality;
 const pixels=mobileDevice?[460000,745000,1200000]:[850000,1550000,2880000];
 renderer.setPixelRatio((mobileDevice&&mode!=='home'&&q?[1,.88,.78][rasterStep]:1)*min(devicePixelRatio,(mobileDevice?[1.02,1.47,1.94]:[.85,1.12,1.65])[q],Math.sqrt(pixels[q]/(width*height))));
 renderer.shadowMap.enabled=q>0;
 const shadow=sun.shadow,res=mobileDevice?(q===2?1024:512):q===2?2048:1024;
 if(shadow.mapSize.x!==res){shadow.mapSize.set(res,res);if(shadow.map){shadow.map.dispose();shadow.map=null}}
 scene.fog.density=mode==='home'?.014:[.024,.019,.015][q];
 $('audio').innerHTML=svg(prefs.mute?'mute':'sound');
 $('audio').setAttribute('aria-label',prefs.mute?'Activar sonido':'Silenciar')
}
function layoutMenu(){
 let x=menuCamera();podium.position.x=x;
 if(vertical){
  camera.position.z=max(10.75,3.23/camera.aspect);camera.position.y=1.41;
  camera.lookAt(0,1.32,0);camera.setViewOffset(width,height,0,height*.045,width,height);setSky(.51,1)
 }else{
  camera.clearViewOffset();
  $('choose').style.left=(.5+x/(camera.aspect*camera.position.z*.65))*100+'%'
 }
 if(vertical)$('choose').style.left='50%';
 camera.updateProjectionMatrix();
 $('actorName').textContent=names[selected];$('dots').innerHTML=[0,1].map(j=>'<i class="'+(j===selected?'on':'')+'"></i>').join('');
 updateHome();
 if(dialog==='skins')fitPreview()
}
function switchHero(){
 welcomeAge=-.23;
 selected=1-selected;wearSkin(selected,prefs.equipped[selected]);prefs.actor=selected;storePrefs();turn=.47;layoutMenu();sound.cue('click')
}
function closeCard(){
 if(dialog==='skins'){wearSkin(selected,prefs.equipped[selected]);turn=.28}
 document.body.removeAttribute('data-studio');
 $('veil').classList.remove('open');dialog=''}
function toHome(){
 equalRace=false;
 welcomeAge=0;
 closeCard();modeTo('home');if(typeof resetBike==='function')resetBike();resetFaces();boss.root.visible=prank.visible=bossShade.visible=false;$('party').replaceChildren();track.visible=false;plaza.visible=true;
 wearSkin(selected,prefs.equipped[selected]);lighting(true);configure();layoutMenu();
 ocean.position.y=-.54;seaMat.uniforms.shift.value=0;seaMat.uniforms.coast.value=0;
}
function startGame(n=Math.floor(Math.random()*2147483647),intro=false,authorized=false,equal=false){
 if(dashAccount.active&&!authorized){dashAccount.start(intro,equal);return}
 if(!available(prefs.city))return;
 
 closeCard();wearSkin(selected,prefs.equipped[selected]);modeTo('run');resetFaces();clockGame=0;
 camera.clearViewOffset();$('party').replaceChildren();track.visible=true;plaza.visible=false;
 lighting(false);resetRun(n,equal);bruja92.preparar();configure();if(intro)beginReel();else {sound.cue('start');raceEvent('start')}draw(0);lastStamp=performance.now()
}
function openCard(key,title,content){
 dialog=key;$('card').dataset.page=key;$('card').innerHTML='<h1>'+title+'</h1>'+content;
 $('veil').classList.add('open');$('card').scrollTop=0
}
const btn=(id,txt,primary=false)=>'<button class="'+(primary?'primary':'boxbtn')+'" id="'+id+'">'+txt+'</button>';
function stats(){return '<div class="stats"><div><b>'+fmt(run.score)+'</b><small>Puntos</small></div><div><b>'+fmt(run.d)+' m</b><small>Distancia</small></div><div><b>+'+fmt(run.coins)+'</b><small>Monedas</small></div><div><b>'+timeLabel(run.time)+'</b><small>Tiempo</small></div></div>'}
function pauseGame(){
 if(mode!=='run'&&mode!=='pause')return;
 modeTo('pause');saveProgress();openCard('pause','Pausa','<div class="pauseBody"><div>'+stats()+btn('resume','Continuar',true)+'<div class="row">'+btn('settings2','Ajustes')+btn('help2','Cómo jugar')+'</div><div class="row">'+btn('retry','Reiniciar')+btn('exit','Menú')+'</div></div>'+progressList()+'</div>')
}
function resumeGame(){closeCard();modeTo('run');lastStamp=performance.now()}
function finish(){
 if(mode!=='hit')return;
 equalRace=false;modeTo('end');raceEvent('finish');sound.cue(run.newBest?'record':'end');
 if(dashAccount.active){dashAccount.finish(false);return}
 resultCard()
}
function settings(){
 openCard('settings','Ajustes','<span class="tiny">DLA Dash V10.2 · Calidad gráfica</span><div class="choice">'+['Ligera','Media','Alta'].map((s,i)=>'<button class="'+(prefs.quality===i?'on':'')+'" id="q'+i+'">'+s+'</button>').join('')+'</div>'+
 ['music','fx'].map((key,i)=>'<label class="row">'+(i?'Efectos':'Música')+'<input type="range" id="'+key+'" min="0" max="100" value="'+prefs[key]+'"></label>').join('')+
 (mode==='home'?btn('replay','Ver la travesura de '+(selected?'Leo':'Dani')):'')+
 btn('muteSet',prefs.mute?'Activar sonido':'Silenciar')+(!persistent?'<p>El navegador ha bloqueado el guardado local.</p>':'')+btn('back','Listo',true))
}
function help(){
 let detail=['Atrae monedas a distancia.','Acelera y atraviesa obstáculos.','Absorbe un golpe.','Duplica los puntos.','Guarda la caja y ábrela tras la carrera para recibir monedas o fichas de vestuario.','Pedalea '+duration('bike')+' s un 25 % más rápido. Agáchate con ↓ y salta con ↑. No protege de los golpes.'];
 openCard('help','Cómo jugar','<p>Usa las flechas o WASD. Espacio salta y Escape pausa. También puedes deslizar el dedo en las cuatro direcciones.</p><div class="stats"><div>← →<small>Carril</small></div><div>↑ Espacio<small>Salto</small></div><div>↓<small>Deslizar</small></div><div>Esc<small>Pausa</small></div></div><p>Salta vallas, cajas y barriles. Deslízate bajo los arcos de rayas. Esquiva los puestos. Para saltar un coche o una moto, calcula el salto para pasar por encima en su punto más alto. Los faros encendidos indican tráfico de frente. Puedes saltar desde las rampas y cambiar de carril en el aire. Para ir de la turquesa a la azul, salta y desliza dos veces a la izquierda.</p>'+
 Object.keys(boosts).map((k,i)=>'<div class="help">'+pic(k)+'<span><b>'+boosts[k][0]+'</b> · '+detail[i]+'</span></div>').join('')+
 '<p>Los baches frenan y acercan a La Jefa. Firulais persigue las bicis por diversión. Un choque frontal sin protección termina la carrera.</p><p>Completa tres misiones para subir tu multiplicador permanente. Aumentan los puntos y el ritmo inicial. Cada 25 monedas seguidas ganas una bonificación. El potenciador morado duplica los puntos durante unos segundos.</p><p>Abre los envíos de tus carreras en Cajas. Puedes comprar cualquier skin con monedas. Los diseños clásicos también admiten fichas específicas. En el Ranking de Cuba puedes elegir un alias y una provincia. Las marcas locales se guardan en el navegador. El ensayo de cuentas usa carreras verificadas.</p>'+btn('back','Entendido',true))
}
function back(){
 if(mode==='end'&&['wallet','account','sharing'].includes(dialog)){resultCard();return}
 if(dialog==='boxes'||dialog==='skins'){
  closeCard();
  if(mode==='end'){draw(0);resultCard()}else layoutMenu();
  return
 }
 if(dialog==='profile'){if($('omitProfile'))closeCard();else showRanking();return}
 if(mode==='pause')pauseGame();else closeCard()}
function mute(){prefs.mute=!prefs.mute;sound.vol();configure();storePrefs();if(dialog==='settings')settings()}
$('play').addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch'&&mode==='home'&&!dialog&&!dashAccount.busy){e.preventDefault();sound.start();openRun()}
});
$('pause').addEventListener('pointerdown',e=>{
 if(e.pointerType!=='mouse'&&mode==='run'){e.preventDefault();sound.cue('click');pauseGame()}
});
ui.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 let id=b.id;if(id==='pause'&&mode!=='run'||id==='play'&&mode!=='home')return;sound.start();sound.cue('click');
 if(dashAccount.button(id))return;
 if(collectionButton(id)||competitionButton(id)||workshopButton(id)||passportButton(id))return;
 if(/^q[0-2]$/.test(id)){prefs.quality=+id[1];storePrefs();configure();settings();return}
 const handlers={play:()=>openRun(),retry:()=>startGame(undefined,false,false,!!run?.equal),skipScene,replay:()=>openRun(true),share:shareLink,copyGame,full:toggleView,prev:switchHero,next:switchHero,settings,settings2:settings,help,help2:help,pause:pauseGame,resume:resumeGame,audio:mute,muteSet:mute,back,exit:toHome};
 handlers[id]?.()
});
ui.addEventListener('input',e=>{if(e.target.type==='range'){prefs[e.target.id]=+e.target.value;prefs.mute=false;sound.vol();storePrefs();configure();$('muteSet').textContent='Silenciar'}});
const keys={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1,ArrowUp:'jump',KeyW:'jump',Space:'jump',ArrowDown:'slide',KeyS:'slide'};
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
 const k=e.code;
 if(dashAccount.busy)return;
 if(k==='Escape'&&['wallet','account','syncError'].includes(dialog)){e.preventDefault();if(dialog!=='syncError')back();return}
 if(/^(INPUT|SELECT)$/.test(e.target.tagName)&&k!=='Escape')return;
 if(!keys[k]&&k!=='Escape'&&k!=='Enter')return;
 if(mode==='intro'||mode==='hit'){e.preventDefault();skipScene();return}
 if(k==='Enter'&&e.target.tagName==='BUTTON')return;
 e.preventDefault();sound.start();
 if(k==='Escape'){
  if(dialog==='purchase')workshop();
  else if(dialog==='shop')back();
  else if(dialog==='history')goals();
  else if(['skins','boxes','ranking','profile','settings','help','goals','maps','records','display','sharing'].includes(dialog))back();
  else if(mode==='pause')resumeGame();else if(mode==='run')pauseGame();else if(mode==='end')toHome()
 }else if(mode==='run'&&keys[k])inputAction(keys[k]);
 else if((mode==='home'&&!dialog)||(mode==='end'&&dialog==='end')){
  if(k==='Space'||k==='Enter'){if(mode==='home')openRun();else startGame(undefined,false,false,!!run?.equal)}else if(mode==='home'&&typeof keys[k]==='number')switchHero()
 }
});
let touch;
canvas.addEventListener('pointerdown',e=>{
 if(!e.isPrimary)return;
 if(mode==='intro'){playFromReel();return}
 touch={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture?.(e.pointerId)
});
function swipe(e){
 if(!touch||touch.id!==e.pointerId)return;
 let x=e.clientX-touch.x,y=e.clientY-touch.y;
 if(max(abs(x),abs(y))<clamp(min(width,height)*.043,13,37))return;
 if(mode==='home'&&!dialog&&!dashAccount.busy&&abs(x)>abs(y))switchHero();
 else if(mode==='run')inputAction(abs(x)>abs(y)?Math.sign(x):y<0?'jump':'slide');
 touch=null
}
canvas.addEventListener('pointermove',swipe);
canvas.addEventListener('pointerup',e=>{if(e.isPrimary){swipe(e);touch=null}});
canvas.addEventListener('pointercancel',()=>touch=null);
window.addEventListener('resize',()=>{configure();if(mode==='home')layoutMenu();draw(0)});
platformEvents();
function setText(k,x){const p=$(k);if(p.textContent!==x)p.textContent=x}
function hud(){
 setText('cash',fmt(run.coins));setText('score',fmt(run.equal?skillScore(run):run.score));setText('multi',run.equal?'COPA':'×'+(prefs.level||1));
 setText('meters',fmt(run.d)+' m  ·  '+(run.zone||districts[run.area]));
 setText('banner',run.zoneTime>0&&run.awardTime<=run.time?(run.d<40?districts[run.area]:run.zone||districts[run.area]).toUpperCase():'');
 setText('pace',timeLabel(run.time));showNotice();
 setText('tip',run.tipTime>0?run.tip:'');
 for(let k of Object.keys(boosts)){
  let f=run.power[k]/duration(k),el=$('p'+k);
  el.style.display=f>0?'flex':'none';if(k==='bike'&&f)el.querySelector('b').textContent='Bici · '+Math.ceil(run.power.bike)+' s';if(f)el.querySelector('.time div').style.transform='scaleX('+f+')'
 }
}
function draw(dt){
 if(dialog==='boxes'){renderParcel(dt);return}
 if(mode==='home'){
  homeTime+=dt;turn=max(0,turn-dt);
  if(!dialog)welcomeAge+=dt;
  const greet=dialog||calmWelcome.matches?-1:max(0,welcomeAge);
  let a=actors[selected];a.pose(homeTime,0,{idle:true,greet});
  a.root.rotation.y=dialog==='skins'?outfitYaw+sin(homeTime*.93)*.09:(vertical?-.12:-.38)+sin(homeTime*1.176)*.064-.84*ease(turn/.47);
  a.root.position.y=turn*.239;liveWorld(homeTime)
 }else if(mode==='intro'){
  showReel(dt);if(mode==='run')return;liveWorld(reel)
 }else if(mode!=='pause'&&mode!=='end'||dt===0){
  clockGame+=dt;showTrack(clockGame);showPursuit(clockGame);hud();liveWorld(clockGame)
 }
 renderWorld()
}
function frame(stamp){
 // Ahorrar energía en la portada. Los gestos de carrera siempre se muestrean a cada refresco.
 if(mobileDevice&&mode==='home'&&turn<=0&&dialog!=='boxes'&&stamp-lastStamp<(dialog&&dialog!=='skins'?75:31)){
  requestAnimationFrame(frame);return
 }
 const dt=clamp((stamp-lastStamp)/1000,0,.1);lastStamp=stamp;
 if(!document.hidden){
  adaptRaster(dt);
  if(dialog==='boxes')draw(dt);
  else if(mode!=='pause'&&mode!=='end'){
   if(mode!=='intro')simulateClock(dt);
   draw(dt)
  }
  sound.tick(mode==='run')
 }
 requestAnimationFrame(frame)
}
toHome();draw(0);lastStamp=performance.now();requestAnimationFrame(frame);
window.removeEventListener('error',startupError);$('loading').remove();dashAccount.boot().finally(dashEntry.ready);

