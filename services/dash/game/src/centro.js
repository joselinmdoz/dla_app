'use strict';
// Bahía de Jagua · columnas de orden gigante, torres moriscas y el arco.
function c6Campanario(g,c,s,k){
 const tower=group(g,4.274*s,0,-.841);
 for(let j=0;j<3;j++){
  const w=3.49-.384*j,h=j?3.249:5.412,y=j?5.41+3.249*(j-1):0;
  box(tower,c,0,y+h*.5,0,w,h,w);
  for(let t of [0,1,2]){
   const pane=group(tower,0,y,0);pane.rotation.y=(t-1)*PI/2;
   arch(pane,0,.44,w/2+.056,w*.578,j?1.556:3.381,ivory,0x49373a);
   for(let u of sides)box(pane,trim,u*(w*.5-.156),h*.5,w*.5,.254,h,.159);
   if(j===2){
    cyl(pane,0xc77625,0,1.53,w*.5+.21,.249,.481,.664,8);
    ball(pane,gold,0,1.183,w*.5+.21,.118,.138,.119,7)
   }
  }
  box(tower,trim,0,y+h-.13,0,w+.318,.341,w+.32)
 }
 if(k===1)cyl(tower,0x3e9893,0,13.318,0,.099,2.001,2.889,4).rotation.y=PI/4;
 else ball(tower,0xd77933,0,11.868,0,1.386,1.648,1.387,10);
 const y=k===1?15.183:14.023;
 box(tower,0x733c2e,0,y,0,.123,1.619,.123);box(tower,0x733c2e,0,y+.202,0,.938,.128,.124)
}
c6Kit('iglesia',(g,k)=>{
 const c=[0x54abb8,0xffc84d,0xff9877,0xffdb8d][k];
 box(g,c,0,3.614,-3.403,11.694,8.064,6.823);
 arch(g,0,.164,.086,3.385,3.527,trim,0x704132);
 c6Pediment(g,7.688,.153,k===0?11:7.861,2.473,c);
 box(g,trim,0,7.48,.184,11.979,.33,.615);
 for(let s of sides){
  if(s===-1||k===1)c6Campanario(g,c,s,k);
  else{
   arch(g,3.927*s,.286,.12,1.835,3.081,trim,0x814d2d);
   c6Window(g,s*3.895,5.868,.132,1.55,1.875)
  }
  c6Post(g,s*2.187,.137,.715,7.108,trim,.236)
 }
 for(let n=0;n<2;n++)cyl(g,n?0x225773:trim,0,6.268,.213+n*.12,1.081-.218*n,1.081-.218*n,.136,16).rotation.x=PI/2;
 for(let n=0;n<4;n++)box(g,ivory,0,6.27,.423,.067,1.677,.078).rotation.z=n*PI/4
},1,10.75,4);
function c6Mirador(g,x,y,z,k){
 const t=group(g,x,y,z);
 cyl(t,trim,0,1.15,0,1.325,1.439,2.38,8);
 for(let i=0;i<8;i++){
  const face=group(t);face.rotation.y=i*PI/4+PI/8;
  arch(face,0,.22,1.298,.966,1.367,0xf6b453,0x193448);
  c6Post(face,-.514,.033,1.351,2.324,ivory,.069)
 }
 cyl(t,trim,0,2.462,0,1.58,1.482,.235,8);
 if(k===0)cyl(t,0x1b8287,0,4.367,0,.045,1.544,3.68,8);
 else if(k===1){
  loft(t,0xa84e39,[[2.59,1.42,1.42],[3.12,1.487,1.487],[3.82,1.218,1.218],[4.127,.88,.88],[4.882,.031,.031]],12);
  ball(t,gold,0,4.917,0,.218,.219,.221,8)
 }else for(let j=0;j<8;j++)box(t,trim,1.208*sin(j*PI/4),2.861,1.208*cos(j*PI/4),.554,.688,.487)
}
c6Kit('valle',(g,k)=>{
 box(g,0xf29654,0,4.44,-3.12,11.497,9.288,6.27);
 for(let j=0;j<2;j++){
  const y=.176+4.459*j;
  for(let i=-2;i<=2;i++){
   arch(g,2.23*i,y,.105,1.955,2.772,ivory,0x184358);
   for(let t=0;t<5;t++)box(g,t%2?0xdc6f2a:trim,2.23*i-.939,y+.539*t+.46,.28,.156,.378,.206);
   for(let s of sides)rod(g,trim,[i*2.23+s*.972,y+2.776,.311],[i*2.23,y+4.13,.325],.087)
  }
  box(g,ivory,0,y+4.28,.376,11.924,.281,.967)
 }
 c6Mirador(g,-4.44,8.92,-.428,1);
 c6Mirador(g,4.34,8.92,-.307,0);
 c6Mirador(g,0,8.92,-2.77,2);
 for(let i=0;i<7;i++)box(g,trim,0,.297+i*.092,2.348-i*.273,5.087,.241,.342)
},1,11.617,1);
c6Kit('arco',(g,k)=>{
 for(let s of sides){
  box(g,0xf2deb7,s*3.476,3.88,0,2.349,7.69,2.621);
  for(let x of [2.631,4.237])c6Post(g,s*x,.254,1.475,7.175,ivory,.215);
  for(let y of [.438,5.081,7.27])box(g,ivory,s*3.473,y,0,2.831,.317,3.363);
  box(g,0xf4dbb0,s*3.49,8.213,0,2.476,1.471,2.846)
 }
 mesh(g,grid(23,1,(u,v)=>[2.32*cos(u*PI),mix(4.62+2.32*sin(u*PI),7.77,v),1.473]),trim);
 mesh(g,grid(23,1,(u,v)=>[2.32*cos(u*PI),4.62+2.32*sin(u*PI),2.934*(v-.5)]),0xd09c6a);
 box(g,ivory,0,7.824,0,9.842,.467,3.234);
 box(g,trim,0,8.63,0,5.278,1.313,3.41);
 box(g,ivory,0,9.361,0,5.797,.323,3.78);
 for(let s of sides)ball(g,0xefbc3c,s*3.49,9.248,0,.463,.493,.464,8)
},1,11.571,1);
c6Kit('jagua',(g,k)=>{
 const c=[0xffbd4c,0xf59978,0x91cdba,0x69c9ed][k];
 box(g,c,0,4.217,-3.36,12.09,9.485,6.813);
 for(let i=-2;i<=2;i++){
  const x=i*2.272;
  arch(g,x,.173,.15,1.977,2.687,trim,0x185768);
  c6Window(g,x,6.331,.18,1.408,2.546,blue);
  cubPanel(g,0x256276,x,4.758,1.191,1.926,.065);
  for(let n=-3;n<=3;n++){
   cubPanel(g,0x254653,x+n*.298,4.489,1.18,.037,.56);
   if(n!==3)cubPanel(g,0x286076,x+n*.298+.146,4.493,1.18,.048,.492,n%2?.62:-.62)
  }
  cubPanel(g,ivory,x,7.799,.392,1.861,.13);
  if(i!==2)c6Post(g,x+1.136,.241,1.046,8.472,ivory,.158)
 }
 box(g,trim,0,4.11,.518,12.16,.303,1.824);
 for(let y of [8.25,8.69,9.34])box(g,trim,0,y,.537,12.24,.231,1.725);
 for(let j=-6;j<=6;j++)box(g,ivory,j*.902,9,.789,.293,.588,.242);
 if(k%2===1){
  cyl(g,trim,0,9.566,-3.28,2.878,2.813,1.466,12);
  ball(g,0xb64930,0,10.173,-3.28,2.882,2.287,2.882,12);
  cyl(g,trim,0,12.717,-3.28,.524,.622,1.125,9)
 }
});
c6Map(8,[
 ['Punta Gorda','mar',['jagua','parque'],null,'valle'],
 ['La Marina','muelle','mar',null,'grua'],
 ['Paseo del Prado','jagua','portico',null,'jagua'],
 ['Parque José Martí','parque','jagua',null,'arco',-1],
 ['Bulevar de San Fernando','portico','jagua',null,'teatro'],
 ['Mirador de la bahía','mar','balneario',null,'valle'],
 ['Puerto de Jagua','carga',['mar','grua','muelle']],
 ['Club Náutico','jagua','mar',null,'parque']
],(q,j,s,k,r,rot,name)=>{
 if((name==='mar'||name==='muelle')&&j%2===0){
  const boat=crewedSail(q.g,s*(10.34+1.21*(j%4)),-1.2,1.25);
  q.vessels.push(boat);c6Event(q,boat,(o,p,d)=>{o.position.z=4.24-7.64*clamp(d/88);o.rotation.y=-s*.94+.28*sin(.6*p)},88)
 }
 if(name==='jagua'&&j%3===2)q.fronds.push(palm(q.g,s*6.018,3.7,1.081,rot))
});

// Santa Clara y Remedios · tren, glorieta octogonal y trabajos de plaza.
function c6Glorieta(g,k,mudejar=false){
 const c=mudejar?0xf1c790:0xfdf5e3,roof=mudejar?0x229891:0x3b757a;
 for(let j=0;j<4;j++)cyl(g,j%2?trim:c,0,.271+j*.241,0,4.316-.241*j,4.35-.24*j,.275,8);
 for(let j=0;j<8;j++){
  const panel=group(g);panel.rotation.y=j*PI/4;
  c6Post(panel,0,1.05,3.348,4.427,c,.17);
  const side=group(panel);side.rotation.y=PI/8;
  for(let z of [1.31,1.933,5.324])box(side,c,0,z,3.074,2.61,.136,.173);
  for(let i=-3;i<=3;i++)box(side,c,i*.334,1.62,3.074,.083,.638,.073);
  if(mudejar){
   mesh(side,grid(11,1,(u,v)=>[1.204*cos(u*PI),mix(3.557+1.732*sin(u*PI),5.343,v),3.073]),c);
   for(let i=0;i<9;i++)ball(side,i%2?0xdf803b:trim,1.204*cos(i*PI/8),3.557+1.73*sin(i*PI/8),3.122,.179,.186,.196,6)
  }else for(let t of sides)rod(side,roof,[1.28*t,4.24,3.077],[.29*t,5.357,3.077],.086)
 }
 cyl(g,c,0,5.618,0,4.355,4.04,.478,8);
 cyl(g,roof,0,6.668,0,.397,4.442,1.677,8);
 if(mudejar){
  cyl(g,c,0,6.977,0,1.586,1.786,1.484,8);
  ball(g,roof,0,7.608,0,1.621,1.667,1.621,12)
 }
 cyl(g,wood,0,mudejar?9.489:7.85,0,.057,.101,1.349,8)
}
c6Kit('vidal',c6Glorieta,1,11.42,1);
c6Kit('via',g=>c6Carril(g,false),3,8.34,1);
c6Kit('glorieta',(g,k)=>c6Glorieta(g,k,true),1,12.08,1);
function c6Estrella(q,s,k,rot){
 const seat=c6Object(q.g,'parranda',0,g=>{
  for(let u of sides)rod(g,0x196083,[u*1.213,0,0],[0,5.672,0],.181,.129);
  box(g,0xfbb827,0,.572,0,3.233,.863,1.42)
 },s*8.04,.125,0,rot);
 const star=c6Object(q.g,'estrella',k%2,(g,v)=>{
  for(let i=0;i<12;i++){
   const a=i*PI/6,o=group(g);o.rotation.z=a;
   const c=i%2===0?0xffc419:v?0x25cde2:0xff493b;
   mesh(o,grid(1,1,(u,w)=>[(u-.5)*1.35*(1-w),.11+w*3.34,0]),c);
   for(let j=0;j<3;j++)ball(o,ivory,0,1.25+.755*j,.119,.11,.11,.128,6)
  }
  cyl(g,0xf7cc32,0,0,.217,.738,.738,.314,12).rotation.x=PI/2
 },s*7.734,5.473,0,rot*.713);
 c6Event(q,star,(o,p)=>o.rotation.z=p*.648)
}
c6Map(9,[
 ['Parque Vidal','portico','parque',null,'vidal',1],
 ['La Caridad','portico','jagua',null,'teatro'],
 ['Estación de Santa Clara','via','batey','loma'],
 ['Camino de Remedios','caña','naranja','loma'],
 ['Plaza de Remedios','parque','portal',null,'iglesia',-1],
 ['Las Parrandas','parque','parque',null,'portico'],
 ['Pedraplén','mar','mar'],
 ['Cayería norte','playa','parque']
],(q,j,s,k,r,rot,name)=>{
 if(name==='via'&&j%3!==2)c6Riel(q,s,2,false);
 if(q.zone===5&&j%2===(s>0?1:0))c6Estrella(q,s,k,rot);
 if(q.zone===6&&j%2===0&&s<0)c6Flamencos(q,s,k)
});

// Morón · escultura del gallo y lagunas entre campos de piña y cayerías.
c6Kit('gallo',(g,k)=>{
 const metal=0x8c5931,cobre=0xdb8b32;
 cyl(g,trim,0,.259,0,3.31,3.44,.34,16);
 for(let j=0;j<4;j++)box(g,j%2?0xbb6937:0xdc8f57,0,.845+.72*j,0,3.65-.47*j,.757,3.65-.47*j);
 for(let s of sides){
  rod(g,cobre,[s*.467,3.216,s*.35],[s*.274,4.68,s*.29],.111,.172);
  for(let a=-1;a<=1;a++)rod(g,cobre,[s*.42,3.277,s*.29],[.76,3.28,s*.29+a*.363],.081,.023)
 }
 ball(g,metal,0,5.138,0,1.727,1.266,.872,13).rotation.z=.44;
 for(let s of sides)ball(g,cobre,-.353,5.207,s*.621,1.43,.744,.289,11).rotation.z=.32;
 line(g,metal,[[.64,5.164,0],[1.202,5.854,0],[1.319,7.034,0]],.691,10,9);
 ball(g,cobre,1.382,7.191,0,.706,.646,.616,12);
 rod(g,gold,[1.835,7.335,0],[2.756,7.691,0],.251,.019);
 rod(g,gold,[1.856,7.243,0],[2.612,7.243,0],.157,.018);
 for(let s of sides)ball(g,ink,1.67,7.413,s*.528,.117,.119,.079,7);
 for(let n=0;n<4;n++)ball(g,0xa43e23,1.719-.282*n,7.768+.184*sin(n),0,.203,.42-.039*n,.175,8);
 for(let i=0;i<7;i++){
  const t=(i-3)*.13;
  line(g,i%2?0x566451:metal,[[-1.07,5.063,0],[-1.958,6.131+t,.317*t],[-2.776,6.153+t*2,t],[-3.672,4.518+t*3,2.321*t]],.199,11,5)
 }
},1,10.639,1);
function c6Flamencos(q,s,k){
 for(let j=0;j<3;j++){
  const o=prop(q.g,'v6:flamenco',g=>{
   const pink=0xff7393;
   ball(g,pink,0,0,0,.447,.338,.887,9);
   for(let t of sides){
    rod(g,0x952e42,[t*.168,0,-.44],[t*.165,-.22,-1.91],.035,.018);
    const wing=group(g,t*.218,.11,0);wing.name='ala';
    mesh(wing,grid(4,3,(u,v)=>[t*1.737*u,.248*sin(PI*u),-.43*u+(v-.5)*(1.39-1.08*u)]),0xff9ba9);
    for(let i=0;i<5;i++)ball(wing,0x332841,t*(1.31+.148*i),.078,-.75+.14*i,.371,.052,.096,6);
    batch(wing)
   }
   line(g,pink,[[0,.036,.486],[0,.19,.829],[0,.36,1.824]],.112,7,6);
   ball(g,pink,0,.36,1.824,.196,.197,.288,7);
   rod(g,ink,[0,.337,2.028],[0,.267,2.333],.096,.053);
   batch(g)
  },s*12,3,0,PI,.786);
  c6Event(q,o,(o,p,d)=>{
   const t=p+j*.446;
   o.position.set(s*(10.61+2.874*j+.86*cos(p)),2.67+j*.587+.396*sin(t*4.72)+4.76*clamp((39-d)/42),3.71*sin(t*.918));
   for(let n of o.children)if(n.name==='ala')n.rotation.z=Math.sign(n.position.x)*sin(t*4.716)*.869
  })
 }
}
c6Kit('piña',(g,k)=>c6Crop(g,k,1),2,8.6,2);
c6Kit('avileño',(g,k)=>{
 const c=[0x45b8c3,0xff9543,0x89c26e,0xfa6e4e][k];
 box(g,c,0,2.535,-2.939,12.054,6.084,5.884);
 for(let j=-2;j<=2;j++)c6Window(g,j*2.339,2.077,.136,1.729,3.387,0x624233,j%2===0);
 for(let j=0;j<=5;j++){
  const x=(j-2.5)*2.302;
  c6Post(g,x,.162,1.841,4.118,trim,.224);
  if(j!==5){
   const xx=x+1.151;
   for(let col=0;col<9;col++){
    const a=(col+.5)*PI/9;
    cubPanel(g,col%2?0xb55639:0xdb996a,xx+1.036*cos(a),3.064+1.162*sin(a),1.875,.274,.132,a-PI/2)
   }
   mesh(g,grid(12,1,(u,v)=>[xx+1.068*cos(PI*u),mix(3.063+1.151*sin(PI*u),4.366,v),1.84]),trim);
   box(g,0x196274,xx,5.218,1.842,1.674,.519,.103);
   for(let i=-3;i<=3;i++)box(g,trim,xx+i*.201,5.223,1.932,.072,.571,.129)
  }
 }
 box(g,c,0,4.99,.96,12.08,1.496,1.78);
 for(let y of [4.38,4.786,5.783])box(g,ivory,0,y,1.147,12.141,.231,2.436);
 if(k%2)c6Pediment(g,5.871,1.99,5.208,1.23,c)
},0,9.41);
c6Map(10,[
 ['Morón','parque','avileño',null,'gallo',-1],
 ['Laguna de la Leche','mar','parque'],
 ['Rumbo al cayo','mar','muelle'],
 ['Cayo Coco','playa','playa'],
 ['La Trocha','via','caña'],
 ['Camino de la Piña','piña',['piña','batey']],
 ['Ciudad de los Portales','avileño','avileño',null,'teatro'],
 ['Parque Martí','avileño','parque',null,'iglesia']
],(q,j,s,k,r,rot,name)=>{
 if(name==='mar'&&j%3===2)c6Flamencos(q,s,k);
 if(name==='playa'){
  if(j%2===1)c6Object(q.g,'sombrilla',k%3,c6Sombrilla,s*7.14,.02,-2,rot);
  q.fronds.push(palm(q.g,s*7.37,2.41,.786+r()*.74,rot))
 }
 if(name==='via'&&j%3===1)c6Riel(q,s,2,false);
 if(name==='piña'&&j%4===2)c6Mariposas(q,s,k)
});
