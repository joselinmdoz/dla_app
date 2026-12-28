'use strict';
const dashEntry = (() => {
 const gate = document.getElementById('entrada');
 const note = document.getElementById('entryNote');
 const start = document.getElementById('enterGuest');
 const confirm = document.getElementById('guestConfirm');
 const main = document.getElementById('entryOptions');
 let checked = false;
 function open(message='') {
  main.hidden=false; confirm.hidden=true; note.textContent=message;
  if(!gate.open)gate.showModal();
 }
 function redirect(kind) {
  const value=document.querySelector('meta[name="dla-'+kind+'"]').content;
  if(['localhost','127.0.0.1'].includes(location.hostname)&&location.port==='8787'&&kind==='login'){location.assign('/');return}
  if(!document.querySelector('meta[name="dla-api"]').content || location.protocol!=='https:' || !/^\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\/?$/.test(value)){
   note.textContent=kind==='login'?'El acceso con cuenta DLA todavía no está conectado en esta instalación.':'El registro de clientes DLA todavía no está conectado en esta instalación.';
   return
  }
  location.assign(value)
 }
 gate.addEventListener('cancel',e=>e.preventDefault());
 gate.addEventListener('keydown',e=>e.stopPropagation());
 document.getElementById('enterDla').onclick=()=>redirect('login');
 document.getElementById('joinDla').onclick=()=>redirect('register');
 start.onclick=()=>{main.hidden=true;confirm.hidden=false;note.textContent='';document.getElementById('guestYes').focus()};
 document.getElementById('guestBack').onclick=()=>{open();start.focus()};
 document.getElementById('guestYes').onclick=()=>{
  if(!checked)return;
  if(dashAccount.active){location.replace('./?invitado=1');return}
  closeCard();gate.close();document.getElementById('play').focus()
 };
 open('Comprobando el acceso…'); gate.querySelector('fieldset').disabled=true;
 return {open,ready(){
  checked=true;gate.querySelector('fieldset').disabled=false;
  if(dashAccount.player&&dashAccount.identity){gate.close();return}
  open(dashAccount.active?'No se pudo verificar tu sesión. Puedes reintentar el acceso o continuar como invitado.':'');
 }};
})();
