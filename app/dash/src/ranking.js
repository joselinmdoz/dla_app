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
 const results=verified||prefs.ranking.filter(r=>periods(r.at).includes(period)).sort((a,b)=>b[col]-a[col]||a.at-b.at);
 const field=boardKind?'team':'map',single=!boardKind&&boardMap>=0;
 const list=single?results.filter(r=>r.map===boardMap).slice(0,5).map(r=>[boardMap,r]):
  districts.map((_,i)=>[i,results.find(r=>r[field]===i)]).sort((a,b)=>(b[1]?.[col]||0)-(a[1]?.[col]||0));
 const lines=list.map(([i,r],j)=>{
  const detail=r?(r.alias||'Sin alias')+' · '+names[r.hero]+' ×'+r.level+(boardKind?' · '+districts[r.map]:''):'Sin marca';
  return '<div class="pos '+(r?'scored':'')+'"><b>'+(j+1)+'</b><img alt="" src="'+cityArt[i]+'"><span>'+districts[i]+'<small>'+detail+'</small></span><strong>'+(r?fmt(r[col]):'—')+'</strong></div>'
 }).join('');
 openCard('ranking','Ranking de Cuba',panelClose()+'<div class="localOnly">'+(verified?'Ensayo privado · Marcas verificadas':globalThis.dashAccount?.active?'Invitado · Marcas propias':'Solo en este dispositivo')+'</div>'+
 '<button id="profile" class="profileBar"><span>'+(prefs.alias||'Elegir alias')+' · '+(prefs.team>=0?districts[prefs.team]:'Sin representación')+'</span>'+svg('next')+'</button>'+
 leagueSwitch('board',['Por mapa','Por provincia'],boardKind)+
 leagueSwitch('period',['Histórico','Mes','Semana'],boardPeriod)+
 leagueSwitch('measure',['Puntos','Habilidad'],boardKey)+
 (!boardKind?'<select id="boardMap" aria-label="Mapa del ranking">'+territoryOptions(boardMap,'Todos los mapas')+'</select>':'')+
 '<p>'+(boardKind?'Mejor marca de quien representa cada provincia, corra donde corra.':single?'Las cinco mejores carreras en este mapa.':'Mejor carrera en cada mapa. Elige uno para ver sus cinco primeras marcas.')+
 (boardKey?' Habilidad suma metros, 12 por fila, 6 por moneda, 35 por caja y 3 por cada fila de tu mejor racha. No aplica multiplicadores.':'')+
 ' × indica el nivel de salida.'+(boardPeriod?' Corte en UTC.':'')+'</p><div class="standings">'+(lines||'<p>Aún no hay carreras en este período.</p>')+'</div>'+btn('back','Volver'));
 if($('boardMap'))$('boardMap').onchange=e=>{boardMap=+e.target.value;showRanking()}
}
function showProfile(){
 openCard('profile','Mi equipo',panelClose()+'<p>Elige a quién representar, juegues donde juegues. Ambos campos son opcionales y se guardan aquí.</p>'+
 '<label>Alias de juego<input id="alias" type="text" autocomplete="off" spellcheck="false" autocapitalize="none" placeholder="Sin alias" maxlength="16"></label>'+
 '<label>Provincia representada<select id="province">'+territoryOptions(prefs.team,'Sin representación')+'</select></label>'+
 '<p id="aliasMessage" role="status">Usa un apodo de 2 a 16 letras, números, espacios o guiones bajos. Evita los datos personales.</p>'+
 btn('saveAlias','Guardar',true)+btn('back','Cancelar'));
 $('alias').value=prefs.alias
}
function competitionButton(id){
 if(id==='ranking'){reconcile();showRanking();return true}
 if(dialog==='ranking'){
  if(id==='profile'){showProfile();return true}
  if(/^board[01]$/.test(id))boardKind=+id.at(-1);
  else if(/^period[012]$/.test(id))boardPeriod=+id.at(-1);
  else if(/^measure[01]$/.test(id))boardKey=+id.at(-1);
  else return false;
  showRanking();return true
 }
 if(dialog==='profile'&&id==='saveAlias'){
  const input=$('alias').value.trim(),alias=aliasOf(input),team=+$('province').value;
  if(globalThis.dashAccount?.active&&input&&!/^[a-záéíóúüñ][a-záéíóúüñ0-9_]{2,15}$/iu.test(alias)){setText('aliasMessage','Con cuenta usa entre 3 y 16 caracteres, sin espacios. Empieza por una letra.');return true}
  if(input&&!alias){setText('aliasMessage','Prueba otro alias de 2 a 16 caracteres sin símbolos especiales.');return true}
  reconcile();
  const prev=[prefs.alias,prefs.team];
  prefs.alias=alias;prefs.team=validRegion(team)?team:-1;
  if(storePrefs(true))showRanking();
  else{[prefs.alias,prefs.team]=prev;setText('aliasMessage','No se pudo guardar en este navegador.')}
  return true
 }
 return false
}
