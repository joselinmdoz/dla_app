'use strict';
// Bicicletas de paseo en tres acabados. Las ruedas, la biela y el manillar
// comparten anclajes con los pies y las manos del corredor.
const bikeRig=(()=>{
 const colors=[
  [0x00cbb8,0x006684,0xffc44b], // paseo costero con cesta y pan
  [0xef3649,0x8b2441,0xffdf8a], // repartidora con paquete en la parrilla
  [0xffbd22,0xf45b30,0x098ab0]  // cuadro reforzado y portabidón
 ];
 const chrome=0xd3e4ea,rubber=0x20202c,leather=0x673324,steelGrey=0x677181;
 const rides=[],grips=[.339,.547],heights=[1.092,1.254],crankY=[.36,.748],crankZ=[.018,-.042],radii=[.139,.074],footX=[.184,.223];
 const wheelKey='bici-llanta';
 function hoop(p,c,x,y,z,r,t,arc=TAU,radials=6,sections=28){
  return mesh(p,geom(wheelKey+[r,t,arc,radials,sections],()=>new T.TorusGeometry(r,t,radials,sections,arc)),c,x,y,z)
 }
 function wheel(p,z,id){
  const w=group(p,0,.35,z),m=group(w);
  m.rotation.y=PI/2;
  hoop(m,rubber,0,0,0,.305,.044,TAU,8,32);
  hoop(m,id===2?0x59545a:ivory,0,0,0,.292,.042);
  hoop(m,chrome,0,0,0,.263,.021);
  for(const s of sides){
   hoop(m,colors[id][2],0,0,.038*s,.288,.005,4,32);
   rod(m,colors[id][1],[0,0,.025*s],[0,0,.058*s],.047,.036,10);
   rod(m,chrome,[0,0,.062*s],[0,0,.088*s],.024,.024,6)
  }
  for(let i=0;i<12;i++){
   const a=i*TAU/12;
   rod(m,steelGrey,[0,0,i%2?.027:-.027],[.255*cos(a+(i%2?.225:-.225)),.255*sin(a+(i%2?.225:-.225)),0],.006,.004,4)
  }
  rod(m,chrome,[0,0,-.114],[0,0,.114],.03,.03,8);
  for(let s of sides)box(m,id===2?gold:0xff7429,.17*s,.021,0,.053,.085,.03).rotation.z=.12;
  batch(w,true);return w
 }
 function frame(p,id,extras){
  const [paint,shade,accent]=colors[id];
  const rear=-.607,front=.62,A=[0,.366,.014],B=[0,.737,-.18],C=[0,.74,.452],D=[0,.908,.399];
  for(let x of sides){
   const h=[.073*x,.35,rear];
   rod(p,shade,A,h,.019);rod(p,paint,h,B,.018);
   line(p,paint,[[0,.792,.444],[.074*x,.665,.481],[.081*x,.425,.553],[.074*x,.35,front]],.027,7,6);
   rod(p,steelGrey,h,[.092*x,.729,-.716],.012);
  }
  for(let z of [rear,front]){
   let f=hoop(p,id===2?accent:paint,0,.35,z,.375,.024,z<0?2.97:1.72);
   f.rotation.set(0,PI/2,z<0?.009:1.25,'YXZ')
  }
  rod(p,chrome,[0,.824,-.217],B,.028);
  rod(p,paint,B,A,.042);
  rod(p,paint,A,C,id===2?.062:.043);
  if(id===0)line(p,paint,[[0,.559,-.09],[0,.534,.121],[0,.676,.285],D],.032,8);
  else rod(p,paint,B,D,.036);
  for(let i=0;i<3;i++)rod(p,i===1?shade:accent,[0,.603+.031*i,.295+.036*i],[0,.634+.031*i,.331+.036*i],id===2?.066:.047);
  rod(p,shade,C,D,.048);
  rod(p,chrome,[0,.9,.403],[0,1,.377],.025);
  for(let y of [.747,.902])rod(p,accent,[0,y,.449-.326*(y-.74)],[0,y+.028,.44-.326*(y-.74)],.052);
  // Sillín, cadena, faro, piloto y parrilla trasera
  // Un solo sillín, estrecho delante y con pespunte perimetral.
  const saddle=polish(p,[[-.347,.004,.009],[-.306,.128,.042],[-.221,.151,.051],[-.15,.098,.045],[-.043,.073,.036],[-.002,.003,.003]],20,14);
  saddle.rotateX(PI/2);mesh(p,saddle,leather,0,.817,0);
  for(let s of sides)line(p,ivory,[[0,.809,-.348],[s*.127,.808,-.303],[s*.151,.807,-.221],[s*.112,.806,-.161],[s*.074,.804,-.051]],.005,12,4);
  for(let u of sides)rod(p,rubber,[.09,.35+u*.048,rear],[.09,.36+u*.112,.014],.009);
  rod(p,chrome,[0,.902,.464],[0,.902,.55],.08,.085);
  ball(p,0xfffabc,0,.902,.553,.069,.068,.043);
  hoop(p,accent,0,.902,.554,.074,.009,5,16);
  for(let s of sides){
   line(p,rubber,[[.08*s,.739,-.35],[.08*s,.692,-.246],[.06*s,.747,-.191]],.008,6,5);
   rod(p,chrome,[s*.066,.326,.61],[s*.086,.467,.6],.009)
  }
  for(let x of sides)rod(p,chrome,[.094*x,.746,-.815],[.094*x,.746,-.286],.015);
  for(let z of [-.8,-.613,-.35])rod(p,chrome,[-.094,.746,z],[.094,.746,z],.013);
  box(p,shade,0,.711,-.838,.161,.125,.056);
  ball(p,0xff1843,0,.714,-.88,.063,.044,.018);
  if(id===0){
   const basket=group(extras,0,.827,.688);
   // Mimbre entrecruzado y base interior. Abierto para ver las barras de pan.
   loft(basket,0x9f4d2b,[[-.099,.003,.003],[-.098,.143,.143],[.096,.207,.207],[.096,.196,.196],[-.08,.139,.139],[-.08,.001,.001]],18);
   for(let row=0;row<5;row++){
    const height=-.065+.032*row;
    const points=Array.from({length:41},(_,i)=>{
     const a=TAU*i/40,r=.178+.332*height+.006*cos(5*a+row*PI);
     return [r*cos(a),height,r*sin(a)]
    });
    line(basket,row%2?0xffc05c:0xd6842c,points,.009,32,4)
   }
   for(let k of [-1,0,1])hoop(basket,0xffb44d,0,.078*k,0,.179+.025*k,.015,TAU,5,16).rotation.x=PI/2;
   for(let i=0;i<10;i++){
    const u=i*.1*TAU;
    rod(basket,0xd88739,[.15*cos(u),-.088,.15*sin(u)],[.214*cos(u),.1,.214*sin(u)],.01,.01,5)
   }
   for(let s of sides){
    const bread=group(basket,.064*s,.157+.028*s,.023);
    bread.rotation.z=-.321*s;
    mesh(bread,polish(bread,[[-.158,.01,.013],[-.137,.057,.052],[.096,.064,.06],[.164,.044,.032],[.18,.001,.003]],13,11),0xd28033);
    for(let j=0;j<3;j++)ball(bread,0xffdc89,0,j*.045,.057-j*.002,.043,.011,.007,8).rotation.z=.4;
   }
  }else if(id===1){
   soft(p,0xdc8736,0,.867,-.641,.386,.21,.331);
   box(p,accent,0,.867,-.641,.068,.217,.341);
   box(p,shade,0,.864,-.641,.389,.045,.336);
   badge(p,0,.866,-.817,.074).rotation.y=PI
  }else{
   const drink=group(p,.042,.573,.027);drink.rotation.x=-.41;
   cyl(drink,accent,0,0,0,.05,.049,.181);
   cyl(drink,ivory,0,.105,0,.031,.05,.031);
   cyl(drink,shade,0,.123,0,.034,.034,.022)
  }
  batch(p,true)
 }
 function bikeParts(p,id,owl=0){
  const wheels=[wheel(p,-.607,id),wheel(p,.62,id)];
  const chassis=group(p),extras=group(p);frame(chassis,id,extras);
  if(id===0)batch(extras.children[0],true);
  const bars=group(p,0,heights[owl],.376);
  rod(bars,chrome,[0,-.29,.02],[0,-.047,.053],.024);
  for(let s of sides){
   const x=s*grips[owl];
   const z=owl?-.075:0;
   line(bars,chrome,[[0,-.047,.053],[x*.51,-.036,.077],[x*.69,-.012,.056],[x,0,z]],.021,7);
   rod(bars,leather,[x-s*.078,0,z+.013],[x+s*.072,0,z-.013],.028);
   rod(bars,colors[id][2],[x+s*.071,0,z-.013],[x+s*.083,0,z-.015],.032);
   for(let j=-1;j<=1;j++)rod(bars,chrome,[x+.026*j-.003,0,z],[x+.026*j+.003,0,z],.029,.029,9);
   line(bars,steelGrey,[[x*.795,.019,.028],[x*.923,.011,.046],[x*.998,.014,.049]],.009,6,4);
   line(bars,rubber,[[x*.684,.01,.053],[x*.557,-.084,.124],[0,-.24,.117],[0,-.316,.046]],.007,8,4)
  }
  ball(bars,gold,-grips[owl]*.596,.019,.058,.045,.034,.042);
  batch(bars,true);
  const crank=group(p,0,crankY[owl],crankZ[owl]),pedals=[];
  if(owl)rod(chassis,chrome,[.093,.361,.014],[.093,crankY[owl],crankZ[owl]],.024);
  hoop(crank,steelGrey,.099,0,0,radii[owl]*.737,.014,TAU,5,16).rotation.y=PI/2;
  rod(crank,chrome,[-.127,0,0],[.127,0,0],.029);
  for(let s of sides){
   const x=s*footX[owl],y=s*radii[owl];
   rod(crank,chrome,[.119*s,0,0],[.119*s,y,0],.017);
   rod(crank,steelGrey,[.119*s,y,0],[x,y,0],.012);
   const pedal=group(crank,x,y,0);
   box(pedal,rubber,0,0,0,.137,.034,.084);
   box(pedal,gold,0,0,-.044,.084,.017,.007);
   for(let k=-1;k<=1;k++)box(pedal,steelGrey,k*.037,.016,0,.012,.006,.074);
   batch(pedal);pedals.push(pedal)
  }
  batch(crank);
  return {wheels,crank,pedals,bars,basket:extras.children[0]}
 }
 function pickup(parent,id=0){
  // La bicicleta se lee de perfil. Dos aros luminosos y destellos la
  // distinguen de las bicicletas estacionadas en las aceras.
  const g=group(parent,0,.336,0);
  const miniature=group(g,0,-.539,0);miniature.rotation.y=1.486;
  miniature.scale.setScalar(.945);
  bikeParts(miniature,id);
  const outer=hoop(g,0x00cfbe,0,.01,-.136,1.032,.064,TAU,7,38);
  const inner=hoop(g,0xfff9bf,0,.01,-.139,.974,.022,TAU,5,38);
  for(const [i,x] of [-.724,.43,.794].entries()){
   let star=group(g,x,[.724,.649,.584][i],.236),l=i===1?.083:.148;
   for(let u of [0,PI/2])ball(star,0xffdf37,0,0,0,l*.264,l,.038,8).rotation.z=u
  }
  const halo=plane(g,glow,0,0,-.485,3.12,3.12);halo.castShadow=halo.receiveShadow=false;
  // El modelo de pista se comparte desde el pool de runner.
 }
 const glow=radial(0x5bfffb,.92);
 function model(id,owl){
  const k=2*id+owl;
  if(!rides[k]){
   let root=group(track),axis=group(root);
   root.name='Bici · '+['La playera','La mensajera','La chispa'][id];
   root.visible=false;
   const gears=bikeParts(axis,id,owl);
   // Las alforjas ensanchan la silueta vista desde la cámara de carrera.
   const bags=group(axis,0,.538,-.674);
   for(let side of sides){
    const x=side*.154;
    soft(bags,colors[id][0],x,0,0,.12,.29,.262,.418);
    box(bags,colors[id][1],x,.082,0,.132,.06,.278);
    box(bags,colors[id][2],x,-.078,-.131,.092,.043,.014);
    rod(bags,chrome,[side*.08,.209,-.059],[x,.121,-.073],.011)
   }
   batch(bags);
   const shadows=sides.map(()=>contact(track,0,0,.49,.72));
   for(let o of shadows)o.visible=false;
   rides[k]={root,axis,shadows,...gears}
  }
  return rides[k]
 }
 function hide(){
  for(let o of rides)if(o){o.root.visible=false;for(let x of o.shadows)x.visible=false}
 }
 return {model,pickup,hide,grips,heights,crankY,crankZ,radii,footX}
})();

// Firulais. El lomo, el pecho y el hocico forman una silueta continua.
// Patas en dos tramos, mandíbula y orejas tienen sus propios pivotes.
function makeFirulais(parent){
 const honey=0xc96b23,fur=0xffedca,cocoa=0x602f1f,tip=0x2e1e22,apricot=0xf4a34c;
 const root=group(parent),body=group(root,0,.446),head=group(body,0,.252,.394);
 root.name='Firulais';root.visible=false;
 const shade=contact(parent,0,0,1,1.46);shade.visible=false;
 const ears=[],eyes=[],paws=[],brows=[],details=[],flaps=[];
 const dense=mobileDevice?0:1;
 // Pelaje corto. Ruido estirado según el crecimiento y atenuado al
 // alejarse de cámara, para evitar centelleos en el lomo a velocidad alta.
 const coatMat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x110b08,shininess:14});
 coatMat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 furLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n furLocal=position;');
  shader.fragmentShader='varying vec3 furLocal;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 p=furLocal;
   vec3 follicle=floor(vec3(371.*p.x+7.*sin(15.*p.y+4.*p.z),53.*p.y,233.*p.z+7.*sin(13.*p.y-2.*p.x)));
   vec3 hash=fract(follicle*vec3(.161,.317,.153));
   hash+=dot(hash,hash.zxy+23.84);
   float n=fract((hash.x+hash.y)*hash.z)-.5;
   float edge=1.-max(0.,dot(normal,normalize(vViewPosition)));
   float atten=1.-smoothstep(.0016,.011,length(fwidth(p)));
   float strands=sin((p.x+p.z*.28)*937.+sin(21.*p.y-7.*p.z)*4.72+p.y*43.);
   outgoingLight*=1.+(n*.226+strands*.065)*atten;
   outgoingLight+=vec3(.26,.17,.081)*edge*edge*edge*.65;
   #include <opaque_fragment>`)
 };
 // Manto continuo del lomo al pecho. Secciones transversales a lo largo
 // de la columna, con una mancha crema pintada sobre los vértices.
 const sections=[[-.446,0,0,.027],[-.41,.104,.119,.025],[-.32,.181,.172,.014],[-.213,.195,.181,.014],[-.052,.179,.166,.044],[.086,.203,.208,.035],[.209,.221,.237,.033],[.311,.186,.203,.058],[.411,.108,.146,.092],[.465,0,0,.091]];
 const back=polish(body,sections,dense?36:26,dense?36:22);
 back.rotateX(PI/2);
 mesh(body,painted(back,(x,y,z)=>{
  const bib=clamp((z-.178-.896*abs(x)-.122*y+.016*sin(73*x))*17);
  return col(0xb65422).lerp(col(honey),clamp(.748+1.92*y+.12*sin(27*z)))
   .lerp(col(apricot),clamp(y*2+.213)).lerp(col(fur),bib)
   .lerp(col(cocoa),.33*bell((x+.071)/.192,(z+.261)/.133)*clamp(y*11))
 }),down);
 const collar=group(body,0,.148,.292);collar.rotation.x=.87;
 mesh(collar,polish(collar,[[-.049,.204,.2],[-.04,.228,.228],[-.016,.232,.231],[.036,.227,.227],[.049,.197,.197]],24,8),0x00878e);
 for(let s of sides){
  const radius=.228-.002*s;
  const ring=Array.from({length:25},(_,j)=>[radius*sin(j*TAU/24),.034*s,radius*cos(j*TAU/24)]);
  line(collar,0x55eadb,ring,.005,26,5)
 }
 ball(collar,honey,0,0,.002,.209,.13,.199,18);
 for(let j=-4;j<=4;j++){
  let a=PI+j*.417;ball(collar,gold,.229*sin(a),0,.229*cos(a),.011,.014,.01,7)
 }
 const badgePivot=group(body,0,.016,.466);details.push(badgePivot);
 ball(badgePivot,gold,0,0,0,.066,.068,.017,16);
 badge(badgePivot,0,0,.017,.057);
 batch(body,true);
 const tail=group(body,0,.043,-.38);
 const arc=[[0,0,0],[0,.086,-.154],[.012,.237,-.199],[.016,.354,-.146],[.026,.417,-.073],[.014,.412,.018],[.008,.382,.062]];
 const tailPath=new T.CatmullRomCurve3(arc.map(q=>v(...q))),ringCount=dense?32:23;
 const frames=tailPath.computeFrenetFrames(ringCount,false);
 const tailGeo=grid(dense?17:12,ringCount,(u,t,i,j)=>{
  const a=u*TAU;
  const width=(.064-.011*t)*(1-.981*pow(t,8))*(1+.051*sin(6*a+3*t)+.037*sin(3*a-5*t));
  return tailPath.getPointAt(t).addScaledVector(frames.normals[j],cos(a)*width).addScaledVector(frames.binormals[j],sin(a)*width).toArray()
 });
 const color=tailGeo.attributes.uv;
 const hairColors=new Float32Array(color.count*3);
 for(let i=0;i<color.count;i++){
  const u=color.getX(i),t=color.getY(i);
  col(honey).lerp(col(apricot),.164+.127*sin(u*TAU*8+3*t)).lerp(col(fur),ease(clamp((t-.569+.019*sin(TAU*u*6))*14))).toArray(hairColors,i*3)
 }
 tailGeo.setAttribute('color',new T.BufferAttribute(hairColors,3));
 mesh(tail,tailGeo,coatMat);
 const skull=[[-.216,.023,.037,.068],[-.178,.137,.131,.064],[-.096,.245,.216,.021],[.029,.272,.252,.003],[.144,.232,.219,0],[.213,.153,.157,-.021],[.246,.006,.011,-.034]];
 const muzzle=(x,y)=>.116*bell((abs(x)-.043)/.097,(y+.068)/.078)
  +.028*bell(x/.046,(y+.018)/.093)-.024*bell((abs(x)-.107)/.069,(y-.057)/.054)
  +.014*bell((abs(x)-.177)/.062,(y+.038)/.053);
 function faceAt(x,y){
  const [w,d,z]=profile(skull,y);
  return z+d*sqrt(max(0,1-(x/w)**2))+muzzle(x,y)
 }
 const mask=polish(head,skull,dense?80:58,dense?54:36);
 const positions=mask.attributes.position;
 for(let i=0;i<positions.count;i++){
  const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);
  if(z>0)positions.setZ(i,z+clamp(z*11)*muzzle(x,y))
 }
 mask.computeVertexNormals();
 function coat(x,y,z){
  const front=clamp(9*(z-.021)),blaze=clamp((.057+.144*y-abs(x+.009*sin(y*22)))*53);
  const white=front*max(blaze,clamp((-.024-y)*22),clamp((z-.242)*14));
  const patch=clamp(.939-((x-.125)/.15)**2-((y-.072)/.159)**2);
  const socket=bell((abs(x)-.112)/.092,(y-.054)/.066);
  return col(honey).lerp(col(apricot),clamp(.581+1.99*y)).lerp(col(cocoa),front*ease(clamp(5*patch))).lerp(col(fur),white)
   .lerp(col(0x552318),.31*socket*front).lerp(col(0xd58c45),.26*bell(x/.132,(y+.146)/.028)*front)
 }
 const full=painted(mask,coat),rear=painted(polish(head,skull,26,17),coat);
 const furMesh=mesh(head,full,down),snout=group(head);
 const top=group(head,0,.219,-.027);
 for(let j=0;j<8;j++){
  const x=-.107+j*.031;
  strand(top,[0xe28929,0xffb954,0xf8a746][j%3],[[x,-.042,-.047],[x+.023,.024,.007],[x+.054,.089-.01*j,-.031],[x+.12,.049-.01*j,-.057]],t=>.021*sin(PI*t)+.001,t=>.042*(1-t)+.001,10,6)
 }
 locksBatch(top);
 for(let s of sides){
  for(let j=0;j<3;j++){
   const x=s*(.052+.021*j),y=-.081-.009*(j%2);
   ball(snout,0x925026,x,y,faceAt(x,y),.0047,.0043,.0038,8)
  }
  // Casquete curvo continuo para no apilar esferas en los ojos.
  const e=group(head,s*.111,.059,.221);e.rotation.y=s*.371;e.rotation.z=s*.047;
  const pupil=grid(dense?44:32,dense?17:13,(u,t)=>[.066*t*cos(TAU*u),.075*t*sin(TAU*u),.043-.032*t*t-.013*t**4]);
  mesh(e,painted(pupil,(x,y,z)=>{
   const norm=Math.hypot(x/.066,y/.075),r=Math.hypot((x+.008*s)/.064,(y-.003)/.069);
   let shade=col(0x0d0810).lerp(col(0xd98a39),clamp((r-.547)*8)*clamp(.854-11*y));
   shade.lerp(col(0x3f2115),clamp((r-.752)*17)).lerp(col(0xfff9e8),clamp((r-.813)*28));
   return shade.lerp(col(0x452018),clamp((norm-.865)*8)*clamp(.581+8*y))
     .lerp(col(0x77839d),.47*bell(x/.043,(y-.031)/.023)*clamp((.91-r)*6))
  }),velvet);
  ball(e,0xfffefa,.014,.022,.043,.012,.012,.005,11);
  ball(e,0xffe5b1,-.021,-.023,.039,.0047,.0047,.0032,7);
  strand(e,0x472016,[[-.061,.008,.012],[-.039,.054,.009],[0,.068,.009],[.04,.054,.01],[.061,.011,.012]],t=>.001+.004*sin(t*PI),.003,13,5);
  batch(e);eyes.push(e);details.push(e);
  const brow=group(head,s*.109,.144,.172);
  strand(brow,s===1?0xfeb753:cocoa,[[s*-.041,.003,.029],[0,.019,.01],[s*.044,.003,-.014]],t=>.003+.012*sin(PI*t),t=>.005+.009*sin(PI*t),10,7);
  batch(brow);brows.push(brow);details.push(brow);
  // Flecos que nacen en las mejillas y se funden con el pelaje.
  for(let j=0;j<4;j++){
   const y=.008-.024*j;
   strand(head,j<2?honey:0xffda92,[[s*.213,y,.047],[s*.253,y-.023,.045],[s*(.29-.006*j),y-.051,.021]],t=>.019*(1-t)+.001,t=>.038*(1-t)+.001,9,6)
  }
  const ear=group(head,s*.181,.132,-.032);
  const earMesh=polish(ear,[[-.344,.007,.008,-.011,.067*s],[-.307,.047,.056,-.011,.078*s],[-.22,.068,.092,-.055,.113*s],[-.128,.068,.111,-.056,.117*s],[-.053,.074,.106,-.017,.094*s],[.011,.079,.077,-.008,.047*s],[.051,.014,.014,0,0]],dense?23:16,dense?22:14);
  mesh(ear,painted(earMesh,(x,y,z)=>col(0x4d261e).lerp(col(0x985231),clamp(.746+1.56*y+z*3)).lerp(col(0x4d2117),.66*bell((z-.019)/.017,(y+.124)/.136))),down);
  // La punta se flexiona un instante después de la base al galopar.
  const rest=earMesh.attributes.position,fold=rest.clone();
  for(let i=0;i<rest.count;i++){
   const weight=ease(clamp((-rest.getY(i)-.084)/.246));
   fold.setX(i,rest.getX(i)+s*.04*weight);
   fold.setZ(i,rest.getZ(i)-.088*weight)
  }
  earMesh.morphAttributes.position=[fold];ear.children[0].updateMorphTargets();
  flaps.push(ear.children[0]);ears.push(ear)
 }
 const nose=polish(snout,[[-.05,.008,.006],[-.034,.031,.019],[.008,.059,.035],[.026,.054,.028],[.036,.007,.003]],dense?26:18,15,.85);
 mesh(snout,nose,tip,0,-.038,.359);
 for(let s of sides){
  ball(snout,0x110e14,s*.031,-.039,.386,.011,.007,.004,9).rotation.z=s*.409;
  const path=Array.from({length:11},(_,j)=>{
   const t=j/10,x=.124*t*s,y=-.117-.014*sin(PI*t)+.011*t;
   return [x,y,faceAt(x,y)+.001]
  });
  strand(snout,0x432024,path,t=>.005+.007*sin(PI*t),t=>.003+.003*sin(PI*t),14,6)
 }
 ball(snout,0x806568,-.009,-.022,.39,.018,.005,.004,9);
 line(snout,0x58221d,[[0,-.074,.359],[0,-.096,.337],[0,-.117,faceAt(0,-.117)]],.0027,10,5);
 mesh(snout,grid(32,8,(u,t)=>{
  let k=2*u-1,x=.119*k;
  let y=-.117-.014*sin(PI*abs(k))+.011*abs(k)-.054*(1-k*k)*t;
  return [x,y,faceAt(x,y)+.004+.031*sin(PI*t*.59)*(1-k*k)]
 }),0x34171b);
 const jaw=group(head,0,-.131,.187);
 mesh(jaw,polish(jaw,[[-.087,.003,.005,.037],[-.075,.062,.079,.038],[-.059,.097,.104,.035],[-.039,.099,.094,.042],[-.026,.071,.059,.041]],20,10),fur);
 ball(jaw,0x4e252a,0,-.027,.061,.087,.024,.084,14);
 const tongue=group(jaw,0,-.008,.116);
 const tongueSurface=polish(tongue,[[-.034,.022,.011],[.038,.054,.018],[.09,.052,.015],[.124,.038,.012],[.14,0,0]],18,14);
 tongueSurface.rotateX(PI/2);
 const papilla=tongueSurface.attributes.position;
 for(let i=0;i<papilla.count;i++){
  const x=papilla.getX(i),z=papilla.getZ(i);
  papilla.setY(i,papilla.getY(i)+.007*sin(z*29)-.019*ease(clamp((z-.064)/.071))+.0028*bell(x/.018,z/.131))
 }
 tongueSurface.computeVertexNormals();
 mesh(tongue,tongueSurface,0xff7387,0,-.012,0);
 line(tongue,0xbe4758,[[0,.009,.011],[0,.012,.051],[0,.004,.092]],.0024,7,5);
 batch(tongue);batch(jaw);batch(snout,true);batch(head);
 details.push(snout,jaw);
 for(let front of [false,true])for(let s of sides){
  const leg=group(body,s*(front?.131:.117),0,front?.237:-.251);
  const low=group(leg,0,-.207),foot=group(low,0,-.181);
  const w=front?.079:.098;
  const thigh=polish(leg,[[-.231,.036,.037,0],[-.185,.052,.054,.002],[-.123,w*.823,w*.94,.011],[-.041,w,w*1.13,.004],[.03,w*.908,w,0],[.098,.037,.039,0]],13,14);
  mesh(leg,painted(thigh,(x,y,z)=>col(honey).lerp(col(apricot),.29+.29*clamp((y+.13)*8)).lerp(col(fur),front?.54*clamp((z-.04)*14)*clamp((y+.167)*7):0)),coatMat);
  const shin=polish(low,[[-.193,.031,.037],[-.161,.043,.044],[-.098,.044,.042],[-.041,.048,.046],[.008,.052,.053],[.039,.031,.033]],12,12);
  mesh(low,painted(shin,(x,y,z)=>col(apricot).lerp(col(fur),clamp((-.076-y+.01*sin(66*x)) *57))),coatMat);
  ball(foot,fur,0,-.014,.021,.061,.041,.074,13);
  for(let j of [-1,0,1]){
   const z=.085-.011*abs(j);
   ball(foot,0xffedca,j*.036,-.025,z,.023,.027,.034,9);
   ball(foot,0xe4af77,j*.036,-.035,z+.029,.007,.007,.009,6)
  }
  batch(leg);batch(low);batch(foot);paws.push({leg,low,foot,s,front})
 }
 root.traverse(o=>{if(o.material===batchMat||o.material===down)o.material=coatMat;if(o.isMesh&&mobileDevice)o.castShadow=false});
 function pose(t,phase,{speed=0,turn=0,leap=0,alert=0,bark=0,tired=0,tilt=0,behind=false,glance=0}={}){
  const fly=clamp(leap*2),step=speed*(1-fly),cycle=sin(phase*2),pant=sin(t*17),wag=sin(t*15.3);
  const showFace=!behind;
  for(const part of details)part.visible=showFace;
  furMesh.geometry=showFace?full:rear;
  const spring=sin(phase*2-.52);
  badgePivot.rotation.set(.143*sin(phase*2-.72)*step-.32*fly,.194*turn,-.263*step*sin(phase-.353)+turn*.181);
  top.rotation.set(.203*step*spring+.183*fly-.16*tired,.109*turn,.116*step*cos(phase));
  body.position.y=.445+step*(.009+.035*cycle)+.007*sin(t*(3+8*tired))-.063*tired-.048*alert;
  body.rotation.set(.144*step*cos(phase*2-.39)-.227*fly-.27*tired,step*.087*sin(phase),-.177*turn+.038*step*cos(phase));
  head.rotation.set(-.14-.166*alert-.215*bark+.091*spring*step+.351*tired+.042*pant*tired,turn*(.54+.659*glance)+.062*sin(t*3.2),.045*sin(phase)+.267*tilt-.147*alert+.096*tired);
  tail.rotation.set(-.053+.16*spring*speed+.079*sin(4*t)+.161*alert-.932*tired-.197*bark,.179*turn-.331*bark,(.442+.241*speed+.164*bark-.42*tired)*wag);
  jaw.rotation.x=.053+.089*speed+.036*pant+.349*bark+.182*tired;
  tongue.scale.z=.63+.317*speed+.423*tired+.067*pant-.264*bark;
  tongue.rotation.set(.094+.324*tired+.091*pant+.093*step*cos(phase),-.137*turn,.079*pant);
  const blink=1-.962*pow(max(0,cos(t*2.782)),116);
  for(let j=0;j<2;j++){
   let s=2*j-1;
   eyes[j].scale.y=blink*(1+.097*alert-.239*tired-.153*bark);
   eyes[j].rotation.z=s*(.047+.034*alert-.062*tired);
   flaps[j].morphTargetInfluences[0]=.47*step*(1+sin(2*phase-1.12+s*.31))+.31*leap;
   brows[j].position.y=.144+.017*alert+.01*bark-.013*tired;
   brows[j].rotation.z=s*(.22*bark+.361*alert-.422*tired);
   ears[j].rotation.set(-.08+.856*speed+.36*step*sin(2*phase-.63+.13*s)+.339*leap+.077*pant*(1-tired),s*(.134*turn+.23*alert),s*(.131+.683*speed+.31*step*cos(phase*2+.36*s)+.37*bark+.267*alert+.201*leap));
  }
  for(let {leg,low,foot,s,front} of paws){
   const a=phase+(front?0:PI-.353)+s*.537;
   // Extensión de zancada y recobro de la articulación delantera y del corvejón.
   const fold=max(0,-sin(a));
   const h=body.position.y-leg.position.z*sin(body.rotation.x)+leg.position.x*sin(body.rotation.z);
   const dy=h-.054-(front?.111:.139)*step*fold-.062*fly;
   const dz=.223*step*cos(a)+(front?.276:-.26)*fly+(front?.036:.019)*tired;
   const reach=clamp(Math.hypot(dy,dz),.083,.387);
   const bend=(front?1:-1)*Math.acos((reach*reach-.207**2-.181**2)/(2*.207*.181));
   const angle=Math.atan2(-dz,dy)-Math.atan2(.181*sin(bend),.207+.181*cos(bend));
   leg.rotation.x=angle-body.rotation.x;
   low.rotation.x=bend;
   foot.rotation.x=-angle-bend-(front?.174:.282)*fold*step-(front?.238:.547)*fly
  }
 }
 return {root,shade,pose}
}

let firulais;
function buildBikePickup(g,id=0){
 bikeRig.pickup(g,id);
 // La bicicleta aparece lejos antes de que el jugador llegue a montarla.
 // Preparamos sus articulaciones sin crear geometría durante cada pedalada.
 if(!firulais)firulais=makeFirulais(track);
 bikeRig.model(id,selected)
}
function resetBike(){
 bikeRig.hide();
 if(firulais)firulais.root.visible=firulais.shade.visible=false
}
function startBike(s,id=0){
 resetBike();
 if(!firulais)firulais=makeFirulais(track);
 const side=-s.pursuit.side;
 s.ride={id,age:0,exit:-1,camera:0,start:s.d,side,dogX:side*4.49,dogGap:-1.04,phase:0,pedaling:0,airTime:0,lastAir:false,sprint:0};
 // El sonido tiene su propio generador. Nunca consume la secuencia del recorrido.
 const random=seed(crypto.getRandomValues(new Uint32Array(1))[0]);
 Object.assign(s.ride,{random,nextBark:.32+.28*random(),barkAt:-3,n:0,echoAt:-3,
   lane:s.lane,stumbled:s.stun>0,rush:s.power.turbo>0});
 bikeRig.model(id,selected)
}
function stepBike(s,dt){
 const b=s.ride;
 if(!b)return;
 b.age+=dt;
 if(s.power.bike<=0){
  if(b.exit<0){
   b.exit=0;b.leave=b.dogX<0?-1:1;
   b.coast={x:s.x,y:s.altitude,vy:s.vy};
   sound.cue('pant')
  }
  b.exit+=dt;
  if(b.exit>=1.68){resetBike();s.ride=null;return}
 }
 const e=max(0,b.exit);
 b.camera=smoothAt(b.age,0,.572)*(1-smoothAt(e,.627,1.68));
 const sprint=clamp((3.7-s.pursuit.gap)/2.33);
 b.sprint=sprint;
 // Una breve recuperación al pasar por el punto muerto de la biela.
 const cadence=(8.26+min(5,s.time*.061))*(1-.065*cos(b.pedaling*2))*(1+.059*sprint);
 b.pedaling+=dt*cadence*(s.grounded?1:.211)*(s.stun>0?.54:1);
 b.phase+=dt*(14.49+sprint*3.141)*(1-smoothAt(e,.02,.82));
 if(b.exit<0&&s.power.bike>.67){
  const stumble=s.stun>0,rush=s.power.turbo>0||sprint>.47;
  // Solo reacciona a la transición. La frecuencia de eventos no depende de FPS.
  const chance=stumble&&!b.stumbled?.78:rush&&!b.rush?.49:s.lane!==b.lane?.142:0;
  if(chance&&b.age-b.barkAt>2.48&&b.random()<chance)
   b.nextBark=min(b.nextBark,b.age+.091+.119*b.random());
  b.stumbled=stumble;b.rush=rush;b.lane=s.lane;
  if(b.age>=b.nextBark){
   const echo=sound.cue('bark',clamp((b.dogX-s.x)*.434,-.85,.85));
   b.barkAt=b.age;b.echoAt=echo>0?b.age+echo:-3;b.n++;
   b.nextBark=b.age+3.94+3.17*b.random()
  }
 }
 if(!s.grounded&&!b.lastAir)b.airTime=-.096;
 b.lastAir=!s.grounded;
 if(b.airTime)b.airTime+=dt;
 if(b.airTime>=.53)b.airTime=0;
 const side=-s.pursuit.side;
 const follow=smoothAt(b.age,.276,1.051);
 const x=clamp(s.x+side*(1.297-.277*sprint),-3.917,3.917);
 const wantX=b.exit<0?mix(b.side*4.49,x,follow):mix(clamp(s.x+b.leave*1.56,-3.76,3.76),b.leave*4.33,smoothAt(e,.78,1.38));
 // Corre por el lado opuesto a La Jefa. Al saltar de un carril a otro
 // retrasa la zancada un instante para no atravesar la rueda de atrás.
 b.dogX+=clamp(wantX-b.dogX,-dt*11.2,dt*11.2);
 const duckBehind=clamp((.98-abs(b.dogX-s.x))*1.37);
 let gap=2.048-.887*sprint+.156*sin(b.age*2.71)+duckBehind*.956;
 gap=mix(-1.04,gap,smoothAt(b.age,.043,1.015));
 b.dogGap+=clamp(gap-b.dogGap,-dt*4.88,dt*5.941);
}
// Resuelve la flexión a partir de la dirección del pie o del agarre.
// La misma cadena de dos huesos sirve para las alas de Kiko y los brazos de Nico.
const bikeDown=v(0,-1,0);
function bikeContact(a,b,end,l1,l2,pole,amount){
 const to=end.sub(a.position),len=clamp(to.length(),abs(l1-l2)+.0001,l1+l2-.0001);
 to.normalize();
 const middle=(len*len+l1*l1-l2*l2)/(2*len);
 pole.addScaledVector(to,-to.dot(pole)).normalize();
 const elbow=to.clone().multiplyScalar(middle).addScaledVector(pole,sqrt(max(0,l1*l1-middle*middle)));
 const q=new T.Quaternion().setFromUnitVectors(bikeDown,elbow.clone().normalize());
 const fore=to.multiplyScalar(len).sub(elbow).normalize().applyQuaternion(q.clone().invert());
 a.quaternion.slerp(q,amount);
 b.quaternion.slerp(new T.Quaternion().setFromUnitVectors(bikeDown,fore),amount)
}
function showCyclist(s,t,b,ride,strength){
 const actor=actors[selected],owl=selected,hero=actor.root;
 const {chest,head,legs,arms}=actor.parts,pivot=chest.parent;
 const {root,axis,wheels,crank,pedals,bars,shadows,basket}=ride;
 const k=b.pedaling,duck=s.duck,lean=s.bank,air=clamp(s.y*3),landing=sin(PI*s.land/.197);
 const bump=clamp(s.stun*2.6),jerk=sin(27*t)*bump;
 const launch=sin(strength*PI),exiting=b.exit>=0;
 const effort=sin(k-.19)*(1-air)*(1-duck*.717);
 const ankle=side=>(owl?.067:.126)*side*effort-.041*air;
 // Al desmontar continúa rodando por su propia trayectoria. Aunque el
 // jugador vuelva a saltar, la bicicleta sigue bajando hasta el suelo.
 const e=max(0,b.exit),drop=smoothAt(e,0,.457),lag=11.45*e*e;
 const d=s.d-lag,x=exiting?b.coast.x:s.x;
 const coastY=exiting?max(rampFloor(x,d),b.coast.y+b.coast.vy*e-14.925*e*e):0;
 const skew=(effort*.052+.287*lean*(1-duck)+.107*jerk)*(1-drop)+.162*b.side*drop;
 const pitch=-roadPitch(x,d)*(1-air*(1-drop))+(-.243*clamp(s.vy*.121,-1,1)*air+.077*landing-.125*bump)*(1-drop);
 root.visible=true;
 hero.rotation.y+=.042*effort*strength;
 root.rotation.y=mix(hero.rotation.y,PI-Math.atan(direction(d))+.178*b.side,drop);
 if(exiting)root.position.set(x+center(d),coastY+levelAt(d),lag);
 else root.position.copy(hero.position);
 axis.rotation.set(pitch,0,skew,'ZXY');
 const entering=1-smoothAt(b.age,0,.306);
 axis.position.set((.569*drop+.387*entering)*b.side,.015+clamp(s.floor*4)*.04+.106*abs(skew)+.067*launch,entering*.105);
 axis.scale.setScalar(1-.364*entering);
 axis.rotation.y=entering*b.side*1.004;
 for(let i=0;i<2;i++){
  wheels[i].rotation.x=(d-b.start)/.35;
  pedals[i].rotation.x=ankle(i?1:-1)-k;
  const ahead=i?.62:-.607,at=d+ahead;
  const shade=shadows[i];
  shade.visible=true;
  shade.position.set(center(at)+x-axis.position.x,rampFloor(x,at)+levelAt(at)+.08,lag-ahead-axis.position.z);
  shade.rotation.set(-PI/2+roadPitch(x,at),0,-Math.atan(direction(at)));
  shade.scale.set(.515,.77,1)
 }
 crank.rotation.x=k;
 bars.rotation.y=.134*lean+.108*jerk-.043*effort;
 bars.position.y=bikeRig.heights[owl]-(owl?.318:.251)*duck;
 bars.position.z=.376+(owl?.047:.064)*duck;
 bars.scale.y=1-.451*duck;
 if(basket){
  basket.position.set(0,.827-.261*duck,.688+.255*duck);
  basket.rotation.x=.663*duck;
  basket.scale.setScalar(1-.371*duck)
 }
 if(strength<=0)return;
 const hipY=(owl?1.175:.968)-duck*(owl?.176:.091)+.012*sin(2*k-.21)-.031*landing+.046*air+.162*launch;
 const pivotZ=owl?-.15:-.209;
 const hipX=(owl?.013:.019)*effort;
 const base=v(hipX,hipY,pivotZ).applyQuaternion(axis.quaternion).add(axis.position);
 if(exiting)base.x-=axis.position.x;
 pivot.position.x=mix(pivot.position.x,base.x,strength);
 pivot.position.y=mix(pivot.position.y,base.y,strength);
 hero.position.addScaledVector(v(0,0,base.z).applyQuaternion(hero.quaternion),strength);
 pivot.scale.y=mix(pivot.scale.y,1-(owl?.412:.212)*duck,strength);
 pivot.quaternion.slerp(axis.quaternion,strength);
 const fold=(owl?.134:.366)+duck*(owl?1.467:1.103)-.207*bump+.035*sin(2*k)+.12*landing;
 chest.rotation.set(mix(chest.rotation.x,fold,strength),mix(chest.rotation.y,.074*effort,strength),mix(chest.rotation.z,.054*lean-.038*effort,strength));
 head.rotation.x=mix(head.rotation.x,-.664*fold*(1-duck)-duck*(owl?.184:.201)-.116*air+.089*jerk,strength);
 // Al esconderse sobre el manillar, Kiko ladea el pico para conservar
 // la vista de la carretera. Cadera, pedales y agarres siguen con IK.
 head.rotation.y=mix(head.rotation.y,.146*lean+.059*sin(3*t)-.056*effort+(owl?.58:.22)*duck*b.side,strength);
 head.rotation.z+=strength*(.113*lean+.131*bump-.02*effort);
 if(owl){
  const tuck=strength*duck;
  // Encoger el cuello y cargar peso en el manillar saca el pico de la
  // vertical del guardabarros, sin mover las patas sobre las bielas.
  chest.position.z=.168*tuck;
  head.position.z=.017-.073*tuck;
  head.scale.set(1-.085*tuck,1-.017*tuck,1-.132*tuck)
 }
 const pedalHeight=bikeRig.crankY[owl],radius=bikeRig.radii[owl],crankZ=bikeRig.crankZ[owl];
 for(let {a,b:shin,shoe,s:side} of legs){
  const pitch=ankle(side),offset=v(0,owl?.055:.149,owl?-.055:-.052).applyAxisAngle(v(1,0,0),pitch);
  const anchor=v(side*bikeRig.footX[owl]-hipX,(pedalHeight+side*radius*cos(k)+offset.y-hipY)/pivot.scale.y,crankZ+side*radius*sin(k)+offset.z-pivotZ);
  bikeContact(a,shin,anchor,owl?.152:.36,owl?.083:.333,v(.113*side,0,1),strength);
  const q=a.quaternion.clone().multiply(shin.quaternion).invert().multiply(new T.Quaternion().setFromAxisAngle(v(1,0,0),pitch));
  shoe.quaternion.slerp(q,strength)
 }
 for(let {u,f,palm,s:side} of arms){
  const x=bikeRig.grips[owl]*side;
  const hand=v(x,0,owl?-.075:0).applyQuaternion(bars.quaternion).add(bars.position);
  hand.x-=hipX;hand.y=(hand.y-hipY)/pivot.scale.y;hand.z-=pivotZ+chest.position.z;
  hand.applyQuaternion(chest.quaternion.clone().invert());
  bikeContact(u,f,hand,owl?.31:.285,owl?.348:.337,v(side*(owl?.707:.521),-.739,-.712),strength);
  if(owl)f.rotateX(-.358*strength*(1-.594*duck));
  if(palm)palm.rotation.x=mix(palm.rotation.x,.162,strength)
 }
}
function showDog(s,t,b){
 const {root,pose,shade}=firulais;
 const age=b.age,exit=max(0,b.exit),approach=smoothAt(age,.236,.98);
 const side=b.side,move=clamp((s.x-b.dogX)*.632,-1,1),spin=smoothAt(exit,.133,.648);
 const gap=b.dogGap+max(0,exit-.811)**2*6.43,d=s.d-gap;
 const hop=sin(clamp(b.airTime/.496)*PI);
 const leap=max(hop,sin(approach*PI)*.712);
 const tired=smoothAt(exit,.14,.711);
 const run=smoothAt(age,.16,.498)*(1-smoothAt(exit,.087,.746));
 const since=age>=(b.echoAt??-3)?age-max(b.barkAt,b.echoAt??-3):age-b.barkAt;
 const bark=clamp(1-since*4.75);
 // Anticipa el ladrido mirando al ciclista. Los dos ladridos consecutivos
 // comparten un solo giro de cabeza en lugar de dos sacudidas.
 const glance=max(1-smoothAt(b.nextBark-age,0,.21),1-smoothAt(age-max(b.barkAt,b.echoAt??-3),.106,.411))*(1-smoothAt(exit,0,.236))*approach;
 root.visible=shade.visible=true;
 const floor=levelAt(d)+rampFloor(b.dogX,d);
 const x=center(d)+b.dogX;
 root.position.set(x,floor+.556*leap+.032,gap);
 root.rotation.set(-roadPitch(b.dogX,d),PI-Math.atan(direction(d))-(.38+.121*glance)*move+side*.803*(1-approach)+(b.leave||0)*spin*2.372,.17*move,'YXZ');
 root.scale.setScalar(1-.729*smoothAt(exit,1.112,1.67));
 shade.position.set(x,floor+.083,gap);shade.rotation.x=-PI/2+roadPitch(b.dogX,d);
 shade.scale.set(1-.173*leap,1.41-.274*leap,1);
 pose(t,b.phase,{speed:run,turn:-move*(1-spin),leap,alert:smoothAt(age,.036,.288)*(1-approach),bark,tired,tilt:side*(1-approach)-tired*.82,behind:approach>.91&&spin<.165&&glance<.167,glance})
}
function showBike(s,t){
 if(s.loss>0){resetBike();return}
 const b=s.ride;
 if(b){
  const strength=smoothAt(b.age,0,.373)*(1-smoothAt(b.exit,0,.343));
  if(b.exit<.87)showCyclist(s,t,b,bikeRig.model(b.id,selected),strength);
  else bikeRig.hide();
  showDog(s,t,b)
 }
 if(s.stun>0&&(!b||b.exit>=0)){
  const {head,chest,arms}=actors[selected].parts;
  const stumble=clamp(s.stun/.344),wiggle=sin(s.stun*22)*stumble;
  if(selected){
   chest.rotation.y+=.29*wiggle;
   head.rotation.z-=.211*stumble;
   for(let {s:side,u,f} of arms){u.rotation.z+=side*(.399*stumble+.179*wiggle);f.rotation.z-=side*.621*wiggle}
  }else{
   chest.rotation.x+=.228*wiggle;
   head.rotation.x-=.355*stumble;
   for(let {s:side,u,f} of arms){u.rotation.x+=side*.851*wiggle;f.rotation.x+=.5*stumble}
  }
 }
}






