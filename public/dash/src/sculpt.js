'use strict';
// Cada sección contiene una altura y el perfil alrededor de ella. Hermite conserva
// los radios en los puntos de control y evita vértices duros en las mejillas.
function profile(rows,y){
 let i=0;while(i<rows.length-2&&y>rows[i+1][0])i++;
 const a=rows[max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[min(i+2,rows.length-1)];
 const h=c[0]-b[0],t=clamp((y-b[0])/h),f=t*t*(3-2*t);
 return b.slice(1).map((x,j)=>mix(x,c[j+1],f)+t*(1-t)*h*((1-t)*(c[j+1]-a[j+1])/(c[0]-a[0])-t*(d[j+1]-x)/(d[0]-b[0])))
}
const bell=(a,b)=>Math.exp(-a*a-b*b);
function painted(g,fn){
 const floats=new Float32Array(3*g.attributes.position.count);
 for(let i=0;i<floats.length;i+=3)fn(...g.attributes.position.array.subarray(i,i+3)).toArray(floats,i);
 g.setAttribute('color',new T.BufferAttribute(floats,3));return g
}
function fabric(fur){
 const m=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:fur?0x120c08:0x120e0c,shininess:fur?16:29});
 m.customProgramCacheKey=()=>fur?'pluma':'tela';
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 localPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n localPoint=position;');
  s.fragmentShader='varying vec3 localPoint;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 N=normal;
   float fres=1.-max(0.,dot(N,normalize(vViewPosition)));
   float edge=fres*fres*fres;
   vec3 xyz=localPoint;
   vec3 p=fract(floor(xyz*620.)*vec3(.134,.157,.291));
   p+=dot(p,p.yzx+19.19);
   float n=fract((p.x+p.y)*p.z);
   float weave=1.-smoothstep(.0028,.011,length(fwidth(xyz)));
   ${fur?`float flow=xyz.x*578.+sin(xyz.y*19.+xyz.z*16.)*4.+xyz.z*192.+3.41*sin(31.*xyz.x+8.*xyz.y);
    n=.68*n+.25*sin(flow)+.24*sin(flow*2.113)+.23*sin(flow*.547+xyz.y*53.);
    outgoingLight*=1.+(n-.34)*.172*weave;`:`float twill=sin(dot(xyz,vec3(745.,714.,-172.)))*cos(dot(xyz,vec3(523.,-684.,712.)));
    outgoingLight*=1.+(.087*(n-.5)+.093*twill)*weave;`}
   outgoingLight+=vec3(.36,.268,.17)*edge*(.08+.83*smoothstep(-.68,1.,N.y-.67*N.x));
   #include <opaque_fragment>`)
 }
 return m
}
const velvet=fabric(false),down=fabric(true);
// La fibra conserva una tangente en el sentido de cada mechón después de fusionar
// las piezas. Dos lóbulos en la semirrecta luz-vista, inspirados en Kajiya y Kay,
// separan el brillo frío del reflejo cálido sin texturas ni luces adicionales.
const hairLight=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:25,specular:0x0b0708});
hairLight.onBeforeCompile=s=>{
 s.vertexShader='attribute vec3 fiberDLA; varying vec3 flowDLA;\n'+s.vertexShader.replace('#include <begin_vertex>',
  '#include <begin_vertex>\n flowDLA=normalMatrix*fiberDLA;');
 s.fragmentShader='varying vec3 flowDLA;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 strandDir=normalize(flowDLA+vec3(.00001));
  vec3 light=directionalLights[0].direction;
  vec3 eyeDir=normalize(vViewPosition);
  vec3 halfway=normalize(light+eyeDir);
  float key=dot(strandDir,halfway);
  float glint=clamp(1.-(key+.099)*(key+.099),0.,1.);
  float goldGlint=clamp(1.-(key-.175)*(key-.175),0.,1.);
  float maskDLA=smoothstep(-.06,.79,dot(normal,light))*.84+.078;
  float edge=1.-max(0.,dot(normal,eyeDir));
  outgoingLight+=maskDLA*(vec3(.019,.017,.017)*pow(glint,46.)+vec3(.024,.012,.006)*pow(goldGlint,21.));
  outgoingLight+=vec3(.065,.038,.018)*edge*edge;
  #include <opaque_fragment>`)
};
function locksBatch(p){
 const buffers=[];
 for(const o of p.children){
  if(!o.isMesh||mats.get(o.material.color?.getHex())!==o.material)continue;
  const {position:ps,uv}=o.geometry.attributes;
  let columns=1;while(columns<ps.count&&uv.getY(columns)===uv.getY(0))columns++;
  const tangents=new Float32Array(ps.count*3),a=v(),b=v();
  for(let i=0;i<ps.count;i++){
   a.fromBufferAttribute(ps,i+columns>=ps.count?i:i+columns);
   b.fromBufferAttribute(ps,i<columns?i:i-columns);
   a.sub(b).multiply(o.scale).applyQuaternion(o.quaternion).normalize().toArray(tangents,i*3)
  }
  buffers.push(tangents)
 }
 const o=batch(p);
 if(!o)return;
 const tangents=new Float32Array(o.geometry.attributes.position.count*3);
 let offset=0;
 for(const segment of buffers){tangents.set(segment,offset);offset+=segment.length}
 o.geometry.setAttribute('fiberDLA',new T.BufferAttribute(tangents,3));
 o.material=hairLight
}

// Difusión envolvente, tomada de la aproximación de S. Green (GPU Gems, cap. 16).
// Se limita al rostro. La oclusión bajo la visera está pintada en los vértices
// para mantener el mismo modelado suave con y sin sombras en el móvil.
const complexion=new T.MeshPhongMaterial({vertexColors:true,shininess:23,specular:0x462922});
complexion.onBeforeCompile=s=>{
 const lit=T.ShaderChunk.lights_phong_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;',`
  float nDotL=dot(geometryNormal,directLight.direction);
  vec3 wrap=vec3(.39,.24,.16);
  vec3 irradiance=directLight.color*max(vec3(0.),(nDotL+wrap)/(1.+wrap));`);
 s.fragmentShader=s.fragmentShader.replace('#include <lights_phong_pars_fragment>',lit)
};
// Malla de carrera con los mismos atributos e índice menos denso. No se duplica
// la memoria de posiciones, normales y color, ni se interpola geometría por cuadro.
function portraitMesh(parent,g,mat,n,m){
 const obj=mesh(parent,g,mat),far=new T.BufferGeometry(),index=[];
 for(const k in g.attributes)far.setAttribute(k,g.attributes[k]);
 for(let j=0;j<m;j+=3)for(let i=0;i<n;i+=3){
  const k=j*(n+1)+i,r=min(3,n-i),h=min(3,m-j)*(n+1);
  index.push(k,k+r,k+h+r,k,k+h+r,k+h)
 }
 far.setIndex(index);obj.detail=show=>obj.geometry=show?g:far;return obj
}
function strand(p,c,points,w,d=w,n=14,k=8){
 if(mobileDevice&&n>10){n=max(9,Math.round(n*.78));k=max(5,k-1)}
 let path=new T.CatmullRomCurve3(points.map(q=>v(...q))),frames=path.computeFrenetFrames(n,false);
 return mesh(p,grid(k,n,(u,t,i,j)=>{
  const size=(a)=>typeof a==='function'?a(t):a;
  return path.getPointAt(t).addScaledVector(frames.normals[j],cos(u*TAU)*size(w)).addScaledVector(frames.binormals[j],sin(u*TAU)*size(d)).toArray()
 }),c)
}
function polish(p,rows,n=36,height=36,exp=1){
 // Ajustar las siluetas de ropa sin reducir los puntos de control del perfil.
 // Las superficies faciales y los codos con pesos conservan su propia malla.
 if(mobileDevice&&n>=20&&n<=46&&height>14){
  n=max(14,Math.round(n*.72));height=max(13,Math.round(height*.73))
 }
 const sp=x=>Math.sign(x)*pow(abs(x),exp);
 let g=grid(n,height,(u,t)=>{
  const y=mix(rows[0][0],rows[rows.length-1][0],t),[x,z,dz=0,dx=0]=profile(rows,y);
  let a=(u-.5)*TAU;
  return [dx+x*sp(sin(a)),y,dz+z*sp(cos(a))]
 });
 return g
}
const skin=0xf5a567,shade=0xb65b3b,hair=0x241713,coal=0x292832,sides=[-1,1];
const oval=(p,c,x,y,z,a,b=a,d=a)=>ball(p,c,x,y,z,a,b,d,20);
const sparkle=new T.MeshBasicMaterial({color:0xffffff});
function iris(owl){
 return texture(384,384,c=>{
  const r=seed(2);c.translate(192,192);
  const grad=c.createRadialGradient(0,0,0,0,0,191);
  for(const [t,k] of [[0,'#090609'],[.6,'#37150d'],[.67,owl?'#e18e14':'#713418'],[.82,owl?'#f2ac28':'#92512a'],[.95,'#341608'],[1,'#170e10']])grad.addColorStop(t,k);
  c.fillStyle=grad;c.fillRect(-192,-192,384,384);
  for(let j=0;j<352;j++){
   c.rotate(TAU/352);c.strokeStyle=j%2?'#ffe6a343':'#2e130945';c.lineWidth=r()*3.5;
   c.beginPath();c.moveTo(113,r()*5);c.lineTo(141+r()*42,0);c.stroke()
  }
  c.fillStyle='#080509';c.beginPath();c.arc(0,-9,owl?129:139,0,TAU);c.fill();
  const shade=c.createLinearGradient(0,-190,0,188);
  shade.addColorStop(0,'#170c08dc');shade.addColorStop(.47,'#33100522');shade.addColorStop(1,'#ffd4900a');
  c.fillStyle=shade;c.fillRect(-192,-192,384,384);
  const gloss=c.createRadialGradient(48,-157,1,50,-195,184);
  gloss.addColorStop(0,'#c8e3ffc7');gloss.addColorStop(1,'#88a5db00');c.fillStyle=gloss;c.fillRect(-192,-192,384,384)
 })
}
const irises=[iris(false),iris(true)];
// Una córnea convexa por ojo. Proyección del iris sobre la cúpula. El párpado
// se desplaza sobre el globo sin comprimir el iris o despegar los reflejos.
function eye(p,s,x,y,z,r,owl,adult=false){
 const pivot=group(p,s*x,y,z),g=group(pivot),gaze=group(g);
 pivot.rotation.y=s*(owl?.376:.364);g.scale.setScalar(r);
 const uniform={value:new T.Vector3(-s*(owl?.161:.173),-.051,1)};
 const optic=new T.MeshPhongMaterial({map:irises[+owl],specular:0x262329,shininess:65,side:T.DoubleSide});
 optic.customProgramCacheKey=()=>adult?'bossEye':owl?'kikoEye':'nicoEye';
 optic.onBeforeCompile=shader=>{
  shader.uniforms.focusDLA=uniform;
  shader.fragmentShader='uniform vec3 focusDLA;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 eye=vMapUv;
   vec2 pupil=(eye-focusDLA.xy)/${owl?'.755':adult?'.636':'.706'};
   float limbus=length(pupil);
   vec3 irisRgb=texture2D(map,pupil*.5+.5).rgb;
   vec3 white=mix(vec3(.977,.923,.817),vec3(.69,.378,.237),.61*smoothstep(.68,1.05,abs(eye.x)));
   float arc=eye.y+.3*eye.x*eye.x;
   float shadow=.85*smoothstep(.287,1.,arc)+.74*smoothstep(.628,1.02,length(eye));
   vec3 globe=mix(irisRgb,white,smoothstep(.979,1.012,limbus));
   vec2 h=eye-vec2(.161,.279)-focusDLA.xy*.56;
   float filterRim=1.-smoothstep(.63,.98,limbus);
   float m=1.-smoothstep(.0,.72,length(eye-vec2(-.09,.59)));
   globe+=vec3(.067,.079,.092)*filterRim*m*m;
   globe+=vec3(.099,.049,.016)*filterRim*max(0.,-eye.y-.14);
   float shine=1.-smoothstep(.082,.148,length(h));
   shine+=.95*(1.-smoothstep(.022,.048,length(h-vec2(.131,-.099))));
   globe=mix(globe,vec3(1.64),shine)*mix(vec3(1.),vec3(.42,.31,.28),.73*shadow);
   float lidY=focusDLA.z;
   float curve=sqrt(max(0.,1.-eye.x*eye.x));
   float opening=(${adult?'.949':'1.041'}*lidY-.142)*curve;
   float line=eye.y-opening;
   float crease=1.-smoothstep(.028,.073,abs(line-.124));
   float lower=eye.y+${adult?'.668':'.899'}*curve;
   vec3 tint=${owl?'vec3(.74,.563,.367)':adult?'vec3(.906,.487,.307)':'vec3(.803,.343,.146)'};
   globe*=1.-.24*(smoothstep(-.26,.02,line)+1.-smoothstep(-.04,.122,lower));
   globe=mix(globe,tint,max(smoothstep(-.06,0.,line),1.-smoothstep(-.061,.02,lower)));
   tint*=mix(1.,.52,smoothstep(.123,.65,eye.y));
   float lash=smoothstep(-.074*curve,-.044*curve+.001,line)*(1.-smoothstep(.036*curve,.106*curve+.001,line));
   globe*=1.-.196*crease*smoothstep(.45,.83,lidY);
   diffuseColor.rgb=mix(mix(globe,vec3(.029,.009,.007),lash),tint,smoothstep(.928,1.018,abs(eye.x)));
  `)
 };
 let opening=1;
 pivot.open=f=>{opening=f;uniform.value.z=f};
 const dome=grid(mobileDevice?44:60,14,(u,t)=>{
  const a=u*TAU,x=t*cos(a),y=-t*sin(a);
  return [1.056*x,1.078*y,.552-.319*t*t-.071*t*t*t*t]
 },(u,t)=>[1.055*t*cos(TAU*u),-1.055*t*sin(TAU*u)]);
 const lens=mesh(g,dome,optic);
 lens.castShadow=false;lens.receiveShadow=false;
 lens.onBeforeRender=()=>uniform.value.set(-s*(owl?.147:.161)+gaze.rotation.y*.941,-.011-gaze.rotation.x*.83,opening);
 const lid=group(p,s*x,y,z);lid.rotation.y=pivot.rotation.y;lid.scale.setScalar(r);
 strand(lid,0x3a2016,[[-.872,.068,.105],[-.47,-.148,.217],[0,-.227,.29],[.487,-.148,.217],[.89,.068,.114]],t=>.021+.044*sin(t*PI),.044,16,6);
 lid.visible=false;pivot.lid=lid;pivot.gaze=gaze;return pivot
}
function buckle(p,x,y,z,w){
 const o=group(p,x,y,z);o.scale.setScalar(w);
 box(o,0xeaa647,0,0,0,1,.89,.232);box(o,0x1c1719,0,.003,.118,.726,.589,.073);
 rod(o,0xffce73,[0,.386,.192],[0,.063,.192],.066);batch(o);return o
}
function cap(p,owl){
 const q=group(p,0,owl?.601:.526,-.006);q.rotation.x=-.032;q.name='gorra';
 q.scale.set(owl?1.42:1.03,owl?1.158:1.03,owl?1.48:1.03);
 const sections=[[0,.38,.36],[.047,.383,.367],[.149,.368,.354],[.24,.323,.31],[.312,.234,.224],[.354,.122,.114],[.372,.003,.003]];
 mesh(q,polish(q,sections,mobileDevice?36:54,mobileDevice?18:24),0x19191c);
 for(let j=0;j<6;j++){
  let a=j*PI/3;
  for(let s of sides){
   let pts=sections.map(([y,x,z])=>[sin(a)*x+.004*s*cos(a),y,cos(a)*z-.004*s*sin(a)]);
   line(q,s>0?0x343035:0x101013,pts,.0028,16)
  }
  let a1=a+.526;
  ball(q,0x0b0b0e,.246*sin(a1),.303,.237*cos(a1),.012,.009,.012,8)
 }
 oval(q,0x252225,0,.369,0,.033,.013,.033);
 const visor=(u,t,y=0)=>{let a=(u-.5)*2.242;return [sin(a)*(.388+t*.047),.021-.073*a*a+.022*sin(2.81*t)-.028*t+y,.36*cos(a)+.214*t*cos(a*1.332)]};
 for(let j of [0,1]){
  mesh(q,grid(mobileDevice?24:34,7,(u,t)=>visor(u,t,j*.014)),j?0x171719:0x0c0c0e);
  line(q,j?0x393437:0x19191b,Array.from({length:19},(_,i)=>visor(i/18,1,.013*j)),.008,48)
 }
 line(q,0x383337,Array.from({length:21},(_,i)=>visor(i/20,.88,.015)),.002,37);
 line(q,0x0b0c0d,Array.from({length:29},(_,i)=>[.38*sin(i*PI/14),.013,.36*cos(i*PI/14)]),.016,80);
 soft(q,black,0,.036,-.373,.239,.067,.022);buckle(q,.049,.035,-.394,.056).rotation.y=PI;
 for(let j=-3;j<1;j++)ball(q,0x59504a,j*.023,.034,-.386,.0056,.0056,.0056,8);
 if(owl)mesh(q,grid(36,8,(u,t)=>{
  let x=.114*t*cos(TAU*u),y=.164-.116*t*sin(TAU*u),[w,d]=profile(sections,y);
  return [x,y,d*sqrt(1-(x/w)**2)+.006]
 },(u,t)=>[.5+.5*t*cos(TAU*u),.5-.5*t*sin(TAU*u)]),emblem)
 batch(q)
}

function boyHead(p,eyes){
 const h=group(p,0,.624,.03),features=group(h);
 const rows=[[0,.01,.046,.086],[.015,.077,.139,.083],[.048,.155,.21,.056],[.096,.239,.269,.019],[.175,.303,.31,.004],[.28,.329,.318,0],[.404,.336,.316,0],[.54,.32,.309,0],[.674,.248,.249,0],[.764,.001,.001,0]];
 function sculpt(x,y){
  const a=abs(x);
  return .049*bell(x/.051,(y-.22)/.042)+.022*bell(x/.039,(y-.249)/.083)
   +.023*bell((a-.047)/.024,(y-.211)/.026)+.019*bell((a-.042)/.029,(y-.204)/.023)
   +.021*bell((a-.169)/.083,(y-.203)/.061)+.008*bell((a-.157)/.097,(y-.235)/.031)
   -.029*bell((a-.135)/.097,(y-.316)/.079)-.005*bell((a-.146)/.024,(y-.164)/.021)
   +.018*bell(x/.141,(y-.139)/.053)+.01*bell(x/.089,(y-.074)/.035)
   +.007*bell(x/.092,(y-.086-.034*(x/.125)**2)/.017)
 }
 function surface(x,y){
  let [w,d,z]=profile(rows,y);return z+d*sqrt(max(0,1-(x/w)**2))+sculpt(x,y)
 }
 const nx=mobileDevice?108:150,ny=mobileDevice?78:105;
 let face=grid(nx,ny,(u,t)=>{
  let a=TAU*(u-.5)-.643*sin(TAU*(u-.5)),y=.764*t-.076*sin(PI*t),[w,d,z]=profile(rows,y),x=sin(a)*w;
  return [x,y,z+d*cos(a)+(cos(a)>0?sculpt(x,y):0)]
 });
 painted(face,(x,y,z)=>{
  const a=abs(x);return col(0xeea367)
   .lerp(col(0xc2683b),.36*clamp(.236-z)*3)
   .lerp(col(0xee674c),.623*bell((a-.203)/.093,(y-.197)/.061)+.46*bell(x/.067,(y-.21)/.036))
   .lerp(col(0x823a25),.98*bell((a-.131)/.098,(y-.345)/.103)+.5*bell(x/.068,(y-.19)/.016)+.124*bell((a-.142)/.026,(y-.162)/.017))
   .lerp(col(0xe37a55),.68*bell(x/.142,(y-.121)/.039))
   .lerp(col(0x964025),.77*ease(clamp((y-.321)/.21))+.46*ease(clamp((.064-y)/.08)))
   .lerp(col(0xffcc92),.72*bell(x/.026,(y-.227)/.015)+.36*bell(x/.067,(y-.069)/.018))
 });
 const portrait=portraitMesh(h,face,complexion,nx,ny);portrait.receiveShadow=false;
 for(let s of sides){
  let ear=group(h,s*.335,.257,-.014);if(s>0)h.userData.ear=ear;ear.rotation.z=-s*.277;
  oval(ear,skin,0,0,0,.089,.114,.061);
  oval(ear,shade,s*.009,.005,.045,.056,.078,.02);
  oval(ear,0xe89158,-s*.012,-.024,.056,.041,.051,.022);
  strand(ear,skin,[[.052*s,-.038,.052],[.067*s,.035,.044],[.035*s,.084,.039],[0,.083,.053],[-.029*s,.052,.058]],.012);batch(ear);
  const e=eye(features,s,.134,.312,.259,.083,false);eyes.push(e);
  let brow=group(features,.136*s,.444,0);
  const points=Array.from({length:8},(_,i)=>{
   const f=i/7,x=(.079+.164*f)*s,y=.439+.021*sin(f*PI)-.039*f*f;
   return [x-s*.136,y-.444,surface(x,y)+.009]
  });
  strand(brow,hair,points,t=>.021*pow(1-t,.54)+.001,t=>.019*pow(1-t,.61)+.001,23,10);
  oval(brow,hair,...points[0],.012,.018,.014);batch(brow);e.brow=brow;
  oval(features,0x893c24,s*.039,.198,surface(.039,.198)-.0006,.009,.0041,.0044).rotation.z=s*.164;
 }
 const curve=(u,t,d=0)=>{
  const a=u*2-1,x=.139*a,depth=1-a*a;
  const y=.16+.003*a-depth*(.024+.049*t)-.005*t*depth*depth;
  return [x,y,surface(x,y)+.0026+d]
 };
 const smile=group(features);
 mesh(smile,grid(38,8,(u,t)=>curve(u,1-t)),0x390f12);
 mesh(smile,grid(32,4,(u,t)=>curve(.136+u*.728,.031+.29*(1-t)+.043*(u-.5)**2,.0017)),0xfff6e2);
 mesh(smile,grid(25,3,(u,t)=>curve(.214+u*.58,1-.285*t*sin(u*PI),.0012)),0xe37963);
 strand(smile,0xb5593e,Array.from({length:15},(_,i)=>curve(i/14,1)),t=>.0002+.004*sin(t*PI),.003,24,6);
 strand(smile,0x73301c,Array.from({length:15},(_,i)=>curve(i/14,0)),t=>.0003+.002*sin(t*PI),.0025,24,6);
 const lips=batch(smile);
 // Variación continua de la sonrisa sobre la superficie esculpida. La forma
 // de destino se calcula una vez, incluso para el ribete de los labios.
 const pos=lips.geometry.attributes.position,smirk=pos.clone();
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
  const relaxedX=x*.934,relaxedY=.124+(y-.124)*.418+.004*x/.14;
  smirk.setXYZ(i,relaxedX,relaxedY,surface(relaxedX,relaxedY)+z-surface(x,y))
 }
 lips.geometry.morphAttributes.position=[smirk];lips.updateMorphTargets();
 h.relax=amount=>lips.morphTargetInfluences[0]=clamp(amount);
 const surprise=group(features);
 mesh(surprise,grid(36,6,(u,t)=>{
  let x=.061*cos(u*TAU)*t,y=.119+.046*sin(u*TAU)*t;
  return [x,y,surface(x,y)+.004]
 }),0x4d1514);
 mesh(surprise,grid(26,2,(u,t)=>{
  const x=(u-.5)*.073,y=.092+.012*t-.005*((u-.5)*2)**2;
  return [x,y,surface(x,y)+.006]
 }),0xff9776);
 batch(surprise);surprise.visible=false;
 const sorry=group(features);
 strand(sorry,0x7d382b,Array.from({length:17},(_,i)=>{
  const t=i/8-1,x=.085*t,y=.129-.015*t*t;
  return [x,y,surface(x,y)+.004]
 }),t=>.002+.005*sin(t*PI),.005,20);
 batch(sorry);sorry.visible=false;
 h.userData.moods=[smile,surprise,sorry];
 const locks=group(h);
 oval(locks,hair,0,.381,-.099,.361,.336,.262);
 const lock=(pts,r,c=hair)=>{
  const wide=t=>r*(.011+.991*pow(sin((t*.866+.134)*PI),.702));
  const path=new T.CatmullRomCurve3(pts.map(a=>v(...a))),n=mobileDevice?8:12;
  const frames=path.computeFrenetFrames(n,false);
  // Mechones acanalados, siguiendo el flujo y la torsión de cada rizo.
  mesh(locks,grid(mobileDevice?8:12,n,(u,t,i,j)=>{
   const a=u*TAU+.394*t,b=wide(t)*(1+.082*cos(5*a+.8*t)),point=path.getPointAt(t);
   return point.addScaledVector(frames.normals[j],cos(a)*b).addScaledVector(frames.binormals[j],sin(a)*b*.659).toArray()
  }),c)
 };
 for(let j=-7;j<=7;j++){
  const a=j*.203;
  lock([[.26*sin(a),.542,-.32*cos(a)],[.343*sin(a),.344,-.373*cos(a)],[.316*sin(a+.061),.147+.025*cos(j*2),-.244*cos(a)-.011]],.078,j%3?hair:0x301e18)
 }
 for(let s of sides){
  lock([[s*.218,.579,.16],[s*.32,.44,.104],[s*.312,.281,.076]],.063);
  for(let j=0;j<4;j++)lock([[s*.245,.562,.177-j*.084],[s*.333,.451+.013*j,.14-.081*j],[s*(.422-.022*j),.437-.027*j,.125-.075*j]],.052,j%2?hair:0x351f15)
 }
 for(let i=0;i<4;i++)lock([[.167-i*.063,.622,.221],[.067-i*.058,.512+.006*i,.322-.018*i],[-.077-i*.062,.487+.003*i,.314-.039*i]],.044,i%2?hair:0x301e16);
 lock([[.168,.589,.257],[.106,.512,.317],[.034,.488,.335],[-.049,.479,.328]],.034,0x241713);
 lock([[.094,.59,.262],[.204,.513,.256],[.315,.434,.128]],.058);
 locksBatch(locks);cap(h,false);batch(features);h.detail=show=>{features.visible=show;portrait.detail(show)};return h
}
