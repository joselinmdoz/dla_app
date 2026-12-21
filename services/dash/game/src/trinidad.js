'use strict';
// El intervalo toma como unidad el tramo de doce metros. Los dos pueblos
// comparten utilería móvil pero tienen edificios, patios y ritmos distintos.
function cubSector(num,lengths){
 const total=lengths.reduce((a,b)=>a+b,0);
 // Los pasos son coprimos con la cantidad de lugares de cada territorio.
 const count=lengths.length,steps=count===10?[1,3,7,9]:[1,3,5,7];
 const lap=Math.max(0,Math.floor(num/total)),step=lap?steps[(lap+(run?.scenery||0))%4]:1;
 let j=((num%total)+total)%total,id=(lap*3)%count;
 while(j>=lengths[id]){j-=lengths[id];id=(id+step)%count}
 return {id,j}
}
function cubSidewalk(g,kind){
 const lawn=kind===2,brick=kind===3,open=kind===1||kind===4;
 const c=lawn?0x87bc3f:brick?0xb46745:kind===4?0xcd8d62:0xd7a57a;
 box(g,c,11.34,-.554,0,23.12,1.372,13.53);
 // El borde exterior asienta en la costa incluso en una loma alta.
 box(g,0x976953,11.34,-6.376,0,22.898,10.899,13.432);
 if(!lawn){
  const a=brick?0xd08961:0xe0ac84,b=brick?0xc47854:0xe7b88d;
  for(let j=0;j<11;j++){
   const z=(j-5)*1.169,len=open?7.63:2.86;
   box(g,j%3?a:b,len*.5,.13,z,len,.025,1.16);
   box(g,j%3?0xcba081:0xf0cca4,.01,.059,z,.292,.205,1.16)
  }
  if(!brick)cubTile(g,.605,.155,kind+run.area);
  if(open)for(let x of [1.05,1.2,6.81])box(g,trim,x,.143,0,.089,.018,12.8)
 }else{
  box(g,0xc29953,1.16,.106,0,2.559,.077,13.49);
  for(let j=-3;j<=3;j++){
   const z=j*1.84;
   ball(g,j%2?0x77ad2f:0x6eae3a,3.15,.241,z,1.13,.373,1.34,6);
   for(let i=0;i<7;i++){
    const x=1.97+.21*sin(j+2*i),h=.12+.23*abs(sin(8*j+i)),a=.21*cos(i*5);
    mesh(g,grid(1,1,(u,t)=>[x+t*a,.122+h*t,z+.242*i-.726+(u-.5)*.109*(1-.99*t)]),[0x568b36,0xadcb33,0x97b823][i%3])
   }
  }
 }
 batch(g).castShadow=false
}
// Un conductor sentado, con sombrero de yarey o gorra, mira en el sentido +Z.
// Los brazos terminan en las riendas o en el manillar de cada vehículo.
function cubDriver(g,farmer,shirt,skin){
 const hair=0x442532;
 loft(g,shirt,[[0,.22,.154],[.17,.205,.14,.021],[.42,.24,.15,.059],[.52,.206,.14,.084],[.585,.11,.092,.091]],10);
 ball(g,hair,0,.797,.081,.238,.249,.222,9);
 ball(g,skin,0,.745,.129,.223,.231,.209,10);
 ball(g,skin,0,.73,.329,.05,.045,.045,7);
 for(let s of sides){
  ball(g,skin,s*.21,.737,.145,.049,.075,.062,7);
  ball(g,ink,s*.084,.777,.32,.021,.03,.02,6);
  cubPanel(g,0x372227,s*.09,.829,.322,.072,.016,s*.11);
  cubPanel(g,ivory,s*.084+.005,.786,.341,.011,.014);
  cubPanel(g,0x964933,s*.026,.672,.333,.054,.013,s*.216);
  cubPanel(g,ivory,s*.077,.494,.22,.109,.044,s*.573);
  const A=[s*.189,.456,.064],B=[s*.294,.257,.216],C=[s*.265,.276,.492];
  rod(g,shirt,A,B,.099,.075);rod(g,skin,B,C,.069,.052);ball(g,skin,...C,.078,.077,.087,6)
 }
 if(farmer){
  cyl(g,0xf6c574,0,.944,.109,.211,.32,.204,9);
  cyl(g,0xc36639,0,.923,.109,.282,.302,.059,9);
  ball(g,0xffdb8c,0,.878,.11,.436,.047,.422,10)
 }else{
  ball(g,0x275374,0,.924,.1,.248,.14,.242,10);
  ball(g,0xf04435,0,.889,.304,.207,.043,.167,8)
 }
 batch(g)
}
function cubBirds(q,s,z,chicken=false){
 for(let i=0;i<2;i++){
  const o=prop(q.g,'hBird'+(chicken?0:1),g=>habanaBird(g,chicken),s*(5.29+.48*i),.158,z+i*.63,PI*.43*s,chicken?.87:.8);
  q.events.push({kind:chicken?'gallina':'paloma',o,s,i,z,shade:o.children.find(p=>p.isMesh),body:o.getObjectByName('cuerpo'),wings:o.children.filter(k=>k.name==='ala'),legs:o.children.filter(k=>k.name==='paso')})
 }
}
function cubStreetEvent(e,dist,t){
 const {o,s,i}=e;
 if(e.kind==='walk'){
  const phase=t+.739*e.id,rate=.647+.04*(e.id%3),wave=ease(clamp((21+.53*e.id-dist)/12));
  const stride=.402*sin(phase*6.17)*abs(cos(phase*rate))*(1-wave);
  o.position.z=e.z+1.19*(1-wave)*sin(phase*rate);
  o.position.y=.155-.74*(1-cos(stride));
  o.rotation.y=-s*mix((1-clamp(cos(phase*rate)*3,-1,1))*1.57,1.314,wave);
  e.arm.rotation.z=-(2.166+.376*sin(phase*9.31))*wave;
  e.arm.rotation.x=stride*.759-.313*wave;
  e.other.rotation.x=-stride*.759;
  e.head.rotation.y=-.31*s*wave;
  e.head.rotation.z=.11*wave*cos(phase*5);
  for(const leg of e.legs)leg.rotation.x=stride*Math.sign(leg.position.x);
  return
 }
 const lift=ease(clamp((22-dist+i*1.87)/18)),fly=e.kind==='paloma';
 const phase=t+i*1.93,step=sin(phase*9),soar=fly?lift:0,beat=sin(phase*15.48-.57*soar);
 o.position.set(s*(5.28+.542*i+lift*.31),.154+(fly?5.37*lift+.078*beat*lift:.027*abs(step)),e.z+.65*i-.554*sin(phase)+(fly?-lift*4:0));
 o.rotation.y=fly&&lift>.1?PI+s*.26:s*1.57+.97*cos(phase*1.9);
 if(e.shade)e.shade.visible=soar<.014;
 e.body.rotation.x=fly?-.33*lift+.13*beat*soar:.72*max(0,sin(phase*5));
 for(const k of e.wings)k.rotation.z=Math.sign(k.position.x)*(fly?mix(-.71,1.17*beat,min(1,6*lift)):-.86+.08*step);
 for(const k of e.legs)k.rotation.x=mix(step*Math.sign(k.position.x)*.55,1.26,min(1,6*soar))
}
const triZones=['Plaza Mayor','Calle de los Candiles','Barrio de la Cruz','Camino de los Ingenios','Manaca Iznaga','Lomas del Escambray','Los Alfareros','Plazuela del Jigüe','Riberas del Yayabo','Sancti Spíritus'];
const triLength=[8,9,7,9,7,9,7,7,7,9];
function zonaTrinidad(d){return triZones[cubSector(Math.floor(d/12),triLength).id]}
// Tejadillo de teja criolla. El ala frontal alterna canal y cobija y deja
// visibles los canes de madera. La pendiente posterior tiene menor detalle.
function triTeja(g,w,y,z=0){
 const h=1.396;
 for(const s of sides)box(g,s>0?0xb74327:0xa44b2b,0,y+h*.5,z-2.77+s*1.88,w,.195,4.042).rotation.x=.348*s;
 box(g,0xf18146,0,y+h+.06,z-2.77,w+.08,.223,.273);
 const n=Math.floor(w/.347);
 for(let j=0;j<=n;j++){
  const x=(j/n-.5)*(w-.17);
  rod(g,[0xe66336,0xc94b28,0xee7646,0xd55a2d][j%4],[x,y+h+.076,z-2.78],[x,y+.03,z+1.079],.094,.118,5);
  if(j%3===1)box(g,0x784025,x,y-.124,z+.47,.129,.171,.906)
 }
 for(let s of sides)mesh(g,grid(1,1,(u,v)=>[s*(w*.5-.099),y+h*v,z-2.77+(u-.5)*6.541*(1-v)]),0xc5683b);
}
function triCasa(g,id){
 const r=seed(153541*id+77),palace=id>=12,portal=id>=8&&id<12;
 const c=[0xffc446,0x069eb2,0xf26b51,0x82c648,0xdb5770,0x6abfc8,0xee913d,0x119d85][id%8];
 const door=[0x59352b,0x145765,0x7a3429,0x0e6a66,0x1a5883][(id*3)%5];
 const h=3.826+r()*.438+(id%3===2?.483:0),top=h+(palace?3.439:0),w=12.12;
 box(g,c,0,top*.5-.5,-3.15,w,top+1,6.34);
 box(g,door,0,.235,.04,w,.456,.123);box(g,trim,0,.509,.04,w,.095,.141);
 box(g,trim,0,top-.216,.111,w,.176,.31);
 triTeja(g,w+.281,top);
 const center=[-4.432,-1.483,1.483,4.432],where=id%4;
 for(let j=0;j<4;j++){
  const x=center[j],entrance=j===where;
  if(entrance){
   arch(g,x,.01,.089,2.187,2.32,ivory,door);
   for(let i=-3;i<=3;i++){
    const a=i*.429;
    rod(g,trim,[x,2.342,.255],[x+.91*sin(a),2.342+.91*cos(a),.255],.033,.033,4)
   }
   for(let s of sides){
    box(g,0x261e2b,x+s*.421,1.271,.205,.794,2.012,.089);
    for(let k=0;k<2;k++)box(g,door,x+s*.421,.786+k*.971,.255,.66,.831,.092);
    ball(g,gold,x+s*.143,1.243,.341,.065,.06,.052,6)
   }
   box(g,trim,x,.177,.292,2.23,.212,.626)
  }else{
   box(g,ivory,x,1.833,.066,1.987,2.62,.129);
   box(g,0x123852,x,1.821,.143,1.727,2.312,.071);
   for(let s of sides)box(g,door,x+s*.558,1.848,.212,.512,2.211,.104);
   for(let i=-3;i<=3;i++)box(g,ivory,x+i*.244,1.835,.408,.052,2.415,.064);
   for(let a of [.77,2.54,2.794])box(g,ivory,x,a,.393,1.797,.074,.092);
   for(let a of [.593,3.086])box(g,trim,x,a,.259,2.144,.142,.529)
  }
  if(palace){
   box(g,trim,x,h+1.39,.098,1.988,2.677,.165);
   box(g,0x174e5c,x,h+1.412,.198,1.738,2.421,.108);
   for(let s of sides)box(g,door,x+s*.887,h+1.422,.264,.344,2.466,.14);
   box(g,trim,x,h+2.819,.191,2.145,.112,.443)
  }
 }
 if(portal||palace){
  const up=palace?h:3.216,deck=palace?1.21:1.49;
  box(g,portal?0xb33b23:trim,0,up,deck*.59,w,.214,deck*1.324);
  for(let j=-2;j<=2;j++){
   const x=j*2.891;
   cyl(g,ivory,x,up*.5,deck,.116,.149,up,8);
   for(let t of [.352,up-.271])box(g,trim,x,t,deck,.41,.387,.412)
  }
  if(palace){
   for(let j=-20;j<=20;j++)box(g,0x352433,j*.283,h+.511,deck,.038,.978,.056);
   for(let k of [.339,.989])box(g,0x352433,0,h+k,deck,w,.084,.082)
  }else for(let j=-15;j<=15;j++)box(g,0xec6c32,j*.397,3.314,1,.108,.15,2.069).rotation.x=.094
 }
 if(id%3===0)for(let j of [0,3])if(j!==where){
  box(g,wood,center[j],.729,.528,1.345,.28,.343);
  bouquet(g,center[j],.944,.522,r,id%2?0xff366d:0xffad18,7)
 }
 batch(g)
}
function triTorre(g,valley){
 const n=valley?7:3,body=valley?0xba5e34:0xffb419;
 for(let j=0;j<n;j++){
  const w=valley?5.294-j*.445:4.867-j*.684,y=j*(valley?3.1:4.111),h=valley?3.1:4.111;
  box(g,body,0,y+h*.5,-1,w,h,w);
  for(let k=0;k<(valley&&j<4?2:4);k++){
   const panel=group(g,0,y,-1);panel.rotation.y=k===1?-1.571:k===2?1.571:k===3?PI:0;
   for(let s of sides)box(panel,trim,s*(w*.5-.22),h*.5,w*.5,.339,h,.212);
   arch(panel,0,.221,w*.5+.021,min(w*.487,2.111),valley?1.489:2.207,ivory,0x3c3040);
   if(!valley&&j===1){
    cyl(panel,0xbd6931,0,1.647,w*.5+.183,.39,.604,.897,11);
    ball(panel,gold,0,1.121,w*.5+.173,.156,.202,.104,8)
   }
  }
  box(g,trim,0,y+h-.118,-1,w+.435,.316,w+.449);
  box(g,valley?0x994830:0xec8024,0,y+h-.398,-1,w+.172,.125,w+.164)
 }
 const y=n*(valley?3.1:4.111);
 if(valley)cyl(g,0x984931,0,y+1.351,-1,.067,2.191,2.768,8);
 else{
  ball(g,0xeca517,0,y,-1,1.728,1.511,1.728,12);
  for(const x of sides)for(const z of sides)cyl(g,ivory,x*1.623,y+.557,z*1.624-1,.028,.221,1.239,7);
  box(g,ink,0,y+1.982,-1,.138,1.621,.14);box(g,ink,0,y+2.269,-1,1.024,.129,.141)
 }
 batch(g,true)
}
function triCarreta(g,id){
 const coat=[0x9a4930,0xd8964c,0xe7ccb0][id],mane=0x392333,accent=id===1?0xcc4036:0x116f7c;
 const body=group(g,0,1.219,1.099);body.name='lomo';
 ball(body,coat,0,0,0,.391,.467,.889,12);
 ball(body,coat,0,.014,-.472,.428,.463,.452,10);
 ball(body,coat,0,.021,.51,.393,.481,.411,10);
 const neck=group(body,0,.232,.468);neck.name='cuello';
 loft(neck,coat,[[-.311,.34,.371,.099],[.104,.314,.317,.183],[.427,.223,.293,.304],[.771,.191,.242,.416],[.949,.095,.098,.497]],11);
 for(let j=0;j<6;j++)ball(neck,mane,0,.212+j*.129,-.099+j*.055,.156,.219,.143,7).rotation.x=.313;
 const head=group(neck,0,.756,.554);head.rotation.x=.647;
 ball(head,coat,0,.061,.094,.219,.245,.339,10);
 ball(head,coat,0,.029,.267,.177,.158,.325,10);
 ball(head,mane,0,.019,.539,.187,.151,.137,8);
 ball(head,trim,0,.212,.226,.083,.06,.247,7).rotation.x=.333;
 for(const s of sides){
  ball(head,0x26182a,s*.094,.063,.637,.04,.041,.044,6);
  ball(head,coat,s*.132,.308,-.142,.075,.199,.061,7).rotation.z=-s*.236;
  ball(head,ink,s*.183,.119,.184,.052,.063,.061,8);
  ball(head,ivory,s*.22,.135,.207,.022,.021,.025,7);
  rod(head,0x65341f,[s*.19,.226,.021],[s*.173,.056,.494],.024,.023,5);
  // Las riendas parten de cada puño y ascienden por fuera de la manta.
  rod(g,0x402531,[s*.265,1.498,-.199],[s*.379,1.441,.417],.021,.021,5);
  rod(g,0x402531,[s*.379,1.441,.417],[s*.391,1.596,1.853],.021,.021,5);
  const link=group(g,s*.391,1.596,1.853);link.name='rienda';
  rod(link,0x402531,[0,0,0],[0,0,1],.021,.021,5);batch(link)
 }
 ball(head,accent,0,.039,.428,.184,.158,.035,9);
 box(body,accent,0,.454,0,.659,.081,.667);box(body,gold,0,.493,.031,.678,.031,.091);
 for(const s of sides){
  box(body,accent,.396*s,.233,0,.056,.468,.689);
  rod(body,mane,[s*.404,.338,.413],[s*.407,-.347,.295],.053,.039,5)
 }
 batch(neck,true);batch(body);
 const tail=group(body,0,.248,-.802);tail.name='cola';
 loft(tail,mane,[[-.964,.03,.047,-.314],[-.717,.126,.13,-.277],[-.313,.099,.114,-.194],[.083,.122,.164,0]],7);
 batch(tail);
 for(const s of sides)for(const j of sides){
  const leg=group(g,s*.228,1.176,1.106+j*.573);leg.name='pata';
  const z=j===1?.038:-.191;
  rod(leg,coat,[0,.031,0],[0,-.538,z],.181,.079,8);
  ball(leg,coat,0,-.525,z,.094,.104,.115,7);batch(leg);
  const shin=group(leg,0,-.518,z);shin.name='caña';
  rod(shin,coat,[0,0,0],[0,-.531,-z*.68],.076,.053,7);
  cyl(shin,0xffe6c4,0,-.472,-z*.68,.066,.087,.149,7);
  cyl(shin,mane,0,-.594,-z*.68+.016,.085,.113,.133,7);batch(shin)
 }
 box(g,0x613427,0,.713,-1.347,1.582,.187,1.991);
 box(g,0xb5753b,0,.961,-.757,1.529,.477,.452);
 for(const s of sides){
  rod(g,0x6a402f,[s*.63,.656,-.452],[s*.498,1.129,1.228],.067,.052);
  for(let j=0;j<3;j++){
   box(g,j%2?0xbf7648:0xd79048,s*.752,.884+j*.152,-1.43,.122,.135,1.906);
   box(g,j%2?0xa05e3f:0xbf7648,0,.884+j*.152,-2.286,1.503,.133,.144)
  }
  for(let k of [-2.324,-1.339,-.524])box(g,0x693520,s*.808,1.037,k,.084,.643,.098);
  const wheel=group(g,s*.91,.63,-1.429);wheel.name='rueda';
  mesh(wheel,new T.TorusGeometry(.573,.063,5,18),mane).rotation.y=1.571;
  mesh(wheel,new T.TorusGeometry(.512,.059,5,18),0xc97239).rotation.y=1.571;
  for(let i=0;i<6;i++)box(wheel,0xab5434,0,0,0,.086,1.091,.059).rotation.x=i*PI/6;
  cyl(wheel,gold,0,0,0,.1,.134,.247,8).rotation.z=1.571;batch(wheel);
  for(let j=0;j<6;j++)rod(g,j%2?0x93aa36:0xc2ca4d,[s*.32,1.04,-1.174+j*.088],[s*.46,1.322+j*.117,-2.584],.062,.062,6);
  rod(g,0x23364f,[s*.128,1.208,-.694],[s*.147,1.123,-.246],.11,.094);
  rod(g,0x23364f,[s*.147,1.123,-.246],[s*.153,.722,-.272],.094,.073);
  ball(g,mane,s*.149,.702,-.218,.101,.059,.167,7)
 }
 cubDriver(group(g,0,1.222,-.691),true,accent,0xb66c44);
 contact(g,0,-1.307,3.081,2.934);contact(g,0,1.087,1.986,3.491);batch(g)
}
function triParterre(g){
 box(g,trim,0,.192,-.827,7.542,.371,1.801);
 box(g,0x549a35,0,.573,-.904,7.466,.402,1.569);
 for(let j=-3;j<=3;j++){
  ball(g,0x67b938,j*.991,.764,-.644,.673,.338,.761,7);
  ball(g,j%2?0xf63276:0xffffff,j*.997,.838,-.19,.326,.211,.282,6)
 }
 for(let j=-12;j<=12;j++){
  const x=j*.315;
  box(g,ivory,x,.623,.174,.049,1.126,.053);
  rod(g,ivory,[x-.152,.741,.171],[x,.972,.173],.027,.027,4);
  rod(g,ivory,[x+.152,.741,.171],[x,.972,.173],.027,.027,4)
 }
 for(let y of [.257,.716,1.088])box(g,ivory,0,y,.167,7.691,.057,.057);
 for(let s of sides){
  box(g,trim,s*3.919,.622,.061,.416,1.242,.441);
  cyl(g,ivory,s*3.919,1.426,.061,.25,.139,.434,8);
  ball(g,0x227a3a,s*3.919,1.716,.061,.328,.277,.358,7)
 }
 batch(g)
}
function triMonte(g,id){
 const r=seed(741+id*29);
 for(let i=0;i<6;i++){
  const x=12.4+r()*9,z=r()*15-7.5;
  ball(g,[0x5a9e3b,0x559c4a,0x32865a,0x6dab3e][i%4],x,-2.07,z,7.44,5.8+r()*5.1,7.198,8)
 }
 const cane=id%2===0;
 for(let j=0;j<29;j++){
  let x=5.1+1.091*r(),z=12.68*r()-6.31,h=1.044+2.871*r();
  if(cane){
   rod(g,0x8db828,[x,0,z],[x+.24,h,z],.08,.043,4);
   for(let s of sides)mesh(g,grid(4,1,(u,v)=>[x+.24-.889*u+.21*v,h-.35+.746*sin(2.546*u)-.357*u,z+s*(u*.57+v*.224)]),j%3?0x529828:0x7cbd23)
  }else ball(g,j%2?0x52b239:0x7bc334,x,.552,z,.842,.32+h*.196,.931,6)
 }
 for(let j=-3;j<=3;j++)box(g,wood,2.511,.511,j*1.98,.176,1.45,.176);
 for(let h of [.45,.986])box(g,0xd19154,2.523,h,0,.14,.181,12.43);
 batch(g).castShadow=false
}
function triCometa(g,id){
 const a=id?0xffba23:0x1aa6cc;
 for(let s of sides)for(let j of sides){
  mesh(g,grid(1,1,(u,v)=>[s*u*.766*(1-v),j*(j>0?.726:1.23)*v,.162*u]),s===j?a:0xf64047)
 }
 line(g,ivory,[[0,-1.203,0],[.333,-1.852,-.11],[.102,-2.619,.021],[.489,-3.224,0]],.018,7,4);
 for(let j=0;j<3;j++)box(g,j%2?0xff374f:a,.34-.184*(j%2),-1.843-j*.623,0,.426,.17,.059).rotation.z=j%2?-.477:.512;
 batch(g)
}
function triVasijas(g,id){
 const shade=id?0x30a592:0xf25c33;
 for(let s of sides)box(g,wood,s*1.263,1.066,0,.112,2.376,.107);
 for(let k=-4;k<=4;k++){
  box(g,k%2?ivory:shade,k*.341,2.327,0,.342,.127,1.443).rotation.x=.193;
  box(g,k%2?ivory:shade,k*.341,2.109,.677,.341,.268,.096)
 }
 box(g,0x86412b,0,.467,0,2.867,.959,1.153);
 box(g,trim,0,.938,0,3.027,.116,1.248);
 for(let j=-2;j<=2;j++){
  const h=1.387+.118*(j%2===0?1:0);
  const pot=loft(g,[0xce622f,0xf3c35e,0x349692][(j+id+2)%3],[[.966,.124,.117],[1.117,.235,.232],[1.251,.21,.207],[h-.072,.086,.086],[h,.134,.134]],8);
  pot.position.x=j*.527;
  cyl(g,0x83442b,j*.527,h-.027,0,.107,.087,.018,8);
  cyl(g,trim,j*.527,1.147,0,.234,.242,.051,8)
 }
 batch(g)
}
function triRodar(e,phase,dist){
 const s=e.s,o=e.o;
    const travel=5.39*clamp((46-dist)/58),stride=travel*5.88;
    o.position.z=s*(2.599-travel);
    e.neck.rotation.x=.15+.127*sin(2*stride);
    e.tail.rotation.z=.29*sin(4.2*phase);e.body.position.y=1.219+.033*cos(stride*2);
    const A=e.neck.rotation.x;
    for(const k of e.links){
     const dx=Math.sign(k.position.x)*(.175-.391);
     const dy=e.body.position.y+.232+.529*cos(A)-.919*sin(A)-k.position.y;
     const dz=e.body.position.z+.468+.529*sin(A)+.919*cos(A)-k.position.z;
     k.rotation.set(-Math.atan2(dy,sqrt(dx*dx+dz*dz)),Math.atan2(dx,dz),0,'YXZ');
     k.scale.z=sqrt(dx*dx+dy*dy+dz*dz)
    }
    for(const k of e.legs){
     let a=stride+(k.position.x<0?PI:0)+(k.position.z>1?1.59:0);
     k.rotation.x=.303*cos(a);k.children[1].rotation.x=.47*max(0,sin(a))
    }
    for(const k of e.wheels)k.rotation.x=travel/.628
}
function c6Carreta(q,s,k,x){
 const o=prop(q.g,'triCarro'+k%3,m=>triCarreta(m,k%3),s*x,.158,0,s>0?PI:0,.923);
 q.events.push({kind:'carreta',o,s,far:56,legs:o.children.filter(k=>k.name==='pata'),links:o.children.filter(k=>k.name==='rienda'),wheels:o.children.filter(k=>k.name==='rueda'),tail:o.getObjectByName('cola'),neck:o.getObjectByName('cuello'),body:o.getObjectByName('lomo')})
}
function makeTrinidad(num){
 const g=group(track),{id,j}=cubSector(num,triLength),r=seed(num*5953+319+(num>4?run.scenery:0));
 const q={g,fronds:[],walkers:[],cars:[],vessels:[],events:[],zone:id};
 for(let s of sides){
  if(id>=8){triRiberas(q,num,s,j);continue}
  const rot=-s*PI/2,rt=s>0,park=id===0||id===7,campo=id===3||id===5||id===4;
  const lawn=campo&&(id!==4||!rt||j<1||j>5);
  const tower=id===0&&j===2&&rt||id===4&&j===3&&rt;
  const kind=lawn?2:park||tower?1:0;
  const walk=prop(g,'triPiso'+kind,m=>cubSidewalk(m,kind),s*4.559/sqrt(1+direction(num*12)**2));walk.scale.x=s;
  const variant=(abs(num)*5+(rt?2:7)+Math.floor(3*r()))%8;
  const stall=id===6&&j%3===(rt?0:1);
  if(tower){
   prop(g,'triTorre'+id,m=>triTorre(m,id===4),s*10.411,.147,-.61,rot*.606);
   prop(g,'triCasa'+(8+variant%4),m=>triCasa(m,8+variant%4),s*15.21,0,.45,rot);
  }else if(lawn){
   const land=(variant%2)*2+(id===5?1:0);
   prop(g,'triMonte'+land,m=>triMonte(m,land),s*4.5).scale.x=s;
   if(j%3===(rt?1:0)){
    prop(g,'triCasa'+(8+variant%4),m=>triCasa(m,8+variant%4),s*10.67,0,.87,rot*.919,.801)
   }
  }else{
   const balcony=id===0||id===7&&j%2||id===1&&j%4===(rt?0:2);
   const gallery=id===4||id===6||id===2&&j%3===(rt?1:2);
   const villa=balcony?12+variant%4:gallery?8+variant%4:variant;
   const front=park?13.7:balcony||gallery?8.696:7.23+r()*.491;
   prop(g,'triCasa'+villa,m=>triCasa(m,villa),s*front,0,0,rot);
   if(park){
    if(!(j%3))prop(g,'triBanco',habanaBench,s*7.884,.132,1.765,rot);
    else prop(g,'triPlaza',triParterre,s*7.102,.131,.12,rot);
   }else if(stall){
    prop(g,'triAlfar'+variant%2,m=>triVasijas(m,variant%2),s*6.221,.15,-1.176,rot*.872,.952)
   }else if(id===2&&gallery){
    prop(g,'hTree'+variant%2,m=>coralTree(m,variant%2),s*6.085,.143,1.41,rot,.816)
   }
  }
  const driver=(campo&&j%4===1||id===0&&j===1||id===2&&j===4)&&(rt===(num%2===0));
  if(driver){
   const o=prop(g,'triCarro'+variant%3,m=>triCarreta(m,variant%3),s*(lawn?5.567:6.112),.158,0,rt?PI:0,lawn?.942:.877);
   q.events.push({kind:'carreta',o,s,legs:o.children.filter(k=>k.name==='pata'),links:o.children.filter(k=>k.name==='rienda'),wheels:o.children.filter(k=>k.name==='rueda'),tail:o.getObjectByName('cola'),neck:o.getObjectByName('cuello'),body:o.getObjectByName('lomo')})
  }else if(!tower){
   if(stall)habanaActor(q,variant%6,s,s*5.541,1.276);
   else if(j%5===(rt?2:3))cubBirds(q,s,-1.05,lawn||id===2);
   else if(!campo&&r()>.282)habanaActor(q,variant%6,s,s*(park?5.653:5.349),.21);
   if(!campo&&!park&&j%3===(rt?2:1))prop(g,'hCycle'+variant%2,m=>habanaCycle(m,variant%2),s*6.107,.141,3.515,rot+.113).rotation.x=.101;
   if(!campo&&id!==6&&j%2===(rt?1:0))prop(g,'triFlor',habanaSprouts,s*5.716,.147,4.433,rot,.87)
  }
  if(!tower&&(campo||park)){
   const x=campo?8.117:9.09;
   if((j+Number(rt))%3===0)prop(g,'hTree'+variant%3,m=>coralTree(m,variant%3),s*x,.12,3.382,rot,campo?1.289:.927);
   else if(campo||id===0)q.fronds.push(palm(g,s*x,3.768,.98+r()*.39,rot))
  }
  if(park&&j%2!==(rt?1:0)||!campo&&!driver&&j%3===0)lamp(g,s*5.139,-4.844,.889)
 }
 if(!((j+1)%5)){
  const o=prop(g,'triCometa'+id%2,m=>triCometa(m,id%2),0,7,-.13);
  q.events.push({kind:'cometa',o,s:id%2?1:-1})
 }
 return q
}
function animateTrinidad(d,t,quality){
 for(const [n,q] of segments){
  const dist=n*12-d,phase=t+n*1.617;
  for(const e of q.events){
   const {kind,o,s}=e;
   o.visible=dist<(kind==='cometa'?75:kind==='carreta'?51:[24,31,42][quality]);if(!o.visible)continue;
   if(kind==='cometa'){
    o.position.set(s*(3.2+1.747*sin(phase)),8.647+.631*cos(t*1.877),1.39*sin(t*2));
    o.rotation.set(.262*cos(phase),s*.318,.455*sin(t*2+phase))
   }else if(kind==='carreta'){
    triRodar(e,phase,dist)
   }else cubStreetEvent(e,dist,phase)
  }
 }
}


// La calzada corre junto a los cinco ojos de ladrillo. Los arcos están
// abiertos de lado a lado para ver el río a través de ellos.
function triYayabo(g,k){
 for(let t of sides){
  box(g,0xc67f49,5.63*t,-1.328,0,.896,6.986,2.47);
  box(g,0xd89553,5.63*t,1.75,0,1.27,1.815,3.64);
  if(k!==1){
   box(g,0xe8af64,5.63*t,3.18,0,1.47,1.152,3.578);
   box(g,trim,5.63*t,3.73,0,1.68,.224,3.616)
  }
 }
 const height=k===1?4.116:3.745,top=4.066;
 for(let i=0;i<19;i++){
  const a0=PI*i/19,a1=a0+PI/19;
  mesh(g,grid(1,1,(u,v)=>{
   const a=mix(a0,a1,u);return [5.32*cos(a),mix(-1.032+height*sin(a),top,v),1.61]
  }),i%2?0xbf7146:0xc77a43);
  mesh(g,grid(1,1,(u,v)=>{
   const a=mix(a0,a1,u);return [5.32*cos(a),-1.032+height*sin(a),3.2*v-1.6]
  }),0x91412a);
  mesh(g,grid(1,1,(u,v)=>{
   const a=mix(a0,a1,u);return [(5.32+v*.462)*cos(a),-1.032+(height+v*.46)*sin(a),1.63]
  }),i%2?0xf4be74:0xffd994)
 }
 box(g,0xe6a35c,0,4.218,0,12.788,.56,3.482);
 box(g,trim,0,4.605,0,12.792,.229,3.583);
 for(let i=-3;i<=3;i++)box(g,0xe7b06a,1.746*i,4.958,1.404,.404,.733,.409);
 box(g,trim,0,5.281,1.404,12.72,.157,.484)
}
function triRiberas(q,num,s,j){
 const g=q.g,rot=-s*PI/2,origin=s*4.58/sqrt(1+direction(num*12)**2);
 if(q.zone===8&&s>0){
  c6Object(g,'orilla',5,c6Orilla,origin);
  if(j>0&&j<6)c6Object(g,'yayabo',j===3?1:0,triYayabo,13.18,0,0,rot);
  if(j%2===0)lamp(g,5.27,.754,.821)
 }else{
  prop(g,'triPiso1',o=>cubSidewalk(o,1),origin).scale.x=s;
  const k=(j+(s>0?2:0))%4;
  if(q.zone===9&&s<0&&j===3)c6Object(g,'iglesia',0,c6Kits.iglesia.build,-10.69,0,0,rot*.71);
  else if(j%3===2)c6Object(g,'portico',k,c6Kits.portico.build,s*11.45,0,0,rot);
  else prop(g,'triCasa'+(12+k),o=>triCasa(o,12+k),s*12.47,0,0,rot);
  if(j%2)q.fronds.push(palm(g,s*6.98,3.27,1.14));
  else prop(g,'triBanco',habanaBench,s*7.468,.134,2.13,rot);
  if(j%3!==1)habanaActor(q,k,s,5.55*s,-.99)
 }
}
