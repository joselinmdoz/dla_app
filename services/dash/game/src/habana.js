'use strict';
// Cada paseo tiene su plano determinista. Los comercios, la fauna y los hitos
// usan una semilla distinta de la que elige obstáculos y premios.
const habanaNames=['Malecón','Centro Habana','Paseo del Prado','La Habana Vieja','Plaza Vieja','Miramar','El Vedado','Avenida 23','La costa'];
const habanaRoutes=[
 [0,1,2,3,4,5,6,7,8],
 [0,6,7,5,4,3,2,1,8],
 [0,1,3,4,2,7,6,5,8],
 [0,2,4,3,1,6,7,5,8]
];
let habanaPlan;
function habanaBlock(d){
 const cell=max(0,Math.floor((d+6)/12)),lap=Math.floor(cell/90);
 const key=run?.scenery||0;
 if(!habanaPlan||habanaPlan.key!==key)habanaPlan={key,maps:new Map()};
 let plan=habanaPlan.maps.get(lap);
 if(!plan){
  const rand=seed((key^0x51fd7a)+lap*24117),route=habanaRoutes[lap?(1+((lap+key)%3)):0];
  plan=[];let start=lap*90;
  route.forEach((id,i)=>{
   const end=lap*90+(i+1)*10+(i===8?0:Math.floor(rand()*3)-1);
   plan.push({id,start,end,lap});start=end
  });
  if(habanaPlan.maps.size>=3)habanaPlan.maps.delete(habanaPlan.maps.keys().next().value);
  habanaPlan.maps.set(lap,plan)
 }
 return plan.find(q=>cell<q.end)
}
function habanaZone(d){return habanaNames[habanaBlock(d).id]}
// Asfalto con árido, huellas de ruedas y pintura desgastada. Comparte las
// coordenadas UV de los adoquines, incluido el relieve real de los baches.
function habanaAsphalt(){
 const t=texture(512,512,(c,w,h)=>{
  let r=seed(921),W=c.canvas.width,H=c.canvas.height,a=c.createImageData(W,H);
  const rows=Array.from({length:H},(_,j)=>[4*sin(j*TAU/H),4*sin(j*4*TAU/H),4*cos(j*4*TAU/H)]);
  for(let x=0;x<W;x++){
   const X=x/W,s=sin(X*TAU*3),b=cos(X*7),k=sin(X*7),rut=8*pow(abs(cos(X*TAU*3)),8);
   for(let y=0;y<H;y++){
    const i=(y*W+x)*4,m=rows[y];
    let value=116+s*m[0]+m[1]*b+m[2]*k+rut+28*(r()-.5)+(r()<.031?(r()>.6?-19:26):0);
    a.data[i]=value;a.data[i+1]=value+8;a.data[i+2]=value+16;a.data[i+3]=255
   }
  }
  c.putImageData(a,0,0);
  c.scale(.5,.5);w=h=1024;
  const shade=c.createLinearGradient(0,0,w,0);
  for(const [x,k] of [[0,.62],[.06,.12],[.16,0],[.84,0],[.94,.12],[1,.62]])shade.addColorStop(x,'rgba(23,29,48,'+k+')');
  c.fillStyle=shade;c.fillRect(0,0,w,h);
  for(let s of [1,2]){
   c.fillStyle='#fff5cae6';
   c.fillRect(s===1?35:982,0,7,h);
   const x=s*w/3-5;
   for(let y=60;y<h;y+=256){
    c.fillRect(x,y,10,120);
    c.fillStyle='#72768884';
    for(let j=0;j<64;j++)c.fillRect(x+r()*10,y+r()*120,r()*2.4,r()*4);
    c.fillStyle='#fff5cae6'
   }
  }
 });
 t.wrapS=t.wrapT=T.RepeatWrapping;
 return t
}
const habanaSurfaces=[.95,.54,.18,0,.06,.7,.83,1,.93];
// Un valor negativo indica tierra compactada, cero es adoquín, positivo es asfalto.
// El índice es el id geográfico, sin depender del orden aleatorio en otra vuelta.
const cubPavement=[
 habanaSurfaces,
 [0,.03,.11,-.76,-.35,-.92,.18,0,.31,.51],
 [.08,0,-.34,.12,.78,.39,.04,.54],
 [.55,.05,.23,.46,.92,.17,.74,.99,.59],
 [-.44,-.86,.05,.87,-.24,-.65,-.93,-.22],
 [.13,-.53,-.86,.37,.68,-1,.96,-.59],
 [.64,.21,.87,-.84,-.27,.73,.95,-.62],
 [.91,.08,.21,.61,1,-.48,.79,.56],
 [.68,.88,.4,.03,.23,.95,.99,.78],
 [.05,.15,.63,-.63,.22,0,1,.87],
 [.14,.56,.98,.69,.83,-.79,.05,.24],
 [.44,.09,.21,.99,-.44,-.92,.72,.13],
 [-.16,.14,.03,.29,-.57,.34,.95,-.81],
 [.09,.23,.04,.13,.77,.92,-.71,-.94],
 [-.37,.46,.8,-.85,.91,.1,.39,-.49],
 [.31,.59,-.23,.77,-.81,.62,.94,-.15]
];
function cubTierra(){
 const tex=texture(512,512,(ctx,w,h)=>{
  const r=seed(76543),p=ctx.createImageData(w,h);
  for(let x=0;x<w;x++){
   const u=x/w,groove=Math.cos((6*u-.5)*TAU),edge=Math.pow(2*u-1,4);
   for(let y=0;y<h;y++){
    const i=(x+y*w)*4,a=TAU*y/h;
    const light=14*groove-39*edge+8*cos(6*a+x*.18)+6*sin(a+x*.04)+36*(r()-.5);
    p.data[i]=194+light;p.data[i+1]=130+light;p.data[i+2]=83+light;p.data[i+3]=255
   }
  }
  ctx.putImageData(p,0,0);
  for(let i=0;i<1521;i++){
   const x=r()*w,y=r()*h,rad=.35+r()*1.65;
   ctx.fillStyle='#78412b80';ctx.fillRect(x,y,rad,rad*.85);
   ctx.fillStyle='#ffd99492';ctx.fillRect(x,y-.4,rad,.9)
  }
  for(const x of [171,341])for(let y=31;y<h;y+=128){
   ctx.fillStyle='#fff3c8b8';ctx.fillRect(x-2,y,4,60)
  }
 });
 tex.wrapS=tex.wrapT=T.RepeatWrapping;
 return tex
}
let habanaPaving;
function cubAtmosphere(d,n,ahead){
 if(!habanaPaving)habanaRoad(d);
 const road=cubPavement[run.area],at=roadMesh.userData.at??d;
 const weights=habanaPaving.hWeights.value,steps=habanaPaving.hSteps.value;
 let last=segments.get(n-1).zone,i=1;
 weights.setScalar(road[last]);steps.setScalar(999);
 for(let block=n;block<=n+ahead&&i<4;block++){
  const id=segments.get(block).zone;
  if(id===last)continue;
  steps.setComponent(i-1,block*12-6-at);
  weights.setComponent(i++,road[id]);
  last=id
 }
 // Ciclos de luz largos para que una transición de tramo no produzca parpadeos.
 const phase=run.area*2.39+d*TAU/(1152+run.area*19);
 const dusk=[0,.18,.78,.47,.26,.37,.64,.38,.22,.66,.28,.72,.34,.52,.35,.19][run.area];
 const warm=dusk*pow(.5+.5*cos(phase),2);
 sky.material.uniforms.sunset.value=.025+warm;
 sun.color.set(0xffefce).lerp(cubEvening,warm);
 hemi.color.set(0xe9f6ff).lerp(cubAmbient,warm);
 scene.fog.color.set(0xabe7ff).lerp(cubHaze,warm)
}
const cubEvening=new T.Color(0xffab69),cubAmbient=new T.Color(0xffd2b9),cubHaze=new T.Color(0xffce97);
function habanaRoad(d){
 if(!habanaPaving){
  habanaPaving={hStreet:{value:habanaAsphalt()},hGravel:{value:cubTierra()},hSteps:{value:new T.Vector3()},hWeights:{value:new T.Vector4()}};
  const mat=roadMesh.material,base=mat.onBeforeCompile;
  mat.onBeforeCompile=function(shader,renderer){
   base.call(this,shader,renderer);
   Object.assign(shader.uniforms,habanaPaving);
   shader.vertexShader='uniform vec3 hSteps;uniform vec4 hWeights;varying vec2 hSurface;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec3 hBlend=smoothstep(vec3(-9.),vec3(9.),vec3(-position.z)-hSteps);
    vec4 asphalt=max(hWeights,vec4(0.)), gravel=max(-hWeights,vec4(0.));
    hSurface=vec2(asphalt.x+dot(hBlend,asphalt.yzw-asphalt.xyz),gravel.x+dot(hBlend,gravel.yzw-gravel.xyz));`);
   shader.fragmentShader='uniform sampler2D hStreet;uniform sampler2D hGravel;varying vec2 hSurface;\n'+shader.fragmentShader.replace('#include <map_fragment>',`vec4 surface=texture2D(map,vMapUv)*(1.-hSurface.x-hSurface.y)+texture2D(hStreet,vMapUv)*hSurface.x;
    if(hSurface.y>0.)surface+=texture2D(hGravel,vMapUv)*hSurface.y;
    diffuseColor*=surface;`)
  };
  mat.needsUpdate=true
 }
 const weights=habanaPaving.hWeights.value,steps=habanaPaving.hSteps.value;
 let b=habanaBlock(d-26);
 for(let j=0;j<4;j++){
  weights.setComponent(j,habanaSurfaces[b.id]);
  if(j<3){steps.setComponent(j,b.end*12-6-(roadMesh.userData.at??d));b=habanaBlock(b.end*12)}
 }
}
// Los mástiles, los kioscos y las señales están siempre fuera del área de juego.
function insigniaCuba(g){
 const m=new T.MeshPhongMaterial({map:texture(384,192,(c,w,h)=>{
  c.fillStyle='white';c.fillRect(0,0,w,h);c.fillStyle='#1049a4';
  for(let i=0;i<=4;i+=2)c.fillRect(0,i*h/5,w,h/5);
  c.fillStyle='#de2241';c.beginPath();c.moveTo(0,0);c.lineTo(.866*h,h/2);c.lineTo(0,h);c.fill();
  c.fillStyle='white';c.beginPath();
  for(let j=0;j<10;j++){let r=h*(j%2?.056:.143);c.lineTo(.28867*h+r*sin(j*PI/5),h/2-r*cos(j*PI/5))}c.fill()
 }),side:T.DoubleSide});
 m.userData.cityOwned=true;
 cyl(g,0x24485d,0,2.69,0,.046,.083,5.37);
 for(let y of [.09,.23,5.4])cyl(g,trim,0,y,0,y>3?.077:.156,y>3?.096:.173,.106);
 ball(g,gold,0,5.49,0,.096);
 batch(g);
 const o=mesh(g,grid(20,4,(t,v)=>[t*2.55,3.97+v*1.275-.31*t*t+.064*t*cos(t*8),.31*t*sin(t*11+v*.57)]),m);
 o.name='estrella';o.castShadow=false
}
function habanaWalk(g,id){
 const park=id===4,beach=id===8,street=id===0,grass=id===5||id===6;
 const pavement=park?0xedba82:street?0xd7c9bb:beach?0xf3d5a5:grass?0xb6b598:id===3?0xc29179:0xc0bab2;
 box(g,pavement,street?1.68:3.04,-.658,0,street?3.68:6.48,1.563,13.79);
 // Encajar las juntas interiores en las curvas y ocultar el fondo marino.
 box(g,0x635c60,-.238,-.412,0,1.075,.301,14.12);
 for(let k=-3;k<=3;k++)box(g,id===3?0xa67662:0xa09d93,1.748,.125,k*1.96,3.154,.004,.024);
 for(let k=1;k<=2;k++)box(g,id===3?0xa67662:0xa09d93,k*1.34,.125,0,.023,.004,13.76);
 for(let k=-4;k<=4;k++)box(g,id===3?0xd4b59c:(id===7||id===1||id===6)&&k%2?0xf9c74d:0xf0ece3,.032,.115,k*1.377,.33,.25,1.364);
 box(g,0x746f6a,.201,.123,0,.026,.022,13.8);
 if(park||id===3||id===1)cubTile(g,.783,.137,id);
 if(park){
  box(g,0xebbf8b,9.81,-.772,0,15.5,1.751,15);
  for(let x of [2.07,2.26,3.85,4.03])box(g,0x9f5a43,x,.129,0,.114,.016,12.18);
  for(let s of sides)box(g,0x9f5a43,3.048,.134,s*5.132,1.97,.017,.119)
 }else if(grass){
  box(g,0x77ae42,4.758,.143,0,4.9,.109,13.751);
  for(let x of [2.29,3.766])box(g,trim,x,.166,0,.192,.115,13.48);
  for(let i=-1;i<=1;i++)box(g,0xdfbb8a,4.774,.208,i*.584,5.11,.067,.569)
 }else if(street){
  box(g,0xb39678,3.13,-1.84,0,.726,5.42,13.6);
  for(let k=-4;k<=4;k++){
   let x=k*1.51;
   box(g,k%2?0xd6bd98:0xd3b892,3.125,.473,x,.862,.678,1.5);
   box(g,0xffeed3,3.11,.911,x,.94,.219,1.5);
   box(g,0xb29970,3.11,.813,x,.937,.057,1.5)
  }
  for(let s of sides){
   cyl(g,blue,2.55,.332,s*3.3,.079,.123,.431,8);
   cyl(g,blue,2.55,.546,s*3.3,.159,.156,.095,8)
  }
 }else if(beach){
  box(g,0xffdb8e,9.41,-1.58,0,14.5,2.84,15.18).rotation.z=-.203;
  for(let k=-4;k<=4;k++)ball(g,k%2?0x947261:0xad8974,5.63+.45*sin(k*1.36),.049,k*1.522,.98,.412,1.19,7)
 }
 batch(g)
}
function habanaPublicSign(o,id){
 const color=id===0||id===8?0x00677f:id===3||id===4?0x934533:0x073d76;
 cyl(o,blue,0,1.697,0,.071,.096,3.37,9);
 for(let y of [.24,2.89])cyl(o,trim,0,y,0,.124,.126,.082);
 box(o,color,0,3.524,0,3.578,.933,.145);
 for(const s of sides){
  box(o,trim,0,3.524+s*.41,.08,3.42,.038,.026);
  box(o,trim,s*1.703,3.524,.08,.039,.833,.026)
 }
 label(o,habanaNames[id].toUpperCase(),0,3.531,.094,3.291,.59,'#'+col(color).getHexString());
 batch(o)
}
function habanaGazebo(g,id){
 const c=id===1?0xde5639:0x0d9893;
 cyl(g,0xb3663b,0,1.23,0,.05,.088,2.49);
 for(let i=0;i<10;i++){
  let a=i*PI/5;
  mesh(g,grid(2,3,(u,t)=>{const r=1.5*(1-t)+.057;return [r*sin(a+u*PI/5),2.154+.574*t+.064*sin(u*PI),r*cos(a+u*PI/5)]}),i%2?ivory:c)
 }
 batch(g)
}
function habanaBuildings(g,id){
 const r=seed(377+id*1321);
 for(let x=-1;x<=1;x++){
  const h=6+18*r(),body=choose([0xe6bc90,0xffe5a4,0x9fccd7,0xb2d0ba,0xfec4b0],r);
  box(g,body,x*5.9,h*.5-.35,0,5.961,h+.7,5.24);
  for(let y=3;y<h-.33;y+=2.69){
   box(g,0x6595a3,x*5.9,y,2.633,5,1.213,.052);
   box(g,trim,x*5.9,y-.686,2.711,5.34,.179,.31)
  }
  box(g,trim,x*5.9,h,0,6.022,.336,5.354)
 }
 batch(g).castShadow=false
}

// Medios puntos de vitral, guardapolvos, persianas de madera y portales.
function habanaVitral(g,x,y,z,R){
 const hues=[0xe18f26,0x26a5b8,0x416bb5,0xdd5553,0x28c695];
 for(let k=0;k<7;k++){
  const p=(t,r)=>[x+sin(t)*r,y+cos(t)*r,z+.022];
  mesh(g,grid(3,1,(u,t)=>p((k+u-3.5)*PI/7,t*R*.911)),hues[k%5]);
  rod(g,trim,p((k-3.5)*PI/7,.035),p((k-3.5)*PI/7,R),.029,.023,4)
 }
 cyl(g,trim,x,y,z+.038,R*.245,R*.245,.079,10).rotation.x=PI/2;
 box(g,trim,x,y,z+.052,R*2,.11,.079)
}
function habanaArcade(g,x,y,z,color){
 mesh(g,grid(11,1,(u,t)=>[x-1.74*cos(u*PI),y+mix(2.14+1.504*sin(u*PI),3.89,t),z]),color);
 mesh(g,grid(11,1,(u,t)=>[x-1.74*cos(u*PI),y+2.14+1.504*sin(u*PI),z-1.32*t]),0xb78e68);
 mesh(g,grid(11,1,(u,t)=>[x-(1.742+t*.135)*cos(u*PI),y+2.14+(1.504+t*.136)*sin(u*PI),z+.037]),trim);
 box(g,trim,x,y+3.633,z+.079,.281,.418,.247)
}
function habanaColonial(g,id){
 const r=seed(7899+id*501),levels=2+(id%3===0?1:0),h=3.956+(levels-1)*3.248;
 const wall=[0x16b3b1,0xfb8464,0x64b4de,0xf7aa35,0x70bd89,0xe6798b,0x72bcd3,0xea905d,0x30a193,0xf3bd43,0xe896a1,0xbeb1dc][id];
 const shutter=choose([0x159280,0x286687,0x286180,0x8d5035,0x54914e],r),railing=choose([0x153d43,0x133654,0x773930],r);
 const roof=id%4===1,portal=id%3!==2;
 box(g,wall,0,h/2-.63,-2.953,12.02,h+1.26,5.906);
 box(g,0xa58265,0,1.949,.026,11.967,3.87,.057);
 for(let s of sides){
  box(g,trim,s*5.746,h*.5,.121,.42,h,.31);
  box(g,trim,0,h+s*.226,.066,12.263,.138,.511)
 }
 for(let i=-1;i<=1;i++){
  let x=i*3.826;
  arch(g,x,.153,.121,2.88,1.89,trim,i?0x185372:0x684435,false);
  habanaVitral(g,x,2.04,.271,1.286);
  for(let s of sides){
   box(g,i?0x218399:wood,x+s*.565,1.06,.247,1.06,1.491,.076);
   if(!i){
    box(g,0x764024,x+s*.582,1.167,.295,.79,1.349,.073);
    ball(g,gold,x+s*.215,1.192,.334,.056,.073,.04,6)
   }
  }
  if(portal)habanaArcade(g,x,0,1.782,wall);
  for(let lv=1;lv<levels;lv++){
   const y=4.063+(lv-1)*3.248;
   box(g,trim,x,y+1.288,.083,2.16,2.747,.17);
   box(g,blue,x,y+1.3,.202,1.857,2.516,.104);
   box(g,0x2d7d93,x,y+1.629,.268,1.745,1.671,.045);
   box(g,trim,x,y+2.809,.139,2.44,.174,.39);
   box(g,trim,x,y+1.363,.309,.084,2.44,.039);
   box(g,trim,x,y+1.951,.314,1.838,.101,.051);
   for(let s of sides){
    const X=x+1.321*s;
    box(g,shutter,X,y+1.377,.196,.631,2.643,.123);
    for(let j=0;j<6;j++)box(g,shutter,X,y+.413+j*.373,.284,.59,.103,.125).rotation.x=-.52
   }
   if(lv===1&&((i&&id%2===0)||!i)){
    box(g,wood,x,y+.79,2.04,1.869,.336,.426);
    for(let j=0;j<10;j++){
     const X=x-.813+j*.177;
     ball(g,leaves[j%5],X,y+1.012+.043*sin(j*2),2.03,.224,.178,.224,6);
     if(j%2===0)ball(g,id%3?0xff3261:0xffcb12,X+.06,y+1.147,2.165,.154,.127,.154,6)
    }
   }
  }
 }
 for(let j=-1.5;j<=1.5;j++){
  const x=j*3.826;
  cyl(g,trim,x,1.267,1.727,.191,.26,2.356,9);
  for(let y of [.314,2.179])box(g,trim,x,y,1.726,.634,.341,.643);
  if(!portal)box(g,trim,x,3.008,1.728,.365,1.857,.382)
 }
 for(let lv=1;lv<levels;lv++){
  const y=3.96+(lv-1)*3.248,z=lv===1?1.984:1.131;
  box(g,trim,0,y,z*.471,12.03,.243,z+.217);
  box(g,railing,0,y+.306,z,11.89,.068,.067);
  box(g,railing,0,y+1.122,z,11.935,.096,.107);
  for(let i=-16;i<=16;i++){
   box(g,railing,i*.362,y+.62,z,i%5?.052:.121,1.023,.061);
   if(i%4===2||i%4===-2)for(let s of sides)
    box(g,railing,i*.362+s*.19,y+.695,z+.034,.052,1.059,.062).rotation.z=.618*s
  }
  for(let s of sides)box(g,railing,s*5.803,y+1.119,z/2,.085,.106,z)
 }
 for(let j=0;j<3;j++)box(g,j===1?wall:trim,0,h+.131*j,-2.713,12.18+j*.175,.167,6.061+j*.169);
 if(roof)tileRoof(g,h+.372);
 else {
  box(g,trim,0,h+1.234,.071,12.09,.148,.28);
  for(let i=-10;i<=10;i++)cyl(g,trim,i*.567,h+.782,.065,.097,.162,.906,6)
 }
 if(!portal){
  let c=choose(accents,r);
  for(let k=-8;k<=8;k++){
   box(g,k%2?trim:c,k*.551,3.297,2.098,.552,.116,1.73).rotation.x=.372;
   box(g,k%2?trim:c,k*.551,2.849,2.88,.55,.327,.114)
  }
 }
 batch(g)
}
function habanaModern(g,id){
 const tall=id>=9,art=!tall&&id%3===0;
 const wall=[0xfad891,0xe99d8a,0x84c8bb,0x47abd0,0x6cc4c5,0xf79954,0xe45f61,0xf1bcb4,0x92c5de][id%9];
 const trim2=art?0xffc94e:trim,c=[0xd54840,0x218797,0x237888,0xe04a2e,0x127475,0xffca48][id%6];
 const floors=tall?4+id%4:2+(id%2),h=3.8+floors*2.731;
 box(g,wall,0,h/2-.472,-3.53,11.904,h+.944,6.974);
 box(g,0x164e67,0,1.862,.021,10.879,3.449,.134);
 for(let j=-3;j<=3;j++){
  box(g,0x41859d,1.455*j,2.448,.104,1.32,1.593,.046);
  cubPanel(g,0x74b6bf,j*1.455+.22,2.449,.134,.148,1.468,-.37);
  cubPanel(g,0x599dab,j*1.455+.39,2.572,.134,.062,1.214,-.37);
  box(g,trim,1.455*j,1.786,.129,.091,3.321,.057);
  if(j%2)box(g,trim,1.763*j,1.837,1.615,.398,3.522,.544)
 }
 const slab=(y,w,depth,c,h=.18)=>{
  const o=loft(g,c,[[-h*.5,.021,.031],[-h*.5,w,depth],[h*.5,w,depth],[h*.5,.01,.011]],18,.429);
  o.position.set(0,y,.064)
 };
 slab(3.494,6.077,2.12,0xc77942,.403);slab(3.755,6.132,2.201,trim2);
 for(let j=0;j<floors;j++){
  const y=4.091+2.731*j;
  box(g,0x153442,0,y+1.081,.052,10.642,1.956,.221);
  for(let i=-4;i<=4;i++){
   box(g,j%2?0x347e96:0x3e879f,i*1.116,y+1.339,.187,1.023,1.147,.042);
   box(g,trim,i*1.116,y+.996,.212,.068,1.793,.039)
  }
  if(tall){
   box(g,trim,0,y-.12,.703,11.589,.254,1.785);
   box(g,id%2?wall:0x52a0a9,0,y+.343,1.544,11.526,.771,.105);
   box(g,trim2,0,y+.773,1.545,11.584,.097,.124);
   for(let i=-2;i<=2;i++)box(g,trim,i*2.297,y+1.273,1.548,.158,2.666,.121)
  }else{
   slab(y-.138,6.022,1.556,trim2);
   slab(y+.315,5.918,1.386,c,.794);slab(y+.77,6.032,1.44,trim2,.096)
  }
 }
 if(art){
  for(let i=-2;i<=2;i++){
   const H=h+2.6-abs(i)*.923;
   box(g,i%2?c:trim2,i*.424,(H+3.919)/2,1.654,.432,H-3.919,.344)
  }
  for(let s of sides)box(g,c,s*5.581,h*.5,.214,.492,h+.708,.386)
 }
 slab(h+.181,6.14,1.461,trim,.366);
 slab(h+.483,6.073,1.416,c,.245);
 box(g,wall,0,h+.82,-3.336,7.262,1.912,4.413);
 if(tall){
  cyl(g,0xa88c68,-1.95,h+2.127,-3.44,1.382,1.387,2.021,12);
  for(let y of [1.896,3.121])cyl(g,trim,-1.95,h+y,-3.44,1.421,1.421,.184,12);
  cyl(g,blue,2.45,h+3.853,-3.78,.046,.083,5.047,6);
  for(let j=0;j<3;j++)box(g,blue,2.45,h+5.978-.49*j,-3.78,1.442-j*.334,.039,.063)
 }
 const title=['CINE REX','BATIDOS','MÚSICA','TEATRO','HELADOS','TALLER','CINE SOL','PANADERÍA','CAFÉ','LA RAMPA','HOTEL','LAS OLAS','FLORERÍA','LIBROS','CAFETERÍA','SABORES','JUGOS','HOTEL'][id];
 box(g,c,0,3.459,2.148,5.841,.951,.312);
 label(g,title,0,3.456,2.313,5.448,.763,'#'+col(c).getHexString());
 for(let s of sides)box(g,trim2,0,3.467+s*.483,2.167,6.033,.073,.352);
 batch(g)
}
function habanaVilla(g,id){
 const c=[0x84bebc,0xf7bf82,0xf4caba,0xbedbab,0xf4d671,0x9bd2ea][id%6];
 const high=id%3!==1,top=high?6.953:3.962;
 box(g,c,0,top*.5-.36,-2.8,11.641,top+.72,5.6);
 tileRoof(g,top);
 for(let i=-1;i<=1;i++){
  const x=i*3.512;
  arch(g,x,.243,.079,2.324,1.909,trim,i?blue:wood);
  if(high)arch(g,x,3.877,.08,1.97,1.55,trim,blue);
  box(g,trim,x,1.397,.203,.091,2.28,.106);
  for(let s of sides)box(g,0x137769,x+1.319*s,1.62,.19,.445,2.392,.128)
 }
 for(let i=-1.5;i<=1.5;i++){
  const x=i*3.518;
  cyl(g,trim,x,1.931,1.426,.167,.25,3.529,8);
  for(let y of [.494,3.385])box(g,trim,x,y,1.408,.587,.436,.576)
 }
 box(g,trim,0,3.674,.917,11.883,.308,2.271);
 for(let s of sides){
  for(let x of [1.236,5.854]){
   box(g,c,x*s,.898,3.279,.556,1.461,.573);
   box(g,trim,x*s,1.637,3.279,.684,.147,.678);
   ball(g,ivory,x*s,1.897,3.279,.212,.221,.206,8)
  }
  box(g,trim,3.486*s,.398,3.277,4.394,.49,.275);
  box(g,blue,3.486*s,1.308,3.277,4.394,.059,.085);
  for(let k=0;k<13;k++)box(g,blue,(1.617+.318*k)*s,.986,3.277,.039,.941,.04);
  for(let k=0;k<3;k++)ball(g,leaves[k],(2.376+k*1.213)*s,.859,2.711,.875,.781,.688,8)
 }
 batch(g)
}
// Fuentes, quioscos y elementos del paseo. Cada conjunto rígido se hornea
// una sola vez. Los objetos clonados comparten mallas y materiales.
function habanaFountain(g){
 const bluePool=0x22b8cb;
 for(let [y,top,bottom,h,color] of [[.24,2.36,2.484,.187,0xb7865b],[.516,2.283,2.15,.544,trim],[.768,2.412,2.35,.119,0xf1b872],[.858,2.192,2.192,.089,bluePool],[1.148,.266,.592,.77,trim],[1.687,1.248,.346,.372,trim],[1.934,1.304,1.304,.089,bluePool],[2.252,.208,.389,.627,trim],[2.649,.748,.248,.334,trim],[2.837,.688,.688,.082,bluePool]])cyl(g,color,0,y,0,top,bottom,h,24);
 for(let j=0;j<12;j++){
  const a=j*TAU/12;
  const jet=h=>[h*sin(a),.91+(1.91-h)*1.551-(1.91-h)**2*.664,h*cos(a)];
  line(g,0x8ae9ed,[1,1.34,1.65,1.918].map(jet),.052,7,4);
  ball(g,0xc1f9ff,1.91*sin(a),.927,1.91*cos(a),.201,.107,.213,7);
  if(j%2)line(g,0xcafffe,[[0,2.716,0],[.255*sin(a),3.324,.255*cos(a)],[.581*sin(a),2.84,.581*cos(a)]],.044,8,4)
 }
 batch(g)
}
function habanaBench(g){
 for(let i=-2;i<=2;i++){
  box(g,wood,0,.49,i*.122,2.49,.103,.113);
  box(g,wood,0,.946+i*.125,-.256-i*.021,2.479,.109,.101)
 }
 for(let s of sides){
  let x=s*.856;
  for(let j of sides)rod(g,0x173a43,[x,.047,.287*j],[x,.476,.145*j],.062);
  rod(g,0x173a43,[x,.398,-.194],[x,1.249,-.414],.066)
 }
 batch(g)
}
function habanaLion(g){
 const c=0x487468;
 box(g,trim,0,.49,0,1.377,.768,1.902);
 for(let y of [.232,.892])box(g,0xc2976f,0,y,0,1.532,.176,2.03);
 ball(g,c,0,1.341,-.095,.475,.432,.788,10);
 for(let s of sides){
  ball(g,c,s*.256,1.096,.438,.123,.131,.457,8);
  ball(g,c,s*.263,1.542,.506,.105,.168,.182,7)
 }
 ball(g,0x284b4c,0,1.734,.467,.453,.443,.462,9);
 ball(g,c,0,1.74,.798,.295,.275,.216,10);
 ball(g,c,0,1.644,.926,.233,.158,.183,8);
 ball(g,blue,0,1.692,1.07,.077,.046,.062,6);
 for(let s of sides){
  ball(g,c,.243*s,1.962,.741,.074,.118,.077,7);
  ball(g,0x183e34,.133*s,1.815,.955,.041,.036,.035,7)
 }
 batch(g)
}
function habanaAvenueLamp(g,id){
 const c=id?0x0b6374:blue;
 cyl(g,c,0,3.422,0,.082,.116,6.743,8);
 for(let i=0;i<3;i++)cyl(g,0xe7c773,0,.281+i*.311,0,.161-i*.016,.168-i*.014,.224,8);
 line(g,c,[[0,6.613,0],[.07,7.083,0],[.551,7.388,0],[1.893,7.46,0]],.071,9,6);
 ball(g,c,1.932,7.431,0,.548,.146,.223,9);
 ball(g,ivory,1.945,7.326,0,.412,.103,.185,9);
 if(id){
  box(g,0x1a2e3b,0,3.479,.208,.55,1.59,.327);
  for(let i=-1;i<=1;i++){
   cyl(g,[0x1fe797,0x603c2b,0x611b2d][i+1],0,3.491+i*.466,.399,.171,.174,.084,10).rotation.x=PI/2;
   box(g,blue,0,3.717+i*.469,.411,.44,.042,.348)
  }
 }
 batch(g)
}
function habanaVendorCart(g,id){
 const hue=id?0x00acb3:0xed572e;
 box(g,hue,0,.792,0,1.869,.597,.951);
 for(let s of sides){
  cyl(g,ink,.732*s,.397,-.351,.389,.389,.095,13).rotation.x=PI/2;
  cyl(g,0xb8dae0,.732*s,.397,-.407,.272,.272,.034,12).rotation.x=PI/2;
  for(let z of sides)rod(g,trim,[.825*s,.55,.375*z],[.825*s,1.152,.375*z],.048);
  box(g,wood,1.237,.943,.332*s,.709,.09,.111);
  cyl(g,ink,.732*s,.397,.376,.389,.389,.12,13).rotation.x=PI/2;
  cyl(g,0xc5dde5,.732*s,.397,.446,.269,.269,.028,12).rotation.x=PI/2;
  cyl(g,hue,.732*s,.397,.467,.099,.099,.044,9).rotation.x=PI/2
 }
 box(g,trim,0,1.11,0,1.966,.113,.968);
 for(let i=-4;i<=4;i++)for(let j=-1;j<=1;j++){
  const c=i<-1?0x7db525:i>1?0xff9b0a:0xf55324;
  ball(g,c,i*.199,1.232+.06*cos(i*1.438+j*.883),j*.237,.158,.137,.162,6)
 }
 const stand=group(g,-.53,0,0);
 cyl(stand,wood,0,1.831,0,.038,.046,1.855,6);
 for(let j=0;j<10;j++)mesh(stand,grid(3,2,(u,t)=>{
  const a=TAU*(u+j)/10,R=1.156*(1-t)+.024;return [R*sin(a),2.349+t*.487+.101*sin(PI*u)*(1-t),R*cos(a)]
 }),j%2?trim:hue);
 batch(g,true)
}
// Cada peatón tiene la cabeza y el brazo de saludo articulados. Los vendedores
// acompañan las carretillas sin abandonar la acera.
function habanaWalker(g,id){
 const [skin,shirt,,detail,trousers]=uniforms[id%6],dress=id%2,accent=id===3?0xfa8b48:detail;
 const head=pilotFace(g,id%6,false,0,true);head.position.set(0,1.577,0);head.scale.setScalar(.957);
 loft(g,shirt,[[.752,.184,.138],[.798,.247,.179],[.883,.241,.174],[.934,.217,.168],[.972,.228,.173],[1.041,.218,.162],[1.161,.261,.182],[1.226,.273,.166],[1.273,.248,.155],[1.315,.167,.134],[1.337,.084,.105]],14);
 cyl(g,skin,0,1.343,0,.085,.108,.154,10);
 if(dress){
  loft(g,trousers,[[.529,.299,.256],[.549,.315,.253],[.712,.294,.227],[.829,.257,.204],[.918,.235,.174]],14);
  loft(g,accent,[[.551,.319,.256],[.586,.314,.252]],14);
  loft(g,accent,[[.875,.249,.198],[.921,.242,.188]],14);
  line(g,accent,[[-.161,1.302,.077],[0,1.205,.184],[.161,1.302,.077]],.015,8,5);
  ball(g,gold,0,1.182,.188,.023,.039,.014,7)
 }else{
  for(let s of sides){
   line(g,detail,[[.114*s,1.306,.077],[.165*s,1.245,.149],[.064*s,1.199,.185],[0,1.258,.169]],.019,7,4);
   box(g,detail,.14*s,1.103,.146,.097,.021,.018);
   line(g,detail,[[s*.078,1.163,.178],[s*.079,1.038,.158],[s*.081,.934,.167],[s*.085,.817,.181]],.008,6,4)
  }
  for(let j=0;j<4;j++)ball(g,ivory,0,.877+.101*j,.176,.014,.014,.013,6)
 }
 if(id===1||id===4){
  line(g,0x824423,[[-.178,1.302,.066],[-.114,1.199,.183],[.12,.957,.167],[.242,.827,.029]],.026,8,5);
  box(g,0xa95527,.232,.795,.071,.155,.189,.247);
  box(g,0xf19c47,.241,.849,.075,.159,.081,.261);
  ball(g,gold,.323,.819,.089,.015,.024,.024,6)
 }
 for(let s of sides){
  const arm=group(g,.249*s,1.213,.018);arm.name=s<0?'saludo':'brazo';
  loft(arm,shirt,[[-.208,.099,.107,0,.061*s],[-.161,.107,.121,0,.054*s],[-.05,.112,.119,0,.034*s],[.033,.095,.099,0,.012*s],[.07,.033,.057,0,-.023*s]],10);
  loft(arm,detail,[[-.213,.105,.114,0,.062*s],[-.181,.112,.125,0,.058*s]],10);
  rod(arm,skin,[.062*s,-.169,0],[.112*s,-.343,.034],.079,.067);
  ball(arm,skin,.112*s,-.341,.035,.069,.069,.069,7);
  rod(arm,skin,[.112*s,-.338,.034],[.161*s,-.499,.169],.071,.049);
  ball(arm,skin,.167*s,-.523,.178,.061,.079,.069,8);
  for(let j=-1;j<=1;j++)ball(arm,skin,.166*s+j*.029,-.573,.212,.022,.046,.024,6).rotation.x=-.56;
  ball(arm,skin,.123*s,-.524,.226,.029,.041,.028,6);batch(arm);
  const leg=group(g,.129*s,.815,0);leg.name='paso';
  loft(leg,dress?skin:trousers,[[-.715,.071,.071],[-.683,.082,.077],[-.639,.086,.079],[-.541,.096,.099,-.009],[-.451,.087,.093],[-.366,.098,.107,.011],[-.238,.105,.119],[.017,.122,.128]],10);
  if(!dress)cyl(leg,0x405875,0,-.618,0,.096,.092,.051,9);
  ball(leg,dress?accent:ink,0,-.725,.041,.106,.078,.173,9);
  ball(leg,ivory,0,-.775,.051,.112,.042,.181,9);
  if(!dress)box(leg,detail,0,-.681,.149,.117,.022,.029);
  batch(leg)
 }
 batch(g);contact(g,0,0,1.08,.727)
}
function habanaCycle(g,id){
 const metal=0xb3bdc1,c=id===0?0x2da4c8:0xeb7541;
 const bar=(a,b,m=c,r=.029)=>rod(g,m,[a[0],a[1],0],[b[0],b[1],0],r,r,6);
 for(let s of sides){
  mesh(g,new T.TorusGeometry(.372,.037,6,19),0x262535,s*.666,.41,0);
  mesh(g,new T.TorusGeometry(.329,.017,4,19),metal,s*.666,.41,0);
  for(let j=0;j<7;j++)rod(g,metal,[s*.666,.41,0],[s*.666+.33*sin(j*TAU/7),.41+.33*cos(j*TAU/7),0],.012,.012,4);
  cyl(g,metal,s*.666,.41,0,.061,.061,.129,9).rotation.x=PI/2
 }
 const A=[-.067,.38],B=[-.234,.994],C=[.398,.936],D=[-.666,.41];
 for(let [u,v] of [[A,B],[B,C],[C,A],[A,D],[D,B],[C,[.666,.41]]])bar(u,v);
 bar(B,[-.264,1.111],metal);bar(C,[.352,1.238],metal);
 rod(g,ink,[.355,1.24,-.296],[.355,1.24,.296],.027);
 ball(g,wood,-.263,1.124,0,.158,.042,.112,8);
 cyl(g,metal,-.067,.38,.046,.102,.102,.047,10).rotation.x=PI/2;
 if(id){box(g,0xd8a354,.601,1.049,0,.346,.268,.409);box(g,trim,.611,1.191,0,.389,.037,.427)}
 batch(g)
}
function habanaPuddle(g,id){
 const w=id?1.302:.699;
 mesh(g,grid(23,1,(t,v)=>{
  let a=t*TAU,r=v*(.913+.062*sin(a*5)+.11*sin(a*3)+.1*sin(a*7));return [.407*r*sin(a),.006,w*r*cos(a)]
 }),0x709aab);
 for(let i=-1;i<=1;i++)ball(g,0xa7d5de,i*.12,.008,w*(i*.227),.037,.006,w*(i===1?.537:.247),7);
 batch(g).castShadow=false
}
function habanaSprouts(g){
 for(let i=0;i<14;i++){
  const a=i*2.389,r=.627+(i%4)*.172;
  mesh(g,grid(4,2,(u,t)=>{
   const b=(t-.5)*.546*sin(PI*u);
   return [r*u*sin(a)+b*cos(a),r*(sin(1.93*u)-.769*u*u)-abs(b)*.57,r*u*cos(a)-b*sin(a)]
  }),leaves[i%5]);
  if(i%2)ball(g,i%3?0xff1b57:0xff7438,r*.594*sin(a),.484+r*.18,r*.377*cos(a),.198,.152,.195,6)
 }
 batch(g).castShadow=false
}
function habanaBird(g,chicken){
 const coat=chicken?0xffefce:0x758198,dark=chicken?0xbd432f:0x403d59;
 const body=group(g,0,.328,0);body.name='cuerpo';
 ball(body,coat,0,0,0,.214,.201,.286,10);
 ball(body,chicken?0xffdaad:0x397879,0,.134,.176,.144,.192,.153,9);
 ball(body,chicken?ivory:dark,0,.244,.205,.152,.167,.153,9);
 cyl(body,0xe89022,0,.218,.359,.008,.087,.181,7).rotation.x=1.579;
 for(let j=-1;j<=1;j++){
  let tail=ball(body,chicken?0xd88850:dark,j*.081,.091,-.249,.079,.111,.221,7);tail.rotation.x=.652;
  if(chicken)ball(body,0xed403e,0,.383,.194+.068*j,.044,.086-.016*j,.064,8)
 }
 for(let s of sides){
  ball(body,ivory,s*.082,.263,.312,.054,.058,.052,7);
  ball(body,0x352330,s*.089,.263,.346,.035,.043,.023,10);
  ball(body,ivory,s*.102,.281,.363,.011,.012,.009,7);
  const wing=group(g,s*.148,.38,.021);wing.name='ala';
  for(let i=0;i<3;i++)ball(wing,i===1?coat:chicken?0xffdc9f:0x566074,s*(chicken?.155:.281),0,i*.123-.145,chicken?.182:.314,.05,.094,7);
  if(!chicken){
   for(let j=0;j<3;j++){
    const x=s*(.453-.024*j);
    mesh(wing,grid(2,2,(u,t)=>[x+s*.284*t,.028*sin(t*PI)-.062*t*t,-.177+j*.125-.169*t+(u-.5)*.145*(1-.8*t)]),j===1?0x323849:0x4e5969)
   }
  }else cubPanel(body,0xdc2f1b,s*.031,.151,.347,.041,.075);
  batch(wing);
  const leg=group(g,s*.081,.221,0);leg.name='paso';
  rod(leg,0xe8941a,[0,0,0],[0,-.196,0],.025,.026,5);
  rod(leg,0xe8941a,[0,-.177,0],[0,-.196,.083],.024,.022,6);batch(leg)
 }
 batch(body);contact(g,0,0,.865,.665)
}
function habanaBall(g){
 const R=.258;
 ball(g,0xfff2db,0,0,0,R,R,R,24);
 const axes=[v(0,1,0),v(0,-1,0)];
 for(let j=0;j<10;j++){
  const a=TAU*j/10;axes.push(v(.894*sin(a),(j%2?-.447:.447),.894*cos(a)))
 }
 for(let a of axes){
  const rot=new T.Quaternion().setFromUnitVectors(v(0,1,0),a);
  const corners=Array.from({length:5},(_,i)=>v(.354*cos(i*TAU/5),1,.354*sin(i*TAU/5)));
  for(let i=0;i<5;i++)mesh(g,grid(3,3,(u,t)=>{
   const p=corners[i].clone().lerp(corners[(i+1)%5],u);
   return p.set(p.x*t,1,p.z*t).setLength(R+.0018).applyQuaternion(rot).toArray()
  }),0x163452)
 }
 batch(g)
}
function habanaSurf(g){
 const r=seed(732);
 for(let i=0;i<19;i++){
  let t=r(),h=.54+r()*.95;
  ball(g,i%3?0xe9ffff:0xadefff,.75*t-.14,h,-2.14+4.58*r(),.353,.323+.388*r(),.512,6);
  ball(g,0xedffff,.342*t-.156,h+1.224,-2.452+4.976*r(),.073,.119,.095,6)
 }
 batch(g).castShadow=false
}
function habanaPage(g){
 mesh(g,grid(4,2,(t,v)=>[(t-.5)*.338,.051*sin(PI*t),.221*(v-.5)]),ivory);
 for(let k=0;k<3;k++)box(g,0x456884,.033,.054,.036*(k-1),.13,.007,.008);
 batch(g).castShadow=false
}
function habanaActor(q,id,s,x,z,vendor){
 const walker=prop(q.g,'hWalker'+id,g=>habanaWalker(g,id),x,.141,z);
 q.events.push({kind:'walk',o:walker,s,x,z,id,vendor,head:walker.getObjectByName('pilotHead'),arm:walker.getObjectByName('saludo'),other:walker.getObjectByName('brazo'),legs:walker.children.filter(o=>o.name==='paso')})
}
function habanaCrossing(q,num,s,r){
 // El cruce se proyecta en un hueco visible. Al aproximarse el corredor
 // los animales ya se encuentran en la acera o volando, nunca son colisiones.
 if(num<2||num%3!==2)return;
 const d=num*12;
 const sceneIndex=Math.floor(num/3)+Math.floor(num/15);
 const kind=(num===2?1:(sceneIndex+(run.scenery%4))%4);
 if(kind===3){
  for(let j=0;j<3;j++)q.events.push({kind:'paper',o:prop(q.g,'hPage',habanaPage),s,j});
  return
 }
 const route=routeOffset(d);
 if(route>-5&&route<routeLen+6)return;
 const gap=[0,-3.5,3.5,-5,5].find(offset=>!items.some(a=>(a.hazard||a.key==='hole')&&a.d<d+offset+4.82&&a.d>d+offset-(a.moving?11:4.82)));
 if(gap===undefined)return;
 if(kind===2){
  const o=prop(q.g,'hBall',habanaBall);
  q.events.push({kind:'ball',o,s,gap,shade:contact(q.g,0,0,.742,.547)});
  return
 }
 const count=kind===1?3:2;
 for(let j=0;j<count;j++){
  const o=prop(q.g,'hBird'+kind,g=>habanaBird(g,!kind),0,0,0,1.57,!kind?(j? .69:1.121):.861);
  q.events.push({kind:kind===1?'dove':'hen',o,s,j,gap,wing:o.children.filter(p=>p.name==='ala'),legs:o.children.filter(p=>p.name==='paso'),body:o.getObjectByName('cuerpo'),shade:o.children.find(p=>p.isMesh)})
 }
}
function makeHabana(num){
 const g=group(track),r=seed(421+num*17156+(num>5?run.scenery:0)),local=habanaBlock(num*12);
 const q={g,fronds:[],walkers:[],cars:[],vessels:[],events:[],beds:[],coast:false,zone:local.id};
 const i=num-local.start;
 for(const s of sides){
  // Las dos aceras cambian de barrio con un desfase de una manzana.
  const b=habanaBlock((num+(s<0?1:0))*12),id=b.id,j=num-b.start,right=s===1,rot=-s*PI/2;
  const marine=right&&(id===0||id===8),prado=id===2,plaza=id===4,park=prado||plaza,old=id===3;
  const avenue=id===7,metro=id===6||avenue,home=id===5;
  const walkId=marine?id:park?4:id===0||id===8?1:id;
  const variant=(abs(num)*7+(right?1:6)+Math.floor(r()*4))%12;
  const walk=prop(g,'hWalk'+walkId,m=>habanaWalk(m,walkId),s*4.532/sqrt(1+direction(num*12)**2),0,0);walk.scale.x=s;
  const anchor=j===3&&((prado&&!right)||(plaza&&right)||old&&right||id===1&&!right);
  if(marine){
   q.coast=true;
   if(id===0){
    if(j===4){
     const tower=prop(g,'hMorro',o=>landmark(o,1),29,-.968,-2,-.459,1.23);
     const island=prop(g,'hIsland',o=>{
      const a=seed(231);
      for(let k=0;k<22;k++)ball(o,k%3?0xa78268:0x95735c,a()*12-5,-2+a()*.827,a()*10-5,1.541,2.142,1.902,7);
      batch(o)
     },28,-1.564,-2)
     q.events.push({kind:'morro',o:tower,island});
    }
    if(j!==4&&j%3===2)q.vessels.push(crewedSail(g,12.5+r()*1.8,1,1+r()*.113));
    if(j%3===0)q.events.push({kind:'surf',o:prop(g,'hSurf',habanaSurf,8.3,0,-1)});
    if(j===1||j===7){
     const flag=prop(g,'hBandera',insigniaCuba,5.983,.153,-3.82,-.249,1.101);
     q.events.push({kind:'flag',o:flag.getObjectByName('estrella')})
    }
   }else{
    if(j%2===1)q.vessels.push(crewedSail(g,18+r()*8,2,.971+r()*.668));
    if(j%2===0)prop(g,'hSombrilla'+j%3,o=>habanaGazebo(o,j%3),7.97,.063,.883,0,1.179)
   }
  }else{
   const front=park?16.562:home?11.405:metro?10.654:old?8.439:9.726;
   if(anchor){
    const key=prado?0:id===1?2:3;
    prop(g,'hMonument'+key,o=>landmark(o,key),s*(prado?16.891:12.571),.142,0,rot*.842)
   }else if(home||id===6&&j%3===(right?1:0)){
    streetProp(g,'hVilla',variant%6,s*front,0,rot,habanaVilla)
   }else if(avenue&&j%3===(right?0:2)){
    streetProp(g,'hMod',(variant%3)*3,s*front,0,rot,habanaModern);
    streetProp(g,'hCine',variant%3,s*7.503,2.541,rot*.261,habanaMarquee,3.584);
   }else if(metro||id===1&&j%3!==0){
    streetProp(g,'hMod',metro?9+variant%9:variant%9,s*front,0,rot,habanaModern)
   }else if(!old&&!park&&j%3===0)house(g,5*variant,s*front,0,rot);
   else streetProp(g,'hCasa',variant,s*front,0,rot,habanaColonial);
   if((j%2===0&&id!==3)||j===3)streetProp(g,'hFondo',variant%5,s*(park?23.1:18.22),2,rot,habanaBuildings,-.15);
   if(park){
    if(plaza&&!right&&(j===2||j===6)){
     prop(g,'hFuente',habanaFountain,s*8.958,.089,-.431)
    }else if(prado&&j%4===1)prop(g,'hLeón',habanaLion,s*6.324,.082,0,rot*.504);
    else if(!anchor&&plaza&&j%3===1)streetProp(g,'hTerrace',j%2,s*9.742,.311,rot,terrace,.171);
    else if(!anchor&&j%3)prop(g,'hBanco',habanaBench,s*7.075,.148,-1.682,rot);
    if(!anchor&&(prado||j%2===0))streetProp(g,'hTree',variant%4,s*(prado?7.84:11.03),3.14,rot,coralTree,.128,prado?1.282:1.113)
   }
   const car=!anchor&&!old&&!home&&!park&&(avenue?j%3===1||j%3===2:id===6?j%3===2:j%3===1);
   const vendor=!anchor&&!car&&(old&&j%3===1||id===1&&j%4===2||plaza&&j%3===0||prado&&j===5)&&right===(j%2===0);
   if(car&&(id===0&&j===4||id===1&&right||id===7&&j%3===1)){
    const o=prop(g,'v6:coco'+variant%2,g=>habanaCoco(g,variant%2),s*6.276,.144,-.272,right?PI:0,.887);
    (q.cocos||=[]).push({o,s,wheels:o.children.filter(m=>m.name==='neumático')})
   }else if(car){
    q.cars.push(prop(g,'auto'+variant%5,o=>autoModel(o,variant),s*6.46,.144,-1,right?PI:0,.857))
   }else if(vendor){
    const cart=prop(g,'hCart'+j%2,o=>habanaVendorCart(o,j%2),s*5.95,.133,-1.019,s*1.97,.978);
    habanaActor(q,variant%6,s,s*5.42,-1.212,cart)
   }else if(!anchor&&j%4===(right?2:0)&&id!==0){
    const cycle=prop(g,'hCycle'+j%3,o=>habanaCycle(o,j%3),s*5.68,.145,-2.21,rot+.208);cycle.rotation.x=.097
   }
   if(!car&&!vendor&&r()>.43&&!anchor&&!(j===0&&!right))habanaActor(q,variant%6,s,s*(old?5.524:5.685),.362);
   if(!car&&!vendor&&!park&&j%3===0&&old)streetProp(g,'hKiosco',variant%5,s*6.257,2.67,rot,kiosk,.145,.784)
  }
  const tropical=home||metro||id===8||(!right&&id===0);
  if(tropical&&j%4!==2||marine&&j%4===3){
   const frond=palm(g,(home?7.42:metro?6.967:marine?6.016:6.6)*s,3.957,.922+r()*.44,right?2.191:1.26);
   frond.getObjectByName('fronds').scale.set(.799,1,.852);q.fronds.push(frond)
  }else if((home||id===1||id===6)&&j%3===1)streetProp(g,'hTree',variant%4,s*6.641,3.944,rot,coralTree,.158,.803);
  if(park||home||r()>.679&&!marine&&!old){
   const x=s*5.876;
   const low=prop(g,'hFlores',habanaSprouts,x,.151,3.739,num,.823);
   const high=garden(g,x,3.739,.763);high.position.y=.151;high.rotation.y=num;
   q.beds.push({low,high})
  }
  if(metro&&j%2===0)prop(g,'hAveLamp'+j%3,o=>habanaAvenueLamp(o,j%3===0),s*5.117,.174,-4.482,right?PI:0);
  else if(j%2===0&&(!old||!right))lamp(g,s*5.19,-4.568,old?.838:.979);
  if(j===(id===0?1:0)&&!right)streetProp(g,'hBarrio',id,s*6.305,-4.171,rot*.22,habanaPublicSign,.119);
  if(j%3===2&&!marine)prop(g,'hCharco'+j%2,o=>habanaPuddle(o,j%2),s*5.253,.139,2.019)
 }
 const u=routeOffset(num*12);
 if(u<-9||u>routeLen+15){
  if((local.id===3||local.id===1)&&i%5===1)q.roof=prop(g,'hTender',clothes,0,1.895,0);
  if(!q.roof&&(local.id===3||local.id===4||local.id===5)&&i%4===3)q.roof=prop(g,'hBanderin',o=>flags(o,-9.911,8.771,0,19.82,.612));
  if((local.id===2||local.id===7)&&i%5===2)q.roof=prop(g,'hLuz',lights);
 }
 if([1,3,4,6,7].includes(local.id)&&i%4===2){
  const k=(local.id+local.lap+Math.floor(i/4))%4;
  const s=i>3?1:-1;
  prop(g,'hEscaparate'+k,o=>habanaCantilever(o,k),s*(local.id===4?8.48:6.903),.104,-2.491,-s*.278,.934)
 }
 if((local.id===0||local.id===8)&&i===5)q.flyer=prop(g,'hVuelo',habanaFly);
 habanaCrossing(q,num,r()>.5?-1:1,r);
 return q
}
function animateHabana(d,t,quality){
 habanaRoad(d);
 // El sol va cayendo al aproximarse a la costa. Transición continua y
 // reversible al volver al casco antiguo en la vuelta siguiente.
 const late=pow(.5+.5*cos((d-949)*TAU/1820),4);
 sky.material.uniforms.sunset.value=.541*late;
 sun.color.set(0xffe4bf).lerp(habanaSun,late);
 hemi.color.set(0xfff9ff).lerp(habanaHemi,late);
 scene.fog.color.set(0xabe7ff).lerp(habanaHaze,late);
 let oceanVisible=false;
 for(const [n,q] of segments){
  const dist=n*12-d,near=dist<(quality===0?27:quality===1?38:51),phase=t+n*1.27;
  if(q.coast&&dist<65)oceanVisible=true;
  if(q.cocos)for(const taxi of q.cocos){
   const z=4.65*clamp((56-dist)/69);
   taxi.o.visible=dist<78;
   taxi.o.position.z=taxi.s*(2.149-z)-.82;
   taxi.o.rotation.z=.019*sin(phase*2);
   for(const wheel of taxi.wheels)wheel.rotation.x=z/.319
  }
  if(q.flyer){
   const a=clamp((70-dist)/61);
   q.flyer.visible=dist>3&&dist<71;
   q.flyer.position.set(-18+54*a,10.7+1.472*sin(a*PI),-2.67);
   q.flyer.rotation.set(.13*sin(a*4.05),.242,.184*cos(PI*a));
   q.flyer.getObjectByName('helice').rotation.x=t*44
  }
  for(const bed of q.beds){
   bed.high.visible=dist<(mobileDevice?[8,13,19]:[13,22,31])[quality];
   bed.low.visible=!bed.high.visible
  }
  if(q.roof){
   q.roof.visible=dist>-2;
   if(dist<6&&dist>-2){
    // Como sólo se desvanece una cuerda a la vez, basta un material compartido.
    habanaVeil.opacity=ease(clamp((dist+2)/8));
    q.roof.traverse(o=>{if(o.isMesh){o.material=habanaVeil;o.castShadow=false}})
   }
  }
  for(const event of q.events){
   const {kind,o,s,j}=event;
   if(kind==='morro'){o.position.y=waterY()-.23-hill(n*12);event.island.position.y=o.position.y-.253;continue}
   if(kind==='flag'){o.rotation.y=.31*sin(t*3.841+n);o.rotation.z=.05*sin(t*4.341+n);continue}
   if(kind==='ball')event.shade.visible=near;
   o.visible=near;
   if(!near)continue;
   if(kind==='surf'){
    const wave=pow(max(0,sin(2.35*phase)),3);
    o.scale.y=.18+wave*.947;
    o.position.x=8.37-.445*wave;
    continue
   }
   if(kind==='walk'){
    let stride=sin(phase*6.71),wave=ease(clamp((18-dist)/9));
    const still=wave,walk=1-still;
    const sway=sin(phase*.744)*1.391-.168;
    if(wave===0||event.stop===undefined)event.stop=sway;
    const z=event.vendor?mix(1.51,-1.2,ease(clamp((34-dist)/25))):mix(sway,event.stop,wave);
    o.position.z=event.z+z;
    o.position.y=.147-.742*(1-cos(.477*stride*walk));
    o.rotation.y=mix(cos(phase*.744)>0?0:PI,-s*1.147,still);
    event.head.rotation.y=-s*wave*.26;
    event.arm.rotation.z=-wave*(2.196+.431*sin(phase*10.07+event.id));
    event.arm.rotation.x=-wave*.263+stride*walk*.287;
    event.other.rotation.x=-stride*walk*.287;
    event.head.rotation.z=wave*.117*sin(phase*4.29+event.id);
    event.legs.forEach(leg=>leg.rotation.x=.477*stride*walk*Math.sign(leg.position.x));
    if(event.vendor){
     event.vendor.position.z=o.position.z-1.756;
     event.vendor.rotation.y=-1.571;
     o.position.x=s*5.95;o.rotation.y=PI;event.head.rotation.y=s*wave*1.4;
     event.other.rotation.set(-.754,0,-.19);
     event.arm.rotation.z=mix(.19,event.arm.rotation.z*.814,wave);
     event.arm.rotation.x=mix(-.754,-.244,wave)
    }
    continue
   }
   if(kind==='paper'){
    const u=clamp((28-dist-j*2.73)/25);
    o.position.set(s*(5.623-2.47*sin(PI*u)+.487*sin(t*5.1+j)),.217+sin(PI*u)*(.844+.382*sin(phase*6+j)),4.36*u-2.022+j*.588);
    o.rotation.set(phase*6.6+j,phase*4.2,j+phase*5.2);continue
   }
   const gap=event.gap,lead=dist+gap;
   if(mode==='run'&&!event.voiced&&lead<21&&lead>12&&(run.streetCue||0)<run.time){
    sound.cue(kind);run.streetCue=run.time+2.63;event.voiced=true
   }
   const u=ease(clamp((30-lead-(j||0)*1.42)/20));
   const x=s*(5.057-10.114*u);
   const level=.148*ease(clamp((abs(x)-4.067)/.581));
   if(kind==='ball'){
    const hop=abs(sin(5*PI*u))*.426*(1-u);
    event.shade.position.set(x,level+.063,-gap);
    o.position.set(x,level+.273+hop,-gap);
    o.rotation.z=-x/.258;continue
   }
   const flying=kind==='dove',h=flying?ease(clamp((u-.05)*1.208)):0;
   const step=sin(phase*26.34+j);
   o.position.set(flying?s*(3.767+.385*j-1.671*sin(u*PI)+3.282*h):x,level+h*(5.2+j*.849)+.044*abs(step),-gap+j*.407-h*(2.717+j));
   o.rotation.y=flying?s*(-1.36-h*2.566):-s*1.539;
   event.body.rotation.x=.117*step;
   for(let wing of event.wing)wing.rotation.z=Math.sign(wing.position.x)*(flying?.897*step:-.806+.28*step);
   for(let leg of event.legs)leg.rotation.x=(flying?.353:.947)*step*Math.sign(leg.position.x);
   event.shade.visible=h<.057
  }
 }
 habanaBeachVisible=oceanVisible
}
let habanaBeachVisible=true;
const habanaSun=col(0xffbc8c),habanaHemi=col(0xffe9dd),habanaHaze=col(0xffd7ab);
const habanaVeil=batchMat.clone();
habanaVeil.transparent=true;habanaVeil.depthWrite=false;habanaVeil.forceSinglePass=true;
const plazaBandera=prop(plaza,'hBandera',insigniaCuba,-.23,.071,-2.576,-.186,.369);
const plazaTela=plazaBandera.getObjectByName('estrella');
function habanaWelcome(t){
 plazaBandera.position.x=vertical?.657:-.22;
 plazaBandera.scale.setScalar(vertical?.297:.369);
 plazaTela.rotation.y=.156*sin(3.37*t);
 plazaTela.rotation.z=.028*sin(3.91*t)
}
// Rótulos salientes de cine pintados en lona con bombillas en el borde.
function habanaMarquee(g,id){
 const c=[0xed3345,0x178cb4,0xb92930][id],txt=['R E X','T E A T R O','S O L'][id];
 const panel=new T.MeshPhongMaterial({map:texture(128,512,(ctx,w,h)=>{
  ctx.fillStyle='#'+col(c).getHexString();ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#fff7b0';ctx.font='900 84px Verdana, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  let letters=txt.split(' ');
  for(let i=0;i<letters.length;i++)ctx.fillText(letters[i],64,22+(i+.5)*468/letters.length)
 })});
 panel.userData.cityOwned=true;
 box(g,0x58272c,0,2.371,0,1.571,5.016,.432);
 plane(g,panel,0,2.379,.221,1.242,4.797);
 for(let s of sides){
  box(g,c,.671*s,2.382,.162,.153,4.987,.191);
  box(g,0xffb12d,0,2.399+2.424*s,.232,1.698,.146,.142);
  for(let i=0;i<16;i++)ball(g,0xffefac,.681*s,.113+i*.299,.242,.063,.065,.066,6)
 }
 batch(g)
}
// Marquesinas de forja y luz de escaparate, separadas del módulo de fachada.
function habanaCantilever(g,id){
 const bg=['#902b40','#1a685f','#245489','#66374a'][id],name=['DULCERÍA','GUARAPO','HELADOS','CAFÉ'][id];
 const dark=0x173743;
 box(g,dark,0,3.044,0,.084,2.687,.096);
 box(g,dark,0,4.117,0,2.348,.113,.119);
 for(let s of sides){
  rod(g,dark,[0,3.69,0],[s*.779,4.111,0],.049);
  rod(g,gold,[s*.728,4.104,0],[s*.728,3.522,0],.037);
  ball(g,gold,1.157*s,4.117,0,.091,.089,.093,7)
 }
 box(g,0xe5ac47,0,3.341,.017,2.127,.592,.178);
 label(g,name,0,3.343,.115,2.024,.487,bg);
 for(let i=0;i<6;i++)ball(g,ivory,(i-2.5)*.343,3.073,.111,.043,.043,.044,6);
 batch(g)
}
function habanaFly(g){
 const white=0xfff9dc,red=0xf34336;
 ball(g,white,0,0,0,2.123,.46,.493,14);
 ball(g,0x22516b,.433,.22,0,.791,.497,.476,12);
 ball(g,red,1.722,0,0,.595,.36,.421,10);
 box(g,0xeeb143,-.283,-.082,0,3.272,.141,.972);
 ball(g,white,-1.71,.351,0,.364,.721,.108,8).rotation.z=.489;
 ball(g,red,-1.994,.752,0,.292,.26,.117,8).rotation.z=.41;
 for(let s of sides){
  ball(g,white,-.222,.018,1.791*s,.571,.127,1.903,9);
  ball(g,red,-.242,.02,3.36*s,.34,.096,.414,8);
  ball(g,white,-1.573,.151,.776*s,.343,.074,.998,8);
  rod(g,0x18374f,[.55,-.167,.197*s],[.55,-.578,.458*s],.074);
  cyl(g,ink,.55,-.603,.475*s,.179,.179,.109,8).rotation.x=PI*.5
 }
 box(g,gold,-5.536,.03,0,5.394,1.203,.093);
 label(g,'DLA DASH',-5.543,.027,.052,5.28,1.107,'#102139','#fff3dc');
 for(let s of sides)rod(g,wood,[-1.889,0,0],[-2.92,.534*s,0],.029);
 const propeller=group(g,2.328,0,0);propeller.name='helice';
 ball(propeller,ink,0,0,0,.05,1.113,.113,8);
 ball(propeller,white,.048,0,0,.113,.154,.156,8);
 batch(g);batch(propeller)
}

// Cocotaxi eléctrico de paseo. El habitáculo queda abierto por delante
// y los pasajeros se modelan en los asientos bajo la cúpula.
function habanaCoco(g,k){
 const hull=k?0xffbb12:0xf9cc24,shade=0xd56b18;
 loft(g,hull,[[.271,.568,.745,-.36],[.427,.861,.899,-.286],[.857,.938,.897,-.231],[.971,.903,.822,-.27],[1.014,.681,.688,-.338]],16);
 const c=group(g,0,.914,-.138);
 mesh(c,grid(18,9,(u,v)=>{
  let a=mix(1.461,TAU-1.461,u),b=1.571*v;
  return [.919*cos(b)*sin(a),1.391*sin(b),1.083*cos(b)*cos(a)]
 }),hull);
 mesh(c,grid(16,6,(u,v)=>{
  let a=mix(-1.464,1.464,u),b=1.062+.51*v;
  return [.92*cos(b)*sin(a),1.391*sin(b),1.07*cos(b)*cos(a)+.819*(1-v)]
 }),hull);
 for(let s of sides){
  line(g,shade,[[s*.898,.929,.003],[s*.84,1.661,.197],[s*.668,2.028,.857],[s*.379,2.141,1.113],[0,2.16,1.224]],.05,12,5);
  ball(g,0xee3422,s*.581,.784,-1.031,.141,.111,.12,7);
  rod(g,0x222a3b,[s*.592,.571,.642],[s*.68,.571,-.283],.122,.115,8);
  for(let z of [.298,.869])rod(g,0x482f32,[s*.16,.549,1.241],[s*.13,z+.514,.929],.055)
 }
 ball(g,0xfff8dc,0,.943,1.139,.202,.183,.18,9);
 ball(g,hull,0,.668,1.118,.251,.161,.389,9);
 box(g,0x26232d,0,.478,.717,1.146,.104,.972);
 for(let i=0;i<2;i++){
  let man=group(g,i?-.332:.142,i?1.017:.883,i?-.327:.373);
  cubDriver(man,false,i?0xed5138:0x2099c1,i?0xae663c:0xd58754);
  if(!i){
   for(let s of sides){
    rod(g,blue,[.136*s,.904,.44],[.226*s,.774,.763],.13,.114);
    rod(g,blue,[.226*s,.774,.763],[.226*s,.52,.88],.119,.091)
   }
  }
 }
 batch(g);
 for(let s of [-1,0,1]){
  const wheel=group(g,s*.757,.311,s?-.567:1.247);wheel.name='neumático';
  for(let j=0;j<2;j++){
   let r=j?.159:.319;
   cyl(wheel,j?0xc5c8d1:0x191720,0,0,0,r,r,j?.238:.191,12).rotation.z=PI/2
  }
  for(let t of sides)box(wheel,0x644234,t*.122,.037,0,.02,.19,.073);
  batch(wheel)
 }
 contact(g,0,0,2.936,3.411)
}
