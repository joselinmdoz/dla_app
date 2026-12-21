'use strict';
// Vestuario desmontable. Los tres nodos siguen las articulaciones originales.
// Ninguna transformación de La Jefa se escribe aquí.
const trajesBruja=new WeakMap();
function vestirBruja(boss){
 if(trajesBruja.has(boss))return trajesBruja.get(boss);
 const {head,chest}=boss;
 const hat=group(head),vest=group(chest),cape=group(chest,0,.782,-.145);
 const satin=0x211e30,felt=0x171621,lining=0x593028,leather=0x4c2820;
 const trim=0xeaa243,shine=0xffd992,shadow=0x904c24;
 const n=mobileDevice?32:44;
 function stars(parent,place,scale=1){
  // Estrella bordada de cuatro puntas, adaptada a cada superficie.
  mesh(parent,grid(8,1,(u,t,i)=>{
   const r=i%2?.34:1;
   return place(scale*.68*t*r*sin(u*TAU),scale*t*r*cos(u*TAU))
  }),shine)
 }
 // Las secciones de la copa envuelven los rizos, incluso cuando el moño rebota.
 // La última parte se curva hacia un lado sobre su propio eje.
 const rings=[
  [.424,.348,.403,-.075,0,0],[.502,.37,.414,-.084,0,0],
  [.638,.374,.399,-.124,0,0],[.743,.387,.376,-.164,0,0],
  [.792,.38,.364,-.178,0,0],[.824,.368,.36,-.184,0,0],
  [.846,.36,.358,-.184,0,0],[.911,.318,.328,-.18,0,0],
  [.997,.256,.276,-.173,.001,.04],[1.078,.202,.224,-.172,.007,.089],
  [1.138,.173,.185,-.172,.019,.17],[1.189,.141,.152,-.165,.033,.346],
  [1.247,.118,.124,-.16,.064,.58],[1.302,.097,.098,-.152,.122,.872],
  [1.347,.078,.081,-.131,.201,1.17],[1.367,.054,.059,-.104,.285,1.517],
  [1.365,.032,.031,-.075,.352,1.908],[1.329,.001,.001,-.055,.418,2.2]
 ];
 function cone(u,j){
  const [y,w,r,z,x,d]=rings[j],a=TAU*u,k=sin(a);
  const p=.012*cos(3*a+.95*j)*sin(PI*j/(rings.length-1));
  return [x+(w+p)*k*cos(d),y+(j?0:.058*max(0,cos(a)))-(w+p)*k*sin(d)+.009*sin(2*a)*sin(PI*j/17),z+(r+p)*cos(a)]
 }
 // Afinar el arco de la punta sin densificar todo el sombrero.
 mesh(hat,grid(n,24,(u,t,i,j)=>{
  if(j<=10)return cone(u,j);
  const h=5+j*.5,k=Math.floor(h);
  if(h===k)return cone(u,k);
  const a=cone(u,k-1),b=cone(u,k),c=cone(u,k+1),d=cone(u,min(k+2,17));
  return b.map((v,i)=>(9*(v+c[i])-a[i]-d[i])/16)
 }),satin);
 // Ala continua, forrada y pespunteada, con el borde levantado sobre los ojos.
 function brim(u,t,h){
  const a=TAU*u,s=sin(a),c=cos(a);
  const up=.078*c+.054*sin(2*a-.5)-.052*s+.023*cos(3*a+.1);
  return [(.291+.358*t)*s,.458+.04*c-.024*sin(PI*t)+up*t*t+h,-.072+(.351+.25*t)*c]
 }
 for(const [c,a,b,h,k,steps] of [
  [felt,0,1,0,0,5],[trim,1,1,0,-.018,1],[shine,1,.962,-.018,-.018,1],
  [lining,.962,0,-.018,-.018,5],[shadow,.935,.96,.002,.002,1]
 ])mesh(hat,grid(n,steps,(u,t)=>brim(u,mix(a,b,t),mix(h,k,t))),c);
 // Cinta de cuero cruzada y medallón corporativo.
 function band(a,t,d=0){
  const s=sin(a),c=cos(a);
  return [(.391+.004*t+d)*s,.51+.05*c+.154*t+.013*sin(a*2+t),-.092-.046*t+(.426-.014*t+d)*c]
 }
 for(const [y,h,c] of [[0,.084,trim],[.084,.91,leather],[.91,1,trim]]){
  mesh(hat,grid(n,2,(u,t)=>band(TAU*u,mix(y,h,t))),c)
 }
 for(const s of [-1,1]){
  for(const [x,y,r] of [[.49,.52,.049],[.77,.4,.025],[2.61,.57,.037]]){
   stars(hat,(u,t)=>band(s*x+u/.39,y+t/.154,.005),r)
  }
 }
 ball(hat,felt,0,.676,.303,.113,.113,.024,16).rotation.x=-.376;
 const mark=badge(hat,0,.686,.329,.101,emblem);mark.rotation.x=-.376;
 stars(hat,(x,y)=>band(PI+x/.39,.5+y/.154,.005),.059);
 // Corpiño ceñido al patrón del polo y fajín que no toca las piernas al sentarse.
 const panels=[[.14,.259,.193,0],[.195,.259,.198,.009],[.25,.241,.178,.004],
  [.33,.234,.177,.004],[.398,.249,.19,.006],[.49,.284,.214,.016]];
 function seam(a,t,d=0){
  const s=sin(a),c=cos(a),f=max(0,c);
  const y=.176+.023*s*s+t*(.274-.048*s*s-.031*pow(f,15));
  const [w,r,z]=profile(panels,y);
  const p=x=>Math.sign(x)*pow(abs(x),.897);
  return [(w+d)*p(s),y,z+(r+d)*p(c)]
 }
 for(const [a,b,c] of [[0,.06,trim],[.06,.316,leather],[.316,.35,trim],[.35,.963,satin],[.963,1,trim]]){
  mesh(vest,grid(28,Math.ceil(8*(b-a)),(u,t)=>seam(u*TAU,mix(a,b,t))),c)
 }
 // Cuello vuelto sobre los hombros, del broche a la unión con la capa.
 const top=[[0,.002,.636,.208],[1,.064,.723,.17],[2,.093,.827,.134],
  [3,.12,.875,.08],[4,.149,.892,.005],[5,.14,.877,-.093],[6,.076,.856,-.135],[7,0,.856,-.145]];
 const hem=[[0,.002,.623,.218],[1,.072,.649,.207],[2,.116,.677,.193],
  [3,.182,.703,.17],[4,.24,.757,.09],[5,.235,.763,-.079],[6,.147,.72,-.15],[7,0,.714,-.174]];
 for(const s of [-1,1]){
  for(const a of [.43,.87])mesh(vest,grid(1,5,(u,t)=>seam(s*(a-.132*(1-t)+(u-.5)*.043),.35+.62*t,.004)),a>.8?shadow:trim);
  function collar(u,t){
   const [x,y,z]=profile(top,u*7),[a,b,c]=profile(hem,u*7);
   const lift=.018*sin(PI*t)*sin(PI*u);
   return [s*(mix(x,a,t)+lift),mix(y,b,t)+.55*lift,mix(z,c,t)+lift*cos(PI*u)]
  }
  mesh(vest,grid(22,5,collar),satin);
  for(const edge of [0,1])line(vest,edge?trim:shadow,Array.from({length:23},(_,i)=>collar(i/22,edge)),edge?.007:.004,24,4);
  line(vest,trim,[[s*.039,.391,.191],[-s*.041,.361,.187],[s*.041,.329,.181],[-s*.041,.298,.185],[s*.039,.273,.188]],.004,12,4);
 }
 ball(vest,trim,0,.632,.224,.034,.04,.013,10);
 ball(vest,0xcb5530,0,.632,.233,.023,.027,.012,10);
 // La capa nace en los hombros. El forro dorado asoma en las vueltas del bajo.
 function fold(x,t,d=0){
  const s=x*x,k=sin(x*PI*3+.8*t),flute=cos(PI*x*3-.73*t);
  const width=.178+.12*sin(PI*t*.86)+.224*t*t;
  return [width*x+.018*k*t,-.05*s-t*(.995-.12*s+.027*flute*t),
    .102*s-.088*sin(PI*t*.71)-.045*t+(flute*.041+.022*k)*t-.008+d]
 }
 for(const [a,b,c,d] of [[0,.923,satin,0],[.923,.937,shadow,0],[.937,.974,trim,0],[.974,1,shine,0],[.64,1,lining,.006]]){
  mesh(cape,grid(28,Math.ceil((b-a)*11),(u,t)=>fold(2*u-1,mix(a,b,t),d)),c)
 }
 for(const s of [-1,1]){
  mesh(cape,grid(1,11,(u,t)=>fold(s*(.969+.031*u),t,-.004)),trim);
  stars(cape,(u,t)=>fold(s*.47+u/.39,.62+t,-.013),.044)
 }
 // Creciente con remate bordado en la espalda.
 mesh(cape,grid(2,18,(u,t)=>{
  const a=PI*(.121+1.758*t),x=sin(a)*(.119-u*.022),y=cos(a)*.119+.066*u*sin(PI*t);
  return fold(x/.37,.454+y,-.012)
 }),trim);
 stars(cape,(u,t)=>fold(u/.36,.49+t,-.016),.064);
 stars(cape,(u,t)=>fold(u/.38,.705+t,-.016),.061);
 const coat=batch(cape);
 batch(hat);batch(vest);
 for(const part of [hat,vest,cape])part.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=false});
 // Onda de amplitud creciente hacia el dobladillo. La fijación nunca se mueve.
 const attr=coat.geometry.attributes.position;
 attr.setUsage(T.DynamicDrawUsage);
 // Descomponer la onda una vez. En carrera sólo se calculan dos funciones
 // trigonométricas para toda la prenda y se reutiliza el buffer de posiciones.
 const wave=attr.array.slice();
 for(let i=0;i<wave.length;i+=3){
  const k=max(0,-wave[i+1]-.16),angle=5*wave[i]-4*k;
  wave[i]=k*k*cos(angle);
  wave[i+1]=k*k*sin(angle)
 }
 function pose(t,flight,lean,boost){
  if(!cape.visible)return;
  const phase=t*5.45,s=sin(phase),c=cos(phase),amp=.026+.055*flight;
  cape.rotation.set(.15+flight*(.60+.095*boost)+.047*s,.16*lean,.09*lean);
  for(let i=0;i<wave.length;i+=3)attr.array[i+2]=wave[i+2]+amp*(s*wave[i]+c*wave[i+1]);
  attr.needsUpdate=true
 }
 function visible(on){hat.visible=vest.visible=cape.visible=on}
 visible(false);
 const suit={visible,pose};
 trajesBruja.set(boss,suit);
 return suit
}
