'use strict';
(()=>{
const $=id=>document.getElementById(id),$$=selector=>document.querySelectorAll(selector);
const provinces=['La Habana','Sancti Spíritus','Camagüey','Santiago de Cuba','Pinar del Río','Artemisa','Mayabeque','Matanzas','Cienfuegos','Villa Clara','Ciego de Ávila','Las Tunas','Holguín','Granma','Guantánamo','Isla de la Juventud'];
const sections={home:'Resumen',players:'Jugadores',scan:'Canjes',tickets:'Cupones',campaign:'Campañas',audit:'Auditoría',sim:'Simulador económico'};
const states={available:'Disponible',redeemed:'Canjeado',expired:'Expirado',revoked:'Revocado'};
const money=cents=>'$'+(cents/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const count=n=>n.toLocaleString('es-DO');
const dates=n=>new Date(n).toLocaleString('es',{dateStyle:'medium',timeStyle:'short'});
const asLocal=n=>new Date(n-60000*new Date(n).getTimezoneOffset()).toISOString().slice(0,19);
const boxes=[12,14,16,18,15].map(x=>x+'×'+x+'×'+x);
const labels=['Monedas','Fichas',...boxes.map((x,i)=>(i===4?'$10':'$5')+' · '+x)];
const pct=x=>(x/1000).toLocaleString('es',{minimumFractionDigits:3,maximumFractionDigits:3})+' %';
let csrf='',actor='',admin=false,section='',cfg=null,list=null,filters={},request=0,toastTimer;
let lookup=null,lookupTimer,serial=0,locked=false,task,doing=false,dirty=false,checking,timeout;
function keepOpen(){
 if(locked||!actor)return;
 clearTimeout(timeout);
 timeout=setTimeout(()=>{
  if(locked)return;
  api('logout',{}).catch(()=>{});
  lock('El panel se bloqueó por inactividad. Vuelve a identificarte.')
 },900000)
}
for(const type of ['pointerdown','keydown','input','wheel'])window.addEventListener(type,keepOpen,{passive:true});
function tag(name,text,cls){
 const n=document.createElement(name);
 if(cls)n.className=cls;
 if(text!==undefined)n.textContent=text;
 return n
}
function icon(name){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 const path=document.createElementNS(svg.namespaceURI,'use');path.setAttribute('href','#i-'+name);
 svg.setAttribute('aria-hidden','true');svg.append(path);return svg
}
function pill(title,tone){const el=tag('span',title,'pill');el.dataset.tone=tone;return el}
function row(title,value){const el=tag('div',undefined,'row');el.append(tag('span',title),tag('b',value));return el}
function details(title,data){
 const el=tag('details');el.append(tag('summary',title),tag('pre',JSON.stringify(data,null,2)));return el
}
function button(label,fn){
 const b=tag('button',label,'alt');b.type='button';b.onclick=fn;return b
}
function table(id,head,rows){
 const wrapper=tag('div',undefined,'table'),t=tag('table'),th=t.createTHead().insertRow(),body=t.createTBody();
 $(id).replaceChildren();
 if(!rows.length){$(id).append(tag('p','Sin registros para esta selección.','empty'));return}
 for(const str of head){const c=tag('th',str);c.scope='col';th.append(c)}
 for(const items of rows){
  const tr=body.insertRow();
  items.forEach((v,i)=>{const td=tr.insertCell();td.dataset.col=head[i];td.append(v??'—')})
 }
 wrapper.append(t);$(id).append(wrapper)
}
function error(message=''){
 $('error').textContent=message;$('error').hidden=!message;
 if(message&&!locked)$('error').scrollIntoView({block:'nearest'})
}
function notify(message){
 clearTimeout(toastTimer);$('toast').hidden=false;$('toast').textContent=message;
 toastTimer=setTimeout(()=>$('toast').hidden=true,4500)
}
const reportIds=['counts','balances','provinces','maps','heroes','skins','accounts'];
const reader=scannerDLA({
 onStart:()=>{error();resetQuery();$('code').value=''},
 read:code=>{$('code').value=code;consult()}
});
function lock(reason){
 if(locked)return;
 locked=true;++request;++serial;csrf='';actor='';lookup=null;list=null;cfg=null;task=null;clearTimeout(timeout);
 clearTimeout(lookupTimer);clearInterval(checking);reader.stop();
 if($('confirm').open)$('confirm').close();
 $('layout').hidden=true;$('loading').hidden=false;
 for(const id of [...reportIds,'role','who','filters','events','issues','breakdown','activity','ranking','totals','featured','scope','campaignSummary','history','campaignList','outcome','promptContent','error','toast'])$(id).replaceChildren();
 $('sim').replaceChildren();$('playerSearch').value='';$('campaignForm').reset();$('code').value='';
 $('toast').hidden=true;
 const a=tag('a','Volver al acceso');a.href='/';
 $('loading').replaceChildren(tag('p',reason),a)
}
async function api(path,data){
 if(locked)throw Error('La sesión se cerró.');
 if(!navigator.onLine)throw Error('Sin conexión. Vuelve a conectarte y actualiza el panel.');
 const timer=new AbortController(),id=setTimeout(()=>timer.abort(),12000),post=data!==undefined;
 try{
  const base=document.querySelector('meta[name="dla-api"]')?.content||'';
  if(!/^\/(?:[a-zA-Z0-9_-]+\/)+$/.test(base))throw Error('Revisa la ruta local de la API del panel.');
  const r=await fetch(base+path,{
   // Con no-referrer heredado, WebKit puede sustituir Origin por null en POST.
   method:post?'POST':'GET',cache:'no-store',credentials:'same-origin',mode:'same-origin',referrerPolicy:'same-origin',redirect:'error',
   signal:timer.signal,headers:post?{'Content-Type':'application/json','X-CSRF':csrf}:{},
   body:post?JSON.stringify(data):undefined
  });
  if(locked)throw Error('La sesión se cerró.');
  if([401,403].includes(r.status)){lock('Tu sesión cambió, expiró o no tienes permiso para continuar.');throw Error('Sesión cerrada.')}
  if(r.ok&&path==='admin/export'&&r.headers.get('content-type')?.startsWith('text/csv'))return {csv:await r.text()};
  const res=await r.json();if(!r.ok)throw Error(res.error||'El servidor rechazó la operación.');
  return res
 }catch(e){
  if(e instanceof TypeError||e instanceof SyntaxError||timer.signal.aborted)throw Error('No se recibió una respuesta válida. Comprueba la conexión. Si estabas haciendo un cambio, consulta el estado antes de volver a intentarlo.');
  throw e
 }finally{clearTimeout(id)}
}
function handle(e){if(!locked)error(e.message)}
function bind(id,event,fn){
 $(id).addEventListener(event,async e=>{e.preventDefault();if(!locked)try{await fn(e)}catch(err){handle(err)}})
}
function dialog(title,content,accept,fn,danger=false){
 if(locked||doing)return;
 $('promptTitle').textContent=title;$('promptContent').replaceChildren(...content);
 $('accept').hidden=!accept;$('accept').textContent=accept||'';
 $('accept').className=danger?'danger':'';$('cancel').textContent=fn?'Cancelar':'Cerrar';
 task=fn;$('confirm').showModal();$('cancel').focus()
}
function close(){if(!doing&&$('confirm').open){$('confirm').close();$('promptContent').replaceChildren();task=null}}
$('confirm').addEventListener('cancel',e=>{e.preventDefault();close()});
$('dismiss').onclick=$('cancel').onclick=close;
bind('prompt','submit',async()=>{
 if(doing||!task)return;
 if(!navigator.onLine){close();throw Error('Necesitas conexión con el servidor.')}
 doing=$('accept').disabled=$('dismiss').disabled=$('cancel').disabled=true;error();
 try{await task()}finally{
  doing=$('accept').disabled=$('dismiss').disabled=$('cancel').disabled=false;
  close()
 }
});
function userChanged(auth){
 return !auth.user||auth.user.uid!==actor||auth.user.role!==(admin?'admin':'staff')||auth.csrf!==csrf
}
async function checkSession(){
 if(locked||document.hidden||!navigator.onLine||!actor)return;
 try{if(userChanged(await api('session')))lock('Esta sesión ya no está activa.')}
 catch(e){if(!locked){reader.stop();resetQuery();handle(e)}}
}
function disconnect(){
 if(locked)return;
 $('offline').hidden=navigator.onLine;
 if(navigator.onLine){checkSession();return}
 reader.stop();close();resetQuery();$('code').value=''
}
window.addEventListener('offline',disconnect);window.addEventListener('online',disconnect);
window.addEventListener('pagehide',()=>{if(!locked)lock('Abre el panel desde tu sesión actual.')});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
document.addEventListener('visibilitychange',checkSession);
bind('exit','click',async()=>{
 reader.stop();resetQuery();error();
 try{await api('logout',{});lock('Sesión cerrada.');location.replace('/')}
 catch(e){if(!locked)lock('Se ocultaron los datos del panel. No se confirmó el cierre de sesión en el servidor. Cuando recuperes la conexión, vuelve al acceso para cerrar la sesión.')}
});
function clearScreen(){
 for(const id of Object.keys(sections))$(id).hidden=true;
 $('scope').hidden=true;$('filters').hidden=true;$('filterToggle').setAttribute('aria-expanded','false')
}
function dirtyCheck(){
 return !dirty||window.confirm('Hay cambios sin guardar en la campaña. ¿Quieres descartarlos?')
}
async function show(key){
 if(doing||!Object.hasOwn(sections,key)||(!admin&&key!=='scan')||!dirtyCheck())return;
 dirty=false;reader.stop();resetQuery();$('code').value='';$('toast').hidden=true;
 ++request;clearScreen();error();section=key;
 $('title').textContent=sections[key];$('title').focus({preventScroll:true});
 $$('nav button').forEach(b=>b.dataset.screen===key?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 $('filterToggle').hidden=!['home','players','tickets','audit'].includes(key);
 $('reload').hidden=key==='scan'||key==='sim';$(key).hidden=false;
 window.scrollTo(0,0);
 if(key==='scan')return;
 if(key==='sim'){
  const seq=request;
  if(!$('sim').childElementCount){
   const {defaults}=await api('admin/simulate',{});
   if(seq===request&&!locked&&admin)showForecast($('sim'),api,defaults,handle)
  }
  return
 }
 await refresh()
}
$$('[data-screen],[data-go]').forEach(b=>b.onclick=()=>show(b.dataset.screen||b.dataset.go).catch(handle));
bind('reload','click',()=>{if(dirtyCheck()){dirty=false;return refresh()}});
bind('filterToggle','click',()=>{$('filters').hidden=!$('filters').hidden;$('filterToggle').setAttribute('aria-expanded',String(!$('filters').hidden))});
function getFilters(){
 const f={},campaign=$('campaignFilter').value,sku=$('skuFilter').value,state=$('stateFilter').value;
 if(campaign)f.campaign=campaign;
 if(sku!=='')f.sku=Number(sku);
 if(state)f.state=state;
 if($('from').value)f.from=new Date($('from').value+'T00:00:00').getTime();
 if($('to').value){const d=new Date($('to').value+'T00:00:00');d.setDate(d.getDate()+1);f.to=d.getTime()}
 if(f.to&&f.from>=f.to)throw Error('La fecha inicial debe ser anterior o igual a la final.');
 return f
}
bind('filters','submit',()=>{filters=getFilters();return refresh()});
bind('clear','click',()=>{$('filters').reset();filters={};return refresh()});
function drawScope(){
 const terms=[];
 if(filters.campaign)terms.push(list.campaigns.find(x=>x.id===filters.campaign)?.name||'Campaña seleccionada');
 if(filters.sku!=null)terms.push(labels[2+filters.sku]);
 if(filters.state)terms.push(states[filters.state]);
 if(filters.from)terms.push('Desde '+dates(filters.from));
 if(filters.to)terms.push('Hasta '+dates(filters.to-1));
 $('scope').textContent=terms.join('  ·  ');$('scope').hidden=terms.length===0
}
async function refresh(id){
 if(locked||!admin||section==='scan')return;
 const ticket=++request;error();$('reload').disabled=true;
 if(section!=='campaign'){
  for(const id of [...reportIds,'events','issues','breakdown','activity','ranking','totals','featured','scope'])$(id).replaceChildren();
  $('ticketTitle').textContent='Cupones emitidos';$('updated').textContent='';
 }
 $('filterToggle').disabled=true;
 $$('[data-export]').forEach(el=>el.disabled=true);
 $('campaignForm').inert=true;$('campaignList').disabled=$('newCampaign').disabled=true;
 try{
  const [data,report]=await Promise.all([api('admin/campaigns',{}),section==='campaign'?null:api('admin/stats',filters)]);
  if(ticket!==request||locked)return;
  list=data;
  $('campaignFilter').replaceChildren(new Option('Todas',''),...data.campaigns.map(c=>new Option(c.name,c.id)));
  $('campaignFilter').value=filters.campaign||'';
  if(section==='campaign'){
   const choices=data.campaigns.map(c=>new Option(c.name+' · r'+c.revision,c.id));
   $('campaignList').replaceChildren(...choices,new Option('Nueva campaña',''));
   edit(id??cfg?.id??data.campaigns.find(c=>c.active)?.id??data.campaigns[0]?.id??'');
   $('campaignForm').inert=false;$('campaignList').disabled=$('newCampaign').disabled=false
  }else{
   drawScope();drawReport(report);
   $$('[data-export]').forEach(el=>el.disabled=false)
  }
  $('updated').textContent='Actualizado el '+dates(Date.now())
 }finally{if(ticket===request){$('reload').disabled=$('filterToggle').disabled=false}}
}
function metric(title,value,help,tone){
 const card=tag('div',undefined,help?'feature':'stat');card.append(tag('span',title),tag('b',value));
 if(help)card.append(tag('small',help));
 if(tone)card.dataset.tone=tone;
 return card
}
function drawReport(s){
 if(section==='audit'){
  table('events',['Fecha local','Responsable','Operación','Datos'],s.audit.map(r=>[dates(r.at),r.actor,r.event,details('Detalle',r.details)]));return
 }
 if(section==='tickets'){
  $('ticketTitle').textContent='Cupones emitidos · '+count(s.issued);
  table('issues',['Campaña','Perfil','Descuento','Emisión','Estado','Detalle'],s.coupons.map(x=>[x.name,x.owner,money(x.cents)+' · '+x.box,dates(x.created),pill(states[x.state],x.state),button('Revisar',()=>review(x))]));return
 }
 if(section==='players'){drawPlayers(s);return}
 const cash=metric('Presupuesto restante',money(s.remaining),'Reserva de prueba');cash.append(icon('ticket'));
 $('featured').replaceChildren(cash,metric('Valor emitido',money(s.nominal),'Descuento nominal'),metric('Valor canjeado',money(s.discounts),'Descuento simulado'));
 $('totals').replaceChildren(...[['Emitidos','issued'],['Disponibles','available'],['Canjeados','redeemed'],['Expirados','expired'],['Revocados','revoked']].map(([l,k])=>metric(l,count(s[k]),null,k)));
 const peak=Math.max(1,...s.distribution.map(x=>x.issued));
 $('breakdown').replaceChildren(...s.distribution.map(x=>{
  const div=tag('div',undefined,'breakRow'),bar=tag('div',undefined,'bar');
  for(const [v,title] of [[x.issued,'Emitidos'],[x.redeemed,'Canjeados']]){
   const progress=tag('progress');progress.max=peak;progress.value=v;progress.setAttribute('aria-label',title+' de '+x.box);bar.append(progress)
  }
  div.append(tag('span',x.box),bar,tag('span',count(x.issued)+' / '+count(x.redeemed)));return div
 }));
 $('activity').replaceChildren(...[['Jugadores registrados',s.registered],['Invitados',s.guests],['Jugadores activos',s.active],['Partidas validadas',s.runs],['Cajas obtenidas',s.earned],['Cajas abiertas',s.opened]].map(a=>row(a[0],count(a[1]))));
 table('ranking',['Provincia','Alias','Mapa','Personaje','Nivel','Puntuación'],s.ranking.map(r=>[provinces[r.province],r.alias,provinces[r.map],r.hero?'Leo':'Dani','×'+r.level,count(r.score)]))
}
$$('[data-export]').forEach(b=>b.onclick=async()=>{
 if(!admin||locked||b.disabled)return;
 const table=b.dataset.export,seq=request;
 b.disabled=true;error();
 try{
  const {csv}=await api('admin/export',{...filters,table});
  if(seq!==request||locked||typeof csv!=='string')return;
  const a=tag('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  a.download='DLA-prueba-'+table+'-'+new Date().toISOString().slice(0,10)+'.csv';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch(e){handle(e)}finally{if(seq===request)b.disabled=false}
});

function drawPlayers(s){
 function section(id,columns){
  $(id).replaceChildren(...columns.map(items=>{
   const col=tag('div');col.append(...items.map(([label,key])=>row(label,count(s[key]))));return col
  }))
 }
 section('counts',[
  [['Registrados','registered'],['Invitados','guests'],['Activos','active'],['Registrados activos','activeRegistered'],['Invitados activos','activeGuests']],
  [['Partidas validadas','runs'],['Retiros','retired'],['Copa','equalized'],['Cajas obtenidas','earned'],['Cajas abiertas','opened']]
 ]);
 section('balances',[
  [['Monedas generadas','coinsGenerated'],['En pista','trackTotal'],['En cajas','boxCoins'],['Por duplicados en cajas','boxConverted'],['Por fichas al adquirir diseños','skinConverted'],['Fichas obtenidas','fragments'],['Lotes de fichas','packs']],
  [['Monedas gastadas','coinsSpent'],['En mejoras','coinsUpgrades'],['En diseños','coinsSkins'],['En apodos','coinsAliases'],['Diseños adquiridos','skinsAcquired'],['Fichas retiradas de la colección','fragmentsRemoved'],['Tickets antiguos usados','legacySpent']]
 ]);
 for(const [key,title] of [['provinces','Provincia'],['maps','Mapa'],['heroes','Personaje']])
  table(key,[title,'Activos','Partidas','Metros','Monedas de pista','Cajas'],s[key].map(group=>
   [group.name,count(group.active),count(group.runs),count(group.meters),count(group.trackCoins),count(group.earned)]));
 table('skins',['Personaje','Diseño','Rareza','Adquiridos','Con monedas','Con fichas','Fichas obtenidas','Monedas por duplicados'],
  s.skins.map(d=>[d.name,d.design,d.rarity,count(d.acquired),count(d.bought),count(d.collected),count(d.fragments),count(d.converted)]))
}
$$('[data-group]').forEach(b=>b.onclick=()=>{
 for(const option of $$('[data-group]')){
  option.setAttribute('aria-pressed',String(option===b));$(option.dataset.group).hidden=option!==b
 }
});
let searchSequence=0;
async function findPlayer(){
 const seq=++searchSequence,screen=request;
 $('accounts').replaceChildren();error();
 const {accounts}=await api('admin/accounts',{search:$('playerSearch').value.trim()});
 if(locked||seq!==searchSequence||screen!==request)return;
 table('accounts',['Apodo','Cuenta','Acción'],accounts.map(a=>[a.alias,a.account,button('Revisar',()=>editAlias(a).catch(handle))]))
}
bind('lookupPlayer','submit',findPlayer);
async function editAlias(account){
 const screen=request,seq=searchSequence;
 const profile=await api('admin/alias',{uid:account.uid});
 if(locked||screen!==request||seq!==searchSequence)return;
 const field=tag('label','Nuevo apodo'),alias=tag('input');
 Object.assign(alias,{id:'newAlias',required:true,minLength:3,maxLength:16,autocomplete:'off'});field.append(alias);
 const label=tag('label','Motivo de la corrección'),reason=tag('input');
 Object.assign(reason,{id:'aliasReason',required:true,minLength:8,maxLength:180,autocomplete:'off'});label.append(reason);
 const log=tag('details');log.append(tag('summary','Historial de cambios'));
 for(const change of profile.history){
  log.append(row(dates(change.at),(change.before||'—')+' → '+change.after),
   tag('p',change.admin?'Administración · '+change.reason:'Jugador · '+count(change.cost)+' monedas','help'))
 }
 const op=crypto.randomUUID().replaceAll('-','');
 dialog('Corrección administrativa',[row('Cuenta',account.account),row('Apodo actual',profile.alias),log,field,
  tag('p','Usa de 3 a 16 letras, números o guiones bajos. Empieza con una letra.','help'),label,
  tag('p','Indica entre 8 y 180 caracteres sin datos personales. El cambio queda en auditoría y es gratuito.','help')],
 'Confirmar corrección',async()=>{
  const result=await api('admin/alias',{uid:profile.uid,rev:profile.rev,alias:alias.value.trim(),reason:reason.value.trim(),op});
  if(locked||screen!==request)return;
  $('playerSearch').value=result.alias;notify('Apodo corregido. Se conservó el saldo.');await findPlayer()
 })
}

function couponCard(x){
 const el=tag('div',undefined,'coupon'),top=tag('div',undefined,'lead');
 top.append(tag('span','DLA DASH','mini'),pill(states[x.state],x.state));
 el.append(icon('box'),top,tag('h2',money(x.cents)),tag('div','Caja '+x.box+' · '+x.product),tag('div','PRUEBA  /  NO CANJEABLE','stamp'));
 return el
}
function couponDetails(x){
 const el=tag('div',undefined,'details');
 el.append(row('Titular',x.owner),row('Campaña',x.name+' · r'+x.revision),row('Distribución',x.version),row('Emisión',dates(x.created)),row('Vencimiento',dates(x.expires)));
 if(x.used)el.append(row('Canje',dates(x.used)),row('Empleado',x.employee),row('Operación',x.reference||'Sin referencia'));
 if(x.revoked)el.append(row('Revocación',dates(x.revoked)));
 el.append(tag('small',x.terms,'help'));
 const bases=tag('details');bases.append(tag('summary','Reglas y elegibilidad'),tag('p',x.rules,'help'),tag('p',x.eligibility,'help'));el.append(bases);
 return el
}
function review(x){
 const content=[couponCard(x),couponDetails(x),row('Identificador',x.id)];
 if(x.state!=='available'){dialog('Detalle del cupón',content);return}
 const label=tag('label','Motivo de revocación'),reason=tag('textarea');
 Object.assign(reason,{minLength:5,maxLength:200,required:true,id:'reason'});label.append(reason);
 dialog('Detalle del cupón',[...content,label,tag('p','La revocación impide todo canje posterior y conserva la reserva.','help')],'Revocar cupón',async()=>{
  await api('admin/revoke',{id:x.id,reason:reason.value.trim()});notify('Revocación registrada.');await refresh()
 },true)
}
function resetQuery(){
 clearTimeout(lookupTimer);++serial;lookup=null;
 const state=tag('div',undefined,'waiting');
 state.append(icon('ticket'),tag('h2','Pendiente de consulta'),tag('p','Aquí aparecerán el estado y las condiciones del cupón de prueba.'));
 $('outcome').replaceChildren(state);$('lookup').disabled=false
}
function drawCoupon(x){
 const card=tag('article',undefined,'card');
 card.append(couponCard(x),couponDetails(x));
 if(x.state==='available'&&lookup?.ticket){
  const check=button('Verificar operación',()=>redeem(x));check.className='wide';check.id='verify';
  card.append(tag('p','Confirma en los próximos dos minutos o vuelve a consultar el código.','help'),check);
  const token=lookup.ticket;
  lookupTimer=setTimeout(()=>{
   if(lookup?.ticket!==token||locked||doing)return;
   close();resetQuery();error('El plazo para confirmar terminó. Vuelve a consultar el cupón.')
  },Math.max(0,Math.min(120000,lookup.until-Date.now())))
 }else{
  const message={redeemed:'Este cupón ya fue canjeado.',revoked:'Este cupón fue revocado.',expired:'La vigencia de este cupón terminó.'};
  card.append(tag('p',message[x.state]||'Sin autorización de canje.','help'))
 }
 const next=button('Consultar otro cupón',()=>{resetQuery();$('code').value='';$('code').focus()});
 next.classList.add('wide');card.append(next);$('outcome').replaceChildren(card);
 if(matchMedia('(max-width:720px)').matches)card.scrollIntoView({block:'start'})
}
async function consult(){
 if(locked||doing||section!=='scan')return;
 const code=$('code').value.trim().replaceAll(/[\s-]/g,'').toUpperCase();
 reader.stop();error();resetQuery();
 if(!/^PRUEBA[A-HJ-NP-Z2-9]{26}$/.test(code)){
  error('Código incorrecto. Introduce los 32 caracteres del cupón de prueba, incluido el prefijo PRUEBA.');return
 }
 const id=serial;
 $('lookup').disabled=true;$('scanState').textContent='Consultando en el servidor…';
 try{
  const result=await api('staff/query',{code});
  if(serial!==id||locked)return;
  $('code').value='';lookup=result;drawCoupon(result.coupon)
 }catch(e){if(serial===id)handle(e)}
 finally{if(serial===id&&!locked){$('scanState').textContent='';$('lookup').disabled=false}}
}
function redeem(x){
 const ticket=lookup?.ticket;
 if(!ticket||lookup.coupon!==x||!navigator.onLine)return;
 const holder=tag('label','Identificador del titular en la operación'),owner=tag('input');
 Object.assign(owner,{id:'owner',required:true,type:'text',maxLength:64,autocomplete:'off',placeholder:'Identificador de la cuenta'});holder.append(owner);
 const label=tag('label','Referencia única de la operación ficticia'),reference=tag('input');
 Object.assign(reference,{id:'reference',required:true,type:'text',maxLength:64,autocomplete:'off',placeholder:'Ej. ENSAYO-123'});label.append(reference);
 const confirm=tag('label',undefined,'check'),approve=tag('input');approve.type='checkbox';approve.id='verified';approve.required=true;
 confirm.append(approve,'Verifiqué el propietario, la caja y las condiciones de la operación de prueba.');
 dialog('Confirmar canje de prueba',[couponCard(x),row('Vencimiento',dates(x.expires)),tag('p',x.terms,'help'),holder,label,confirm],'Confirmar canje',async()=>{
  if(!approve.checked||ticket!==lookup?.ticket||Date.now()>=lookup.until){
   resetQuery();throw Error('Consulta otra vez el código para confirmar.')
  }
  const ref=reference.value.trim();
  if(!/^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,63}$/.test(ref))throw Error('La referencia admite letras, números, barras, puntos y guiones.');
  resetQuery();
  const id=serial;
  const result=await api('staff/redeem',{ticket,owner:owner.value.trim().toLowerCase(),reference:ref,confirm:true});
  if(serial!==id||locked)return;
  drawCoupon(result.coupon);notify('Canje de prueba registrado en el servidor.')
 })
}
bind('query','submit',consult);
$('code').oninput=()=>{reader.stop();error();resetQuery()};
function campaignInput(id,label,type='number'){
 const el=tag('input');el.id=id;el.type=type;el.setAttribute('aria-label',label);
 if(type==='number')Object.assign(el,{min:0,max:200,required:true,step:1});return el
}
function prices(){
 const header=tag('div',undefined,'priceRow');
 for(const item of ['Premio y producto','Probabilidad','Límite','Activo'])header.append(tag('span',item));
 $('weights').replaceChildren(header);
 for(const [i,title] of labels.entries()){
  const item=tag('div',undefined,'priceRow');
  item.append(tag('span',title),tag('b',pct(list.policy.weights[i])));
  if(i>1){
   const n=i-2,yes=campaignInput('enabled'+n,'Incluir '+title,'checkbox'),limit=campaignInput('limit'+n,'Límite de '+title);
   const product=list.policy.products[n],select=tag('select');
   select.id='product'+n;select.setAttribute('aria-label','Producto de '+title);
   select.append(new Option('Sin asignar',''),new Option(product.id+' · '+money(product.cents),product.id));
   select.value=cfg.products[n]?.id||'';item.append(select);
   yes.checked=cfg.enabled[n];limit.value=cfg.limits[n];item.append(limit,yes)
  }else item.append(tag('span','—'),tag('span','Sí'));
  $('weights').append(item)
 }
 totalWeights()
}
function totalWeights(){
 const {weights,total,version}=list.policy;
 $('sum').textContent=version+' · '+pct(total);
 let shifted=weights[0];
 for(let i=0;i<5;i++){
  const toggle=$('enabled'+i);
  toggle.disabled=!$('product'+i).value;
  if(toggle.disabled)toggle.checked=false;
  const enabled=toggle.checked;
  $('limit'+i).min=enabled?1:0;
  if(!enabled||!$('active').checked)shifted+=weights[i+2]
 }
 $('rollover').textContent='Según las casillas activas y antes de aplicar fechas y topes, las monedas reciben '+pct(shifted)+'.';
}
function edit(id){
 cfg=list.campaigns.find(item=>item.id===id)||list.defaults;
 $('campaignList').value=cfg.id||'';
 const live=cfg.active&&cfg.start<=Date.now()&&Date.now()<cfg.end;
 $('campaignSummary').replaceChildren(pill(!cfg.id?'Borrador':live?'Simulación activa':cfg.active?'Fuera de fecha':'Pausada',live?'available':''));
 $('active').checked=cfg.active;
 for(const key of ['start','end'])$(key).value=asLocal(cfg[key]);
 for(const key of ['name','ttlDays','maximum','perPlayer','minLevel','rules','eligibility','terms'])$(key).value=cfg[key];
 $('budget').value=(cfg.budget/100).toFixed(2);prices();
 table('history',['Revisión','Fecha','Responsable','Estado','Configuración'],list.history.filter(r=>r.config.id===cfg.id).map(r=>[r.config.revision,dates(r.at),r.actor,r.config.active?'Activada':'Pausada',details('Ver revisión',r.config)]));
 dirty=false
}
bind('newCampaign','click',()=>{if(dirtyCheck())edit('')});
$('campaignList').onchange=()=>{if(dirtyCheck())edit($('campaignList').value);else $('campaignList').value=cfg?.id||''};
$('campaignForm').oninput=()=>{dirty=true;totalWeights()};
bind('campaignForm','submit',()=>{
 error();
 const c={id:cfg.id,revision:cfg.revision,active:$('active').checked};
 for(const key of ['start','end'])c[key]=new Date($(key).value).getTime();
 for(const key of ['name','rules','eligibility','terms'])c[key]=$(key).value.trim();
 for(const key of ['ttlDays','maximum','perPlayer','minLevel'])c[key]=Number($(key).value);
 c.budget=Math.round(Number($('budget').value)*100);
 c.limits=boxes.map((_,i)=>Number($('limit'+i).value));c.enabled=boxes.map((_,i)=>$('enabled'+i).checked);
 c.products=list.policy.products.map((x,i)=>$('product'+i).value===x.id?x:null);
 if(c.end<=c.start||c.end-c.start>366*86400000)throw Error('Revisa el período. El máximo es 366 días.');
 if(c.perPlayer>c.maximum)throw Error('El límite por jugador supera el máximo de cupones.');
 const summary=[row('Nombre',c.name),row('Emisiones',c.active?'Simular':'Pausar'),row('Presupuesto',money(c.budget)),row('Límite por jugador',c.perPlayer),row('Inicio',dates(c.start)),row('Fin',dates(c.end)),row('Vigencia',c.ttlDays+' días'),row('Cupones',c.maximum),row('Nivel mínimo','×'+c.minLevel)];
 list.policy.weights.forEach((weight,i)=>summary.push(row(labels[i],i<2?pct(weight):c.enabled[i-2]?c.products[i-2].id+' · '+pct(weight)+' · '+c.limits[i-2]+' máx.':'Inactivo')));
 summary.push(tag('p','Se guardará una revisión de prueba sin descuentos reales.','help'));
 dialog('Revisar campaña',summary,'Guardar revisión',async()=>{
  const {config}=await api('admin/configure',c);dirty=false;
  notify('Campaña guardada · Revisión '+config.revision);window.scrollTo(0,0);await refresh(config.id)
 })
});
async function boot(){
 const auth=await api('session');
 if(!auth.user)return location.replace('/');
 if(!['staff','admin'].includes(auth.user.role)||!auth.csrf||auth.test!==true)return lock('Necesitas una sesión de prueba autorizada.');
 csrf=auth.csrf;actor=auth.user.uid;admin=auth.user.role==='admin';
 $('role').textContent=admin?'Administrador':'Empleado autorizado';$('who').textContent=actor;
 $('layout').classList.toggle('staff',!admin);
 $$('[data-admin]').forEach(el=>el.hidden=!admin);
 boxes.forEach((x,i)=>$('skuFilter').add(new Option(labels[i+2],i)));
 for(const [key,value] of Object.entries(states))$('stateFilter').add(new Option(value,key));
 $('loading').hidden=true;$('layout').hidden=false;
 keepOpen();checking=setInterval(checkSession,45000);
 await show(admin?'home':'scan')
}
boot().catch(e=>{if(locked)return;if(!$('layout').hidden)handle(e);else lock('No se pudo verificar la sesión. Vuelve a conectarte e inténtalo otra vez.')})
})();
