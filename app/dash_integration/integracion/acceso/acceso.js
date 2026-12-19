'use strict';
const el=k=>document.getElementById(k),message=el('message');
let csrf='';
function destination(role){return role==='admin'||role==='staff'?'/panel/':role==='none'?'/':'/dash/?cuenta=1'}
async function post(url,data){
 const r=await fetch('/api/'+url,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF':csrf},body:JSON.stringify(data)});
 const b=await r.json();if(!r.ok)throw Error(b.error);return b
}
async function login(ev){
 ev.preventDefault();message.textContent='';
 try{
  const route=ev.currentTarget.id==='test'?'test/login':'guest';
  const b=await post(route,route==='guest'?{}:{as:el('as').value,key:el('key').value.trim()});
  location.assign(destination(b.role))
 }catch(e){message.textContent=e.message}finally{el('key').value=''}
}
el('test').onsubmit=login;el('guest').onclick=login;
fetch('/api/session',{cache:'no-store'}).then(r=>r.json()).then(b=>{
 if(!b.user)return;
 csrf=b.csrf;
 const nav=el('current'),a=document.createElement('a'),exit=document.createElement('button');
 nav.hidden=false;
 const {role}=b.user;
 if(role==='none')nav.textContent='Sesión sin permisos. El juego conectado y el panel están restringidos.';
 else{
  a.href=destination(role);a.textContent=role==='admin'||role==='staff'?'Volver al panel':role==='guest'?'Continuar como invitado':'Volver a mi partida';nav.append(a)
 }
 exit.textContent='Cerrar sesión';exit.onclick=async()=>{try{await post('logout',{});location.reload()}catch(e){message.textContent=e.message}};
 nav.append(exit)
}).catch(()=>{message.textContent='No se pudo consultar la sesión.'})
