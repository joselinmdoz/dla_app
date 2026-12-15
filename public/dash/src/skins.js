'use strict';
// El vestuario se monta directamente sobre las articulaciones originales. Las
// prendas base conservan su malla. Solo existe un conjunto de accesorios por héroe.
const wearSkin=(()=>{
 const current=[null,null],zones=new WeakMap();
 const butter=0xffdf8c,copper=0x94471b,umber=0x542718,leaf=0x16604c,azure=0x184ca8,
   cherry=0xdf1e3e,brass=0xf4a62e,indigo=0x101d42,sea=0x0c918d,cloud=0xfff5db,blue=0x279ed0;
 // chaqueta, manga, puño, ribete, pantalón, zapato, mochila, bolsillo, pañuelo, vivo.
 const looks=[
  null,
  [0xfff0cd,0xf6dfb6,0x93452d,0xbc7e44,0x314a72,0x6b3724,0x9e5125,0xc28039,0xbe1629,0xffe9c2],
  [0x174ab5,0xfff2df,0xbc1631,0xf2efe4,0x202958,0xd72838,0x163884,0xd82738,0xc61b3f,0xffedd6],
  [0x73331e,0x55211a,0x302538,0xfac369,0x2f3342,0x502619,0x563130,0x8c4926,0xd81b39,0xffd395],
  [0x12a99c,0x078286,0x053a47,0xffe086,0xecd7a8,0xf25643,0xdc9139,0xc54f28,0x008983,0xffeb9b],
  [0x282135,0x201932,0x181123,0xffb023,0x171325,0x22172e,0x2d2240,0x151125,0x17101f,0xffc340]
 ];
 const scout=[0,0,0,0,0,0,0x635b2e,0xb57532,0xcf4d19,0xffedba];
 const panels=new Map();
 for(const [j,colors] of [
   [0,[0x222127]],[1,[0x1e1d24,0x1d1c24]],[2,[0x101015,0x0c0c11,0x16151a]],
   [3,[0xffba4b,0xcc873c,0xd08e38,0xffb73e]],[4,[0x18171d,0x15141b,0x1b1a1f,0x222126,0x303036]],
   [5,[0x18171c,0x25232a]],[6,[0x292931]],[7,[0x1b1b21,0x0d0d14]],
   [8,[0x18181e,0x16141a,ink]],[9,[0x0e0e15,0x333137,0x222025]]
 ])for(const c of colors)panels.set(c,j);
 function fit(actor,id,owl){
  const {chest,arms,legs}=actor.parts;
  if(!zones.has(actor)){
   const dye=[],pack=chest.getObjectByName('mochila'),scarf=chest.getObjectByName('pañuelo');
   // Compilar una vez los tramos contiguos de tela recoloreable. No se guardan
   // copias del personaje ni se vuelve a leer la paleta de una skin anterior.
   function register(o){
    if(!o.isMesh||!(o.material===velvet||o.material===down))return;
    const at=o.geometry.attributes.color;if(!at)return;
    const runs=[],c=col(0),buf=at.array;
    for(let a=0,b;a<buf.length;a=b){
     b=a+3;
     while(b<buf.length&&buf[b]===buf[a]&&buf[b+1]===buf[a+1]&&buf[b+2]===buf[a+2])b+=3;
     const j=panels.get(c.fromArray(buf,a).getHex());
     if(j!==undefined)runs.push([a,b,j,c.clone()])
    }
    if(runs.length)dye.push({at,runs})
   }
   pack.traverse(register);scarf.traverse(register);
   if(!owl){
    chest.children.forEach(register);
    for(const {u} of arms)u.traverse(register);
    for(const {a} of legs)a.traverse(register)
   }
   zones.set(actor,dye)
  }
  const tones=id&&(owl&&id===2?scout:looks[id]).map(col);
  for(const {at,runs} of zones.get(actor)){
   for(const [a,b,j,original] of runs){
    const shade=id?tones[j]:original;
    for(let i=a;i<b;i+=3)shade.toArray(at.array,i)
   }
   at.needsUpdate=true
  }
 }
 function ellipse(g,c,w,d,y,r,dy=0,n=40){
  line(g,c,Array.from({length:21},(_,i)=>[w*sin(i*PI/10),y+dy*cos(i*PI/10),d*cos(i*PI/10)]),r,n,5)
 }
 function band(g,c,x,z,y,h,w=0){
  return loft(g,c,[[y,x-.014,z-.014],[y+.004,x,z],[y+h-.004,x-w,z-w],[y+h,x-w-.014,z-w-.014]],40)
 }
 function star(g,c,x,y,z,r,angle=0){
  mesh(g,grid(10,2,(u,t,i)=>{
   const a=u*TAU+angle,w=i%2?r*.456:r;
   return [t*w*sin(a),t*w*cos(a),r*.33*(1-t)]
  }),c,x,y,z)
 }
 function capBase(g,c,h=.367){
  const dome=[[0,.384,.373],[.053,.391,.38],[.144,.377,.359],[.254,.332,.31],[.32,.241,.225],[.36,.103,.108],[.371,.003,.003]];
  mesh(g,polish(g,dome.map(([y,w,d])=>[y*h/.371,w,d]),40,17),c);
  return dome
 }
 function brim(g,c,trim,w,d,y,k){
  const edge=(a,t,f=0)=>[(.368+(w-.368)*t)*sin(a),
   y+(.035*sin(a)*sin(a)-.009*cos(a)+.011*sin(3*a))*t*t+k*t+f,
   (.346+(d-.346)*t)*cos(a)];
  mesh(g,grid(56,5,(u,t)=>edge(u*TAU,t)),c);
  for(const [m,t] of [[trim,1],[c,.935]])
   line(g,m,Array.from({length:29},(_,i)=>edge(i*PI/14,t,.001)),t===1?.011:.004,56,6)
 }
 function straw(g,owl){
  const dome=[[0,.382,.366],[.046,.394,.37],[.182,.368,.34],[.267,.354,.324],[.325,.298,.287],[.328,.243,.216],[.281,.159,.132],[.267,.002,.003]];
  const n=mobileDevice?66:96;
  // Hendido de la copa, con dos pellizcos en los lados. Trenzas en la orilla.
  mesh(g,grid(n,dome.length-1,(u,t,i,j)=>{
   const [y,x,z]=dome[j],a=TAU*u;
   return [x*sin(a),y+.039*sin(a)**2*t*t,z*cos(a)-.047*bell((abs(sin(a))-.7)*5,(t-.58)*6)*max(0,cos(a))]
  }),0xffcf72);
  brim(g,0xf5c56a,0x9f572c,owl?.577:.647,owl?.562:.601,.032,-.004);
  for(let i=0;i<4;i++){
   const path=Array.from({length:41},(_,j)=>{
    const a=j*PI/20;
    return [((owl?.443:.503)+.04*i)*sin(a),.036+(.035*sin(a)**2-.009*cos(a)+.011*sin(3*a))*(.236+i*.21),((owl?.429:.474)+.039*i)*cos(a)]
   });
   line(g,i===3?0xc18136:0xffdc89,path,.0044,60,4)
  }
  for(let i=0;i<3;i++)ellipse(g,i%2?0xffea9c:0xcf872f,.376-i*.003,.347-i*.003,.153+.019*i,.004);
  band(g,0xac1524,.401,.386,.041,.093,.013);
  for(let i of sides)ellipse(g,cloud,.396-.004*i,.38-.004*i,.087+.034*i,.0045);
  badge(g,0,.104,.389,.059)
 }
 function rosette(g,x,y,z,r,s){
  // Flor de marpacífico. Un pliegue central, estambre y cálices alrededor.
  const flower=group(g,x,y,z);flower.rotation.y=s*.67;flower.rotation.z=-s*.318;
  for(let j=0;j<5;j++){
   const a=TAU*j/5;
   mesh(flower,grid(8,7,(u,t)=>{
    const h=(u-.5)*2,w=r*h*pow(sin(PI*t),.49)*(.23+.47*t);
    return [r*t*cos(a)-w*sin(a),r*t*sin(a)+w*cos(a),r*(.17*h*h+.19*sin(t*PI)+.12*t+.038*sin(13*u+4*t))]
   }),[0xe41946,0xff5e4e,0xfa294a,0xff4741,0xe91a38][j])
  }
  for(const h of sides){
   strand(flower,h>0?0x075347:0x53a157,[[0,0,0],[s*r*.62,h*.76*r,-.3*r],[s*r*1.08,h*r*1.25,-.43*r]],t=>.031*sin(t*PI),t=>.063*sin(t*PI),8,5)
  }
  line(flower,0xffb329,[[0,0,.01],[r*.06,r*.03,r*.47],[r*.17,r*.1,r*.64]],.009,7);
  ball(flower,0xffde58,r*.17,r*.1,r*.64,.021,.021,.021,8)
 }
 function goggles(g,tropical=false){
  const glass=tropical?0x064067:0x1c3242;
  for(let s of sides){
   const q=group(g,.158*s,.19,.347);q.rotation.set(-.274,.407*s,-.083*s);
   const w=tropical?.141:.135,h=tropical?.104:.129;
   ball(q,ink,0,0,.008,w+.018,h+.016,.055,16);
   ball(q,glass,0,0,.034,w,h,.051,18);
   for(let j=0;j<2;j++){
    const a=j?.935:1;
    line(q,j?butter:tropical?ivory:brass,Array.from({length:21},(_,i)=>[a*w*sin(i*PI/10),a*h*cos(i*PI/10),.05+j*.008]),j?.004:.014,32,7)
   }
   line(q,tropical?0x3bede8:0x9ae1fd,[[-.093,.002,.071],[-.061,.056,.072],[-.023,.072,.071]],.01,12,6);
   line(q,tropical?blue:0x445b73,[[.018,-.078,.07],[.055,-.064,.069],[.081,-.029,.071]],.005,10,5)
  }
  line(g,umber,[[-.056,.194,.42],[0,.203,.431],[.056,.194,.42]],.023);
  line(g,brass,[[-.042,.203,.439],[0,.217,.444],[.042,.203,.439]],.011)
 }
 function pilot(g,owl){
  const dome=capBase(g,0x68341e);
  for(const s of sides){
   line(g,0xbe7a43,dome.map(([h,w,d])=>[s*w*.703,h,d*.726]),.006,16);
   line(g,0xb46536,dome.map(([h,w,d])=>[s*w*.703,h,-d*.726]),.007,16);
   line(g,umber,[[.252*s,.149,.282],[.38*s,.104,.068],[.358*s,.109,-.128],[.212*s,.117,-.311],[0,.128,-.372]],.041,24);
   const q=group(g,.397*s,.053,-.057);q.rotation.y=PI*.5*s;
   for(const [c,z,r] of [[umber,.011,.134],[copper,.041,.123],[brass,.047,.094],[indigo,.061,.079]])
    ball(q,c,0,0,z,r,r,.039,16);
   star(q,butter,0,0,.105,.048)
  }
  band(g,0x43211b,.396,.381,.001,.045);
  ellipse(g,butter,.394,.381,.018,.006);
  goggles(g)
 }
 function crest(g,x,y,z,s,w,colour){
  // Placas facetadas con curvatura doble, a modo de plumas metálicas.
  for(let j=0;j<3;j++){
   mesh(g,grid(6,6,(u,t)=>{
    const h=2*u-1,k=1-j*.164;
    return [s*k*t*w,w*(.31*t*t+.11*t-j*.192+.135*h*(1-t*t)),w*(.118*cos(h*1.57)-.325*t*t)]
   }),j%2?colour:butter,x,y,z)
  }
 }
 function elite(g){
  capBase(g,0x221b35,.303);
  brim(g,ink,brass,.425,.541,.025,-.004);
  band(g,0x151227,.399,.388,.025,.154,.01);
  for(let i=0;i<3;i++)ellipse(g,[brass,butter,brass][i],.398-i*.004,.39-i*.004,.042+.057*i,i===1?.004:.012);
  for(const s of sides){
   crest(g,.071*s,.19,.384,s,.26,brass);
   for(let j=0;j<7;j++){
    const a=.912+.286*j;
    ball(g,j%2?butter:brass,s*.397*sin(a),.103,.389*cos(a),.016,.016,.016,7)
   }
  }
  ball(g,brass,0,.198,.373,.116,.116,.046,22);
  badge(g,0,.198,.422,.1);
  const logo=badge(g,0,.109,-.394,.081);logo.rotation.y=PI
 }
 function sport(g){
  const dome=capBase(g,azure);
  for(let s of sides){
   const path=dome.map(([h,w,d])=>[s*w*.619,h,d*.792]);
   line(g,cloud,path,.011,22);
   line(g,cherry,dome.map(([h,w,d])=>[s*w*.719,h,d*.71]),.012,22);
   const side=group(g,s*.384,.004,-.026);side.rotation.y=s*PI*.5;
   // Almohadillas de los auriculares y diadema rígida.
   for(const [c,w,h,z] of [[ink,.124,.148,.016],[cherry,.112,.131,.04],[cloud,.089,.093,.062],[azure,.074,.077,.067]])
    ball(side,c,0,0,z,w,h,.034,18);
   star(side,cloud,0,0,.102,.047)
  }
  line(g,ink,[[-.402,.053,-.042],[-.369,.236,-.058],[-.237,.342,-.086],[0,.381,-.087],[.237,.342,-.086],[.369,.236,-.058],[.402,.053,-.042]],.026,28);
  line(g,cherry,[[-.408,.064,-.046],[-.378,.24,-.054],[-.238,.352,-.081],[0,.402,-.084],[.238,.352,-.081],[.378,.24,-.054],[.408,.064,-.046]],.016,28);
  const visor=(u,t,y=0)=>{
   const a=(u-.5)*2.322;
   return [(.391+.055*t)*sin(a),.024-.034*a*a+.029*sin(PI*t)-.015*t+y,.382*cos(a)+.214*t*cos(a*1.29)]
  };
  for(const j of [0,1]){
   mesh(g,grid(32,7,(u,t)=>visor(u,t,j*.018)),j?cherry:ink);
   line(g,j?cloud:cherry,Array.from({length:21},(_,i)=>visor(i/20,1,.015*j)),.01,34)
  }
  star(g,cloud,0,.138,.383,.114);
  const logo=badge(g,0,.118,-.382,.084);logo.rotation.y=PI
 }
 function explorer(g){
  capBase(g,0xd9aa66,.342);
  brim(g,0xd8a255,0x8a511e,.491,.537,.021,-.007);
  band(g,0x65402b,.4,.378,.076,.087,.007);
  for(const s of sides){
   line(g,0x886331,[[s*.273,.01,.263],[s*.25,.168,.254],[s*.181,.294,.166],[0,.341,0],[s*.181,.294,-.166],[s*.25,.168,-.254],[s*.273,.01,-.263]],.008,25);
   for(const [x,y,z,c] of [[.354,.113,.19,brass],[.404,.117,.01,0xe0b561],[.324,.113,-.22,brass]])ball(g,c,x*s,y,z,.015,.016,.016,8)
  }
  for(const [c,r,z] of [[0x533820,.114,.37],[brass,.103,.431],[indigo,.093,.442],[0xc7fbff,.076,.452]]){
   const part=cyl(g,c,0,.143,z,r,r,.045,24);part.rotation.x=PI/2
  }
  ball(g,0xefffff,0,.143,.478,.065,.065,.019,20);
  ball(g,0xffffff,-.026,.171,.492,.009,.009,.005,10);
  const logo=badge(g,0,.131,-.381,.076);logo.rotation.y=PI
 }
 function summer(g){
  capBase(g,sea,.321);
  band(g,cherry,.402,.395,.009,.101,.006);
  for(const s of sides)ellipse(g,s>0?butter:cloud,.4,.398,.058+.038*s,.008);
  goggles(g,true);
  rosette(g,-.36,.191,.127,.153,-1);
  for(let i=-3;i<=3;i++){
   const x=.085*i;
   const a=Math.asin(x/.398);
   star(g,cloud,x,.06,-.401*cos(a),.019,.36*i)
  }
 }
 function packAccessory(g,id,owl){
  const sleepingRoll=id===1||id===2&&owl;
  if(sleepingRoll){
   const c=id===1?0x167764:0xfde1a2;
   const roll=group(g,0,.234,owl?.158:.115);
   roll.rotation.z=-.045;
   cyl(roll,c,0,0,0,.069,.069,.542,24).rotation.z=PI/2;
   for(const s of sides){
    for(let j=0;j<4;j++){
     const radius=.066-.016*j;
     mesh(roll,new T.TorusGeometry(radius,.005,5,16),j%2?c:umber,s*.272,0,0).rotation.y=PI/2
    }
    for(const j of [0,1,2])cyl(roll,j===1?umber:brass,s*(.157+.021*j),0,0,.073,.073,j===1?.033:.007,16).rotation.z=PI/2;
    if(id===1){
     soft(g,c,.236*s,-.082,.011,.112,.196,.159,.61);
     line(g,butter,[[.184*s,-.054,.073],[.231*s,-.056,.095],[.285*s,-.061,.073]],.008)
    }else{
     // Prismáticos de campo sujetos a dos correas en la bolsa del explorador.
     const glass=group(g,s*.074,-.147,.188);
     glass.rotation.x=-PI*.5;
     for(const [color,y,r] of [[umber,-.015,.068],[brass,-.057,.065],[ink,-.069,.051],[blue,-.076,.035]]){
      cyl(glass,color,0,y,0,r,r,y===-.015?.073:.012,16)
     }
     line(g,0x4b341d,[[s*.074,-.181,.214],[s*.141,-.134,.208],[s*.159,.031,.143]],.011)
    }
   }
  }else if(id===2){
   for(const s of sides){
    const bottle=group(g,.236*s,-.036,.069);
    bottle.rotation.z=-s*.081;
    loft(bottle,cloud,[[-.118,.044,.044],[-.11,.056,.056],[.041,.052,.052],[.066,.036,.036],[.084,.036,.036]],16);
    cyl(bottle,cherry,0,.079,0,.039,.039,.022);
    cyl(bottle,indigo,0,.103,0,.017,.017,.031);
    cyl(bottle,azure,0,-.06,0,.057,.057,.062,16)
   }
   star(g,cloud,0,-.144,.194,.047)
  }else if(id===3||id===5){
   for(const s of sides){
    crest(g,.103*s,.067,.157,s,id===3?.213:.253,brass);
    if(id===3){
     // Botines de vuelo, con aletas y placa de latón.
     const c=group(g,.228*s,-.015,.032);
     loft(c,indigo,[[-.181,.031,.031],[-.109,.059,.059],[.093,.057,.057],[.16,.026,.026],[.183,.005,.005]],16);
     for(let i of sides)cyl(c,brass,0,.088*i,0,.061,.061,.021,16)
    }else{
     line(g,brass,[[0,-.208,.198],[.207*s,-.131,.163],[.212*s,.125,.109],[.16*s,.195,.127],[0,.209,.134]],.011,24);
     line(g,butter,[[0,-.166,.193],[.09*s,-.126,.189],[.139*s,-.071,.191]],.006)
    }
   }
   star(g,brass,0,-.126,.204,.038)
  }else if(id===4){
   for(let i=0;i<5;i++){
    const y=-.182+i*.029;
    line(g,i%2?0xfeac32:butter,[[-.173,y,.171],[-.079,y,.187],[.089,y,.187],[.173,y,.171]],.006)
   }
   for(const s of sides)rosette(g,s*.192,.182,.128,.077,s)
  }
 }
 function apparel(g,id,owl,arms,legs,attach,chest){
  // El pañuelo y la insignia mantienen la silueta de cada protagonista.
  if(id===1){
   for(const s of sides){
    if(!owl){
     for(let i=0;i<3;i++)line(chest,0xdaab76,[[s*(.116+.018*i),.031,.181-.01*i],[s*(.104+.017*i),.123,.168-.01*i],[s*(.099+.017*i),.391,.163-.009*i]],.005,12);
    }
    for(let i=0;i<5;i++){
     const a=s*(i*.166+.403);
     const y=-.099+.039*i;
     star(g,butter,.259*sin(a),y,.274*cos(a)+.013,.013)
    }
   }
  }
  if(id===4){
   // Guirnalda apoyada sobre el cuello, libre de los brazos y del pico.
   for(const s of sides){
    for(let i=0;i<4;i++){
     const a=.385+i*.295,y=-.11+.125*(a/1.27);
     const part=group(g,.258*s*sin(a),y,.275*cos(a)+.011);
     part.rotation.y=s*a;
     for(let j=0;j<5;j++){
      const h=j*TAU/5;
      ball(part,[0xff7b25,0xffebe1,0xcf1339,0xffb32f][i],.02*sin(h),.02*cos(h),.009,.014,.023,.008,7).rotation.z=-h
     }
     ball(part,0xffd352,0,0,.015,.012,.012,.013,7)
    }
   }
  }
  if(id===3||id===5){
   for(const s of sides){
    if(id===5){
     for(let j=0;j<5;j++){
      const a=.348+.196*j;
      star(g,brass,s*.257*sin(a),-.15+.19*a,.275*cos(a)+.013,.014)
     }
    }else{
     line(g,cloud,[[s*.121,-.03,.253],[s*.19,.022,.196],[s*.241,.049,.092]],.008)
    }
   }
   if(!owl)badge(g,0,-.043,.284,.059)
  }
  if(owl)return;
  for(const {s,u} of arms){
   const sleeve=attach(u);
   if(id===5||id===3){
    soft(sleeve,id===5?brass:0x68371f,.021*s,.082,0,.158,.057,.189,.58);
    for(let i=0;i<(id===5?3:2);i++)line(sleeve,i===1?butter:brass,[[.053*s,-.029-i*.036,.088],[.113*s,-.058-i*.036,0],[.063*s,-.031-i*.036,-.084]],.01)
   }else{
    for(let j=0;j<2;j++)cyl(sleeve,id===2?(j?azure:cherry):id===1?0xd49a67:j?butter:cloud,0,-.149-j*.038,0,.112,.116,.023,19);
    if(id===4)rosette(sleeve,s*.09,-.083,.058,.066,s)
   }
  }
  if(id===2||id===5)for(const {s,b} of legs){
   const gaiter=attach(b);
   for(let j=0;j<2;j++)line(gaiter,id===5?brass:j?cherry:cloud,[[.11*s,-.071,-.029+j*.042],[.116*s,-.176,-.024+j*.041],[.121*s,-.241,-.023+j*.042],[.096*s,-.316,-.021+j*.041]],.009,12)
  }
 }
 function discard(previous){
  const reused=new Set(geoms.values());
  for(const anchor of previous.roots){
   anchor.removeFromParent();
   anchor.traverse(o=>{if(o.isMesh&&!reused.has(o.geometry))o.geometry.dispose()})
  }
 }
 return function wearSkin(hero,id){
  if((hero!==0&&hero!==1)||!Number.isInteger(id)||id<0||id>5)return;
  const actor=actors[hero],previous=current[hero];
  if(previous?.id===id||(!previous&&!id))return actor;
  const {head,chest,arms,legs}=actor.parts,owl=!!hero;
  const cap=head.getObjectByName('gorra'),scarf=chest.getObjectByName('pañuelo'),pack=chest.getObjectByName('mochila');
  const roots=[];
  if(previous)discard(previous);
  cap.visible=id===0;head.costumeHat=null;
  current[hero]={roots,id};actor.skin=id;
  fit(actor,id,owl);
  if(!id)return actor;
  const attach=anchor=>{
   const slot=group(anchor);roots.push(slot);return slot
  };
  const hat=attach(head);
  hat.position.copy(cap.position);hat.scale.copy(cap.scale);hat.rotation.copy(cap.rotation);
  // El ala de cada sombrero responde al golpe de aire y deja libre la
  // oreja durante el gesto de captura. El pivote sigue siendo la cabeza.
  head.costumeHat=hat;
  [null,straw,owl?explorer:sport,pilot,summer,elite][id](hat,owl);
  packAccessory(attach(pack),id,owl);
  const neck=attach(scarf);
  apparel(neck,id,owl,arms,legs,attach,!owl&&id===1?attach(chest):null);
  for(const slot of roots){
   const geometry=batch(slot,true);if(geometry)geometry.material=velvet;
  }
  return actor
 }
})();
