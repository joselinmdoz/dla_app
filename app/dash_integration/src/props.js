'use strict';
const paths={
 bike:'M5 12a5 5 0 1 0 5 5H13l4-7 1 2a5 5 0 1 0 2-.1L17 4h-4v2h2.6l.6 1.8H8L7 6h2V4H3v2h2l1.4 3.1-1.6 3ZM5 14l-2 4h5a3.1 3.1 0 1 1-3-4Zm3 2H6l1-2q1 1 1 2Zm1-6h5l-2.5 4.6ZM19 14a3.1 3.1 0 1 1-1.5.4l1 3.1 1.8-.6Z',
 pin:'M12 1a8 8 0 0 0-8 8q0 5 8 14 8-9 8-14a8 8 0 0 0-8-8M12 5.5a3.5 3.5 0 1 1-.01 0',
 flag:'M4 2h2v1q4-3 8 0t8 0v11q-4 3-8 0t-8 0v8H4Z',
 lock:'M6 10V7a6 6 0 0 1 12 0v3h3v12H3V10Zm3 0h6V7a3 3 0 0 0-6 0Zm2 4v5h2v-5Z',
 close:'M4 6l2-2 6 6 6-6 2 2-6 6 6 6-2 2-6-6-6 6-2-2 6-6Z',
 star:'M12 1l3.1 7 7.6.94-5.6 5.24L18.5 22 12 18l-6.5 4 1.4-7.82L1.3 9l7.6-1z',
 trophy:'M7 2h10v2h5v3q0 6-6.4 6.6Q15 15 13 15.5V19h4v3H7v-3h4v-3.5Q9 15 8.4 13.6 2 13 2 7V4h5zm0 4H4q0 4 3 5zm10 0v5q3-1 3-5z',
 coin:'M12 1a11 11 0 1 0 .01 0M12 4a8 8 0 1 1-.01 0M12 6l1.9 3.9 4.2.6-3 3 .7 4.2-3.8-2-3.8 2 .7-4.2-3-3 4.2-.6z',
 play:'M6 2Q4 1 4 4v16q0 3 3 1.5l14-8q2-1.5 0-3z',
 pause:'M5 3h5v18H5zM14 3h5v18h-5z',
 prev:'M16 2 5 12l11 10 3-3-8-7 8-7z',
 next:'M8 2l11 10L8 22l-3-3 8-7-8-7z',
 sound:'M2 8v8h5l6 5V3L7 8zm13-1q5 5 0 10l1.7 1.5q6-6.5 0-13zm3-3q8 8 0 16l1.7 1.5q9-9.5 0-19z',
 mute:'M2 8v8h5l6 5V3L7 8zm13 1 2-2 2 2 2-2 2 2-2 3 2 3-2 2-2-3-2 3-2-2 2-3z',
 gear:'M9.7 1h4.6l.64 3 2.44 1.2 2.76-1 2.15 3.9-2.26 2.2v3.3l2.26 2.3-2.15 3.9-2.76-1-2.44 1.2-.64 3H9.7l-.64-3-2.44-1.2-2.76 1-2.15-3.9 2.26-2.3v-3.3L1.71 8.1l2.15-3.9 2.76 1L9.06 4zM12 7.8a4.2 4.2 0 1 0 .01 0',
 pad:'M6 4h12q4 0 5 12 .4 7-6 1H7q-6.4 6-6-1Q2 4 6 4zm.5 4v2h-2v2h2v2h2v-2h2v-2h-2V8zm9 3a1.5 1.5 0 1 0 .01 0m3-3a1.5 1.5 0 1 0 .01 0',
 shield:'M12 1 22 5Q22 18 12 23 2 18 2 5ZM12 5v14q6-4 6-11Z',
 turbo:'M13 1 3 14h7l-1 9L21 9h-8l3-8z',
 magnet:'M2 3h6v10a4 4 0 0 0 8 0V3h6v10a10 10 0 0 1-20 0zM3 7v2h4V7zm14 0v2h4V7z',
 box:'M1 5 12 1l11 4-11 5zm0 2 10 5v11L1 18zm12 5 10-5v11l-10 5z',
 double:'M1 7h3l1 3 2-3h3l-3 5 3 5H7l-2-3-1 3H1l3-5zm10-1q6-6 11 0v4l-7 7h8v3H11v-4l8-8q-1-3-6 1z'
};
const boosts={magnet:['Mochila imán',0xff517e,6],turbo:['Zapatillas turbo',0x78ee49,2.6],shield:['Escudo',0x26dfff,5],double:['Puntos ×2',0xc38cff,7],box:['Caja misteriosa',0xffbd1f,2.5],bike:['Bicicleta',0x32e4a3,20]};
function token(g,key){
 let c=boosts[key]?.[1]||gold,coin=key==='coin',r=coin?.392:.566;
 const goldFace=new T.MeshPhongMaterial({map:texture(160,160,ctx=>{
  ctx.fillStyle=coin?'#ffb30e':'#162038';ctx.fillRect(0,0,160,160);
  ctx.lineWidth=13;ctx.strokeStyle=coin?'#fff384':'#ffffff';ctx.beginPath();ctx.arc(80,80,71,0,TAU);ctx.stroke();
  ctx.save();ctx.translate(21,21);ctx.scale(4.94,4.94);ctx.fillStyle=coin?'#fff595':'#'+col(c).getHexString();
  ctx.fill(new Path2D(coin?'M12 1l3.1 7 7.6.94-5.6 5.24L18.5 22 12 18l-6.5 4 1.4-7.82L1.3 9l7.6-1z':paths[key]),'evenodd');ctx.restore()
 }),emissive:c,emissiveIntensity:.21,shininess:55,specular:0xffde85});
 if(key==='box'){
  soft(g,0xff9209,0,0,0,1.09,1.09,1.09);
  for(let j of sides)for(let i of sides){
   box(g,0xffdf3c,.456*j,0,.467*i,.166,1.12,.164);
   box(g,0xffdf3c,0,.467*i,.466*j,1.12,.155,.164);
   box(g,0xffdf3c,.467*i,.466*j,0,.155,.164,1.12)
  }
  badge(g,0,0,.556,.379)
 }else{
  cyl(g,c,0,0,0,r,r,.163,32).rotation.x=PI/2;
  for(let s of sides){let disc=mesh(g,geom('disk',()=>new T.CircleGeometry(1,48)),goldFace,0,0,s*.084);disc.scale.setScalar(r*.979);disc.rotation.y=s<0?PI:0}
 }
 if(!coin){
  let halo=plane(g,radial(c,.83),0,0,-.167,2.34,2.34);halo.name='halo'
 }
 batch(g)
}
// Conjuntos de colores independientes del generador de obstáculos.
// Piel, chaqueta, casco, detalle, pantalón, pelo.
const uniforms=[
 [0xcb784a,0x126cb8,0xffbc16,0xfff6d9,0x23324a,0x321e26],
 [0x8b492d,0x0e948b,0xf96443,0xffd544,0x243459,0x211626],
 [0xedaa71,0xe44152,0xeef7fa,0x2258a2,0x293e55,0x563025],
 [0xa65933,0x5039a3,0x1fc0b3,0xfaf8ef,0x1d2550,0x291c1c],
 [0xf0b382,0xed7014,0x272746,0xffda26,0x285b8e,0x391e25],
 [0x66331e,0x317bae,0xffe559,0xfa5344,0x242746,0x251722]
];
const autoGlass=new T.MeshPhongMaterial({color:0x88ceff,transparent:true,opacity:.155,depthWrite:false,side:T.DoubleSide,specular:0x385f77,shininess:40});
autoGlass.forceSinglePass=true;
function pilotFace(root,style,helmet,city=0,street=false){
 const [tone,jacket,capColor,mark,,locks]=uniforms[style];
 // La cabeza mira hacia +Z. El cuello y las manos quedan sujetos al vehículo.
 const head=group(root);head.name='pilotHead';
 loft(head,tone,[[-.227,.038,.044,.032],[-.207,.108,.123,.041],[-.148,.185,.193,.027],[-.081,.236,.222,.017],[-.041,.245,.224,.012],[.033,.241,.216,.013],[.091,.237,.227],[.173,.203,.201],[.249,.105,.101],[.256,.004,.01]],20);
 for(let s of sides){
  const x=.093*s;
  ball(head,tone,s*.224,-.038,.016,.043,.069,.047,8);
  ball(head,style===1||style===5?0x71372c:0xbd6944,s*.244,-.035,.047,.019,.038,.016,6);
  const eye=group(head,x,-.014,.207);eye.rotation.y=s*.314;
  ball(eye,0xfff6e8,0,0,0,.062,.058,.031,11);
  ball(eye,0x5f3220,-s*.007,-.002,.023,.039,.043,.017,9);
  ball(eye,0x1b101b,-s*.008,.001,.034,.028,.034,.012,8);
  ball(eye,ivory,.004,.017,.046,.011,.011,.004,6);
  line(eye,locks,[[-s*.049,.03,.01],[0,.056,.006],[s*.044,.039,.007],[s*.06,.019,.002]],.006,5,4);
  line(head,locks,[[x-.045*s,.069,.225],[x-.017*s,.083,.221],[x+.021*s,.08,.201],[x+.057*s,.055,.176]],.012,7,5);
  if(!helmet&&street&&style%2)ball(head,gold,s*.238,-.087,.043,.018,.022,.018,6)
 }
 ball(head,tone,0,-.074,.239,.034,.023,.019,9);
 line(head,0x67291e,[[-.067,-.111,.218],[-.026,-.13,.225],[.022,-.129,.225],[.067,-.11,.218]],.009,7,5);
 if(street&&style%3!==2)line(head,0xffefd8,[[-.046,-.116,.227],[0,-.124,.232],[.047,-.116,.227]],.006,5,4);
 if(helmet){
  // Casco abierto. El borde sube sobre las cejas y baja hasta la nuca.
  const kind=style%3;
  const shell=(a,p,r=1)=>{
   const d=mix(-.123,.132,ease(clamp((cos(a)-.18)*1.75)));
   const theta=mix(Math.asin(d/.324),PI/2,p);
   return [r*.298*sin(a)*cos(theta),.014+.324*sin(theta),-.036+r*.321*cos(a)*cos(theta)]
  };
  const panel=(c,a0,a1,t0,t1,r,n,m)=>mesh(head,grid(n,m,(u,t)=>shell(mix(a0,a1,u),mix(t0,t1,t),r)),c);
  panel(capColor,-PI,PI,0,1,1,26,7);
  panel(ink,-PI,PI,-.062,.048,1.031,28,1);
  panel(mark,-PI,PI,.065,.137,1.026,28,1);
  for(const s of sides){
   for(let j=0;j<2;j++){
    const a=s*(.98+j*.21);
    panel(ink,a-.055,a+.055,.213,.347,1.026,2,2)
   }
   line(head,ivory,[shell(s*.92,.592,1.027),shell(s*.74,.659,1.033),shell(s*.472,.691,1.044)],.005,6,4)
  }
  if(kind!==2)for(const s of sides){
   const a=s*(kind===1?.46:.145);
   panel(mark,a-.094,a+.094,.11,.985,1.037,3,7);
   panel(mark,PI+a-.094,PI+a+.094,.11,.985,1.037,3,7)
  }
  for(let s of sides){
   for(let [x,r,c] of [[.271,.103,ink],[.293,.087,capColor],[.307,.049,mark],[.315,.029,0x203453]])
    cyl(head,c,s*x,-.045,.017,r,r,.027,12).rotation.z=PI/2;
   rod(head,ink,[s*.248,-.065,.031],[s*.148,-.184,.083],.021)
  }
  if(kind!==1){
   const peak=ball(head,kind===2?capColor:ink,0,.151,.202,.264,.021,.169,14);peak.rotation.x=.106;
   ball(head,mark,0,.199,.227,.039,.041,.021,9)
  }else{
   mesh(head,grid(12,2,(u,t)=>shell((u-.5)*2.19,t*.38-.091,1.085)),0x244468);
   line(head,0xcbe4ff,[shell(-.783,.092,1.127),shell(-.578,.128,1.128),shell(-.268,.139,1.125)],.008,8,4)
  }
 }else{
  ball(head,locks,0,.119,-.063,.249,.166,.224,11);
  if(street&&style===3){
   ball(head,locks,0,.193,-.194,.166,.173,.158,11);
   for(const s of sides)for(let i=0;i<4;i++)ball(head,locks,s*(.134+i*.027),.167-.036*i,.12-i*.018,.088,.089,.084,7);
   loft(head,mark,[[.103,.235,.234],[.124,.261,.237],[.149,.262,.239],[.173,.246,.231]],16);
   for(let i=0;i<5;i++)ball(head,0xe44543,.18+.047*sin(i*TAU/5),.144+.047*cos(i*TAU/5),.197,.031,.032,.032,6);
   ball(head,0xffdb3a,.18,.144,.218,.029,.029,.023,6)
  }else if(city===0&&style%2===1){
   for(let j=0;j<8;j++){
    let a=j*TAU/8;
    ball(head,locks,.186*sin(a),.16+.018*cos(3*a),.16*cos(a),.114,.107,.103,7)
   }
  }else if(city===0){
   const straw=street&&style===4?0xf3b951:0xffe4a2;
   loft(head,straw,[[.153,.249,.238],[.142,.311,.313],[.143,.332,.329],[.167,.342,.332],[.174,.22,.241],[.262,.209,.214],[.298,.159,.163],[.293,.001,.001]],20);
   loft(head,0x4b2821,[[.175,.235,.246],[.213,.227,.238]],18);
   for(const s of sides)ball(head,locks,s*.218,.08,0,.041,.097,.108,8)
  }else{
   const c=city===1?0x234271:city===2?jacket:0xffbd11;
   ball(head,c,0,.139,-.022,.261,.167,.257,12);
   ball(head,city===1?ink:c,0,.15,.177,.251,.019,.185,11);
   if(city===3)box(head,0xffe179,0,.267,-.022,.051,.091,.247);
   else ball(head,city===1?gold:ivory,0,.219,.195,.041,.038,.024,7)
  }
 }
 batch(head,true).castShadow=false;return head
}
function windscreen(g,city,id,body){
 const classic=city===0,port=city===3,w=classic?.81:.88,z=classic?1.243:1.936;
 const high=classic?1.763:1.982,low=classic?1.057:1.211,rake=classic?.35:.056;
 const jacket=[0x00c2bc,0x306ab6,0xf9483d,0xff782c][city],rear=classic?-1.174:port?.546:-1.814;
 const windowAt=(u,t)=>[(u*2-1)*(w-t*.052),mix(low,high,t),z-rake*t-.075*(2*u-1)**2];
 const glass=mesh(g,grid(12,2,windowAt),autoGlass);glass.castShadow=glass.receiveShadow=false;
 for(let s of sides){
  const a=s>0?1:0;
  const frame=classic?ivory:city===1?gold:body;
  rod(g,frame,windowAt(a,0),windowAt(a,1),.051,.048);
  if(classic)rod(g,frame,[s*w,low,rear],[s*(w-.046),high,rear+.203],.086,.109);
  box(g,frame,w*s,low+.014,(rear+z)*.5,.062,.077,z-rear-.1);
  box(g,0x243349,w*.86*s,high-.026,(rear+z)*.5,.106,.054,z-rear-.34);
  soft(g,0x20304a,.394*s,low+.087,z-.955,.575,.553,.189,.469);
  if(s<0)for(const x of [.277,.341])line(g,0xb0d6e6,[windowAt(x,.978),windowAt(x-.07,.826),windowAt(x-.128,.694)],x<.3?.011:.006,4,4)
 }
 box(g,0x18354a,0,(low+high)*.5,rear+.145,w*1.95,high-low,.223);
 box(g,0x23334c,0,low+.019,(rear+z)*.5,w*1.949,.106,z-rear-.258);
 if(city===1||city===2){
  for(let s of sides){
   const x=s*.566;
   soft(g,0x23334c,x,low+.111,-.762,.461,.347,.174,.391);
   const tone=uniforms[(id+1+s)%6][0];
   ball(g,s>0?0x06a6a2:0xffbd21,x,low+.107,-.48,.202,.167,.139,8);
   ball(g,tone,x,low+.357,-.48,.172,.196,.154,10);
   ball(g,0x321f25,x,low+.457,-.51,.18,.123,.184,9);
   for(let k of sides)ball(g,ink,x+k*.061,low+.363,-.344,.018,.022,.017,6)
  }
 }
 box(g,0x283244,0,low+.028,z-.206,w*1.94,.101,.329);
 // El volante y el asiento comparten las mismas coordenadas tanto en cada coche
 // del circuito como en las variantes de las calles.
 const rig=group(g,.392,low+.024,z-(classic?.565:.517));rig.name='pilot';
 const style=(id+2*city)%uniforms.length,tone=uniforms[style][0];
 const trunk=group(rig);trunk.name='pilotDetail';
 const small=group(rig);small.name='pilotLod';
 ball(small,jacket,0,.06,0,.253,.212,.155,7);
 ball(small,tone,0,.324,0,.198,.202,.173,7);
 ball(small,city===3?gold:ink,0,.445,0,.204,.101,.195,7);
 batch(small).castShadow=false;small.visible=false;
 const head=pilotFace(trunk,style,false,city);
 head.position.set(0,.342,0);head.scale.setScalar(classic?.832:.901);
 cyl(trunk,tone,0,.173,0,.09,.091,.173,9);
 ball(trunk,jacket,0,.025,-.033,.256,.186,.197,9);
 line(trunk,ivory,[[-.13,.165,.044],[0,.084,.157],[.13,.165,.044]],.018,6,4);
 const wheel=group(trunk,0,.076,.289);wheel.name='steering';
 mesh(wheel,geom('steering',()=>new T.TorusGeometry(.148,.019,5,14)),ink);
 rod(wheel,0x40546a,[-.143,0,0],[.143,0,0],.018);ball(wheel,ink,0,0,0,.052,.043,.033,7);
 for(let s of sides){
  rod(trunk,jacket,[.181*s,.101,-.051],[.166*s,.017,.112],.074,.065);
  rod(trunk,tone,[.166*s,.024,.101],[.137*s,.126,.269],.062,.041);
  ball(wheel,tone,.137*s,.052,0,.049,.05,.054,8)
 }
 batch(wheel).castShadow=false;batch(trunk).castShadow=false
}
// Motorista sentado. Los pies apoyan en las estriberas y las manos cierran
// sobre las empuñaduras. Solo el tronco y la cabeza siguen la suspensión.
function riderModel(g,style){
 const [tone,jacket,capColor,mark,pants]=uniforms[style],kind=style%3;
 g.name='pilot';
 const distant=group(g);distant.name='pilotLod';
 ball(distant,jacket,0,1.647,-.106,.308,.431,.215,7);
 ball(distant,capColor,0,2.183,.052,.295,.344,.291,8);
 ball(distant,tone,0,2.123,.211,.206,.208,.113,7);
 for(let s of sides){
  rod(distant,pants,[s*.286,1.326,-.193],[s*.423,.642,.124],.164,.104,6);
  rod(distant,jacket,[s*.25,1.883,.013],[s*.51,1.438,.497],.125,.066,6)
 }
 batch(distant).castShadow=false;distant.visible=false;
 const fixed=group(g);fixed.name='pilotDetail';
 const torso=group(fixed,0,1.337,-.226);torso.name='pilotTorso';
 loft(torso,jacket,[[-.019,.168,.136],[.036,.238,.179,.018],[.14,.251,.187,.034],[.206,.235,.172,.052],[.366,.261,.188,.106],[.477,.291,.181,.131],[.539,.286,.173,.166],[.612,.186,.136,.18],[.629,.122,.107,.188]],14,.886);
 cyl(torso,tone,0,.658,.168,.121,.111,.197,10);
 cyl(torso,kind===0?ink:mark,0,.608,.17,.157,.172,.071,14);
 loft(torso,ink,[[.042,.252,.196,.018],[.058,.265,.21,.022],[.115,.268,.206,.028],[.121,.257,.193,.03]],14,.841);
 if(kind===0){
  for(let s of sides)line(torso,mark,[[s*.117,.626,.256],[s*.143,.538,.322],[s*.149,.399,.292],[s*.132,.209,.225],[s*.124,.124,.198]],.027,8,5);
  loft(torso,mark,[[.191,.253,.19,.048],[.229,.258,.191,.061]],14,.865)
 }else if(kind===1){
  for(let s of sides){
   line(torso,ivory,[[s*.151,.612,.252],[s*.123,.534,.327],[0,.442,.327]],.033,6,4);
   line(torso,mark,[[s*.255,.519,.235],[s*.155,.469,.294],[0,.398,.304]],.027,6,5)
  }
 }else{
  ball(torso,mark,0,.601,.003,.245,.106,.194,10);
  for(let s of sides)line(torso,ivory,[[s*.114,.596,.289],[s*.104,.545,.337],[s*.093,.42,.327]],.012,5,4)
 }
 line(torso,ink,[[0,.616,.319],[0,.512,.342],[0,.373,.307],[0,.218,.247],[0,.123,.226]],.012,7,4);
 ball(torso,gold,0,.476,.347,.017,.031,.016,6);
 const head=pilotFace(torso,style,true);
 head.position.set(0,.888,.283);batch(torso);
 ball(fixed,pants,0,1.321,-.246,.285,.153,.219,11);
 for(let s of sides){
  const knee=[s*.388,1.026,.217],boot=[s*.438,.622,-.078];
  const hip=[s*.17,1.32,-.211],elbow=[s*.445,1.528,.078],handAt=[s*.511,1.439,.497];
  rod(fixed,pants,hip,knee,.175,.124,11);
  ball(fixed,pants,...knee,.132,.135,.125,9);
  rod(fixed,pants,knee,boot,.123,.089,10);
  rod(fixed,ink,boot,[s*.43,.791,.036],.097,.116,9);
  ball(fixed,ink,s*.433,.586,.029,.116,.108,.217,10);
  ball(fixed,ivory,s*.433,.532,.044,.119,.048,.215,10);
  line(fixed,mark,[[s*.521,.618,-.077],[s*.548,.562,.017],[s*.532,.588,.124]],.015,5,4);
  // La costura subraya el pliegue del codo.
  const shoulder=[s*.256,1.843,-.076];
  ball(fixed,jacket,...shoulder,.124,.135,.117,9);
  const cut1=shoulder.map((x,i)=>mix(x,elbow[i],.484));
  const cut2=shoulder.map((x,i)=>mix(x,elbow[i],.638));
  rod(fixed,jacket,shoulder,cut1,.127,.111,10);
  rod(fixed,mark,cut1,cut2,.111,.105,10);
  rod(fixed,jacket,cut2,elbow,.105,.092,10);
  ball(fixed,jacket,...elbow,.096,.094,.097,9);
  rod(fixed,jacket,elbow,handAt,.094,.069,9);
  rod(fixed,ink,[s*.489,1.46,.371],handAt,.079,.078,9);
  rod(fixed,mark,[s*.487,1.465,.358],[s*.492,1.457,.391],.084,.084,10);
  ball(fixed,ink,...handAt,.089,.086,.1,9);
  ball(fixed,0x32364a,s*.457,1.465,.56,.04,.05,.045,7)
 }
 batch(fixed)
}
function bike(g,city,region=city){
 const color=[0x08b7bd,0x1556bc,0xf84836,0xf7ae0b][city],alloy=0xc4cfd6,steel=0x2a3849;
 for(let s of sides){
  const z=.844*s;
  cyl(g,ink,0,.42,z,.411,.411,.218,20).rotation.z=PI/2;
  cyl(g,0x364758,0,.42,z,.284,.284,.252,18).rotation.z=PI/2;
  cyl(g,alloy,0,.42,z,.237,.237,.264,18).rotation.z=PI/2;
  cyl(g,steel,0,.42,z,.115,.115,.305,12).rotation.z=PI/2;
  const axle=group(g,0,.42,z);axle.name=s>0?'frontRim':'rearRim';
  for(let k of sides)for(let j=0;j<4;j++){
   const a=j*PI*.5;
   box(axle,steel,.137*k,.161*sin(a),.161*cos(a),.012,.054,.14).rotation.x=-a
  }
  batch(axle).castShadow=false;
  mesh(g,grid(14,4,(u,t)=>{
   const a=(u-.5)*2.282,r=.484-.024*(2*t-1)**2;
   return [(t-.5)*.31,.421+r*cos(a),z+r*sin(a)]
  }),color);
  rod(g,steel,[.142*s,.422,.844],[.142*s,1.441,.505],.069,.047);
  rod(g,alloy,[.142*s,.496,.818],[.142*s,.91,.679],.071,.066);
  rod(g,ink,[.199*s,.463,-.845],[.19*s,.697,.149],.084);
  rod(g,alloy,[.237*s,.467,-.799],[.203*s,1.151,-.491],.058);
  rod(g,ink,[.356*s,1.42,.49],[.649*s,1.743,.488],.026);
  ball(g,ink,.655*s,1.767,.492,.127,.085,.052,12);
  ball(g,0xc0eaf6,.655*s,1.767,.466,.112,.059,.042,9);
  rod(g,steel,[.214*s,.483,.044],[.556*s,.486,.044],.037);
  rod(g,alloy,[.631*s,1.425,.494],[.67*s,1.425,.494],.057,.052,10);
  for(let j=0;j<4;j++)box(g,0x788693,.26*s,.691+.061*j,.217,.057,.025,.385);
  line(g,0x332e35,[[s*.411,1.43,.493],[s*.339,1.289,.636],[s*.164,1.148,.56],[s*.135,.998,.483]],.015,7,4);
  rod(g,alloy,[s*.55,1.387,.573],[s*.441,1.411,.594],.018,.012,6);
  for(let j=0;j<3;j++)box(g,alloy,s*.286,.901+j*.062,.388,.025,.031,.271).rotation.x=.267;
  ball(g,0xc92c17,s*.159,.539,.835,.043,.074,.093,8);
  ball(g,0xe1e4e5,.18*s,.42,z,.019,.058,.058,8);
  ball(g,ink,s*.303,1.292,.635,.084,.089,.089,9);
  ball(g,0xffaa12,s*.303,1.295,.717,.063,.062,.042,9)
 }
 rod(g,alloy,[.285,.499,-1.063],[.281,.434,-.132],.092,.078,10);
 rod(g,ink,[.287,.5,-1.089],[.285,.5,-1.063],.058,.062,10);
 soft(g,steel,0,.729,-.066,.516,.66,.916,.55);
 soft(g,color,0,.985,.252,.633,.493,.764,.584);
 line(g,alloy,[[0,.791,.583],[0,.97,.65],[0,1.152,.618],[0,1.232,.443]],.018,9,5);
 line(g,ivory,[[0,.875,1.025],[0,.838,1.118],[0,.73,1.224]],.014,8,5);
 soft(g,ink,0,1.183,-.374,.599,.206,1.183,.52);
 box(g,0xe54032,0,1.119,-.953,.391,.109,.124);
 rod(g,ink,[-.637,1.425,.494],[.637,1.425,.494],.057);
 ball(g,color,0,1.346,.582,.289,.244,.205,13);
 ball(g,alloy,0,1.345,.675,.229,.202,.155,14);
 ball(g,0xffe488,0,1.346,.711,.197,.174,.134,18);
 ball(g,0xfff9d4,-.062,1.416,.825,.041,.025,.014,8);
 if([4,5,6,10,14].includes(region)){
  // Alforjas de cuero con hebilla y un bulto atado en el portaequipajes.
  for(let s of sides){
   box(g,0x86421e,s*.293,.941,-.727,.258,.427,.568);
   box(g,0xc17636,s*.302,1.073,-.73,.258,.189,.578);
   for(let k of sides){
    box(g,0x6e361b,s*.437,1.013,-.732+k*.143,.022,.292,.044);
    box(g,0xf9b943,s*.451,.97,-.732+k*.143,.023,.053,.066)
   }
  }
  rod(g,0xe4b067,[-.375,1.441,-.824],[.375,1.441,-.824],.182,.182,12);
  for(let k of sides)rod(g,0x663e25,[.213*k,1.441,-.824],[.26*k,1.441,-.824],.19,.19,12)
 }else if(city===2||city===3){
  const cargo=city===2?0x2060c5:0xe77022;
  soft(g,cargo,0,1.524,-.893,.783,.562,.567,.46);
  soft(g,cargo,0,1.809,-.893,.82,.113,.605,.381);
  box(g,0xffde61,0,1.719,-.894,.799,.032,.582);
  for(let j of sides)badge(g,j*.397,1.501,-.893,.157,city===2?emblem:emblemInk).rotation.y=j*PI/2
 }
 batch(g);contact(g,0,0,1.62,2.934)
}
// Referencias por instancia. La biblioteca comparte los lotes de geometría entre
// todos los conductores del mismo modelo. El nivel lejano siempre conserva ocupante.
const driverObjects=new WeakMap();
function animateVehicle(o,t,range,moving,id=-1){
 let rig=driverObjects.get(o);
 if(!rig||rig.id!==id){
  if(rig)rig.mount.removeFromParent();
  const mount=id<0?o.getObjectByName('pilot'):prop(o,'rider'+id,g=>riderModel(g,id));
  rig={id,mount,head:mount.getObjectByName('pilotHead'),detail:mount.getObjectByName('pilotDetail'),distant:mount.getObjectByName('pilotLod'),wheel:mount.getObjectByName('steering'),torso:mount.getObjectByName('pilotTorso')};
  if(id>=0){rig.front=o.getObjectByName('frontRim');rig.back=o.getObjectByName('rearRim')}
  driverObjects.set(o,rig)
 }
 const near=range<[23,32,43][prefs.quality];
 rig.detail.visible=near;rig.distant.visible=!near;
 if(id>=0)rig.front.visible=rig.back.visible=near;
 if(!near)return;
 const phase=t+(id>=0?id*1.38:o.id%7),nod=sin(phase*3.47),look=sin(phase*1.93);
 const bounce=moving?sin(phase*12.76):0;
 rig.head.rotation.set(.018*nod+.02*bounce,.104*look,.025*nod);
 if(id>=0){
  rig.torso.rotation.set(.022*nod+.015*bounce,.034*look,-.044*look);
  rig.torso.position.y=1.337+.008*nod+.008*bounce;
  rig.front.rotation.x=rig.back.rotation.x=moving?t*11.89:0
 }else{
  rig.wheel.rotation.z=moving?.123*look:0;
  rig.head.position.y=.342+.007*nod+.004*bounce
 }
}
function animateDriver(a,t){
 if(a.key!=='car'&&a.key!=='moto')return;
 const id=a.key==='moto'?(Math.floor(a.d*1.044)+a.lane+1+run.area)%uniforms.length:-1;
 animateVehicle(a.o,t,abs(a.o.position.z),a.moving,id)
}
function autoModel(g,id,region=0){
 const body=[0xee4945,0x15adae,0xfb739f,0x399ae7,0xf7b021][id%5],chrome=0xc9e1e9;
 soft(g,body,0,.651,0,2,.85,4.04,.386);
 windscreen(g,0,id%5,body);
 soft(g,ivory,0,1.846,-.07,1.718,.165,2.253,.43);
 if(id%5===4||id%5===1&&region===0){
  box(g,0x173242,0,1.938,.361,.566,.081,.279);
  box(g,0xffc024,0,2.036,.352,.517,.17,.221);
  for(let j=-2;j<=2;j++)cubPanel(g,0x162232,j*.086,2.038,.469,.047,.086);
  for(const s of sides)for(let j=-5;j<=5;j++){
   box(g,j%2?0x1a3440:ivory,s*1.03,.911,j*.137,.014,.098,.133)
  }
 }
 // Guardabarros continuos, nervio del capó y aletas traseras.
 const band=id%2?0x25495b:0xfff1c8;
 line(g,chrome,[[0,1.067,1.249],[0,1.088,1.563],[0,1.05,1.928],[0,.965,2.003]],.018,7,5);
 box(g,chrome,0,.543,2.078,.954,.029,.034);
 if(region===8||region===12){
  // Dos listones y equipaje de un viaje costero.
  for(const s of sides)box(g,0x715131,s*.408,1.084,-1.587,.077,.07,.799);
  box(g,0x9c532b,0,1.179,-1.543,1.039,.17,.519);
  for(const s of sides)box(g,0x4b3526,s*.337,1.181,-1.543,.072,.193,.534)
 }
 for(let s of sides){
  const x=s*.803;
  soft(g,body,x,.823,.01,.433,.523,3.931,.648);
  line(g,ivory,[[x,1.052,.935],[x,1.096,1.492],[x,1.03,1.893]],.016,6,5);
  line(g,band,[[s*1.021,.844,1.564],[s*1.025,.793,.167],[s*1.02,.891,-1.159],[s*.986,1.036,-1.836]],.049,10,4);
  line(g,chrome,[[s*.873,1.041,-1.065],[s*.902,1.194,-1.784],[s*.895,1.103,-1.979],[s*.839,.952,-2.012]],.043,9,5);
  box(g,chrome,s*1.011,1.002,.033,.048,.039,.211);
  rod(g,chrome,[s*.859,1.075,1.046],[s*1.025,1.202,1.002],.022,.026,6);
  ball(g,body,s*1.027,1.214,1.023,.086,.068,.084,8);
  ball(g,0xb5e2ef,s*1.027,1.214,.982,.082,.061,.022,8);
  box(g,chrome,s*.601,.449,2.103,.099,.283,.117);
  ball(g,0xffb32b,s*.778,.562,2.04,.072,.039,.041,8);
  box(g,chrome,s*.248,.737,2.101,.033,.343,.026);
  rod(g,chrome,[s*.019,.936,2.043],[s*.203,.985,2.005],.023,.012,6);
  soft(g,chrome,0,.398,s*2.02,2.063,.179,.208);
  box(g,chrome,s*1.003,.79,0,.048,.064,3.417);
  box(g,chrome,s*.821,1.382,0,.084,.816,.101);
  for(let j of sides){
   let z=j*1.287;
   const arch=Array.from({length:6},(_,i)=>[1.039*s,.424+.405*sin(PI*i/5),z+.421*cos(PI*i/5)]);
   line(g,chrome,arch,.024,9,4);
   cyl(g,black,.964*s,.39,z,.385,.385,.194,22).rotation.z=PI/2;
   cyl(g,ivory,1.063*s,.39,z,.281,.281,.041,18).rotation.z=PI/2;
   cyl(g,chrome,1.095*s,.39,z,.163,.163,.042,14).rotation.z=PI/2;
   ball(g,0x364750,1.11*s,.39,z,.018,.069,.069,8);
   for(let i=0;i<5;i++){
    const a=i*TAU/5;
    box(g,0x6f8594,1.117*s,.39+.119*cos(a),z+.119*sin(a),.011,.048,.031).rotation.x=a
   }
   ball(g,chrome,.718*s,.811,1.986*j,.194,.183,.126,15);
   ball(g,j>0?0xffdf86:0xfa2227,.718*s,.811,2.055*j,.147,.142,.101);
   if(j>0)ball(g,0xfffbd7,.701*s,.828,2.116,.111,.098,.044,10)
  }
 }
 box(g,ink,0,.704,2.031,.969,.356,.072);
 for(let j=-1;j<=1;j++)box(g,chrome,0,.7+j*.12,2.079,.98,.034,.038);
 box(g,0xffba2e,0,.44,2.146,.477,.184,.039);
 for(let k=-2;k<=2;k++)box(g,ink,k*.064,.445,2.17,k===0?.015:.033,.086,.014);
 ball(g,0xbd2925,0,.932,2.057,.042,.049,.031,8);
 batch(g);contact(g,0,0,3,5.1)
}
// Misma zona de contacto que un turismo, con carrocerías propias por ciudad.
function utilityVan(g,id,city,region=city){
 const port=city===3,trolley=city===1;
 const body=[0x058499,0xe94343,0x197cdc,0xffae16,0x249864][id];
 soft(g,ink,0,.43,0,1.942,.31,3.88,.51);
 soft(g,body,0,.826,.02,1.946,.787,4.026,.328);
 windscreen(g,city,id,body);
 soft(g,trolley?0x722b27:ivory,0,2.063,port?1.22:0,2.025,.23,port?1.67:4.078,.262);
 if(port){
  box(g,0x1f405b,0,.956,-.781,1.977,.844,2.336);
  for(let j=-3;j<=3;j++)box(g,body,0,1.278,-.784+j*.344,2.012,.678,.307);
  for(let j of sides){
   const x=.411*j;
   box(g,wood,x,1.737,-.918,.774,.786,1.148);
   for(let k of sides)box(g,0xffcc73,x+k*.27,1.737,-.918,.065,.803,1.172);
   box(g,0x233b4d,.9*j,1.585,.537,.094,1.102,.092)
  }
 }else{
  for(let j of sides)for(let k=-2;k<=2;k++){
   box(g,trolley?0xe89d42:ivory,.887*j,1.608,.897*k,.11,.867,.117);
   box(g,trolley?0xffd074:body,.904*j,1.269,.838*k,.116,.14,.824)
  }
  for(let j of sides)box(g,trolley?0xf4af52:ivory,j*.88,1.974,0,.131,.115,3.754);
  if(trolley){
   soft(g,0x9a442c,0,2.213,-.063,1.237,.221,3.54);
   for(let j=-3;j<=3;j++)box(g,0xffd475,0,2.325,j*.443,1.061,.038,.038);
   box(g,0xffda66,0,1.593,1.922,.093,.956,.043);
   soft(g,0x654025,0,2.107,2.009,1.23,.347,.131);
   const destination=region===4?'VIÑALES':region===6?'JARUCO':region===10?'MORÓN':id%2?'TRINIDAD':'YAYABO';
   label(g,destination,0,2.107,2.081,1.14,.223,'#522e1d','#ffedb1')
  }else{
   box(g,ivory,0,1.238,1.987,1.833,.211,.119);
   for(let j of sides)box(g,ivory,.981*j,.993,0,.056,.247,3.533);
   soft(g,0xffdf32,0,2.234,.367,.772,.203,.397)
  }
 }
 for(let j of sides){
  for(let k of sides){
   cyl(g,ink,.923*j,.384,1.287*k,.384,.384,.226,16).rotation.z=PI/2;
   cyl(g,0xc5dce6,1.048*j,.384,1.287*k,.203,.203,.046,16).rotation.z=PI/2
  }
  box(g,ink,.996*j,1.482,1.537,.206,.312,.21);
  box(g,0x98cdef,1.014*j,1.483,1.422,.14,.21,.034);
  ball(g,ink,.718*j,.811,2.024,.201,.201,.105);
  ball(g,0xd8e5ed,.718*j,.811,2.073,.181,.181,.092);
  ball(g,0xffefa2,.718*j,.811,2.111,.137,.137,.071);
  ball(g,0xff8836,.799*j,1.051,1.953,.071,.038,.054,7);
  rod(g,ink,[.202*j,1.279,1.931],[.548*j,1.401,1.893],.015,.012,5);
  box(g,trolley?0xf6c861:0xd7e4f5,.614*j,.424,2.122,.081,.279,.107)
 }
 box(g,ink,0,.822,2.029,.862,.341,.079);
 for(let j=-1;j<=1;j++)box(g,0xc5d7d7,0,.822+j*.103,2.081,.83,.034,.039);
 soft(g,trolley?0xf0ac44:0x94b2bc,0,.432,2.056,1.956,.188,.163);
 batch(g);contact(g,0,0,2.972,5.108)
}
// Un mismo volumen de obstáculo, dieciséis puestos. El género sigue fijo a la
// caja de la carretilla, no usa el generador de patrones del recorrido.
function marketCart(g,region){
 const canopy=[0xd82b41,0x138363,0x266ea8,0xe87114,0x428335,0xed545d,0x168774,0x207aca,
  0x087b99,0xc42c3c,0xd96b19,0x961f58,0x187f74,0x4774bf,0xba3426,0xf18116][region];
 const slat=0xc57c3c,rim=0x703b27;
 box(g,rim,0,.526,0,1.842,.178,1.253);
 box(g,wood,0,.754,0,1.911,.502,1.315);
 for(const s of sides){
  const x=s*.936;
  // Radios, buje y aros del carro.
  mesh(g,geom('marketWheel',()=>new T.TorusGeometry(.373,.053,5,16)),ink,x,.431,0).rotation.y=PI/2;
  for(let j=0;j<5;j++){
   const dy=.376*cos(PI*j/5),dz=.376*sin(PI*j/5);
   rod(g,slat,[x,.431+dy,dz],[x,.431-dy,-dz],.019,.019,4)
  }
  rod(g,rim,[x-s*.052,.431,0],[x+s*.068,.431,0],.096,.071,8);
  for(let j=0;j<3;j++)box(g,j===1?0xb8672b:slat,0,.603+.176*j,.659*s,1.941,.152,.074);
  for(const k of sides){
   box(g,rim,s*.881,.774,.688*k,.099,.612,.078);
   box(g,ivory,s*.88,.966,.731*k,.04,.039,.015)
  }
  rod(g,rim,[x,.793,-.427],[x,2.276,-.427],.052,.047,7);
  rod(g,rim,[x,1.843,-.427],[x,2.162,.526],.027,.034,6);
  box(g,rim,0,1.017,.638*s,1.931,.087,.091);
  box(g,slat,x,.977,0,.072,.168,1.265)
 }
 rod(g,rim,[-.956,2.205,.416],[.956,2.205,.416],.041,.041,6);
 for(let i=-4;i<=4;i++){
  const c=i%2?ivory:canopy;
  const x=.24*i;
  mesh(g,grid(2,6,(u,v)=>[x+.24*(u-.5),2.429-.128*(2*v-1)**2-.139*v+.015*sin(u*PI),.839-v*1.702]),c);
  // Volante de lona a ambos extremos. Se curva hacia el suelo.
  for(const s of sides){
   const y=s===1?2.303:2.164;
   mesh(g,grid(5,1,(u,v)=>[x+s*.24*(u-.5),y+.01-(1-v)*(.105+.079*sin(PI*u)),s*.846]),c)
  }
 }
 function leaf(x,y,z,a,c,size){
  const s=sin(a),k=cos(a);
  mesh(g,grid(2,3,(u,v)=>{
   const w=(u-.5)*sin(v*PI)*.16;
   return [x+s*size*v*.77+k*w,y+size*v-.087*v*v+.027*sin(u*PI),z+k*size*v*.77-s*w]
  }),c)
 }
 function clay(x,z,kind){
  const o=loft(g,kind?0xae4b25:0xf0974a,[[0,.117,.116],[.106,.173,.176],[.253,.154,.152],[.326,.082,.079],[.374,.103,.098]],9);
  o.position.set(x,1,z);
  cyl(g,0xffe8be,x,1.196,z,.176,.18,.036,9);
  cyl(g,0x653123,x,1.373,z,.082,.09,.015,9)
 }
 for(let j=0;j<10;j++){
  const i=j%5,x=(i-2)*.344,z=j<5?.283:-.236,y=1.021+.03*sin(j*2);
  if(region===2||region===11){
   clay(x,z,(i+region)%2);
   if(region===11&&j>=5){
    rod(g,0x206a39,[x,1.294,z],[x,1.621,z],.021,.011,4);
    for(let m=0;m<4;m++)ball(g,i%2?0xe53641:0xffbf13,x+.069*sin(m*PI/2),1.616+.069*cos(m*PI/2),z,.051,.068,.034,6)
   }
  }else if(region===4||region===13){
   // Gavillas atadas o haces de caña.
   const tint=region===4?0xae602b:0x90a740;
   const lift=region===4?.356:.447;
   cyl(g,tint,x,1+lift*.5,z,.147,.09,lift,7);
   cyl(g,0xffc465,x,1.162,z,.133,.136,.061,8);
   for(let k=-1;k<=1;k++){
    if(region===4)leaf(x,1.301,z,k*1.037,k?0x99522c:0xd48138,.23);
    else rod(g,0xe3cb82,[x,1.296,z+.012*k],[x+k*.095,1.638+.095*sin(i+k),z+.071*k],.043,.034,6)
   }
  }else if(region===7||region===8){
   // Barquitos artesanales y velas de dos paños.
   box(g,i%2?0xf7543b:0x2c799a,x,1.121,z,.286,.121,.18);
   rod(g,rim,[x,1.143,z],[x,1.602,z],.013,.011,5);
   for(const s of sides)mesh(g,grid(2,2,(u,v)=>[x+s*.126*(s===1?u:1-u)*(1-v),1.2+v*(s>0?.394:.294),z+.056*sin(u*PI)*(1-v)]),s<0?0xffb241:ivory)
  }else if(region===5){
   for(let a=0;a<3;a++)leaf(x,1.027,z,a*TAU/3,0x3d8e36,.325);
   for(let a=0;a<4;a++)ball(g,[0xff4455,0xffcd21,0xd52e69][i%3],x+.079*sin(a*PI/2),1.287+.081*cos(a*PI/2),z,.071,.079,.061,6);
   ball(g,0xffb527,x,1.28,z+.05,.054,.053,.046,6)
  }else if(region===3||region===9){
   const t=i%2?1:-1;
   rod(g,rim,[x,1,z],[x+t*.106,1.419,z],.033,.023,6);
   ball(g,i%2?0xffb933:canopy,x+t*.077,1.356,z,.141,.164,.147,8);
   cyl(g,ivory,x+t*.077,1.356,z,.144,.144,.037,8)
  }else if(region===6){
   rod(g,0xffc330,[x,1.017,z],[x+.064,1.455,z],.091,.064,8);
   for(let k=0;k<3;k++)leaf(x,1.046,z,k*TAU/3,0x779c34,.309)
  }else{
   const flesh=region===0?0xffb704:region===1?0xe44929:
    region===10?0xed9420:region===12?0x91b829:region===14?(i%2?0x992d23:0xe99a2c):0xf8ba3e;
   const tall=region===10||region===14;
   ball(g,flesh,x,y+.113,z,.165,tall?.246:.16,.171,8);
   if(region===10||region===14){
    for(let k=0;k<2;k++)cyl(g,region===14?0xb9561f:0xffcd48,x,y+.066+.126*k,z,.166,.165,.022,8);
    for(let k=0;k<5;k++)leaf(x,y+.248,z,k*TAU/5,k%2?0x469a3c:0x2a702d,k%2?.323:.258)
   }else{
    ball(g,flesh,x,y+.176,z-.201,.132,.147,.124,6);
    leaf(x,y+.265,z,i*2.31,0x40842e,.171)
   }
  }
 }
}
function obstacle(g,key,id,city=0){
 const region=city;
 city=[0,1,2,3,1,2,1,3,0,2,1,2,0,3,3,2][region];
 const steel=[0x27455b,0x4b3849,0x76231d,0x174461][city];
 const paintwork=[0xff551d,0xc52950,0xdb4823,0xfb9b15][city];
 if(key==='car'){
  if(!city||id===4)return autoModel(g,id,region);
  const body=group(g);utilityVan(body,id,city,region);
  body.scale.y=[1,.805,.81,.874][city];return
 }
 if(key==='moto')return bike(g,city,region);
 if(key==='gate'){
  for(let s of sides){
   box(g,steel,s*1.209,1.478,0,.108,2.96,.129);
   box(g,0xffba13,s*1.209,.206,0,.226,.412,.576)
  }
  box(g,paintwork,0,2.199,0,2.576,1.327,.296);
  for(let j=-3;j<=3;j++)box(g,ivory,j*.328,2.199,.164,.154,1.26,.064).rotation.z=-.228;
  box(g,steel,0,2.201,.211,1.106,1.11,.088);
  for(let s of sides)box(g,0xffdf1e,.182*s,2.212,.283,.208,.686,.082).rotation.z=-s*.691
 }else if(key==='barrel'&&city===2){
  for(const s of sides){
   const x=s*.488;
   loft(g,s<0?0xb54c2c:0xcd6031,[[0,.16,.16],[.085,.263,.263],[.37,.457,.457],[.65,.462,.462],[.845,.339,.339],[.987,.196,.196],[1.067,.22,.22]],16).position.x=x;
   cyl(g,0x803427,x,1.073,0,.255,.25,.067,16);
   cyl(g,stgoDark,x,1.106,0,.176,.176,.021,16);
   for(let y of [.487,.59])cyl(g,0xffbf68,x,y,0,.47,.47,.035,16)
  }
 }else if(key==='barrel'&&city===3){
  for(let s of sides){
   const x=s*.494;
   loft(g,0xe55826,[[0,.36,.36],[.79,.462,.462],[1.086,.427,.427]],12).position.x=x;
   for(let a=0;a<10;a++)rod(g,gold,[x+.367*sin(a*PI/5),.131,.367*cos(a*PI/5)],[x+.456*sin(a*PI/5),1.047,.456*cos(a*PI/5)],.029);
   cyl(g,0x413445,x,1.037,0,.471,.471,.112,16);cyl(g,0xffe6b9,x,1.111,0,.449,.449,.074,16)
  }
 }else if(key==='barrel'){
  for(let j of sides){
   let x=j*.476;
   loft(g,city===3?0xf88022:city===1?0xa85b26:0xc4642b,[[0,.386,.386],[.6,.474,.474],[1.148,.388,.388],[1.148,.001,.001]],16).position.x=x;
   for(let y of [.163,.951])cyl(g,steel,x,y,0,.448,.448,.12,16)
  }
 }else if(key==='crate'){
  box(g,city===3?0x116880:0xb76022,0,.511,0,1.762,1.021,1.244);
  for(let k=-2;k<=2;k++){
   box(g,k%2?0x854424:0x703a2b,k*.302,.519,.626,.022,.781,.023);
   box(g,k%2?0xce8037:0xe19442,k*.304,1.021,0,.286,.037,1.189)
  }
  for(let s of sides){
   box(g,0xf0a343,s*.797,.521,.605,.148,1.04,.181);
   box(g,0xf0a343,0,.519+s*.446,.62,1.766,.141,.181);
   box(g,0xffbd53,0,.556,.64,1.629,.119,.186).rotation.z=.516*s;
   for(let k of sides)box(g,steel,s*.799,.514+k*.417,.708,.099,.076,.057)
  }
 }else if(key==='cart'){
  marketCart(g,region)
 }else{
  for(let s of sides){box(g,steel,s*.852,.515,0,.142,1.03,.176);box(g,steel,s*.852,.107,0,.303,.213,.811)}
  box(g,paintwork,0,.724,0,2.254,.603,.131);
  for(let j=-3;j<=3;j++)box(g,ivory,j*.308,.724,.084,.132,.626,.046).rotation.z=-.398
 }
 batch(g);contact(g,0,0,2.75,1.931)
}

function citizen(g,id){
 let c=accents[id%5],sk=[0xd68a54,0xe5986b,0x884929][id%3];
 ball(g,c,0,1.023,0,.27,.367,.186);ball(g,sk,0,1.529,0,.197,.241,.2);
 ball(g,hair,0,1.659,0,.211,.136,.209);cyl(g,trim,0,1.707,0,.304,.304,.061);cyl(g,trim,0,1.796,0,.17,.2,.15);
 for(let j of sides){
  rod(g,sk,[.246*j,1.235,0],[.322*j,.701,.161*j],.075);
  let leg=group(g,.12*j,.859,0);leg.name="step";rod(leg,ink,[0,.03,0],[.004*j,-.732,0],.122,.089);
  ball(leg,ivory,0,-.776,.042,.113,.093,.174,9);batch(leg);ball(g,ink,j*.083,1.544,.179,.023,.029,.015,6)
 }
 batch(g);contact(g,0,0,1,.824)
}
