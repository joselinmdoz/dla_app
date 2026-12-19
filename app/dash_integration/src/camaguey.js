'use strict';
// La vía de carrera conserva sus tres carriles. Las calles laterales, atrios y
// esquinas en chaflán crean el trazado quebrado fuera de la franja jugable.
const cmgZones=['Plaza del Carmen','Callejón de la Soledad','Patios de barro','Plaza del Gallo','Calle Maceo','Parque Agramonte','San Juan de Dios','Los talleres'];
const cmgLength=[7,9,8,7,9,7,8,6];
function zonaCamaguey(d){return cmgZones[cubSector(Math.floor(d/12),cmgLength).id]}
// Perfil de alfarería, con vientre de barro bruñido, boca hueca, resalte
// interior y dos cordones bajo el cuello. El agua queda dentro del borde.
function cmgTinajon(g,id){
 const clay=[0xc15330,0xb04525,0xeb7d40,0x98482e][id],edge=[0x9b3823,0x833928,0xc34a29,0x6d3020][id];
 const belly=id===3?.792:.938;
 const rows=[[-.018,.281],[.054,.453],[.211,.667],[.499,belly*.944],[.821,belly],[1.102,belly*.91],[1.338,.664],[1.485,.467],[1.559,.429],[1.611,.474],[1.661,.467],[1.675,.382],[1.579,.364],[1.436,.439],[1.351,.566]];
 loft(g,clay,rows.map(([y,r])=>[y,r,r]),mobileDevice?14:19);
 for(const [y,r,b] of [[1.211,mix(belly*.91,.664,.46),edge],[1.244,mix(belly*.91,.664,.60),0xef965e],[1.487,.474,edge],[1.608,.476,0xff9057]])cyl(g,b,0,y,0,r-.009,r+.029,.035,15);
 if(id!==0){
  const rise=id===2?.063:.037;
  for(const d of [-.017,.017])mesh(g,grid(56,1,(u,v)=>{
   const a=u*TAU,y=.905+rise*sin(a*7)+d+.016*v;
   const r=belly*(1-.09*(y-.821)/.281)+.008;
   return [sin(a)*r,y,cos(a)*r]
  }),d<0?edge:0xf4ac69)
 }
 cyl(g,0x462727,0,1.396,0,.539,.54,.029,16);
 if(id!==3){
  cyl(g,0x287887,0,1.413,0,.506,.506,.011,15);
  ball(g,0x66c8d0,.152,1.424,.181,.196,.012,.058,7);
  ball(g,0xbceeeb,.279,1.426,.083,.116,.011,.02,6)
 }
 batch(g);contact(g,0,0,2.79,2.29)
}
function cmgJar(g,id,x,z,k=1){
 return prop(g,'cmgBarro'+id,m=>cmgTinajon(m,id),x,.154,z,0,k)
}
function cmgPatio(g,id){
 const color=[0xf9b34d,0xeea85a,0xf9d498,0xffcf80][id];
 box(g,0xeac69f,0,.025,-2.089,12.07,.201,4.835);
 box(g,color,0,1.748,-4.145,12.06,4.613,.376);
 for(const s of sides){
  box(g,color,s*5.912,1.649,-1.986,.298,4.183,4.68);
  arch(g,s*3.27,.148,-3.902,2.294,1.931,trim,0x215458);
  for(let j=-2;j<=2;j++)box(g,wood,s*3.27+j*.346,1.199,-3.718,.087,2.128,.101)
 }
 for(let j=-2;j<=2;j++){
  const x=j*2.936;
  cyl(g,0x762f22,x,1.779,.113,.139,.172,3.624,8);
  box(g,ivory,x,.433,.113,.494,.859,.49);
  box(g,0x6d3229,x,3.368,.117,.508,.477,.335);
  if(j===2)continue;
  for(let s of sides)box(g,0x844432,x+1.468+.99*s,3.097,.132,1.424,.177,.188).rotation.z=s*.727
 }
 box(g,wood,0,3.63,.298,12.318,.243,.565);
 box(g,0xa54129,0,4.147,-1.925,12.387,.236,5.759).rotation.x=.227;
 for(let k=-15;k<=15;k++)box(g,k%2?0xc3532a:0xe57d46,k*.391,4.269,-1.934,.16,.128,5.772).rotation.x=.227;
 // Canal de madera que descarga en la tinaja del patio.
 box(g,0x65301f,0,3.55,.973,.215,.157,1.779).rotation.x=.096;
 box(g,0x673c30,0,2.899,1.774,.192,1.188,.158);
 batch(g)
}
function cmgWindow(g,x,y,door,iron,high=false){
 const w=high?1.671:1.482,h=high?2.55:2.082;
 box(g,trim,x,y,.132,w+.426,h+.41,.276);
 box(g,0x21313d,x,y,.294,w,h,.126);
 for(let s of sides)box(g,door,x+s*w*.32,y,.357,w*.316,h-.081,.107);
 for(let j=-2;j<=2;j++)box(g,iron,x+j*w*.211,y,.54,.065,h+.1,.074);
 for(let d of [-.499,.253,.428])box(g,iron,x,y+h*d,.546,w+.179,.097,.113);
 for(let s of sides)box(g,ivory,x,y+s*(h*.5+.147),.35,w+.554,.174,.719);
 box(g,door,x,y+h*.5+.355,.45,w+.68,.147,.822)
}
// Fachadas de gran altura con balcones cerrados de cuarterones. Las esquinas
// más bajas se abren hacia pequeñas bocacalles, con puestos y toldos de lona.
function cmgCasa(g,id){
 const wall=[0xe07c45,0xf6b257,0xe97f50,0xfadcab,0xd44836,0xeec595,0x628f9d,0xc66c37][id%8];
 const door=[0x256769,0x195560,0x6d392a,0x983e2e,0x204948][id%5],dark=0x5b3124;
 const high=id>=8,shop=id>=14,pair=id%3===0,h=high?7.82+id%2*.688:4.833+.237*(id%4);
 box(g,wall,0,h*.5-.612,-2.712,12.074,h+1.221,5.444);
 box(g,dark,0,.278,.018,12.08,.592,.168);
 for(let y of [.627,h-.485,h-.256,h])box(g,y===h-.256?0xb5592e:trim,0,y,.099,12.16,.141,.381);
 for(let s of sides){
  const x=5.782*s;
  if(high)for(let j=0;j<11;j++)box(g,trim,x,.284+j*.713,.086,.51,.676,.236);
  else box(g,0xffdea3,x,h*.5,.125,.322,h,.286)
 }
 const portal=pair?0:((id%2?1:-1)*3.938);
 for(let j=-1;j<=1;j++){
  const x=j*3.938;
  if(x===portal){
   arch(g,x,0,.177,2.975,2.811,trim,door);
   for(let s of sides){
    for(let k=0;k<3;k++){
     box(g,dark,x+s*.657,.632+k*.875,.273,1.236,.834,.205);
     box(g,door,x+s*.657,.632+k*.875,.387,1.078,.661,.115)
    }
    ball(g,0xd28e42,x+s*.144,1.29,.486,.055,.069,.066,6);
    box(g,ivory,x+s*1.547,1.433,.179,.266,2.82,.491)
   }
   for(let k=-3;k<=3;k++)rod(g,dark,[x,2.792,.299],[x+1.263*sin(k*.448),2.793+1.26*cos(k*.448),.298],.046,.046,4);
   box(g,dark,x,2.817,.377,2.624,.139,.21);
   box(g,trim,x,.184,.307,3.104,.173,.945)
  }else cmgWindow(g,x,2.08,door,dark);
  if(high)cmgWindow(g,x,5.971,door,dark,true)
 }
 if(high){
  const x=portal*.49,y=4.524;
  box(g,dark,x,y,1.028,6.753,.358,2.192);
  box(g,0x84452b,x,y+2.76,1.028,6.937,.213,2.384).rotation.x=.156;
  for(let i=-3;i<=3;i++){
   const dx=x+i*1.063;
   box(g,dark,dx,y+1.341,1.928,.132,2.671,.166);
   if(i%2!==0)box(g,wood,dx,y-.416,1.009,.21,1.798,.252).rotation.x=.951;
   if(i!==3)for(let j=0;j<3;j++)box(g,door,dx+.526,y+1.978+j*.218,1.926,.992,.181,.108).rotation.x=-.294
  }
  for(let s of sides){
   box(g,dark,x+s*3.183,y+.587,.974,.176,1.064,2.004);
   box(g,door,x+s*3.183,y+1.913,1.033,.144,1.011,1.924)
  }
  for(let dy of [.243,1.114,1.889])box(g,dark,x,y+dy,1.93,6.526,.124,.203);
  for(let j=-14;j<=14;j++)box(g,door,x+j*.226,y+.622,1.941,.073,.862,.101);
  for(let j=-6;j<=6;j++)box(g,trim,j*.95,h+.278,.035,.224,.491,.298);
  box(g,trim,0,h+.552,.079,12.241,.178,.482);
 }else{
  box(g,0xab4626,0,h+.265,-2.504,12.243,.236,6.451).rotation.x=.123;
  for(let j=-12;j<=12;j++)box(g,dark,j*.481,h-.158,.437,.103,.143,.934)
 }
 if(shop){
  const x=portal<=0?2.051:-2.051;
  for(let j=-6;j<=6;j++){
   const c=j%2?ivory:id%2?0x047e80:0xbf4932;
   box(g,c,x+j*.52,3.271,1.15,.52,.125,2.609).rotation.x=.306;
   box(g,c,x+j*.52,2.747,2.362,.52,.333,.127)
  }
 }
 batch(g)
}
function cmgCarmen(g,twins){
 const body=twins?0xe78c42:0xba5a36,w=twins?6.68:7.36,h=twins?8.513:7.1;
 box(g,body,0,h*.5-.48,-3.388,w,h+.964,6.811);
 // Hastial ondulado, rematado con una cornisa que sigue el perfil barroco.
 const crown=x=>h+.367+1.208*cos(PI*x/6.788)**2+.712*cos(PI*x/3.38);
 mesh(g,grid(28,1,(u,v)=>{const x=(u-.5)*w;return [x,mix(h-.838,crown(x)+.124,v),.032]}),body);
 for(let dy of [.04,-.211])mesh(g,grid(28,1,(u,v)=>{
  let x=(u-.5)*w;
  return [x,crown(x)+dy+v*.18,.172]
 }),ivory);
 for(let y of [.55,5.795,6.024])box(g,trim,0,y,.157,w+.19,.158,.436);
 arch(g,0,.062,.231,3.738,3.483,trim,0x612f26);
 for(let s of sides){
  box(g,ivory,s*2.558,3.279,.153,.367,6.556,.558);
  for(let y of [1.247,2.814])box(g,wood,s*.819,y,.368,1.339,1.367,.225);
  box(g,trim,s*2.497,5.587,.433,.625,.357,.235)
 }
 cyl(g,trim,0,7.388,.124,1.085,1.085,.335,18).rotation.x=1.571;
 cyl(g,0x255569,0,7.388,.313,.799,.799,.198,18).rotation.x=1.571;
 for(let j=0;j<4;j++)box(g,ivory,0,7.388,.422,.064,1.656,.059).rotation.z=j*.785;
 for(let s of twins?sides:[1]){
  const x=s*(w*.5+1.348),ht=twins?10.113:12.193;
  box(g,body,x,ht*.5-.215,-1.251,3.207,ht+.646,3.907);
  for(let i of sides)box(g,trim,x+i*1.262,ht*.5,.718,.237,ht,.276);
  for(let y of [.74,5.647,6.008,ht-.359,ht])box(g,trim,x,y,-1.25,3.682,.222,4.353);
  for(let y of [1.48,ht-3.312])arch(g,x,y,.816,1.817,1.809,ivory,0x43303a);
  for(let side of sides){
   let a=group(g,x,0,-1.25);a.rotation.y=side*PI/2;
   arch(a,0,ht-3.313,1.694,1.824,1.914,trim,0x43303a)
  }
  if(!twins){
   cyl(g,ivory,x,7.364,.763,.922,.922,.236,15).rotation.x=1.571;
   box(g,ink,x+.139,7.634,.919,.077,.763,.085).rotation.z=-.594;
   box(g,ink,x-.186,7.494,.924,.533,.091,.093).rotation.z=-.387
  }
  cyl(g,0xc06532,x,ht+.692,-1.249,1.382,1.553,1.33,8);
  cyl(g,ivory,x,ht+1.352,-1.249,1.509,1.509,.179,8);
  if(twins)ball(g,0xc66932,x,ht+1.361,-1.247,1.372,1.727,1.361,12);
  else cyl(g,0x587366,x,ht+2.573,-1.249,.14,1.553,2.608,8);
  for(let a of sides)for(let b of sides)cyl(g,ivory,x+a*1.433,ht+.589,-1.25+b*1.696,.062,.205,1.162,6);
  const y=ht+(twins?3.613:4.412);
  box(g,ink,x,y,-1.25,.127,1.626,.125);box(g,ink,x,y+.163,-1.25,.773,.139,.14)
 }
 if(!twins)for(let j=0;j<3;j++){
  let x=-4.925-j*2.26;
  box(g,body,x,2.449,-2.202,2.277,5.398,4.538);
  arch(g,x,.041,.074,2.191,2.838,trim,0x753e30)
 }
 for(let j=0;j<3;j++)box(g,0xf2d5a5,0,.138+j*.133,1.116-j*.389,7.289-j*.341,.16,1.006);
 batch(g,true)
}
function cmgBicitaxi(g,id){
 const red=[0xd63d39,0x168b98,0x2a75bb][id],metal=0x52657a;
 for(let x of [-.68,.68,0]){
  const z=x?-.709:.942;
  const wheel=group(g,x,.412,z);wheel.name='rueda';
  for(const [rad,r,c] of [[.371,.042,ink],[.328,.019,0xc9d4da]])mesh(wheel,new T.TorusGeometry(rad,r,5,17),c).rotation.y=1.571;
  for(let j=0;j<7;j++)box(wheel,metal,0,0,0,.021,.664,.018).rotation.x=j*PI/7;
  cyl(wheel,metal,0,0,0,.061,.061,.188,8).rotation.z=PI/2;batch(wheel)
 }
 box(g,metal,0,.414,-.71,1.454,.123,.116);
 box(g,red,0,.553,-.719,1.202,.206,1.028);
 box(g,0x793429,0,.743,-.916,1.185,.179,.489);
 box(g,red,0,1.011,-1.171,1.226,.816,.105);
 for(let s of sides){
  for(let z of [-1.159,-.268])rod(g,metal,[s*.643,.679,z],[s*.692,1.946,z],.035,.034,5);
  box(g,red,s*.617,.796,-.724,.077,.504,1.021);
  box(g,0xee643f,s*.474,.754,-1.255,.183,.152,.088);
  rod(g,red,[s*.543,.434,-.713],[0,.382,.283],.047,.048,6)
 }
 // La capota termina detrás del sillín y deja espacio para la gorra.
 for(let j=-4;j<=4;j++){
  const y=2.061-.009*j*j,c=j%2?ivory:red;
  box(g,c,j*.171,y,-.812,.176,.071,1.219).rotation.z=-j*.104;
  for(const z of [-.209,-1.401]){
   box(g,c,j*.171,y-.069,z,.174,.162,.048);
   ball(g,c,j*.171,y-.144,z,.087,.072,.024,6)
  }
 }
 box(g,metal,0,.642,-1.247,1.329,.057,.081);
 box(g,0xffdf86,0,.955,-1.242,.519,.246,.045);
 for(let j=-2;j<=2;j++)box(g,ink,j*.081,.961,-1.269,.04,.128,.018);
 for(let s of sides)rod(g,metal,[s*.619,1.051,-1.18],[s*.611,1.051,-.231],.033,.033,6);
 for(const [a,b] of [[[-.086,.962],[.265,.414]],[[.265,.414],[.647,1.027]],[[.647,1.027],[-.086,.962]],[[.647,1.027],[.942,.412]],[[.647,1.027],[.432,1.339]]])rod(g,red,[0,a[1],a[0]],[0,b[1],b[0]],.052,.045,6);
 box(g,metal,0,1.346,.438,.696,.055,.059);
 ball(g,ink,0,1.044,-.054,.163,.053,.174,7);
 cubDriver(group(g,0,1.106,-.054),false,id?0xff992b:0x139da4,id===1?0x8e4936:0xb36745);
 cyl(g,metal,0,.405,.24,.103,.103,.151,9).rotation.z=PI*.5;
 const crank=group(g,0,.405,.24);crank.name='bielas';
 for(let s of sides){
  box(crank,metal,s*.085,0,-s*.088,.027,.031,.176);
  box(crank,metal,s*.114,0,-s*.176,.081,.034,.034);
  const leg=group(g,.122*s,1.102,-.079);leg.name='pedal';
  rod(leg,0x1d3556,[0,0,0],[0,-.466,0],.116,.081,7);
  ball(leg,0x1d3556,0,-.466,0,.088,.099,.095,7);
  const shin=group(leg,0,-.466,0);shin.name='caña';
  rod(shin,0x355574,[0,0,0],[0,-.441,0],.082,.061,7);
  const foot=group(shin,0,-.461,0);foot.name='pie';
  ball(foot,0x562e29,0,0,.056,.092,.084,.184,7);
  box(foot,ivory,0,-.063,.073,.151,.051,.292);
  box(foot,ink,0,-.121,.071,.226,.059,.128);
  batch(foot);batch(shin);batch(leg)
 }
 batch(crank);contact(g,0,0,2.763,3.816);batch(g)
}
function cmgBrass(g){
 const c=0x35715f,d=0x275744;
 cyl(g,0xbe9164,0,.191,0,.847,.948,.372,12);
 cyl(g,trim,0,.387,0,.871,.871,.092,12);
 loft(g,c,[[.389,.551,.379],[.782,.419,.347],[1.121,.379,.346],[1.618,.274,.261],[1.992,.355,.237],[2.105,.158,.189]],9);
 ball(g,d,0,2.384,0,.293,.352,.289,9);
 ball(g,c,0,2.331,.081,.283,.341,.298,10);
 ball(g,c,0,2.324,.348,.085,.064,.079,7);
 cyl(g,d,0,2.639,0,.36,.51,.082,11);
 cyl(g,c,0,2.733,0,.18,.318,.282,10);
 for(let s of sides){
  rod(g,c,[s*.249,1.993,0],[s*.47,1.609,.267],.123,.089,7);
  rod(g,c,[s*.47,1.609,.267],[s*.297,1.752,.598],.089,.062,6)
 }
 box(g,d,0,1.594,.561,.914,.199,.592);
 for(let j=-1;j<=1;j++)ball(g,c,j*.268,1.777,.566,.172,.16,.198,7);
 batch(g)
}
function cmgArte(g,id){
 const ink=0x503327;
 for(let s of sides)box(g,ink,.538*s,.787,.051,.083,1.821,.076).rotation.z=.276*s;
 box(g,ink,0,1.011,-.121,.136,2.078,.119).rotation.x=.25;
 box(g,ink,0,.651,.147,1.774,.123,.296);
 box(g,trim,0,1.442,.115,1.54,1.496,.086);
 box(g,id%2?0x359cba:0xe27540,0,1.431,.177,1.345,1.312,.052);
 cyl(g,0xffda6b,.292,1.751,.213,.208,.206,.051,12).rotation.x=1.57;
 if(id===2){
  for(let s of sides){
   ball(g,0x236870,s*.302,1.157,.239,.38,.243,.033,7);
   rod(g,ink,[s*.29,.871,.25],[s*.22,1.623,.25],.021,.042,5);
   for(let i=0;i<5;i++)ball(g,0x317952,s*.211+.149*cos(i*1.256),1.624+.142*sin(i*1.256),.259,.212,.081,.049,6).rotation.z=i*1.257
  }
 }else if(id===3){
  ball(g,0xd76f3a,0,1.278,.275,.464,.472,.038,9);
  box(g,0x9c462e,0,1.712,.293,.497,.089,.048);
  ball(g,0xffc778,-.205,1.447,.313,.073,.133,.022,6)
 }else for(let j=-1;j<=1;j++){
  const h=1.188-j*.158;
  box(g,[0xc43e43,0xffdf98,0x15737f][j+1],j*.437,.891+(h-.791)*.5,.223,.439,h-.781,.066);
  box(g,ink,j*.437,h+.061,.248,.443,.069,.084);
  box(g,0x633324,j*.44,.899,.272,.15,.238,.063)
 }
 batch(g)
}
function cmgFarol(g){
 const metal=0x35303c;
 cyl(g,metal,0,1.951,0,.048,.126,3.962,8);
 cyl(g,metal,0,.324,0,.18,.259,.667,7);
 for(let k of [-1,0,1]){
  let x=k*.48,y=k?3.491:4.054;
  if(k)rod(g,metal,[0,2.874,0],[x,y-.262,0],.056,.052,6);
  cyl(g,metal,x,y-.301,0,.193,.077,.163,7);
  cyl(g,0xffdf8a,x,y,0,.242,.18,.423,6);
  cyl(g,metal,x,y+.311,0,.047,.305,.228,7)
 }
 batch(g)
}
function cmgEntrada(g,id){
 const a=id%2?0x219893:0xb23536;
 for(let s of sides){
  box(g,0xf6cf9c,s*3.846,1.475,0,.472,3.118,.433);
  box(g,trim,s*3.846,3.136,0,.684,.294,.696);
  cyl(g,trim,s*3.846,3.614,0,.264,.165,.719,8);
  for(let j=0;j<7;j++){
   const x=s*(2.16+j*.229);
   box(g,a,x,.921,.002,.104,1.629,.126);
   box(g,a,x,1.742,.006,.185,.185,.116).rotation.z=.78
  }
  for(let y of [.367,1.537])box(g,a,s*2.842,y,.021,1.509,.116,.173)
 }
 batch(g)
}
function cmgBanner(g,id){
 const c=[0xc33c36,0xf1952f,0x179d99,0xffd391];
 box(g,0x3e3342,0,3.626,.338,.074,.083,.734);
 for(let j=0;j<5;j++)box(g,c[(j+id)%4],0,3.366-j*.384,.451,.039,.398,.584);
 box(g,0xf7c260,0,1.544,.451,.049,.101,.636);
 batch(g)
}
// Haz de flores del flamboyán que cae hacia el patio. Un solo lote por
// evento y sin física de choque, aunque el camino se curve junto al árbol.
function cmgPetalos(g,id){
 const r=seed(285+id*8234);
 for(let i=0;i<17;i++){
  const c=id?(i%2?0xff4050:0xff9936):(i%3?0xff3871:0xff92cc);
  const a=mesh(g,grid(4,2,(u,t)=>[u*.24,.106*sin(u*PI),.191*sin(u*PI)*(t-.5)]),c,r()*2.29-1.23,r()*2.481-1.233,r()*3.592-1.821);
  a.rotation.set(r()*3,r()*3,r()*3)
 }
 batch(g).castShadow=false
}
function makeCamaguey(num){
 const g=group(track),r=seed(8257*num+442+(num>3?run.scenery:0)),{id,j}=cubSector(num,cmgLength);
 const q={g,fronds:[],walkers:[],cars:[],vessels:[],events:[],zone:id};
 for(let s of sides){
  const rt=s>0,rot=-s*1.571,variant=(abs(num)*7+(rt?5:2)+Math.floor(r()*4))%8;
  const church=id===0&&j===2&&!rt||id===3&&j===3&&rt;
  const plaza=id===0||id===3||id===5,patio=id===2||id===6&&j%2===Number(rt),gallery=id===7;
  const alley=!plaza&&!patio&&(j%4===2*Number(rt)||gallery&&j%2);
  const kind=plaza||patio||alley?4:3;
  const walk=prop(g,'cmgSuelo'+kind,m=>cubSidewalk(m,kind),s*4.532/sqrt(1+direction(num*12)**2));walk.scale.x=s;
  if(church)prop(g,'cmgIglesia'+id,m=>cmgCarmen(m,id===0),s*10.115,.144,-1.561,rot*.626);
  else if(patio){
   prop(g,'cmgPatio'+variant%4,m=>cmgPatio(m,variant%4),s*10.117,.017,0,rot);
   prop(g,'cmgPuerta'+variant%2,m=>cmgEntrada(m,variant%2),s*6.918,.163,0,rot);
   cmgJar(g,variant%4,s*8.329,0,1.248);
   if(j%3!==Number(rt))prop(g,'hTree'+variant%3,m=>coralTree(m,variant%3),s*8.422,.123,-4.551,rot,.983);
  }else{
   const plan=gallery||id===4&&variant%2?14+variant%3:id===1||id===4||id===5?8+variant%6:id===0?variant:variant+3;
   const front=alley?17.198:plaza?13.233:plan>=8?8.013+r()*.363:6.836+r()*.567;
   const angle=rot+(alley?.185:plaza?.053:.069)*sin(num*1.79+s);
   prop(g,'cmgCasa'+plan,m=>cmgCasa(m,plan),s*front,0,0,angle);
   if(alley){
    for(const k of sides){
     const cliff=(variant+(k>0?3:0))%8;
     const wall=prop(g,'cmgCasa'+cliff,m=>cmgCasa(m,cliff),s*11.74,0,k*4.289,rot+s*k*1.189);
     wall.scale.x=.767;
    }
   }else if(!plaza&&j%2)prop(g,'cmgPendon'+variant%4,m=>cmgBanner(m,variant%4),s*(front-.366),.185,3.891,angle);
   if(plaza){
    if(id===0&&!rt&&j===1||id===5&&j%3===Number(rt))prop(g,'cmgBronce',cmgBrass,s*7.77,.14,.363,rot*.812);
    else if(j%3===1||id===5)prop(g,'triBanco',habanaBench,s*7.951,.131,1.057,rot);
    if(j%3!==1||id===5)prop(g,'hTree'+variant%3,m=>coralTree(m,variant%3),s*9.71,.096,3.274,rot,id===5?1.316:.96);
    if(id===5&&j%3===1)q.fronds.push(palm(g,s*10.682,-3.483,1.244,rot))
   }
  }
  const driver=!patio&&!church&&(j===1||j===5)&&(rt===(id%2===0));
  if(driver){
   const o=prop(g,'cmgTaxi'+variant%3,m=>cmgBicitaxi(m,variant%3),s*5.788,.149,0,rt?PI:0,1.023);
   const legs=o.children.filter(a=>a.name==='pedal');
   q.events.push({kind:'bicitaxi',o,s,legs,crank:o.getObjectByName('bielas'),wheels:o.children.filter(a=>a.name==='rueda'),shins:legs.map(a=>a.getObjectByName('caña')),feet:legs.map(a=>a.getObjectByName('pie'))})
  }else if(!church){
   if(gallery&&j%3===Number(rt)){
     const o=prop(g,'cmgTorno'+variant%2,m=>cmgTorno(m,variant%2),s*6.6,.156,-.449,rot*.751,1.239);
     q.events.push({kind:'torno',o,plato:o.getObjectByName('torno'),pieza:o.getObjectByName('arcilla'),torso:o.getObjectByName('torso'),brazos:o.children.filter(o=>o.name==='manos')})
    }else if(gallery||id===4&&alley){
    const art=(variant+Number(rt))%4,pair=(art+1)%4;
    prop(g,'cmgArte'+art,m=>cmgArte(m,art),s*6.014,.15,2.184,rot*.551);
    if(variant%2)prop(g,'cmgArte'+pair,m=>cmgArte(m,pair),s*6.149,.15,-1.85,rot*.529,.732)
   }else if(patio&&j%2===Number(rt)||plaza&&j%3!==2||!plaza&&!patio&&j%4===Number(rt)){
    const x=s*(plaza?6.21:5.874),k=plaza||patio?1.082:.846;
    cmgJar(g,variant%4,x,3.213,k);
    if(patio||plaza&&j%2===0)cmgJar(g,(variant+1)%4,x+s*.318,1.648,.602)
   }else if(variant%2)prop(g,'hCycle'+variant%2,m=>habanaCycle(m,variant%2),s*6.032,.134,3.075,rot+.161);
   if(j%5===(rt?3:2))cubBirds(q,s,-1.387);
   else if(r()>.322)habanaActor(q,variant%6,s,s*5.304,-.28);
   if(j%2===Number(rt))prop(g,'cmgFarol',cmgFarol,s*5.317,.141,-4.171);
   if(patio||id===5)prop(g,'triFlor',habanaSprouts,s*6.389,.161,-2.528,rot,.811)
  }
  if((patio||id===5)&&j%3===(rt?2:1)&&variant%3!==2){
   const o=prop(g,'cmgPetalo'+variant%2,m=>cmgPetalos(m,variant%2),s*7.862,4.074,-3.761);
   q.events.push({kind:'petalos',o,s})
  }
 }
 return q
}
function animateCamaguey(d,t,quality){
 for(let [n,q] of segments){
  const dist=n*12-d;
  for(let e of q.events){
   const {o,kind,s}=e;
   o.visible=dist<(kind==='bicitaxi'?48:[24,31,42][quality]);
   if(!o.visible)continue;
   if(kind==='torno'){
    const a=t*2.18+n;
    e.plato.rotation.y=t*8;
    e.pieza.scale.y=.99+.173*sin(a);e.torso.rotation.x=.044*cos(a);
    for(const arm of e.brazos)arm.rotation.x=-.079*sin(a);
    continue
   }
   if(kind==='petalos'){
    const k=ease(clamp((32-dist)/38)),a=1.28*t+2.877*n;
    o.position.set(s*(7.789-1.492*k+.881*sin(a)),5.151-4.917*k,2.044*k-3.799);
    o.rotation.y=a*.869;o.scale.y=.939-.868*k;
    continue
   }
   if(kind!=='bicitaxi'){cubStreetEvent(e,dist,t+n*1.165);continue}
   const travel=6.981*clamp((45-dist)/59);
   o.position.z=s*(3.428-travel);
   for(let wheel of e.wheels)wheel.rotation.x=travel/.414;
   e.crank.rotation.x=-travel*2.373;
   // Cinemática inversa de dos huesos. Los pies siguen los pedales opuestos
   // sin alargar los muslos en el extremo inferior del círculo.
   for(let i=0;i<2;i++){
    const a=-e.crank.rotation.x+i*PI,dy=.576-.176*sin(a),dz=.248+.176*cos(a);
    const l=.466,h=.461,m=sqrt(dy*dy+dz*dz);
    const knee=Math.acos(clamp((l*l+h*h-m*m)/(2*l*h),-1,1));
    const hip=-Math.atan2(dz,dy)-Math.acos(clamp((m*m+l*l-h*h)/(2*m*l),-1,1));
    e.legs[i].rotation.x=hip;e.shins[i].rotation.x=PI-knee;e.feet[i].rotation.x=-hip-PI+knee
   }
  }
 }
}

// Torno de los talleres. El barro y el plato giran juntos. Las manos del
// artesano se acercan al borde a medida que la pared de la pieza sube.
function cmgTorno(g,k){
 const skin=k?0xb56a42:0xe59a61,shirt=k?0x1e928a:0x1688b5;
 const seat=group(g,0,0,-.313);
 cyl(seat,wood,0,.379,0,.346,.413,.661,9);
 for(let s of sides){
  rod(g,blue,[s*.141,.731,-.246],[s*.423,.633,.143],.132,.116);
  rod(g,blue,[s*.423,.633,.143],[s*.462,.128,.246],.113,.084);
  ball(g,0x643326,s*.462,.093,.374,.124,.103,.214,7)
 }
 cyl(g,wood,0,.34,.429,.188,.336,.602,10);
 box(g,shirt,0,.847,-.292,.455,.271,.351);
 batch(g,true);
 const torso=group(g,0,.804,-.295);torso.name='torso';
 loft(torso,shirt,[[0,.208,.147],[.252,.241,.153,.107],[.456,.277,.166,.156],[.544,.167,.131,.217]],11);
 const head=group(torso,0,.741,.319);head.rotation.x=.417;
 ball(head,skin,0,0,0,.238,.252,.222,10);
 ball(head,0x3a2733,0,.093,-.044,.239,.234,.218,10);
 ball(head,skin,0,-.017,.213,.039,.036,.047,7);
 for(let s of sides){
  ball(head,skin,s*.227,-.012,0,.047,.069,.052,7);
  ball(head,ink,s*.089,.039,.202,.019,.026,.022,6)
 }
 cyl(head,0xf1b34d,0,.192,0,.229,.287,.231,11);
 cyl(head,0xffce72,0,.141,.041,.413,.437,.053,12);
 batch(torso,true);
 const tray=group(g,0,.645,.427);tray.name='torno';
 cyl(tray,0xeab676,0,0,0,.458,.446,.114,14);
 for(let i=0;i<8;i++)box(tray,wood,.42*sin(i*PI/4),.051,.42*cos(i*PI/4),.041,.018,.045);
 const olla=group(tray,0,.051,0);olla.name='arcilla';
 loft(olla,0xd96b36,[[0,.122,.122],[.103,.214,.214],[.197,.227,.227],[.299,.147,.147],[.337,.175,.175],[.362,.131,.131],[.227,.101,.101]],12);
 cyl(olla,0x784137,0,.23,0,.1,.098,.021,10);
 batch(olla);batch(tray);
 for(let s of sides){
  const arm=group(g,s*.218,1.247,-.119);arm.name='manos';
  rod(arm,shirt,[0,0,0],[s*.104,-.181,.126],.111,.105);
  rod(arm,skin,[s*.104,-.181,.126],[s*.113,-.263,.192],.078,.074);
  rod(arm,skin,[s*.113,-.263,.192],[-s*.018,-.299,.512],.076,.054);
  ball(arm,skin,-s*.052,-.294,.518,.057,.076,.091,7);
  batch(arm)
 }
}
