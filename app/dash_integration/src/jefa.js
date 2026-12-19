'use strict';
// La Jefa · V9. Las facciones, las prendas y los rizos se construyen en el espacio local de cada articulación.
// Muñeca con pulgar e índice articulados. El origen de cada marcador
// coincide con la yema a la que pertenece, también durante el cierre.
function gripJefa(f,tone){
 const rig=group(f,0,-.348,0),palm=group(rig);
 rig.visible=false;
 const surface=polish(palm,[[-.113,.023,.026],[-.09,.061,.038],[-.048,.057,.042],[0,.039,.04],[.019,.034,.035]],18,15,.89);
 mesh(palm,surface,tone);palm.rotation.z=-1.79;
 for(let i=0;i<3;i++){
  const x=-.072+.008*i,y=.003-.023*i,z=-.008-.004*i;
  const path=[[x,y,z],[x-.039,y+.003,z-.006],[x-.055,y+.006,z+.014],[x-.048,y+.005,z+.038],[x-.03,y+.013,z+.047]];
  strand(rig,i?0xde8b65:tone,path,t=>.016-.003*t,.014,10,8);
  ball(rig,tone,...path[4],.013,.013,.014,9)
 }
 batch(rig);batch(palm);
 const digits=sides.map(s=>{
  const digit=group(rig,-.055,.04,.018*s);
  const path=[[0,0,0],[-.036,.019,s*.036],[-.07,.029,s*.047],[-.092,.023,s*.038]];
  strand(digit,tone,path,t=>.024-.005*t,t=>.025-.006*t,12,8);
  const tip=path[3],pad=group(digit,...tip);
  ball(digit,tone,...tip,.02,.019,.019,13);
  const nail=ball(digit,0xf3ac92,-.085,.026,s*.055,.012,.012,.004,11);
  nail.rotation.y=-s*.36;batch(digit);
  return {digit,pad,s}
 });
 function close(pressure,owl){
  for(const {digit,s} of digits)digit.rotation.y=s*mix(.314,owl?-.215:-.039,pressure);
  return digits[0].pad.getWorldPosition(v()).lerp(digits[1].pad.getWorldPosition(v()),.5)
 }
 return {rig,close,tips:digits.map(d=>d.pad)}
}

// Topología compartida entre la mano extendida y el puño. Una sección
// más ancha en la almohadilla y un marco transportado a cada nudillo
// conservan la orientación de las uñas durante la interpolación.
function manoJefa(parent,s,tone,open=false){
 const h=group(parent),parts=[];
 const handShape=open?[[-.113,.019,.042],[-.094,.032,.069],[-.057,.037,.071],[-.021,.04,.056],[.012,.042,.048],[.042,.043,.045]]:
  [[-.104,.022,.044],[-.084,.046,.06],[-.057,.05,.065],[-.019,.048,.057],[.01,.043,.048],[.042,.044,.046]];
 const palm=polish(h,handShape,16,12,.86);
 const pp=palm.attributes.position;
 for(let i=0;i<pp.count;i++){
  const x=s*pp.getX(i),y=pp.getY(i),z=pp.getZ(i);
  const mound=bell((y+.052)/.037,(z-.036)/.035),dip=bell((y+.068)/.028,z/.03);
  pp.setX(i,s*(x+clamp(-x*42)*(.009*dip-.013*mound)))
 }
 palm.computeVertexNormals();mesh(h,palm,tone);
 const joint=new T.Vector3();
 let index=pp.count;
 parts.push(index);
 const digit=(control,width,thumb=false)=>{
  const m=mobileDevice?13:17,n=mobileDevice?7:10;
  const curve=new T.CatmullRomCurve3(control.map(k=>v(...k)));
  const points=curve.getSpacedPoints(m),N=[],B=[];
  const axis=thumb?v(.12*s,.7,.75):v(s,.14,.028);
  const tipRadius=thumb?.214:.164;
  for(let j=0;j<=m;j++){
   const t=points[min(j+1,m)].clone().sub(points[max(j-1,0)]).normalize();
   axis.addScaledVector(t,-axis.dot(t)).normalize();
   N.push(axis.clone());B.push(t.clone().cross(axis));
  }
  function point(angle,t,j,extra=0){
   const tip=1-clamp((1-t)/tipRadius);
   const r=width*(1-.261*t+.05*cos(5*PI*t)+(thumb?.131:.08)*bell(t/.3,0))*sqrt(max(0,1-tip*tip));
   return joint.copy(points[j]).addScaledVector(N[j],cos(angle)*(r+extra)).addScaledVector(B[j],sin(angle)*.932*r).toArray()
  }
  const skin=grid(n,m,(u,t,i,j)=>point(u*TAU,t,j));
  mesh(h,skin,tone);
  const base=index;index+=skin.attributes.position.count;
  // Pétalo de esmalte color té adherido a la falange distal.
  const nail=grid(4,4,(u,t,i,j)=>{
   const k=m-5+j;
   const angle=.777*(2*u-1)*sqrt(1-.43*(2*t-1)**2);
   return point(angle,k/m,k,.0012)
  });
  mesh(h,nail,0xf5b8a4);
  index+=nail.attributes.position.count;
  parts.push(index-base)
 };
 for(let j=0;j<4;j++){
  const z=.049-.032*j,fan=[.083,.027,-.031,-.082][j],w=[.0178,.0182,.0175,.0159][j];
  const tip=[.209,.219,.204,.179][j],h=[.135,.141,.134,.119][j];
  digit(open?[[.002*s,-.069,z],[.001*s,-.107,z*1.16],[.004*s,-tip*.71,mix(z,fan,.48)],[-.002*s,-tip*.91,mix(z,fan,.863)],[-.014*s,-tip,fan]]:
   [[.024*s,-.066,z],[.026*s,-.093,z],[.016*s,-h+.013,z],[-.007*s,-h,z],[-.036*s,-h+.013,z*.985],[-.046*s,-h+.038,z*.95]],w)
 }
 digit(open?[[-.02*s,-.029,.018],[-.029*s,-.044,.061],[-.034*s,-.072,.091],[-.05*s,-.096,.127]]:
  [[-.018*s,-.028,.028],[-.043*s,-.056,.061],[-.062*s,-.083,.043],[-.062*s,-.101,.012]],.025,true);
 h.userData.digits=parts;
 const {color,position}=batch(h).geometry.attributes;
 const base=col(tone),blush=col(0xc56755),skin=col();
 for(let i=0;i<position.count;i++){
  if(color.getY(i)>.44)continue;
  const y=position.getY(i),x=s*position.getX(i);
  const crease=.18*bell((y+.094)/.016,(x-.041)/.043)+.14*bell((y+.061)/.026,(x+.037)/.061);
  skin.copy(base).lerp(blush,crease+.13*clamp(-11*y)).toArray(color.array,3*i)
 }
 return h
}

// El índice se despliega a partir del puño habitual. Solo se interpolan
// las falanges de ese dedo y del pulgar, en la misma llamada de dibujo.
// El abanico de la muñeca se expresa respecto al pecho, para no arrastrar
// el codo cuando la mano cambia de dirección.
function warningHand(arm){
 const {u,f,palm}=arm,g=palm.children[0].geometry;
 const open=manoJefa(new T.Group(),arm.s,0xe59b73,true),shape=open.children[0].geometry;
 const sizes=open.userData.digits,first=sizes[0]*3,last=first+sizes[1]*3,thumb=3*(shape.attributes.position.count-sizes[5]);
 const pos=g.attributes.position,nrm=g.attributes.normal;
 const rest=pos.array.slice(),normal=nrm.array.slice(),straight=shape.attributes.position.array,up=shape.attributes.normal.array;
 shape.dispose();
 const fore=new T.Quaternion(),wrist=new T.Quaternion(),local=new T.Quaternion(),angles=new T.Euler();
 let lastBend=0,lastFan=0;
 function flex(bend,fan){
  // Cuantizar solo la apertura del puño. La pinza del regaño y el
  // movimiento del índice mantienen precisión de fotograma.
  fan=Math.round(fan*24)/24;
  if(lastBend===bend&&lastFan===fan)return;
  lastBend=bend;lastFan=fan;
  for(let i=0;i<rest.length;i++){
   const k=i>=thumb?max(fan*.875,bend*.224):i>=first&&i<last?max(fan,bend):fan;
   pos.array[i]=mix(rest[i],straight[i],k);
   nrm.array[i]=mix(normal[i],up[i],k)
  }
  pos.needsUpdate=nrm.needsUpdate=true
 }
 g.boundingSphere=new T.Sphere(v(0,-.085,0),.215);
 return function warn(lift=0,bend=0,wag=0,fan=0){
  flex(bend,fan);if(!lift)return;
  // El hombro se antepone al antebrazo. La punta siempre queda del
  // lado exterior de la cara, incluso si el personaje baja la mirada.
  u.rotation.x=mix(u.rotation.x,-1.145-.025*wag,lift);
  u.rotation.y=mix(u.rotation.y,.151,lift);
  u.rotation.z=mix(u.rotation.z,.879-.012*wag,lift);
  fore.setFromEuler(angles.set(-2.655,.082,.176-.078*wag,'XYZ'));
  f.quaternion.slerp(local.copy(u.quaternion).invert().multiply(fore),lift);
  wrist.setFromEuler(angles.set(.109,1.276,-PI-.124+.409*wag,'ZYX'));
  palm.quaternion.slerp(local.copy(fore).invert().multiply(wrist),lift);
  palm.rotateY(.079*wag*lift)
 }
}

// Una malla de piel continua desde la manga a la muñeca. La rotación se
// reparte por anillos en torno al codo, en el marco local del húmero.
function sleeveSkin(u,f,tone){
 const edges=mobileDevice?14:21,rings=mobileDevice?20:27;
 const shape=[[-.718,.038,.038],[-.669,.043,.048],[-.58,.054,.059],[-.474,.068,.072],[-.415,.071,.074],[-.37,.07,.071],[-.303,.076,.081],[-.229,.084,.089],[-.17,.087,.091]];
 const g=painted(polish(u,shape,edges,rings),(x,y,z)=>col(tone).lerp(col(0xcd724f),.166*bell(x/.081,(y+.381)/.046)+.39*clamp((y+.277)*16)));
 const surface=mesh(u,g,velvet);surface.frustumCulled=false;
 const {position,normal}=g.attributes;
 position.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage);
 const initial=position.clone(),normals=normal.clone(),tmp=v(),q=new T.Quaternion();
 const weights=Array.from({length:rings+1},(_,j)=>ease(clamp((f.position.y-initial.getY(j*(edges+1))+.078)/.156)));
 return ()=>{
  for(let j=0;j<=rings;j++){
   if(weights[j]===0)break;
   q.identity().slerp(f.quaternion,weights[j]);
   for(let k=j*(edges+1);k<(j+1)*(edges+1);k++){
    tmp.fromBufferAttribute(initial,k).sub(f.position).applyQuaternion(q).add(f.position).toArray(position.array,k*3);
    tmp.fromBufferAttribute(normals,k).applyQuaternion(q).toArray(normal.array,k*3)
   }
  }
  position.needsUpdate=normal.needsUpdate=true
 }
}

// Recogido. Los rizos nacen en la base, se abren hacia el contorno y
// vuelven a entrar o terminan en una punta libre. Cada grupo comparte un
// buffer y una llamada de dibujo; la sección y el brillo siguen la hebra.
function jefaCurls(head,locks,detail){
 const rnd=seed(38158),low=mobileDevice;
 const bun=group(head,0,.656,-.186),wisps=group(bun);
 const hairMat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x070506,shininess:18});
 hairMat.onBeforeCompile=s=>{
  s.vertexShader='attribute vec3 fiber; varying vec3 strand;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n strand=normalMatrix*fiber;');
  s.fragmentShader='varying vec3 strand;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 T=normalize(strand+vec3(.0001)),V=normalize(vViewPosition);
   vec3 L=directionalLights[0].direction;
   vec3 H=normalize(V+L);
   float th=dot(T,H);
   float root=clamp(dot(normal,L)*.72+.33,.0,1.);
   // El volumen de cada rizo basta para leer su dirección, también de lejos.
   float highlight=pow(max(0.,1.-th*th),26.);
   float fres=1.-clamp(dot(normal,V),0.,1.);
   outgoingLight+=vec3(.028,.019,.018)*root*highlight;
   outgoingLight+=vec3(.029,.021,.019)*fres*fres*clamp(.20+.58*normal.y-.56*normal.x,0.,1.);
   #include <opaque_fragment>`)
 };
 const hairLayers=[];
 const palette=[0x100b10,0x1c1419,0x0b080f,0x201419,0x150e11,0x0f0c12];
 function bundle(parent){
  const pos=[],axes=[],normal=[],tex=[],tint=[],index=[],far=[];
  function sheet(n,m,c,point,repeats,rolled){
   const first=pos.length/3,base=col(c),p=v(),q=v(),a=v(),b=v(),cross=v(),pitch=v(),color=col();
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const f=i/n,t=j/m,h=point(f,t,j);
    pos.push(h[0],h[1],h[2]);tex.push(repeats*f,t);
    color.copy(base).multiplyScalar(h[3]).toArray(tint,tint.length);
    if(i*j){
     const k=first+j*(n+1)+i;
     index.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
    }
   }
   // Índice compacto de persecución. Se conservan las siluetas y las
   // normales originales, sin nuevos buffers de color ni de posición.
   if(parent!==wisps){
    const dx=n>=6?2:1,dy=2;
    for(let j=0;j<m;j+=dy)for(let i=0;i<n;i+=dx){
     const a=first+j*(n+1)+i,b=a+min(n-i,dx),d=(n+1)*min(m-j,dy);
     far.push(a,b,b+d,a,b+d,a+d)
    }
   }
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const k=first+j*(n+1)+i,l=(i===0?k+n-1:k-1),r=(i===n?k-n+1:k+1);
    a.fromArray(pos,l*3);b.fromArray(pos,r*3);
    p.fromArray(pos,(j===0?k:k-n-1)*3);q.fromArray(pos,(j===m?k:k+n+1)*3);
    pitch.subVectors(q,p).normalize();
    cross.subVectors(b,a).cross(pitch).normalize();
    if(rolled)pitch.lerp(rolled[j],.8).normalize();
    cross.toArray(normal,k*3);pitch.toArray(axes,k*3)
   }
  }
  function lock(c,points,width,k=6,ratio=.68){
   if(points.length>14){
    // Promediar el centro del rizo sin aplanar su sección en los codos.
    const clean=points.slice();
    for(let i=1;i<points.length-1;i++)clean[i]=points[i].clone().multiplyScalar(.56).addScaledVector(points[i-1],.22).addScaledVector(points[i+1],.22);
    points=clean
   }
   const m=points.length-1,bins=[],normals=[],dir=[],perp=v();
   for(let j=0;j<=m;j++){
    const t=v().subVectors(points[min(j+1,m)],points[max(j-1,0)]).normalize();
    if(!j)perp.set(0,abs(t.y)<.87?1:0,abs(t.y)<.87?0:1);
    perp.addScaledVector(t,-perp.dot(t)).normalize();
    normals.push(perp.clone());bins.push(v().crossVectors(t,perp));dir.push(t)
   }
   const tmp=v();
   sheet(k,m,c,(f,t,j)=>{
    const w=width(t),angle=f*TAU+.59*sin(4*t)+1.9*t;
    tmp.copy(points[j]).addScaledVector(normals[j],w*cos(angle)).addScaledVector(bins[j],ratio*w*sin(angle));
    return [tmp.x,tmp.y,tmp.z,.54+.51*sin(t*PI)+.18*cos(2*angle)]
   },1,dir)
  }
  function finish(){
   const g=new T.BufferGeometry();
   for(const [key,values] of [['position',pos],['normal',normal],['fiber',axes],['color',tint],['uv',tex]])
    g.setAttribute(key,new T.Float32BufferAttribute(values,key==='uv'?2:3));
   g.setIndex(index);const o=mesh(parent,g,hairMat);o.receiveShadow=false;
   if(far.length){
    const lod=new T.BufferGeometry();
    for(const key in g.attributes)lod.setAttribute(key,g.attributes[key]);
    lod.setIndex(far);
    hairLayers.push({o,g,lod})
   }
   return o
  }
  return {sheet,lock,finish}
 }
 const base=bundle(head),coils=bundle(bun),fine=bundle(wisps);
 // Nacimiento curvo en las sienes, sin cruzar la banda de la visera.
 const scalp=[[.076,.152,.09,-.114],[.172,.219,.189,-.107],[.25,.251,.238,-.086],[.354,.282,.277,-.061],[.438,.287,.282,-.05],[.525,.277,.272,-.051],[.589,.26,.249,-.063],[.658,.212,.199,-.098],[.706,.138,.124,-.155],[.74,.05,.036,-.178]];
 base.sheet(low?84:128,low?17:23,0x190f16,(u,t)=>{
  let a=TAU*(u-.5),z=cos(a);
  const start=.115+.062*sin(a)**2+.307*ease(clamp((z+.242)/1.21))+.006*cos(11*a)+.003*sin(23*a);
  let y=mix(start,.74,t);
  const [w,d,cz]=profile(scalp,y);
  let Q=19*a+1.4*sin(11*t+4*a)+sin(8*a-2*t),groove=.005*sin(Q)+.003*cos(Q*1.684);
  a+=.128*sin(t*3.9)+.091*sin(t*6.+3*a);
  const tuck=.045*(1-ease(clamp(t*13)));
  return [(w+groove-tuck)*sin(a),y,(d+groove-tuck)*cos(a)+cz+.013*(1-t),.94+.4*sin(Q)+.166*sin(2*Q)]
 },19);
 // Pelo corto en la nuca y las sienes. Las raíces siguen la forma
 // peinada de la cabeza y las puntas dejan de tocarla progresivamente.
 for(let i=0;i<(low?14:23);i++){
  const a=PI+.94*sin(2.41*i)+.52*sin(.92*i);
  const path=[];
  for(let j=0;j<=12;j++){
   const t=j/12,u=1-t,y=.284-.169*t+.048*abs(sin(a))-.027*t*(.5+.5*cos(5.1*i));
   const [w,d,cz]=profile(scalp,y);
   const phi=a-.153*t+.026*sin(i+8*t)+.048*t*t*sin(i*7+14*t);
   const frizz=-.023+.031*sin(PI*t*.81)+.005*t*t*sin(12*t+i);
   path.push(v((w+frizz)*sin(phi),y,(d+frizz)*cos(phi)+cz+.008*u))
  }
  base.lock(palette[i%palette.length],path,t=>.00042+.0064*pow(1-t,.63),4,.64)
 }
 base.finish();
 // Base oscura del moño con varias ondas de frecuencias distintas.
 coils.sheet(low?26:40,low?14:20,0x130e14,(u,t)=>{
  let a=(u-.5)*TAU,phi=PI*(t-.5),w=cos(phi);
  const f=w*(1+.055*sin(8*a+sin(4*phi))+.044*cos(13*phi+3*a));
  return [.222*f*sin(a),.117+.177*sin(phi),-.023+.19*f*cos(a),.81+.13*sin(10*a+phi)]
 },11);
 // Los bucles son mechas helicoidales con dos frecuencias de torsión.
 // Parte de ellas se abre al exterior para romper la silueta. El cabello
 // fino se apaga de espaldas, las ondas grandes conservan su perfil.
 const density=low?41:58;
 for(let i=0;i<density;i++){
  const a=2.399963*i+.367*rnd(),z=(i+.5)*1.911/density-.911,r=sqrt(1-z*z);
  const N=v(r*cos(a),z,r*sin(a)),D=v(-sin(a),0,cos(a)),B=v().crossVectors(N,D);
  const spin=rnd()*TAU,U=D.clone().multiplyScalar(cos(spin)).addScaledVector(B,sin(spin));
  const V=v().crossVectors(N,U);
  const center=v(.222*N.x+.029*z-.013,.128+N.y*.169,.197*N.z-.026+.018*sin(2.56*a));
  const loose=i%4===1,points=[],threads=[],strand=[],phase=rnd()*TAU;
  const twist=(1.19+.68*rnd())*TAU*(rnd()>.51?1:-1);
  const loop=.026+.019*rnd(),height=.067+.017*rnd(),width=(loose?.009:.013)+.009*rnd()+(low?.003:.0016),reach=.117+.045*rnd(),steps=(low?18:25)+(loose?3:0);
  for(let j=0;j<=steps;j++){
   const t=j/steps,theta=phase+twist*t+.283*sin(t*5.9+.5),k=sin(PI*t);
   const rad=loop*(.62+.49*k+.076*sin(3*theta));
   const p=center.clone().addScaledVector(U,reach*(t-.5)+.008*sin(theta+.86))
    .addScaledVector(V,cos(theta)*rad+.018*sin(5*t))
    .addScaledVector(N,height*k-.046+rad*.86*sin(theta)+(loose?.039*t:0));
   points.push(p);
   threads.push(p.clone().addScaledVector(V,(.003+width*.835)*cos(theta+.18)).addScaledVector(N,.004+width*.81*sin(theta+.18)));
   strand.push(p.clone().addScaledVector(V,.012*sin(theta*1.21)).addScaledVector(N,.017+.008*cos(theta*1.45)))
  }
  const color=choose(palette,rnd);
  coils.lock(color,points,t=>.0006+width*pow(sin(t*PI),.271),low?6:7,.67);
  if(!low||i%3===0)fine.lock(i%3===0?0x331e17:color,threads,t=>.00024+(.0026+.0015*(i%2))*sin(PI*t),3,.85);
  if(i%(low?6:2)===0)fine.lock(0x23141c,strand,t=>.00019+.00149*sin(PI*t),3,.88)
 }
 // Anillo exterior de rizos sueltos que se levantan sobre la coronilla.
 for(let i=0;i<(low?10:19);i++){
  const loop=[],f=i/(low?9:18),a=PI*(.061+.875*f),n=v(cos(a),sin(a),.12),q=v(sin(a),-cos(a),0);
  const base=v(-.008+.221*n.x,.098+.167*n.y,-.028+.035*sin(7.27*i)),radius=.011+.018*rnd();
  for(let j=0;j<=23;j++){
   const t=j/23,angle=t*(1.36+rnd()*.012)*TAU+i*.84;
   const p=base.clone().addScaledVector(n,-.032+(.086+.02*cos(i*2.67))*sin(t*PI)+radius*cos(angle))
    .addScaledVector(q,.124*(t-.5)+radius*.74*sin(angle));
   p.z+=.018*cos(angle)+.054*t;loop.push(p)
  }
  fine.lock(choose(palette,rnd),loop,t=>.00026+(.002+.003*(i%2))*sin(t*PI),3,.7)
 }
 // Bucles de la frente, de menor diámetro y con puntas afinadas.
 // El nacimiento queda oculto tras la visera incluso al ladear la cabeza.
 for(let i=0;i<(low?8:14);i++){
  const points=[],a=(i/(low?7:13)-.5)*2.38,r=.016+.009*rnd(),s=i%2===0?1:-1;
  for(let j=0;j<=18;j++){
   const t=j/18,spin=s*TAU*(t*1.67+.22*i);
   const angle=a+.18*sin(spin+.18),d=.126+.077*sin(PI*t)+r*cos(spin);
   points.push(v(.013+d*sin(angle),-.033+.238*t+.021*cos(spin+i),-.022+d*cos(angle)))
  }
  fine.lock(choose(palette,rnd),points,t=>.0004+.012*pow(sin(t*PI),.48),low?4:5,.68)
 }
 coils.finish();fine.finish().castShadow=false;detail.push(wisps);
 // Los mechones de las sienes siguen curvas diferentes y oscilan desde
 // detrás de la visera, no desde la punta. Dos patillas finas enmarcan la oreja.
 for(const s of sides){
  const swivel=group(head,s*.22,.383,.088),sideswept=bundle(swivel);
  for(let j=0;j<10;j++){
   const points=[],front=j<5,main=j===0||j===5;
   const span=front?.193+.027*s+.012*j:.251-.023*s+.014*(j-4);
   const count=low?20:31;
   for(let i=0;i<=count;i++){
    const t=i/count,wave=t*(13.28+1.04*s+1.08*(j%4))+.46*j+1.02*s;
    const depth=front?.027:-.224;
    const roll=(main?.018:.022+.004*(j%3))*sin(PI*t*.86);
    points.push(v(s*((front?.005:-.021)+.034*pow(t,.56)+roll*cos(wave)+.006*(j%3)),
     .026-span*t-.014*(j%3),depth+roll*sin(wave)-.021*t-.005*j+.015*sin(t*5.3)))
   }
   sideswept.lock(main?0x1b1219:choose(palette,rnd),points,t=>.00021+(main?.016:j%2===0?.003:.0067)*pow(1-t,.85),main?7:4,.64)
  }
  sideswept.finish();locks.push(swivel)
 }
 bun.detail=show=>{for(const {o,g,lod} of hairLayers)o.geometry=show?g:lod};
 return bun
}

// Dos córneas convexas. El borde húmedo y el párpado se desplazan en la misma
// curva, con perfiles separados para la piel, el margen y las pestañas.
// Las cintas comparten material y atributos. Al correr de espaldas toda esta
// sección sale del pase de renderizado y deja de actualizar sus vértices.
function miradaJefa(head,surface,detail,focus){
 const count=mobileDevice?26:38,R=mobileDevice?9:14;
 const atlas=new Float32Array(65*61);
 for(let j=0;j<61;j++)for(let i=0;i<65;i++)
  atlas[j*65+i]=surface(i*.0035,.17+.005*j);
 function depth(x,y){
  const u=clamp(abs(x)/.0035,0,63.999),w=clamp((y-.17)/.005,0,59.999),i=u|0,j=w|0,k=j*65+i;
  return mix(mix(atlas[k],atlas[k+1],u-i),mix(atlas[k+65],atlas[k+66],u-i),w-j)
 }
 // Degradado continuo hasta el limbo, sin estrías ni destellos secundarios.
 // El reflejo de la córnea se calcula después de mover la mirada.
 const iris=texture(192,192,(ctx,w,h)=>{
  const patch=ctx.createImageData(w,h);
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
   const p=(x+.5)/w*2-1,q=(y+.5)/h*2-1,r=sqrt(p*p+q*q);
   const light=clamp(.32+.72*q),outer=ease(clamp((r-.802)/.171)),pupil=ease(clamp((r-.525)/.065));
   const b=bell((r-.64)/.113,0);
   const shine=(.751+.175*b)*(.71+.55*light);
   patch.data[k]=mix(18,mix((99+45*light+20*b)*shine,32,outer),pupil);
   patch.data[k+1]=mix(10,mix((49+34*light+18*b)*shine,17,outer),pupil);
   patch.data[k+2]=mix(18,mix((28+12*light)*shine,19,outer),pupil);
   patch.data[k+3]=255
  }
  ctx.putImageData(patch,0,0)
 });
 const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x100907,shininess:29});
 mat.customProgramCacheKey=()=>'jefa9-mirada';
 mat.onBeforeCompile=s=>{
  s.uniforms.jefaLook={value:focus};
  s.uniforms.jefaIris={value:iris};
  s.vertexShader='attribute float region; varying vec3 eyeP, part;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n eyeP=position; part=vec3(uv,region);');
  s.fragmentShader=`
   uniform sampler2D jefaIris;
   uniform vec4 jefaLook;
   varying vec3 eyeP,part;
   float softPoint(vec2 d,float w,float aa){return 1.-smoothstep(w-aa,w+aa,length(d));}
   `+s.fragmentShader.replace('#include <opaque_fragment>',`
   float aa=clamp(fwidth(eyeP.x)*.59+fwidth(eyeP.y)*.14,.0005,.006);
   vec2 uvEye=part.xy;
   float side=sign(eyeP.x);
   if(part.z<.5){
    vec2 q=(eyeP.xy-vec2(.098*side,.3036)-jefaLook.xy)/vec2(.0348,.0351);
    float r=length(q),da=aa*21.;
    float opacity=1.-smoothstep(1.-da,1.+da,r);
    vec3 irisColor=texture2D(jefaIris,vec2(.5)+.5*q).rgb;
    float tear=1.-smoothstep(.01,.102,uvEye.x);
    vec3 white=mix(vec3(.828,.778,.721),vec3(.612,.206,.17),.71*tear+.12*pow(abs(uvEye.x*2.-1.),5.));
    vec3 enamel=mix(white,irisColor,opacity);
    float top=1.-uvEye.y;
    enamel*=.53+.47*smoothstep(.0,.34,top);
    enamel*=.84+.16*smoothstep(.0,.152,uvEye.y);
    enamel*=1.-.174*pow(abs(uvEye.x*2.-1.),2.);
    enamel+=opacity*(vec3(.012,.022,.035)*smoothstep(.13,.78,q.y)+vec3(.045,.023,.008)*smoothstep(.45,.86,-q.y));
    vec2 dir=jefaLook.xy*5.;
    float catchlight=softPoint(q-vec2(.288,.344)+dir,.17,da+.036);
    outgoingLight=enamel+vec3(.944,.91,.875)*catchlight*smoothstep(.0,.195,top);
   }else if(part.z>1.5&&part.z<2.5){
    outgoingLight=outgoingLight*.825+vec3(.012,.005,.003);
   }else if(part.z>2.5){
    outgoingLight=vec3(.031,.011,.016)*(.65+.27*uvEye.y);
   }else{
    outgoingLight=mix(outgoingLight,diffuseColor.rgb,.294);
   }
   #include <opaque_fragment>`)
 };
 const geom=new T.BufferGeometry(),patches=[],colors=[],indices=[],tex=[],regions=[];
 function patch(s,n,m,type,flip,shade,lash=-1){
  const off=regions.length;
  patches.push({s,n,m,type,off,lash});
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const u=i/n,t=j/m;
   tex.push(u,t);regions.push(type===0?0:type===4?2:type===3||type===5?3:1);
   shade(u,t).toArray(colors,colors.length);
   if(i*j){
    const a=off+(n+1)*(j-1)+i-1,b=a+1,c=b+n+1,d=c-1;
    if((s<0)!==flip)indices.push(a,c,b,a,d,c);else indices.push(a,b,c,a,c,d)
   }
  }
 }
 for(const s of sides){
  patch(s,count,R,0,false,()=>col(0xf1e5da));
  patch(s,count,6,1,false,(u,t)=>col(0xca8066).lerp(col(0x93473e),.52*bell((t-.43)/.25,(u-.53)/.47))
   .lerp(col(0xe8a280),t*t).lerp(col(0xf0ad8a),.26*bell((t-.18)/.16,0)));
  patch(s,count,5,2,true,(u,t)=>col(0xa05a53).lerp(col(0xffc8a4),.81*bell((t-.247)/.15,0))
   .lerp(col(0xe9987b),ease(t)));
  patch(s,count,2,3,false,()=>col(0x150b10));
  patch(s,count,4,4,false,(u,t)=>col(0x512b23).lerp(col(0x24131a),.83*sin(PI*t)));
  for(let k=0;k<(mobileDevice?6:9);k++)patch(s,1,5,5,false,()=>col(0x180d10),k)
 }
 const pos=new T.BufferAttribute(new Float32Array(regions.length*3),3).setUsage(T.DynamicDrawUsage);
 geom.setIndex(indices);geom.setAttribute('position',pos);
 geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geom.setAttribute('region',new T.Float32BufferAttribute(regions,1));
 geom.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
 geom.boundingSphere=new T.Sphere(v(0,.313,.211),.275);
 const eyes=mesh(head,geom,mat);eyes.name='La Jefa · párpados y córneas';
 eyes.castShadow=eyes.receiveShadow=false;detail.push(eyes);
 let cache=-1;
 return function blinkLids(lift,shock,grin,stern,worry){
  // Las coordenadas de pupila no se cuantizan. La pequeña caché evita
  // recalcular mallas cuando solo cambia la dirección de la mirada.
  const key=Math.round(lift*80)+128*Math.round(shock*68)+16384*Math.round(grin*54)
       +1048576*Math.round(stern*52)+67108864*Math.round(focus.z*1550)+4294967296*Math.round(focus.w*1100)+274877906944*Math.round(worry*48);
  if(key===cache)return;
  cache=key;
  for(const {s,n,m,type,off,lash} of patches){
   for(let i=0;i<=n;i++){
    const f=i/n,u=f*2-1;
    if(type===4){
     const x=.036+.155*f,peak=.0198*(1-.19*grin+.19*stern)*sin(PI*pow(f,1.69));
     const y=.364+peak-.0056*f*f+.0019*sin(6.3*f)
      +focus.z+.017*shock+.0015*grin+stern*(.022*(f-.5)+.0032*s)+(focus.w+.0017+.0011*grin)*s
      +worry*(.021-.041*f);
     const r=.00042+(.0075+.00198*sin(f*5.6))*(1-ease(clamp((f-.569)/.483)))*pow(ease(clamp((f+.001)/.085)),.276);
     for(let j=0;j<=m;j++){
      const t=j/m,yy=y+(2*t-1)*r;
      const archX=x+.6*r*(2*t-1)**2*(1-ease(clamp(f/.146)));
      pos.setXYZ(off+i+j*(n+1),archX*s,yy,depth(archX,yy)+.0015+.0033*sin(PI*t))
     }
     continue
    }
    const q=type===5?.198+lash*(mobileDevice?.138:.089):u;
    const x=.104+q*.0625,fair=max(0,1-q*q),arch=pow(fair,.752),aY=.296+.0093*q;
    const low=aY+(-.0236-.0083*shock+.0076*grin+.004*(1-lift)+.0028*worry)*arch*(1+.19*q);
    const high=aY+(.0332+.0128*shock-.0048*stern-.002*grin)*arch*(1-.052*q)-.0047*worry*q*arch;
    const lid=mix(low,high,lift);
    // El globo acaba dentro del reborde orbital, sin proyectar una
    // arista en el encuentro del párpado inferior y el pómulo.
    const lidDepth=y=>.00112+arch*max(.00021,.0118-(y>.3?7.5:13.16)*(y-.3)*(y-.3));
    for(let j=0;j<=m;j++){
     const t=j/m;
     let xx=x,y=mix(low,lid,t),z=lidDepth(y);
     if(type===1){
      y=lid+(.0094+.0151*arch)*t;
      z=mix(lidDepth(lid)+.0005,-.00075,ease(t))+.00147*sin(PI*t)*arch
     }else if(type===2){
      y=low-(.0048+.0124*arch)*t;
      z=mix(lidDepth(low)+.00041,-.0007,ease(t))+.00026*sin(PI*t)*arch
     }else if(type===3){
      const wing=clamp((q-.76)/.24);
      xx+=.012*wing*wing;
      y=lid+.0071*wing*wing+(.00376+.00194*q)*(2*t-.357)*sin(PI*f)**.528;
      z=lidDepth(lid)+.0026+.0014*sin(PI*t)
     }else if(type===5){
      xx+=.0076*t+.0039*t*t+.0031*(f-.5)*(1-t);
      y=lid+.00065+(.0052+.0072*q)*t+.0013*sin(t*PI);
      z=lidDepth(lid)+.0028+.008*sin(t*1.947)
     }
     pos.setXYZ(off+i+j*(n+1),s*xx,y,z+depth(xx,y))
    }
   }
  }
  pos.needsUpdate=true;geom.computeVertexNormals()
 }
}


// La trama de piqué se calcula sobre la tela, sin depender de la cámara.
// Las bandas de frecuencia alta se atenúan al ocupar menos de un píxel.
function tejidoJefa(){
 const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x0d0c0f,shininess:18});
 mat.customProgramCacheKey=()=>'jefa-pique-9';
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 stitch;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n stitch=position;');
  s.fragmentShader='varying vec3 stitch;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 axis=normalize(vViewPosition);
   float rim=1.-clamp(dot(normal,axis),0.,1.);
   float scatter=smoothstep(-.8,.95,normal.y-.72*normal.x);
   float cloth=1.-smoothstep(.058,.18,diffuseColor.r);
   float nearTextile=1.-smoothstep(.0018,.011,length(fwidth(stitch)));
   vec2 warp=vec2(stitch.x+.733*stitch.z,stitch.y)*815.;
   float thread=.108*sin(warp.x*1.97+sin(warp.y))+.069*cos(warp.y*2.)*sin(warp.x);
   outgoingLight*=1.+cloth*thread*nearTextile;
   outgoingLight+=mix(vec3(.133,.087,.053),vec3(.069,.064,.081),cloth)*rim*rim*(.21+.86*scatter);
   #include <opaque_fragment>`)
 };
 return mat
}
// Cada pernera es una sola superficie de la cintura al tobillo. En la
// entrepierna, la sección ovoide desemboca en la mitad de la cintura.
// Se interpolan los anillos de transición, el resto sigue al hueso.
// No se recalculan matrices de mundo ni las normales de la prenda.
function pantalonJefa(hips,legs,tailor){
 const n=mobileDevice?24:32,rings=mobileDevice?44:60;
 const rows=[[-1.021,.08,.092,0],[-.994,.085,.097,.001],[-.964,.091,.1,.004],[-.917,.082,.085,0],
  [-.845,.089,.103,-.008],[-.739,.105,.124,-.022],[-.653,.11,.125,-.014],
  [-.551,.106,.107,.001],[-.504,.107,.111,.003],[-.454,.1,.117,.006],
  [-.354,.112,.142,.002],[-.246,.129,.155,-.003],[-.175,.137,.169,-.008],
  [-.09,.144,.175,-.006],[.01,.145,.17,0],[.18,.119,.158,0]];
 const waist=[[-.24,.253,.153,-.012],[-.148,.275,.178,-.006],[-.018,.273,.184,-.004],[.072,.245,.179,-.001],[.134,.224,.162,0]];
 const sp=x=>Math.sign(x)*pow(abs(x),.898);
 const darker=col(0x101016),cloth=col(0x232027),crease=col(0x443f44);
 const joints=legs.map(({a,b,s})=>{
  const point=(u,t)=>{
   const h=mix(-1.021,.171,t),y=h-.051;
   const [w,r,cz]=profile(rows,h),[W,R,C]=profile(waist,y);
   const fold=ease(clamp((h+.193)/.144)), angle=TAU*(u-.125), sn=sin(angle),cs=cos(angle);
   // La cuarta parte interior se recoge en una costura central.
   const q=clamp(u/.75),b=PI*q;
   const x1=.133+w*sp(sn),z1=cz+r*sp(cs);
   const x2=u<=.75?W*sp(sin(b)):-.013*sin((u-.75)*4*PI);
   const z2=C+R*(u<=.75?sp(cos(b)):mix(-1,1,4*u-3));
   const hem=.006*sin(h*145+6*cs+s)*bell((h+.964)/.047,.25*sn);
   const wrinkle=.009*cos(97*h+5*sn+2*cs+s)*bell((h+.547)/.084,cs+.76);
   const tuck=.007*cos(92*h+5*sn)*bell((h+.174)/.076,cs-1);
   const d=hem+wrinkle+tuck;
   return [s*(mix(x1,x2,fold)+d*sn),y,mix(z1,z2,fold)+d*cs]
  };
  const seam=3*n/8;
  const g=grid(n,rings,(u,t,i)=>point(s>0?u:1-u,t));
  const p=g.attributes.position,norm=g.attributes.normal;
  const color=new Float32Array(p.count*3),shade=col(),axis=v();
  const spans=[];
  for(let j=0;j<=rings;j++){
   const h=p.getY(j*(n+1))+.051;
   const thigh=1-ease(clamp((h+.18)/.176)),knee=1-ease(clamp((h+.59)/.15));
   const off=j*(n+1);
   // La misma normal en los dos lados de la costura.
   axis.fromBufferAttribute(norm,off).add(v().fromBufferAttribute(norm,off+n)).normalize();
   axis.toArray(norm.array,off*3);axis.toArray(norm.array,(off+n)*3);
   for(let i=0;i<=n;i++){
    const k=off+i,px=abs(p.getX(k)),pz=p.getZ(k);
    const bridge=1-ease(clamp((h+.257)/.091))*(1-ease(clamp(px/.048)));
    const w=thigh*bridge;
    if(w>.0001){
     const prev=spans[spans.length-1];
     if(prev&&prev.w===w&&prev.k===knee&&prev.end===3*k)prev.end+=3;
     else spans.push({w,k:knee,start:3*k,end:3*k+3})
    }
    // Pinza, pespunte del tiro, nervio lateral y pespunte inferior.
    const front=.34*bell((h-.041)/.083,px/.017)*clamp(pz*14);
    const inner=.4*bell(px/.101,(h+.159)/.25);
    const creaseWeight=(abs((s>0?i:n-i)-seam)<.1?.21:0)+.31*bell((h+1.003)/.008,0);
    shade.copy(cloth).lerp(darker,.29+front+inner).lerp(crease,creaseWeight).toArray(color,k*3)
   }
  }
  g.setAttribute('color',new T.BufferAttribute(color,3));
  p.setUsage(T.DynamicDrawUsage);norm.setUsage(T.DynamicDrawUsage);
  const o=mesh(hips,g,tailor);o.frustumCulled=false;
  const bind=p.array.slice(),bindN=norm.array.slice(),hipQ=new T.Quaternion(),kneeQ=new T.Quaternion();
  const rot=new T.Quaternion(),basis=new T.Matrix4(),delta=v(),scratch=v();
  // Una única matriz por región que comparte pesos. Las superficies
  // siguen siendo editables sin depender de extensiones del sombreador.
  return ()=>{
   const pos=p.array,normal=norm.array;
   for(let group=0;group<spans.length;group++){
    const {w,k,start,end}=spans[group];
    hipQ.identity().slerp(a.quaternion,w);kneeQ.identity().slerp(b.quaternion,k);
    rot.copy(hipQ).multiply(kneeQ);
    delta.copy(b.position).applyQuaternion(hipQ).add(a.position)
     .sub(scratch.copy(a.position).add(b.position).applyQuaternion(rot));
    const r=basis.makeRotationFromQuaternion(rot).elements;
    const x=delta.x,y=delta.y,z=delta.z;
    for(let i=start;i<end;i+=3){
     const u=bind[i],v=bind[i+1],f=bind[i+2],nx=bindN[i],ny=bindN[i+1],nz=bindN[i+2];
     pos[i]=x+r[0]*u+r[4]*v+r[8]*f;pos[i+1]=y+r[1]*u+r[5]*v+r[9]*f;pos[i+2]=z+r[2]*u+r[6]*v+r[10]*f;
     normal[i]=r[0]*nx+r[4]*ny+r[8]*nz;normal[i+1]=r[1]*nx+r[5]*ny+r[9]*nz;normal[i+2]=r[2]*nx+r[6]*ny+r[10]*nz
    }
   }
   p.needsUpdate=norm.needsUpdate=true
  }
 });
 return ()=>{for(const bend of joints)bend()}
}

function makeJefa(parent,conVisera=true){
 const tailor=tejidoJefa();
 // Segundo índice en las superficies de confección y los paneles de
 // la visera. Cada vista reutiliza el mismo buffer de atributos.
 const coarse=[];
 function tailoredGrid(cols,rows,point){
  const g=grid(cols,rows,point);g.userData.row=cols;return g
 }
 function garment(node){
  const indices=reducedSet(node),obj=batch(node);obj.material=tailor;
  if(indices){attachReduced(obj,indices);coarse.push(obj)}
  return obj
 }

 const root=group(parent),hips=group(root),chest=group(hips),head=group(chest,0,.897,.013);
 const dark=0x14131a,skinTone=0xe59b73,creamWhite=0xfff4e2;
 const arms=[],legs=[],detail=[],locks=[];
 // El contorno mandibular enlaza el mentón con el arco cigomático.
 // La proyección del perfil cambia de forma continua bajo los labios.
 const shape=[
  [-.024,.003,.003,.159],[-.021,.026,.032,.147],[-.011,.051,.069,.13],
  [.014,.087,.115,.099],[.054,.132,.176,.048],[.103,.176,.213,.023],
  [.15,.211,.229,.011],[.204,.23,.243,.002],[.249,.241,.245,-.003],
  [.296,.245,.246,-.009],[.336,.242,.247,-.012],[.393,.248,.258,-.016],
  [.452,.255,.257,-.019],[.519,.246,.231,-.031],[.601,.185,.188,-.05],[.66,.106,.092,-.05],[.689,.003,.003,-.045]
 ];
 const sculpt=(x,y)=>{
  const a=abs(x),h=(a-.105)/.071,plane=(y-.303-.009*h)/.044;
  // La ceja se apoya en el reborde óseo. La sien avanza ligeramente hacia
  // el extremo del ojo para que la mirada pueda orientarse al frente.
  const socket=-.014*bell((h+.136)/.91,plane/1.48)
    +.009*bell((h-.84)/.6,plane/1.43)+.007*bell((a-.119)/.092,(y-.374)/.036);
  // Dorso estrecho y aletas que rodean una punta suave, ligeramente
  // adelantada respecto al tabique y a las fosas nasales.
  const bridge=.0265*bell(x/.027,(y-.247)/.073)+.008*bell(x/.042,(y-.31)/.104);
  const r=(x/.032)**2+((y-.209)/.0256)**2;
  const tip=.025*Math.exp(-.749*r-.255*r*r)+.009*bell(x/.016,(y-.19)/.016);
  const wing=.0238*bell((a-.035)/.017,(y-.199)/.0185)
    -.0052*bell((a-.051)/.009,(y-.204)/.015)-.0082*bell((a-.028)/.011,(y-.188)/.007);
  const cheek=.015*bell((a-.127)/.092,(y-.185)/.084)
    +.009*bell((a-.153)/.076,(y-.243)/.056);
  const smile=.0152*bell(x/.087,(y-.114)/.054)
    +.0021*bell((a-.012)/.009,(y-.154)/.021)
    -.0027*bell((a-.091)/.017,(y-.142)/.019);
  const chin=.0028*bell(x/.071,(y-.025)/.044)-.0032*bell(x/.057,(y-.067)/.019);
  return bridge+tip+wing+cheek+socket+smile+chin
 };
 const surface=(x,y)=>{let [w,d,z]=profile(shape,y);return z+d*sqrt(max(0,1-(x/w)**2))+sculpt(x,y)};
 const expression=new T.Vector4(),focus=new T.Vector4();
 const eyes=miradaJefa(head,surface,detail,focus);
 const skinMat=new T.MeshPhongMaterial({vertexColors:true,specular:0x17100e,shininess:20});
 skinMat.customProgramCacheKey=()=>'jefa9-skin';
 skinMat.onBeforeCompile=s=>{
  s.uniforms.jefaPose={value:expression};
  s.vertexShader='varying vec3 skinP;uniform vec4 jefaPose;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   skinP=position;
   vec2 d=(vec2(abs(position.x),position.y)-vec2(.147,.205))/vec2(.053,.033);
   float deformation=exp(-dot(d,d))*smoothstep(.068,.16,position.z);
   transformed+=vec3(.0025*sign(position.x),.008,.008)*deformation*jefaPose.z;
   transformed.y-=jefaPose.y*.017*(1.-smoothstep(.011,.096,position.y));
  `);
  s.fragmentShader='varying vec3 skinP;uniform vec4 jefaPose;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   // Acabado mate con una transición amplia en el dorso de la nariz.
   vec3 V=normalize(vViewPosition),N=normal;
   vec3 light=directionalLights[0].direction;
   float cosNL=dot(N,light),fres=1.-clamp(dot(N,V),0.,1.);
   float wrap=max(0.,(cosNL+.368)/1.368)-max(0.,cosNL);
   vec2 p=vec2(abs(skinP.x),skinP.y);
   float front=smoothstep(.055,.182,skinP.z);
   float overhang=smoothstep(.305,.457,p.y);
   vec2 hollow=(p-vec2(.108,.312))/vec2(.085,.053);
   float occ=.137*exp(-dot(hollow,hollow))+.282*overhang;
   outgoingLight*=1.-front*vec3(.826,.96,1.06)*occ;
   outgoingLight*=.895+.164*smoothstep(-.5,.58,cosNL);
   outgoingLight+=diffuseColor.rgb*vec3(.33,.115,.077)*wrap+vec3(.081,.04,.022)*fres*fres*fres;
   vec2 tip=(skinP.xy-vec2(.003,.219))/vec2(.018,.011);
   outgoingLight+=front*vec3(.118,.078,.055)*exp(-dot(tip,tip));
   outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(1.1,1.05,1.),.174);
   #include <opaque_fragment>`)
 };
 const faceSurface=(u,t)=>{
  const y=-.024+.713*t,a=(u-.5)*TAU,[w,d,z]=profile(shape,y),x=w*sin(a);
  const depth=z+d*cos(a)+(cos(a)>0?sculpt(x,y):0);
  // El borde bajo el mentón asciende hacia el cuello sin mover el labio.
  const sweep=y<.08?ease(clamp((.08-y)/.105))*(.002+.023*ease(clamp((.196-depth)/.216))):0;
  return [x,y+sweep,depth]
 };
 const faceColor=(x,y,z)=>{
  const a=abs(x);
  return col(skinTone).lerp(col(0xffd7bb),.36*bell(x/.151,(y-.248)/.199))
   .lerp(col(0xde6056),.237*bell((a-.15)/.071,(y-.218)/.052))
   .lerp(col(0xee654f),.315*bell(x/.051,(y-.2)/.029))
   .lerp(col(0x692529),.442*bell(x/.046,(y-.182)/.011))
   .lerp(col(0x883f36),.357*bell((a-.113)/.085,(y-.338)/.029))
   .lerp(col(0x994332),.166*bell((a-.09)/.024,(y-.137)/.02))
   .lerp(col(0x8c4838),.54*clamp((y-.32)*7.6))
   .lerp(col(0xa85242),.207*bell(x/.08,(y-.074)/.014))
   .lerp(col(0xd77d65),.34*bell((a-.204)/.079,(y-.122)/.08))
 };
 // Concentrar los anillos en el frente. La nuca y la frente cubierta
 // reciben menos vértices. El retrato se apaga por completo en persecución.
 const rings=[[0,-.024],[.041,-.019],[.1,.004],[.233,.079],[.35,.139],[.45,.178],[.55,.213],
  [.65,.274],[.75,.364],[.875,.524],[1,.689]];
 const faceRows=mobileDevice?57:76;
 const latitude=Array.from({length:faceRows+1},(_,j)=>(profile(rings,j/faceRows)[0]+.024)/.713);
 const portrait=painted(grid(mobileDevice?90:112,faceRows,(u,t,i,j)=>
  faceSurface(u-.106*sin((u-.5)*TAU),latitude[j])),faceColor);
 const distant=painted(grid(22,16,faceSurface),faceColor);
 const face=mesh(head,portrait,skinMat);face.receiveShadow=false;
 let portraitVisible=true;
 for(let s of sides){
  // Hélix, antihélix, trago y lóbulo. El pabellón se orienta hacia
  // fuera para conservar la concha tanto de perfil como a tres cuartos.
  const ear=group(head,s*.235,.238,.01);ear.rotation.z=-.281*s;ear.rotation.y=.747*s;
  const concha=grid(24,18,(u,t)=>{
   const a=TAU*u,p=PI*t,r=sin(p),x=r*cos(a),y=r*sin(a),z=-cos(p),f=max(0,z);
   const hollow=bell(x/.61,(y-.07)/.71),fold=bell((x-.263*s)/.243,(y-.021)/.48);
   return [x*(.051+.011*y),y*.082,.038*z+f*(-.026*hollow+.009*fold)]
  });
  mesh(ear,painted(concha,(x,y,z)=>col(skinTone)
   .lerp(col(0xa44532),.84*bell((x+.009*s)/.024,(y-.008)/.04)*clamp(z*98))
   .lerp(col(0xffcc98),.32*bell((x-.019*s)/.017,(y-.046)/.037))),skinTone);
  line(ear,0xe29873,[[s*.004,.011,.022],[s*.013,.019,.024],[s*.008,.037,.027],[-s*.012,.037,.028]],.0032,9,4);
  oval(ear,skinTone,-.017*s,-.008,.021,.011,.017,.008);
  oval(ear,0xd99647,-.006*s,-.061,.025,.016);
  oval(ear,creamWhite,-.006*s,-.059,.034,.012);
  oval(ear,0xffffff,-.009*s,-.054,.044,.0034);
  const pin=batch(ear);pin.geometry.attributes.color.array.set(concha.attributes.color.array);
  const nare=oval(head,0x88473d,.027*s,.186,surface(.027,.186)-.0049,.009,.0037,.0036);
  nare.rotation.z=s*.19
 }
 // Una sola malla para la boca. La comisura sube antes que el centro
 // al sonreír y los labios se redondean al sorprenderse. Se interpola
 // la profundidad de la mejilla en una tabla local creada una sola vez.
 const cols=32,rows=5,stride=cols+1,tile=(rows+1)*stride;
 const lipMesh=new T.BufferGeometry(),lipIndex=[],lipColors=[];
 const front=new Float32Array(39*35);
 for(let j=0;j<35;j++)for(let i=0;i<39;i++)
  front[j*39+i]=surface(i*.003,.052+.0045*j);
 function depth(x,y){
  const u=clamp(abs(x)/.003,0,37.999),v=clamp((y-.052)/.0045,0,33.999),i=u|0,j=v|0,k=j*39+i;
  return mix(mix(front[k],front[k+1],u-i),mix(front[k+39],front[k+40],u-i),v-j)
 }
 for(let part=0;part<5;part++)for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const k=part*tile+j*stride+i,t=j/rows,u=2*i/cols-1,f=1-u*u;
  if(i*j){
   let a=k-stride-1,b=k-stride,c=k-1;
   if(part===2||part===3)lipIndex.push(a,k,b,a,c,k);
   else lipIndex.push(a,b,k,a,k,c)
  }
  let tone;
  if(part===0)tone=col(0x451623).lerp(col(0x2c0c18),t);
  if(part===1)tone=col(0x963c48).lerp(col(0xcf655e),t*.65+.136*f);
  if(part===2)tone=col(0xa7454d).lerp(col(0xf58375),.47*sin(t*PI)+.205*t);
  if(part===3)tone=col(0xfdf4df).lerp(col(0xcd9387),.37*u*u+.22*(1-t));
  if(part===4)tone=col(0xb54650).lerp(col(0x872534),t);
  tone.multiplyScalar(.74+.26*pow(f,.47)).toArray(lipColors,k*3);
 }
 const lipPos=new T.BufferAttribute(new Float32Array(tile*5*3),3).setUsage(T.DynamicDrawUsage);
 lipMesh.setAttribute('position',lipPos);lipMesh.setAttribute('color',new T.Float32BufferAttribute(lipColors,3));
 lipMesh.setIndex(lipIndex);
 const smile=mesh(head,lipMesh,new T.MeshPhongMaterial({vertexColors:true,specular:0x13090b,shininess:17,side:T.DoubleSide}));
 smile.receiveShadow=smile.castShadow=smile.frustumCulled=false;detail.push(smile);
 let lastLip=-1;
 function lips(gasp,grin,stern,worry){
  const code=Math.round(gasp*56)+64*Math.round(grin*56)+4096*Math.round(stern*56)+262144*Math.round(worry*48);
  if(code===lastLip)return;lastLip=code;
  const w=.087+.0175*grin-.04*gasp-.004*stern+.002*worry,round=clamp(gasp*1.13);
  const teeth=ease(clamp((grin-.25)/.17))*(1-round);
  for(let part=0;part<5;part++)for(let i=0;i<=cols;i++){
   const a=sin(PI*(i/cols-.5))*(part===3?.827:part===4?.705:1),f=max(0,1-a*a);
   // Arco labial redondeado hasta la comisura. El espaciado
   // concentra las muestras donde se encuentran ambos labios.
   const fl=pow(f,.676-.183*round),x=w*a;
   const cupid=bell((abs(a)-.208)/.2,0),ridge=bell(a/.174,0);
   // La línea húmeda de los labios conserva dos pequeñas curvas
   // laterales y el arco de Cupido, incluso al comenzar la sonrisa.
   const slope=.0198+.021*grin-.017*stern-.0163*round-.014*worry;
   const lipNotch=(.00163*cupid-.00023*ridge)*(1-round);
   const base=.116+.002*stern+.0017*grin+slope*a*a*(1.13-.13*a*a)+.0069*a*(.91+.21*stern-.29*grin)
    +lipNotch;
   const open=(.00038+.0249*grin*grin+.0116*grin+.05*round)*fl;
   const upper=base+.387*open,lower=base-.613*open;
   for(let j=0;j<=rows;j++){
    const t=j/rows;
    const edge=.0008+.0037*fl;
    let y=lower+open*t,z=edge;
    if(part===1){
     y=upper+.0198*fl*t*(.967+(.198*cupid-.062*ridge)*(1-round));
     z=edge*(1-t)+.00328*fl*sin(PI*t)
    }
    if(part===2){
     y=lower-(.0256*fl+lipNotch-.0011*ridge*(1-round))*t;
     z=edge*(1-t)+.00414*fl*sin(PI*t)
    }
    if(part===3){y=upper-.59*t*open*teeth*pow(max(0,1-(a/.827)**2),.457);z+=.00046}
    if(part===4){y=lower+.258*t*open*max(0,1-(a/.705)**2)*clamp(round+grin);z+=.00048}
    lipPos.setXYZ(part*tile+j*stride+i,x,y,depth(x,y)+z)
   }
  }
  lipPos.needsUpdate=true;lipMesh.computeVertexNormals()
 }
 const bun=jefaCurls(head,locks,detail);
 let visor;
 if(conVisera){
 visor=group(head,0,.443,-.043);
 visor.rotation.x=-.04;
 const band=(u,t,extra=0)=>{
  const a=TAU*(u-.5),f=max(0,cos(a));
  return [( .321-.038*t+extra)*sin(a),(.136+.043*f)*t+.011-.064*(1-f*f)-.012*sin(PI*t),(.32-.021*t+extra)*cos(a)-.009]
 };
 mesh(visor,tailoredGrid(64,12,(u,t)=>band(u,t)),0x17161c);
 // Ribete doble, costuras de los paneles y cierre deslizante.
 for(let s of sides){
  for(let du of [0,.007]){
   line(visor,du?0x30272a:0x0a090f,Array.from({length:11},(_,i)=>band(.5+(.159+du-.022*i/10)*s,i/10,.0015)),du?.0013:.0026,13,4)
  }
  const rivet=band(.5+s*.246,.487,.0015);
  oval(visor,0x866141,...rivet,.0045,.008,.008);
  oval(visor,0x16151b,rivet[0]+s*.002,rivet[1],rivet[2],.004,.005,.005);
 }
 for(let t of [0,.09,.922,1])line(visor,t===.09||t===.922?0x403537:0x0e0c12,Array.from({length:49},(_,j)=>band(j/48,t,.002)),t===.09||t===.922?.0016:.006,64,5);
 const brim=(u,t,h=0)=>{
  const a=(u-.5)*2.47,f=t*sqrt(max(0,1-(2*u-1)**4));
  return [sin(a)*(.32+.026*f),.014+.022*sin(f*2.63)-.052*f-.064*sin(a)**2-.021*a*a*f+h,.319*cos(a)+.19*f*cos(1.271*a)-.009]
 };
 mesh(visor,grid(44,3,(u,t)=>brim(u,1,.014*t)),0x19151b);
  for(let h of [0,.014]){
  mesh(visor,tailoredGrid(38,9,(u,t)=>brim(u,t,h)),h?dark:0x0e0c12);
  line(visor,h?0x997048:0x100e14,Array.from({length:26},(_,i)=>brim(i/25,1,h)),.007,32)
 }
 for(let f of [.824,.931])line(visor,f===.824?0x41343a:0x76604b,Array.from({length:26},(_,i)=>brim(i/25,f,.015)),.0011,36);
 // La correa sigue el arco de la nuca, también por debajo de la hebilla.
 mesh(visor,grid(22,3,(u,t)=>band((u-.5)*.135,.223+t*.52,.005)),0x1e1b22);
 mesh(visor,grid(16,4,(u,t)=>band((u-.383)*.082,.271+t*.449,.01)),0x18161b);
 const strap=(x,y,d=.013)=>band(x/(TAU*.296),y,d);
 line(visor,0xba874c,[[.046,.733],[.029,.724],[.023,.5],[.025,.268],[.047,.257],[.057,.496],[.056,.731],[.046,.733]].map(([x,y])=>strap(x,y)),.0043,22,5);
 for(let i=0;i<3;i++)ball(visor,0x09090c,...strap(-.018*i,.5),.004,.004,.004,9);
 const visorMark=mesh(visor,grid(32,7,(u,t)=>{
  let x=.071*t*cos(TAU*u),y=.093-.069*t*sin(TAU*u);
  return [x,y,.316-.119*y-.475*x*x/.306]
 },(u,t)=>[.5+.5*t*cos(TAU*u),.5-.5*t*sin(TAU*u)]),emblem);
 detail.push(visorMark);garment(visor)
 }
 batch(head);
 // Polo, cuello vuelto, tapeta de botones y cinturón.
 const polo=[[.023,.223,.156,0],[.131,.218,.159,0],[.163,.233,.163,.004],[.191,.237,.172,.009],
  [.249,.221,.155,.004],[.335,.218,.159,.004],[.398,.23,.171,.006],[.498,.263,.196,.016],
  [.573,.277,.187,.015],[.646,.293,.166,.009],[.709,.291,.145,0],[.758,.238,.133,0],[.809,.13,.11,0]];
 const fit=(u,t)=>{
  const a=TAU*(u-.5),fa=max(0,cos(a)),s=sin(a);
  const y=mix(.023,.809-.149*pow(fa,35),t);
  const [w,r,dz]=profile(polo,y);
  const hem=bell(0,(y-.198)/.078),sleeve=bell((abs(s)-.83)/.19,(y-.595)/.086);
  const q=.007*sin(83*y-5*s+3*abs(s))*hem+.007*sin(121*y+12*s)*hem*s
   +.0048*cos(62*y+8*s)*bell(0,(y-.366)/.114)+.007*sin(48*y-5*s)*sleeve
   +.0056*sin(20*a+4*sin(11*y))*hem*(.9-.66*fa)
   +.0047*sin(69*y+16*s)*bell((abs(s)-.74)/.21,(y-.434)/.093);
  const sp=x=>Math.sign(x)*pow(abs(x),.915);
  return [(w+q)*sp(s),y,dz+(r+q)*sp(cos(a))-.009*bell(s/.104,(y-.514)/.106)*fa]
 };
 const cloth=grid(mobileDevice?44:60,mobileDevice?33:48,fit);
 mesh(chest,painted(cloth,(x,y,z)=>col(0x24232a).lerp(col(0x09090f),
  .61*bell((abs(x)-.233)/.067,(y-.562)/.134)+.41*bell(x/.23,(y-.131)/.048)+.61*bell(x/.188,(y-.727)/.093))
  .lerp(col(0x383039),.18*bell(x/.21,(y-.215)/.054))),tailor);
 // Cuello vuelto de una pieza. La pala se pliega sobre la banda
 // de la nuca y continúa bajo la solapa hasta la punta del escote.
 const neck=polish(chest,[[.624,.05,.069,.036],[.667,.099,.113,.063],[.749,.135,.13,.023],
  [.835,.111,.109,.002],[.9,.098,.095,0],[1.04,.125,.118,0]],26,21);
 mesh(chest,painted(neck,(x,y,z)=>col(skinTone).lerp(col(0x8b392d),.62*bell(x/.113,(y-.912)/.067)+.23*bell(x/.044,(y-.714)/.039))),skinTone);
 for(let s of sides){
  const collar=(u,t)=>{
   const a=.49+u*1.29,k=sin(PI*u);
   const x=mix(.044+.091*u,.029+.128*u,t)+.016*k+.01*sin(PI*t);
   const y=.819-.019*u-.021*k-t*(.146-.004*u+.026*k)-.021*u*u*t;
   const z=mix(.133*cos(a)+.013,.19-.094*u+.018*k,t)+.025*sin(PI*t);
   return [s*x,y,z]
  };
  mesh(chest,tailoredGrid(16,15,collar),0x302e34);
  line(chest,0x49414a,Array.from({length:11},(_,j)=>collar(j/10,.956)),.0019,12,4);
  line(chest,0x18161c,Array.from({length:11},(_,j)=>collar(.015,j/10)),.0038,11,5);
  line(chest,0x39363e,Array.from({length:14},(_,j)=>fit(.5+s*(.166+.022*sin(j*.32)),.162+j*.06)),.0023,15,4);
  line(chest,0x131219,Array.from({length:13},(_,j)=>fit(.5+s*.235,.917+j*.005)),.0027,10,4);
  line(chest,0x413c45,[[.24*s,.704,-.083],[.16*s,.695,-.136],[.112*s,.687,-.146],[0,.681,-.152]],.0023,13,5)
 }
 const standing=(u,t)=>{
  const a=.316+(TAU-.632)*u;
  return [(.156-.028*t)*sin(a),.742+.086*t-.026*max(0,cos(a)),(.143-.023*t)*cos(a)]
 };
 mesh(chest,grid(36,6,standing),0x1e1c21);
 line(chest,0x393239,Array.from({length:33},(_,j)=>standing(j/32,1)),.0029,36,4);
 // Tapeta doble y ojales en relieve.
 const placket=(u,t)=>[(u-.5)*(.043+.019*t),.51+.161*t,.214-.037*pow(t,1.91)+.0023*sin(PI*u)];
 mesh(chest,grid(4,11,placket),0x19171d);
 for(let u of [.061,.96])line(chest,0x37323c,Array.from({length:8},(_,j)=>placket(u,j/7)),.0016,8,4);
 for(let j=0;j<3;j++){
  const [x,y,z]=placket(.5,.156+j*.334);
  ball(chest,0x876544,x,y,z,.011,.011,.0045,11);
  ball(chest,0x201d23,x,y,z+.002,.009,.009,.004,11);
  line(chest,0x9c825b,[[x-.003,y-.003,z+.006],[x+.003,y+.003,z+.006]],.0012,3,3)
 }
 const mark=badge(chest,.134,.561,.194,.058,emblem);detail.push(mark);mark.rotation.y=.39;mark.rotation.x=-.166;
 const backMark=badge(chest,0,.63,-.171,.041,emblem);backMark.rotation.y=PI;backMark.rotation.x=.182;
 mesh(hips,polish(hips,[[.079,.25,.181],[.14,.229,.17]],34,5,.84),0x101016);
 buckle(hips,0,.111,.181,.061);
 for(let s of sides){
  soft(hips,0x28262b,s*.151,.11,.151,.021,.082,.015);
  line(hips,0x35333d,[[.134*s,.066,.16],[.204*s,.015,.135],[.259*s,-.081,.058]],.003);
  line(hips,0x31303a,[[.049*s,-.026,-.187],[.113*s,-.023,-.177],[.182*s,-.02,-.151]],.004);
  const u=group(chest,s*.281,.66,0),f=group(u,0,-.369,0);
  const bend=sleeveSkin(u,f,skinTone);
  // El patrón de la copa es asimétrico. La costura superior apoya
  // sobre el hombro y el borde interior de la manga sube hacia la axila.
  const upper=[[-.227,.092,.097],[-.207,.094,.102],[-.122,.105,.107],
   [-.057,.111,.111],[.012,.112,.104],[.056,.092,.09],[.081,.063,.068],[.097,.002,.002]];
  const sleeve=(u,t,offset=0)=>{
   const a=(u-.5)*TAU,k=sin(a),l=cos(a);
   const y=mix(-.227,.097,t),[w,r]=profile(upper,y);
   const fold=.0041*sin(8*a+2*sin(11*y))*bell((y+.137)/.071,0)+.0044*sin(6*a+32*y)*bell((y+.066)/.049,k+s);
   const slope=ease(clamp((y+.066)/.159));
   return [(w+offset+fold)*k-s*slope*.061,y-.027*s*k*slope-.009*s*k*(1-t),l*(r+fold+offset)]
  };
  mesh(u,tailoredGrid(mobileDevice?20:26,mobileDevice?16:20,(u,t)=>sleeve(u,t)),0x202027);
  mesh(u,grid(23,4,(u,t)=>sleeve(u,t*.061,.0035)),0x151519);
  for(let j of [0,.052,.092])line(u,j===.052?0x91673e:0x393339,Array.from({length:25},(_,i)=>sleeve(i/24,j,.004)),j?.0016:.0031,24,4);
  line(u,0x313039,Array.from({length:12},(_,i)=>sleeve(.5+.226*s,.106+i*.077,.0007)),.0024,12,4);
  if(s===1){
   mesh(f,polish(f,[[-.32,.051,.052],[-.314,.053,.054],[-.261,.058,.06],[-.253,.055,.056]],22,6,.895),0x17161b);
   const watch=(y,z,d=.067)=>[.043+(d-.043)*.902-z*.431,y-.287,.026+(d-.043)*.431+z*.902];
   soft(f,0xc68d54,.043,-.287,.026,.032,.081,.075).rotation.y=-.449;
   soft(f,0x0f1018,.052,-.287,.031,.029,.074,.068).rotation.y=-.449;
   for(let j=0;j<12;j+=mobileDevice?3:1){
    const a=TAU*j/12,r=j%3?.021:.017;
    line(f,j%3?0x978e7e:0xf2d281,[watch(r*sin(a),r*cos(a)),watch(.025*sin(a),.025*cos(a))],j%3?.00068:.001,3,3)
   }
   line(f,gold,[watch(.018,.009),watch(0,0),watch(.01,-.012)],.0015,7,4);
   ball(f,0xbe894e,...watch(.002,.034,.056),.006,.006,.006,8)
  }
  const palm=manoJefa(f,s,skinTone);palm.position.set(0,-.348,.006);palm.scale.set(.926,1.04,.901);
  const grip=s<0?gripJefa(f,skinTone):null;
  garment(u);if(s===1)batch(f).material=tailor;arms.push({s,u,f,palm,grip,bend});
  const a=group(hips,.133*s,-.051,0),b=group(a,0,-.506,0),shoe=group(b,0,-.492,0);
  sneaker(shoe,s);shoe.traverse(o=>{if(o.detail)coarse.push(o)});legs.push({s,a,b,shoe})
 }
 const pants=pantalonJefa(hips,legs,tailor);
 batch(hips).material=tailor;
 // Cuello y orejas se hornean con su sombreado de vértice en la pieza
 // rígida respectiva. El medallón frontal se omite de espaldas.
 const tunic=garment(chest);
 tunic.geometry.attributes.color.array.set(neck.attributes.color.array);
 root.traverse(o=>{if(o.material===batchMat)o.material=velvet});
 const warn=warningHand(arms[1]),reachHand=warningHand(arms[0]);
 function skinArms(){for(const arm of arms)arm.bend()}
 // El punto de apoyo cambia del talón al antepié al acelerar.
 const contactFrame=new T.Matrix4();
 function footfall(hips,legs){
  hips.updateMatrix();
  let lowest=Infinity;
  for(const {a,b,shoe} of legs){
   a.updateMatrix();b.updateMatrix();shoe.updateMatrix();
   const e=contactFrame.copy(hips.matrix).multiply(a.matrix).multiply(b.matrix).multiply(shoe.matrix).elements;
   lowest=min(lowest,e[13]-abs(e[1])*.079+min(e[9]*-.096-e[5]*.129,e[9]*.135-e[5]*.129,e[9]*.231-e[5]*.108))
  }
  return lowest
 }
 function pose(t,phase,m={}){
  const {sprint=0,run=0,reach=0,shock=0,stern=0,win=0,turn=0,tilt=0,look=0,carry=0,glance=0,lecture=0,accent=0}=m;
  const step=sin(phase),breath=sin(3.3*t),punch=.5+.5*sin(13*t),trailing=sin(phase-.423);
  const portraitNow=!m.behind;
  if(portraitVisible!==portraitNow){
   portraitVisible=portraitNow;bun.detail(portraitNow);face.geometry=portraitNow?portrait:distant;face.material=portraitNow?skinMat:batchMat;
   for(const part of detail)part.visible=portraitNow;
   for(const part of coarse)part.detail(portraitNow)
  }
  hips.position.set(.034*step*run+.027*breath*(1-run)+.012*lecture*accent,1.196-.073*run+.093*step*step*run+.008*breath+.094*win*punch-.029*shock,0);
  hips.rotation.set(.074*run+.148*reach-.068*shock,.089*step*run,-tilt*.181+.055*win*breath+.031*trailing*run);
  chest.rotation.set(.099*run+.168*sprint+.124*reach-.173*shock,-.177*trailing*run+.131*turn+.192*reach,-.052*step*run-.07*win+.044*breath*(1-run));
  head.rotation.set(-.11*run-.101*sprint+.037*breath+.033*accent+.069*shock-.126*reach+.031*stern+.119*look,turn+.079*trailing*run+.061*sin(2*t)*(1-run)*(1-lecture),-.051*breath-.114*shock+.088*stern-.136*win);
  bun.rotation.x=.082*sin(2*phase-.72)*run+.064*breath+.081*win;
  bun.rotation.y=-.103*run*sin(phase-.92)-.115*turn;
  bun.rotation.z=.121*trailing*run-.099*shock+.082*win-.031*sin(5.1*t)*lecture+.009*sin(t*3.9);
  bun.position.y=.653+.019*run*sin(2*phase-1.24)+.016*shock+.0034*sin(t*4.4)*(1-run)+.006*accent;
  for(const [i,lock] of locks.entries()){
   const swing=sin(phase*2-.83-.541*i)+.128*sin(phase*3-.376*i-.64);
   lock.rotation.set(.183*run*swing+.191*reach-.173*shock+.054*breath,.077*turn+.051*sin(t*5.22+.911*i)*(1-run),(i?1:-1)*(.038+.096*shock+.063*run*swing+.033*lecture*accent))
  }
  if(portraitNow){
   const blink=1-clamp(1.45*pow(max(0,cos(t*2.28+1.28+.27*sin(t*3.23))),110))*(1-.93*shock)*(1-.95*glance);
   const grin=clamp(.826*win+.136*glance+.192*(1-shock)*(1-stern)+.022*breath);
   expression.set(blink,shock,grin,stern);
   focus.set(clamp(.023*turn*(1-glance)+.0016*sin(t*3.4)-.006*lecture+.01*glance,-.013,.013),-.008*look*(1-.789*glance)+.004*shock+.0008*breath,.002*breath+.003*glance+.004*lecture,.0014*sin(t*3.12)+.007*glance+.007*lecture+.004*accent);
   // El instante entre sorpresa y resolución ya existe en la travesura.
   const worry=ease(clamp(4*shock*stern));
   eyes(blink,shock,grin,stern,worry);lips(shock*(1-.76*worry),grin,stern,worry)
  }
  for(let {s,u,f,palm,grip} of arms){
   if(grip){palm.visible=true;grip.rig.visible=false}
   const near=turn>0?1:-1;
   const stretch=reach*(s===near?1:.371),raise=win*(s>0?1:.13);
   const spread=.733*stretch+.864*shock+.453*raise+.292*carry+.361*(1-run)*(1-lecture);
   if(s<0)reachHand(0,0,0,clamp(spread));
   else if(!m.deferArms)warn(0,0,0,clamp(spread));
   let shoulder=-.047+.094*s*(1-run)*breath+run*(-.153-(.883+.147*sprint)*s*sin(phase+.126))-.534*shock-.31*carry;
   u.rotation.set(mix(shoulder,-1.485,stretch)-.23*raise,.103*s,s*(.149+.146*run+.567*shock+.154*stretch+(1.99+.24*punch)*raise+.034*breath));
   f.rotation.set(mix(-.162-run*(.941-.29*s*step)-1.253*shock-.723*carry,-.548,stretch)-.521*raise,s*.136,-s*(.056+.069*run+.165*stretch+.207*carry));
   palm.rotation.y=0;
   palm.rotation.z=.087*s*breath+.322*s*shock-.184*stretch+.091*run*sin(phase+.951)*s;
   palm.rotation.x=.16*run*sin(phase-.738)*s-.217*stretch
  }
  if(!m.deferArms)skinArms()
  for(let {s,a,b,shoe} of legs){
   const q=(phase/TAU+(s>0?0:.5))%1;
   a.rotation.set(mix(-.067,cycleAt(hip,q),run)-.143*shock-.36*win*(s<0?1:0),0,s*(.074-.033*run+.042*shock));
   b.rotation.x=mix(.127,cycleAt(knee,q),run)+.276*shock+.66*win*(s<0?1:0);
   shoe.rotation.set(-.601*b.rotation.x-.466*a.rotation.x+.158*run+.11*run*sin(phase+.425)*s,s*(.103-.054*run),.023*tilt)
  }
  pants();
  const support=footfall(hips,legs);
  const fly=.059*run*step*step+.08*win*punch;
  hips.position.y+=clamp(.011+fly-support,-.132,.152)
 }
 pose(0,0);root.visible=false;
 return {root,pose,head,chest,arms,legs,skinArms,warn,visor,pants,reachHand}
}




