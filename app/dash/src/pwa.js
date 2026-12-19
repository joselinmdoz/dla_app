'use strict';
// El juego descargable conserva su arranque directo desde archivo.
(()=>{
 if(!/^https?:$/.test(location.protocol))return;
 const panel=document.getElementById('card'),settingsButton=document.getElementById('settings');
 if(!panel)return;
 let note='Descargando el juego para usarlo sin conexión…',waiting=null,requested=false,stale=false,ready=false;
 let lastCheck=0,registration=null;
 const home=()=>document.body.dataset.mode==='home';
 const status=document.createElement('div'),summary=document.createElement('p'),apply=document.createElement('button');
 status.id='offlineStatus';summary.setAttribute('role','status');
 summary.style.cssText='font-size:.83em;margin:.85em 0';
 apply.type='button';apply.id='applyUpdate';apply.className='boxbtn';apply.style.color='#ffdf72';
 status.append(summary,apply);
 function render(){
  const pending=!!waiting||stale;
  summary.textContent=requested?'Preparando la nueva versión…':pending?(home()?'Nueva versión disponible':'Actualiza desde el menú al terminar la carrera.'):note;
  summary.style.color=ready&&!pending?'#83efd6':'#dbe9f3';
  apply.textContent=stale?'Recargar el juego':'Actualizar ahora';
  apply.style.display=pending&&home()&&!requested?'flex':'none';
  if(settingsButton){
   settingsButton.style.boxShadow=pending?'0 0 0 3px #ffcc3b':'';
   settingsButton.title=pending?'Ajustes · Actualización disponible':'Ajustes';
  }
 }
 function mount(){
  if(panel.dataset.page!=='settings'||panel.contains(status))return;
  render();
  const back=panel.querySelector('#back');if(back)back.before(status);else panel.append(status)
 }
 new MutationObserver(mount).observe(panel,{childList:true});mount();
 if(!window.isSecureContext||!navigator.serviceWorker){
  note=!window.isSecureContext?'Modo local · Para jugar sin conexión en el iPhone se necesita HTTPS.':'El navegador no admite la descarga sin conexión.';
  render();return
 }
 const service=navigator.serviceWorker;
 // El dominio podría tener otro service worker por encima de la carpeta del juego.
 const own=worker=>worker?.scriptURL===new URL('./sw.js',location.href).href;
 const hadController=own(service.controller);
 function verify(){
  const active=own(service.controller)?service.controller:registration?.active;
  if(own(active))active.postMessage({type:'DLA_CHECK_CACHE'})
 }
 service.addEventListener('message',event=>{
  const data=event.data;
  if(data?.type!=='DLA_CACHE_STATE'||!own(event.source)||event.source!==service.controller&&event.source!==registration?.active)return;
  ready=data.ready;
  note=ready?'Listo sin conexión':'Descarga incompleta. Vuelve a abrir el juego con conexión.';
  render()
 });
 service.addEventListener('controllerchange',()=>{
  if(!own(service.controller))return;
  waiting=null;
  if(requested&&home()){location.reload();return}
  stale=hadController||requested;
  requested=false;verify();render()
 });
 function observe(worker){
  if(!worker)return;
  function refresh(){
   if(worker.state==='installed'&&own(service.controller)&&worker!==service.controller)waiting=worker;
   if(worker.state==='redundant'){
    if(waiting===worker)waiting=null;
    if(!ready)note='No se completó la descarga. Vuelve a abrir el juego con conexión.'
   }
   if(worker.state==='activated')verify();
   render()
  }
  worker.addEventListener('statechange',refresh);refresh()
 }
 apply.addEventListener('click',e=>{
  e.stopPropagation();
  if(!home()||requested)return;
  if(stale){location.reload();return}
  if(!waiting)return;
  requested=true;render();
  waiting.postMessage({type:'DLA_APPLY_UPDATE'});
  setTimeout(()=>{
   if(!requested)return;
   requested=false;
   if(waiting?.state==='activated'){stale=true;waiting=null}
   render()
  },8500)
 });
 async function connect(){
  try{
   lastCheck=Date.now();
   registration=await service.register('./sw.js',{scope:'./',updateViaCache:'none'});
   registration.addEventListener('updatefound',()=>observe(registration.installing));
   observe(registration.installing);observe(registration.waiting);
   await service.ready;verify()
  }catch{
   if(own(service.controller))verify();
   else{note='Descarga sin conexión no disponible. Comprueba la red y el almacenamiento.';render()}
  }
 }
 function checkUpdate(){
  if(document.hidden||!navigator.onLine||Date.now()-lastCheck<60000)return;
  lastCheck=Date.now();
  if(!registration){connect();return}
  if(!registration.installing&&!registration.waiting)registration.update().catch(()=>{});
  verify()
 }
 document.addEventListener('visibilitychange',checkUpdate);
 window.addEventListener('online',()=>{lastCheck=0;checkUpdate()});
 setInterval(checkUpdate,15*60*1000);
 verify();connect()
})();
