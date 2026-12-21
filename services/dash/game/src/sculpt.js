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
// Reutilizar los atributos del primer plano. En carrera, las superficies
// paramétricas pueden omitir filas enteras sin abrir las costuras finales.
// Las piezas no marcadas conservan exactamente sus triángulos.
function reducedSet(p){
 const idx=[];let off=0,any=false;
 for(const o of p.children){
  if(!o.isMesh||mats.get(o.material.color?.getHex())!==o.material)continue;
  const g=o.geometry,n=g.userData.row;
  if(n){
   any=true;
   const strip=n+1,m=g.attributes.position.count/strip-1;
   for(let j=0;j<m;j+=2)for(let i=0;i<n;i+=2){
    const k=j*strip+i+off,r=min(2,n-i),h=min(2,m-j)*strip;
    idx.push(k,k+r,k+h+r,k,k+h+r,k+h)
   }
  }else for(const i of g.index.array)idx.push(i+off);
  off+=g.attributes.position.count
 }
 return any?idx:null
}
function attachReduced(obj,index){
 if(!index)return;
 const detail=obj.geometry,reduced=new T.BufferGeometry();
 for(const [key,attr] of Object.entries(detail.attributes))reduced.setAttribute(key,attr);
 reduced.setIndex(index);obj.detail=show=>obj.geometry=show?detail:reduced
}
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
 const index=reducedSet(p),o=batch(p);
 if(!o)return;
 const tangents=new Float32Array(o.geometry.attributes.position.count*3);
 let offset=0;
 for(const segment of buffers){tangents.set(segment,offset);offset+=segment.length}
 o.geometry.setAttribute('fiberDLA',new T.BufferAttribute(tangents,3));
 o.material=hairLight;attachReduced(o,index);return o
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
  for(const [t,k] of [[0,'#130b0f'],[.54,'#26110b'],[.63,owl?'#c47313':'#672f16'],[.81,owl?'#efa637':'#ae5820'],[.914,owl?'#703d19':'#68290f'],[.972,'#240e0a'],[1,'#130b11']])grad.addColorStop(t,k);
  c.fillStyle=grad;c.fillRect(-192,-192,384,384);
  for(let j=0;j<352;j++){
   c.rotate(TAU/352);c.strokeStyle=j%2?'#ffd88580':'#31160988';c.lineWidth=.63+r()*2.4;
   c.beginPath();c.moveTo(113+r()*20,0);c.quadraticCurveTo(144,1+r()*6,149+r()*33,(r()-.5)*9);c.stroke()
  }
  // Borde de pupila suave. La curva superior recoge el arco de la visera.
  const core=c.createRadialGradient(0,-6,0,0,-6,owl?132:142);
  core.addColorStop(0,'#0c070b');core.addColorStop(.9,'#110809');core.addColorStop(1,'#1f0d0c00');
  c.fillStyle=core;c.fillRect(-152,-156,304,308);
  const shade=c.createLinearGradient(0,-190,0,188);
  shade.addColorStop(0,'#170c08dc');shade.addColorStop(.47,'#33100522');shade.addColorStop(1,'#ffd4900a');
  c.fillStyle=shade;c.fillRect(-192,-192,384,384);
  const gloss=c.createRadialGradient(48,-157,1,50,-195,184);
  gloss.addColorStop(0,'#88bbf972');gloss.addColorStop(1,'#88a5db00');c.fillStyle=gloss;c.fillRect(-192,-192,384,384)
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
   vec2 pupil=(eye-focusDLA.xy)/${owl?'.764':adult?'.636':'.693'};
   float limbus=length(pupil);
   vec3 irisRgb=texture2D(map,pupil*.5+.5).rgb;
   vec3 white=mix(vec3(.992,.966,.906),vec3(.79,.464,.373),${owl?'.32':'.67'}*smoothstep(.58,1.033,length(eye)));
   float arc=eye.y+.34*eye.x*eye.x;
   float shadow=.78*smoothstep(.14,.947,arc)+.68*smoothstep(.58,1.02,length(eye));
   vec3 globe=mix(irisRgb,white,smoothstep(.966,1.019,limbus));
   float m=1.-smoothstep(.0,.74,length(eye-vec2(-.09,.59)));
   // La luz principal se refleja en la córnea en espacio de vista. El iris
   // mantiene su tamaño al parpadear y las dos luces tienen diferente forma.
   vec2 h=eye-vec2(.236,.295)-focusDLA.xy*.63+vViewPosition.xy*.024;
   float filterRim=1.-smoothstep(.66,.985,limbus);
   float glow=1.-smoothstep(.03,.42,length(h));
   float horizon=1.-smoothstep(.015,.245,abs(eye.y-.35+.22*eye.x*eye.x));
   float shine=1.-smoothstep(.085,.137,length(h*vec2(1.04,.92)));
   shine+=.823*(1.-smoothstep(.026,.058,length(h-vec2(.155,-.135))));
   shine+=.312*(1.-smoothstep(.015,.05,length(eye-focusDLA.xy+vec2(.351,.314))));
   globe*=mix(vec3(1.),vec3(.42,.31,.28),min(1.,.78*shadow));
   globe+=filterRim*(vec3(.063,.082,.107)*(m*m+.26*horizon)+vec3(.072,.033,.009)*max(0.,-eye.y-.07));
   globe+=vec3(.114,.092,.07)*glow*glow;
   globe=mix(globe,vec3(1.347),min(1.,shine));
   float lidY=focusDLA.z;
   float curve=sqrt(max(0.,1.-eye.x*eye.x));
   float opening=(${adult?'.949':owl?'.996':'.934'}*lidY-.12)*curve;
   float line=eye.y-opening;
   float crease=1.-smoothstep(.028,.073,abs(line-.124));
   float lower=eye.y+${adult?'.668':owl?'.914':'.729'}*curve;
   vec3 tint=${owl?'vec3(.74,.563,.367)':adult?'vec3(.906,.487,.307)':'vec3(.803,.343,.146)'};
   globe*=1.-.24*(smoothstep(-.26,.02,line)+1.-smoothstep(-.04,.122,lower));
   globe=mix(globe,tint,max(smoothstep(-.06,0.,line),1.-smoothstep(-.061,.02,lower)));
   tint*=mix(1.,.52,smoothstep(.123,.65,eye.y));
   float lash=smoothstep(-.074*curve,-.044*curve+.001,line)*(1.-smoothstep(.036*curve,.106*curve+.001,line));
   float water=(1.-smoothstep(.0,.054,abs(lower-.045)))*smoothstep(.16,.67,curve);
   globe+=vec3(.219,.165,.138)*water;
   globe*=1.-.39*crease*smoothstep(.45,.83,lidY);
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
 lens.onBeforeRender=()=>uniform.value.set(-s*(owl?.163:adult?.165:.143)+gaze.rotation.y*.89,-.021-gaze.rotation.x*.81,opening);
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
 const crown=grid(mobileDevice?38:58,mobileDevice?19:29,(u,t)=>{
  const y=.372*t,[w,d]=profile(sections,y),a=(u-.5)*TAU;
  const piping=1-.0086*pow(.5+.5*cos(6*a),16)-.0018*sin(12*a+11*t)-.0147*bell((y-.017)/.024,0);
  return [sin(a)*w*piping,y,cos(a)*d*piping]
 });
 crown.userData.row=mobileDevice?38:58;mesh(q,crown,0x19191c);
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
 const visor=(u,t,y=0)=>{let a=(u-.5)*2.242;return [sin(a)*(.388+t*.047),.021-(owl?.073:.066)*a*a+.019*sin(2.81*t)-.024*t+y+(owl?0:.017*t*pow(cos(a*1.33),2)),.36*cos(a)+.214*t*cos(a*1.332)]};
 if(!owl){
  mesh(q,grid(30,6,(u,t)=>{
   const a=(u-.5)*2.214;
   return [sin(a)*mix(.307,.389,t),-.003-.063*a*a+.029*t,cos(a)*mix(.321,.36,t)]
  }),0x111013)
 }
 for(let j of [0,1]){
  mesh(q,grid(mobileDevice?24:34,7,(u,t)=>visor(u,t,j*.014)),j?0x171719:0x0c0c0e);
  line(q,j?0x393437:0x19191b,Array.from({length:19},(_,i)=>visor(i/18,1,.013*j)),.008,48)
 }
 line(q,0x383337,Array.from({length:21},(_,i)=>visor(i/20,.88,.015)),.002,37);
 line(q,0x0b0c0d,Array.from({length:29},(_,i)=>[.38*sin(i*PI/14),.013,.36*cos(i*PI/14)]),.016,80);
 soft(q,black,0,.036,-.373,.239,.067,.022);buckle(q,.049,.035,-.394,.056).rotation.y=PI;
 for(let j=-3;j<1;j++)ball(q,0x59504a,j*.023,.034,-.386,.0056,.0056,.0056,8);
 // Visera de sarga con pespuntes y remache dorado en la sien.
 for(const s of sides){
  for(let j=1;j<16;j++){
   const x=.5+s*j*.029;
   rod(q,0x6c5a4a,visor(x,.943,.0155),visor(x+.012*s,.943,.0155),.00156,.00156,4)
  }
  const a=s*1.528;
  ball(q,0xaa712e,.381*sin(a),.068,.37*cos(a),.005,.015,.015,9);
  ball(q,0xf0bd6a,.384*sin(a),.068,.37*cos(a),.004,.009,.009,8);
 }
 // Insignia de la hoja de Nico, ajustada a la curvatura de la copa infantil.
 mesh(q,grid(36,8,(u,t)=>{
  let x=(owl?.114:.088)*t*cos(TAU*u),y=.164-(owl?.116:.089)*t*sin(TAU*u),[w,d]=profile(sections,y);
  return [x,y,d*sqrt(1-(x/w)**2)+.006]
 },(u,t)=>[.5+.5*t*cos(TAU*u),.5-.5*t*sin(TAU*u)]),emblem)
 const detail=reducedSet(q),hatMesh=batch(q);
 attachReduced(hatMesh,detail);
 const cloth=velvet.clone();
 cloth.customProgramCacheKey=()=> 'nico::visera9';
 cloth.onBeforeCompile=shader=>{
  velvet.onBeforeCompile(shader);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float brim=smoothstep(.355,.407,localPoint.z);
   float rimAO=1.-.54*smoothstep(.023,.07,abs(localPoint.y-.205));
   float warp=dot(localPoint.xy,vec2(1071.,403.));
   float threads=.076*sin(warp)*(1.-smoothstep(.231,2.17,fwidth(warp)));
   outgoingLight*=.803+.246*rimAO+threads;
   outgoingLight+=vec3(.005,.006,.011)*brim;
   #include <opaque_fragment>`)
 };
 hatMesh.material=cloth;
}

// Cara interna y hélix forman una sola malla. El borde exterior conserva
// el punto de agarre del rig de captura. El lóbulo se estrecha abajo.
function shellEar(ear,s){
 const xCount=mobileDevice?32:44,yCount=mobileDevice?21:28;
 const shell=grid(xCount,yCount,(u,t)=>{
  const a=u*TAU,l=t*PI,r=sin(l);
  const h=r*sin(a),b=r*cos(a),front=clamp(cos(l)*4);
  // El hélix sigue el borde al girar la cabeza. La pequeña concha
  // lateral queda por debajo del apoyo de los dedos de La Jefa.
  const hollow=bell((h+.095)/.364,(cos(l)-.094)/.417)*ease(clamp((.162-h)/.178))*ease(clamp((b-.54)/.27));
  const x=b*(.081+.013*h)+h*.011-.014*hollow,y=h*.115;
  const helix=.0125*bell((r-.766)/.14,(h-.23)/1.42);
  const bowl=.037*bell((b-.136)/.411,(h-.159)/.518);
  const tragus=.02*bell((b+.179)/.282,(h+.169)/.217);
  const anti=.015*bell((r-.446)/.114,(h-.233)/.394);
  // Curvatura de la concha, preservando el pabellón externo para el agarre.
  const turn=.024*bell((b-.367)/.282,(h+.155)/.44)*clamp((.819-r)*5);
  return [x*s,y,.057*cos(l)+front*(helix-bowl+tragus+anti-turn)]
 });
 const earSkin=painted(shell,(x,y,z)=>{
  const a=x*s/.084,h=y/.115;
  const cup=clamp((z+.028)*23.6),r=Math.hypot(a,h);
  const concha=.963*bell((a-.081)/.417,(h+.091)/.356)+.591*bell((a-.148)/.621,(h-.424)/.261);
  const shellLine=bell((r-.62)/.114,(h-.377)/.34);
  return col(0xf6ad70).lerp(col(0xdc6947),.632*bell((a-.34)/.74,h/.89))
   .lerp(col(0x87391b),cup*clamp(concha+.74*shellLine+.556*bell((a-.36)/.22,(h+.076)/.396)))
   .lerp(col(0xffcb8f),cup*.763*bell((r-.829)/.119,(h-.525)/.512))
   .lerp(col(0xa34425),.723*bell((h+.067)/.398,(z-.004)/.024)*ease(clamp((a-.481)/.22)))
   .lerp(col(0xf7a366),cup*.822*bell((a+.157)/.124,(h+.184)/.135))
 });
 const obj=mesh(ear,earSkin,earTone);obj.receiveShadow=false
}
const earTone=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:21,specular:0x341a11});
// V9. Un solo parche por órbita. El borde palpebral, la línea de agua y la
// esclerótica comparten vértices. Tres poses del párpado recorren una córnea
// convexa. Los UV del iris proceden de la posición deformada, para que el
// diámetro del iris se mantenga durante el guiño sin inflar la geometría.
function nicoEye(surface,features,s){
 const socket=group(features),closed=group(features),gaze=group(socket);
 const cx=.134*s,cy=.319,rx=.0805,ry=.074;
 socket.position.y=closed.position.y=cy;
 const a=mobileDevice?32:44,core=mobileDevice?11:14,border=7,b=core+border*2;
 const optic=new T.MeshPhongMaterial({side:T.DoubleSide,map:irises[0],specular:0x060504,shininess:30});
 const focus={value:new T.Vector4(cx,0,-s*.118,.038)},aperture={value:1};
 optic.customProgramCacheKey=()=> 'nico::orbita9';
 optic.onBeforeCompile=shader=>{
  shader.uniforms.nicoFocus=focus;shader.uniforms.nicoOpen=aperture;
  shader.vertexShader='varying vec2 nicoEyePoint;\n'+shader.vertexShader.replace('#include <morphtarget_vertex>','#include <morphtarget_vertex>\n nicoEyePoint = transformed.xy;');
  shader.fragmentShader='uniform vec4 nicoFocus; uniform float nicoOpen; varying vec2 nicoEyePoint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 p=(nicoEyePoint-nicoFocus.xy)/vec2(.0805,.074);
   vec2 localP=(p-nicoFocus.zw)*vec2(1.535,1.311);
   float radial=length(localP);
   float side=abs(vMapUv.x);
   float t=vMapUv.y;
   float wet=1.-smoothstep(.01,.067,abs(t-.035));
   float pool=1.-smoothstep(.0,.37,abs(t-1.04));
   vec3 iris=texture2D(map,localP*.5+.5).rgb;
   // El limbo corneal oscurece el contorno, el párpado superior ocluye el iris.
   iris=mix(iris*.83,vec3(.012,.004,.003),smoothstep(.83,1.,radial));
   iris+=vec3(.121,.048,.012)*smoothstep(.43,.89,radial)*(1.-smoothstep(.74,.972,radial))*smoothstep(.1,.84,-localP.y);
   vec3 sclera=mix(vec3(.944,.914,.854),vec3(.797,.483,.278),.4*side*side+.22*wet);
   float edge=smoothstep(.967,1.021,radial);
   vec3 pigment=mix(iris,sclera,edge);
   pigment*=1.-.52*pool-.21*smoothstep(.61,1.,side);
   // Un único punto de luz mantiene la mirada legible a escala de juego.
   vec2 refP=p-nicoFocus.zw*.65;
   vec2 h=refP-vec2(.225,.284)+vec2(.023,.01)*vViewPosition.xy;
   float high=1.-smoothstep(.069,.148,length(h));
   pigment+=vec3(1.04,.996,.937)*high;
   pigment+=vec3(.115,.095,.082)*wet*(1.-side);
   // Canto inferior rosado y pestaña curva pintada sobre el relieve del borde.
   float top=smoothstep(.98,1.01,t);
   vec3 flesh=mix(vec3(1.,.526,.265),vec3(.424,.121,.045),top);
   flesh=mix(flesh,vec3(.586,.209,.094),smoothstep(1.12,1.44,t));
   flesh*=1.-.085*(1.-smoothstep(.01,.065,abs(t-1.287)));
   vec3 color=mix(pigment,flesh,max(top,1.-smoothstep(-.026,.008,t)));
   float shut=1.-smoothstep(.16,.64,nicoOpen);
   float lash=smoothstep(.968,1.001,t)*(1.-smoothstep(1.109-.062*shut,1.15-.076*shut,t));
   color=mix(color,vec3(.945,.425,.184),shut*.768);
   color*=1.-shut*.169*smoothstep(.51,1.09,t);
   float corner=smoothstep(.875,.998,side);
   color=mix(color,vec3(.039,.011,.006),lash);
   color=mix(color,vec3(.704,.25,.112),corner*.62);
   diffuseColor.rgb=color;
  `).replace('#include <opaque_fragment>',`
    float lowMask=(1.-smoothstep(-.025,.01,vMapUv.y));
    vec3 warmth=vec3(.87,.313,.115);
    outgoingLight=max(outgoingLight,warmth*.84*lowMask*(.712+.288*nicoOpen));
    #include <opaque_fragment>`)
 };
 function patch(open){
  return grid(a,b,(u,t,i,j)=>{
   const f=sin((u-.5)*PI),x=cx+f*rx;
   const radius=pow(max(.0001,1-f*f),.483);
   // El canto interno descansa más bajo y el externo recoge la sonrisa.
   const axis=cy+.005*f*s-.004*f*f;
   const c=axis+ry*(.497*radius-.201);
   const low=mix(c,axis-ry*(.693-.071*f*s-.066*f*f)*pow(radius,.923),open);
   const high=mix(c,axis+ry*(.927-.026*f*s)*radius,open);
   let y=0,pad=0;
   if(j<border){const k=1-j/border;y=low-k*radius*(.022+.029*(1-open));pad=.00058*sin(PI*k)}
   else if(j>border+core){const k=(j-core-border)/border;y=high+k*radius*(.03+.089*(1-open));pad=.0066*sin(1.24*PI*k)}
   else y=mix(low,high,(j-border)/core);
   // Une la transición entre ojo y pómulo con tangente casi plana.
   const lid=j<border?1-j/border:j>border+core?(j-border-core)/border:0;
   const bulge=.021*pow(max(0,1-f*f-((y-cy-.004)/.091)**2),1.27);
   const depth=(.00295+bulge)*(1-ease(lid))+pad*radius-(j<border?.0052:.0021)*lid*lid;
   return [x,y-cy,surface(x,y)+depth]
  },(u,t)=>[sin((u-.5)*PI),(b*t-border)/core])
 }
 const open=patch(1),half=patch(.53),shut=patch(.001);
 for(const attr of ['position','normal'])open.morphAttributes[attr]=[half.attributes[attr],shut.attributes[attr]];
 const eyeMesh=mesh(socket,open,optic),closedMesh=mesh(closed,shut,optic);
 for(const o of [eyeMesh,closedMesh]){
  o.castShadow=o.receiveShadow=false;
  o.onBeforeRender=()=>{
   aperture.value=o===closedMesh?0:socket.aperture??1;
   // Durante la duda, la mirada vuelve al adulto que está a su lado.
   const doubt=features.parent.userData.moods[2].visible;
   focus.value.z=-s*.139+gaze.rotation.y*.806+(doubt?.204:0);
   focus.value.w=.004-gaze.rotation.x*.739+(doubt?.254:0);
  }
 }
 socket.open=f=>{
  const t=socket.aperture=clamp(f);
  eyeMesh.morphTargetInfluences[0]=t>.53?(1-t)/.47:t/.53;
  eyeMesh.morphTargetInfluences[1]=max(0,1-t/.53)
 };
 closed.visible=false;socket.lid=closed;socket.gaze=gaze;return socket
}
// Superficie continua hasta el puente nasal y el borde de la boca, sin
// insertos de nariz. Las curvas de perfil controlan pómulo, sien y mentón.
function boyHead(p,eyes){
 const h=group(p,0,.624,.03),features=group(h);
 // El óvalo se afina hacia el mentón. Las tangentes a ambos lados de
 // los labios siguen la curva del maxilar, incluso al cerrar la sonrisa.
 const rows=[
  [-.039,.004,.008,.18],[-.034,.041,.07,.157],[-.018,.08,.134,.129],[.003,.117,.184,.101],
  [.036,.176,.235,.066],[.085,.245,.27,.041],[.143,.292,.292,.026],[.197,.305,.307,.016],
  [.253,.308,.312,.01],[.323,.309,.32,.003],[.397,.318,.329,0],
  [.514,.324,.318,0],[.667,.25,.255,0],[.764,.001,.001,0]
 ];
 function sculpt(x,y){
  const a=abs(x);
  // Dorso corto, punta de sección redonda y dos alas que se funden
  // en el mismo plano que las mejillas. Única concavidad en las narinas.
  const bridge=.022*bell(x/.038,(y-.281)/.078)+.007*bell(x/.068,(y-.237)/.07);
  const radius=(x/.053)**2+((y-.227)/.0415)**2;
  const bulb=.055*Math.exp(-.46*radius-.446*radius*radius);
  const septum=.006*bell(x/.018,(y-.196)/.015);
  const ala=.026*bell((a-.048)/.0215,(y-.218)/.022)-.0047*bell((a-.066)/.008,(y-.218)/.017);
  const nostril=-.0064*bell((a-.033)/.012,(y-.202-.121*(a-.033))/.008)-.0038*bell(x/.048,(y-.191)/.0067);
  const muzzle=.017*bell(x/.124,(y-.135)/.074)-.0031*bell(x/.083,(y-.112)/.02);
  const philtrum=.0029*bell((a-.018)/.011,(y-.17)/.021)-.0019*bell(x/.009,(y-.172)/.021);
  const upperLip=.008*bell(x/.104,(y-.145-.022*(x/.127)**2)/.021);
  const lip=.0136*bell(x/.105,(y-.077-.067*(x/.129)**2)/.024);
  const chin=.008*bell(x/.074,(y-.019)/.033);
  // El carrillo se ensancha por debajo del ojo, sin hendidura en la comisura.
  const cheek=.033*bell((a-.17)/.097,(y-.174)/.082)+.017*bell((a-.175)/.091,(y-.23)/.063);
  const eye=-.011*bell((a-.141)/.094,(y-.331)/.064)+.011*bell((a-.133)/.107,(y-.408)/.052);
  return bridge+bulb+septum+ala+nostril+muzzle+philtrum+lip+upperLip+chin+cheek+eye
 }
 function surface(x,y){
  let [w,d,z]=profile(rows,y);return z+d*sqrt(max(0,1-(x/w)**2))+sculpt(x,y)
 }
 // Distribución longitudinal más densa en el tercio medio del rostro.
 const nx=mobileDevice?114:150,ny=mobileDevice?87:111;
 const face=grid(nx,ny,(u,t)=>{
  const q=TAU*(u-.5),a=q-.707*sin(q)-.038*sin(2*q),y=-.039+.803*t-.083*sin(PI*t)+.012*sin(2*PI*t);
  const [w,d,z]=profile(rows,y),x=sin(a)*w;
  return [x,y,z+d*cos(a)+(cos(a)>0?sculpt(x,y):0)]
 });
 const shades=[0xeea76b,0xb9613e,0xd57452,0x983f20,0xffbd8c,0x934a30,0x652817,0xa34832,0xffd8a1,0xe88b62].map(col);
 painted(face,(x,y,z)=>{
  const a=abs(x),smile=a/.13;
  const warm=.364*bell((a-.193)/.11,(y-.201)/.082)+.32*bell(x/.078,(y-.226)/.05);
  const nostril=clamp(.44*bell((a-.035)/.016,(y-.203)/.009)+.16*bell(x/.044,(y-.196)/.013));
  const occlusion=.505*bell((a-.134)/.114,(y-.364)/.069)+.112*bell((a-.124)/.105,(y-.299)/.089);
  const visor=.87*ease(clamp((y-.332)/.174))+.55*ease(clamp((.062-y)/.063));
  const lips=clamp(.192*bell(x/.126,(y-.124-.026*smile*smile)/.018)+.156*bell(x/.094,(y-.081-.054*smile*smile)/.018));
  const tone=shades[0].clone()
   .lerp(shades[1],.66*ease(clamp((.28-z)*3.67)))
   .lerp(shades[2],warm)
   .lerp(shades[3],occlusion)
   .lerp(shades[4],.116*bell((a-.187)/.081,(y-.231)/.045))
   .lerp(shades[5],visor)
   .lerp(shades[6],nostril)
   .lerp(shades[7],lips)
   .lerp(shades[8],.205*bell(x/.034,(y-.238)/.022)+.083*bell(x/.074,(y-.048)/.039));
  return tone.multiplyScalar(1-.074*bell(x/.061,(y-.202)/.015))
 });
 const skinTone=complexion.clone();
 skinTone.specular.set(0x22130f);skinTone.shininess=20;
 skinTone.customProgramCacheKey=()=> 'nico::piel9';
 skinTone.onBeforeCompile=shader=>{
  complexion.onBeforeCompile(shader);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   // Acabado mate de la piel, sin alterar las luces ni las sombras del escenario.
   outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(1.1,1.05,1.),.23);
   #include <opaque_fragment>`)
 };
 const portrait=portraitMesh(h,face,skinTone,nx,ny);portrait.receiveShadow=false;
 // Las mejillas tienen una posición de reposo y otra elevada al sonreír.
 const psFace=face.attributes.position,rest=psFace.clone();
 for(let i=0;i<psFace.count;i++){
  const x=psFace.getX(i),y=psFace.getY(i),z=psFace.getZ(i);
  if(z<.065||y>.255||y<.074)continue;
  const t=bell((abs(x)-.203)/.067,(y-.179)/.051)*ease(clamp((abs(x)-.121)/.075))*ease(clamp((.255-y)/.04))*ease(clamp((y-.074)/.046));
  rest.setXYZ(i,x,y-.0057*t,z-.0031*t)
 }
 // Las normales del carrillo acompañan el gesto. Solo se calculan al construirlo.
 const relaxedSkin=new T.BufferGeometry();
 relaxedSkin.setIndex(face.index);relaxedSkin.setAttribute('position',rest);relaxedSkin.computeVertexNormals();
 face.morphAttributes.position=[rest];face.morphAttributes.normal=[relaxedSkin.attributes.normal];portrait.updateMorphTargets();
 for(const s of sides){
  const ear=group(h,s*.333,.278,-.014);
  if(s>0)h.userData.ear=ear;ear.rotation.z=-s*.277;
  shellEar(ear,s);
  const e=nicoEye(surface,features,s);eyes.push(e);
  const brow=group(features,s*.135,.441,0);
  // Arco de ceja continuo y ahusado al final, con fibras orientadas.
  function browPoint(t,off=0){
   const x=(.062+.165*t)*s,y=.421+.027*sin(PI*t)-.022*t*t+.002*s+off;
   return [x-.135*s,y-.441,surface(x,y)+.0041]
  }
  const points=Array.from({length:13},(_,i)=>browPoint(i/12));
  const width=t=>.00028+.0221*pow(clamp(t/.097),.53)*pow(1-t,.448);
  strand(brow,0x201312,points,width,t=>.69*width(t),21,9);
  const browPatch=batch(brow);e.brow=brow;
  const neutral=browPatch.geometry.attributes.position,question=neutral.clone(),high=neutral.clone();
  for(let i=0;i<neutral.count;i++){
   const x=neutral.getX(i),y=neutral.getY(i),z=neutral.getZ(i);
   const u=clamp((x*s+.078)/.175),inner=1-u;
   // La ceja levantada y la otra más horizontal distinguen la duda del sobresalto.
   const lift=(s>0?.003:-.018)+(.018-.011*s)*inner*inner-(s>0?.015:.021)*sin(PI*u);
   const liftOpen=-.009*sin(PI*u)-.011*inner;
   const follow=(delta)=>z+surface(x+.135*s,y+.441+delta)-surface(x+.135*s,y+.441);
   question.setXYZ(i,x,y+lift,follow(lift));
   high.setXYZ(i,x,y+liftOpen,follow(liftOpen))
  }
  browPatch.geometry.morphAttributes.position=[question,high];browPatch.updateMorphTargets();
  browPatch.onBeforeRender=()=>{
   browPatch.morphTargetInfluences[0]=sorry.visible?1:0;
   browPatch.morphTargetInfluences[1]=surprise.visible?1:0
  };
  // La aleta nasal se talla en la piel. Las dos sombras siguen su concavidad.
  const nose=Array.from({length:9},(_,i)=>{
   const u=i/8-.5,x=(.036+.021*u)*s,y=.201+.0032*sin(PI*(u+.5))+.0028*u;
   return [x,y,surface(x,y)+.0011]
  });
  strand(features,0x9d4e30,nose,t=>.00027+.00265*sin(t*PI),.0019,11,6);
  const fold=Array.from({length:16},(_,i)=>{
   const q=i/15*1.82-.912,x=.134+.0805*q,y=.319+.082*pow(1-q*q,.551)+s*.0011-.004*q*q;
   return [x*s,y,surface(x,y)+.0006]
  });
  strand(features,0xcd8054,fold,t=>.0002+.0019*sin(t*PI),.0015,17,5);
 }
 // Tres curvas de expresión comparten topología. La mucosa y los labios
 // giran hacia el interior en la comisura, sin surcos en los carrillos.
 const smile=group(features);
 function smilePatch(state){
  const closed=state===1,joy=state===2;
  const w=closed?.093:joy?.135:.126;
  const aperture=closed?.0014:joy?.087:.057;
  const idx=[],xyz=[],rgb=[];
  function lip(a,t,z){
   const x=w*a,quad=max(0,1-a*a),r=pow(quad,.812);
   const border=closed?.133:joy?.17:.166;
   const line=border+(closed?.0027:joy?.003:.0029)*a-r*(closed?.014:joy?.025:.028);
   const y=line-aperture*t*r;
   const rise=.0009+.0006*r;
   return [x,y,surface(x,y)+rise+z]
  }
  const layer=(cols,rows,fn)=>{
   const start=xyz.length/3;
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const a=sin((i/cols-.5)*PI),t=j/rows,k=start+j*(cols+1)+i;
    const [p,color]=fn(a,t);xyz.push(...p);color.toArray(rgb,k*3);
    if(j&&i)idx.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1)
   }
  };
  // Profundidad gradual de la cavidad. Los dientes se ocultan al cerrar.
  layer(44,7,(a,t)=>[lip(a,t,-.0008*sin(PI*t)),col(0x391619).lerp(col(0x601e1e),t**2*(1-a*a))]);
  layer(46,5,(a,t)=>{
   const arc=pow(max(0,1-a**8),.521);
   const amt=joy?.249:.291;
   const ty=.043+amt*(.53+arc*(t-.53))*(1+.197*a*a)-.016*t*pow(cos(a*4.5*PI),14);
   const color=col(0xfff5e6).lerp(col(0xb67b63),.51*pow(abs(a),3)+.116*(1-t));
   return [lip(.805*a,ty,closed?-.006:.00063+.00079*sin(PI*t)),color]
  });
  layer(26,4,(a,t)=>{
   const mid=1-a*a;
   return [lip(a*(joy?.729:.674),1-(1-t)*(joy?.32:.245)*pow(mid,.735),closed?-.006:.00071+.0004*mid),col(0xd76255).lerp(col(0x812730),t*.66+a*a*.25)]
  });
  for(const high of [true,false]){
   layer(44,8,(a,t)=>{
    const k=high?1-t:t,fall=pow(max(0,1-a*a),.643);
    const p=lip(a,high?0:1,0),x=p[0];
    const edge=high?.012+.0031*bell((abs(a)-.194)/.124,0):-.018;
    const y=p[1]+edge*fall*k;
    const arch=(high?.0038:.005)*sin(k*PI);
    const z=surface(x,y)+(.0022+fall*arch)*(1-k*k)-k**4*.0028;
    const shade=col(high?0x963922:0xc66140).lerp(col(high?0xd57546:0xffa775),ease(clamp(k*1.7)));
    shade.lerp(col(0xefa16a),ease(k)*.829);
    return [[x,y,z],shade]
   })
  }
  const g=new T.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.computeVertexNormals();return g
 }
 const smiling=smilePatch(0),quiet=smilePatch(1),laugh=smilePatch(2);
 for(const at of ['position','normal'])smiling.morphAttributes[at]=[quiet.attributes[at],laugh.attributes[at]];
 const lips=mesh(smile,smiling,batchMat);
 h.relax=amount=>{
  const t=clamp(amount);
  lips.morphTargetInfluences[0]=t*(.593+.407*t);
  lips.morphTargetInfluences[1]=0;
  portrait.morphTargetInfluences[0]=clamp(amount*1.27)
 };
 const surprise=group(features);
 // Un óvalo vertical con el labio superior más estrecho al tomar aire.
 function gasp(a,r=1,d=.0023){
  const x=.043*cos(a)*r*(1-.076*sin(a)),y=.11+.05*sin(a)*r;
  return [x,y,surface(x,y)+d]
 }
 mesh(surprise,grid(36,6,(u,t)=>gasp(u*TAU,t)),0x461316);
 mesh(surprise,grid(23,3,(u,t)=>gasp(PI*(1.178+.634*u),1-t*.432*sin(PI*u),.004)),0xc45649);
 for(const s of sides){
  const profile=Array.from({length:17},(_,i)=>gasp(s*PI*i/16));
  strand(surprise,s>0?0x853b24:0xda8262,profile,t=>.00035+(.0032-.00077*s)*sin(PI*t),.0026,18,6)
 }
 batch(surprise);surprise.visible=false;
 const sorry=group(features);
 const little=(u,q)=>{
  const t=u*2-1,x=.083*t,y=.127-.012*t*t+.005*t-.009*q*(1-t*t);
  return [x,y,surface(x,y)+.0036-.001*q]
 };
 for(const s of [0,1])strand(sorry,s?0xe08a66:0x6c271e,Array.from({length:17},(_,i)=>little(i/16,s)),t=>.00073+(.0033+.002*s)*sin(t*PI)**.672,s?.0041:.0037,20,6);
 batch(sorry);sorry.visible=false;
 h.userData.moods=[smile,surprise,sorry];
 h.celebrate=amount=>{
  if(!amount)return;
  const joy=ease(clamp(amount));
  lips.morphTargetInfluences[0]*=1-joy;lips.morphTargetInfluences[1]=joy;
  for(const e of eyes){
   e.open(1-joy);if(joy>.755){e.visible=false;e.lid.visible=true}
  }
 };
 const locks=group(h);
 // Banda occipital continua. El peine sigue la tangente de cada mechón
 // en 3D y no requiere animar texturas ni modificar la luz del escenario.
 const base=grid(40,13,(u,t)=>{
  const a=TAU*(u-.5),front=smoothstepHair(cos(a)),y=mix(.172+.326*front+.021*cos(4*a),.62,t);
  const fit=1-.18*bell((y-.17)/.101,0)-.11*t**3;
  const width=.353*fit,depth=.359*fit;
  return [width*sin(a),y,depth*cos(a)-.021]
 });
 function smoothstepHair(n){return ease(clamp((n+.034)*1.377))}
 mesh(locks,base,0x160f10).geometry.userData.row=40;
 const rPick=seed(2248);
 function tress(points,r,depth,axis,color,turn=.48,short=false){
  const path=new T.CatmullRomCurve3(points.map(a=>v(...a)));
  const n=short?6:mobileDevice?8:12,m=short?6:mobileDevice?8:12;
  const normal=v(...axis),side=v(),out=v(),tangent=v(),centre=v();
  const off=rPick()*TAU;
  const g=grid(n,m,(u,t,i,j)=>{
   if(!i){
    path.getPointAt(t,centre);path.getTangentAt(t,tangent);
    side.crossVectors(normal,tangent).normalize().applyAxisAngle(tangent,t*turn);
    out.crossVectors(tangent,side).normalize()
   }
   const a=TAU*u+.193*sin(t*PI+off),groove=1+.067*cos(3*a+off)+.033*sin(5*a-t*1.4);
   const taper=.003+pow(max(.0001,sin((.19+.81*t)*PI)),.819);
   return centre.clone().addScaledVector(side,r*taper*cos(a)*groove).addScaledVector(out,depth*taper*sin(a)*groove).toArray()
  });
  g.userData.row=n;mesh(locks,g,color)
 }
 const tones=[0x160f10,0x211213,0x271714,0x211613,0x301d17];
 for(let j=-6;j<=6;j++){
  const a=j*.225,swirl=.129*sin(a*4+.67),capY=.137+rPick()*.041+.124*(a/1.4)**2;
  const radial=[sin(a),0,-cos(a)];
  const at=(b,y,d)=>[sin(a+b)*d,y,-cos(a+b)*d-.024];
  tress([at(-.051,.539,.313),at(.041,.414,.356),at(swirl,.289,.347),at(swirl*.74-.063,capY+.023,.327),at(swirl-.113,capY,.294)],.079+rPick()*.019,.037,radial,tones[(j+6)%4],.11);
  const k=rPick()*.052,twist=.19*cos(2*a+.49);
  tress([at(.141,.53,.349),at(.039,.424,.369),at(.123+twist,.313-k,.36),at(.154+twist,.216+.057*a*a-k,.329),at(.011+twist,.211+.078*a*a-k,.362)],.041+rPick()*.017,.024,radial,tones[(j+9)%5],.61);
  if(abs(j)<5)tress([at(.086,.489,.359),at(.131,.416,.38),at(.105+twist,.367,.379),at(twist+.18,.266,.351)],.017,.011,radial,tones[4],-.51,true)
 }
 for(const s of sides){
  const axis=[s,0,.234];
  tress([[.27*s,.546,.164],[.317*s,.428,.107],[.334*s,.353,.092],[.302*s,.27,.127]],.072,.033,axis,tones[1],.31);
  tress([[.282*s,.546,.194],[.317*s,.443,.166],[.318*s,.397,.143],[.289*s,.324,.142]],.046,.021,axis,tones[2],.18);
  for(let j=0;j<4;j++){
   const z=.127-.063*j,yy=.438-.016*j;
   tress([[.278*s,.579,z],[.334*s,.488,z-.02],[.373*s,yy,z-.028],[s*(.413+.011*sin(j*2)),yy-.02,z-.079],[s*(.437-.007*j),yy+.032,z-.108]],.043+.006*j,.026,axis,tones[(j+2)%4],s*1.57);
   tress([[.332*s,.49,z],[.372*s,.444,z-.053],[.401*s,.413-.021*j,z-.067],[s*(.438-.008*j),.466-.017*j,z-.109]],.013,.017,axis,tones[2+j%3],s*.67,true)
  }
 }
 // Flequillo barrido, raíz alta y puntas desiguales que enmarcan la cara.
 const bangs=[
 [[.15,.631,.23],[.09,.545,.282],[.012,.54,.325],[-.158,.547,.284],[-.288,.499,.177],[-.338,.415,.092]],
 [[.15,.609,.235],[.073,.55,.302],[-.05,.527,.335],[-.162,.499,.295],[-.262,.479,.22]],
 [[.154,.618,.226],[.103,.545,.308],[.046,.494,.351],[.004,.462,.349],[-.044,.451,.334]],
 [[.124,.591,.293],[.161,.536,.309],[.215,.521,.265],[.268,.487,.201],[.326,.417,.117]],
 [[.182,.59,.19],[.218,.523,.252],[.275,.488,.208],[.344,.467,.143],[.417,.484,.099]]
 ];
 for(const [i,path] of bangs.entries()){
  tress(path,[.078,.05,.045,.072,.049][i],[.049,.036,.034,.046,.036][i],[.05,0,1],tones[[1,3,2,1,3][i]],i<3?-.42:.417);
  const fade=path.map(([x,y,z],j)=>[x-.017*sin(j),y+.009*sin(j*1.12+i),z+.021*sin(PI*j/(path.length-1))]);
  tress(fade,.019,.017,[0,0,1],tones[4],.54,true)
 }
 // Conservar los mechones y sus dos niveles de detalle sin la trama de fibras finas.
 const mane=locksBatch(locks);
 const hairFinish=hairLight.clone();
 hairFinish.customProgramCacheKey=()=> 'nico::mate';
 hairFinish.onBeforeCompile=shader=>{
  hairLight.onBeforeCompile(shader);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight=.663*outgoingLight+.127*diffuseColor.rgb;
   #include <opaque_fragment>`)
 };
 mane.material=hairFinish;
 cap(h,false);batch(features);
 h.detail=show=>{features.visible=show;portrait.detail(show);mane.detail(show)};
 return h
}

