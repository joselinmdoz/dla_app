'use strict';
function showForecast(root,api,defaults,fail){
 const card=(title,c='')=>{
  const a=document.createElement('article');a.className='card '+c;
  const h=document.createElement('h2');h.textContent=title;a.append(h);root.append(a);return a
 };
 const put=(p,t,s,c='')=>{const n=document.createElement(t);n.className=c;n.textContent=s;p.append(n);return n};
 const fmt=(n,d=2)=>n.toLocaleString('es-DO',{maximumFractionDigits:d});
 const usd=n=>'$'+n.toLocaleString('es-DO',{minimumFractionDigits:2,maximumFractionDigits:2}),clock=n=>n==null?'Sin ingreso':n>=60?fmt(n/60,1)+' h':fmt(n,1)+' min';
 const fields=[
 ['Actividad',['players','Jugadores'],['runs','Partidas por persona'],['seconds','Segundos por partida'],['boxes','Cajas abiertas por partida'],['coins','Monedas de pista por partida'],['tier','Nivel de mejora de cajas']],
 ['Límites y uso',['budget','Presupuesto · USD'],['max','Máximo de cupones'],['per','Máximo por persona'],['redeem','Tasa de canje · %']]
 ];
 const intro=card('Compara antes de decidir','modelIntro');
 put(intro,'p','Elige dos escenarios. Los cálculos son privados y no cambian las campañas ni emiten premios.');
 const form=put(root,'form','','modelForm');
 const editor=put(form,'article','','card');
 const inputs={a:{},b:{}};
 for(const [title,...lines] of fields){
  const titleRow=put(editor,'div','','modelRow modelHead');
  put(titleRow,'h3',title);put(titleRow,'b','A');put(titleRow,'b','B');
  for(const [key,label] of lines){
   const row=put(editor,'div','','modelRow');
   put(row,'span',label);
   for(const k of ['a','b']){
    const input=put(row,'input','');
    input.type='number';input.required=true;input.step=['seconds','boxes','coins','redeem'].includes(key)?'0.01':'1';
    input.min=['players','runs','seconds'].includes(key)?'1':'0';
    if(key==='redeem')input.max='100';if(key==='tier')input.max='5';
    input.id='model-'+k+'-'+key;input.setAttribute('aria-label',label+' '+k.toUpperCase());
    input.value=key==='runs'&&k==='b'?10:defaults[key];
    inputs[k][key]=input
   }
  }
 }
 put(editor,'p','La distribución es fija. El simulador supone que todas las categorías participan antes de aplicar los topes.');
 const buttons=put(editor,'div','','actions');
 const copy=put(buttons,'button','Copiar A en B','alt');copy.type='button';
 const go=put(buttons,'button','Comparar');go.id='model-compare';go.type='submit';
 const result=put(form,'article','','card modelOut');result.setAttribute('aria-live','polite');
 function metrics(rows){
  for(const [name,fn] of rows){
   const line=put(result,'div','','modelRow');
   put(line,'span',name);put(line,'b',fn('a'));put(line,'b',fn('b'))
  }
 }
 function table(title){
  const h=put(result,'div','','modelRow modelHead');put(h,'h3',title);put(h,'b','A');put(h,'b','B')
 }
 function draw(m){
  result.replaceChildren();put(result,'h2','Proyección de la temporada');
  table('Volumen');
  metrics([['Partidas',k=>fmt(m[k].games)],['Cajas',k=>fmt(m[k].n)],['Prob. de monedas · %',k=>fmt(m[k].coinW/1000,3)],['Monedas totales',k=>fmt(m[k].virtual,0)],['Prob. de fichas · %',k=>fmt(m[k].ticketWeight/1000,3)],['Fichas totales',k=>fmt(m[k].tickets,1)],['Cupones esperados',k=>fmt(m[k].count,3)]]);
  put(result,'h3','Valor nominal y límite de emisión','modelHead');
  const max=Math.max(...['a','b'].flatMap(k=>[m[k].risk95,m[k].ceiling]),1);
  for(const id of ['a','b']){
   const row=put(result,'div','','modelBars');
   for(const [prop,label] of [['expected','Media'],['risk95','Cota al 95 %'],['ceiling','Tope']]){
    put(row,'span',id.toUpperCase()+' · '+label);
    const meter=put(row,'progress','',prop);meter.max=max;meter.value=m[id][prop];
    put(row,'b',usd(m[id][prop]))
   }
  }
  table('Presupuesto');
  metrics([['Desviación típica',k=>usd(m[k].sigma)],['Canje previsto',k=>usd(m[k].redeemed)],['Límite de unidades',k=>fmt(m[k].cap)],['Riesgo frente al tope',k=>m[k].expected>m[k].ceiling?'Media superior':m[k].risk95>m[k].ceiling?'Revisar':'Dentro']]);
  table('Cupones esperados · '+m.a.version);
  metrics(m.a.categories.map((x,i)=>['$'+x.face+' · '+x.box+' · '+fmt(100*x.chance,3)+' %',k=>fmt(m[k].categories[i].units,3)]));
  table('Tiempo de juego');
  metrics([['Primer lote de fichas',k=>clock(m[k].firstPack)],...m.a.upgrade.map((u,i)=>['Nivel '+(i+1)+' · '+fmt(u.cost)+' monedas',k=>clock(m[k].upgrade[i].minutes)]),
   ['Taller completo',k=>clock(m[k].allUpgrades)],...m.a.skins.map((v,i)=>[v.rarity+' · '+fmt(v.cost)+' fichas',k=>clock(m[k].skins[i].minutes)])]);
  put(result,'p','La media, la cota de Cantelli al 95 % y el canje esperado suponen sorteos independientes antes de aplicar topes. Solo el límite de emisión es vinculante en una campaña configurada. Las cuotas por tamaño pueden reducirlo.');
  put(result,'p','Cada fila parte de cero. Las fichas corresponden a los diseños de V10. Las diez apariencias de Aventuras se compran con monedas. Las estimaciones excluyen el crédito antiguo y los duplicados. Los niveles del Taller se calculan por separado.')
 }
 const get=k=>Object.fromEntries(Object.entries(inputs[k]).map(([key,f])=>[key,f.valueAsNumber]));
 let seq=0;
 async function compare(){
  const id=++seq;go.disabled=true;
  const err=document.getElementById('error');err.hidden=true;err.textContent='';
  try{const r=await api('admin/simulate',{a:get('a'),b:get('b')});
   if(seq===id&&result.isConnected){draw(r);if(id>1&&innerWidth<980)result.scrollIntoView({block:'start'})}
  }catch(e){if(id===seq){result.replaceChildren();fail(e)}}
  finally{go.disabled=false}
 }
 function changed(){seq++;result.replaceChildren();put(result,'h3','Pulsa Comparar para actualizar las estimaciones.')}
 form.oninput=changed;
 copy.onclick=()=>{for(const key of Object.keys(inputs.a))inputs.b[key].value=inputs.a[key].value;changed()};
 form.onsubmit=e=>{e.preventDefault();compare()};compare()
}
