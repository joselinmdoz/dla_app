'use strict';
const mobileDevice=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches;
const fullscreenActive=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
function hasFullscreen(){
 return !!(document.fullscreenEnabled||document.webkitFullscreenEnabled)&&!!(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)
}
async function toggleView(){
 const el=document.documentElement;
 try{
  if(fullscreenActive())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
  else await (el.requestFullscreen||el.webkitRequestFullscreen).call(el)
 }catch{
  if(!dialog)openCard('display','Pantalla completa','<p>Tu navegador restringe la pantalla completa. Desde Safari, usa Compartir y Añadir a pantalla de inicio para jugar en una ventana propia.</p>'+btn('back','Entendido'))
 }
}
function linkForGame(){
 if(!/^https?:$/.test(location.protocol))return '';
 return new URL('./',location.href).href
}
async function shareLink(){
 const url=linkForGame();
 if(!url){
  openCard('sharing','Juega en el móvil','<p>Abre «Iniciar iPhone.cmd» en la carpeta de DLA Dash y visita la dirección que aparece allí. Conecta el móvil a la misma red.</p>'+btn('back','Listo'));return
 }
 const local=location.protocol!=='https:'||['localhost','127.0.0.1'].includes(location.hostname);
 if(navigator.share&&!local){
  try{await navigator.share({title:'DLA Dash',text:'¡A ver si escapas de La Jefa! Corre conmigo por Cuba.',url});return}
  catch(error){if(error.name==='AbortError')return}
 }
 openCard('sharing',local?'Jugar en tu red':'Comparte DLA Dash','<p>'+(local?'Este enlace solo funciona en la misma red mientras el servidor esté encendido.':'Envía este enlace para retar a tus amigos.')+'</p><input id="linkField" readonly aria-label="Enlace del juego">'+btn('copyGame','Copiar enlace',true)+btn('back','Volver'));
 $('linkField').value=url
}
async function copyGame(){
 const el=$('linkField');el.focus();el.select();el.setSelectionRange(0,el.value.length);
 let ok=false;
 try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(el.value);ok=true}else ok=document.execCommand('copy')}catch{}
 setText('copyGame',ok?'¡Copiado!':'Mantén pulsado el enlace')
}
// Punto de extensión local para eventos o clasificaciones futuras. No envía ni recibe datos.
function raceEvent(type){
 const s=run;
 const detail=Object.freeze({version:2,multiplier:prefs.level||1,type,city:s.area,runner:selected,score:Math.floor(s.score),distance:Math.floor(s.d),seconds:Math.floor(s.time),coins:s.coins,streak:s.clean,goals:countDone(s.area)});
 window.dispatchEvent(new CustomEvent('dla-dash:race',{detail}))
}
function platformEvents(){
 const refresh=()=>{
  const button=$('full');
  if(button){
   let name=fullscreenActive()?'Salir de pantalla completa':'Pantalla completa';
   button.title=name;button.setAttribute('aria-label',name);button.innerHTML=svg(fullscreenActive()?'shrink':'expand')
  }
  if(document.hidden||document.visibilityState==='hidden')return;
  resize();configure();if(mode==='home')layoutMenu();draw(0)
 };
 for(const name of ['fullscreenchange','webkitfullscreenchange','orientationchange','pageshow'])window.addEventListener(name,()=>requestAnimationFrame(refresh));
 window.visualViewport?.addEventListener('resize',()=>requestAnimationFrame(refresh));
 const background=()=>{
  touch=null;
  if(mode==='run')pauseGame();
  if(mode==='intro'){playFromReel();pauseGame()}
  if(mode==='hit')finish();
  if(mode==='pause'||mode==='end')saveProgress();
  sound.sleep()
 };
 window.addEventListener('pagehide',background);window.addEventListener('blur',background);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)background();else refresh()});
 const wake=()=>sound.start();
 window.addEventListener('pointerdown',wake,{capture:true,passive:true});
 window.addEventListener('touchend',wake,{capture:true,passive:true});
 for(const name of ['gesturestart','gesturechange','gestureend','contextmenu'])document.addEventListener(name,e=>{if(!dialog)e.preventDefault()},{passive:false});
 canvas.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();background()});
 canvas.addEventListener('webglcontextrestored',()=>requestAnimationFrame(refresh))
}

