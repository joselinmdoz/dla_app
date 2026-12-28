'use strict';
(()=>{
 const $=id=>document.getElementById(id), views=['overview','players','reports','audit','settings','simulation'];
 const labels={overview:'Resumen',players:'Jugadores',reports:'Informes',audit:'Auditoría',settings:'Configuración',simulation:'Simulación'};
 const count=n=>new Intl.NumberFormat('es').format(Number(n)||0);
 const date=n=>new Date(n).toLocaleString('es');
 let csrf='',session=null,report=null,settings=null,player=null,view='overview',busy=false,defaults=null, timer=null;
 function error(message=''){ $('error').hidden=!message;$('error').textContent=message; }
 function notice(message=''){ $('notice').hidden=!message;$('notice').textContent=message; }
 function node(tag,text,cls){const el=document.createElement(tag);if(text!=null)el.textContent=String(text);if(cls)el.className=cls;return el;}
 function button(label,fn){const el=node('button',label,'alt');el.type='button';el.onclick=()=>work(fn);return el;}
 async function api(path,body){
  let response;try{response=await fetch('/panel-api/'+path,{credentials:'same-origin',cache:'no-store',redirect:'error',
   ...(body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json','X-CSRF':csrf},body:JSON.stringify(body)})});}
  catch{throw Error('No hay conexión con el servicio de Dash.');}
  const result=await response.json();
  if(!response.ok){if(response.status===401){session=null;showLogin();}throw Error(result.error||'No se pudo completar la operación.');}
  return result;
 }
 async function work(fn){if(busy)return;busy=true;error();notice();try{await fn();}catch(e){error(e.message||'No se pudo completar la operación.');}finally{busy=false;}}
 function showLogin(){clearInterval(timer);$('layout').hidden=true;$('loading').hidden=true;$('login').hidden=false;}
 function table(id,columns,rows){
  const root=$(id);root.replaceChildren();if(!rows.length){root.append(node('p','No hay datos para este período.','empty'));return;}
  const wrap=node('div',null,'table'),t=node('table'),head=node('thead'),tr=node('tr');
  for(const col of columns)tr.append(node('th',col));head.append(tr);t.append(head);
  const body=node('tbody');for(const row of rows){const line=node('tr');for(const value of row){const cell=node('td');cell.append(value instanceof Node?value:document.createTextNode(String(value??'—')));line.append(cell);}body.append(line);}t.append(body);wrap.append(t);root.append(wrap);
 }
 function metric(label,value){const card=node('div',null,'stat');card.append(node('span',label),node('b',count(value)));return card;}
 function filters(){
  const from=$('from').value?new Date($('from').value+'T00:00:00').getTime():0;
  const until=$('to').value?new Date($('to').value+'T00:00:00'):null;
  if(until)until.setDate(until.getDate()+1);
  const to=until?until.getTime():Date.now()+86400000;
  if(!Number.isSafeInteger(from)||!Number.isSafeInteger(to)||from>=to)throw Error('Revisa las fechas del período.');return {from,to};
 }
 function draw(){
  const s=report.summary;
  $('totals').replaceChildren(...[['Jugadores registrados',s.registered],['Invitados',s.guests],['Jugadores activos',s.active],['Partidas verificadas',s.runs],['Cajas obtenidas',s.boxes],['Cajas abiertas',s.opened],['Monedas de pista',s.coins]].map(([k,v])=>metric(k,v)));
  const columns=['Mapa','Jugadores activos','Partidas','Metros','Monedas de pista','Cajas'];
  const group=r=>[r.name,count(r.active),count(r.runs),count(r.meters),count(r.coins),count(r.boxes)];
  table('overviewMaps',columns,report.maps.map(group));table('maps',columns,report.maps.map(group));
  table('provinces',['Provincia',...columns.slice(1)],report.provinces.map(group));table('heroes',['Personaje',...columns.slice(1)],report.heroes.map(group));
  table('skins',['Personaje','Diseño','Adquiridos','Con monedas','Con fichas'],report.skins.map(s=>[s.name,s.design,count(s.acquired),count(s.bought),count(s.collected)]));
  table('ranking',['Provincia','Apodo','Mapa','Personaje','Nivel','Puntos','Fecha'],report.ranking.map(r=>[report.regions[r.province],r.alias,report.regions[r.map],r.hero?'Leo':'Dani',r.level,count(r.score),date(r.finished)]));
  table('events',['Fecha','Responsable','Operación','Detalles'],report.audit.map(a=>[date(a.at),a.actor,a.event,JSON.stringify(a.details)]));
 }
 async function refresh(){report=await api('stats',filters());settings=await api('configuration',{});draw();drawSettings();if(view==='players')await search();}
 function drawSettings(){$('rankingEnabled').checked=settings.ranking_enabled;$('maintenance').checked=settings.maintenance;$('message').value=settings.message;}
 async function search(){
  const result=await api('players',{search:$('query').value.trim()});
  table('playerTable',['Apodo','Cuenta','Monedas','Estado','Acciones'],result.players.map(p=>{
   const actions=node('div',null,'panel-actions');
   if(p.alias)actions.append(button('Corregir apodo',()=>edit(p)));
   actions.append(button(p.blocked?'Restablecer':'Suspender',async()=>{
    if(!confirm(p.blocked?'¿Restablecer el acceso al juego?':'¿Suspender el acceso y cerrar las sesiones del juego?'))return;
    await api('account',{subject:p.subject,blocked:!p.blocked});await search();notice('Acceso actualizado.');
   }));
   return [p.alias||'Sin apodo',p.account,count(p.coins),p.dlaDisabled?'Inactivo en DLA':p.blocked?'Suspendido':'Activo',actions];
  }));
 }
 async function edit(p){player=await api('alias',{uid:p.uid});$('editCurrent').textContent='Apodo actual: '+player.alias;$('newAlias').value=player.alias;$('reason').value='';$('editDialog').showModal();}
 function setView(next){view=next;for(const key of views)$(key).hidden=key!==next;$('title').textContent=labels[next];
  for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-current',b.dataset.view===next?'page':'false');
  $('filters').hidden=!['overview','reports','audit'].includes(next);
  if(next==='players')work(search);
  if(next==='simulation')work(loadSimulation);
 }
 function csvCell(value){let s=String(value??'').replace(/[\u0000-\u001f\u007f]/g,' ');if(/^\s*[=+\-@＝＋－＠]/u.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}
 function download(name){
  if(!report)return;const keys={maps:['name','active','runs','meters','coins','boxes'],provinces:['name','active','runs','meters','coins','boxes'],heroes:['name','active','runs','meters','coins','boxes'],skins:['name','design','acquired','bought','collected'],ranking:['province','alias','map','hero','level','score','finished'],audit:['at','actor','event','details']}[name];
  if(!keys)return;const csv='\uFEFF'+[keys.map(csvCell).join(','),...report[name].map(row=>keys.map(key=>csvCell(typeof row[key]==='object'?JSON.stringify(row[key]):row[key])).join(','))].join('\r\n');
  const a=node('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='dla-dash-'+name+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 }
 const simLabels={players:'Jugadores',runs:'Partidas por jugador',seconds:'Segundos por partida',boxes:'Cajas por partida',coins:'Monedas de pista por partida',redeem:'Porcentaje de canje simulado',budget:'Presupuesto simulado (USD)',max:'Máximo de cupones simulados',per:'Cupones simulados por jugador',tier:'Mejora de cajas (0–5)'};
 async function loadSimulation(){
  if(defaults)return;defaults=(await api('simulate',{})).defaults;
  for(const [key,value] of Object.entries(defaults)){const label=node('label',simLabels[key]);const input=node('input');input.type='number';input.name=key;input.value=value;input.min='0';input.step=['seconds','boxes','coins','redeem'].includes(key)?'any':'1';input.required=true;label.append(input);$('simulationFields').append(label);}
 }
 $('filters').onsubmit=e=>{e.preventDefault();work(refresh);};$('reload').onclick=()=>work(refresh);
 $('search').onsubmit=e=>{e.preventDefault();work(search);};
 for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>setView(b.dataset.view);
 for(const b of document.querySelectorAll('[data-export]'))b.onclick=()=>download(b.dataset.export);
 $('settingsForm').onsubmit=e=>{e.preventDefault();work(async()=>{
  settings=await api('settings',{revision:settings.revision,rankingEnabled:$('rankingEnabled').checked,maintenance:$('maintenance').checked,message:$('message').value});drawSettings();notice('Configuración guardada.');
 });};
 $('cancelEdit').onclick=()=>$('editDialog').close();
 $('editForm').onsubmit=e=>{e.preventDefault();work(async()=>{
  const op=crypto.randomUUID().replaceAll('-','');
  await api('alias',{uid:player.uid,rev:player.rev,alias:$('newAlias').value.trim(),reason:$('reason').value.trim(),op});
  $('editDialog').close();await search();notice('Apodo actualizado.');
 });};
 $('simulationForm').onsubmit=e=>{e.preventDefault();work(async()=>{
  const scenario=Object.fromEntries(Array.from(new FormData($('simulationForm')).entries(),([key,value])=>[key,Number(value)]));
  const result=(await api('simulate',{a:scenario,b:scenario})).a;
  const root=$('simulationResults');root.replaceChildren(node('h2','Resultado simulado'),node('p','Partidas: '+count(result.games)+' · Cajas: '+count(result.n)),node('p','Valor esperado: $'+result.expected.toFixed(2)+' · Límite estimado: $'+result.ceiling.toFixed(2)),node('p','Monedas virtuales estimadas: '+count(Math.round(result.virtual))));
 });};
 $('logout').onclick=()=>work(async()=>{await api('logout',{});session=null;showLogin();});
 async function boot(){
  session=await api('session');if(!session.user){showLogin();return;}csrf=session.csrf;$('who').textContent=session.user.subject;
  $('loading').hidden=true;$('login').hidden=true;$('layout').hidden=false;setView('overview');await refresh();
  timer=setInterval(async()=>{try{const current=await api('session');if(!current.user||current.csrf!==csrf){session=null;showLogin();}}catch{}},45000);
 }
 boot().catch(e=>{showLogin();$('login').append(node('p',e.message));});
})();
