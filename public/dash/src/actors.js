'use strict';
const brown=0x7b4026,tan=0xa06636,cream=0xffdfae;
// Plumas de vuelo con cañón convexo y puntas curvadas.
function feather(p,base,tip,width,depth,colour){
 const a=v(...base),b=v(...tip),distance=b.distanceTo(a),long=distance>.28;
 const g=grid(mobileDevice?8:10,long?10:6,(u,t)=>{
  const f=.009+pow(sin(PI*t),long?.55:.67)*(long?.99+.17*t:1.11-.16*t);
  const x=sin(TAU*u),ridge=1-.38*x*x+.12*bell(x/.19,0);
  return [width*f*x,distance*t,depth*(f*ridge*cos(TAU*u)+.94*t*t)]
 });
 const o=mesh(p,g,colour,...base);o.quaternion.setFromUnitVectors(v(0,1,0),b.sub(a).normalize());return o
}
// Las barbas se orientan desde los discos faciales hacia las mejillas y desde
// el cuello a la cola en el vientre. Los mipmaps evitan centelleos al correr.
function softDown(mask){
 const w=1536,h=mask?432:576,map=texture(w,h,c=>{
  const rand=seed(mask?13558:892);
  c.fillStyle='#eaeaea';c.fillRect(0,0,w,h);c.lineCap='round';
  const strokes=mobileDevice?19600:38000;
  for(let j=0;j<strokes;j++){
   const u=rand(),t=rand(),x=w*u,y=h*(1-t),a=TAU*(u-.5),s=Math.sign(a);
   let dx=sin(7*a+9*t)*.14,dy=1;
   if(mask){
    const theta=abs(a),near=clamp((1.45-theta)*1.23);
    dx+=near*s*(theta-.303)*2.17;
    dy=mix(1,(.495-t)*2.76,near)+clamp((.306-theta)*4)*.64
   }else dx+=.39*sin(a)*sin(PI*t);
   const f=(6+rand()*21)/max(.17,Math.hypot(dx,dy));
   dx=dx*f+rand()*3-1.5;dy=dy*f+rand()*4-2;
   c.strokeStyle=j%2?'#fffefa2b':'#44241518';
   c.lineWidth=.48+rand()*1.52;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+.58*dx+1.2,y+.48*dy,x+dx,y+dy);c.stroke()
  }
 });
 const mat=new T.MeshPhongMaterial({map,vertexColors:true,shininess:18,specular:0x2e1b0e});
 mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
  float sheen=1.-max(0.,dot(normal,normalize(vViewPosition)));
  outgoingLight+=vec3(.178,.095,.039)*sheen*sheen;
  #include <opaque_fragment>`)};
 return mat
}
function owlModel(p){
 let chest=group(p),head=group(chest,0,.713,.017),eyes=[],arms=[],legs=[],r=seed(7921);
 const features=group(head);
 const shape=[[-.382,.01,.012],[-.347,.233,.216],[-.261,.386,.359],[-.119,.498,.435],[.106,.555,.489],[.308,.567,.505],[.501,.52,.456],[.651,.409,.381],[.796,.04,.035]];
 function plumage(x,y,z){
  const front=ease(clamp((z+.065)/.426)), center=ease(clamp(1.67-2.68*abs(x)));
  // Manchas en media luna siguiendo la curvatura del pecho.
  const field=(y+.246)*7.57,row=Math.floor(field);
  const d=(x+.06*row)*7.61,mid=d-Math.round(d);
  const crescent=bell(mid/.294,(field-row-.53-1.65*mid*mid)/.19)*front*center;
  return col(0x623217).lerp(col(0xbc8041),.73*front)
   .lerp(col(0xffebc9),front*center*(.97-.39*abs(y)))
   .lerp(col(0xbe7c45),.387*crescent).lerp(col(0x9b542c),.67*ease(clamp((-y-.111)*4.5)))
 }
 const nx=mobileDevice?54:84,ny=mobileDevice?42:60;
 const torso=grid(nx,ny,(u,t)=>{
  const y=mix(-.382,.796,t),[w,d]=profile(shape,y),a=(u-.5)*TAU;
  // Escamas en relieve continuo, sin fragmentos atravesando el pecho.
  const seam=.5+.5*cos(18*a+1.28*sin(32*t));
  const relief=.0075*sin(24*PI*t+1.63*seam)*seam*sin(PI*t);
  return [(w+relief)*sin(a),y,(d+relief)*cos(a)]
 });
 const body=portraitMesh(chest,painted(torso,plumage),softDown(false),nx,ny);
 const faceShape=[[-.136,.026,.02],[-.112,.269,.286],[-.056,.463,.416],[.038,.585,.478],[.129,.629,.498],[.258,.611,.523],[.426,.57,.527],[.56,.515,.442],[.678,.395,.304],[.736,.026,.027]];
 const hx=mobileDevice?81:114,hy=mobileDevice?54:72;
 const face=grid(hx,hy,(u,t)=>{
  const y=mix(-.136,.736,t),[w,d]=profile(faceShape,y),a=TAU*(u-.5)-.327*sin(TAU*(u-.5));
  const x=w*sin(a),b=abs(x),front=max(0,cos(a));
  const contour=.085*bell((b-.257)/.249,(y-.271)/.293)+.075*bell(b/.212,(y-.062)/.143)
    -.071*bell((b-.224)/.143,(y-.278)/.147)+.029*bell((b-.278)/.141,(y-.113)/.055)
    +.032*bell((b-.248)/.181,(y-.51)/.076);
  return [x,y,d*cos(a)+contour*front]
 });
 const portrait=portraitMesh(head,painted(face,(x,y,z)=>{
  const a=abs(x),dx=(a-.248)/.268,dy=(y-.26)/.299,mask=1-dx*dx-dy*dy;
  const bridge=.334-y-1.23*max(0,.195-a);
  const f=clamp(max(.482+mask*1.81,.61+bridge*6.3)*ease(clamp(z*3.9))*ease(clamp((.564-a)*9.44)));
  return col(0x5d3018).lerp(col(0xba7b41),.42+clamp(y)*.39)
   .lerp(col(0xffedce),ease(f)).lerp(col(0x66341a),.863*bell((a-.228)/.167,(y-.327)/.173))
   .lerp(col(0x693a21),.68*ease(clamp((y-.439)/.192))+.47*ease(clamp((-y-.066)/.093)))
 }),softDown(true),hx,hy);
 portrait.receiveShadow=false;
 head.detail=show=>{features.visible=show;portrait.detail(show);body.detail(show)};
 for(let s of sides){
  for(let i=0;i<6;i++){
   const t=i/6;
   strand(head,[0x8d4d28,0x693619,0xb5783b][i%3],
    [[s*.401,.463,.193-i*.055],[s*(.525+.033*t),.513-t*.044,.134-i*.041],[s*(.611+.022*sin(t*5)),.609-.143*t,.114-i*.042]],
    q=>.038*(1-q*q)+.001,q=>.049*(1-q*q)+.001,12,7)
  }
  for(let i=0;i<10;i++){
   const t=i/10,d=r()*.04;
   strand(head,[0x956038,0x9e6638,0x824826][i%3],
    [[s*.477,.39-.18*t,.261-.036*i],[s*(.558+.05*t),.309-.19*t,.244-.033*i],[s*(.578+d+.022*t),.239-.211*t,.198-.032*i]],
    q=>.026*(1-q*q)+.001,q=>.025*(1-q*q)+.001,7,6)
  }
  const e=eye(features,s,.225,.273,.479,.155,true);
  eyes.push(e);
  const brow=group(features,s*.225,.462,0);
  const arch=Array.from({length:11},(_,j)=>{
   const t=j/10,b=.116+.246*t,y=.472+.046*sin(PI*t)-.022*t;
   const [w,d]=profile(faceShape,y),front=sqrt(max(0,1-(b/w)**2));
   const z=front*(d+.085*bell((b-.257)/.249,(y-.271)/.293)-.071*bell((b-.224)/.143,(y-.278)/.147)+.032*bell((b-.248)/.181,(y-.51)/.076));
   return [s*(b-.225),y-.462,z+.006]
  });
  strand(brow,0x5c381e,arch,t=>.001+.012*sin(t*PI),t=>.002+.014*sin(t*PI),18);
  e.brow=brow;
  line(chest,black,[[.456*s,.626,.206],[.505*s,.429,.263],[.508*s,.247,.228],[.495*s,.101,-.151]],.046);
  buckle(chest,.509*s,.318,.309,.087).rotation.y=.35*s;
  const wing=group(chest,s*.481,.489,-.044),f=group(wing,0,-.31,0);
  mesh(wing,polish(wing,[[-.513,.016,.041,-.14],[-.379,.106,.166,-.08],[-.22,.172,.25,-.039],[-.076,.178,.259,0],[.072,.147,.196,0],[.13,.021,.027,0]],32,28),brown);
  for(let j=0;j<7;j++){
   const z=.231-j*.076;
   feather(f,[s*.062,.199,z*.86],[s*.027,-.431+.049*abs(j-3),z-.091],.069,.067,[0x723c22,0x60341f,0x844522][j%3])
  }
  for(let i=0;i<4;i++)for(let j=0;j<6;j++){
   let z=.198-j*.081-(i%2)*.027;
   let x=s*(.127+.047*sin(i*.91)-.046*abs(j-2.5)*.45);
   feather(wing,[x,.066-i*.088,z],[x+s*.029,-.161-i*.092-.028*r(),z-.064],.062,.05,[0x88502a,0x744422,0xa46230,0x633a1e][(i+j)%4])
  }
  for(let j=0;j<5;j++){
   const z=.173-j*.078;
   const x=s*(.172-.024*abs(j-2));
   feather(wing,[x*.81,.057,z],[x+s*.034,-.115-.015*cos(j*1.75),z-.047],.044,.031,j%2?0x764322:0x8a4c24);
   line(wing,0xb87839,[[x*.92,.013,z],[x+s*.022,-.051,z-.013],[x+s*.029,-.092,z-.031]],.003,5,4)
  }
  batch(wing);batch(f);arms.push({u:wing,f,s});
  let a=group(p,s*.225,-.217,0),b=group(a,0,-.152,0),shoe=group(b,0,-.083,0);
  oval(a,brown,0,-.021,0,.146,.163,.153);
  cyl(b,0xbd6a28,0,-.041,0,.069,.056,.132);
  oval(shoe,0xe89633,0,.021,.015,.114,.069,.116);
  strand(shoe,0xd78530,[[0,.015,.004],[s*.005,-.004,-.092],[s*.022,-.026,-.136]],t=>.036-.019*t,.03,9,6);
  for(let j=-1;j<=1;j++){
   let w=.185-.027*abs(j);
   strand(shoe,0xe69734,[[j*.046,.028,.028],[j*.087,.018,.116],[j*.107,-.013,w]],q=>.034+.013*sin(q*PI),q=>.031+.013*sin(q*PI),9);
   strand(shoe,0x4d3022,[[j*.105,-.002,w-.026],[j*.108,.005,w+.014],[j*.112,-.045,w+.051]],t=>.023*(1-t)+.003,t=>.024*(1-t)+.003,9)
  }
  batch(a);batch(b);batch(shoe);legs.push({a,b,shoe,s})
 }
 // Pico curvado y mandíbula inferior recogida.
 const top=group(features,0,.114,.537),beak=group(top);beak.name='jaw';
 const mandible=polish(beak,[[-.133,.009,.009,.033],[-.121,.042,.029,.041],[-.081,.079,.044,.041],[-.019,.11,.051,.022],[.02,.12,.044,-.002]],30,22);
 mesh(beak,painted(mandible,(x,y,z)=>{
  const mouth=clamp((z-.043)*32)*ease(clamp((y+.13)*33));
  const tongue=ease(clamp(1.39-1.18*((x/.043)**2+((y+.087)/.02)**2)))*clamp((z-.05)*32);
  return col(0x382114).lerp(col(0x220c0a),mouth).lerp(col(0xcb6152),tongue)
 }),velvet);
 // Ambos contornos están cerrados, incluso si Kiko inclina el pico al cantar.
 const tipRows=[[-.067,.004,.005,.134],[-.041,.032,.029,.11],[-.015,.083,.056,.064],[.009,.138,.078,.023],[.033,.114,.086,.014],[.084,.066,.075,.003],[.128,.033,.044,-.007],[.143,.006,.008,-.009]];
 const beakShell=polish(top,tipRows,36,24,.864);
 const keratin=new T.MeshPhongMaterial({vertexColors:true,shininess:20,specular:0x634535,side:T.DoubleSide});
 mesh(top,painted(beakShell,(x,y,z)=>col(0x21191b).lerp(col(0x51382b),.83*ease(clamp((y+.023)*8))).lerp(col(0x9f7751),.31*bell(x/.038,(y-.061)/.019))),keratin);
 for(const s of sides)oval(top,0x281912,s*.026,.083,.073,.006,.008,.003);
 batch(beak);batch(top);cap(head,true);scarf(chest,true);pack(chest,true);batch(head);batch(chest);
 return {chest,head,eyes,arms,legs}
}
// La zancada mezcla reloj y distancia. A gran velocidad se alarga el
// paso sin acelerar el braceo al ritmo de las ruedas o del turbo.
// Los dos relojes son de simulación, nunca del refresco de pantalla.
function strideAngle(s){return 9.35*s.time+.238*s.d}
const hip=[-.42,.05,.48,.33,-.34,-1.15,-1.32,-.86],knee=[.47,.32,.98,1.69,1.89,1.6,1.03,.49];
function cycleAt(angles,t){
 let i=Math.floor(t*8),f=t*8-i;
 let a=angles[(i+7)%8],b=angles[i],c=angles[(i+1)%8],d=angles[(i+2)%8];
 return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))
}
// El puño conserva su única llamada de dibujo. Se moldean solo los vértices
// de la mano que saluda y se recuperan exactamente al recoger los dedos.
function openingHand(arm){
 const handMesh=arm.palm.children[0].geometry;
 const target=hand(new T.Group(),arm.s,true),shape=target.children[0].geometry;
 const ranges=target.userData.digits;
 const pos=handMesh.attributes.position,norm=handMesh.attributes.normal;
 const from=pos.array.slice(),to=shape.attributes.position.array;
 const n0=norm.array.slice(),n1=shape.attributes.normal.array;
 shape.dispose();
 handMesh.boundingSphere=new T.Sphere(v(0,-.08,0),.215);
 let held=0;
 return (amount,flutter)=>{
  if(amount===0&&held===0)return;
  let k=0;
  for(let i=0;i<ranges.length;i++){
   const end=k+3*ranges[i],delay=i===5?.07:.036*i;
   const open=ease(clamp((amount-delay)/(1-delay)))*(1-flutter*.064*(i/5));
   for(;k<end;k++){
    pos.array[k]=mix(from[k],to[k],open);
    norm.array[k]=mix(n0[k],n1[k],open)
   }
  }
  pos.needsUpdate=norm.needsUpdate=true;held=amount
 }
}
// El saludo se mide desde la entrada al menú. Los gestos y las pausas se
// evalúan en segundos, independientes de los FPS y del ciclo de la carrera.
function welcomePose(parts,owl,jaw){
 const {arms,head,chest,eyes}=parts;
 const arm=arms[1],open=owl?null:openingHand(arm);
 const width=arm.u.position.x;
 const wrist=new T.Quaternion(),turn=new T.Euler(),yAxis=v(0,1,0);
 const ramp=(t,a,b)=>ease(clamp((t-a)/(b-a)));
 const cue=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
 return (t,side,breath,blink)=>{
  if(owl){arms[0].u.position.x=-width;arms[1].u.position.x=width}
  if(t<0||t>8.25){if(open)open(0,0);return}
  const nod=cue(t,.04,.26,.29,.56)+.62*cue(t,1.93,2.18,2.2,2.53);
  const notice=cue(t,.01,.38,2.02,2.76),lift=cue(t,.235,.764,1.925,2.591);
  const arc=cue(t,.51,.775,1.883,2.123),sweep=arc*sin((t-.749)*9.87);
  const beat=arc*sin((t-.675)*9.87),fan=cue(t,.408,.767,1.996,2.423);
  const later=cue(t,6.63,7.13,7.53,8.25),wink=cue(t,7.094,7.223,7.335,7.531);
  const smile=notice+later;
  if(!smile){if(open)open(0,0);return}
  const sign=owl&&side===-1?-1:1;
  chest.rotation.x+=.078*nod-.043*lift+.053*wink;
  chest.rotation.z-=sign*(.014*lift+.019*beat+.033*later);
  chest.rotation.y-=sign*.078*lift;
  head.rotation.x+=.134*nod-.052*notice+.037*beat-.034*later;
  head.rotation.y+=sign*(.081*notice+.049*lift+.046*later);
  head.rotation.z+=sign*((owl?.205:.135)*notice+.036*sweep-(owl?.271:.157)*later);
  if(jaw)jaw.scale.y+=.227*smile+.114*beat-.089*nod+.157*wink;
  if(!owl)head.relax((.137+.144*breath)*(1-smile));
  for(let i=0;i<2;i++){
   const eye=eyes[i],sideBlink=wink*(i?1:.123),aperture=mix(blink,1,smile)-sideBlink;
   eye.visible=aperture>=.286;eye.lid.visible=!eye.visible;
   eye.open(clamp(aperture-.049*smile+.037*nod));
   eye.gaze.rotation.y=mix(eye.gaze.rotation.y,.013*sign,smile);
   eye.gaze.rotation.x=mix(eye.gaze.rotation.x,.051+.042*nod,smile);
   if(eye.brow){
    eye.brow.position.y+=.014*smile-.011*nod+(i?-.021:.007)*wink;
    eye.brow.rotation.z+=(i?1:-1)*(.056*smile-.132*wink)
   }
  }
  if(owl){
   for(let i=0;i<2;i++){
    const {s,u,f}=arms[i];
    if(s===sign){
     u.position.x+=s*.083*lift;
     u.rotation.x-=.161*lift-.075*beat;
     u.rotation.y-=s*(.317*lift+.093*beat);
     u.rotation.z+=s*(2.411*lift+.234*beat);
     f.rotation.x+=.149*lift;
     f.rotation.z+=s*(.324*fan+.173*sweep);
     // La articulación conserva su arco en el plano frontal y las
     // plumas se despliegan hacia la cámara al rotar sobre el eje del ala.
     const twist=-s*1.154*lift;
     u.rotateY(twist);f.rotateY(twist);f.rotateOnWorldAxis(yAxis,-twist)
    }else{
     u.rotation.z+=s*(.24*lift+.061*beat);
     f.rotation.z-=s*.156*lift
    }
    u.rotation.z+=s*(.396*later+.116*later*sin(14*t));
    f.rotation.z+=s*.191*later*sin(14*t-.724)
   }
  }else{
   const {u,f,palm}=arm,passing=4*lift*(1-lift);
   u.rotation.x-=.326*passing-.022*lift;
   u.rotation.y-=.338*lift;
   u.rotation.z+=1.137*lift+.054*beat+.05*nod;
   f.rotation.x+=.437*lift-.842*passing;
   f.rotation.y-=.576*lift;
   f.rotation.z+=2.709*lift+.112*beat-.114*nod;
   palm.position.y+=.022*lift;
   wrist.setFromEuler(turn.set(.273+.061*beat,1.527+.075*sweep,.039+.355*sweep,'ZXY'));
   palm.quaternion.slerp(wrist,lift);
   open(fan,.5*arc*(1+beat));
   arms[0].u.rotation.z-=.073*lift+.11*wink
  }
 }
}
function makeActor(parent,id){
 const root=group(parent),pivot=group(root),owl=!!id,parts=owl?owlModel(pivot):boy(pivot);
 const {head,chest,arms,legs,eyes}=parts;
 const knot=chest.getObjectByName('knot'),jaw=head.getObjectByName('jaw');
 const welcome=welcomePose(parts,owl,jaw);
 let greeting=false;
 pivot.traverse(o=>{if(o.material===batchMat)o.material=owl?down:velvet});
 const magnet=group(chest,0,owl?.36:.31,owl?-.708:-.421);
 magnet.scale.setScalar(owl?1.55:1.16);
 mesh(magnet,new T.TorusGeometry(.121,.043,10,20,PI),0xff174f).rotation.z=PI;
 for(let s of sides){
   cyl(magnet,0xff174f,s*.121,.046,0,.043,.043,.099);
   cyl(magnet,0xffecd2,s*.121,.112,0,.043,.043,.045)
 }
 batch(magnet);
 const shoes=legs.map(({shoe,s})=>{
  const fx=group(shoe,0,owl?-.023:-.073,0);
  soft(fx,0xb3ff21,0,0,0,owl?.373:.253,.072,owl?.241:.331,.58);
  for(let i of sides){
   let flame=ball(fx,i<0?0x84ff22:0xfff246,i*.046,0,-.204,.052,.051,.195,8);
   flame.rotation.y=-i*.17
  }
  batch(fx);return fx
 });
 const backpack=chest.getObjectByName('mochila'),packHeight=backpack.position.y,packDepth=backpack.position.z,packThickness=backpack.scale.z,foot=new T.Matrix4();
 // Muestreo del talón, metatarso y punta. Se adapta el centro de gravedad a
 // la pisada real, respetando la altura física exterior durante saltos y rampas.
 const sole=owl?[[-.12,-.047],[.04,-.047],[.195,-.047]]:[[-.103,-.13],[.135,-.13],[.235,-.111]];
 function footContact(){
  let floor=Infinity;pivot.updateMatrix();
  for(const {a,b,shoe} of legs){
   a.updateMatrix();b.updateMatrix();shoe.updateMatrix();
   const e=foot.copy(pivot.matrix).multiply(a.matrix).multiply(b.matrix).multiply(shoe.matrix).elements;
   for(const [z,y] of sole)floor=min(floor,e[9]*z+e[5]*y+e[13]-abs(e[1])*(owl?.069:.08))
  }
  return floor
 }
 function pose(t,phase,m){
  const rear=m.land!==undefined&&!m.idle&&!m.loss&&!m.win&&cos(root.rotation.y)<-.73;
  head.detail(!rear);
  if(owl){chest.position.z=0;head.position.z=.017;head.scale.set(1,1,1)}
  let idle=m.idle,run=idle?0:1,air=m.air||0,skid=m.slide||0,lean=m.lean||0,boost=m.turbo||0,drop=m.fall||0;
  magnet.visible=!!m.magnet;
  for(let fx of shoes){fx.visible=!!boost;fx.scale.z=1+.158*sin(40*t)}
  const grab=m.pick||0,ouch=m.stun||0,lost=m.loss||0,win=m.win||0,start=m.start||0;
  let cycle=sin(phase),step=run*(1-air)*(1-skid)*(1-lost)*(1-win),breath=sin(t*2.66);
  const hello=idle&&m.greet>=0?m.greet%13.7:-1;
  // Reservar la mirada de reojo para las pausas, fundiéndola al cerrar el ciclo.
  const scan=hello<0?1:ease(clamp(2*min(hello-2.76,13.7-hello,abs(hello-7.44)-.81)));
  const land=m.land||0,sway=idle?sin(1.39*t):0,peek=idle?pow(max(0,sin(t*1.096-.92)),5)*scan:0;
  const cheer=win*abs(sin(t*(owl?8.13:6.32))),flinch=ouch*sin(26*t),recoil=sin(phase*2-.67);
  // El torso se opone a la pelvis y la muñeca sigue al codo con retardo.
  const drive=sin(phase-.43)*step,lag=sin(phase-.84)*step;
  const toe=step*cos(phase+.13),swayWing=step*cos(phase*2-.33);
  let bob=step*cycle*cycle*(owl?.113:.086)+.007*breath+.035*grab+(owl?.253:.16)*cheer-land*(owl?.068:.039);
  pivot.position.y=(owl?.532:.907)+bob-(owl?.136:.619)*skid-.31*lost-(owl?.009:.064)*step;
  pivot.position.x=(owl?.025:.036)*sway+(owl?.041:.027)*lag+.028*flinch;
  pivot.scale.y=1-(owl?.35:.24)*skid-.11*lost-.035*land+.019*cheer;
  pivot.rotation.set(.096*run+.18*boost+.16*start-.071*drop-.24*ouch-.457*lost-.42*skid,lean*.16+(owl?.062:.094)*cycle*step,-.21*lean+.199*ouch-.45*lost+.028*sway-.085*cheer+.063*flinch+.038*cycle*step);
  chest.rotation.set(.135*run-.68*skid+.28*lost+.091*land-.076*cheer-.033*recoil*step,-(owl?.093:.194)*drive+.036*breath-.15*lean-.18*air+.092*flinch,.026*breath-(owl?.064:.082)*drive-.079*lean+.03*sway);
  head.rotation.set((idle?-.06:.03)+.024*breath+.022*swayWing-.13*air+.27*lost-.144*run+.083*win-.142*boost+.46*skid-.1*grab+.175*peek-.116*land-.09*cheer,(idle?.026+sin(t*1.53)*.067+(owl?.38:.13)*peek:lean*.21)+(owl?.044:.08)*lag,.054*sin(t*1.93)+.037*drive+.09*grab-(owl?.091:.16)*win+(owl?.157:-.083)*peek+.083*lean);
  const hat=head.costumeHat;
  if(hat){
   hat.position.y=(owl?.601:.526)+.016*step*(.5+.5*recoil)+.015*land+.027*ouch;
   hat.rotation.x=-.032-.038*air+.029*step*recoil-.051*boost;
   hat.rotation.z=-.036*lean+.039*flinch
  }
  backpack.rotation.x=.038*step*recoil-.055*land+.068*air-.074*grab;
  backpack.rotation.z=.039*lag+.034*lean*step;
  backpack.rotation.y=.033*drive;
  // Kiko apoya la mochila al deslizar. Las correas ceden con la presión.
  backpack.position.z=packDepth+(owl?.041:0)*skid;
  backpack.scale.z=packThickness*(1-(owl?.303:0)*skid);
  backpack.position.y=packHeight+.012*step*cos(phase*2+.51)+.023*cheer+.019*land;
  knot.rotation.set(.094*breath-.258*step*cos(phase*2-.62)-.43*boost+.33*land,.113*sin(t*4)+.31*lean+.115*lag,.14*air-.159*drop+.054*drive);
  if(jaw)jaw.scale.y=.886+.143*breath-.39*lost+.159*cheer+.12*grab-.243*peek+.071*step*recoil;
  if(!owl)head.relax(.137+.144*breath+.216*peek+.256*step-.113*cheer+.139*air);
  if(!owl)head.userData.moods.forEach((o,i)=>o.visible=i===(lost>.31?2:ouch>.51?1:0));
  // Los ojos anticipan la inclinación de la cabeza y se detienen en un punto.
  const blink=max(.065,1-1.38*pow(max(0,cos(.927+t*1.91+.417*sin(t*2.35))),147)-.86*ouch-.2*lost);
  const glance=idle?.047*Math.tanh(5*sin(1.18*t+.18))+.097*peek:.074*lean;
  for(const [i,eye] of eyes.entries()){
   eye.lid.visible=blink<.286;eye.visible=!eye.lid.visible;
   eye.scale.y=1;eye.open(clamp(blink+.059*air+.061*grab-.089*peek-.051*cheer-.04*boost));
   eye.gaze.rotation.y=glance;eye.gaze.rotation.x=.016*breath+.059*peek-.062*cheer;
   if(eye.brow){
    eye.brow.position.y=(owl?.462:.441)+.005*breath+.012*win+.012*grab-.009*lost+(i?.018:-.005)*peek;
    eye.brow.rotation.z=(i?-1:1)*(.168*lost+.094*ouch-.059*grab)
   }
  }
  for(let {s,u,f,palm} of arms){
   if(owl){
    const flap=.5+.5*sin(t*14.37+.252*sin(phase));
    u.rotation.set(.31*step+.38*boost+.179*drive*s+.22*air-.136*land,.09*s+.16*air*s-.106*lag,s*(.034+.043*breath+.181*step+.127*swayWing+.092*s*toe+.64*boost+air*(.97+.76*flap)+.42*drop+.46*grab+(.32*s+.168)*lean+.33*skid+.207*land+.25*peek+.94*win+.46*win*sin(13*t)+.65*ouch));
    f.rotation.set(.111*recoil*step+.087*lag*s-.196*air+.104*sin(t*3+s*.97)*(1-step),.088*s*flap*air,s*(.042+.159*step*cos(phase*2-1.023)-.055*s*drive+air*.53*sin(t*15-1.04)+win*.37*sin(13*t-1.13)-.196*skid));
   }else{
    if(idle){
     // Brazos apoyados en los bolsillos con el pulgar orientado hacia fuera.
     u.rotation.set(-.102,.016*s,s*(.653+.008*breath));
     f.rotation.set(-.041-.009*breath,.158*s,-1.551*s);
     palm.rotation.set(.74,.296*s,.093*s);palm.position.y=-.293;
     continue
    }
    palm.position.y=-.272;
    palm.rotation.set(-.157*drop-.192*air+.128*s*lag,.104*lag,s*(.073*step+.199*win-.233*air));
    u.rotation.set(-.097*run-.876*s*drive-.061*toe*s-.42*skid+.27*boost+.7*air*s-.23*grab+.32*lean*s-.17*land+.13*lost,.19*s+.081*drive,s*(.193+.031*breath+.134*step+.051*s*lag+air*.6+skid*.71+.92*ouch+.22*land+.19*s*lean+win*(2.11+.31*sin(t*11+.27*s))));
    f.rotation.set(-.45-.029*breath-.792*step+.252*s*lag-.076*toe*s-.45*air-.34*grab-.214*cheer,.12*s,-.14*s)
   }
  }
  for(let {a,b,s,shoe} of legs){
   let swing=s*cycle,fold=clamp(-s*cos(phase));
   const stride=(phase/TAU+(s>0?0:.5))%1;
   a.rotation.set(-.089+(-.28+.91*swing)*step-air*(s===1?1.21:.19)-skid*(s===1?1.175:1.46)+.15*boost-.73*lost,0,s*(idle?.085:.058));
   b.rotation.set(.134+step*(.34+1.04*fold)+air*(s===1?.76:1.14)+(s===1?.18:.97)*skid+.62*lost,0,0);
   if(!owl&&step>0){
    a.rotation.x=mix(a.rotation.x,cycleAt(hip,stride),step);
    b.rotation.x=mix(b.rotation.x,cycleAt(knee,stride),step)
   }
   a.rotation.x-=.31*land+.286*cheer*(s===1?1:0);
   b.rotation.x+=.634*land+.67*cheer*(s===1?1:.17);
   if(idle)a.rotation.z+=.046*sway;
   shoe.rotation.set(-.627*b.rotation.x-.502*a.rotation.x-.19*air+.135*step-.059*land+(owl?.083:.136)*s*toe, s*.11,.056*step*s*cos(phase))
  }
  if(hello>=0||greeting)welcome(hello,m.greetSide,breath,blink);
  greeting=hello>=0;
  if(lost<1&&win<1){
   const floor=footContact(),aim=.009+.008*step+(owl?.063:.045)*step*cycle*cycle;
   pivot.position.y+=clamp(aim-floor,-.149,.216)*(1-air)*(1-.61*skid)*(1-lost)*(1-win)
  }
 }
 return {root,pose,parts,skin:0}
}
