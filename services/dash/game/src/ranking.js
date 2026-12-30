'use strict';
let boardKind=0,boardKey=0,boardPeriod=0,boardMap=-1;
function leagueSwitch(prefix,values,selected){
 return '<div class="choice">'+values.map((v,i)=>'<button id="'+prefix+i+'" class="'+(selected===i?'on':'')+'" aria-pressed="'+(selected===i)+'">'+v+'</button>').join('')+'</div>'
}
function territoryOptions(n,empty){
 return '<option value="-1">'+empty+'</option>'+districts.map((name,i)=>'<option '+(i===n?'selected ':'')+'value="'+i+'">'+name+'</option>').join('')
}
function showRanking(verified=null){
 if(!verified&&globalThis.dashAccount?.player){dashAccount.ranking();return}
 const col=boardKey?'skill':'points',period=periods(Date.now())[boardPeriod];
 const results=verified||prefs.ranking.filter(r=>!!r.equal===(boardKey===2)&&periods(r.at).includes(period)).sort((a,b)=>b[col]-a[col]||a.at-b.at);
 const field=boardKind?'team':'map',single=!boardKind&&boardMap>=0;
 const namesSeen=new Set();
 const list=boardKind===2?results.filter(r=>{
  const k=(r.alias||'').toLowerCase();if(namesSeen.has(k))return false;
  namesSeen.add(k);return true
 }).slice(0,16).map(r=>[r.map,r]):single?results.filter(r=>r.map===boardMap).slice(0,5).map(r=>[boardMap,r]):
  districts.map((_,i)=>[i,results.find(r=>r[field]===i)]).sort((a,b)=>(b[1]?.[col]??-1)-(a[1]?.[col]??-1)||(a[1]?.at||0)-(b[1]?.at||0));
 const lines=list.map(([i,r],j)=>{
  const nick=aliasOf(r?.alias)||'Sin apodo';
  const detail=r?(boardKind===2?districts[r.map]:nick)+' · '+names[r.hero]+(boardKey===2?'':' ×'+r.level)+(boardKind===1?' · '+districts[r.map]:'')+
   (boardKind!==1&&validRegion(r.team)?' · Por '+districts[r.team]:''):'Sin marca';
  return '<div class="pos '+(r?'scored':'')+'"><b>'+(j+1)+'</b><img alt="" src="'+cityArt[i]+'"><span>'+(boardKind===2?nick:districts[i])+'<small>'+detail+'</small></span><strong>'+(r?fmt(r[col]):'—')+'</strong></div>'
 }).join('');
 const account=dashAccount.identity;
 const label=verified?(aliasOf(account.alias)||'Elegir apodo')+(account.alias&&!account.visible?' · Oculto':''):dashAccount.active?'Invitado':aliasOf(prefs.alias)||'Elegir apodo local';
 openCard('ranking','Ranking de Cuba',panelClose()+'<div class="localOnly">'+(verified?'Ensayo privado · Marcas verificadas':dashAccount.active?'Invitado · Fuera de competición':'Marcas locales · Sin verificar')+'</div>'+
 '<button id="profile" class="profileBar"><span>'+label+' · '+(validRegion(prefs.team)?districts[prefs.team]:'Sin representación')+'</span>'+svg('next')+'</button>'+
 leagueSwitch('board',['Por mapa','Provincias','Individual'],boardKind)+
 leagueSwitch('period',['Histórico','Mes','Semana'],boardPeriod)+
 leagueSwitch('measure',['Puntos','Habilidad','Copa'],boardKey)+
 (!boardKind?'<select id="boardMap" aria-label="Mapa del ranking">'+territoryOptions(boardMap,'Todos los mapas')+'</select>':'')+
 (boardKey===2?btn('equalStart','Correr en Copa · '+districts[prefs.city],true):'')+
 '<p>'+(boardKind===2?'La mejor carrera de cada jugador.':boardKind?'Mejor marca de quien representa cada provincia, corra donde corra.':single?'Las cinco mejores carreras en este mapa.':'Mejor carrera en cada mapa. Elige uno para ver sus cinco primeras marcas.')+
 (boardKey===2?' En Copa todos corren al ritmo de ×30, con potenciadores de nivel base. Gana la mayor marca de habilidad. Tu progreso se conserva.':boardKey?' Habilidad suma metros, 12 por fila, 6 por moneda, 35 por caja y 3 por cada fila de tu mejor racha. No aplica multiplicadores.':'')+
 (boardKey===2?'':' × indica el nivel de salida.')+(boardPeriod===2?' Desde el lunes en UTC.':boardPeriod?' Desde el día 1 en UTC.':verified?' Histórico de las reglas actuales.':'')+'</p><div class="standings">'+(lines||'<p>Aún no hay carreras en este período.</p>')+'</div>'+btn('back','Volver'));
 if($('boardMap'))$('boardMap').onchange=e=>{boardMap=+e.target.value;showRanking()}
}
function showProfile(first=false){
 if(dashAccount.active&&!dashAccount.player){
  openCard('profile','Invitado',panelClose()+'<p>Solo las cuentas registradas pueden reservar un apodo y competir. Puedes seguir jugando como invitado.</p>'+btn('back','Volver',true));
  return
 }
 const registered=dashAccount.player,account=registered?dashAccount.identity:null;
 const lock=account?.lockedUntil,free=account&&!account.alias;
 const price=fmt(dashEconomy.renamePrice);
 const intro=registered?(free?'El primer apodo es gratis. Cambiarlo después cuesta '+price+' monedas.':'Cambiar tu apodo cuesta '+price+' monedas. Tienes '+fmt(prefs.coins)+'.'):'El apodo y la provincia se guardan en este navegador. Puedes dejarlos en blanco.';
 const rules=registered?'Empieza con una letra. Usa de 3 a 16 letras, números o guiones bajos, sin datos personales.':'Usa de 2 a 16 letras, números, espacios o guiones bajos. Evita datos personales.';
 const teamHint=lock?'Representación fija hasta el '+new Date(lock).toLocaleDateString('es',{timeZone:'UTC',dateStyle:'long'})+' a las 00:00 UTC.':
   'Puedes correr en cualquier mapa.'+(registered?' Tras competir por una provincia, se mantiene hasta que cierren la semana y el mes en UTC.':'');
 openCard('profile',first?'Tu apodo':'Mi equipo',panelClose()+
  '<div class="localOnly">'+(registered?'Ranking privado · Opcional':'Perfil local')+'</div>'+
  '<div id="identityForm"><p>'+intro+'</p>'+
  '<label>Apodo de juego<input id="alias" type="text" autocomplete="off" spellcheck="false" autocapitalize="none" placeholder="Tu apodo" maxlength="16"></label>'+
  '<p>'+rules+'</p><label>Provincia representada<select id="province" '+(lock?'disabled':'')+'>'+territoryOptions(prefs.team,'Sin representación')+'</select></label>'+
  '<p>'+teamHint+'</p>'+
  (registered?'<label><input id="boardVisible" type="checkbox" '+(free||account.visible?'checked':'')+'> Mostrar mi apodo y mis marcas a los jugadores del ensayo</label>':'')+
  '</div><div id="reviewAlias" hidden></div><p id="aliasMessage" role="status"></p>'+
  '<div id="saveProfileButtons">'+btn('saveAlias',free?'Elegir gratis':'Guardar',true)+(first?btn('omitProfile','Jugar sin apodo'):btn('back','Cancelar'))+'</div>');
 $('alias').value=registered?account.alias:prefs.alias;
 if(account?.moderated)setText('aliasMessage','Tu apodo anterior está oculto por moderación. Solicita una corrección gratuita al administrador.')
}
function editProfile(){
 $('identityForm').hidden=$('saveProfileButtons').hidden=false;
 $('reviewAlias').hidden=true;
 $('reviewAlias').replaceChildren()
}
async function saveProfile(){
 const input=$('alias').value.normalize('NFC').trim(),team=+$('province').value;
 const error=text=>setText('aliasMessage',text);
 if(!dashAccount.player){
  const alias=aliasOf(input);
  if(input&&!alias)return error('Prueba otro apodo de 2 a 16 caracteres sin símbolos especiales.');
  reconcile();
  const prev=[prefs.alias,prefs.team];
  prefs.alias=alias;prefs.team=validRegion(team)?team:-1;
  if(storePrefs(true))showRanking();
  else{[prefs.alias,prefs.team]=prev;error('No se pudo guardar en este navegador.')}
  return
 }
 const account=dashAccount.identity,first=!!$('omitProfile');
 if(!/^[a-záéíóúüñ][a-záéíóúüñ0-9_]{2,15}$/i.test(input)){
  error(account.alias&&!input?'Para ocultar las marcas conserva el apodo y desmarca la casilla.':'Escribe un apodo de 3 a 16 caracteres que empiece por una letra.');
  return
 }
 if(!validRegion(team))return error('Selecciona la provincia que deseas representar.');
 const price=account.alias===input?0:account.price;
 if(price>prefs.coins)return error('Te faltan '+fmt(price-prefs.coins)+' monedas para cambiar el apodo.');
 const data={alias:input,team,visible:$('boardVisible').checked,price};
 async function submit(){
  const saved=await dashAccount.saveIdentity(data);
  if(dialog!=='profile')return;
  if(!saved){editProfile();return}
  if(first)closeCard();else showRanking()
 }
 if(!price)return submit();
 error('');
 $('identityForm').hidden=$('saveProfileButtons').hidden=true;
 const review=$('reviewAlias');
 review.innerHTML='<h2>Confirmar cambio de apodo</h2><p id="aliasChange" style="overflow-wrap:anywhere"></p>'+
  '<p>Gastarás '+fmt(price)+' monedas. Te quedarán '+fmt(prefs.coins-price)+'. El nuevo apodo se usará en tus marcas anteriores.</p>'+
  btn('confirmAlias','Pagar '+fmt(price),true)+btn('editAlias','Volver sin pagar');
 setText('aliasChange',account.alias+' → '+input);
 review.hidden=false;
 $('confirmAlias').onclick=submit;
 $('editAlias').onclick=editProfile;
 $('card').scrollTop=0
}
function competitionButton(id){
 if(id==='ranking'){reconcile();showRanking();return true}
 if(dialog==='ranking'){
  if(id==='profile'){showProfile();return true}
  if(id==='equalStart'&&boardKey===2){startGame(undefined,false,false,true);return true}
  if(/^board[012]$/.test(id))boardKind=+id.at(-1);
  else if(/^period[012]$/.test(id))boardPeriod=+id.at(-1);
  else if(/^measure[012]$/.test(id))boardKey=+id.at(-1);
  else return false;
  showRanking();return true
 }
 if(dialog==='profile'&&id==='saveAlias'){saveProfile();return true}
 if(dialog==='profile'&&$('omitProfile')&&['omitProfile','closePanel'].includes(id)){closeCard();return true}
 if(dialog==='end'&&id==='shareResult'){shareResultCard();return true}
 if(mode==='end'&&dialog==='sharing'&&['back','closePanel'].includes(id)){resultCard();return true}
 return false
}

// Vista previa local. Solo estos campos pueden entrar en la imagen o en el
// texto de Web Share. El enlace no hereda parámetros de la sesión ni de la red.
function resultForSharing(){
 const account=dashAccount.identity,privateRun=dashAccount.active&&!account?.visible;
 const raw=privateRun?'':aliasOf(dashAccount.active?account?.alias:prefs.alias);
 const alias=raw&&raw.replace(/\D/g,'').length<5?raw:'Anónimo';
 return {
  alias,province:!privateRun&&validRegion(prefs.team)?districts[prefs.team]:'',
  map:districts[run.area],hero:names[run.logbook?.hero??selected],
  points:fmt(run.equal?skillScore(run):run.score),meters:fmt(run.d),cup:!!run.equal,
  url:'https://dash.dlaenvios.com/'
 }
}
async function renderResultCard(data){
 const image=new Image();
 if(location.protocol!=='file:'){
  image.src='assets/share.jpg';
  try{await image.decode()}catch{}
 }
 const sheet=document.createElement('canvas');
 sheet.width=1080;sheet.height=1290;
 const ctx=sheet.getContext('2d'),sun='#ffce2b',aqua='#62f4d9';
 const text=(str,x,y,font,color='#fff',width=944)=>{
  ctx.font=font;ctx.fillStyle=color;ctx.fillText(str,x,y,width)
 };
 const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
 const gradient=ctx.createLinearGradient(0,515,490,1275);
 gradient.addColorStop(0,'#243a5b');gradient.addColorStop(1,'#081325');
 rect(0,0,1080,1290,gradient);
 if(image.naturalWidth)ctx.drawImage(image,0,0,1080,567);
 else{
  text('DLA',63,237,'214px Dash, sans-serif');
  text('DASH',63,447,'258px Dash, sans-serif',sun)
 }
 ctx.save();ctx.transform(1,-.04,0,1,0,562);
 rect(0,0,1080,55,gradient);rect(0,-8,1080,12,sun);ctx.restore();
 text(data.alias,64,675,'700 84px Outfit, sans-serif');
 text(data.province?'Por '+data.province:'Sin representación',66,746,'500 48px Outfit, sans-serif',aqua);
 rect(65,798,950,2,'#527294');
 text(data.points,60,967,'172px Dash, sans-serif',sun,546);
 text(data.meters,650,967,'138px Dash, sans-serif','#fff',364);
 text(data.cup?'PUNTOS DE COPA':'PUNTOS',66,1028,'700 39px Outfit, sans-serif');
 text('METROS',655,1028,'700 39px Outfit, sans-serif');
 text(data.hero+'  ·  '+data.map,66,1138,'700 52px Outfit, sans-serif');
 rect(0,1189,1080,101,sun);
 text(data.url,64,1257,'700 50px Outfit, sans-serif','#081325');
 const blob=await new Promise(resolve=>sheet.toBlob(resolve,'image/jpeg',.94));
 if(!blob)throw Error('Imagen no disponible');
 return blob
}
async function shareResultCard(){
 const data=resultForSharing();
 const text=data.alias+(data.province?' por '+data.province:'')+' · '+data.points+(data.cup?' puntos de Copa':' puntos')+' y '+data.meters+' m con '+data.hero+' en '+data.map+'.';
 openCard('sharing','Mi carrera',panelClose()+
  '<div id="cardNotice" role="status">Preparando la tarjeta…</div>'+
  '<img hidden id="racePicture" style="width:min(100%,34dvh);height:auto;border-radius:1em;user-select:auto;-webkit-touch-callout:default" alt="">'+
  '<div id="raceActions"></div><input id="linkField" type="text" readonly aria-label="Enlace de DLA Dash">'+
  '<div class="row">'+btn('copyGame','Copiar enlace')+btn('back','Volver')+'</div>');
 const preview=$('racePicture'),actions=$('raceActions'),notice=$('cardNotice');
 $('linkField').value=data.url;
 let file;
 try{
  const blob=await renderResultCard(data);
  const uri=await new Promise((resolve,reject)=>{
   const reader=new FileReader();
   reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob)
  });
  if(!preview.isConnected)return;
  preview.src=uri;preview.alt='DLA Dash · '+text;preview.hidden=false;
  notice.textContent='';
  actions.innerHTML=btn('saveRace','Guardar tarjeta',!navigator.share);
  $('saveRace').onclick=()=>{
   const link=document.createElement('a');
   link.href=uri;link.download='DLA-Dash.jpg';link.click()
  };
  if(typeof File==='function')file=new File([blob],'DLA-Dash.jpg',{type:blob.type})
 }catch{
  notice.textContent=text
 }
 if(!preview.isConnected||!navigator.share)return;
 const payload={title:'DLA Dash',text,url:data.url};
 if(file&&navigator.canShare?.({files:[file]}))payload.files=[file];
 actions.insertAdjacentHTML('afterbegin',btn('sendRace',payload.files?'Compartir tarjeta':'Compartir texto',true));
 $('sendRace').onclick=async()=>{
  try{await navigator.share(payload)}
  catch(e){if(e.name!=='AbortError')notice.textContent='Usa Guardar tarjeta o Copiar enlace.'}
 }
}
