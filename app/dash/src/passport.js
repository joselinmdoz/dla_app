'use strict';
const cityArt=['assets/mapa0.webp','assets/mapa1.webp','assets/mapa2.webp','assets/mapa3.webp','assets/mapa4.webp','assets/mapa5.webp','assets/mapa6.webp','assets/mapa7.webp','assets/mapa8.webp','assets/mapa9.webp','assets/mapa10.webp','assets/mapa11.webp','assets/mapa12.webp','assets/mapa13.webp','assets/mapa14.webp','assets/mapa15.webp'];
function panelClose(){
 return '<button id="closePanel" class="circle x" aria-label="Cerrar">'+svg('close')+'</button>'
}
function progressBar(value,total){
 return '<span class="bar"><i style="width:'+(100*clamp(value/total))+'%"></i></span>'
}
function levelPlate(){
 const n=countDone()%3,rank=prefs.level;
 return '<span class="medal">×'+rank+'</span><span class="nextRank"><strong>'+(completed()?'¡Maestría!':'<span class="toward">Rumbo a </span>×'+(rank+1))+'</strong><span class="marks">'+[0,1,2].map(i=>'<i class="'+(completed()||i<n?'filled':'')+'"></i>').join('')+'</span></span>'
}
function updateHome(){
 $('map').dataset.city=prefs.city;
 $('map').innerHTML='<img alt="" src="'+cityArt[prefs.city]+'"><span><small>Provincias</small><strong>'+districts[prefs.city]+'</strong></span>'+svg('next');
 const short=v=>!vertical||v<10000?fmt(v):v<1e6?Math.floor(v/1e3)+' mil':(Math.floor(v/1e5)/10).toLocaleString('es-ES')+' M';
 $('best').textContent=short(prefs.record);
 $('bank').textContent=short(prefs.coins);
 $('suitBank').textContent=short(dashEconomy.total(prefs));
 $('skins').title='Fichas por diseño · '+fmt(dashEconomy.total(prefs))+(prefs.tickets?' · Tickets anteriores '+fmt(prefs.tickets):'');
 $('pending').textContent=short(pendingCount());
 $('boxes').classList.toggle('ready',pendingCount()>0);
 $('records').title='Récord de '+fmt(prefs.record)+' puntos · Estadísticas';
 $('mission').innerHTML=levelPlate();
 $('mission').setAttribute('aria-label','Multiplicador ×'+prefs.level+' · Misiones completadas '+countDone());
 $('mission').classList.toggle('champ',completed());
 const list=activeMissions();
 $('agenda').innerHTML='<span class="agendaTitle">'+svg('flag')+'Misiones <span>'+countDone()+' / '+missions.length+'</span>'+svg('next')+'</span>'+
 (list.length?'<span class="miniList">'+list.map(m=>'<span class="miniGoal"><strong>'+m.name+'</strong><em>'+fmt(m.value)+' / '+fmt(m.target)+'</em>'+progressBar(m.value,m.target)+'</span>').join('')+'</span>':'<span class="reward">¡Todas las misiones cumplidas!</span>')
}
function maps(){
 const notes=['Malecón y barrios habaneros','Trinidad y el río Yayabo','Tinajones y callejones','Cuestas junto a la bahía','Mogotes y vegas de tabaco','Pueblos y lomas verdes','Paisajes de la campiña','Puentes entre dos ríos','Paseo hacia Punta Gorda','Plazas de Santa Clara','Morón y caminos de campo','Esculturas y avenidas','Parques y Loma de la Cruz','De Bayamo a Manzanillo','Baracoa entre mar y monte','Costas de Nueva Gerona'];
 let html='<div class="listMap">';
 for(const i of [4,5,0,6,7,8,9,1,10,2,11,12,13,3,14,15]){
  const current=prefs.city===i;
  html+='<article class="cityTile '+(current?'selectedTile':'')+'"><div class="postcard" style="background-image:url('+cityArt[i]+')">'+
   (current?'<em>'+svg('pin')+'En juego</em>':'')+'<span><strong>'+districts[i]+'</strong></span></div>'+
   '<div class="cityBody"><p>'+notes[i]+'</p><button class="selectCity" id="city'+i+'">'+(current?svg('pin')+'Seleccionada':'Elegir')+'</button></div></article>'
 }
 openCard('maps','Toda Cuba',panelClose()+'<p>Elige dónde correr. Conservas tu ×'+prefs.level+' y tus misiones.</p>'+html+'</div>'+btn('back','Volver'))
}
function selectCity(i){
 if(mode!=='home'||!available(i))return;
 prefs.city=i;storePrefs();closeCard();layoutMenu()
}
function missionLine(m,done=false){
 const single=m.scope==='run',actual=mode==='run'||mode==='pause';
 const progress=done?'✓':fmt(m.value)+' / '+fmt(m.target);
 const when=single?(actual?'Esta carrera':'En una carrera · mejor intento'):'Acumulada';
 return '<div class="objective '+(done?'done':'')+'"><span class="taskIcon">'+(done?'✓':svg(single?'flag':'star'))+'</span><div><div class="row"><b>'+m.name+'</b><em>'+progress+'</em></div><span class="brief">'+m.label+'</span>'+(!done?progressBar(m.value,m.target)+'<small>'+when+'</small>':'')+'</div></div>'
}
function progressList(){
 const list=activeMissions();
 return list.length?'<div class="objectives">'+list.map(m=>missionLine(m)).join('')+'</div>':'<p class="reward">¡Completaste todas las misiones de Cuba!</p>'
}
function goals(){
 openCard('goals','Misiones',panelClose()+'<div class="levelBand">'+levelPlate()+'<span>'+countDone()+' / '+missions.length+'</span></div>'+
  progressList()+(completed()?'<p>Maestría · '+fmt(prefs.mastery.reduce((a,b)=>a+b,0))+' desafíos superados. Las metas se renuevan sin aumentar tu velocidad ni tu multiplicador.</p>':'<p>Cada tres misiones subes un nivel. Tras la campaña, la maestría renueva tus desafíos.</p>')+
  btn('history','Historial de misiones')+btn('back','Volver',true))
}
function historyCard(){
 const history=missionHistory();
 openCard('history','Historial',panelClose()+'<div class="tiny">'+history.length+' de '+missions.length+' misiones</div>'+
 (history.length?history.map(m=>missionLine(m,true)).join(''):'<p>Las misiones que completes aparecerán aquí, empezando por la más reciente.</p>')+
 btn('backGoals','Volver a misiones',true))
}
function records(){
 const table=[['record','Mejor puntuación'],['distance','Mejor distancia','m'],['seconds','Supervivencia','t'],['clean','Mejor racha'],['runs','Carreras'],['meters','Recorrido total','m'],['coins','Recogidas'],['boxes','Cajas'],['dodges','Filas esquivadas'],['jumps','Saltos'],['slides','Deslizamientos'],['lanes','Cambios de carril'],['ramps','Rampas'],['powers','Potenciadores'],['bikes','Bicicletas'],['dogs','Fugas de Firulais'],['escapes','Fugas de La Jefa'],['holes','Baches pisados'],['wet','Con agua']].map(([key,name,unit])=>
 '<div class="recordRow"><span>'+name+'</span>'+[prefs.stats,...prefs.heroes].map((row,i)=>{const t=i?'span':'b';return '<'+t+'>'+(unit==='t'?timeLabel(row[key]):fmt(row[key])+(unit?' m':''))+'</'+t+'>'}).join('')+'</div>').join('');
 openCard('records','Estadísticas',panelClose()+'<div class="recordRow heading"><span>Marcas y totales</span><span>Global</span><span>Dani</span><span>Leo</span></div>'+table+
 (prefs.legacy?'<p>Récord del circuito original &nbsp; '+fmt(prefs.legacy)+'</p>':'')+
 '<p>Los datos de versiones anteriores sin personaje asignado se conservan en el total global.</p>'+btn('back','Volver'))
}
function resultCard(){
 const s=run,old=s.previous,b=prefs.stats;
 const records=[['record','puntos'],['distance','distancia'],['seconds','tiempo']].filter(([k])=>b[k]>old[k]).map(x=>x[1]);
 const newRecords=records.length?'<div class="recordNote">'+svg('trophy')+' Mejor marca de '+records.join(' · ')+'</div>':'';
 const unlocked=s.startLevel<prefs.level?'<div class="unlock">'+svg('star')+'Multiplicador ×'+s.startLevel+' → ×'+prefs.level+'</div>':'';
 openCard('end',s.newBest?'¡Nuevo récord!':'Fin de carrera',
  '<div class="tiny">'+(s.zone||districts[s.area])+' &nbsp; • &nbsp; '+names[selected]+' &nbsp; • &nbsp; ×'+prefs.level+'</div>'+
  stats()+'<div class="prizeLine">'+svg('box')+' '+s.boxes+(s.boxes===1?' caja recogida':' cajas recogidas')+' · '+fmt(skillScore(s))+(s.equal?' de Copa':' de habilidad')+'</div>'+newRecords+unlocked+(pendingCount()?btn('endBoxes',(pendingCount()===1?'Abrir caja':'Abrir cajas')+' · '+fmt(pendingCount())):'')+btn('retry','Volver a jugar',true)+btn('shareResult','Compartir resultado')+'<div class="row">'+btn('exit','Menú')+btn('endMaps','Provincias')+'</div>'+
  (s.completed.length?'<h2>¡Misiones cumplidas!</h2>'+s.completed.map(k=>missionLine(missionById(k),true)).join(''):'')+
  '<h2>Misiones activas</h2>'+progressList());
 if(s.unlock||s.startLevel<prefs.level)celebrate()
}
function celebrate(){
 let layer=$('party');layer.replaceChildren();
 for(let j=0;j<44;j++){
  let piece=document.createElement('i');piece.style.cssText='left:'+((j*47)%101)+'%;background:'+['#ffd541','#ff8542','#45f1db','#fff9bd'][j%4]+';animation-delay:'+(j%13)*.052+'s;animation-duration:'+(1.87+(j%7)*.123)+'s';
  layer.appendChild(piece)
 }
}
function showNotice(){
 const s=run,el=$('award'),msg=s.awardTime>s.time?s.award:'';
 if(el.textContent!==msg){
  el.textContent=msg;el.classList.toggle('cityWin',msg.startsWith('★'));if(msg.startsWith('★'))celebrate()
 }
}
function passportButton(id){
 if(id==='map'||id==='endMaps'){if(mode==='end')toHome();maps();return true}
 if(id==='mission'||id==='agenda'||id==='backGoals'){goals();return true}
 if(id==='history'){historyCard();return true}
 if(id==='records'){records();return true}
 if(/^city\d{1,2}$/.test(id)){selectCity(+id.slice(4));return true}
 if(id==='closePanel'){back();return true}
 return false
}
