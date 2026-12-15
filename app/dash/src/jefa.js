'use strict';
// La Jefa. Las facciones, las prendas y los rizos se construyen en el espacio local de cada articulación.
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
  for(const {digit,s} of digits)digit.rotation.y=s*mix(.314,owl?-.215:.058,pressure);
  return digits[0].pad.getWorldPosition(v()).lerp(digits[1].pad.getWorldPosition(v()),.5)
 }
 return {rig,close,tips:digits.map(d=>d.pad)}
}

// El índice se despliega a partir del puño habitual. Solo se interpolan
// las falanges de ese dedo y del pulgar, en la misma llamada de dibujo.
// El abanico de la muñeca se expresa respecto al pecho, para no arrastrar
// el codo cuando la mano cambia de dirección.
function warningHand(arm){
 const {u,f,palm}=arm,g=palm.children[0].geometry;
 const open=hand(new T.Group(),1,true),shape=open.children[0].geometry;
 const sizes=open.userData.digits,first=sizes[0]*3,last=first+sizes[1]*3,thumb=3*(shape.attributes.position.count-sizes[5]);
 const pos=g.attributes.position,nrm=g.attributes.normal;
 const rest=pos.array.slice(),normal=nrm.array.slice(),straight=shape.attributes.position.array,up=shape.attributes.normal.array;
 shape.dispose();
 const fore=new T.Quaternion(),wrist=new T.Quaternion(),local=new T.Quaternion(),angles=new T.Euler();
 let lastBend=0;
 function flex(bend){
  if(lastBend===bend)return;
  lastBend=bend;
  for(let i=first;i<rest.length;i++){
   if(i===last)i=thumb;
   const k=i>=thumb?bend*.224:bend;
   pos.array[i]=mix(rest[i],straight[i],k);
   nrm.array[i]=mix(normal[i],up[i],k)
  }
  pos.needsUpdate=nrm.needsUpdate=true
 }
 g.boundingSphere=new T.Sphere(v(0,-.085,0),.215);
 return function warn(lift=0,bend=0,wag=0){
  flex(bend);if(!lift)return;
  // El hombro se antepone al antebrazo. La punta siempre queda del
  // lado exterior de la cara, incluso si el personaje baja la mirada.
  u.rotation.x=mix(u.rotation.x,-1.145-.025*wag,lift);
  u.rotation.y=mix(u.rotation.y,.151,lift);
  u.rotation.z=mix(u.rotation.z,.761-.027*wag,lift);
  fore.setFromEuler(angles.set(-2.655,.082,-.106-.098*wag,'XYZ'));
  f.quaternion.slerp(local.copy(u.quaternion).invert().multiply(fore),lift);
  wrist.setFromEuler(angles.set(.109,1.276,-PI-.052+.517*wag,'ZYX'));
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
  s.vertexShader='attribute vec3 fiber; varying vec3 strand; varying vec2 spun;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n strand=normalMatrix*fiber; spun=uv;');
  s.fragmentShader='varying vec3 strand; varying vec2 spun;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 T=normalize(strand+vec3(.0001)),V=normalize(vViewPosition);
   vec3 L=directionalLights[0].direction;
   vec3 H=normalize(V+L);
   float th=dot(T,H);
   float root=clamp(dot(normal,L)*.72+.33,.0,1.);
   float twist=spun.x*6.283185+sin(spun.y*6.)*.37;
   float fine=1.-smoothstep(.11,.59,fwidth(twist));
   float thread=sin(9.*twist+2.*sin(4.*twist+spun.y*7.))+sin(15.*twist+spun.y*4.);
   float sat=1.+fine*thread*.19;
   float highlight=pow(max(0.,1.-(th+.1)*(th+.1)),59.);
   float bounce=pow(max(0.,1.-(th-.17)*(th-.17)),23.);
   float fres=1.-clamp(dot(normal,V),0.,1.);
   float halo=fres*fres*clamp(.20+.58*normal.y-.56*normal.x,0.,1.);
   outgoingLight=outgoingLight*sat+sat*root*(vec3(.034,.029,.036)*highlight+vec3(.022,.012,.009)*bounce);
   outgoingLight+=vec3(.112,.064,.03)*halo*sat;
   #include <opaque_fragment>`)
 };
 const hairLayers=[];
 const palette=[0x140f15,0x21151a,0x100c12,0x241619,0x190f13,0x110d12];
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
    const dx=n>10?2:1,dy=2;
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
 const scalp=[[.098,.146,.09,-.112],[.172,.202,.189,-.107],[.25,.251,.238,-.086],[.354,.282,.277,-.061],[.438,.287,.282,-.05],[.525,.277,.272,-.051],[.589,.26,.249,-.063],[.658,.212,.199,-.098],[.706,.138,.124,-.155],[.74,.05,.036,-.178]];
 base.sheet(low?84:128,low?17:23,0x190f16,(u,t)=>{
  let a=TAU*(u-.5),z=cos(a);
  const start=.122+.187*(1+z)+.012*sin(PI*(.5+.5*z))+.016*sin(4*a);
  let y=mix(start,.74,t);
  const [w,d,cz]=profile(scalp,y);
  let Q=19*a+1.4*sin(11*t+4*a)+sin(8*a-2*t),groove=.005*sin(Q)+.003*cos(Q*1.684);
  a+=.094*sin(t*3.9)+.071*sin(t*6.+3*a);
  const tuck=.066*(1-ease(clamp(t*9)));
  return [(w+groove-tuck)*sin(a),y,(d+groove-tuck)*cos(a)+cz+.013*(1-t),.94+.4*sin(Q)+.166*sin(2*Q)]
 },19);
 base.finish();
 // Base oscura del moño con varias ondas de frecuencias distintas.
 coils.sheet(low?26:40,low?14:20,0x130e14,(u,t)=>{
  let a=(u-.5)*TAU,phi=PI*(t-.5),w=cos(phi);
  const f=w*(1+.055*sin(8*a+sin(4*phi))+.044*cos(13*phi+3*a));
  return [.205*f*sin(a),.12+.201*sin(phi),-.028+.179*f*cos(a),.81+.13*sin(10*a+phi)]
 },11);
 const density=low?46:65;
 for(let i=0;i<density;i++){
  const a=2.399963*i+.22*rnd(),z=(i+.5)*1.86/density-.86,r=sqrt(1-z*z);
  const n=v(r*cos(a),z,r*sin(a));
  const D=v(-sin(a),0,cos(a)),B=v().crossVectors(n,D);
  const spin=rnd()*TAU,U=D.clone().multiplyScalar(cos(spin)).addScaledVector(B,sin(spin));
  const V=v().crossVectors(n,U),center=v(n.x*.209,.128+n.y*.182,n.z*.183-.034);
  const points=[],thread=[],little=[],twist=(1.19+.83*rnd())*TAU*(rnd()>.57?1:-1);
  const end=i%5===2,phase=rnd()*TAU,loop=.026+.015*rnd(),height=.042+.041*rnd();
  const width=.012+.009*rnd(),reach=.148+.061*rnd(),steps=(low?17:24)+(end?3:0);
  for(let j=0;j<=steps;j++){
   const t=j/steps,theta=phase+twist*t+.28*sin(t*7.8),k=sin(t*PI);
   const rad=loop*(.66+.33*k+.13*sin(3*theta));
   const p=center.clone().addScaledVector(U,reach*(t-.5)+.009*sin(theta+.86))
    .addScaledVector(V,cos(theta)*rad+.013*sin(5*t))
    .addScaledVector(n,height*k-.029+rad*.87*sin(theta)+(end?.035*t:0));
   points.push(p);
   thread.push(p.clone().addScaledVector(V,(.008+width*.78)*cos(theta+.27)).addScaledVector(n,.011+width*.72*sin(theta+.27)));
   little.push(p.clone().addScaledVector(V,.019*sin(theta*1.31)).addScaledVector(n,.021+.009*cos(theta*1.47)))
  }
  const color=choose(palette,rnd);
  coils.lock(color,points,t=>.0006+width*pow(sin(t*PI),.47),low?5:6,.71);
  if(!low||i%2===0)fine.lock(i%3===0?0x3c241c:color,thread,t=>.0002+(.003+.002*(i%2))*sin(PI*t),3,.72);
  if(i%(low?4:2)===0)fine.lock(0x201418,little,t=>.00018+.00184*sin(PI*t),3,.83)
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
  const swivel=group(head,s*.22,.389,.088),sideswept=bundle(swivel);
  for(let j=0;j<6;j++){
   const points=[],front=j<4,main=j===0||j===4;
   const span=front?.213+.026*s+.011*j:.141+.013*(j-4);
   const count=low?20:31;
   for(let i=0;i<=count;i++){
    const t=i/count,wave=t*(10.43+.88*s+1.31*(j%3))+.52*j+1.08*s;
    const depth=front?.025:-.198;
    const roll=(main?.019:.024)*sin(PI*t*.83);
    points.push(v(s*((front?.013:-.002)+.039*pow(t,.56)+roll*cos(wave)+.006*(j%3)),
     .026-span*t-.014*(j%3),depth+roll*sin(wave)-.021*t-.005*j+.015*sin(t*5.3)))
   }
   sideswept.lock(main?0x1b1219:choose(palette,rnd),points,t=>.00021+(main?.017:j===3?.003:.0067)*pow(1-t,.81),main?7:4,.64)
  }
  sideswept.finish();locks.push(swivel)
 }
 bun.detail=show=>{for(const {o,g,lod} of hairLayers)o.geometry=show?g:lod};
 return bun
}

function makeJefa(parent){
 const root=group(parent),hips=group(root),chest=group(hips),head=group(chest,0,.897,.013);
 const dark=0x14131a,skinTone=0xedaa85,curls=0x1c1116,creamWhite=0xfff4e2;
 const arms=[],legs=[],detail=[],locks=[];
 // El mentón, los pómulos y la frente mantienen el perfil también a contraluz.
 const shape=[[0,.004,.012,.106],[.014,.066,.103,.086],[.043,.118,.148,.067],[.092,.17,.184,.042],[.146,.21,.216,.019],[.218,.243,.245,.002],[.274,.258,.258,-.006],[.333,.263,.261,-.012],[.433,.273,.263,-.023],[.526,.252,.24,-.039],[.603,.198,.192,-.044],[.662,.114,.099,-.045],[.689,.003,.003,-.037]];
 const sculpt=(x,y)=>{
  const a=abs(x);
  // Puente, punta, aletas, surco nasolabial y planos de la mejilla.
  return .034*bell(x/.036,(y-.217)/.031)+.028*bell(x/.032,(y-.253)/.081)
   +.014*bell((a-.035)/.019,(y-.207)/.019)-.004*bell((a-.05)/.01,(y-.207)/.021)
   +.015*bell((a-.139)/.08,(y-.226)/.062)+.005*bell((a-.151)/.073,(y-.265)/.025)
   -.021*bell((a-.11)/.093,(y-.316)/.066)+.025*bell((a-.107)/.065,(y-.304)/.043)
   +.009*bell((a-.105)/.091,(y-.372)/.034)+.002*bell((a-.102)/.068,(y-.267)/.012)
   +.02*bell(x/.093,(y-.143)/.054)-.003*bell(x/.01,(y-.166)/.016)
   +.014*bell(x/.077,(y-.055)/.037)-.009*bell((a-.096)/.021,(y-.143)/.024)
   -.004*bell(x/.058,(y-.099)/.014)
 };
 const surface=(x,y)=>{let [w,d,z]=profile(shape,y);return z+d*sqrt(max(0,1-(x/w)**2))+sculpt(x,y)};
 // Los párpados se deslizan sobre el volumen real de la córnea. Un solo
 // material une piel, lagrimal, iris, arco de pestañas y cejas. Las coordenadas
 // son locales al rostro, sin discos superpuestos ni máscaras transparentes.
 const expression=new T.Vector4(),focus=new T.Vector4();
 const skinMat=new T.MeshPhongMaterial({vertexColors:true,specular:0x2e1916,shininess:27});
 skinMat.onBeforeCompile=shader=>{
  shader.uniforms.jefaPose={value:expression};shader.uniforms.jefaLook={value:focus};
  shader.vertexShader='varying vec3 localFace;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n localFace=position;');
  shader.fragmentShader=`
   varying vec3 localFace;
   uniform vec4 jefaPose, jefaLook;
   float featherEdge(float d,float aa){return 1.-smoothstep(-aa,aa,d);}
   vec3 features(vec3 base,vec3 point,float aa){
    float side=sign(point.x),x=abs(point.x),y=point.y;
    float blink=jefaPose.x,shock=jefaPose.y,grin=jefaPose.z,stern=jefaPose.w;
    float u=(x-.108)/.072;
    float dy=y-.302-.006*u;
    float arch=max(0.,1.-u*u);
    float upper=(.037+.014*shock-.006*stern-.002*grin)*pow(arch,.72)*(1.-.19*u);
    float lower=(-.029-.008*shock+.0065*grin)*pow(arch,.85)*(1.+.09*u);
    float lid=mix(lower,upper,blink);
    float temp=clamp(u-1.,0.,.4);
    lid+=temp*(.033+.101*temp);
    float shadeY=dy-lid;
    float baseY=dy-lower;
    float socket=exp(-1.65*u*u-410.*dy*dy);
    base*=1.-vec3(.16,.28,.32)*socket;
    float crease=featherEdge(abs(shadeY-.013*arch-.005)-.00065,aa+.001);
    base*=1.-.29*crease*blink*arch;
    float fold=exp(-7400.*pow(abs(shadeY-.005),2.))*arch;
    base=mix(base,vec3(.33,.103,.067),.42*fold);
    base+=vec3(.13,.079,.047)*arch*exp(-37000.*pow(abs(baseY+.006),2.));
    // Iris avellana con corona, limbo y reflejos independientes de la pupila.
    vec2 q=vec2(side*(u+.086)*.072-jefaLook.x,y-.306-jefaLook.y);
    q/=vec2(.0352,.0371);
    float r=length(q);
    float irisAA=aa*29.;
    float a=atan(q.y,q.x+.00001);
    float ray=sin(37.*a+2.*sin(21.*a)+r*6.)+sin(79.*a+3.*r);
    float light=clamp(.47-.54*q.y,0.,1.);
    vec3 iris=mix(vec3(.036,.010,.005),vec3(.389,.139,.035),light);
    iris*=.74+.22*sin(9.*r+.52)+.092*ray*clamp(1.-irisAA*4.,0.,1.);
    iris+=vec3(.21,.08,.011)*light*exp(-290.*pow(abs(r-.66),2.));
    iris=mix(iris,vec3(.019,.005,.004),smoothstep(.82,.985,r));
    iris=mix(iris,vec3(.007,.003,.006),featherEdge(r-.558,irisAA));
    vec3 sclera=mix(vec3(.97,.907,.807),vec3(.721,.283,.194),.78*smoothstep(.68,1.,abs(u)));
    float irisMask=featherEdge(r-1.,irisAA);
    vec3 eye=mix(sclera,iris,irisMask);
    eye*=.58+.42*smoothstep(.0,.019,-shadeY);
    eye*=.78+.22*smoothstep(.0,.009,baseY);
    eye+=vec3(.068,.083,.11)*smoothstep(.07,1.,q.y+.16)*irisMask;
    float windowLight=featherEdge(length((q-vec2(.296,.429))*vec2(.89,1.1))-.151,irisAA);
    windowLight+=.92*featherEdge(length(q-vec2(.508,.231))-.058,irisAA);
    windowLight+=.36*featherEdge(length(q+vec2(.385,.452))-.058,irisAA);
    eye+=vec3(1.28,1.35,1.45)*windowLight;
    float inside=featherEdge(max(max(shadeY,-baseY),.068*(abs(u)-1.)),aa);
    base=mix(base,eye,inside*min(1.,blink*8.));
    float rim=featherEdge(abs(baseY+.0015)-.00089,aa);
    base=mix(base,vec3(.206,.055,.046),rim*arch*(.18+.46*smoothstep(.21,.82,u)));
    // Delineado y pequeñas pestañas de longitud decreciente en la comisura.
    float thick=(.0039+.0027*u+.0006*grin)*(1.-smoothstep(.92,1.29,u))*smoothstep(-1.05,-.44,u);
    float liner=featherEdge(abs(shadeY-.0016)-thick,aa)*smoothstep(-1.05,-.9,u)*(1.-smoothstep(1.14,1.31,u));
    if(u>.35 && u<1.38 && shadeY>0.){
     for(int i=0;i<5;i++){
      float j=float(i);
      float t=clamp(shadeY/(.017+.001*j),0.,1.);
      float lash=abs(u-.473-.112*j-.144*t+.024*t*t)*.072;
      liner=max(liner,featherEdge(lash-.0036*(1.-t),aa)*(1.-t*t));
     }
    }
    base=mix(base,vec3(.016,.004,.009),liner);
    // Arco suave. El extremo interior es más claro, con vello fino.
    float l=(x-.036)/.156;
    float f=clamp(l,0.,1.);
    float brow=.368+.024*sin(2.91*f)-.008*f*f+jefaLook.z+.015*shock+.004*grin;
    brow+=stern*(.024*(f-.57)+.009*side)+jefaLook.w*side;
    float strands=sin(173.*f-1273.*(y-brow)*(.37+f));
    float radius=(.0089+.0013*sin(f*4.8))*(1.-smoothstep(.47,1.06,f))*smoothstep(-.06,.088,f);
    float bd=abs(y-brow)-radius-.00063*strands;
    float envelope=smoothstep(-.016,.063,l)*(1.-smoothstep(.94,1.047,l));
    float browShape=featherEdge(bd,aa+.0014)*envelope;
    base=mix(base,vec3(.029,.012,.012)+.003*strands,browShape*(.73+.27*smoothstep(0.,.28,f)));
    return base;
   }
   `+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 key=directionalLights[0].direction;
   float lambert=dot(normal,key);
   float wrap=max(0.,(lambert+.38)/1.38)-max(0.,lambert);
   float edge=1.-max(0.,dot(normal,normalize(vViewPosition)));
   outgoingLight+=diffuseColor.rgb*vec3(.57,.235,.12)*wrap+vec3(.235,.111,.053)*edge*edge*edge;
   float aa=clamp(.63*fwidth(localFace.y),.00032,.006);
   if(localFace.z>.06 && localFace.y>.24 && localFace.y<.442 && abs(localFace.x)<.212){
    outgoingLight=features(outgoingLight,localFace,aa);
   }
   #include <opaque_fragment>`)
 };
 const faceSurface=(u,t)=>{
  let y=.689*t,a=(u-.5)*TAU,[w,d,z]=profile(shape,y),x=w*sin(a);
  return [x,y,z+d*cos(a)+(cos(a)>0?sculpt(x,y):0)]
 };
 const faceColor=(x,y,z)=>{
  const a=abs(x);
  return col(skinTone).lerp(col(0xffd7bb),.517*bell(x/.171,(y-.247)/.212))
   .lerp(col(0xf37267),.44*bell((a-.143)/.079,(y-.218)/.048))
   .lerp(col(0xe97961),.39*bell(x/.046,(y-.216)/.024))
   .lerp(col(0x963c32),.44*bell(x/.044,(y-.195)/.012))
   .lerp(col(0x883f36),.609*bell((a-.113)/.087,(y-.339)/.037))
   .lerp(col(0xb05742),.26*bell((a-.09)/.02,(y-.143)/.02))
   .lerp(col(0x8c4838),.54*clamp((y-.32)*7.6))
   .lerp(col(0xa85242),.31*bell(x/.08,(y-.098)/.014))
   .lerp(col(0xd77d65),.34*bell((a-.204)/.079,(y-.122)/.08))
 };
 // Concentrar los anillos en el frente. La nuca y la frente cubierta
 // reciben menos vértices. El retrato se apaga por completo en persecución.
 const portrait=painted(grid(mobileDevice?90:112,mobileDevice?57:76,(u,t)=>faceSurface(u-.106*sin((u-.5)*TAU),.68*t+.32*t*t)),faceColor);
 const distant=painted(grid(22,16,faceSurface),faceColor);
 const face=mesh(head,portrait,skinMat);face.receiveShadow=false;
 let portraitVisible=true;
 for(let s of sides){
  const ear=group(head,s*.253,.244,-.019);ear.rotation.z=-.24*s;
  oval(ear,skinTone,0,0,0,.049,.083,.042);
  oval(ear,0xc0674d,.005*s,.009,.031,.034,.061,.017);
  oval(ear,skinTone,-.015*s,-.022,.044,.023,.038,.018);
  oval(ear,0xd9903f,-.006*s,-.061,.043,.017);
  oval(ear,creamWhite,-.006*s,-.059,.051,.012);batch(ear);
  const nare=oval(head,0x88473d,.0265*s,.2,surface(.0265,.2)-.0009,.0083,.0036,.0028);
  nare.rotation.z=s*.19
 }
 // Una sola malla para la boca. La comisura sube antes que el centro
 // al sonreír y los labios se redondean al sorprenderse. Se interpola
 // la profundidad de la mejilla en una tabla local creada una sola vez.
 const cols=32,rows=5,stride=cols+1,tile=(rows+1)*stride;
 const lipMesh=new T.BufferGeometry(),lipIndex=[],lipColors=[];
 const front=new Float32Array(39*35);
 for(let j=0;j<35;j++)for(let i=0;i<39;i++)
  front[j*39+i]=surface(i*.003,.073+.004*j);
 function depth(x,y){
  const u=clamp(abs(x)/.003,0,37.999),v=clamp((y-.073)/.004,0,33.999),i=u|0,j=v|0,k=j*39+i;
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
  if(part===1)tone=col(0x842433).lerp(col(0xce5755),t*.86+.115*f);
  if(part===2)tone=col(0xab3841).lerp(col(0xeb776f),.56*sin(t*PI)+.33*t)
   .lerp(col(0xffc0a5),.32*bell((u-.12)/.295,(t-.415)/.15));
  if(part===3)tone=col(0xfdf4df).lerp(col(0xcd9387),.37*u*u+.22*(1-t));
  if(part===4)tone=col(0xb54650).lerp(col(0x872534),t);
  tone.multiplyScalar(.62+.38*pow(f,.47)).toArray(lipColors,k*3);
 }
 const lipPos=new T.BufferAttribute(new Float32Array(tile*5*3),3).setUsage(T.DynamicDrawUsage);
 lipMesh.setAttribute('position',lipPos);lipMesh.setAttribute('color',new T.Float32BufferAttribute(lipColors,3));
 lipMesh.setIndex(lipIndex);
 const smile=mesh(head,lipMesh,new T.MeshPhongMaterial({vertexColors:true,specular:0x231115,shininess:30,side:T.DoubleSide}));
 smile.receiveShadow=smile.castShadow=smile.frustumCulled=false;detail.push(smile);
 let lastLip=-1;
 function lips(gasp,grin,stern){
  const code=Math.round(gasp*56)+64*Math.round(grin*56)+4096*Math.round(stern*56);
  if(code===lastLip)return;lastLip=code;
  const w=.083+.015*grin-.049*gasp-.008*stern,round=clamp(gasp*1.13);
  const teeth=ease(clamp((grin-.232)/.186))*(1-round);
  for(let part=0;part<5;part++)for(let i=0;i<=cols;i++){
   const a=(2*i/cols-1)*(part===3?.817:part===4?.702:1),f=max(0,1-a*a);
   const fl=pow(f,.76-.26*round),x=w*a;
   const cupid=bell((abs(a)-.24)/.164,0);
   const base=.137+.003*stern+.002*grin+(.012+.012*grin-.019*stern-.012*gasp)*a*a+.003*a*(.86+stern)+.0013*cupid*(1-round);
   const open=(.002+.039*grin*grin+.011*grin+.058*round)*fl;
   const upper=base+.361*open,lower=base-.639*open;
   for(let j=0;j<=rows;j++){
    const t=j/rows;
    let y=lower+open*t,z=.003;
    if(part===1){y=upper+.014*fl*t*(.84+.33*cupid*(1-round));z=.0017+(.0055*sin(PI*t)+.0031*(1-t))*fl}
    if(part===2){y=lower-.017*fl*t;z=.0014+(.007*sin(PI*t)+.003*(1-t))*fl}
    if(part===3){y=upper-.596*t*open*teeth*pow(max(0,1-(a/.817)**2),.46);z=.00451}
    if(part===4){y=lower+.275*t*open*max(0,1-(a/.702)**2)*clamp(round+grin);z=.00453}
    lipPos.setXYZ(part*tile+j*stride+i,x,y,depth(x,y)+z)
   }
  }
  lipPos.needsUpdate=true;lipMesh.computeVertexNormals()
 }
 const bun=jefaCurls(head,locks,detail);
 const visor=group(head,0,.443,-.043);
 visor.rotation.x=-.04;
 const band=(u,t,extra=0)=>{
  const a=TAU*(u-.5),f=max(0,cos(a));
  return [( .321-.038*t+extra)*sin(a),.177*t+.011-.064*(1-f*f)-.019*sin(PI*t),(.32-.021*t+extra)*cos(a)-.009]
 };
 mesh(visor,grid(64,12,(u,t)=>band(u,t)),dark);
 for(let t of [0,.09,.976])line(visor,t===.09?0x443536:0x0e0c12,Array.from({length:49},(_,j)=>band(j/48,t,.002)),t===.09?.0016:.007,64);
 const brim=(u,t,h=0)=>{
  const a=(u-.5)*2.47,f=t*sqrt(max(0,1-(2*u-1)**4));
  return [sin(a)*(.32+.026*f),.014+.022*sin(f*2.63)-.052*f-.064*sin(a)**2-.021*a*a*f+h,.319*cos(a)+.19*f*cos(1.271*a)-.009]
 };
 mesh(visor,grid(44,3,(u,t)=>brim(u,1,.014*t)),0x19151b);
  for(let h of [0,.014]){
  mesh(visor,grid(38,9,(u,t)=>brim(u,t,h)),h?dark:0x0e0c12);
  line(visor,h?0x302e35:0x100e14,Array.from({length:26},(_,i)=>brim(i/25,1,h)),.007,32)
 }
 for(let f of [.824,.931])line(visor,f===.824?0x41343a:0x76604b,Array.from({length:26},(_,i)=>brim(i/25,f,.015)),.0011,36);
 soft(visor,0x241e24,0,.04,-.332,.156,.068,.028);
 soft(visor,0xbe894e,.044,.041,-.343,.019,.061,.015);
 mesh(visor,grid(40,10,(u,t)=>{
  let x=.071*t*cos(TAU*u),y=.093-.069*t*sin(TAU*u);
  return [x,y,.316-.119*y-.475*x*x/.306]
 },(u,t)=>[.5+.5*t*cos(TAU*u),.5-.5*t*sin(TAU*u)]),emblem);
 batch(visor);batch(head);
 // Polo, cuello vuelto, tapeta de botones y cinturón.
 const polo=[[.023,.236,.165],[.139,.218,.156],[.254,.21,.152],[.366,.221,.163],[.545,.276,.202,.017],[.646,.292,.171,.006],[.726,.279,.137],[.802,.139,.109]];
 const cloth=polish(chest,polo.map(p=>[p[0],p[1],p[2],p[3]||0]),46,39,.93),pos=cloth.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i);
  pos.setZ(i,pos.getZ(i)+.009*sin(42*y+13*x)*bell(x/.27,(y-.143)/.108)+.003*sin(69*y-8*x)*bell(x/.27,(y-.359)/.164))
 }
 cloth.computeVertexNormals();
 mesh(chest,painted(cloth,(x,y,z)=>col(0x212026).lerp(col(0x0d0d13),.54*bell((abs(x)-.233)/.078,(y-.591)/.182)+.335*bell(x/.23,(y-.131)/.048)+.48*bell(x/.178,(y-.709)/.071))),velvet);
 mesh(chest,polish(chest,[[.684,.133,.104],[.794,.125,.113],[.934,.1,.094],[1.04,.135,.119]],24,19),skinTone);
 for(let s of sides){
  const collar=grid(12,12,(u,t)=>[s*(.019+.128*u+.058*t+.018*u*t),.812-.17*t+.088*u*t-.048*u,.111+.09*t-.092*u+.025*sin(PI*u)]);
  mesh(chest,collar,0x28272c);
  line(chest,0x37353b,[[.022*s,.804,.122],[.078*s,.65,.201],[.132*s,.662,.192],[.209*s,.685,.128]],.002);
  line(chest,0x15141a,[[.217*s,.745,.089],[.242*s,.65,.121],[.237*s,.506,.117],[.2*s,.384,.081],[.186*s,.21,.091]],.003);
  line(chest,0x35343a,[[.153*s,.749,-.108],[.094*s,.728,-.14],[0,.73,-.145]],.004)
 }
 mesh(chest,grid(32,7,(u,t)=>{
  const a=(u-.5)*TAU;
  return [(.159-.034*t)*sin(a),.726+.087*t-.081*pow(max(0,cos(a)),6),(.148-.031*t)*cos(a)]
 }),0x17161b);
 soft(chest,dark,0,.609,.199,.047,.153,.021);
 for(let j=0;j<3;j++)oval(chest,0x574f45,0,.556+j*.051,.22,.01,.01,.005);
 const mark=badge(chest,.131,.577,.196,.061);mark.rotation.y=.392;mark.rotation.x=-.14;
 mesh(hips,polish(hips,[[-.203,.136,.114],[-.137,.252,.193],[-.018,.278,.204],[.071,.244,.178],[.133,.22,.159]],36,26,.86),dark);
 mesh(hips,polish(hips,[[.079,.25,.181],[.14,.229,.17]],34,5,.84),0x101016);
 buckle(hips,0,.111,.181,.061);
 for(let s of sides){
  soft(hips,0x28262b,s*.151,.11,.151,.021,.082,.015);
  line(hips,0x35333d,[[.134*s,.066,.16],[.204*s,.015,.135],[.259*s,-.081,.058]],.003);
  line(hips,0x31303a,[[.048*s,-.026,-.203],[.113*s,-.023,-.19],[.18*s,-.02,-.159]],.004);
  const u=group(chest,s*.281,.66,0),f=group(u,0,-.369,0);
  const bend=sleeveSkin(u,f,skinTone);
  mesh(u,polish(u,[[-.227,.099,.105],[-.18,.098,.11],[-.086,.112,.114],[.016,.11,.102],[.059,.088,.087],[.086,.053,.059],[.093,.001,.001]],24,18),0x1e1d24);
  cyl(u,0x2a282c,0,-.22,0,.104,.104,.016,24);
  cyl(u,0x3a363a,0,-.201,0,.107,.107,.003,24);
  line(u,0x2e2b32,[[.081*s,.043,.021],[.109*s,-.037,.019],[.111*s,-.098,.017],[.106*s,-.196,.014]],.003);
  if(s===1){
   cyl(f,0x16141a,0,-.287,0,.056,.054,.067,24);
   soft(f,0xb37b42,.043,-.287,.026,.032,.081,.075).rotation.y=-.42;
   soft(f,0x161623,.052,-.287,.031,.031,.07,.069).rotation.y=-.42;
   line(f,gold,[[.067,-.265,.036],[.069,-.288,.036],[.075,-.291,.025]],.0028,5)
  }
  const palm=hand(f,s);palm.position.set(0,-.348,.006);palm.scale.set(.9,1.04,.871);
  // Adaptar la piel de la mano al tono de la cara y del antebrazo.
  palm.traverse(part=>{
   const attr=part.geometry?.attributes.color;
   if(attr)for(let i=0;i<attr.count;i++){
    const color=col().fromBufferAttribute(attr,i);
    if(color.r>.65)color.lerp(col(skinTone),.723).toArray(attr.array,i*3)
   }
  });
  const grip=s<0?gripJefa(f,skinTone):null;
  batch(u);batch(f);arms.push({s,u,f,palm,grip,bend});
  const a=group(hips,.133*s,-.051,0),b=group(a,0,-.506,0),shoe=group(b,0,-.492,0);
  mesh(a,polish(a,[[-.577,.071,.076],[-.496,.102,.111],[-.408,.111,.128],[-.216,.135,.166],[-.095,.146,.171],[.01,.137,.154],[.102,.061,.067]],29,25,.883),0x1b1a20);
  mesh(b,polish(b,[[-.516,.083,.087,0],[-.468,.092,.096,0],[-.422,.087,.09,0],[-.263,.102,.13,-.019],[-.112,.112,.128,-.016],[.011,.107,.114,0],[.061,.079,.086,0]],28,23,.886),0x19181e);
  line(a,0x2c2b31,[[s*.115,-.022,.061],[s*.116,-.145,.083],[s*.108,-.277,.065],[s*.095,-.466,.045]],.004);
  line(b,0x28282f,[[s*.093,0,.048],[s*.105,-.134,.017],[s*.084,-.344,.026],[s*.075,-.45,.029]],.004);
  for(let j=0;j<3;j++)line(b,0x25232a,[[s*.084,-.391-j*.026,.01],[s*.049,-.396-j*.025,.076],[0,-.404-j*.024,.094]],.004);
  sneaker(shoe,s);batch(a);batch(b);legs.push({s,a,b,shoe})
 }
 batch(hips);batch(chest);root.traverse(o=>{if(o.material===batchMat)o.material=velvet});
 const warn=warningHand(arms[1]);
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
   for(const part of detail)part.visible=portraitNow
  }
  hips.position.set(.034*step*run+.016*breath*(1-run),1.196-.073*run+.093*step*step*run+.008*breath+.094*win*punch-.029*shock,0);
  hips.rotation.set(.074*run+.148*reach-.068*shock,.089*step*run,-tilt*.181+.055*win*breath+.027*trailing*run);
  chest.rotation.set(.099*run+.168*sprint+.124*reach-.173*shock,-.177*trailing*run+.131*turn+.192*reach,-.047*step*run-.07*win+.023*breath*(1-run));
  head.rotation.set(-.11*run-.101*sprint+.025*breath+.069*shock-.126*reach+.031*stern+.119*look,turn+.076*trailing*run,-.04*breath-.114*shock+.088*stern-.136*win);
  bun.rotation.x=.082*sin(2*phase-.72)*run+.064*breath+.081*win;
  bun.rotation.y=-.103*run*sin(phase-.92)-.115*turn;
  bun.rotation.z=.109*trailing*run-.083*shock+.068*win;
  bun.position.y=.656+.016*run*sin(2*phase-1.24)+.013*shock;
  for(const [i,lock] of locks.entries()){
   const swing=sin(phase*2-.83-.541*i);
   lock.rotation.set(.183*run*swing+.191*reach-.173*shock+.054*breath,.077*turn,(i?1:-1)*(.038+.096*shock+.063*run*swing))
  }
  if(portraitNow){
   const blink=1-clamp(1.45*pow(max(0,cos(t*2.28+1.28+.27*sin(t*3.23))),110))*(1-.93*shock)*(1-.95*glance);
   const grin=clamp(.872*win+.114*glance+.101*(1-shock)*(1-stern)+.015*breath);
   expression.set(blink,shock,grin,stern);
   focus.set(.022*turn*(1-glance)+.0017*sin(t*3.4),-.007*look*(1-.76*glance)+.008*shock+.0009*breath,.002*breath+.003*glance+.004*lecture,.0014*sin(t*3.12)+.007*glance+.007*lecture+.004*accent);
   lips(shock,grin,stern)
  }
  for(let {s,u,f,palm,grip} of arms){
   if(grip){palm.visible=true;grip.rig.visible=false}
   const stretch=reach*(s<0?1:.69),raise=win*(s>0?1:.13);
   let shoulder=-.075+run*(-.153-(.865+.143*sprint)*s*sin(phase+.126))-.534*shock-.31*carry;
   u.rotation.set(mix(shoulder,-1.485,stretch)-.23*raise,.103*s,s*(.132+.156*run+.567*shock+.154*stretch+(1.99+.24*punch)*raise+.034*breath));
   f.rotation.set(mix(-.162-run*(.941-.29*s*step)-1.253*shock-.723*carry,-.548,stretch)-.521*raise,s*.136,-s*(.125+.165*stretch+.207*carry));
   palm.rotation.y=0;
   palm.rotation.z=.087*s*breath+.322*s*shock-.184*stretch+.091*run*sin(phase+.951)*s;
   palm.rotation.x=.16*run*sin(phase-.738)*s-.111*stretch
  }
  if(!m.deferArms){warn();skinArms()}
  for(let {s,a,b,shoe} of legs){
   const q=(phase/TAU+(s>0?0:.5))%1;
   a.rotation.set(mix(-.067,cycleAt(hip,q),run)-.143*shock-.36*win*(s<0?1:0),0,s*(.074-.033*run+.042*shock));
   b.rotation.x=mix(.127,cycleAt(knee,q),run)+.276*shock+.66*win*(s<0?1:0);
   shoe.rotation.set(-.601*b.rotation.x-.466*a.rotation.x+.158*run+.11*run*sin(phase+.425)*s,s*(.103-.054*run),.023*tilt)
  }
  const support=footfall(hips,legs);
  const fly=.059*run*step*step+.08*win*punch;
  hips.position.y+=clamp(.011+fly-support,-.132,.152)
 }
 pose(0,0);root.visible=false;
 return {root,pose,head,chest,arms,legs,skinArms,warn}
}




