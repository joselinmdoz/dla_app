'use strict';
// Circuito oriental. El viaducto abre el panorama a la bahía.
// Un módulo son 12 metros. El inicio de cada vuelta permuta los tramos interiores.
const stgoPlaces=['Balcón de Velázquez','El Tívoli','Parque Céspedes','Calle Enramadas','Vista Alegre','Loma del Intendente','Paseo de la Alameda','La bahía','La Trocha'];
const stgoLengths=[8,10,9,10,11,8,9,8,9],stgoBlocks=stgoLengths.reduce((a,b)=>a+b,0);
function stgoAt(n){
 let j=((n%stgoBlocks)+stgoBlocks)%stgoBlocks,id=0;
 while(j>=stgoLengths[id])j-=stgoLengths[id++];
 const v=n<stgoBlocks?0:1+(Math.floor(n/stgoBlocks)+run.scenery)%2;
 return {id:v===0?id:(v===1?[0,5,8,4,1,2,3,7,6]:[0,3,2,8,5,1,4,6,7])[id],j}
}
function zonaSantiago(d){return stgoPlaces[stgoAt(Math.floor((d+6)/12)).id]}
const stgoStone=0xf9dcab,stgoRed=0xae412a,stgoDark=0x482c30;
function stgoGallery(g,id){
 const colors=[0xffc348,0xf45040,0x246ebe,0x23b4b1,0xf58359,0xe74d76,0x8c89d0,0x67cd94];
 const body=colors[id%8],timber=[stgoDark,0x16616a,0x245092,0x862227][id%4],iron=0x1a3541;
 const arcade=id%3===0,loggia=id%2===0,extra=id>7,h=extra?10.73:7.56;
 box(g,body,0,h/2-.52,-3.23,11.96,h+1.1,6.44);
 box(g,timber,0,.22,.028,11.96,1.14,.13);
 for(let k=0;k<5;k++){
  const x=(k-2)*2.327;
  if(arcade||k===2)arch(g,x,.145,0,2.185,2.224,trim,stgoDark);
  else{
   box(g,stgoStone,x,1.945,.078,1.83,2.54,.19);
   box(g,iron,x,1.96,.183,1.61,2.28,.11);
   cubPanel(g,0x315464,x,2.154,.249,1.57,1.651);
   cubPanel(g,0x75b29d,x,2.915,.254,1.57,.337);
   for(let a=-3;a<=3;a++)box(g,timber,x+.196*a,1.96,.26,.066,2.28,.08);
   for(let s of sides)box(g,trim,x,1.954+s*.73,.299,1.66,.079,.056)
  }
  if(arcade||k===2){
   box(g,timber,x,1.235,.169,1.736,2.23,.109);
   for(let s of sides){
    box(g,stgoDark,x+s*.415,1.228,.214,.72,1.927,.1);
    for(let j=0;j<2;j++)box(g,timber,x+s*.415,.762+j*.91,.25,.56,.79,.09)
   }
  }
  const xx=(k-2.5)*2.327;
  if(arcade){
   cyl(g,trim,xx,1.84,1.122,.139,.193,3.38,8);
   for(const y of [.31,3.48])box(g,ivory,xx,y,1.122,.49,.367,.48)
  }
  for(let j=0;j<=+extra;j++){
   const y=3.82+j*3.19;
   box(g,stgoStone,x,y+1.4,.008,1.929,2.961,.197);
   box(g,iron,x,y+1.28,.115,1.647,2.664,.133);
   for(let s of sides){
    const px=x+s*.527;
    box(g,timber,px,y+1.34,.212,.66,2.715,.103);
    for(let a=0;a<6;a++)box(g,s<0?0x336171:0x284453,px,y+.82+a*.289,.263,.55,.124,.086).rotation.x=.353
   }
   if(loggia){
    box(g,timber,xx,y+1.65,1.353,.174,3.44,.181);
    for(let a=-3;a<=3;a++)cubPanel(g,a%2?trim:0xe4a343,x+.281*a,y+2.968,1.418,.228,.228,.7854);
    for(let s of sides)rod(g,timber,[xx,y+2.45,1.35],[xx+s*.657,y+3.12,1.35],.082)
   }
   if(id%3===1&&k%2===0){
    box(g,stgoRed,x,y+.958,1.438,1.4,.331,.28);
    for(let a=-2;a<=2;a++){
     ball(g,0x398a3e,x+a*.294,y+1.21,1.53,.211,.291,.174,6);
     ball(g,a%2?0xff2986:0xffce33,x+a*.279,y+1.288,1.66,.163,.133,.127,6)
    }
   }
  }
 }
 for(let j=0;j<=+extra;j++){
  const y=3.82+j*3.19;
  box(g,timber,0,y-.144,.84,12.1,.32,1.735);
  box(g,trim,0,y,.88,12.2,.145,1.799);
  for(let k=-19;k<=19;k++){
   const x=.297*k;
   box(g,timber,x,y+.558,1.532,.072,1.036,.067);
   if(k%2===1||k%2===-1)box(g,stgoStone,x,y+.54,1.542,.179,.179,.14).rotation.z=PI/4
  }
  for(let yy of [.19,.976,1.164])box(g,loggia?timber:iron,0,y+yy,1.534,11.84,.108,.131)
 }
 box(g,trim,0,h-.284,.102,12.127,.313,2.992);
 for(let s of sides)box(g,stgoRed,0,h+.41,-2.625+s*2.395,12.264,.225,5.323).rotation.x=s*.289;
 for(let j=-21;j<=21;j++)rod(g,j%2?0xcd5931:0xea703d,[j*.281,h+1.222,-2.63],[j*.281,h-.222,2.347],.083,.107,6);
 batch(g)
}
function stgoBasilica(g){
 const blue=0x7ba9d8,cream=0xffeaba;
 box(g,blue,0,4,-4.1,12,9,8);
 for(let i=-1;i<=1;i++){
  const x=2.68*i;
  arch(g,x,0,.08,2.57,3.31,cream,0x573632);
  arch(g,x,5.47,.09,1.98,1.31,cream,0x33485a);
  for(let j of sides){
   const a=x+j*1.198;
   cyl(g,ivory,a,4.174,.511,.141,.222,8.08);
   for(let y of [.541,4.627,8.181])box(g,cream,a,y,.544,.552,.482,.552)
  }
 }
 for(let y of [4.9,8.48])box(g,cream,0,y,.243,12.73,.387,1.53);
 for(let s of sides){
  const x=s*5.01;
  for(let f=0;f<2;f++){
   const y=8.55+3.05*f;
   box(g,blue,x,y+1.531,-.471,2.87,3.131,3.25);
   arch(g,x,y+.427,1.147,1.71,1.189,ivory,stgoDark);
   for(let a of sides){
    cyl(g,cream,x+a*1.227,y+1.42,1.147,.141,.181,2.931,9);
    arch(g,x,y+.421,1.16,.82,.607,stgoDark,0x31222b)
   }
   box(g,cream,x,y+3.05,-.52,3.41,.355,3.889)
  }
  ball(g,0x28a0be,x,14.85,-.44,1.427,1.772,1.441);
  cyl(g,cream,x,17,-.44,.124,.59,1.187);
  box(g,gold,x,18,-.44,.16,1.453,.156);box(g,gold,x,18.21,-.44,.853,.161,.16);
  rod(g,cream,[0,11.184,.732],[s*4.03,8.614,.732],.238)
 }
 box(g,blue,0,9.132,-.424,6.4,1.374,1.911);
 cyl(g,cream,0,9.61,.656,.964,.964,.211,24).rotation.x=PI/2;
 cyl(g,ivory,0,9.61,.784,.774,.774,.084,24).rotation.x=PI/2;
 for(let j=0;j<12;j++)box(g,stgoDark,.619*sin(j*PI/6),9.61+.619*cos(j*PI/6),.839,.055,.149,.061).rotation.z=-j*PI/6;
 rod(g,ink,[.32,9.9,.867],[0,9.61,.867],.036);rod(g,ink,[0,9.61,.867],[-.51,9.797,.867],.037);
 for(let j=0;j<4;j++)box(g,cream,0,.061+.14*j,1.48-.34*j,11,.211,.468);
 batch(g)
}
function stgoTivoli(g){
 for(let f=0;f<7;f++){
  for(let j=0;j<4;j++){
   const y=.194+f*.87+j*.219,z=.177-f*2.628-j*.517;
   box(g,0xb97254,0,y-.51,z,5.721,1.02,j===3?1.53:.62);
   box(g,0xffdfa5,0,y,z,5.789,.084,j===3?1.45:.583)
  }
  for(let s of sides){
   const x=s*2.96;
   box(g,0xffc994,x,f*.87-1.622,-1.119-f*2.628,.547,5.672,2.83);
   box(g,ivory,x,f*.87+1.23,-1.119-f*2.628,.682,.15,2.83);
   box(g,0xdfa15d,x,f*.87+1.31,-.172-f*2.628,.651,.682,.64);
   ball(g,trim,x,f*.87+1.82,-.172-f*2.628,.241,.278,.241,8);
   const a=x+s*1.785;
   box(g,[0xef5d44,0x29bac7,0xffae1e][(f+(s>0?1:0))%3],a,f*.87+1.16,-1.43-f*2.628,3.182,6.63,2.899);
   arch(g,a,f*.87+.644,-.021-f*2.628,1.374,1.794,trim,0x204256);
   box(g,stgoRed,a,f*.87+4.5,-1.146-f*2.628,3.21,.286,3.349).rotation.x=.161
  }
 }
 batch(g)
}
function stgoSea(g,id){
 // Mampostería y barandillas del paseo superior. La cimentación llega hasta el agua incluso en la cota más alta.
 box(g,0xbd7955,-1.48,-8.31,0,8.935,16.09,13.14);
 box(g,0xf7cca0,1.49,-.108,0,3.112,.513,13.46);
 
 for(let k=-6;k<=6;k++){
  const z=k*1.036;
  box(g,k%2?0xcb9c7a:0xe8ba8e,.062,.098,z,.334,.16,1.022);
  if(k%4===0){
   box(g,0xf8cc88,2.644,.615,z,.484,1.156,.479);
   box(g,ivory,2.644,1.22,z,.571,.121,.563);
   ball(g,ivory,2.644,1.426,z,.156,.168,.156,7)
  }else box(g,0x2f4341,2.644,.623,z,.088,1.024,.092);
  if(id!==7)for(let j=0;j<2;j++)rod(g,0x2f4341,[2.644,.265,z-.487+j*.513],[2.644,1.113,z+j*.514],.029)
 }
 for(let y of [.24,1.077])box(g,id===7?stgoRed:0x3a3440,2.644,y,0,.127,.14,13.16);
 batch(g)
}
function stgoTown(g,id){
 const r=seed(49+id);
 ball(g,0x528358,0,-.87,-10.8,17.3,3.97,18.42,14);
 for(let j=0;j<11;j++){
  const x=j*2.54-12.7,z=4+.812*sin(j*2.19)-.022*x*x;
  ball(g,j%2?0xaa755a:0xd89569,x,.413,z,2.857,1.816+r()*.64,2.498,7);
  ball(g,leaves[j%5],x-.39,1.88,z-.686,2.278,1.17+r()*1.59,1.886,7);
  ball(g,leaves[(j+2)%5],-12,1.57,-j*1.85,2.243,2.21+r(),1.866,7)
 }
 for(let i=0;i<22;i++){
  const x=(i%5)*4.1-8,z=-Math.floor(i/5)*4.9;
  const h=4+r()*4.247-z*.296;
  box(g,choose([0xf7ca89,0xdc6951,0xd08d52,0x79c2cc,0xec926d],r),x,h*.5-2,z,3.99,h+4,4.746);
  box(g,stgoRed,x,h,z,4.097,.39,4.967);
  for(let j of sides){
   box(g,0x315465,x+j*.95,h-1.41,z+2.38,.623,1.44,.074);
   if(i%5===0||i%5===4)for(let side of sides){
    for(let y=h-1.37;y>1.5;y-=2.557)box(g,0x334453,x+2.013*side,y,z+j, .09,1.334,.752)
   }
  }
 }
 batch(g).castShadow=false
}
function stgoSon(g,id){
 // Juego de tumbadoras con aros metálicos y tensores inclinados.
 for(let j of sides){
  const x=j*.412;
  loft(g,j>0?0xbd3228:0xf2a124,[[.13,.221,.221],[.79,.388,.388],[1.14,.317,.317]],12).position.x=x;
  for(let i=0;i<6;i++){
   const a=i*PI/3;
   rod(g,stgoDark,[x+.399*sin(a),.771,.399*cos(a)],[x+.346*sin(a),1.121,.346*cos(a)],.027)
  }
  cyl(g,0x554946,x,1.102,0,.376,.376,.063);
  cyl(g,0xf2c991,x,1.18,0,.357,.352,.096);
  cyl(g,0x513934,x,.123,0,.238,.262,.161)
 }
 batch(g)
}
function stgoCanopy(g,id){
 const a=[0xffb519,0xe14139,0x24bcb8][id];
 for(let j=-7;j<=7;j++){
  const x=j*.457,c=j%2?a:0xffedcb;
  box(g,c,x,3.176,.827,.457,.135,2.478).rotation.x=.289;
  cyl(g,c,x,2.766,1.993,.229,.229,.116,12).rotation.x=PI*.5
 }
 box(g,stgoDark,0,3.98,1.828,3.726,.771,.195);
 batch(g);
 label(g,['LA TROVA','CAFÉ ORIENTE','SANTIAGO'][id],0,3.994,1.936,3.593,.614,'#422736','#ffdd95')
}
function makeSantiago(num){
 const g=group(track),{id,j}=stgoAt(num),r=seed(1107+num*8419+(num>5?run.scenery:0));
 const q={g,zone:id,events:[],fronds:[],walkers:[],vessels:[],cars:[],hills:[]};
 for(const s of sides){
  const right=s>0,sea=(right&&(id===0||id===6))||id===7,rot=-s*PI/2;
  const park=id===2,terrace=id===4,shops=id===3||id===8;
  const stairs=(id===1||id===5)&&(right?j===1||j===7:j===4);
  const cathedral=park&&j===3&&right;
  const edge=s*4.528/sqrt(1+direction(num*12)**2),v=Math.floor(r()*16);
  const podium=sea?prop(g,'stSea'+id,o=>stgoSea(o,id),edge,0,0):
   prop(g,'stWalk'+(park?1:terrace?2:3),o=>cubSidewalk(o,park?1:terrace?2:3),edge,0,0);
  podium.scale.x=s;
  if(sea){
   if(j%3===2)q.vessels.push(crewedSail(g,s*(12+r()*6),0,1.342));
   if(j%2===1){
    const o=prop(g,'stTown'+v%3,o=>stgoTown(o,v%3),s*(29+r()*10),0,0,rot,.834);
    q.hills.push(o)
   }
   if(j%3===1&&id!==7)q.fronds.push(palm(g,s*6.35,3.394,1.04+r()*.26,-s*1.76));
   if(j%4===0)prop(g,'stFlag',insigniaCuba,s*6.56,.14,-2.28,rot*.447,.979);
   if(j%3===0)cubBirds(q,s,1);
  }else{
   prop(g,'stCliff',stgoCliff,s*4.65,0,0,rot);
   const front=stairs?7.605:park?14.37:terrace?12.84:shops?9.484:8.764;
   if(terrace)prop(g,'stVilla'+v%4,o=>stgoVilla(o,v%4),s*front,.126,0,rot);
   else if(stairs)prop(g,'stTivoli',stgoTivoli,s*front,.14,0,rot);
   else if(cathedral)prop(g,'stTemplo',stgoBasilica,s*12.884,.115,0,rot);
   else{
    const type=terrace?v%8:shops?(v+8)%16:v;
    prop(g,'stGal'+type,o=>stgoGallery(o,type),s*front,0,0,rot);
    if(shops)prop(g,'stTecho'+v%3,o=>stgoCanopy(o,v%3),s*front,0,0,rot)
   }
   if(park||terrace){
    if(!cathedral&&j%3!==2)streetProp(g,'stJag',v%4,s*8.778,2.408,rot,coralTree,.14,1.287);
    if(park&&j%2)prop(g,'hBanco',habanaBench,s*7.04,.144,-1.662,rot);
    if(!terrace&&j===2&&!right)prop(g,'hFuente',habanaFountain,s*10.117,.17,-1.33);
    if(!cathedral)q.fronds.push(palm(g,s*6.49,-4.221,1.15+r()*.377,-s*1.983))
   }else if(id===8||id===3){
    if(id===8&&((j===2||j===6)&&right||j===4&&!right)){
      for(let m=0;m<3;m++)stgoTambor(q,s,m,s*(6.286+.253*cos(m*2)),(m-1)*1.627,rot*.618)
     }else if(j%3===(right?2:0)){
     prop(g,'stSon',stgoSon,s*6.516,.16,-1.418,rot);
     habanaActor(q,v%6,s,s*6.673,.491)
    }else if(j%3===1&&!right)prop(g,'stFrutas'+v%2,o=>habanaVendorCart(o,v%2),s*6.81,.135,0,rot,.934)
   }
   if(id===0&&j%3===0)q.fronds.push(palm(g,s*6.374,3.94,1.182,-s*1.67));
   if((j+Number(right))%3===0&&!shops)habanaActor(q,v%6,s,s*5.746,1.394);
   if(right&&stgoAt(num-1).id===0&&id!==0||stgoAt(num-1).id===7){
    prop(g,'stShore',stgoShore,5.49*s,0,6.548,0).scale.x=s;
    q.fronds.push(palm(g,s*8.341,7.132,1.04,-s*1.397));
    q.fronds.push(palm(g,s*14.493,6.897,1.348,-s*.674))
   }
   if(!stairs&&!park&&!terrace&&v%3===1)prop(g,'hFlores',habanaSprouts,s*5.892,.139,2.976,rot)
  }
  if((j+Number(right))%2===0)lamp(g,s*5.359,-4.638,.972);
  if(j===1&&!right)prop(g,'stCartel'+id,o=>{
   cyl(o,0x22414a,0,1.686,0,.061,.082,3.417,8);
   box(o,gold,0,3.002,.045,2.574,.611,.137);
   label(o,stgoPlaces[id].toUpperCase(),0,3.004,.123,2.49,.521,'#2c434e','#fff1c5');batch(o)
  },-6.27,.134,-2.62,.645)
 }
 if((id===1||id===8||id===3)&&j%3===1)q.banners=prop(g,'stColor',o=>flags(o,-8.27,8.281,0,16.52,.155));
 return q
}
function animateSantiago(d,t,quality){
 for(const [i,q] of segments){
  const dist=i*12-d,near=dist<[25,38,49][quality];
  if(q.banners)q.banners.visible=dist>1;
  for(const o of q.hills){o.position.y=waterY()-hill(i*12);o.rotation.set(-Math.atan(slope(i*12)),-Math.sign(o.position.x)*1.57,0)}
  for(const e of q.events){
   e.o.visible=near;
   if(near){if(e.kind==='v6')e.animate(e.o,t+i*.06,dist,t);else cubStreetEvent(e,dist,t+i*.06)}
  }
 }
}
function stgoCliff(g){
 box(g,0x95583f,0,-9.34,-11.28,13.19,16.77,22.11);
 for(let j=0;j<5;j++){
  const z=-1.04-5*j;
  ball(g,0x548f45,0,-2.4,z,7.32,1.311,4.711,7);
  ball(g,0x955e48,0,-7.83,z,8.03,6.935,3.311,7)
 }
 batch(g).castShadow=false
}
function stgoVilla(g,id){
 const c=[0x75c2cb,0xf19d80,0x87b58d,0xf1c867][id],h=5.22+1.34*(id%2);
 box(g,c,0,h/2,-3.313,10.72,h,6.6);
 box(g,trim,0,.449,.898,11.208,1.02,2.422);
 for(let j=0;j<5;j++)box(g,j%2===0?trim:stgoStone,0,.127+j*.186,2.89-j*.254,4.441,.185,.385);
 for(let j=-2;j<=2;j++){
  arch(g,j*2.09,.972,0,1.796,h-2.344,ivory,j?0x306486:stgoDark);
  for(let z of sides)box(g,j?0x348489:wood,j*2.09+z*.339,(h+.018)/2,.188,.617,h-2.215,.105);
  if(j)for(let l=0;l<5;l++)box(g,0x23456f,j*2.09,1.64+l*.387,.255,1.223,.117,.08)
 }
 for(const s of sides){
  for(let j=0;j<2;j++){
   const x=s*(2.51+j*2.616);
   cyl(g,ivory,x,h*.5+.503,1.666,.145,.21,h-.99,10);
   for(let y of [1.07,h-.462])box(g,stgoStone,x,y,1.666,.579,.548,.594)
  }
  box(g,trim,3.79*s,1.82,1.728,3.1,.158,.242);
  for(let j=0;j<7;j++)cyl(g,ivory,s*(2.772+j*.344),1.373,1.735,.081,.072,.89,7)
 }
 box(g,trim,0,h,0,11.478,.532,4.687);
 for(let s of sides)box(g,stgoRed,0,h+1,-2.18+s*2.554,11.621,.19,5.733).rotation.x=s*.293;
 for(let s of sides)rod(g,trim,[0,h+1.739,2.283],[s*3.84,h+.147,2.283],.168);
 cyl(g,ivory,0,h+.746,2.29,.477,.477,.254,16).rotation.x=PI/2;
 cyl(g,c,0,h+.746,2.441,.382,.382,.054,16).rotation.x=PI/2;
 batch(g)
}
function stgoShore(g){
 // Estratos irregulares de roca y vegetación en la cabecera del puente.
 const r=seed(174);
 for(let i=0;i<12;i++){
  const x=i*2.234+1.058,z=.884+1.118*sin(i*2.317);
  ball(g,[0xab6649,0xd49b6d,0xb87b55][i%3],x,-9.134,z-1.11,1.95,9.12,2.86,7);
  ball(g,0xd19563,x,-3.314,z+.2,1.543,3.487,1.687,6);
  for(let j=0;j<2;j++)ball(g,leaves[(i+j)%5],x+.951*j,.02+r()*.54,z+j-.33,1.286+r()*.45,.832+r()*1.092,1.724,7);
  if(i>4)ball(g,leaves[(i+3)%5],x,1.188,-.961,2.799,2.856+r()*1.689,1.241,7)
 }
 batch(g)
}

// Conga de La Trocha · el repique alterna las palmas sobre el parche.
// No usan el carril del corredor ni el de las motocicletas.
function stgoComparsa(g,k){
 const skin=[0x984326,0xb65a31,0x633529][k],tela=[0x158899,0xf33d42,0xf8bb11][k];
 loft(g,tela,[[.681,.186,.158],[.818,.218,.179],[1.037,.194,.139],[1.292,.247,.144],[1.367,.173,.121]],11);
 ball(g,skin,0,1.591,.077,.239,.248,.211,10);
 ball(g,0x382335,0,1.711,.022,.257,.193,.217,9);
 cyl(g,ivory,0,1.802,.056,.292,.314,.126,11);
 cyl(g,tela,0,1.916,.059,.221,.246,.171,10);
 for(let j=-2;j<=2;j++){
  const c=[0xe92846,0x10aca2,0xffb518][(j+2+k)%3];
  ball(g,c,j*.141,2.126+.071*cos(j),-.039,.088,.354-.038*abs(j),.059,7).rotation.z=-.372*j
 }
 for(let s of sides){
  ball(g,skin,s*.211,1.58,.073,.063,.088,.065,8);
  ball(g,ink,s*.09,1.622,.268,.022,.033,.024,6);
  rod(g,ivory,[s*.192,1.318,.077],[s*.283,.84,.358],.04);
  const leg=group(g,.113*s,.796,0);leg.name='pie';
  rod(leg,0x294059,[0,0,0],[s*.056,-.348,.028],.122,.108);
  rod(leg,0x294059,[.056*s,-.348,.028],[.091*s,-.68,0],.108,.084);
  ball(leg,ivory,s*.09,-.701,.077,.134,.093,.197,7);
  batch(leg);
  const arm=group(g,.224*s,1.231,.045);arm.name='repique';
  rod(arm,tela,[0,.049,0],[s*.164,-.152,.177],.122,.103);
  rod(arm,skin,[s*.164,-.152,.177],[-s*.071,-.143,.384],.078,.057);
  ball(arm,skin,-s*.074,-.144,.389,.083,.061,.105,7);
  batch(arm)
 }
 line(g,0x59202b,[[-.076,1.533,.273],[0,1.508,.29],[.073,1.539,.271]],.015,5,4);
 const drum=group(g,0,.707,.429);
 cyl(drum,0x983429,0,0,0,.343,.288,.614,12);
 for(let s of sides)cyl(drum,trim,0,.311*s,0,.351,.335,.039,12);
 for(let j=0;j<10;j++){
  const a=j*PI/5,b=a+.31;
  rod(drum,gold,[.337*sin(a),-.288,.337*cos(a)],[.351*sin(b),.301,.351*cos(b)],.013)
 }
 batch(g,true)
}
function stgoTambor(q,s,k,x,z,rot){
 const o=prop(q.g,'stTambor'+k,g=>stgoComparsa(g,k),x,.145,z,rot,1.192);
 const arms=o.children.filter(a=>a.name==='repique'),legs=o.children.filter(a=>a.name==='pie');
 c6Event(q,o,(o,p)=>{
  const a=p*11.514+k*.267;
  o.rotation.y=rot+.123*sin(a*.5);
  o.rotation.z=.037*cos(a*.5);
  o.position.y=.147+.047*abs(sin(a*.5));
  for(const arm of arms)arm.rotation.x=-.561*max(0,sin(a)*Math.sign(arm.position.x));
  for(const leg of legs)leg.rotation.x=.243*sin(a*.5)*Math.sign(leg.position.x)
 },45)
}
