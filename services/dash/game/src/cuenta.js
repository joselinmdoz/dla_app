'use strict';
// La edición estática no consulta ningún servidor externo. Solo el laboratorio
// en bucle local o la web con el adaptador configurado solicitan una sesión.
globalThis.dashAccount=(()=>{
 const configured=document.querySelector('meta[name="dla-api"]')?.content||'';
 const lab=['127.0.0.1','localhost'].includes(location.hostname)&&new URLSearchParams(location.search).get('cuenta')==='1';
 const localDash=['localhost','127.0.0.1'].includes(location.hostname)&&location.port==='8787';
 const api=lab?'/api/':/^\/(?:[a-zA-Z0-9_-]+\/)+$/.test(configured)&&(location.protocol==='https:'||localDash)?configured:'';
 const offline=new URLSearchParams(location.search).get('invitado')==='1';
 let active=false,busy=false,session,state,live,waiting,saveTimer,flushPromise,qrReady;
 let checking=false,syncTimer=0,connectedAsGuest=false,profileOffered=false;
 let tab='available',page=0,readSeq=0,watch=0,previous='';
 const labels={available:'Disponibles',redeemed:'Canjeados',expired:'Expirados',revoked:'Revocados',history:'Historial'};
 const fmtWhen=x=>new Date(x).toLocaleString('es',{dateStyle:'medium',timeStyle:'short'});
 const escape=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
 const shortName=()=>!active?'Invitado':session?.user.role==='guest'?'Vinculable':'Mi cuenta';
 const player=()=>active&&session?.user?.role==='player';
 const cacheKey=()=>keyName+'.verificar.'+session.user.uid;
 const config=()=>Object.fromEntries(['actor','city','quality','music','fx','mute','alias','team'].map(k=>[k,prefs[k]]));
 function operationId(){
  const b=new Uint8Array(16);crypto.getRandomValues(b);return Array.from(b,x=>x.toString(16).padStart(2,'0')).join('')
 }
 function mark(flag,message='Sincronizando…'){
  busy=flag;ui.inert=flag;
  let box=$('networkStatus');
  if(!box){box=document.createElement('div');box.id='networkStatus';box.setAttribute('role','status');document.body.append(box)}
  box.hidden=!flag;box.textContent=message
 }
 async function request(path,body){
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);
  try{
   const response=await fetch(api+path,{credentials:'same-origin',mode:'same-origin',referrerPolicy:'same-origin',redirect:'error',cache:'no-store',signal:ctrl.signal,
    ...(body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json','X-CSRF':session?.csrf||''},body:JSON.stringify(body)})});
   if(!response.headers.get('content-type')?.includes('application/json'))throw Error('No se encontró el servicio de cuentas.');
   const data=await response.json();
   if(!response.ok)throw Object.assign(Error(data.error||'No se pudo completar.'),{status:response.status});
   return data
  }catch(e){if(e.status)throw e;throw Error('No hay conexión con DLA. Vuelve a intentarlo cuando tengas red.')}
  finally{clearTimeout(timer)}
 }
 function apply(data,redraw=true){
  if(!validV6(data.profile)||!Array.isArray(data.wallet?.coupons))throw Error('Perfil no válido.');
  ++readSeq;state=data;
  for(const k of Object.keys(prefs))delete prefs[k];
  Object.assign(prefs,structuredClone(data.profile));selected=prefs.actor;
  if(redraw&&mode==='home'){
   if(dialog!=='skins')wearSkin(selected,prefs.equipped[selected]);
   configure();layoutMenu();sound.vol()
  }
  if($('identity'))$('identity').textContent=shortName();
  return data
 }
 function errorView(e){
  if(session&&state&&[401,403].includes(e.status)){
   // Una sesión nueva nunca continúa sobre la interfaz del titular anterior.
   // pagehide conserva el final por cuenta antes de vaciar la memoria.
   clearInterval(syncTimer);clearInterval(watch);clearTimeout(saveTimer);
   $('card').replaceChildren();ui.hidden=true;
   location.reload();return
  }
  const rejected=waiting&&[400,404,409,413,422,429].includes(e.status);
  const sessionLost=[401,403].includes(e.status);
  document.body.removeAttribute('data-studio');
  clearTimeout(saveTimer);saveTimer=0;
  openCard('syncError',sessionLost?'Sesión de DLA':'Sincronización',
   '<p role="alert">'+escape(e.message)+'</p>'+
   (waiting?'<p>El final está pendiente de verificación. No se han confirmado premios. Vuelve a entrar con la misma cuenta.</p>':'')+
   (sessionLost?'':btn('syncNow','Volver a sincronizar',true))+
   (lab?btn('portal','Abrir perfiles de prueba',sessionLost):'')+
   (rejected?btn('forgetAsk','Revisar final rechazado'):'')+
   (state?.active&&!waiting?btn('abortAsk','Revisar carrera abierta'):'')+btn('goOffline','Jugar como invitado local'))
 }
 async function work(fn,message){
  if(busy)return;
  mark(true,message);
  try{return await fn()}catch(e){errorView(e)}finally{mark(false)}
 }
 function retain(trace){
  waiting=trace;
  try{if(trace)localStorage.setItem(cacheKey(),JSON.stringify(trace));else localStorage.removeItem(cacheKey())}catch{}
 }
 async function reliable(path,body){
  // Si se perdió la respuesta, la segunda solicitud usa la misma clave.
  try{return await request(path,body)}catch(e){
   if(e.status||!navigator.onLine)throw e;
   return request(path,body)
  }
 }
 function action(kind,data){
  return reliable(kind,{op:operationId(),rev:state.rev,data})
 }
 async function flush(){
  clearTimeout(saveTimer);saveTimer=0;
  if(flushPromise)await flushPromise;
  if(!active||!state||live||waiting)return;
  const desired=config(),old=Object.fromEntries(Object.keys(desired).map(k=>[k,state.profile[k]]));
  if(JSON.stringify(old)===JSON.stringify(desired))return;
  flushPromise=action('preferences',desired).then(d=>{
   state=d;prefs.revision=d.rev;readSeq++
  }).finally(()=>{flushPromise=null});
  await flushPromise
 }
 function schedule(){
  if(!active||!state||live||waiting)return;
  readSeq++;clearTimeout(saveTimer);saveTimer=setTimeout(()=>flush().catch(errorView),320)
 }
 async function recover(){
  clearTimeout(saveTimer);saveTimer=0;
  if(waiting){
   const completed=await reliable('finish',waiting);
   apply(completed,false);retain(null);live=null
  }
  apply(await request('profile',{}));
  if(state.active){
   const msg='Hay una carrera abierta en esta cuenta. Termínala en el dispositivo donde empezó. Si ya no puedes volver a ella, puedes descartarla.';
   openCard('syncError','Carrera en curso','<p>'+msg+'</p>'+btn('syncNow','Comprobar de nuevo',true)+btn('abortAsk','Revisar antes de descartar')+btn('goOffline','Jugar como invitado local'));return
  }
  if(mode==='end')resultCard();else {
   toHome();
   if(!profileOffered&&player()&&!state.identity.alias){
    profileOffered=true;
    showProfile(true)
   }
  }
 }
 async function boot(){
  if(!api||offline)return;
  active=true;
  await work(async()=>{
   const fresh=await request('session');
   if(!fresh.user){active=false;connectedAsGuest=true;return}
   if(fresh.user&&fresh.rules!==dashEconomy.version)throw Error('El juego y el servidor tienen versiones distintas. Actualiza el juego.');
   if(fresh.user?.role==='guest'){active=false;connectedAsGuest=true;return}
   if(fresh.user?.role!=='player')throw Object.assign(Error('Elige una cuenta de jugador para entrar.'),{status:401});
   session=fresh;
   try{waiting=JSON.parse(localStorage.getItem(cacheKey())||'null')}catch{waiting=null}
   await recover()
  },'Consultando tu partida…');
  if(session||connectedAsGuest)syncTimer=setInterval(checkSession,30000)
 }
 async function checkSession(){
  if(document.hidden||!api||offline||checking||busy||flushPromise||saveTimer||(!session&&!connectedAsGuest))return;
  checking=true;
  const seq=readSeq;
  try{
   const fresh=await request('session');
   if(busy||seq!==readSeq)return;
   if(connectedAsGuest&&fresh.user?.role==='guest')return;
   if(fresh.user?.uid!==session?.user?.uid||fresh.user?.role!==session?.user?.role||fresh.user&&fresh.csrf!==session.csrf){
    if(connectedAsGuest&&mode!=='home')return;
    $('card').replaceChildren();ui.hidden=true;location.reload();return
   }
   if(!active||!session||live||waiting||dialog||mode!=='home')return;
   const data=await request('profile',{});
   if(!busy&&seq===readSeq&&!dialog&&mode==='home'&&!live&&!saveTimer&&data.rev!==state.rev){
    apply(data);updateHome()
   }
  }catch(e){if([401,403].includes(e.status)&&!busy)errorView(e)}
  finally{checking=false}
 }
 function start(intro,equal=false){
  return work(async()=>{
   await flush();
   if(waiting||live||!state)throw Error('Actualiza primero el estado de la carrera anterior.');
   live=await reliable('start',{op:operationId(),rev:state.rev,settings:config(),equal,rules:dashEconomy.version});live.inputs=[];
   state.rev=live.rev;state.active={id:live.id};
   startGame(live.seed,intro,true,live.equal)
  },'Preparando la salida…')
 }
 function record(action,time){
  if(!live)return false;
  const t=Math.round(time*120),v=live.inputs,n=v.length;
  if(n>=12000||n>=14&&t-v[n-14][0]<120)return false;
  for(let i=n-1;i>=0&&v[i][0]===t;i--)if(typeof v[i][1]===typeof action)return false;
  v.push([t,action]);return true
 }
 function finish(retire,retry=false){
  if(!live)return;
  const ticks=Math.round(run.time*120);
  if(ticks)retain({ticks,retire,nonce:live.nonce,inputs:live.inputs.filter(pair=>pair[0]<ticks)});
  const desired=config();
  return work(async()=>{
   const result=waiting?await reliable('finish',waiting):await request('cancel',{id:live.id});
   live=null;retain(null);apply(result,false);Object.assign(prefs,desired);
   if(retire)toHome();else resultCard();
   schedule();
   if(retry)setTimeout(()=>startGame(undefined,false,false,!!run?.equal),0)
  },'Verificando la carrera…')
 }
 async function purchase(path,data){
  return work(async()=>{await flush();const result=await action(path,data);apply(result);return result.receipt})
 }
 async function saveIdentity(data){
  return work(async()=>{
   await flush();
   try{
    const saved=await action('identity',data);
    apply(saved);return saved.receipt
   }catch(e){
    if($('aliasMessage')&&(e.status===422||e.status===409&&/reservado|representación|coste/.test(e.message))){
     setText('aliasMessage',e.message);return
    }
    throw e
   }
  },'Guardando tu perfil…')
 }
 async function ranking(){
  return work(async()=>{
   await flush();const r=await request('ranking',{metric:['points','skill','equal'][boardKey],group:['map','province','individual'][boardKind],period:['all','month','week'][boardPeriod],map:boardKind||boardMap<0?null:boardMap});
   showRanking(r.rows)
  })
 }
 async function qrCode(canvas,value){
  try{
   if(!window.qrcode){
    if(!qrReady)qrReady=new Promise((resolve,reject)=>{
     const script=document.createElement('script');script.src=lab?'/qr/qrcode.js':new URL('../qr/qrcode.js',location.href).href;
     script.onload=resolve;script.onerror=reject;document.head.append(script)
    });
    await qrReady
   }
   if(!canvas.isConnected)return;
   const qr=window.qrcode(0,'Q');qr.addData(value,'Alphanumeric');qr.make();
   const n=qr.getModuleCount(),p=8;
   canvas.width=canvas.height=(n+8)*p;
   const ctx=canvas.getContext('2d');
   ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='black';
   for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(qr.isDark(i,j))ctx.fillRect((j+4)*p,(i+4)*p,p,p)
  }catch{qrReady=null;canvas.replaceWith(document.createTextNode('QR sin conexión. Usa el código manual.'))}
 }
 function coupon(c){
  const used=c.state==='redeemed';
  return '<article class="dlaCoupon"><header><span>DLA &nbsp; / &nbsp; ENVÍOS</span><b>'+({available:'Disponible',redeemed:'Canjeado',expired:'Expirado',revoked:'Revocado'}[c.state]||'Inactivo')+'</b></header>'+
   '<div class="goldValue">$'+fmt(c.cents/100)+' <small>de descuento</small></div><strong>'+escape('Caja '+c.box+(c.product?' · '+c.product:''))+'</strong><div class="life">Referencia del titular<br><span style="overflow-wrap:anywhere;user-select:all">'+escape(c.owner)+'</span></div>'+ 
   '<div class="testWarn">PRUEBA · NO CANJEABLE</div>'+
   (c.state==='available'?'<canvas aria-label="QR de cupón ficticio"></canvas>':'')+
   '<code style="user-select:all;-webkit-user-select:all">'+escape(c.code)+'</code>'+
   (c.state==='available'?'<button id="copyVoucher" style="min-height:42px;margin:5px auto" aria-live="polite">Copiar código de prueba</button>':'')+'<div class="life">Emitido el '+fmtWhen(c.created)+'<br>Vence el '+fmtWhen(c.expires)+(used?'<br>Canje de prueba el '+fmtWhen(c.used):'')+'</div>'+
   '<details><summary>Condiciones de canje</summary><p>Caja '+escape(c.box)+' · Personal, de un solo uso.</p><p>'+escape(c.terms)+'</p><p>'+escape(c.eligibility)+'</p></details></article>'
 }
 function renderWallet(){
  const connected=active&&state;
  const w=connected?state.wallet:{pending:[],coupons:[],history:prefs.guestRewards||[]};
  const filters=Object.keys(labels).filter(k=>k!=='revoked'||w.coupons.some(c=>c.state==='revoked'));
  const tabs=filters.map(k=>'<button id="filter-'+k+'" aria-pressed="'+(tab===k)+'">'+labels[k]+(k==='available'?' · '+w.coupons.filter(c=>c.state===k).length:'')+'</button>').join('');
  const history=tab==='history';
  const list=history?w.history:w.coupons.filter(c=>c.state===tab);
  const perPage=history?10:1;
  page=clamp(page,0,max(0,Math.ceil(list.length/perPage)-1));
  const rows=list.slice(page*perPage,(page+1)*perPage);
  const text=r=>r.kind==='coupon'?'Cupón de prueba':escape(prizeSummary(r.skin?{...r,id:r.skin}:r));
  const timeline=rows.map(r=>'<div class="rewardRow"><b>'+text(r)+'</b><small>'+fmtWhen(r.opened)+'</small></div>').join('');
  const footer=list.length>perPage?'<div class="row rewardPages">'+btn('olderBack','‹')+'<span>'+(page+1)+' / '+Math.ceil(list.length/perPage)+'</span>'+btn('olderNext','›')+'</div>':'';
  const empty=history?'Cuando abras cajas verás aquí tus premios.':!active?'Las monedas y las fichas se guardan en este navegador. Los cupones requieren una cuenta verificada.':!player()?'El invitado solo obtiene premios virtuales.':'No hay cupones en esta sección.';
  const terms=w.terms;
  const rules=terms?'<details class="conditions"><summary>Bases del ensayo</summary><p>'+escape(terms.name)+' · '+fmtWhen(terms.start)+' – '+fmtWhen(terms.end)+'</p><p>'+escape(terms.rules)+'</p><p>'+escape(terms.eligibility)+'</p><p>'+escape(terms.terms)+'</p><p>Se requiere una carrera normal de cuenta, finalizada sin abandonar, con 30 s, 12 filas y 6 controles como mínimo. La Copa solo da premios virtuales. Monedas '+(terms.weights[0]/1000)+' % · Fichas '+(terms.weights[1]/1000)+' %<br>'+terms.available.map(x=>escape(x.box)+' · '+x.weight/1000+' %').join('<br>')+'</p><p>Si se agota una categoría, su peso pasa a monedas. Sin compras ni valor real.</p></details>':'';
  openCard('wallet','Mis recompensas',panelClose()+'<button class="profileBar" id="accountPanel">'+shortName()+(active?' · Laboratorio privado':' · Perfil local')+svg('next')+'</button>'+
   '<div class="studioLine rewardBalance"><span>'+svg('coin')+fmt(prefs.coins)+'</span><span>'+svg('ticket')+fmt(dashEconomy.total(prefs))+' fichas</span><span>'+svg('box')+fmt(pendingCount())+'</span></div>'+
   '<nav class="rewardTabs">'+tabs+'</nav>'+
   (rows.length?(history?timeline:coupon(rows[0])):'<div class="emptyReward">'+svg('ticket')+'<p>'+empty+'</p></div>')+
   footer+rules+(pendingCount()?btn('boxes','Abrir cajas · '+fmt(pendingCount()),true):'')+btn('back',mode==='end'?'Volver a resultados':'Volver'));
  const canvas=$('card').querySelector('canvas');if(canvas)qrCode(canvas,rows[0].code)
 }
 function accountPanel(){
  const local=legacyProfile();
  const intro=player()?'Perfil sincronizado. Solo los resultados verificados participan en el ensayo privado.':active?'Invitado verificable · Podrás vincular esta partida a una cuenta vacía en este navegador durante siete días.':'Tu partida de invitado es temporal. Los premios comerciales están desactivados.';
  let html='<p>'+intro+'</p>';
  if(player())html+='<p><b>'+escape(state.identity.alias||'Sin apodo')+'</b> · '+escape(districts[prefs.team]||'Sin provincia')+'</p><p>Cuenta DLA · '+(navigator.onLine?'Última revisión recibida '+state.rev:'Sin conexión')+'</p><p>Récord '+fmt(prefs.record)+' · '+fmt(prefs.stats.meters)+' metros</p>';
  if(prefs.tickets)html+='<p>'+fmt(prefs.tickets)+' tickets anteriores. Conservan su poder de canje en Skins.</p>';
  if(player()&&mode==='home')html+=btn('profile',state.identity.alias?'Editar perfil público':'Elegir apodo y provincia');
  if(active){
   html+='<div class="rewardRow">Revisión '+state.rev+' · '+fmt(prefs.stats.runs)+' partidas</div>'+
    btn('syncNow','Sincronizar ahora',true);
   if(player()&&session.linkable&&!state.rev)html+=btn('linkAsk','Vincular al invitado de este navegador');
   if(player()&&state.archive)html+='<p>Historial local vinculado · '+fmt(state.archive.goals)+' misiones y '+fmt(state.archive.best)+' puntos de récord. No competitivo.</p>';
   else if(player()&&local?.stats?.runs)html+=btn('archiveAsk','Adjuntar historial local');
   if(lab)html+=btn('portal','Perfiles de prueba');
   html+=btn('signOut','Cerrar sesión')
  }else if(connectedAsGuest){
   html+='<p>Puedes empezar una partida vinculable en este navegador. Los datos de la partida local se conservan por separado.</p>'+btn('onlineGuest','Jugar como invitado vinculable')
  }else if(location.hostname==='127.0.0.1'&&location.port==='8787')html+=btn('portal','Abrir laboratorio');
  openCard('account','Mi perfil',panelClose()+html+btn('wallet','Mis recompensas'))
 }
 async function refreshWallet(){
  if(!active||busy||dialog!=='wallet')return;
  const seq=++readSeq;
  try{
   const data=await request('profile',{});
   if(seq!==readSeq||dialog!=='wallet'||busy)return;
   if(data.rev!==state.rev||JSON.stringify(state.wallet)!==JSON.stringify(data.wallet)){
    apply(data);renderWallet()
   }
  }catch(e){if(seq===readSeq&&dialog==='wallet')errorView(e)}
 }
 function show(){
  clearInterval(watch);tab=player()?'available':'history';page=0;
  if(dialog==='boxes'){closeCard();if(mode==='home')layoutMenu();else draw(0)}
  if(!active){renderWallet();return}
  work(async()=>{
   await flush();apply(await request('profile',{}));renderWallet();
   watch=setInterval(()=>{if(dialog!=='wallet'){clearInterval(watch);return}if(!document.hidden)refreshWallet()},8000)
  })
 }
 function button(id){
  if(busy)return true;
  if(id==='wallet'||id==='walletBoxes'){show();return true}
  if(dialog==='wallet'&&(id==='back'||id==='closePanel')&&mode==='end'){resultCard();return true}
  if(dialog==='wallet'&&id.startsWith('filter-')){tab=id.slice(7);page=0;renderWallet();return true}
  if(id==='olderBack'||id==='olderNext'){page+=id==='olderBack'?-1:1;renderWallet();return true}
  if(id==='copyVoucher'&&dialog==='wallet'){
   const code=$('card').querySelector('.dlaCoupon code'),btn=$('copyVoucher');
   if(code&&btn)Promise.resolve().then(()=>navigator.clipboard.writeText(code.textContent)).then(()=>btn.textContent='Código copiado',()=>btn.textContent='Mantén pulsado el código para copiarlo');
   return true
  }
  if(id==='profile'&&dialog==='account'&&player()&&mode==='home'){showProfile();return true}
  if(id==='miPerfil'){if(player())accountPanel();else dashEntry.open();return true}
  if(id==='accountPanel'){if(player())accountPanel();else dashEntry.open();return true}
  if(id==='portal'){location.assign('/');return true}
  
  if(id==='goOffline'){location.replace('./?invitado=1');return true}
  if(!active)return false;
  if(mode==='pause'&&live&&['exit','retry'].includes(id)){finish(true,id==='retry');return true}
  if(id==='signOut'){work(async()=>{
   clearTimeout(saveTimer);
   if(!waiting&&!live){try{await flush()}catch(e){if(e.status!==409)throw e}}
   await request('logout',{});$('card').replaceChildren();ui.hidden=true;
   location.replace(lab?'/':'./')
  });return true}
  if(id==='syncNow'){
   if(!session){location.reload();return true}
   const sync=dialog!=='syncError';
   work(async()=>{if(sync)await flush();await recover()});return true
  }
  if(id==='forgetAsk'){
   openCard('syncError','Final rechazado','<p>Si vuelves a sincronizar, reintentaremos comprobar la partida. Si borras el final pendiente, no podrás recuperar esta repetición. Solo se conservarán los resultados ya confirmados.</p>'+btn('syncNow','Volver a sincronizar',true)+btn('forgetNow','Borrar este final pendiente'));return true
  }
  if(id==='forgetNow'){
   work(async()=>{retain(null);live=null;toHome();await recover()});return true
  }
  if(id==='abortAsk'){
   openCard('syncError','Descartar partida','<p>La partida abierta en esta cuenta dejará de ser válida, también en otros dispositivos. Perderás lo recogido en esa carrera.</p>'+btn('cancelRemote','Descartar esta carrera')+btn('syncNow','Conservarla',true));return true
  }
  if(id==='cancelRemote'){
   work(async()=>{apply(await request('cancel',{id:state.active.id}));live=null;retain(null);toHome()});return true
  }
  if(id==='linkAsk'||id==='archiveAsk'){
   const link=id==='linkAsk';
   openCard('account',link?'Vincular invitado':'Historial local',panelClose()+
    '<p>'+(link?'La cuenta vacía recibirá el perfil verificado de invitado y sus premios virtuales una sola vez. Las cajas anteriores seguirán siendo exclusivamente virtuales.':'Se adjuntará una ficha histórica de este navegador. Tu partida original se conserva aquí. No se suman monedas, logros competitivos ni premios al perfil.')+'</p>'+btn(link?'linkNow':'archiveNow','Confirmar',true)+btn('accountPanel','Cancelar'));return true
  }
  if(id==='linkNow'||id==='archiveNow'){
   work(async()=>{
    if(id==='linkNow'){apply(await request('link',{confirm:true}));session=await request('session');profileOffered=false}
    else{
     const local=legacyProfile();
     if(!local)throw Error('No se encontró un perfil de invitado.');
     apply(await action('archive',{metres:local.stats.meters,best:local.record,goals:local.done.length,runs:local.stats.runs,hero:local.actor,city:local.city}))
    }
    accountPanel()
   });return true
  }
  return false
 }
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden){if(dialog==='wallet')refreshWallet();else checkSession()}
  else if(active&&saveTimer&&!busy)flush().catch(errorView)
 });
 window.addEventListener('offline',()=>{if(dialog==='account'&&player())accountPanel()});
 window.addEventListener('focus',checkSession);
 window.addEventListener('online',()=>{if(dialog==='wallet')refreshWallet();else checkSession()});
 window.addEventListener('pagehide',()=>{
  if(!active||!live||waiting||!run?.time)return;
  const ticks=Math.round(run.time*120);
  retain({ticks,retire:!run.loss,nonce:live.nonce,inputs:live.inputs.filter(p=>p[0]<ticks)})
 });
 window.addEventListener('pageshow',e=>{if(e.persisted&&active)location.reload()});
 return {boot,start,finish,schedule,record,button,ranking,saveIdentity,get identity(){return state?.identity},get player(){return player()},get busy(){return busy},get active(){return active},
  buy:async(path,data)=>(await purchase(path,data))?'ok':'storage',
  open:async n=>(await work(async()=>{
   await flush();
   const first=state.wallet.pending.slice(0,n),total=dashEconomy.receipt();
   if(first.length!==n)throw Error('Las cajas cambiaron. Sincroniza y revisa tu historial.');
   for(let i=0;i<n;i+=500){
    const reply=await action('open',{first:first[i],amount:min(500,n-i)});
    apply(reply);
    dashEconomy.merge(total,reply.receipt)
   }
   return total
  },'Abriendo tus cajas…'))||'storage'}
})();



