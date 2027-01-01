'use strict';
const dashEntry = (() => {
 const gate = document.getElementById('entrada');
 const note = document.getElementById('entryNote');
 const start = document.getElementById('enterGuest');
 const confirm = document.getElementById('guestConfirm');
 const main = document.getElementById('entryOptions');
 const loginPanel = document.getElementById('loginOptions');
 const registerPanel = document.getElementById('registerOptions');
 const loginForm = document.getElementById('loginForm');
 const registerForm = document.getElementById('registerForm');
 let checked = false, busy = false;
 function open(message='') {
  main.hidden=false;loginPanel.hidden=true;registerPanel.hidden=true;confirm.hidden=true;note.textContent=message;
  if(!gate.open)gate.showModal();
 }
 function showForm(kind) {
  main.hidden=true;confirm.hidden=true;loginPanel.hidden=kind!=='login';registerPanel.hidden=kind!=='register';
  note.textContent='';
  const panel=kind==='login'?loginPanel:registerPanel;
  panel.querySelector('input')?.focus();
 }
 async function submit(kind,event) {
  event.preventDefault();
  if(!checked||busy)return;
  const form=kind==='login'?loginForm:registerForm;
  const status=document.getElementById(kind==='login'?'loginNote':'registerNote');
  const button=form.querySelector('[type="submit"]');
  const fields=new FormData(form);
  const payload={mode:kind,email:String(fields.get('email')||'').trim(),password:String(fields.get('password')||'')};
  if(kind==='register')payload.name=String(fields.get('name')||'').trim();
  busy=true;button.disabled=true;status.textContent='Conectando con DLA…';
  try{
   const startedResponse=await fetch('/auth/start',{method:'POST',credentials:'same-origin',mode:'same-origin',
    referrerPolicy:'same-origin',redirect:'error',cache:'no-store',headers:{'Content-Type':'application/json'},body:'{}'});
   const started=await startedResponse.json().catch(()=>null);
   if(!startedResponse.ok||!started){status.textContent=started?.error||'No se pudo iniciar el acceso. Inténtalo de nuevo.';return}
   if(!/^[\w-]{43}$/.test(started.state)||!/^[\w-]{43}$/.test(started.challenge)){
    status.textContent='La configuración de acceso de DLA no es válida.';return
   }
   const response=await fetch('/auth/credentials',{method:'POST',credentials:'same-origin',mode:'same-origin',
    referrerPolicy:'same-origin',redirect:'error',cache:'no-store',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({...payload,state:started.state,challenge:started.challenge})});
   const result=await response.json().catch(()=>null);
   if(!response.ok){status.textContent=result?.error||'No se pudo validar la cuenta. Inténtalo de nuevo.';return}
   if(typeof result?.code!=='string'||!/^[\w-]{43}$/.test(result.code)||result.state!==started.state){
    status.textContent='DLA devolvió una respuesta de acceso no válida.';return
   }
   status.textContent='Acceso correcto. Abriendo tu partida…';
   const callback=new URLSearchParams({state:result.state,code:result.code});
   location.replace('/auth/callback?'+callback.toString());
  }catch{
   status.textContent='No hay conexión con DLA. Vuelve a intentarlo.';
  }finally{
   busy=false;button.disabled=false;
  }
 }
 gate.addEventListener('cancel',e=>e.preventDefault());
 gate.addEventListener('keydown',e=>e.stopPropagation());
 document.getElementById('enterDla').onclick=()=>showForm('login');
 document.getElementById('joinDla').onclick=()=>showForm('register');
 document.getElementById('loginBack').onclick=()=>open();
 document.getElementById('registerBack').onclick=()=>open();
 loginForm.addEventListener('submit',e=>submit('login',e));
 registerForm.addEventListener('submit',e=>submit('register',e));
 start.onclick=()=>{main.hidden=true;confirm.hidden=false;note.textContent='';document.getElementById('guestYes').focus()};
 document.getElementById('guestBack').onclick=()=>{open();start.focus()};
 document.getElementById('guestYes').onclick=()=>{
  if(!checked)return;
  if(dashAccount.active){location.replace('./?invitado=1');return}
  closeCard();gate.close();document.getElementById('play').focus();
 };
 open('Comprobando el acceso…');gate.querySelector('fieldset').disabled=true;
 return {open,ready(){
  checked=true;gate.querySelector('fieldset').disabled=false;
  if(dashAccount.player&&dashAccount.identity){gate.close();return}
  open(dashAccount.active?'No se pudo verificar tu sesión. Puedes reintentar el acceso o continuar como invitado.':'');
 }};
})();
