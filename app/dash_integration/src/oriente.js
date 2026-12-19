'use strict';
// Las Tunas · parque de esculturas al aire libre. Chapas curvadas de espesor
// y cintas helicoidales sustituyen el perfil de columnas de los portales.
function c6Escultura(g,k){
 const c=[0xe83921,0xf0a611,0x1ba3aa,0xa2451d][k],h=k===3?5.68:4.41;
 cyl(g,trim,0,.338,0,1.823,2.074,.451,10);
 cyl(g,0x2b3448,0,.665,0,1.432,1.711,.39,10);
 if(k===0||k===3){
  for(let j=0;j<3;j++){
   const t=j*TAU/3;
   const at=(u,v)=>{
    const a=t+v*(k===3?4.621:2.79)+u*.673;
    const r=.489+(k===3?.912*pow(sin(v*PI),2):1.062*abs(sin(v*TAU)))+.206*u;
    return [r*sin(a),.807+v*h+.528*u,r*cos(a)]
   };
   mesh(g,grid(4,21,at),j%2?c:0xffb027);
   for(let u of [0,1])line(g,0x8b341b,Array.from({length:12},(_,i)=>at(u,i/11)),.049,22,5)
  }
 }else{
  for(let i=0;i<4;i++){
   const m=group(g,0,1.566+1.239*i,0);m.rotation.y=i*.891;
   const radius=1.216+.198*cos(i*3);
   mesh(m,grid(20,6,(u,v)=>{
    const r=radius+.16*cos(TAU*v);
    return [r*sin(u*TAU),r*cos(u*TAU),.163*sin(v*TAU)]
   }),i%2?c:0x843c27)
  }
 }
}
c6Kit('escultura',c6Escultura,4,9.129);
c6Kit('tunera',(g,k)=>{
 const c=[0xd34459,0x228aa1,0xffa920,0x219f7d][k];
 for(let j=0;j<2+k%2;j++){
  const y=j*3.7;
  box(g,c,0,y+1.74,-3.03,11.987,3.96,6.16);
  box(g,0x24546b,0,y+2.02,.15,10.946,2.66,.121);
  for(let n=-4;n<=4;n++){
   const x=n*1.187-.55;
   if(n===-4)continue;
   cubPanel(g,n%2?0x337d91:0x418c9e,x,y+2.487,.216,1.024,1.638);
   cubPanel(g,0x6cb2b9,x,y+2.586,.227,.253,1.333,-.295);
   cubPanel(g,ivory,x,y+1.687,.232,1.029,.069);
   if(!j)cubPanel(g,n%2?0xef6847:0xffb337,x,y+1.15,.234,1.029,.791)
  }
  for(let i=-4;i<=4;i++)box(g,trim,i*1.187,y+2.008,.277,.174,2.698,.341);
  box(g,ivory,0,y+3.696,.635,12.17,.283,2.364);
  for(let i=0;i<7;i++)box(g,trim,4.31-i*.447,y+2.027,.581,.126,3.13,.936).rotation.y=.194
 }
 for(let s of sides)box(g,trim,s*5.421,1.921,1.083,.441,3.684,.614).rotation.z=s*.38
},0,8.416);
function c6Aspas(q,s,k,rot,field){
 const x=s*(field?7.51:6.86),h=field?5.879:3.917;
 const post=c6Object(q.g,'aspasPoste',field?1:0,(g,id)=>{
  rod(g,id?0x726255:0x4f4360,[0,.121,0],[0,h,0],.174,.099);
  if(id)for(let a of sides){
   rod(g,0x91694a,[a*1.072,.121,0],[0,h,0],.115,.072);
   for(let i=0;i<4;i++)rod(g,wood,[0,.718+i,0],[a*(.797-.171*i),1.521+i,0],.041)
  }
 },x,0,0,rot*.529);
 const o=c6Object(q.g,'aspas',field?1:0,(g,id)=>{
  const n=id?12:5;
  for(let a=0;a<n;a++){
   const blade=group(g);blade.rotation.z=TAU*a/n;
   mesh(blade,grid(3,6,(u,v)=>{
    const w=(id?.84:1.061)*v,r=.32+v*(id?2.013:1.287);
    return [(u-.5)*w+.28*v*v,r,u*(.336-.212*v)+.171*sin(v*PI)]
   }),id?(a%2?trim:0xb7d8dc):[0xffb928,0xe7443e,0x14a99e,0x2588bf,0xff6443][a]);
   rod(blade,0x47394a,[0,0,0],[.171,1.53,.261],.032)
  }
  ball(g,id?0xe23e20:gold,0,0,.198,.344,.343,.282,8)
 },x-s*.24,h,.172,rot*.529);
 c6Event(q,o,(o,p)=>o.rotation.z=p*(field?1.012:1.69)+.31*sin(p+k),79)
}
c6Map(11,[
 ['Paseo de las Esculturas',['escultura','parque','escultura'],'tunera',null,'escultura',1],
 ['Parque Vicente García','parque','portico',null,'iglesia',-1],
 ['Galería al aire libre','escultura','escultura'],
 ['Avenida de la ciudad','tunera','parque'],
 ['Tierra de molinos','caña','caña','loma'],
 ['Campos de Jobabo','portal','caña','loma'],
 ['Camino a Puerto Padre','caña','batey'],
 ['Plaza Martiana','tunera',['parque','escultura']]
],(q,j,s,k,r,rot,name)=>{
 if(name==='caña'&&j%3===(s>0?1:2))c6Aspas(q,s,k,rot,true);
 if(name==='parque'&&j%3===1||name==='escultura'&&j%3===0)c6Aspas(q,s,k,rot,false)
});

// Holguín · la escalinata se recorta sobre la loma, al fondo de la perspectiva.
// Los tramos se estrechan con la altura y dejan pequeños descansos.
c6Kit('cruz',(g,k)=>{
 for(let n=0;n<6;n++){
  const y=n*1.896,z=-n*2.055,w=4.574-n*.316;
  for(let j=0;j<6;j++){
   const h=y+.389+j*.316;
   box(g,j%2?0xffddad:0xe6a45f,0,h*.5,z-j*.341,w,h,.383)
  }
  for(let s of sides){
   rod(g,ivory,[s*w*.514,y+.968,z],[s*(w-.28)*.514,y+2.83,z-2.055],.095,.101);
   for(let j=0;j<3;j++)box(g,trim,s*(w*.513-.069*j),y+.546+.635*j,z-.682*j,.166,1.123,.162);
   ball(g,[0x1a823a,0x589d2c,0x359545][n%3],s*(w*.5+3.183),y*.55-.81,z-.47,4.109,y*.54+2.71,3.34,7)
  }
 }
 cyl(g,trim,0,11.13,-13.39,2.613,5.77,1.526,11);
 box(g,0x623c2a,0,14.769,-13.122,.663,6.836,.574);
 box(g,0x623c2a,0,15.977,-13.122,4.13,.629,.574);
 for(let s of sides){
  ball(g,0x3b9346,s*5.14,4.114,-13.976,8.133,6.898,7.441,9);
  c6Post(g,s*1.767,11.78,-12.5,1.422)
 }
},1,9.487,1);
c6Kit('holguin',(g,k)=>{
 const c=[0xffdc68,0xfd8059,0x17a786,0xfbb346][k],h=5.168;
 box(g,c,0,h*.5-.51,-3.2,11.973,h+1.04,6.447);
 for(let i=-2;i<=2;i++){
  const x=2.29*i;
  arch(g,x,.454,.174,1.88,2.897,trim,0x264c52);
  for(let j=-2;j<=2;j++)box(g,0x2d2727,x+j*.287,2.062,.365,.049,2.756,.065);
  box(g,trim,x,3.249,.348,1.744,.112,.175);
  for(const s of sides)cubPanel(g,0x312537,x+s*.316,1.826,.419,.036,1.79,s*.575);
  if(i!==2)box(g,trim,x+1.145,2.582,.08,.215,5.118,.341)
 }
 box(g,trim,0,4.871,.271,12.019,.21,.592);
 triTeja(g,12.229,5.116)
},0,8.26);
function c6Pajarita(q,s,k,rot){
 const o=prop(q.g,'triCometa'+k%2,g=>triCometa(g,k%2),s*4,8.2,0);
 c6Event(q,o,(o,p)=>{
  o.position.set(s*(4+1.66*cos(1.277*p)),8.334+.896*sin(1.647*p),1.227*cos(.874*p));o.rotation.set(.397*sin(2*p),s*.31,.468*sin(2.21*p))
 },78)
}
c6Map(12,[
 ['Loma de la Cruz','parque','parque',null,'cruz',1],
 ['Parque Calixto García','holguin','parque',null,'vidal',1],
 ['Plaza de San José','parque','holguin',null,'iglesia',-1],
 ['Corredor de los Parques','holguin',['parque','avileño'],null,'teatro'],
 ['Camino a Gibara','caña','naranja','loma'],
 ['Villa Blanca','mar','holguin','loma','muelle',-1],
 ['Guardalavaca','playa','parque','loma'],
 ['Sierra de Nipe','naranja','parque','sierra','cruz']
],(q,j,s,k,r,rot,name)=>{
 if(j===4&&s<0&&q.zone!==0)c6Pajarita(q,s,k,rot);
 if(name==='playa'){
  c6Object(q.g,'sombrilla',k%3,c6Sombrilla,s*7.62,.05,-1.5,rot);
  q.fronds.push(palm(q.g,s*7.32,2.23,.93+r()*.47,rot))
 }
});

// Granma · el coche de Bayamo, la glorieta de Manzanillo y la Sierra Maestra.
c6Kit('bayamo',(g,k)=>{
 const c=[0xf4be69,0xc85847,0x71c6b4,0xf9e2b7][k];
 box(g,c,0,3.136,-3.273,11.987,7.414,6.574);
 for(let i=-2;i<=2;i++){
  const x=i*2.317;
  c6Window(g,x,1.787,.073,1.712,2.841,wood,true);
  c6Window(g,x,5.222,.076,1.359,2.262,0x1b6b61);
  for(let j=0;j<=1;j++){
   const z=1.48,y=j*3.336+.216;
   if(i<2)for(let d=0;d<7;d++)cubPanel(g,d%2?0xf4ae52:trim,x+.168+d*.331,y+3.178,z+.072,.214,.212,.7854);
   box(g,wood,x,y+1.683,z,.157,3.423,.157);
   for(let s of sides)rod(g,wood,[x,y+2.532,z],[x+.828*s,y+3.337,z],.097,.087)
  }
 }
 box(g,wood,0,3.537,.94,12.229,.215,2.239);
 box(g,0x704333,0,4.582,1.603,12.187,.121,.156);
 for(let i=-16;i<=16;i++)box(g,0x8f4129,.371*i,4.04,1.587,.077,.996,.091);
 triTeja(g,12.117,6.874,1.16)
},0,9.18);
c6Map(13,[
 ['Paseo de Bayamo','bayamo','parque',null,'iglesia',1],
 ['Coches de la ciudad','parque','bayamo','loma'],
 ['Parque Céspedes','bayamo','holguin',null,'teatro'],
 ['Parque de Manzanillo','parque','parque',null,'glorieta',-1],
 ['Golfo de Guacanayabo','muelle','bayamo'],
 ['Las Coloradas','playa','parque','loma'],
 ['Sierra Maestra','cafetal','pinar','sierra'],
 ['Cautillo','naranja','caña','sierra']
],(q,j,s,k,r,rot,name)=>{
 if(q.zone<=1&&name==='parque'&&(j===1||j===5))c6Carreta(q,s,k,6.153);
 if(name==='muelle'&&j%2===0)q.vessels.push(crewedSail(q.g,s*13.12,0,1.407));
 if(name==='playa'&&j%2)q.fronds.push(palm(q.g,s*7.24,2,.905+r()*.497,rot))
});

// El Yunque, las casas altas de madera y los cacaotales de Baracoa.
c6Kit('baracoa',(g,k)=>{
 const c=[0xff9a39,0x11aaa8,0xde455b,0x398dcd][k];
 for(let s of sides){
  const o=group(g,2.986*s,0,0),h=s>0?7.084:4.059;
  box(o,c,0,h/2-.5,-2.99,5.767,h+1,6.026);
  for(let j=0;j<3;j++){
   const x=(j-1)*1.811;
   c6Window(o,x,1.823,.039,1.437,2.729,wood,j===1);
   if(s>0)c6Window(o,x,5.391,.039,1.46,2.303,blue)
  }
  for(let j=-2;j<=2;j++)box(o,trim,j*1.274,h/2,1.333,.125,h,.129);
  box(o,trim,0,3.69,.77,5.94,.241,1.724);
  for(let j=-11;j<=11;j++){
   const a=j*.254;
   cubPanel(o,0x167578,a,3.483,1.421,.172,.172,.786);
   cubPanel(o,trim,a,3.511,1.41,.253,.221)
  }
  if(s>0){
   for(let j=-8;j<=8;j++)box(o,ivory,j*.34,4.22,1.458,.054,1.14,.077);
   box(o,trim,0,4.794,1.451,5.966,.148,.161)
  }
  c6Pediment(o,h,1.33,5.96,1.71,trim);
  for(let t of sides)box(o,k%2?0xa13d33:0x407689,t*1.5,h+.929,-2.041,3.597,.152,7.891).rotation.z=-t*.51
 }
},0,8.84);
c6Kit('cacao',(g,k)=>{
 for(let i=-1;i<=1;i++){
  const x=3.517*i,z=-.891*cos(k+i*2);
  c6Arbol(g,k+i,x,z);
  for(let j=0;j<6;j++){
   const o=loft(g,[0xe64225,0xffaa15,0xac3b27][j%3],[[0,.025,.025],[.245,.126,.144],[.412,.116,.114],[.543,.029,.028]],7);
   o.position.set(x+.29*sin(2.38*j),.529+.236*j,z+.183+.18*cos(2.38*j));o.rotation.z=.363*cos(j)
  }
  c6Leaves(g,x+1.44,.214,z,1.014)
 }
 c6Fence(g,.871,2.261)
},2,9.521,2);
c6Map(14,[
 ['El Yunque','cacao','baracoa','yunque'],
 ['Bahía de Baracoa','mar','baracoa','yunque'],
 ['Costa de Miel','playa','cacao','sierra'],
 ['Sendero del cacao','cacao','cacao','sierra','baracoa'],
 ['La Farola','pinar','cafetal','sierra'],
 ['Parque Martí','parque','baracoa',null,'iglesia',-1],
 ['Guantánamo','bayamo','baracoa',null,'portico'],
 ['Camino de los cocoteros','muelle','parque','yunque']
],(q,j,s,k,r,rot,name)=>{
 if(name==='playa'||name==='muelle')q.fronds.push(palm(q.g,s*(name==='playa'?7.274:5.841),2.261,1+r()*.543,rot));
 if(name==='cacao'&&j%3===1)c6Mariposas(q,s,k);
 if(name==='mar'&&j%2===0)c6Pesquero(q,s,k);
 if(q.zone===5&&j===2&&s<0)for(let m=0;m<2;m++)stgoTambor(q,s,m+1,-6.8,-2.414+m*1.529,rot*.634)
});
