'use strict';
const brown=0x7b4026,tan=0xa06636,cream=0xffdfae;
// Cada pluma se parametriza en la dirección del raquis. Las secundarias
// siguen la curvatura del hombro y las remeras se abren desde el codo.
// Las bárbulas comparten una sola carta generada al construir el modelo.
function vaneShader(){
 const map=texture(112,256,c=>{
  const rand=seed(78149);
  const strip=c.createLinearGradient(0,0,112,0);
  for(const [x,a] of [[0,'#af856b'],[.07,'#e6c099'],[.33,'#fdf6e7'],[.48,'#edd4b7'],[.50,'#fff4d9'],[.535,'#e0c4a6'],[.66,'#faecd9'],[.94,'#e7ccae'],[1,'#aa7952']])strip.addColorStop(x,a);
  c.fillStyle=strip;c.fillRect(0,0,112,256);
  for(let s of sides)for(let i=0;i<93;i++){
   const y=23+i*2.91+rand()*2;
   c.beginPath();c.moveTo(56,y);c.quadraticCurveTo(56+s*26,y-9,56+s*61,y-22-rand()*22);
   c.lineWidth=.37+rand()*1.18;c.strokeStyle=i%3?'#633a222b':'#fffbeba6';c.stroke()
  }
  c.beginPath();c.moveTo(56,230);c.lineTo(56,24);c.strokeStyle='#f7e4c47d';c.lineWidth=1.87;c.stroke();
 });
 const mat=new T.MeshPhongMaterial({map,vertexColors:true,side:T.DoubleSide,shininess:16,specular:0x251713});
 mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float edge=1.-max(0.,dot(normal,normalize(vViewPosition)));
   outgoingLight+=vec3(.079,.042,.013)*edge*edge;
   #include <opaque_fragment>`)}
 return mat
}
const vaneMat=vaneShader();
function flock(p){
 const coords=[],tints=[],tex=[],tri=[],coarse=[];
 // Placa con alma central. Las plumas cortas se funden con el plumón.
 function add(a,b,n,width,thickness,colour,tip,curve=.04,long=false){
  const jCount=long?(mobileDevice?7:11):(mobileDevice?4:6),iCount=long?6:4;
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
  const d=v(dx,dy,dz).normalize();
  const across=v(...n).cross(d).normalize(),normal=d.clone().cross(across).normalize();
  const first=coords.length/3,rootColor=col(colour),tipColor=col(tip),tone=col(0);
  for(let j=0;j<jCount;j+=2)for(let i=0;i<iCount;i+=2){
   const k=first+j*(iCount+1)+i,r=min(2,iCount-i),h=min(2,jCount-j)*(iCount+1);
   coarse.push(k,k+r,k+h+r,k,k+h+r,k+h)
  }
  for(let j=0;j<=jCount;j++){
   const t=j/jCount,lift=thickness*pow(sin(t*PI),.52);
   const w=width*(.018+pow(sin(t*PI),long?.448:.51)*(.74+.498*t));
   for(let i=0;i<=iCount;i++){
    const q=i/iCount*2-1,side=w*q+curve*sin(t*PI),vane=lift*(1-.87*q*q+.21*(q===0?1:0))-.005*abs(q)*t;
    const t1=t-(long?.079:.12)*q*q*sin(t*PI);
    coords.push(a[0]+dx*t1+across.x*side+normal.x*vane,a[1]+dy*t1+across.y*side+normal.y*vane,a[2]+dz*t1+across.z*side+normal.z*vane);
    tone.copy(rootColor).lerp(tipColor,ease(clamp(t*1.34-.29))).multiplyScalar(((long?.58+.55*t:.867+.248*t))*(1-.14*q*q));
    tints.push(tone.r,tone.g,tone.b);tex.push(.5+q*.48,t);
    if(i&&j){const k=first+j*(iCount+1)+i;tri.push(k-iCount-2,k-1,k,k-iCount-2,k,k-iCount-1)}
   }
  }
 }
 // Penachos finos de la silueta. Cada fibra hereda la normal y el tono
 // de la superficie que le da origen. En carrera se conserva una de seis.
 const filaments=[];
 function edge(surface,count,salt,face){
  const attr=surface.geometry.attributes;
  const rand=seed(salt),N=v(),tone=col(0);
  for(let k=0;k<count;k++){
   const index=Math.floor(rand()*attr.position.count);
   const x=attr.position.getX(index),y=attr.position.getY(index),z=attr.position.getZ(index);
   const a=abs(x),side=x<0?-1:1;
   if(face&&(y>.492||y<.007||(z>0&&(a<.278||z>.385))))continue;
   if(!face&&(a<.111||y<-.402||y>.128))continue;
   N.fromBufferAttribute(attr.normal,index);
   const folio=coords.length/3,spread=rand()-.5;
   const dx=side*(face?.014:.009)+.013*spread,dy=-.013-.027*rand(),dz=face?-.022+.013*spread:-.009+.018*spread;
   const width=.003+.005*rand(),lift=.004+.012*rand();
   const ax=N.y*dz-N.z*dy,ay=N.z*dx-N.x*dz,az=N.x*dy-N.y*dx;
   const factor=width/max(.008,Math.hypot(ax,ay,az));
   const color=attr.color,glow=.85+.21*rand();
   tone.setRGB(color.getX(index),color.getY(index),color.getZ(index));
   for(let i=0;i<3;i++){
    const side=i===2?0:(i===1?1:-1)*factor,t=i===2?1:0;
    const at=t?lift:-.004,bright=glow*(t?1.425:1.14);
    coords.push(x+dx*t+ax*side+N.x*at,y+dy*t+ay*side+N.y*at,z+dz*t+az*side+N.z*at);
    tints.push(tone.r*bright,tone.g*bright,tone.b*bright);tex.push(.55+.37*(i===1?1:i===2?0:-1),t?.89:.38)
   }
   // Si N × d recorre el borde, d × (N × d) conserva la orientación.
   tri.push(folio,folio+2,folio+1);
   if(k%6===0)coarse.push(folio,folio+2,folio+1);
   filaments.push(folio,N.x,N.y,N.z)
  }
 }
 function finish(){
  const g=new T.BufferGeometry();g.setIndex(tri);
  for(const [key,buf,n] of [['position',coords,3],['color',tints,3],['uv',tex,2]])g.setAttribute(key,new T.Float32BufferAttribute(buf,n));
  g.computeVertexNormals();
  for(let j=0;j<filaments.length;j+=4)for(let k=0;k<3;k++){
   g.attributes.normal.setXYZ(filaments[j]+k,filaments[j+1],filaments[j+2],filaments[j+3])
  }
  const o=mesh(p,g,vaneMat);
  attachReduced(o,coarse);
  o.castShadow=false;o.receiveShadow=false;
  return o
 }
 return {add,finish,edge}
}

// Kiko V9 · disco de iris pintado en capas. El mapa queda horneado al
// construir la mascota, con fibras radiales, limbo y sombra de la visera.
function irisKiko(){
 return texture(384,384,c=>{
  const r=seed(782);
  c.translate(192,192);
  const m=c.createRadialGradient(0,0,0,0,0,192);
  for(const [at,k] of [[0,'#100c0a'],[.567,'#200f0b'],[.71,'#8b4608'],[.799,'#995305'],[.883,'#efa217'],[.967,'#5a310f'],[1,'#210c04']])m.addColorStop(at,k);
  c.fillStyle=m;c.fillRect(-192,-192,384,384);
  for(let i=0;i<520;i++){
   const x=107+r()*36,arc=(r()-.5)*14;
   c.beginPath();c.moveTo(x,0);c.quadraticCurveTo(x+18,arc,175+r()*11,arc*.68);
   c.strokeStyle=['#ffda614d','#64290342','#fff2986d','#17080147'][i%4];
   c.lineWidth=.61+1.82*r();c.stroke();c.rotate(TAU/520)
  }
  let core=c.createRadialGradient(0,-5,15,0,-5,142);
  core.addColorStop(0,'#08070a');core.addColorStop(.91,'#100b0b');core.addColorStop(.988,'#221208ed');core.addColorStop(1,'#33140800');
  c.fillStyle=core;c.fillRect(-145,-162,295,311);
  const sky=c.createLinearGradient(0,-192,0,192);
  for(const [at,k] of [[0,'#120805ed'],[.34,'#28160686'],[.65,'#6231010a'],[1,'#ffc54e23']])sky.addColorStop(at,k);
  c.fillStyle=sky;c.fillRect(-192,-192,384,384)
 })
}
// Continuidad entre la concavidad de la órbita y la curvatura de la córnea.
// Giro en su propia superficie para que el limbo jamás se despegue del ojo.
const owX=.211,owY=.246,owW=.161,owH=.164;
const owlDepth=(x,y)=>.524-.309*x-.023*y;
function kikoEye(p,s,disk){
 const g=group(p,s*owX,owY,0),gaze=group(g),closed=group(p,s*owX,owY,0);
 const adjust={value:new T.Vector4(0,0,1,s)};
 const mat=new T.MeshPhongMaterial({map:disk,specular:0x080808,shininess:12});
 mat.customProgramCacheKey=()=> 'irisKiko9';
 mat.onBeforeCompile=shader=>{
  shader.uniforms.kEye=adjust;
  shader.fragmentShader='uniform vec4 kEye;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 polar=vMapUv;
   float side=kEye.w;
   float r=length(polar);
   float rad2=polar.x*polar.x;
   float c=sqrt(max(.0001,1.-rad2));
   float aperture=kEye.z;
   float atLid=polar.y+.017-.097*rad2-.028*side*polar.x;
   float top=atLid-aperture*c-.056;
   float lower=atLid+.913*aperture*c+.023;
   vec2 eyeLine=kEye.xy;
   // Una refracción radial leve hace que el iris siga a la pupila en perfil.
   vec2 u=(polar-eyeLine)*vec2(1.039,1.);
   vec2 iris=u*(1.343+.112*dot(u,u));
   float radius=length(iris);
   vec3 pigment=texture2D(map,iris*.5+.5).rgb;
   // Sombra suave sobre la esclerótica y anillo de oclusión.
   vec3 ivory=mix(vec3(1.,.964,.891),vec3(.687,.445,.281),smoothstep(.612,1.053,r));
   float shade=smoothstep(.228,1.03,atLid)+.63*smoothstep(.77,1.04,r);
   float ao=1.-.52*min(1.,shade)-.16*smoothstep(-.19,.005,top);
   vec3 globe=mix(pigment,ivory,smoothstep(.978,1.018,radius))*max(.15,ao);
   float rim=1.-smoothstep(.018,.041,abs(radius-.999));
   globe*=1.-.52*rim;
   globe*=mix(vec3(.35,.31,.25),vec3(1.),smoothstep(-.39,.21,-atLid));
   // Reflejos en espacio de vista, con un gran brillo curvo y un rebote tenue.
   vec2 h=polar-vec2(.185,.229)-eyeLine*.4+normalize(vViewPosition).xy*.135;
   float spec=1.-smoothstep(.089,.127,length(h*vec2(1.,.91)));
   spec+=.89*(1.-smoothstep(.031,.054,length(h-vec2(.122,-.124))));
   vec2 world=polar+.16*normalize(vViewPosition).xy;
   float b=smoothstep(.12,.64,world.y+.3*world.x*world.x);
   float gl=1.-smoothstep(.028,.315,length(h));
   float base=1.-smoothstep(.0,.171,length(polar-eyeLine+vec2(.27,.377)));
   globe+=vec3(.056,.077,.122)*b*b*(1.-smoothstep(.47,.91,r));
   globe+=vec3(.17,.124,.086)*gl*gl+vec3(.068,.028,.003)*base*base;
   globe=mix(globe,vec3(1.8),min(1.,spec));
   // Dos párpados se deslizan entre sí. La pupila conserva su forma.
   vec3 lid=mix(vec3(.895,.666,.427),vec3(.405,.208,.103),.59*smoothstep(.14,.91,r));
   float upperLine=smoothstep(-.074,.001,top)*(1.-smoothstep(.058,.129,top));
   float corner=1.-smoothstep(.889,.969,r);
   globe=mix(globe,lid,max(smoothstep(.026,.097,top),1.-smoothstep(-.043,.0,lower)));
   float arch=mix(.984,.774,smoothstep(-.742,.891,polar.y));
   globe=mix(globe,vec3(.029,.012,.004),max(upperLine,smoothstep(arch,arch+.052,r)));
   globe*=.99-.19*(1.-smoothstep(0.,.064,abs(lower)))*corner;
   diffuseColor.rgb=globe;
  `)
 };
 const h=mobileDevice?52:72;
 const dom=grid(h,16,(u,t)=>{
  const x=owW*t*cos(TAU*u),y=-owH*t*sin(TAU*u);
  return [x,y,owlDepth(x*s,y)+.036-.043*t*t-.015*t*t*t*t]
 },(u,t)=>[t*cos(TAU*u),-t*sin(TAU*u)]);
 const lens=mesh(g,dom,mat);
 lens.castShadow=lens.receiveShadow=false;
 let opening=1;
 g.open=aperture=>opening=aperture;
 lens.onBeforeRender=()=>{
  adjust.value.set(-s*.126+.74*gaze.rotation.y,-.095-.674*gaze.rotation.x,opening,s)
 };
 // Párpados en arco que se apoyan sobre el disco al sonreír. La línea
 // de contacto se afina hacia ambos extremos, manteniendo la pestaña.
 const fold=Array.from({length:17},(_,i)=>{
  const u=i/8-1,x=.139*u,y=.035-.067*u*u;
  return [x,y,owlDepth(x*s,y)-.019*((x/owW)**2+(y/owH)**2)+.007]
 });
 const lash=t=>.001+.014*sin(PI*t)**.74;
 const wink=strand(closed,0x37170b,fold,lash,lash,22,8);
 wink.castShadow=wink.receiveShadow=false;
 closed.visible=false;g.lid=closed;g.gaze=gaze;
 return g
}

// Carta direccional de plumón. El vector del pincel se evalúa a partir
// del espacio UV de la pluma. Creamos mechones con una fibra fina al final.
// Los lotes pequeños conservan la transparencia al superponer plumón.
function softDown(mask){
 const w=mobileDevice?1280:1536,h=mask?512:584,map=texture(w,h,c=>{
  const rand=seed(mask?13558:892);
  c.fillStyle='#ededed';c.fillRect(0,0,w,h);c.lineCap='round';
  for(let k=0;k<3;k++)for(let j=0;j<(mobileDevice?46:102);j++){
   c.beginPath();
   const cols=k===2?['#fffafb9a','#42210530']:k?['#fffbf565','#4a260d23']:['#fff7df55','#7c4a281d'];
   for(let i=0;i<92;i++){
    const u=rand(),v=rand(),x=w*u,y=h*(1-v),a=TAU*(u-.5),s=Math.sign(a),z=abs(a-.327*sin(a));
    const spin=.16*sin(7*a+9*v)+.071*sin(31*a+39*v)+.07*rand();
    let dx=spin,dy=1;
    if(mask){
     const near=ease(clamp((1.324-z)/.57));
     const vertical=v-.444;
     dx+=near*s*(z-.346)*1.72;
     dy=mix(1,-vertical*2.71,near)+clamp((.32-z)*4)*.54
    }else dx+=.45*sin(a)*sin(PI*v);
    const length=(.47+.67*rand())*[52,36,19][k]/max(.24,Math.hypot(dx,dy));
    dx=dx*length+rand()*3.66-1.83;dy=dy*length+rand()*3.38-1.69;
    c.moveTo(x,y);
    c.quadraticCurveTo(x+.58*dx+1.8,y+.48*dy,x+dx,y+dy)
   }
   c.strokeStyle=cols[j%2];c.lineWidth=[3.84,1.39,.75][k]*(.71+rand()*.54);c.stroke()
  }
 });
 const mat=new T.MeshPhongMaterial({map,vertexColors:true,shininess:12,specular:0x160d08});
 if(!mobileDevice){mat.bumpMap=map;mat.bumpScale=.00142}
 mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
  float side=1.-max(0.,dot(normal,normalize(vViewPosition)));
  vec3 downEdge=mix(vec3(.093,.043,.012),vec3(.492,.324,.149),smoothstep(-.66,.83,normal.y-normal.x*.64));
  outgoingLight+=downEdge*side*side;
  #include <opaque_fragment>`)};
 return mat
}
function kikoDownBody(chest){
 const shape=[[-.382,.035,.049],[-.349,.228,.216],[-.267,.374,.357],[-.113,.477,.458],[.083,.536,.493],[.309,.545,.494],[.5,.505,.447],[.652,.393,.376],[.796,.04,.035]];
 const nx=mobileDevice?60:90,ny=mobileDevice?42:60;
 const torso=grid(nx,ny,(u,t)=>{
  const y=mix(-.382,.796,t),[w,d]=profile(shape,y),a=(u-.5)*TAU;
  const seam=.5+.5*cos(21*a+1.83*sin(31*t+2.59*a));
  // Vientre redondo, hileras cortas en la pechera y estrías de la grupa.
  const relief=.0036*cos(16*PI*t+1.69*seam)*(.5+seam*.5)*sin(PI*t);
  return [(w+relief)*sin(a),y,(d+relief)*cos(a)]
 });
 const pattern=painted(torso,(x,y,z)=>{
  const front=ease(clamp((z+.061)/.353)), center=ease(clamp(2.291-4.01*abs(x)));
  const field=(y+.246)*7.57,row=Math.floor(field),d=(x+.06*row)*7.61,mid=d-Math.round(d);
  const crescent=bell(mid/.294,(field-row-.53-1.65*mid*mid)/.19)*front*center;
  const lower=bell(x/.23,(y+.176)/.234);
  return col(0x482617).lerp(col(0x8d5629),.83*front)
    .lerp(col(0xffe5ae),front*center*(1-.19*abs(y)))
    .lerp(col(0xfff2d9),.56*front*(lower+bell((x-.092)/.253,(y-.098)/.121)))
    .lerp(col(0xa6642d),.48*crescent).lerp(col(0x713414),.67*ease(clamp((-y-.131)*4.2)))
    .lerp(col(0x602f17),.764*ease(clamp((y-.139-abs(x)*.423)*9.2)))
 });
 const body=portraitMesh(chest,pattern,softDown(false),nx,ny);
 body.name='Pechera y plumón';
 return body
}
function kikoFace(head){
 // Perfil desde el mentón a la frente. Los discos faciales se construyen
 // en la superficie base e incluyen su transición al hueso supraocular.
 const shape=[[-.248,.069,.051],[-.21,.256,.252],[-.131,.412,.385],[-.05,.514,.457],[.057,.593,.497],[.154,.618,.513],[.279,.613,.52],[.424,.567,.493],[.56,.496,.441],[.678,.39,.309],[.736,.027,.025]];
 const nx=mobileDevice?99:132,ny=mobileDevice?60:87;
 function point(a,y,delta=0){
  const flank=ease(clamp((abs(a)-.886)*2.4));
  const roll=.5+.5*cos(26*a+1.21*sin(19*y+1.61*a));
  delta+=flank*.0081*roll*sin(48*y-1.71*roll);
  const [w,d]=profile(shape,y);
  const x=w*sin(a),b=abs(x),front=max(0,cos(a));
  const q=b-owX,t=y-owY,ring=sqrt((q/owW)**2+(t/owH)**2);
  // Los discos nacen en una sola almohadilla que envuelve el puente y las
  // mejillas. La córnea enlaza con un pliegue superior y un borde inferior
  // que pierde altura suavemente al llegar al carrillo.
  const pillow=.028*bell((b-.255)/.284,(y-.262)/.238)
    +.048*bell(b/.185,(y-.072)/.193)
    +.035*bell((b-.292)/.209,(y-.101)/.138)
    +.043*bell((b-.239)/.216,(y-.432)/.131);
  const ridge=.012*bell((ring-1.056)/.207,(t-.164)/.105);
  const orbital=owlDepth(q,t)-.019*ring*ring+ridge;
  const seal=ease(clamp((1.638-ring)/.716));
  const depth=mix(d*cos(a)+pillow*front,orbital,ease(clamp(front*3))*seal);
  return [x+delta*sin(a),y,depth+delta*cos(a)]
 }
 function color(x,y,z){
  const a=abs(x),dx=(a-.232)/.294,dy=(y-.186)/.294,mask=1-dx*dx-dy*dy;
  const bridge=.314-y-.065*bell(a/.098,0),back=ease(clamp((z+.04)*3.61));
  const q=(a-owX)/owW,v=(y-owY)/owH,r=sqrt(q*q+v*v);
  const border=clamp(max(.51+mask*2.04,.43+bridge*2.27)*back*ease(clamp((.59-a)*6.09)));
  const dark=ease(clamp(.63-abs(mask)*1.56))*ease(clamp((y-.183)*3.77))*back;
  // Sombra junto al pico, bajo la visera y en el límite de los dos discos.
  const tone=col(0x492817).lerp(col(0x7e4523),.42+clamp(y)*.29)
     .lerp(col(0x49230e),.79*dark).lerp(col(0xc28748),.843*ease(clamp(border*1.409)))
     .lerp(col(0xfff4dc),ease(border))
     .lerp(col(0xfec97a),.32*back*bell((a-.33)/.144,(y-.112)/.076))
     .lerp(col(0x36190a),.345*back*ease(clamp((1.234-r)*3.43))*(.23+.77*ease(clamp((v-.33)*1.23))))
     .lerp(col(0x74411d),.701*back*bell(a/.092,(y-.487)/.137))
     .lerp(col(0x844821),.365*back*bell(a/.073,(y-.174)/.113))
     .lerp(col(0x49210d),.752*ease(clamp((y-.475)/.126))+.73*ease(clamp((-y-.058)/.156)));
  return tone
 }
 const face=grid(nx,ny,(u,t)=>point(TAU*(u-.5)-.327*sin(TAU*(u-.5)),mix(-.248,.736,t)));
 const portrait=portraitMesh(head,painted(face,color),softDown(true),nx,ny);
 portrait.name='Discos faciales';portrait.receiveShadow=false;
 return {point,portrait}
}

function kikoCheeks(head,point,s,feathers,r){
 // En las sienes se mezclan dos familias de plumas. La primera continúa
 // la silueta; la segunda remata el disco de plumas cortas más claras.
 for(let i=0;i<5;i++)for(let j=0;j<6;j++){
  const k=(j+.427*(i%2)+r()*.211)/6;
  const a=s*(1.136+k*1.152),y=.49-.074*i+.027*r();
  const end=a+s*(.181+.078*r()),cut=.152+.048*r();
  feathers.add(point(a,y,-.041),point(end,y-cut,.011+.019*r()),[sin(a),-.086,cos(a)],
     .047+.019*r(),.027,0x6b3b1b,[0x8a5024,0x84502c,0x763e15][j%3],-.009*s)
 }
 for(let i=0;i<23;i++){
  const t=i/22,a=s*(.874+.072*sin(PI*t)),y=.466-.374*t+.017*r();
  feathers.add(point(a,y,-.038),point(a+s*(.291+.113*r()),y-.07-.025*r(),.004+.006*r()),[sin(a),0,cos(a)],
    .036+.009*r(),.016,0xa7703a,i%3?0x77421f:0x81512d,.005*s)
 }
 // Las plumas auriculares salen desde la unión de la sien con la gorra.
 // La primera conserva el arco que utiliza la pinza durante el regaño.
 for(let i=0;i<5;i++){
  const t=i/6;
  strand(head,[0x8d4d28,0x693619,0xb5783b][i%3],
    [[s*.401,.463,.193-i*.055],[s*(.525+.033*t),.513-t*.044,.134-i*.041],[s*(.611+.022*sin(t*5)),.609-.143*t,.114-i*.042]],
    q=>.038*(1-q*q)+.001,q=>.049*(1-q*q)+.001,12,7)
 }
 // Recorrido horizontal que se curva en la punta.
 for(let i=0;i<7;i++){
  const t=i/6,z=.089-.039*i;
  const fan=[[s*.426,.444-.015*t,z],[s*.551,.488-.077*t,z+.013],[s*(.62+.014*t),.524-.092*t,z-.01],[s*(.692-.064*t),.624-.223*t,z-.035]];
  strand(head,[0x8c5732,0x583216,0x6d3c21,0x995d30][i%4],fan,
   q=>.003+.037*pow(sin(PI*q),.87),q=>.002+.023*pow(sin(PI*q),.77),13,7)
 }
}
// El arco sigue el disco superior. Los pelos del canto se elevan por
// separado al ocultarse y reaparecer bajo la visera.
function kikoBrow(features,s,point){
 // El giro ocurre en la tangente del arco frontal. Al levantar el extremo
 // interior en el gesto de duda, la ceja aún descansa sobre el plumón.
 const tilt=-.41,h=.462,depth=.454;
 const rail=group(features,0,h*(1-cos(tilt)),depth-h*sin(tilt));
 rail.rotation.x=tilt;
 const g=group(rail,s*owX,h,0);
 const path=Array.from({length:15},(_,i)=>{
  const t=i/14,a=.126+.642*t,y=.431+.045*sin(t*PI)-.024*t;
  const [x,,z]=point(s*a,y),dy=y-h,dz=z+.003-depth;
  return [x,dy*cos(tilt)+dz*sin(tilt),dz*cos(tilt)-dy*sin(tilt)]
 });
 strand(g,0x623112,path.map(([x,y,z])=>[x-s*owX,y,z]),t=>.001+.014*sin(t*PI),t=>.001+.013*sin(t*PI),23,9);
 for(let k=0;k<11;k++){
  const seg=path.slice(k,k+4).map(([x,y,z],j)=>[x-s*owX,y+.003+.002*j,z+.004]);
  strand(g,k%2?0x724421:0x653012,seg,t=>.001+.006*(1-t*t),t=>.001+.006*(1-t*t),5,5)
 }
 batch(g);return g
}

function kikoBeak(features){
 // La comisura y el nacimiento del pico comparten una bisagra. La mandíbula
 // baja, se estrecha o se recoge por debajo de la punta según la expresión.
 const top=group(features,0,.091,.54),jaw=group(top);jaw.name='jaw';
 const horn=new T.MeshPhongMaterial({vertexColors:true,shininess:34,specular:0x33271b,side:T.DoubleSide});
 const upper=polish(top,[
  [-.043,.008,.009,.131],[-.031,.025,.023,.12],[-.01,.056,.049,.093],
  [.012,.103,.07,.056],[.019,.117,.074,.05],[.029,.105,.08,.045],
  [.049,.078,.086,.036],[.089,.055,.074,.011],[.113,.033,.054,-.004],[.124,.005,.037,-.013]
 ],44,35);
 const vtx=upper.attributes.position;
 for(let i=0;i<vtx.count;i++){
  const x=vtx.getX(i),b=abs(x),y=vtx.getY(i);
  vtx.setY(i,y+.012*(b/.12)**2);
  vtx.setZ(i,vtx.getZ(i)+.006*bell(b/.034,(y-.026)/.061)*ease(clamp(vtx.getZ(i)*12)))
 }
 upper.computeVertexNormals();
 painted(upper,(x,y,z)=>{
  const a=abs(x),q=bell((a-.037)/.009,(y-.064)/.013);
  return col(0x211710).lerp(col(0x4a382b),.81*ease(clamp((y+.015)*17)))
     .lerp(col(0x5a4732),.313*bell(a/.016,(y-.056)/.044))
     .lerp(col(0x130b07),q*ease(clamp(z*17)))
 });
 const mouth=polish(top,[
  [-.101,.005,.005,.058],[-.095,.027,.022,.059],[-.079,.046,.041,.051],
  [-.053,.064,.058,.041],[-.021,.08,.066,.031],[.006,.101,.06,.024],
  [.018,.11,.057,.014],[.025,.071,.049,.009]
 ],40,30);
 const m=mouth.attributes.position;
 for(let i=0;i<m.count;i++){
  const x=m.getX(i),y=m.getY(i),z=m.getZ(i);
  m.setY(i,y+.011*(x/.116)**2);
  m.setZ(i,z-.013*bell(x/.062,(y+.021)/.063)*ease(clamp(z*20)))
 }
 mouth.computeVertexNormals();
 painted(mouth,(x,y,z)=>{
  const a=abs(x),mask=ease(clamp((y+.096)*117))*ease(clamp((.077-a)*48))*ease(clamp((z-.014)*16));
  return col(0x392619).lerp(col(0x220904),mask)
   .lerp(col(0x783420),.522*mask*bell(x/.056,(y+.066)/.024))
   .lerp(col(0xb83724),ease(clamp(.51+(.027-a)*43))*mask*ease(clamp(.53-(y+.065-.004*cos(x*97))*69)))
   .lerp(col(0xff8964),.53*mask*bell((x-.019)/.016,(y+.074)/.011))
 });
 // Los tres destinos se esculpen una vez. El mezclador usa la apertura
 // continua del gesto de V9, incluidas las cinemáticas y los saludos.
 for(const g of [upper,mouth]){
  const roof=g===upper;
  const positions=[],normals=[];
  for(const state of ['duda','risa','asombro']){
   const target=g.clone(),v=target.attributes.position;
   for(let i=0;i<v.count;i++){
    const x=v.getX(i),y=v.getY(i),z=v.getZ(i),edge=(x/.116)**2;
    if(state==='duda'){
     if(roof)v.setXYZ(i,.89*x,y-.057*edge,z-.009);
     else v.setXYZ(i,.74*x,.287*y+.001-.025*edge,z-.027);
    }else if(state==='risa'){
     if(roof)v.setXYZ(i,x*1.051,y+.01*edge+.005,z);
     else v.setXYZ(i,x*1.087,y*1.372+.009*edge,z-.002);
    }else{
     if(roof)v.setXYZ(i,.617*x,y-.018*edge,z+.009);
     else v.setXYZ(i,x*(1.019-.44*ease(clamp((y+.056)*13))),y*1.454-.014,z+.003)
    }
   }
   target.computeVertexNormals();positions.push(v);normals.push(target.attributes.normal)
  }
  g.morphAttributes.position=positions;g.morphAttributes.normal=normals;
  const plate=mesh(top,g,roof?horn:velvet);
  plate.onBeforeRender=()=>{
   const d=jaw.scale.y,blend=plate.morphTargetInfluences;
   blend[0]=ease(clamp((.864-d)/.34));
   blend[2]=ease(clamp((d-1.393)/.128));
   blend[1]=(1-blend[2])*ease(clamp((d-.877)/.324))
  }
 }
}
// El relieve del hombro está resuelto en una única superficie cerrada.
// La dirección de las filas cambia al doblarse el ala bajo la articulación.
function flightPlumes(wing,f,s,r,mat){
 const fringe=flock(f),cover=flock(wing);
 const browns=[0x54321f,0x64401e,0x52311f,0x754023];
 const golds=[0x81502c,0x794d28,0x795029,0x754527];
 const shape=[
  [-.507,.006,.012,-.099],[-.448,.083,.12,-.074],[-.372,.132,.194,-.054],
  [-.266,.166,.236,-.034],[-.115,.18,.271,-.014],[.034,.155,.24,.008],
  [.12,.102,.145,-.002],[.151,.008,.011,-.024]
 ];
 const spans=mobileDevice?42:60,rows=mobileDevice?30:45,c=[];
 const wingForm=grid(spans,rows,(u,t)=>{
  const a=(u-.5)*TAU,y=mix(-.507,.151,t),[x,z,offset]=profile(shape,y);
  const side=sin(a)*s,rad=cos(a),reach=ease(clamp(side+.259));
  const strike=13*a+sin(13*y+rad)*1.636+5.4*y;
  const crest=.5+.5*cos(strike);
  const fold=.5+.5*cos(8*PI*t-2.21*crest-.61*rad);
  const down=(.011*fold+.006*crest-.005)*sin(PI*t);
  const occlusion=.54+.46*reach-.27*abs(rad)*(.5+.5*rad);
  const tone=col(0x412213).lerp(col(0x855333),.27+.71*t)
    .lerp(col(0x9f693a),.47*crest*fold).multiplyScalar(occlusion*(.86+.18*fold));
  c.push(tone.r,tone.g,tone.b);
  return [sin(a)*(x+down+.048*reach*pow(sin(PI*t),.721)),y,offset+rad*(z+down)+.038*sin(PI*t)]
 });
 wingForm.setAttribute('color',new T.Float32BufferAttribute(c,3));
 const shoulder=portraitMesh(wing,wingForm,mat,spans,rows);shoulder.name='Cobertoras';
 // Remeras largas, de anchura y curvatura diferentes. La pluma central
 // pasa por el punto de agarre de la bicicleta en el segundo segmento.
 for(let j=0;j<9;j++){
  const k=(j-4)*.25,z=.279*k;
  const tip=[s*(.04+.043*k*k),-.423+.133*k*k+.036*k,z-.074+.007*k];
  const o=j%4;
  fringe.add([s*(.034+.059*abs(k)),.143,z*.496],tip,[s,0,.889*k],.072,.059+.019*abs(k),browns[o],j%3?0x52311b:0x5a331d,-.016*s,true)
 }
 // Hilera de plumas medianas que cierra la transición al codo.
 // El borde se solapa sin levantar escamas rígidas.
 for(let i=0;i<3;i++){
  const n=i?9:7;
  for(let j=0;j<n;j++){
   const k=(j/(n-1)-.5)*2+(i%2?.048:-.039),a=k*1.64;
   const x=s*cos(a),z=sin(a),edge=abs(k);
   const y=.077-.108*i+.022*r(),bottom=y-.248-.061*i+.089*edge*edge;
   const [wr,dr,zr]=profile(shape,y),[wt,dt,zt]=profile(shape,bottom);
   const root=[x*(wr+.01),y,zr+z*dr*.86+.028];
   const tip=[x*(wt+.073),bottom,zt+z*(dt+.021)-.013];
   cover.add(root,tip,[x,.03,z],.077-.013*edge,.036-.013*edge,
    browns[(i+j)%4],golds[(i*9+j)%4],.003*s)
  }
 }
 cover.edge(shoulder,mobileDevice?437:1188,s+772,false);
 const secondary=cover.finish();secondary.name='Secundarias';
 const primary=fringe.finish();primary.name='Remeras';
 return primary
}
function owletPaws(p,s,mat){
 const a=group(p,s*.225,-.217,0),b=group(a,0,-.152,0),shoe=group(b,0,-.083,0);
 const leg=polish(a,[[-.19,.015,.029,-.018],[-.155,.09,.091,-.014],[-.093,.135,.127,-.009],[-.031,.148,.155,0],[.049,.134,.14,0],[.107,.021,.02,0]],24,14);
 mesh(a,painted(leg,(x,y,z)=>col(0x6d3613).lerp(col(0xa4612d),.83*ease(clamp(z*10)))),mat);
 const heel=polish(b,[[-.088,.047,.044,.007],[-.063,.069,.06,.009],[-.033,.061,.062,0],[.023,.066,.065,-.014],[.058,.039,.029,-.017]],18,10);
 mesh(b,heel,0xc57223);batch(b);
 const arch=polish(shoe,[[-.048,.027,.025,.011],[-.037,.102,.086,.024],[-.01,.126,.109,.018],[.023,.106,.111,.008],[.051,.08,.089,-.003],[.077,.054,.056,-.013],[.094,.027,.029,-.011]],24,17);
 mesh(shoe,arch,0xe8932a);
 const claw=0x3c2416;
 strand(shoe,0xd88733,[[0,.018,.008],[s*.006,.004,-.073],[s*.026,-.004,-.139]],
   t=>.045-.021*t+.006*sin(t*PI*3),t=>.038-.012*t,13,8);
 strand(shoe,claw,[[s*.018,.008,-.109],[s*.031,.003,-.147],[s*.029,-.035,-.173]],
   t=>.025*(1-t*t)+.002,t=>.02*(1-t*t)+.002,9,7);
 // Dedos con primeros nudillos abombados y pliegues que llegan a la garra.
 for(let j=-1;j<=1;j++){
  const d=abs(j),w=.211-.029*d;
  const phalanx=t=>.051-.016*t*t+.003*sin(t*PI*4)+.001*sin(t*PI*9);
  strand(shoe,0xe8962d,[[j*.052,.017,.014],[j*.072,.039,.077],[j*.091,.019,w-.059],[j*.103,-.013,w]],
   t=>phalanx(t)*(1-.092*d),t=>phalanx(t)*.915,17,10);
  strand(shoe,claw,[[j*.101,.002,w-.021],[j*.107,.002,w+.009],[j*.109,-.017,w+.035],[j*.112,-.043,w+.043]],
   t=>.027*(1-pow(t,1.54))+.001,t=>.025*(1-t*t)+.001,11,8)
 }
 const feet=batch(shoe);feet.name='Tarsos y garras';
 const {position,color,normal}=feet.geometry.attributes;
 for(let i=0;i<position.count;i++){
  const y=position.getY(i),x=position.getX(i),z=position.getZ(i),n=normal.getY(i);
  const glow=ease(clamp((y+.032)*14))*.65+.35*ease(clamp(n));
  const crease=.5+.5*sin(169*z+23*abs(x));
  const tone=color.getX(i)<.12?
    col(0x28120b).lerp(col(0x79604a),glow*glow*.57):
    col(0x914115).lerp(col(0xf5aa3b),glow).multiplyScalar(.86+.14*crease);
  color.setXYZ(i,tone.r,tone.g,tone.b)
 }
 feet.material=velvet;
 return {a,b,shoe,s}
}
function owlModel(p){
 const chest=group(p),head=group(chest,0,.713,.017),features=group(head),eyes=[],arms=[],legs=[],r=seed(7921);
 const body=kikoDownBody(chest),{point,portrait}=kikoFace(head);
 const disk=irisKiko(),feathers=flock(head),cheekRand=seed(682);
 head.detail=show=>{features.visible=show;portrait.detail(show);body.detail(show)};

 for(let s of sides){
  kikoCheeks(head,point,s,feathers,cheekRand);
  const e=kikoEye(features,s,disk);eyes.push(e);e.brow=kikoBrow(features,s,point);
  line(chest,black,[[.456*s,.626,.206],[.505*s,.429,.263],[.508*s,.247,.228],[.495*s,.101,-.151]],.046);
  buckle(chest,.509*s,.318,.309,.087).rotation.y=.35*s;

  const wing=group(chest,s*.481,.489,-.044),f=group(wing,0,-.31,0);
  const primary=flightPlumes(wing,f,s,r,body.material);
  arms.push({u:wing,f,s,primary});
  legs.push(owletPaws(p,s,body.material))
 }

 feathers.edge(portrait,mobileDevice?1670:4580,91725,true);
 feathers.finish();
 kikoBeak(features);
 cap(head,true);scarf(chest,true);pack(chest,true);batch(head);batch(chest);
 return {chest,head,eyes,arms,legs}
}
// La zancada mezcla reloj y distancia. A gran velocidad se alarga el
// paso sin acelerar el braceo al ritmo de las ruedas o del turbo.
// Los dos relojes son de simulación, nunca del refresco de pantalla.
function strideAngle(s){return 9.35*s.time+.238*s.d}
// Muestras del talón, la carga, el impulso y el vuelo libre. Se interpolan
// los ángulos absolutos de la planta para evitar la deriva de la pantorrilla.
const hip=[-.43,.024,.471,.293,-.393,-1.124,-1.237,-.878];
const knee=[.49,.35,.838,1.61,1.927,1.591,1.083,.523];
const ankle=[-.046,.148,.947,1.381,1.057,.286,-.142,-.183];
// El apoyo del búho es más corto. La garra gira una vez que el talón
// deja el suelo. Su reloj de carrera coincide con el del corredor.
const owHip=[-.424,.067,.599,.352,-.333,-1.13,-1.274,-.873];
const owKnee=[.414,.345,.571,1.293,1.411,1.269,.937,.483];
const owAnkle=[-.138,-.08,.238,.676,.431,.102,-.172,-.224];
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
  const joy=cue(t,.556,.924,1.461,2.157),settle=cue(t,1.804,2.171,2.276,2.736);
  if(!smile){if(open)open(0,0);return}
  const sign=owl&&side===-1?-1:1;
  chest.rotation.x+=.078*nod-.043*lift+.053*wink;
  chest.rotation.z-=sign*(.014*lift+.019*beat+.033*later);
  chest.rotation.y-=sign*.078*lift;
  head.rotation.x+=.134*nod-.052*notice+.037*beat-.034*later;
  head.rotation.y+=sign*(.081*notice+.049*lift+.046*later+.054*joy-.096*settle);
  head.rotation.z+=sign*((owl?.205:.135)*notice+.036*sweep-(owl?.271:.157)*later);
  chest.rotation.z+=sign*.033*settle;
  head.rotation.x+=.041*settle-.036*joy;
  if(jaw)jaw.scale.y+=.221*smile+.091*beat-.089*nod+.113*wink+.109*joy;
  if(!owl)head.relax((.137+.144*breath)*(1-smile));
  for(let i=0;i<2;i++){
   const eye=eyes[i],sideBlink=wink*(i?1:.123),aperture=mix(blink,1,smile)-sideBlink;
   eye.visible=aperture>=.286;eye.lid.visible=!eye.visible;
   eye.open(clamp(aperture-.049*smile+.037*nod-.052*joy));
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
     arms[i].primary.scale.z+=.166*fan+.063*sweep;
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
   palm.position.y+=.022*lift+.005*beat;
   wrist.setFromEuler(turn.set(.273+.061*beat,1.527+.075*sweep,.039+.355*sweep,'ZXY'));
   palm.quaternion.slerp(wrist,lift);palm.rotateX(-.087*beat+.066*settle);
   open(fan,.5*arc*(1+beat));
   arms[0].u.rotation.z-=.031*lift+.04*wink
  }
 }
}
function makeActor(parent,id){
 const root=group(parent),pivot=group(root),owl=!!id,parts=owl?owlModel(pivot):boy(pivot);
 const {head,chest,arms,legs,eyes}=parts;
 const knot=chest.getObjectByName('knot'),jaw=head.getObjectByName('jaw');
 const welcome=welcomePose(parts,owl,jaw);
 let greeting=false,lastRear=false;
 const details=[];
 pivot.traverse(o=>{if(o.isMesh&&o.detail)details.push(o.detail)});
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
 // La anchura de apoyo cambia entre talón y punta. La garra posterior
 // solo toca al girar el tobillo y los dos dedos externos acaban antes.
 const sole=owl?[[-.172,-.037,.031],[.014,-.048,.045],[.175,-.046,.104],[.231,-.046,.112],[.258,-.046,.013]]
               :[[-.132,-.129,.069],[-.085,-.134,.075],[.139,-.136,.076],[.195,-.131,.078],[.247,-.111,.071]];
 function footContact(){
  let floor=Infinity;pivot.updateMatrix();
  for(const {a,b,shoe} of legs){
   a.updateMatrix();b.updateMatrix();shoe.updateMatrix();
   const e=foot.copy(pivot.matrix).multiply(a.matrix).multiply(b.matrix).multiply(shoe.matrix).elements;
   for(const [z,y,w] of sole)floor=min(floor,e[9]*z+e[5]*y+e[13]-abs(e[1])*w)
  }
  return floor
 }
 function pose(t,phase,m){
  const rear=m.land!==undefined&&!m.idle&&!m.loss&&!m.win&&cos(root.rotation.y)<-.73;
  if(rear!==lastRear){head.detail(!rear);for(const fn of details)fn(!rear);lastRear=rear}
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
  // Anticipar la mirada al derrapar, abrir hombros en la caída y llevar
  // el peso al pie de apoyo. Los accesorios conservan su propio retardo.
  const push=clamp(air-drop),brace=clamp(drop+.64*land);
  const plant=step*sin(phase+.387),heel=step*cos(phase*2+.394);
  const twist=lean*(1-skid),flail=clamp(ouch)*sin(15.2*t);
  const rest=idle?.46*sin(1.395*t+.245)+.35*sin(.519*t):0;
  let bob=step*cycle*cycle*(owl?.113:.086)+.007*breath+.035*grab+(owl?.253:.16)*cheer-land*(owl?.068:.039);
  pivot.position.y=(owl?.532:.907)+bob-(owl?.136:.619)*skid-.31*lost-(owl?.009:.064)*step;
  pivot.position.x=(owl?.025:.036)*sway+(owl?.041:.027)*lag+.028*flinch;
  pivot.scale.y=1-(owl?.35:.24)*skid-.11*lost-.035*land+.019*cheer;
  pivot.rotation.set(.096*run+.18*boost+.16*start-.071*drop-.24*ouch-.457*lost-.42*skid,lean*.16+(owl?.062:.094)*cycle*step,-.21*lean+.199*ouch-.45*lost+.028*sway-.085*cheer+.063*flinch+.038*cycle*step);
  chest.rotation.set(.135*run-.68*skid+.28*lost+.091*land-.076*cheer-.033*recoil*step,-(owl?.093:.194)*drive+.036*breath-.15*lean-.18*air+.092*flinch,.026*breath-(owl?.064:.082)*drive-.079*lean+.03*sway);
  head.rotation.set((idle?-.06:.03)+.024*breath+.022*swayWing-.13*air+.27*lost-.144*run+.083*win-.142*boost+.46*skid-.1*grab+.175*peek-.116*land-.09*cheer,(idle?.026+sin(t*1.53)*.067+(owl?.38:.13)*peek:lean*.21)+(owl?.044:.08)*lag,.054*sin(t*1.93)+.037*drive+.09*grab-(owl?.091:.16)*win+(owl?.157:-.083)*peek+.083*lean);
  pivot.position.x+=(owl?.018:.012)*plant+.016*rest;
  pivot.rotation.z+=.016*rest-.045*twist+.031*flail;
  chest.rotation.x+=.064*push+.068*brace-.034*heel+.035*flail;
  chest.rotation.y+=.046*plant+.082*rest+.072*twist-.11*drop;
  head.rotation.x+=.057*drop-.039*push+.036*heel+.061*ouch;
  head.rotation.z-=.029*plant+.045*twist+.019*rest;
  head.rotation.y+=.038*plant+.097*twist-.047*rest;
  // Acentos visuales de absorción y recuperación. La cabeza compensa
  // el balanceo al apoyar y se adelanta durante un cambio de carril.
  const bounce=step*cos(2*phase-1.029),flick=step*sin(phase-1.183);
  const focus=idle?peek:0;
  head.rotation.x-=(owl?.038:.031)*bounce+.029*brace;
  head.rotation.z+=.042*push-.032*drop-.047*flail;
  head.rotation.y-=.063*focus+.029*flick;
  chest.rotation.x+=.029*bounce-.062*flail;
  chest.rotation.z+=.027*flick+.019*brace;
  const hat=head.costumeHat;
  if(hat){
   hat.position.y=(owl?.601:.526)+.016*step*(.5+.5*recoil)+.015*land+.027*ouch;
   hat.rotation.x=-.032-.038*air+.029*step*recoil-.051*boost;
   hat.rotation.z=-.036*lean+.039*flinch
  }
  backpack.rotation.x=.038*step*recoil-.055*land+.068*air-.074*grab;
  backpack.rotation.z=.039*lag+.034*lean*step+.018*flick-.027*push;
  backpack.rotation.y=PI+.033*drive;
  // Kiko apoya la mochila al deslizar. Las correas ceden con la presión.
  backpack.position.z=packDepth+(owl?.041:0)*skid;
  backpack.scale.z=packThickness*(1-(owl?.303:0)*skid);
  backpack.position.y=packHeight+.012*step*cos(phase*2+.51)+.023*cheer+.019*land;
  knot.rotation.set(.094*breath-.258*step*cos(phase*2-.62)-.43*boost+.33*land,.113*sin(t*4)+.31*lean+.115*lag+.172*flail,.229*air-.197*drop+.084*drive+.116*twist);
  if(jaw)jaw.scale.y=.886+.143*breath-.39*lost+.159*cheer+.12*grab-.243*peek+.071*step*recoil+.147*push+.132*ouch+.132*cheer;
  if(!owl)head.relax(.137+.144*breath+.216*peek+.256*step-.113*cheer+.139*air);
  if(!owl)head.userData.moods.forEach((o,i)=>o.visible=i===(lost>.31?2:ouch>.51?1:0));
  // Los ojos anticipan la inclinación de la cabeza y se detienen en un punto.
  const blink=max(.065,1-1.38*pow(max(0,cos(.927+t*1.91+.417*sin(t*2.35))),147)-.86*ouch-.2*lost);
  const glance=idle?.047*Math.tanh(5*sin(1.18*t+.18))+.097*peek:.174*lean+.051*flail;
  const anticipate=.034*step*Math.tanh(4*sin(phase*.5+.91))+.041*focus-.055*lost;
  for(const [i,eye] of eyes.entries()){
   eye.lid.visible=blink<.286||(owl&&win>.62);eye.visible=!eye.lid.visible;
   eye.scale.y=1;eye.open(clamp(blink+.059*air+.061*grab-.089*peek-.051*cheer-.04*boost));
   eye.gaze.rotation.y=glance+anticipate;eye.gaze.rotation.x=.016*breath+.059*peek-.062*cheer-.079*push+.081*drop-.029*brace;
   if(eye.brow){
    eye.brow.position.y=(owl?.462:.441)+.005*breath+.012*win+.012*grab-.009*lost+(i?.018:-.005)*peek;
    eye.brow.rotation.z=(i?-1:1)*(.168*lost+.094*ouch-.059*grab-.071*push+.032*flinch)+.063*twist
   }
  }
  for(let {s,u,f,palm,primary} of arms){
   if(owl){
    // El codo pasa al plano inferior después del hombro en cada aleteo.
    const beat=t*14.37+.252*sin(phase),flap=.5+.5*sin(beat+.214*s*twist);
    const glide=.83*drop*(1-.48*brace);
    // El abanico se expande después del codo, siguiendo el impulso.
    // El centro y la longitud del ala conservan sus anclajes en la bici.
    u.position.x=s*(.481+.079*win);
    primary.scale.z=1+.038*bounce+.018*breath+.19*air-.089*brace-.146*skid+.132*win;
    primary.rotation.y=s*(.016*breath+.121*air*sin(beat-1.79)+.092*drop-.063*land+.058*flick);
    u.rotation.set(.31*step+.38*boost+.179*drive*s+.22*air-.136*land,.09*s+.16*air*s-.106*lag,s*(.034+.043*breath+.181*step+.127*swayWing+.092*s*toe+.64*boost+air*(.97+.76*flap*(1-glide))+.42*drop+.124*s*twist+.174*s*flail+.46*grab+(.32*s+.168)*lean+.33*skid+.207*land+.25*peek+1.988*win+.207*win*sin(13*t)+.65*ouch));
    f.rotation.set(.111*recoil*step+.087*lag*s-.196*air+.104*sin(t*3+s*.97)*(1-step),.088*s*flap*air,s*(.042+.159*step*cos(phase*2-1.023)-.055*s*drive+air*.527*sin(beat-1.04)*(1-glide)+.211*drop-.27*land+.216*flail+.198*s*twist+win*(.537+.121*sin(13*t-1.13))-.196*skid));
   }else{
    if(idle){
     // Brazos apoyados en los bolsillos con el pulgar orientado hacia fuera.
     u.rotation.set(-.102+.024*s*rest,.016*s,s*(.618+.011*breath)+.023*rest);
     f.rotation.set(-.041-.009*breath,.158*s,-1.478*s-.035*rest);
     palm.rotation.set(1.125,.32*s,-.211*s);palm.position.y=-.267;
     continue
    }
    palm.position.y=-.272;
    palm.rotation.set(-.157*drop-.192*air+.128*s*lag,.104*lag+.21*flail,s*(.073*step+.199*win-.233*air+.078*brace)+.114*twist);
    palm.rotation.x+=.086*s*flick+.098*flail;
    palm.rotation.z+=.073*air*s-.114*land*s;
    u.rotation.set(-.097*run-.904*s*drive-.105*toe*s+.23*flail*s-.42*skid+.27*boost+.7*air*s-.23*grab+.32*lean*s-.17*land+.13*lost,.19*s+.081*drive,s*(.193+.031*breath+.134*step+.051*s*lag+air*.64+skid*.71+.814*ouch+.164*s*flail+.23*brace+.097*land+.19*s*lean+win*(2.11+.31*sin(t*11+.27*s))));
    f.rotation.set(-.45-.029*breath-.792*step+.252*s*lag-.076*toe*s-.54*push-.17*drop-.34*grab-.214*cheer+.209*flail,.12*s+.029*lag,-.14*s+.131*twist);
    f.rotation.x+=.072*bounce-.083*brace+.074*win*sin(t*11+s*.37-1.16);
    u.rotation.y+=.039*s*bounce+.068*push*s;
   }
  }
  for(let {a,b,s,shoe} of legs){
   let swing=s*cycle,fold=clamp(-s*cos(phase));
   const stride=(phase/TAU+(s>0?0:.5))%1;
   a.rotation.set(-.089+(-.28+.91*swing)*step-air*(s===1?1.21:.19)-skid*(s===1?1.175:1.46)+.15*boost-.73*lost,0,s*(idle?.085:.058));
   b.rotation.set(.134+step*(.34+1.04*fold)+air*(s===1?.76:1.14)+(s===1?.18:.97)*skid+.62*lost,0,0);
   if(step>0){
    a.rotation.x=mix(a.rotation.x,cycleAt(owl?owHip:hip,stride),step);
    b.rotation.x=mix(b.rotation.x,cycleAt(owl?owKnee:knee,stride),step)
   }
   if(owl){
    a.rotation.x+=(s===1?.403:-.143)*air+.221*land+.082*skid;
    b.rotation.x-=(s===1?.146:.264)*air+.186*land;
   }
   a.rotation.x-=.31*land+.286*cheer*(s===1?1:0);
   b.rotation.x+=.634*land+.67*cheer*(s===1?1:.17);
   if(idle){
    a.rotation.z+=.046*sway-.022*rest;
    a.rotation.x-=.043*rest*s;b.rotation.x+=.086*rest*s
   }else{
    a.rotation.x+=.105*drop*s-.075*brace-.115*flail*s;
    b.rotation.x+=.165*brace+.14*abs(flail);
    a.rotation.z+=.073*twist+s*.054*drop
   }
   shoe.rotation.set(-.627*b.rotation.x-.502*a.rotation.x-.19*air+.135*step-.059*land+(owl?.083:.136)*s*toe, s*(idle?.157:.104),.056*step*s*cos(phase));
   if(idle){
    shoe.rotation.z=-a.rotation.z-pivot.rotation.z;
    shoe.rotation.x=-a.rotation.x-b.rotation.x
   }else if(!owl){
    const roll=cycleAt(ankle,stride)-a.rotation.x-b.rotation.x;
    shoe.rotation.x=mix(shoe.rotation.x,roll,step);
    shoe.rotation.z-=.73*step*(a.rotation.z+pivot.rotation.z)
   }else{
    const roll=cycleAt(owAnkle,stride)-a.rotation.x-b.rotation.x;
    shoe.rotation.x=mix(shoe.rotation.x+.061*drop+.332*air+.136*land,roll,step);
    shoe.rotation.z-=.82*step*(a.rotation.z+pivot.rotation.z);
    shoe.rotation.y+=.099*s*lag
   }
  }
  if(hello>=0||greeting)welcome(hello,m.greetSide,breath,blink);
  greeting=hello>=0;
  // La sonrisa y los párpados de Nico acompañan la celebración.
  if(!owl)head.celebrate?.(win);
  if(lost<1&&win<1){
   const floor=footContact(),off=owl?max(0,.962*cycle*cycle-.165):cycle*cycle;
   const aim=.008+((owl?.001:.006)+(owl?.081:.046)*off)*step*(1-clamp(land));
   pivot.position.y+=clamp(aim-floor,-.388,.249)*(1-air)*(1-.61*skid)*(1-lost)*(1-win)
  }
 }
 return {root,pose,parts,skin:0}
}
