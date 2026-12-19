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
 const honey=0xc76727,fur=0xffefce,apricot=0xf2a055;
 const root=group(parent),body=group(root,0,.446),head=group(body,0,.252,.394);
 root.name='Firulais';root.visible=false;
 const shade=contact(parent,0,0,1,1.46);shade.visible=false;
 head.name='Cabeza';body.name='Lomo y pecho';
 const ears=[],paws=[],details=[],flaps=[];
 const dense=mobileDevice?0:1;
 // Pelaje corto. Ruido estirado según el crecimiento y atenuado al
 // alejarse de cámara, para evitar centelleos en el lomo a velocidad alta.
 const coatMat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x110b08,shininess:14});
 coatMat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 furLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n furLocal=position;');
  shader.fragmentShader='varying vec3 furLocal;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 p=furLocal;
   // Dos escalas de pelo tumbado sobre el pecho y cuello. La densidad
   // de fibra y los reflejos caen suavemente al alejarse la cámara.
   float dx=length(fwidth(p));
   float atten=1.-smoothstep(.0015,.009,dx);
   float edge=1.-max(0.,dot(normal,normalize(vViewPosition)));
   float flow=15.*p.y+4.*p.z-2.*p.x;
   vec3 follicle=floor(vec3(339.*p.x+7.*sin(flow),44.*p.y+4.*p.x,201.*p.z+6.*sin(flow+1.57)));
   vec3 hash=fract(follicle*vec3(.161,.317,.153));
   hash+=dot(hash,hash.zxy+23.84);
   float n=fract((hash.x+hash.y)*hash.z)-.5;
   float phase=(p.x+p.z*.3)*706.+sin(19.*p.y-12.*p.z)*7.4+p.y*63.;
   float strands=sin(phase)+.71*sin(phase*1.777+2.*sin(p.x*65.));
   outgoingLight*=1.+(n*.19+strands*.072)*atten;
   outgoingLight+=vec3(.35,.204,.081)*edge*edge*(.25+.5*normal.y*normal.y)*(.94+n*.41*atten);
   #include <opaque_fragment>`)
 };
 // Mechones orientados sobre la superficie, con las normales inclinadas hacia la raíz.
 // Cada capa se almacena en una sola malla. Las puntas no necesitan transparencia.
 function groom(parent,g,amount,guides,tonal=1){
  const random=seed(919331+amount),ps=g.attributes.position,ns=g.attributes.normal,cs=g.attributes.color;
  const vertex=v(),normal=v(),along=v(),cross=v(),point=v(),direction=v(),tint=col(0);
  const attr=[],colors=[],normals=[],indices=[],tri=g.index.array;
  for(let i=0;i<amount;i++){
   const k=3*Math.floor(random()*tri.length/3),a=tri[k],b=tri[k+1],c=tri[k+2];
   const v1=sqrt(random()),v2=random(),wa=1-v1,wb=v1*v2,wc=1-wa-wb;
   function interpolate(dst,t){
    dst.fromBufferAttribute(t,a).multiplyScalar(wa);
    dst.addScaledVector(point.fromBufferAttribute(t,b),wb);
    return dst.addScaledVector(point.fromBufferAttribute(t,c),wc)
   }
   interpolate(vertex,ps);interpolate(normal,ns).normalize();
   const [x,y,z]=vertex.toArray(),f=guides(x,y,z,normal);
   if(!f)continue;
   const [u,h,w,len,span,lift]=f;
   along.set(u,h,w);along.addScaledVector(normal,-along.dot(normal)).normalize();
   cross.crossVectors(along,normal).normalize();
   tint.fromArray(interpolate(direction,cs).toArray()).multiplyScalar(tonal*(.88+.31*random()));
   const scale=.74+.42*random(),curl=(random()-.5)*.029,start=attr.length/3;
   const tuft=(t,s,thick)=>{
    point.copy(vertex).addScaledVector(along,t*len*scale).addScaledVector(cross,(s*span+curl*t*t)*scale).addScaledVector(normal,thick*lift*scale-.0021);
    attr.push(point.x,point.y,point.z);
    direction.copy(normal).addScaledVector(cross,.28*s).addScaledVector(along,.043+t*.121).normalize();
    normals.push(direction.x,direction.y,direction.z);
    const shade=.805+.178*t+.115*thick;
    colors.push(tint.r*shade,tint.g*shade,tint.b*shade)
   };
   tuft(0,0,0);tuft(.35,-.77,.57);tuft(.48,.04,.966);tuft(.45,.74,.578);tuft(1,0,.76);
   indices.push(start,start+1,start+2,start,start+2,start+3,start+1,start+4,start+2,start+2,start+4,start+3)
  }
  const data=new T.BufferGeometry();
  data.setAttribute('color',new T.Float32BufferAttribute(colors,3));data.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  data.setAttribute('position',new T.Float32BufferAttribute(attr,3));for(let k=0;k<indices.length;k+=3){const t=indices[k+2];indices[k+2]=indices[k];indices[k]=t}data.setIndex(indices);
  const o=mesh(parent,data,coatMat);o.name='Pelaje orientado';o.castShadow=false;return o
 }
 // Manto continuo del lomo al pecho. Secciones transversales a lo largo
 // de la columna, con una mancha crema pintada sobre los vértices.
 const sections=[[-.455,.001,.004,.033],[-.42,.122,.136,.023],[-.334,.18,.172,.016],[-.252,.18,.176,.008],[-.095,.155,.151,-.024],[.077,.189,.212,-.002],[.193,.215,.242,.016],[.319,.187,.226,.019],[.397,.131,.171,.034],[.437,.068,.11,.067],[.452,.002,.001,.092]];
 const back=polish(body,sections,dense?36:26,dense?36:22);
 back.rotateX(PI/2);
 mesh(body,painted(back,(x,y,z)=>{
  const bib=ease(clamp((z-.115-.781*abs(x)-.285*y+.016*sin(61*x+15*y))*16));
  const saddle=ease(clamp((y-.072-.82*(z+.111)**2+.019*sin(21*z+23*x))*20));
  return col(0xab4d21).lerp(col(honey),clamp(.733+1.91*y+.09*sin(27*z)))
   .lerp(col(apricot),clamp(y*2+.213)).lerp(col(fur),bib)
   .lerp(col(0x814024),saddle).lerp(col(0x562820),saddle*ease(clamp((y-.116)*12)))
 }),down);
 groom(body,back,dense?1170:590,(x,y,z)=>[.9*x,-.65-.819*z,-.836+.65*z,.061,.014,.014]);
 // Gola partida bajo el medallón. Las puntas siguen la curva esternal.
 for(let i=-5;i<=5;i++){
  const x=i*.028,q=1-(i/6)**2,z=.315+.082*q;
  strand(body,abs(i)>4?0xf3c485:i%3?0xffe5bb:0xffedc9,
   [[x,.066,z-.055],[x,.004,z],[x*1.04,-.074,z+.009],[x*1.142,-.119-.058*q,z-.023-.017*sin(i*1.51)]],
   t=>.003+.041*pow(1-t,.667),t=>.003+.03*sin(PI*t),9,5)
 }
 const collar=group(body,0,.142,.303);collar.rotation.x=.87;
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
 const badgePivot=group(body,0,.013,.465);details.push(badgePivot);
 ball(badgePivot,gold,0,0,0,.066,.068,.017,16);
 badge(badgePivot,0,0,.017,.057);
 batch(body,true);
 const tail=group(body,0,.043,-.38);
 const arc=[[0,0,0],[0,.073,-.111],[.015,.182,-.171],[.032,.304,-.152],[.045,.384,-.091],[.053,.431,.008],[.064,.427,.126]];
 const tailPath=new T.CatmullRomCurve3(arc.map(q=>v(...q))),ringCount=dense?32:23;
 const frames=tailPath.computeFrenetFrames(ringCount,false);
 const tailGeo=grid(dense?17:12,ringCount,(u,t,i,j)=>{
  const a=u*TAU;
  const width=(.043+.034*sin(PI*t))*(1-.991*pow(t,6))*(1+.078*sin(6*a+3*t)+.047*sin(3*a-5*t));
  return tailPath.getPointAt(t).addScaledVector(frames.normals[j],cos(a)*width).addScaledVector(frames.binormals[j],sin(a)*width).toArray()
 });
 const color=tailGeo.attributes.uv;
 const hairColors=new Float32Array(color.count*3);
 for(let i=0;i<color.count;i++){
  const u=color.getX(i),t=color.getY(i);
  col(honey).lerp(col(apricot),.164+.127*sin(u*TAU*8+3*t)).lerp(col(fur),ease(clamp((t-.516+.04*sin(TAU*u*6))*14))).toArray(hairColors,i*3)
 }
 tailGeo.setAttribute('color',new T.BufferAttribute(hairColors,3));
 mesh(tail,tailGeo,coatMat);
 for(let j=0;j<(dense?15:9);j++){
  const f=j/(dense?14:8),a=j*2.3999,lo=.146+.49*f;
  const points=[0,.31,.71,1].map(t=>{
   const h=lo+.292*t,p=tailPath.getPointAt(h),idx=Math.round(h*ringCount),r=.043+.023*t-.016*lo;
   return p.addScaledVector(frames.normals[idx],cos(a)*r).addScaledVector(frames.binormals[idx],sin(a)*r).toArray()
  });
  strand(tail,lo>.43?fur:j%3?0xcf7629:0xda8033,points,t=>.023*(1-t)+.0003,t=>.019*(1-t)+.0003,8,5)
 }
 batch(tail);
 groom(tail,tailGeo,dense?525:258,(x,y,z)=>[.052,-z-.11+y*.65,y-.17,.039,.011,.01]);
 // Cara con órbitas talladas. Sobre cada órbita se construye una córnea
 // convexa recortada por dos curvas de párpado, con su cierre por morph.
 const skull=[[-.209,.02,.023,.092],[-.184,.121,.119,.064],[-.134,.205,.187,.042],[-.067,.254,.228,.027],[-.027,.28,.246,.02],[.048,.271,.255,.008],[.129,.249,.239,.007],[.207,.186,.179,-.006],[.252,.084,.09,-.021],[.261,.002,.002,-.028]];
 const shape=(x,y)=>{
  const q=abs(x),ex=(q-.113)/.074,ey=(y-.059)/.077;
  return .088*bell((q-.053)/.097,(y+.065)/.059)+.031*bell(x/.043,(y+.012)/.111)
   -.019*bell(ex,ey)+.021*bell((q-.119)/.076,(y-.132-.011*ex)/.039)
   +.024*bell((q-.175)/.054,(y+.033)/.061)-.012*bell((q-.124)/.034,(y+.103)/.028)
   +.009*bell((q-.035)/.036,(y-.167)/.081)
 };
 function faceAt(x,y){
  const [w,d,z]=profile(skull,y);
  return z+d*sqrt(max(0,1-(x/w)**2))+shape(x,y)
 }
 function coat(x,y,z){
  const front=clamp(10*(z+.003)),q=abs(x),u=x+.009*sin(19*y+3*z),e=.005*sin(58*y+20*x);
  const blaze=.022+.022*bell(y/.072,0)+.031*bell((y-.19)/.056,0)-abs(u);
  const cream=max(blaze+e,-.093-y+.064*bell((q-.076)/.088,0)+.015*sin(29*x+1.21)+e);
  const patch=ease(clamp((.978-((x-.151)/.148)**2-((y-.061)/.156)**2+.034*sin(58*y+17*x))*4));
  const c=col(0xb95624).lerp(col(0xf2a04e),clamp(.33+1.48*y+.31*front));
  c.lerp(col(0x74371d),patch*(.44+.56*front))
   .lerp(col(0xf6b564),.83*bell((q-.111)/.085,(y-.135)/.033)*front)
   .lerp(col(0xffedce),ease(clamp(.47+cream*32))*clamp(1.36-2.71*q)*front)
   .lerp(col(0x73331f),.658*bell((q-.116)/.087,(y-.052)/.074)*front)
   .lerp(col(0x65311b),.392*bell((q-.246)/.063,(y-.07)/.222)*clamp(1-z*4))
   .lerp(col(0xffb276),.56*bell((q-.17)/.047,(y+.059)/.033)*front);
  return c.multiplyScalar(.835+.213*clamp(.46+y*4.7)+.037*cos(x*64+y*42))
 }
 function skullSurface(detail){
  const g=polish(head,skull,detail?(dense?81:62):30,detail?(dense?56:37):19);
  const ps=g.attributes.position;
  if(detail)for(let i=0;i<ps.count;i++){
   const x=ps.getX(i),y=ps.getY(i),z=ps.getZ(i);
   if(z>0)ps.setZ(i,z+clamp(z*13)*shape(x,y))
  }
  g.computeVertexNormals();
  return painted(g,coat)
 }
 const full=skullSurface(true),rear=skullSurface(false),faceMat=coatMat;
 const furMesh=mesh(head,full,faceMat),snout=group(head),dogEyes=[];
 furMesh.name='Cráneo y máscara de miel';
 const lensTexture=texture(256,256,c=>{
  const rnd=seed(90753);
  const disc=(x,y,r,fill)=>{c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill()};
  const cream=c.createRadialGradient(128,127,80,128,127,172);
  cream.addColorStop(0,'#fff4e6');cream.addColorStop(1,'#b68e83');
  c.fillStyle=cream;c.fillRect(0,0,256,256);
  disc(128,128,108,'#371511');
  const amb=c.createLinearGradient(128,34,128,226);
  amb.addColorStop(0,'#170e17');amb.addColorStop(.47,'#5a2c1b');amb.addColorStop(.91,'#d78838');amb.addColorStop(1,'#85401b');disc(128,128,100,amb);
  for(let j=0;j<275;j++){
   const a=j*TAU/275,r=74+rnd()*22;
   c.lineWidth=1+rnd();c.strokeStyle=j%3?'#fff2a925':'#300a103b';
   c.beginPath();c.moveTo(128+62*cos(a),128+62*sin(a));c.lineTo(128+r*cos(a+.018),128+r*sin(a+.018));c.stroke()
  }
  const shade=c.createLinearGradient(0,45,0,187);
  shade.addColorStop(0,'#251524');shade.addColorStop(.52,'#080813');shade.addColorStop(1,'#1c0b08');disc(128,128,74,shade);
  const sky=c.createLinearGradient(0,12,0,133);sky.addColorStop(0,'#8ac0fb85');sky.addColorStop(1,'#8ac0fb00');
  c.beginPath();c.ellipse(127,83,87,48,.034,0,TAU);c.fillStyle=sky;c.fill();
  disc(159,78,20,'#fff');disc(183,113,6.4,'#e9f8ff');disc(99,192,5.7,'#fde7beaa');
  const rim=c.createLinearGradient(0,0,0,58);rim.addColorStop(0,'#1e0d18aa');rim.addColorStop(1,'#11091200');
  c.fillStyle=rim;c.fillRect(0,0,256,58)
 });
 const cornea=new T.MeshPhongMaterial({map:lensTexture,side:T.DoubleSide,shininess:77,specular:0x252129});
 cornea.name='Córnea miel';
 function puppyEye(s){
  const L=dense?31:23,H=dense?13:9;
  const socket=(u,t,closed)=>{
   const a=u*2-1,r=sqrt(max(.000001,1-a*a)),x=s*(.114+.067*a);
   const y=.056+.003*a+.061*r*mix(mix(-.872,1.065,t),-.19+.021*t,closed);
   const z=faceAt(x,y)+.006+(.019+.012*(1-(t*2-1)**2))*r*r*(1-closed);
   return [x,y,z]
  };
  const g=grid(L,H,(u,t)=>socket(u,t,0),(u,t)=>[.5+((u-.5)*.97+.028)*s,.491+(t-.5)*.932*sqrt(max(0,1-(2*u-1)**2))]);
  const shut=grid(L,H,(u,t)=>socket(u,t,1));
  g.morphAttributes.position=[shut.attributes.position];g.morphAttributes.normal=[shut.attributes.normal];
  const lens=mesh(snout,g,cornea);lens.name='Mirada '+s;
  const lines=[];
  for(const edge of [0,1]){
   const path=(u,y,k)=>{
    const [x,a,z]=socket(u,edge,k);
    const b=(y-.5)*TAU,r=.001+(edge?.0049:.0021)*sin(PI*u)**.42;
    return [x,a+sin(b)*r,z+cos(b)*r]
   };
   const ring=grid(L,6,(u,v)=>path(u,v,0));
   ring.morphAttributes.position=[grid(L,6,(u,v)=>path(u,v,1)).attributes.position];
   const lash=mesh(snout,ring,new T.MeshPhongMaterial({color:edge?0x30131a:0x8e4930,side:T.DoubleSide}));
   lines.push(lash)
  }
  const brow=group(snout,s*.115,.155,0);
  const pts=Array.from({length:8},(_,i)=>{
   const t=i/7,x=s*(.066+.087*t),y=.154-.008*t+.018*sin(PI*t);
   return [x-s*.115,y-.155,faceAt(x,y)+.002]
  });
  strand(brow,s>0?0xffc47d:0x863e20,pts,t=>.001+.011*pow(sin(PI*t),.53),t=>.001+.009*pow(sin(PI*t),.49),12,7);batch(brow);
  dogEyes.push({s,lens,brow,lines})
 }
 for(const s of sides)puppyEye(s);
 groom(head,full,dense?1980:826,(x,y,z)=>{
  const h=abs(x);
  if(z>.062&&h<.204&&y<.193)return;
  if(y>.147)return [1.21,.164,-.41,.042,.009,.009];
  return [.71*x,-1,-.164-.19*cos(14*x),.038+.022*clamp((-y+.162)*6),.012,.013]
 });
 const top=group(head,0,.238,.029);
 for(let j=0;j<7;j++){
  const x=-.078+j*.023,a=j*.792,f=.39+.57*sin(a);
  strand(top,[0xe29336,0xfab558,0xf1a345][j%3],
   [[x,-.031,-.069],[x-.014,.015,.018],[x+.022,.025+.036*f,.037],[x+.082+.007*cos(j),.013+.048*f,.032-.009*j]],
   t=>.037*pow(1-t,.711)+.001,t=>.024*sin(PI*t)+.003,12,6)
 }
 locksBatch(top);
 for(let s of sides){
  for(let j=0;j<3;j++){
   const x=s*(.052+.021*j),y=-.081-.009*(j%2);
   ball(snout,0x925026,x,y,faceAt(x,y),.0047,.0043,.0038,8)
  }

  // Flecos que nacen en las mejillas y se funden con el pelaje.
  for(let j=0;j<4;j++){
   const y=.008-.024*j;
   strand(head,j<2?honey:0xffda92,[[s*.213,y,.047],[s*.253,y-.023,.045],[s*(.29-.006*j),y-.051,.021]],t=>.019*(1-t)+.001,t=>.038*(1-t)+.001,9,6)
  }
  const ear=group(head,s*.184,.149,-.038);
  const earMesh=polish(ear,[[-.354,.003,.004,.072,.072*s],[-.335,.043,.068,.045,.096*s],[-.291,.061,.105,.018,.118*s],[-.212,.054,.122,-.032,.136*s],[-.127,.058,.123,-.049,.14*s],[-.035,.07,.118,-.027,.106*s],[.016,.074,.094,-.019,.057*s],[.052,.008,.016,-.018,0]],dense?26:18,dense?29:17);
  const earP=earMesh.attributes.position;
  for(let k=0;k<earP.count;k++){
   const y=earP.getY(k),z=earP.getZ(k),x=earP.getX(k);
   const fold=.012*bell((z+.05-.168*y)/.037,(y+.218)/.133)-.014*bell((z+.105-.129*y)/.027,(y+.173)/.14);
   earP.setX(k,x+s*(fold+.006*cos(69*z+12*y)*clamp((-y-.18)*9)));
  }
  earMesh.computeVertexNormals();
  mesh(ear,painted(earMesh,(x,y,z)=>col(0x48221d).lerp(col(0xa15428),clamp(.789+1.789*y+z*2.97))
    .lerp(col(0x3e1d17),.71*bell((z-.014+.24*y)/.022,(y+.142)/.172))
    .lerp(col(0xeda66a),.477*bell((z-.109)/.029,(y+.28)/.066))),down);
  const fringe=groom(ear,earMesh,dense?316:137,(x,y,z)=>[s*.28,-1,-.084,.045,.012,.008]);
  // La punta se flexiona un instante después de la base al galopar.
  for(const part of [ear.children[0],fringe]){
  const rest=part.geometry.attributes.position,fold=rest.clone();
  for(let i=0;i<rest.count;i++){
   const weight=ease(clamp((-rest.getY(i)-.084)/.246));
   fold.setX(i,rest.getX(i)+s*.04*weight);
   fold.setZ(i,rest.getZ(i)-.088*weight)
  }
  part.geometry.morphAttributes.position=[fold];part.updateMorphTargets();
  flaps.push(part)
  }
  ears.push(ear)
 }
 // Un solo volumen del plano nasal, con fosas hundidas y borde de piel suave.
 const nose=polish(snout,[[-.043,.001,.006],[-.032,.027,.025],[-.013,.051,.035],[.01,.061,.04],[.029,.048,.028],[.035,.003,.007]],36,21,.91);
 const np=nose.attributes.position;
 function groove(x,y){return bell((abs(x)-.033)/.012,(y-.004+.41*(abs(x)-.033))/.007)}
 for(let i=0;i<np.count;i++){
  const x=np.getX(i),y=np.getY(i),z=np.getZ(i);
  if(z>0)np.setZ(i,z-.016*groove(x,y)-.003*bell(x/.004,(y+.02)/.024))
 }
 nose.computeVertexNormals();
 const leather=new T.MeshPhongMaterial({vertexColors:true,shininess:42,specular:0x503b35});
 mesh(snout,painted(nose,(x,y,z)=>col(0x221820).lerp(col(0x564247),clamp(.24+y*12+.23*bell((x+.009)/.023,(y-.019)/.009))).lerp(col(0x08070d),clamp(3*groove(x,y)))),leather,0,-.043,.361);
 for(const s of sides){
  const path=Array.from({length:14},(_,j)=>{
   const t=j/13,x=.122*t*s,y=-.114-.007*sin(PI*t)+.025*t*t;
   return [x,y,faceAt(x,y)+.004]
  });
  strand(snout,0x512427,path,t=>.003+.005*sin(PI*t),t=>.004+.003*sin(PI*t),16,6)
 }
 line(snout,0x66372a,[[0,-.075,.358],[0,-.092,faceAt(0,-.092)+.004],[0,-.114,faceAt(0,-.114)+.003]],.0029,10,5);
 const smile=grid(36,12,(u,t)=>{
  const k=2*u-1,x=.122*k;
  const y=-.114-.007*sin(PI*abs(k))+.025*k*k-.064*pow(max(0,1-k*k),.73)*t;
  return [x,y,faceAt(x,y)+.004+.031*sin(PI*t*.59)*(1-k*k)]
 });
 mesh(snout,painted(smile,(x,y,z)=>col(0x31141a).lerp(col(0xb6424a),.53*bell(x/.072,(y+.171)/.018))),new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide}));
 const jaw=group(head,0,-.127,.184);
 mesh(jaw,polish(jaw,[[-.088,.003,.005,.037],[-.075,.073,.091,.036],[-.059,.114,.116,.029],[-.039,.111,.106,.035],[-.026,.098,.083,.032]],20,10),fur);
 ball(jaw,0x4e252a,0,-.027,.061,.093,.026,.084,14);
 // La comisura gira con la mandíbula hasta encontrarse con el labio
 // superior. El interior sigue visible de perfil al ladrar.
 for(let s of sides){
  mesh(jaw,grid(12,7,(u,t)=>{
   const y=.018*(1-u)-.047*t*(.56+.44*u),z=.039+.072*u;
   return [s*(.095-.026*u-.014*t),y-.011,z]
  }),0x482024);
  ball(jaw,0xfdf2d5,s*.071,-.025,.099,.007,.009,.006,7)
 }
 const tongue=group(jaw,0,-.015,.105);
 const tongueSurface=polish(tongue,[[-.034,.022,.009],[.038,.047,.015],[.09,.048,.013],[.124,.035,.011],[.14,0,0]],18,14);
 tongueSurface.rotateX(PI/2);
 const papilla=tongueSurface.attributes.position;
 for(let i=0;i<papilla.count;i++){
  const x=papilla.getX(i),z=papilla.getZ(i);
  papilla.setY(i,papilla.getY(i)+.007*sin(z*29)-.019*ease(clamp((z-.064)/.071))+.0028*bell(x/.018,z/.131))
 }
 tongueSurface.computeVertexNormals();
 mesh(tongue,tongueSurface,0xff7387,0,-.012,0);
 line(tongue,0xbe4758,[[0,.009,.011],[0,.012,.051],[0,.004,.092]],.0024,7,5);
 batch(tongue);batch(jaw);batch(snout);batch(head);
 details.push(snout,jaw);
 for(let front of [false,true])for(let s of sides){
  const leg=group(body,s*(front?.125:.119),.011,front?.227:-.252);
  const low=group(leg,0,-.219),foot=group(low,0,-.198);
  const w=front?.082:.095;
  const thigh=polish(leg,[[-.256,.02,.021,0],[-.218,.052,.054,.002],[-.139,w*.872,w*1.034,.008],[-.041,w,w*1.148,.004],[.03,w*.948,w,0],[.098,.037,.039,0]],16,16);
  mesh(leg,painted(thigh,(x,y,z)=>col(honey).lerp(col(apricot),.046+.632*clamp((-y-.073)*6)).lerp(col(fur),front?.54*clamp((z-.04)*14)*clamp((y+.167)*7):0)),coatMat);
  const shin=polish(low,[[-.213,.028,.032,0],[-.181,.044,.047,-.005],[-.113,.044,.044,front?0:-.02],[-.083,.045,.045,front?0:-.022],[-.041,.049,.047,front?.003:-.01],[.008,.052,.053,0],[.039,.031,.033,0]],14,13);
  mesh(low,painted(shin,(x,y,z)=>col(apricot).lerp(col(fur),clamp((-.076-y+.01*sin(66*x)) *57))),coatMat);
  mesh(foot,polish(foot,[[-.053,.047,.06,.017],[-.031,.062,.083,.016],[.004,.056,.071,.009],[.021,.048,.05,.006],[.04,.032,.032,0]],14,9),fur);
  ball(foot,0x944935,0,-.05,.023,.037,.008,.041,10);
  for(let j of [-1,0,1]){
   const z=.091-.016*abs(j);
   ball(foot,0xffedca,j*.039,-.028,z,.026,.028,.035,9);
   ball(foot,0x774432,j*.039,-.051,z,.014,.007,.018,7);
   ball(foot,0xce975c,j*.039,-.039,z+.03,.007,.007,.009,6)
  }
  batch(leg);batch(low);batch(foot);paws.push({leg,low,foot,s,front})
 }
 root.traverse(o=>{if(o.material===batchMat||o.material===down)o.material=coatMat;if(o.isMesh&&mobileDevice)o.castShadow=false});
 function pose(t,phase,{speed=0,turn=0,leap=0,alert=0,bark=0,tired=0,tilt=0,behind=false,glance=0,breath=0}={}){
  const fly=clamp(leap*2),step=speed*(1-fly),cycle=sin(phase*2),pant=sin(t*17),wag=sin(t*15.3);
  const showFace=!behind;
  for(const part of details)part.visible=showFace;
  furMesh.geometry=showFace?full:rear;furMesh.material=showFace?faceMat:coatMat;
  const spring=sin(phase*2-.52);
  badgePivot.rotation.set(.143*sin(phase*2-.72)*step-.32*fly,.194*turn,-.263*step*sin(phase-.353)+turn*.181);
  top.rotation.set(.203*step*spring+.183*fly-.16*tired,.109*turn,.116*step*cos(phase));
  body.position.y=.445+step*(.009+.035*cycle)+.007*sin(t*(3+8*tired))-.063*tired-.048*alert;
  body.rotation.set(.144*step*cos(phase*2-.39)-.227*fly-.27*tired,step*.087*sin(phase),-.114*turn+.038*step*cos(phase));
  head.rotation.set(-.14-.166*alert-.215*bark+.091*spring*step+.351*tired+.042*pant*tired,turn*(.54+.659*glance)+.062*sin(t*3.2),.045*sin(phase)+.086*sin(3.328*t)*(1-speed)+.267*tilt-.147*alert+.096*tired);
  tail.rotation.set(-.053+.16*spring*speed+.079*sin(4*t)+.161*alert-.932*tired-.197*bark,.179*turn-.331*bark,(.442+.241*speed+.164*bark-.42*tired)*wag);
  jaw.rotation.x=.068+.119*speed+.032*pant+.348*bark+.162*tired+.159*breath;
  tongue.scale.z=.704+.249*speed+.36*tired+.067*pant-.293*bark+.131*breath;
  tongue.rotation.set(.094+.324*tired+.091*pant+.093*step*cos(phase),-.137*turn,.079*pant);
  const blink=1-.997*pow(max(0,cos(t*2.782+1.253+.188*sin(4.11*t))),92);
  if(showFace)for(const {s,lens,brow,lines} of dogEyes){
   const close=clamp(1-blink+.21*tired+.082*bark-.042*alert);
   lens.morphTargetInfluences[0]=close;
   for(const rim of lines)rim.morphTargetInfluences[0]=close;
   brow.position.y=.155+.008*alert+.009*bark-.011*tired+.004*sin(3.2*t+s);
   brow.rotation.z=s*(-.022+.23*alert-.25*tired+.13*tilt);
   brow.position.z=.002+( .155-brow.position.y)*.72;
  }
  for(let j=0;j<2;j++){
   let s=2*j-1;
   flaps[j*2].morphTargetInfluences[0]=flaps[j*2+1].morphTargetInfluences[0]=.17*step*(1+sin(2*phase-1.12+s*.31))+.19*leap;

   ears[j].rotation.set(-.08+.856*speed+.36*step*sin(2*phase-.63+.13*s)+.339*leap+.077*pant*(1-tired),s*(.134*turn+.23*alert),s*(.154+.373*speed+.277*step*cos(phase*2+.36*s)+.221*bark+.254*alert+.208*leap));
  }
  for(let {leg,low,foot,s,front} of paws){
   const a=phase+(front?0:PI-.353)+s*.537;
   // Extensión de zancada y recobro de la articulación delantera y del corvejón.
   const fold=max(0,-sin(a));
   const h=body.position.y+leg.position.y-leg.position.z*sin(body.rotation.x)+leg.position.x*sin(body.rotation.z);
   const dy=h-.058-(front?.111:.139)*step*fold-.062*fly;
   const dz=.205*step*cos(a)+(front?.276:-.26)*fly+(front?.072:.037)*tired+(1-step)*(1-tired)*(front?.038:-.081);
   const reach=clamp(Math.hypot(dy,dz),.083,.4169);
   const bend=(front?-1:1)*Math.acos((reach*reach-.219**2-.198**2)/(2*.219*.198));
   const angle=Math.atan2(-dz,dy)-Math.atan2(.198*sin(bend),.219+.198*cos(bend));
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
 for(const actor of actors)actor.parts.chest.scale.z=1;
 if(firulais)firulais.root.visible=firulais.shade.visible=false
}
function startBike(s,id=0){
 resetBike();
 if(!firulais)firulais=makeFirulais(track);
 const side=-s.pursuit.side;
 s.ride={id,age:0,exit:-1,camera:0,start:s.d,side,dogX:side*4.49,dogGap:-1.04,phase:0,pedaling:0,airTime:0,lastAir:false,sprint:0};
 // El sonido tiene su propio generador. Nunca consume la secuencia del recorrido.
 const random=seed(crypto.getRandomValues(new Uint32Array(1))[0]);
 Object.assign(s.ride,{random,nextBark:.46+.28*random(),barkAt:-3,n:0,echoAt:-3,pantAt:-3,nextPant:2.11+1.94*random(),voice:'play',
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
   b.pantAt=b.age;
   sound.cue('pant',clamp((b.dogX-s.x)*.419,-.79,.79),Math.hypot(b.dogX-s.x,b.dogGap))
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
  if(chance&&b.age-b.barkAt>2.48&&b.age-b.pantAt>.42&&b.random()<chance){
   b.nextBark=min(b.nextBark,b.age+.112+.131*b.random());
   b.voice=stumble?'alert':rush?'double':'short'
  }
  b.stumbled=stumble;b.rush=rush;b.lane=s.lane;
  if(b.age>=b.nextBark){
   const echo=sound.cue('bark',clamp((b.dogX-s.x)*.434,-.85,.85),Math.hypot(s.x-b.dogX,b.dogGap),b.voice);
   b.barkAt=b.age;b.echoAt=echo>0?b.age+echo:-3;b.n++;
   b.nextBark=b.age+3.94+3.17*b.random();
   const options=['double','play','short','alert'].filter(x=>x!==b.voice);
   b.voice=options[Math.floor(b.random()*options.length)]
  }
  if(b.age>b.nextPant&&b.age-b.barkAt>.793&&b.nextBark-b.age>.693&&s.power.bike>1.43){
   b.pantAt=b.age;b.nextPant=b.age+5.71+4.91*b.random();
   sound.cue('breath',clamp((b.dogX-s.x)*.4,-.76,.76),Math.hypot(s.x-b.dogX,b.dogGap))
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
const bikeDown=v(0,-1,0),bikeRight=v(1,0,0);
const riderJoint=v(),riderDir=v(),riderQ=new T.Quaternion(),riderInv=new T.Quaternion();
const riderOffset=v(),riderToe=v(),riderPole=v(),riderHeel=v();
const riderBase=v(),riderShift=v();
function bikeContact(a,b,end,l1,l2,pole,amount){
 const to=end.sub(a.position),len=clamp(to.length(),abs(l1-l2)+.0001,l1+l2-.0001);
 to.normalize();
 const middle=(len*len+l1*l1-l2*l2)/(2*len);
 pole.addScaledVector(to,-to.dot(pole)).normalize();
 const elbow=riderJoint.copy(to).multiplyScalar(middle).addScaledVector(pole,sqrt(max(0,l1*l1-middle*middle)));
 const q=riderQ.setFromUnitVectors(bikeDown,riderDir.copy(elbow).normalize());
 const fore=to.multiplyScalar(len).sub(elbow).normalize().applyQuaternion(riderInv.copy(q).invert());
 a.quaternion.slerp(q,amount);
 b.quaternion.slerp(riderInv.setFromUnitVectors(bikeDown,fore),amount)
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
 bars.position.z=.376+(owl?.047:.064)*duck-.036*bump-(owl?.036:0)*(1-duck);
 bars.scale.y=1-.451*duck;
 if(basket){
  basket.position.set(0,.827-.261*duck,.688+.255*duck);
  basket.rotation.x=.663*duck;
  basket.scale.setScalar(1-.371*duck)
 }
 // El torso se recoge sobre el manillar sin acortar las piernas.
 // El eje local Z del pecho apunta hacia el asfalto al agacharse.
 chest.scale.z=1-(owl?.324:.138)*strength*duck*duck;
 if(strength<=0)return;
 // Resolver el intervalo vertical de cadera que ambas piernas pueden
 // alcanzar. El tobillo conserva su ángulo al comprimirse la postura.
 const pedalHeight=bikeRig.crankY[owl],radius=bikeRig.radii[owl],crankZ=bikeRig.crankZ[owl];
 const pivotZ=owl?-.149:-.209,hipX=(owl?.013:.019)*effort;
 const l1=owl?.152:.36,l2=owl?.083:.333;
 const compression=1-(owl?.115:.239)*duck;
 const wanted=(owl?1.166:.969)-duck*(owl?.093:.091)+.013*sin(2*k-.21)-.031*landing+.046*air;
 let roof=Infinity,low=-Infinity;
 function pedalPoint(side,hipY,scale){
  riderOffset.set(0,owl?.055:.149,owl?-.055:-.052).applyAxisAngle(bikeRight,ankle(side));
  return riderToe.set(side*bikeRig.footX[owl]-hipX,(pedalHeight+side*radius*cos(k)-hipY)/scale+riderOffset.y,crankZ+side*radius*sin(k)+riderOffset.z-pivotZ)
 }
 for(const {a,s:side} of legs){
  const p=pedalPoint(side,0,compression),r2=(p.z-a.position.z)**2+(p.x-a.position.x)**2;
  roof=min(roof,(p.y-a.position.y+sqrt(max(0,(l1+l2-.001)**2-r2)))*compression);
  const inner=(l1-l2+.001)**2-r2;
  if(inner>0)low=max(low,(p.y-a.position.y+sqrt(inner))*compression)
 }
 const hipY=clamp(wanted,min(low,roof),roof)+.138*launch;
 const base=riderBase.set(hipX,hipY,pivotZ).applyQuaternion(axis.quaternion).add(axis.position);
 if(exiting)base.x-=axis.position.x;
 pivot.position.x=mix(pivot.position.x,base.x,strength);
 pivot.position.y=mix(pivot.position.y,base.y,strength);
 // El impulso de salida separa el calzado de la rueda que sigue
 // rodando. Arco visual del esqueleto, sin desplazar el centro de juego.
 if(exiting){
  const spring=launch*(1-duck)*(1-.68*air);
  pivot.position.x+=spring*b.side*(owl?.381:.402);
  pivot.position.y+=spring*(owl?.275:.456);
  pivot.rotation.z+=.119*b.side*spring;
  pivot.rotation.x+=.148*spring
 }
 hero.position.addScaledVector(riderShift.set(0,0,base.z).applyQuaternion(hero.quaternion),strength);
 pivot.scale.y=mix(pivot.scale.y,compression,strength);
 pivot.quaternion.slerp(axis.quaternion,strength);
 const fold=(owl?.154:.358)+duck*(owl?1.675:1.103)-.158*bump+.035*sin(2*k)+.12*landing;
 chest.rotation.set(mix(chest.rotation.x,fold,strength),mix(chest.rotation.y,.074*effort,strength),mix(chest.rotation.z,.054*lean-.038*effort,strength));
 head.rotation.x=mix(head.rotation.x,-.664*fold*(1-duck)-duck*(owl?.362:.209)-.116*air+.089*jerk,strength);
 // Al esconderse sobre el manillar, Kiko ladea el pico para conservar
 // la vista de la carretera. Cadera, pedales y agarres siguen con IK.
 head.rotation.y=mix(head.rotation.y,.146*lean+.059*sin(3*t)-.056*effort+(owl?.951:.254)*duck*b.side,strength);
 head.rotation.z+=strength*(.113*lean+.131*bump-.02*effort);
 if(owl){
  const tuck=strength*duck;
  // Encoger el cuello y cargar peso en el manillar saca el pico de la
  // vertical del guardabarros, sin mover las patas sobre las bielas.
  chest.position.z=.125*tuck;
  head.position.z=.017+.042*tuck;
  head.scale.set(1-.092*tuck,1-.074*tuck,1-.048*tuck)
 }
 for(let {a,b:shin,shoe,s:side} of legs){
  bikeContact(a,shin,pedalPoint(side,hipY,pivot.scale.y),l1,l2,riderPole.set(.113*side,0,1),strength);
  const q=riderQ.copy(a.quaternion).multiply(shin.quaternion).invert().multiply(riderInv.setFromAxisAngle(bikeRight,ankle(side)));
  shoe.quaternion.slerp(q,strength)
 }
 for(let {u,f,palm,s:side} of arms){
  const x=bikeRig.grips[owl]*side;
  const hand=riderHeel.set(x,0,owl?-.075:0).applyQuaternion(bars.quaternion).add(bars.position);
  hand.x-=hipX;hand.y=(hand.y-hipY)/pivot.scale.y;hand.z-=pivotZ+chest.position.z;
  hand.applyQuaternion(riderInv.copy(chest.quaternion).invert());hand.z/=chest.scale.z;
  bikeContact(u,f,hand,owl?.31:.285,owl?.348:.337,riderPole.set(side*(owl?.707:.521),-.739,-.712),strength);
  // Las plumas primarias y el puño rodean el agarre ya resuelto.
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
 const bark=max(smoothAt(since,0,.057)*(1-smoothAt(since,.106,.247)),.24*(1-smoothAt(b.nextBark-age,0,.101))*(exit===0));
 const breathTime=b.age-b.pantAt;
 const breath=breathTime<1?bell((breathTime-.059)/.056,0)+.655*bell((breathTime-.194)/.053,0)
  +(exit>0?.951*bell((breathTime-.345)/.062,0)+.519*bell((breathTime-.488)/.051,0)
   +.74*bell((breathTime-.646)/.062,0)+.466*bell((breathTime-.775)/.071,0):0):0;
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
 pose(t,b.phase,{speed:run,turn:-move*(1-spin),leap,alert:smoothAt(age,.036,.288)*(1-approach),bark,tired,breath,tilt:side*(1-approach)-tired*.82,behind:approach>.91&&spin<.165&&glance<.167,glance})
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






