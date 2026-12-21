'use strict';
// Canal de sombreado cocido en cada pieza. Se conserva al cambiar los
// colores del uniforme porque no forma parte de la paleta de tintes.
const tailored=velvet.clone();
tailored.customProgramCacheKey=()=> 'sarga-v9';
tailored.onBeforeCompile=s=>{
 velvet.onBeforeCompile(s);
 s.vertexShader='attribute vec2 tailoring; varying vec2 dyeValue;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n dyeValue=tailoring;');
 s.fragmentShader='varying vec2 dyeValue;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float value=.18+.87*dyeValue.x;
   float metal=step(.87,dyeValue.y);
   float leather=smoothstep(.363,.53,dyeValue.y)*(1.-metal);
   vec3 viewDLA=normalize(vViewPosition),keyDLA=normalize(directionalLights[0].direction+viewDLA);
   float facing=max(0.,dot(normal,keyDLA));
   float fold=1.-abs(dot(normal,viewDLA));
   float relief=.115*sin(dot(vec3(553.,681.,-79.),xyz))*weave;
   vec3 thread=vec3(.016,.016,.02)*pow(abs(dot(normal,normalize(vec3(-.55,.33,.47)))),4.);
   vec3 goldSpark=metal*vec3(.82,.611,.28)*pow(facing,18.);
   vec3 leatherSpark=leather*vec3(.087,.079,.065)*pow(facing,15.)*(1.+relief);
   outgoingLight=(outgoingLight+thread*(.454+.78*fold))*(1.39*value)+leatherSpark+goldSpark;
   outgoingLight*=1.+(1.-metal)*relief;
   #include <opaque_fragment>`)
};
function finishTailor(g,fn){
 // Los hilvanes diminutos solo se dibujan en el primer plano.
 const index=g.children.some(o=>o.geometry?.userData?.row)?reducedSet(g):null;
 if(index){
  const omit=new Set();let offset=0;
  for(const obj of g.children){
   if(!obj.isMesh||mats.get(obj.material.color?.getHex())!==obj.material)continue;
   const count=obj.geometry.attributes.position.count;
   if(obj.geometry.userData.stitches)for(let i=0;i<count;i++)omit.add(offset+i);
   offset+=count
  }
  if(omit.size){
   let size=0;
   for(let i=0;i<index.length;i+=3){
    if(omit.has(index[i]))continue;
    index[size++]=index[i];index[size++]=index[i+1];index[size++]=index[i+2]
   }
   index.length=size
  }
 }
 const o=batch(g);if(!o)return;
 const q=o.geometry,p=q.attributes.position,n=q.attributes.normal;
 // La segunda componente define la superficie antes de teñir la skin.
 const ao=new Uint8Array(p.count*2),parts=q.attributes.color;
 const pigment=col(0),hide=new Set([0x16151a,0x25232a,0x18171c,0x1b1b21,0x0d0d14,0x292931,0x303036]);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const light=clamp((.868+.13*n.getY(i)-.063*abs(n.getX(i)))*fn(x,y,z));
  ao[2*i]=Math.round(255*light);
  pigment.fromBufferAttribute(parts,i);
  ao[2*i+1]=pigment.r>.238&&pigment.b<.173&&pigment.g>.074&&pigment.g<pigment.r*.74?255:hide.has(pigment.getHex())?154:0
 }
 q.setAttribute('tailoring',new T.BufferAttribute(ao,2,true));
 o.material=tailored;attachReduced(o,index)
}
// El paño se comprime de forma no radial en el interior de codos y rodillas.
// Una serie de pliegues diagonales deja la zona de unión suave y continua.
function tailoredSleeve(p,c,shape,n,m,s,folds,power=1){
 const g=polish(p,shape,mobileDevice?16:n,mobileDevice?Math.ceil(m*.755):m,power),ps=g.attributes.position;
 g.userData.row=mobileDevice?16:n;
 for(let i=0;i<ps.count;i++){
  const x=ps.getX(i),z=ps.getZ(i),y=ps.getY(i),r=max(.001,Math.hypot(x,z));
  const nx=s*x/r,nz=z/r;
  let displacement=0;
  for(const [h,slope,thickness,amp,angle] of folds){
   const centre=(y-h-x*s*slope-.142*z)/thickness;
   const w=clamp(.56+.48*(cos(angle)*nx+sin(angle)*nz));
   displacement+=.716*amp*w*(bell(centre+.42,0)-.77*bell((centre-1.18)*1.226,0))
  }
  const delta=1+displacement/r;
  ps.setXYZ(i,x*delta,y,z*delta)
 }
 g.computeVertexNormals();
 return mesh(p,g,c)
}

// Pespunta plana. Cada hilván tiene perfil de losange y comparte lote con
// la prenda, también cuando la paleta cambia en el probador.
function topstitch(parent,color,points,count,width=.0017,axis=[0,0,1]){
 const curve=new T.CatmullRomCurve3(points.map(x=>v(...x)));
 const normal=v(...axis),strip=[],idx=[];
 const side=v(),spot=v(),start=v(),end=v();
 for(let i=0;i<count;i++){
  const base=strip.length/3;
  curve.getPointAt((i+.155)/count,start);curve.getPointAt((i+.821)/count,end);
  side.subVectors(end,start).normalize().cross(normal).multiplyScalar(width);
  spot.lerpVectors(start,end,.54);
  strip.push(...start.toArray(),...spot.sub(side).toArray(),...end.toArray(),...spot.addScaledVector(side,2).toArray());
  idx.push(base,base+1,base+2,base,base+2,base+3)
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(strip,3));g.setIndex(idx);g.computeVertexNormals();
 g.userData.stitches=true;mesh(parent,g,color)
}
function pack(p,owl){
 const g=group(p,0,owl?.316:.304,owl?-.421:-.186);g.name="mochila";
 g.rotation.y=PI;if(owl)g.scale.set(1.48,1.28,1.24);
 mesh(g,polish(g,[[-.263,.024,.026],[-.247,.162,.096],[-.181,.222,.122],[.036,.223,.118],[.146,.206,.109],[.216,.174,.093],[.251,.109,.065],[.266,.015,.014]],24,17,.74),0x0d0d14);
 // Cara acolchada. El refuerzo de cuero se amolda al escudo central.
 const backRows=[[-.216,.137,.063],[-.183,.196,.099],[-.021,.206,.116],[.104,.199,.111],[.163,.181,.106],[.211,.13,.087],[.233,.032,.042]];
 const pad=(a,t,dz=0)=>{
  const y=mix(-.216,.233,t),[width,depth]=profile(backRows,y),sp=n=>Math.sign(n)*pow(abs(n),.663);
  const x=width*sp(sin(a)),r=Math.hypot(x,y-.073);
  const emboss=.008*bell((r-.135)/.019,0)-.007*bell((r-.111)/.008,0)-.008*bell((r-.07)/.061,0);
  return [x,y,.038+depth*sp(cos(a))+(emboss+dz)*max(cos(a),0)]
 };
 const span=mobileDevice?24:34;
 mesh(g,grid(span,mobileDevice?15:23,(u,t)=>pad((u-.5)*TAU,t)),0x292931).geometry.userData.row=span;
 // Ribete de lona cosido al refuerzo circular.
 for(const s of sides){
  const edge=Array.from({length:17},(_,i)=>pad(s*(.949-.173*i/16),.326+.616*i/16,.008));
  line(g,0x16151a,edge,.009,16,5);
  topstitch(g,0x897454,edge.map(([x,y,z])=>[x-.006*s,y,z+.008]),22,.0022);
  line(g,0x0d0d14,[[s*.131,-.023,.142],[s*.167,.047,.135],[s*.152,.145,.124],[s*.099,.189,.117],[0,.209,.112]],.0068,12,5)
 }
 // El escudo descansa sobre un parche curvo continuo, también al mirarlo de perfil.
 const patch=grid(38,6,(u,t)=>{
  const angle=TAU*u,r=.117*t,x=r*cos(angle),y=.073+r*sin(angle);
  return [x,y,.156-(.035+.02*max(0,sin(angle)))*ease(clamp((t-.923)/.077))]
 });
 patch.userData.row=38;mesh(g,patch,0x0d0d14);
 const padRim=Array.from({length:31},(_,i)=>[.107*cos(TAU*i/30),.073+.107*sin(TAU*i/30),.1578]);
 topstitch(g,0xc49c58,padRim,45,.0026);
 soft(g,0x1b1b21,0,-.126,.126,.375,.192,.119,.57);
 line(g,gold,[[-.18,-.056,.137],[-.13,-.035,.175],[0,-.034,.184],[.132,-.035,.175],[.18,-.056,.137]],.007);
 soft(g,gold,-.12,-.062,.181,.016,.046,.012);
 badge(g,0,.073,.157,.099,emblem);
 mesh(g,new T.TorusGeometry(.101,.0046,5,36),0xbd8436,0,.073,.156);
 for(let s of sides){
  line(g,0x966531,[[.179*s,-.164,.153],[.146*s,-.198,.168],[0,-.212,.18]],.0043);
  line(g,0x3d3936,[[.173*s,-.072,.153],[.114*s,-.077,.187],[0,-.115,.189]],.004);
  line(g,0xb77936,[[.195*s,-.046,.093],[.182*s,.133,.094],[.125*s,.191,.095],[0,.208,.11]],.005);
  buckle(g,s*.146,-.128,.182,.048);
  soft(g,0x0f1016,.145*s,-.13,.171,.033,.137,.014);
  // Vuelta del bolsillo y presillas de refuerzo en ambos costados.
  const border=[[.159*s,-.061,.17],[.111*s,-.066,.19],[.073*s,-.084,.193],[0,-.109,.195]];
  strand(g,0x25232a,border,.009,.007,10,6);
  topstitch(g,0xa48254,border.map(([x,y,z])=>[x,y+.004,z+.006]),13,.0025);
  const pouch=[[s*.165,-.133,.164],[s*.152,-.177,.184],[s*.113,-.2,.189],[0,-.207,.177]];
  line(g,0x48423a,pouch,.0045,11,5);
  topstitch(g,0x96754a,pouch.map(([x,y,z])=>[x,y+.008,z+.005]),14,.0022);
  box(g,0xe3ac4b,s*.143,-.124,.199,.015,.007,.011);
 }
 for(let j=0;j<17;j++)box(g,0xe2b262,(j-8)*.016,-.037,.184-.011*(1-cos((j-8)*.17)),.009,.011,.008);
 for(const s of sides){
   soft(g,0x1b1b21,s*.209,-.103,.007,.083,.18,.156,.5);
   line(g,0x544738,[[s*.205,-.173,.073],[s*.2,.123,.061],[s*.155,.204,.067],[s*.06,.229,.078]],.007);
 }
 line(g,black,[[-.074,.228,.01],[-.058,.285,.015],[.058,.285,.015],[.074,.228,.01]],.019);
 // Bolsillo con pestaña, dientes de la cremallera, cuerda superior y refuerzos.
 for(let s of sides){
  const top=[[.197*s,-.022,.084],[.192*s,.093,.077],[.149*s,.182,.09],[.084*s,.211,.096],[0,.221,.094]];
  line(g,0x12131b,top,.008,17,5);
  line(g,0xe3a449,top.map(([x,y,z])=>[x,y+.002,z+.008]),.0025,17,4);
  line(g,0x3d3d46,[[.064*s,-.176,.179],[.119*s,-.174,.179],[.135*s,-.152,.183],[.138*s,-.075,.18]],.0045,12,5);
  line(g,0xe9a73d,[[.216*s,-.129,.07],[.249*s,-.087,.046],[.251*s,-.058,.009],[.241*s,-.054,-.042]],.0055,9,5);
  soft(g,0x25252f,.136*s,-.117,.18,.034,.143,.015,.63);
  for(let j=0;j<4;j++)box(g,0x725c43,.149*s,-.158+.021*j,.191,.002,.012,.002)
 }
 // Broche sobre la tapeta, chapa grabada y dos puntadas de remate.
 mesh(g,new T.TorusGeometry(.018,.004,5,12),0xd39233,0,-.124,.197);
 soft(g,0x16151a,0,-.124,.192,.034,.034,.009,.7);
 line(g,0xffce7b,[[-.008,-.121,.2],[0,-.126,.201],[.009,-.121,.2]],.0027,5,4);
 const pull=group(g,-.091,-.055,.196);
 pull.rotation.z=-.61;
 mesh(pull,new T.TorusGeometry(.014,.0035,5,10),0xe6a453);
 soft(pull,0x8d5428,0,-.033,.005,.021,.048,.009);
 box(pull,0xffc974,0,-.041,.01,.018,.004,.004);
 batch(pull);
 finishTailor(g,(x,y,z)=>.94-.34*bell(x/.252,(y-.172)/.051)-.26*bell(x/.147,(y+.084)/.034))
}
function scarf(p,owl){
 const g=group(p,0,owl?.459:.53,.002);g.name='pañuelo';if(owl)g.scale.set(2.215,1.854,2.147);
 // Una sola pañoleta con dobladillo y pliegues cruzados. La insignia sigue la tela.
 const surface=(a,t,pad=0)=>{
  const front=max(cos(a),0),point=pow(front,3.32);
  const hem=.022-.183*point+.013*sin(3*a),height=.134+.011*sin(4*a+1)-.034*front;
  const y=mix(hem,height,t);
  const wave=.537*sin(12*t+1.73*sin(3*a))+.46*sin(19*t-1.53*sin(2*a));
  const flap=.82*bell((t-.63+.133*sin(2*a))/.089,0)-.62*bell((t-.505+.119*sin(2*a))/.052,0);
  const fold=(owl?.006:.014)*(wave+flap)*sin(t*PI);
  const r=.229+.018*sin(PI*t)+fold+pad+(owl?.016*t:0);
  return [r*sin(a),y+(owl?0:.012*t*front),(r+.021)*cos(a)+.012]
 };
 g.userData.surface=surface;
 const cloth=grid(mobileDevice?40:60,mobileDevice?16:22,(u,t)=>surface((u-.5)*TAU,t));
 cloth.userData.row=mobileDevice?40:60;
 mesh(g,cloth,0x18181e);
 for(let [t,color,w] of [[0,0x0e0e15,.006],[.05,0x333137,.0019],[1,0x222025,.008]]){
  line(g,color,Array.from({length:39},(_,i)=>surface(TAU*(i/38-.5),t,.001)),w,54,5)
 }
 oval(g,0x16141a,0,.069,0,.229,.054,.225);
 if(!owl){
  // Remate interior continuo en la escotadura bajo la barbilla.
  mesh(g,polish(g,[[.071,.21,.206],[.106,.212,.191],[.134,.169,.147],[.15,.131,.124]],22,7),0x16141a)
 }
 const stitched=Array.from({length:32},(_,i)=>surface(2.59*(i/31-.5),.075,.006));
 topstitch(g,0x856b4a,stitched,52,.0019);
 line(g,0x4f4140,Array.from({length:33},(_,i)=>surface(PI*(i/32-.5),.093,.0034)),.0019,46,4);
 if(owl)mesh(g,grid(mobileDevice?28:44,mobileDevice?9:12,(u,t)=>{
  const x=.073*t*cos(TAU*u),y=-.031-.085*t*sin(TAU*u),a=Math.asin(x/.252),front=cos(a);
  const hem=.022-.183*pow(front,3.32)+.013*sin(3*a),height=.134+.011*sin(4*a+1)-.034*front;
  const [,,z]=surface(a,(y-hem)/(height-hem),.006);
  return [x,y,z]
 },(u,t)=>[.5+.5*t*cos(TAU*u),.5-.5*t*sin(TAU*u)]),emblem);
 const knot=group(g,.195,.093,-.161);knot.name='knot';
 for(let s of sides){
  mesh(knot,grid(8,9,(u,t)=>{
   const w=sin(TAU*u)*(.008+.041*sin(PI*t)**.613);
   return [.157*t,s*.09*t-.031*t*t+w,.036*cos(TAU*u)*sin(PI*t)+.048*t*sqrt(t)+.017*sin(t*PI)*sin(TAU*u)**2]
  }),ink)
 }
 ball(knot,0x242329,.006,.004,0,.061,.039,.054,13);
 batch(knot);
 finishTailor(g,(x,y,z)=>.98-.428*ease(clamp((y-.015)/.062)))
}

function hand(p,s,open=false){
 const h=group(p,0,-.272,.008);
 const palmShape=open?[[-.114,.017,.044],[-.096,.033,.065],[-.067,.042,.07],[-.042,.041,.061],[-.019,.045,.054],[.041,.052,.051]]:
  [[-.099,.027,.041],[-.079,.05,.062],[-.051,.061,.068],[-.026,.057,.059],[-.019,.055,.055],[.041,.052,.051]];
 const palm=polish(h,palmShape,20,14,.928),pa=palm.attributes.position;
 for(let i=0;i<pa.count;i++){
  const x=s*pa.getX(i),y=pa.getY(i),z=pa.getZ(i);
  const pads=.009*bell((y+.046)/.026,(z-.029)/.026)+.006*bell((y+.067)/.024,(z+.034)/.023);
  const groove=.006*bell((y+.068-.246*z)/.008,z/.05);
  const web=.004*sin(z*177+.54)*bell((y+.082)/.019,0);
  pa.setX(i,s*(x+(x<0?groove-pads:web)))
 }
 palm.computeVertexNormals();palm.userData.row=20;mesh(h,palm,skin);
 // Las uñas y pliegues tienen el mismo índice anatómico abiertos o cerrados.
 // El marco relativo del dedo evita que la uña rote hacia la palma al saludar.
 const palette=[0xf5a86b,0xc86c48,0xffc39a,0xf6ae88,0xffd7ad].map(col);
 const colors=[];
 for(let i=0;i<pa.count;i++){
  const x=pa.getX(i)*s,y=pa.getY(i),z=pa.getZ(i);
  const crease=.473*bell((y+.068-.246*z)/.01,(x+.036)/.023);
  const joint=.44*bell((y+.092)/.026,x/.037)+.5*bell((y+.014)/.025,z/.067);
  colors.push(...palette[0].clone().lerp(palette[1],clamp(joint+crease)).toArray())
 }
 function digit(path,r,zWidth,thumb=false){
  const spline=new T.CatmullRomCurve3(path.map(a=>v(...a)));
  const center=v(),axis=v(),top=v(),side=v(),across=thumb?v(-s*.45,.706,.498):v(0,0,s);
  const n=mobileDevice?10:12,m=mobileDevice?13:17;
  const geo=grid(n,m,(u,t,i)=>{
   if(!i){
    spline.getPointAt(t,center);spline.getTangentAt(t,axis);
    top.crossVectors(across,axis).normalize();
    side.crossVectors(axis,top).normalize()
   }
   const a=(u-.5)*TAU,knuckle=bell((t-.344)/.103,0)+.631*bell((t-.694)/.079,0);
   const curve=clamp((t-.803)/.197),attenuation=sqrt(max(.0001,1-curve*curve));
   const nail=bell(a/.659,(t-.821)/.11);
   const wrinkle=bell((t-.626)/.044,0)*max(0,-cos(a));
   const w=attenuation*(1.048-.21*t+.088*knuckle-.071*wrinkle);
   const tint=palette[0].clone()
    .lerp(palette[1],clamp(.39*(1-t)+.72*wrinkle+.269*knuckle+.118*(1-cos(a))))
    .lerp(palette[3],.473*bell((t-.899)/.216,a/2))
    .lerp(palette[2],.949*ease(clamp(nail*2.62-.221)))
    .lerp(palette[4],.726*bell((t-.926)/.031,a/.538));
   colors.push(...tint.toArray());
   return center.clone().addScaledVector(top,r*w*cos(a)+nail*.0019).addScaledVector(side,zWidth*w*sin(a)).toArray()
  });
  geo.userData.row=n;mesh(h,geo,skin)
 }
 for(let j=0;j<4;j++){
  const z=.049-.032*j,t=.127-.009*abs(j-1),w=.0216-.00123*j;
  const d=[.208,.223,.205,.177][j],fan=[.087,.023,-.037,-.092][j];
  const finger=open?[[.003*s,-.069,z],[.007*s,-.103,z*1.13],[.006*s,-d*.721,mix(z,fan,.51)],[-.002*s,-d*.897,mix(z,fan,.862)],[-.011*s,-d,fan]]:
   [[s*.032,-.058,z-.004],[s*.038,-.09,z],[s*.015,-t+.006,z],[s*-.017,-t+.002,z],[s*-.04,-t+.029,z-.002]];
  digit(finger,w,.0196-.00084*j)
 }
 const thumb=open?[[-.017*s,-.031,.019],[-.028*s,-.053,.06],[-.03*s,-.069,.092],[-.047*s,-.097,.127]]:
  [[-.014*s,-.031,.036],[-.034*s,-.056,.067],[-.047*s,-.08,.051],[-.039*s,-.105,.017]];
 digit(thumb,.029,.026,true);
 if(open)h.userData.digits=h.children.map(m=>m.geometry.attributes.position.count);
 const index=reducedSet(h),handBatch=batch(h);handBatch.geometry.attributes.color.array.set(colors);
 attachReduced(handBatch,index);
 return h
}
function sneaker(q,s){
 // Horma continua desde el talón a la puntera. Un leve arqueo libera
 // el centro de la suela y permite leer el paso al ver al corredor de espaldas.
 const last=[[-.149,.001,.001,-.042],[-.132,.082,.071,.003],[-.084,.105,.096,.012],[.023,.111,.097,.012],[.106,.113,.069,-.009],[.174,.121,.055,-.025],[.229,.103,.046,-.031],[.263,.001,.001,-.043]];
 const sp=a=>Math.sign(a)*pow(abs(a),.635);
 const shoe=(a,z,sole=0)=>{
  const [width,h,offset]=profile(last,z),lift=.012*bell(z/.069,0)+.027*ease(clamp((z-.179)/.09));
  if(!sole)return [width*sp(cos(a)),offset+h*sp(sin(a))+lift,z];
  if(z<-.1489||z>.2629)return [0,(sole===1?-.101:-.069)+lift,z];
  return [(width+.004)*sp(cos(a)),(sole===1?-.101:-.069)+(sole===1?.031:.009)*sp(sin(a))+lift,z]
 };
 for(let i=0;i<3;i++)mesh(q,grid(mobileDevice?14:24,mobileDevice?14:18,(u,t)=>shoe(TAU*u,mix(-.149,.263,t),i)),[0x18171c,ivory,0xd08e38][i]).geometry.userData.row=mobileDevice?14:24;
 // Lengüeta de espuma forrada. La misma horma controla el empeine y el ojal.
 const height=(x,z)=>{
  const [w,h,base]=profile(last,z);
  return base+h*pow(max(0,1-pow(abs(x/w),2/.635)),.635*.5)+.012*bell(z/.069,0)+.027*ease(clamp((z-.179)/.09))
 };
 const tongue=(u,t)=>{
  const x=(u-.5)*(.133+.029*t),z=.179-.141*t+.009*(2*u-1)**2;
  return [x,height(x,z)+.007+.012*sin(PI*u)+.027*t**4,z]
 };
 mesh(q,grid(12,12,tongue),0x25232a).geometry.userData.row=12;
 const toe=Array.from({length:17},(_,i)=>{
  const x=.105*(i/8-1),z=.208-.046*(x/.105)**2;
  return [x,height(x,z)+.002,z]
 });
 line(q,0x25232a,toe,.0056,16,6);
 topstitch(q,0x74615b,toe.map(([x,y,z])=>[x,y+.006,z+.002]),19,.0018,[0,1,0]);
 for(const i of sides){
  // Aletas laterales de cuero modeladas sobre el perfil del calzado.
  const overlay=(u,t)=>{
   const z=mix(-.118,.176,t),angle=mix(-.327,.398-.437*sin(PI*t)+.167*cos(8*t),u);
   const [x,y]=shoe(angle,z);
   return [i*(x+.004),y,z]
  };
  mesh(q,grid(6,16,overlay),0x25232a).geometry.userData.row=6;
  topstitch(q,0x907654,Array.from({length:15},(_,j)=>overlay(.893,j/14)),20,.0021,[1,0,0]);
  const tape=Array.from({length:9},(_,j)=>{
   const z=.188-.136*j/8,x=i*(.067+.011*j/8);
   return [x,height(x,z)+.009,z]
  });
  strand(q,0x25232a,tape,.011,.014,11,6)
 }
 for(const j of sides){
  line(q,j===s?0xffb73e:0x514b43,[[j*.104,.043,-.091],[j*.112,-.006,-.012],[j*.109,.02,.068],[j*.085,.04,.125]],.009);
  line(q,0x413b37,[[j*.114,-.036,.172],[j*.099,.012,.135],[j*.091,.046,.085],[j*.079,.077,.046]],.007);
  for(let i=0;i<4;i++){
   const z=.166-.03*i,x=.067+.003*i,y=height(x,z)+.019;
   ball(q,0xd59743,j*x,y,z,.012,.008,.012,8);
   const lace=Array.from({length:6},(_,k)=>{
    const t=k/5,a=j*(x-.138*t),d=z-.016*t;
    return [a,height(a,d)+.022+(.008+.006*j)*sin(t*PI),d]
   });
   strand(q,0x413c3b,lace,.007,.006,6,5);
  }
 }
 for(let i=0;i<7;i++){
  const z=-.084+i*.045,y=shoe(1.5*PI,z,1)[1];
  box(q,i===2||i===5?0xcca56c:0xe7d4b3,0,y,z,.151,.008,.013)
 }
 line(q,0xffb141,[[-.061,-.018,-.141],[0,-.032,-.151],[.061,-.018,-.141]],.008);
 soft(q,gold,0,.151,.052,.058,.013,.015);

 // Costado de ante, tira del talón y cordones cruzados de dos tonos.
 for(const i of sides){
  strand(q,0x25232a,[[.089*i,.036,-.113],[.11*i,.014,-.062],[.119*i,-.016,.018],[.107*i,.023,.078]],.017,.014,11,5);
  strand(q,0xe3aa4d,[[.096*i,.039,-.11],[.119*i,.011,-.061],[.125*i,-.02,.019],[.11*i,.022,.082]],.006,.005,11,5);
  line(q,0xdac39b,[[.095*i,-.094,.169],[.101*i,-.093,.106],[.112*i,-.085,-.017],[.09*i,-.097,-.112]],.004,10,4);

 }
 soft(q,0x25232a,0,.033,-.136,.064,.139,.027,.49);
 const ribbon=[[0,.075,-.128],[0,.108,-.129],[0,.111,-.145],[0,.087,-.149],[0,.006,-.151]];
 for(const i of sides){
  const rib=ribbon.map(([x,y,z])=>[x+.012*i,y,z]);
  line(q,0x25232a,rib,.0082,9,5);
  topstitch(q,0xc3985a,rib.map(([x,y,z])=>[x,y,z-.008]),8,.002)
 }
 box(q,0xc3985a,0,.026,-.151,.023,.061,.005);
 box(q,0x36291c,0,.023,-.154,.011,.044,.004);
 finishTailor(q,(x,y,z)=>1.01-.29*bell(z/.073,(y-.072)/.037))
}
function boy(p){
 let eyes=[],arms=[],legs=[],chest=group(p);
 mesh(chest,polish(chest,[[-.076,.21,.135],[.026,.222,.151],[.18,.211,.143],[.34,.214,.148],[.475,.232,.142],[.564,.116,.098]],24,22),0x101015);
 mesh(chest,polish(chest,[[-.186,.111,.103],[-.154,.222,.139],[-.085,.249,.156],[0,.225,.14]],22,12),0x18171d);
 oval(chest,skin,0,.568,0,.106,.153,.107);
 const shell=[[-.074,.243,.165],[-.033,.251,.166],[.022,.278,.184],[.086,.277,.185],[.165,.257,.171],[.327,.253,.182],[.453,.28,.175],[.509,.276,.168],[.596,.145,.135]];
 // Cinturilla de punto bajo la chaqueta, con un leve abombamiento frontal.
 mesh(chest,polish(chest,[[-.07,.249,.166],[-.059,.254,.168],[-.017,.258,.172],[.017,.269,.177]],26,8,.868),0x1b1a1f);
 for(let s of sides){
  const panel=(u,t,offset=0)=>{
   let y=mix(-.074,.596,t),[w,d]=profile(shell,y),a=mix(.375-.204*t,PI,u);
   const fall=t-.131-.076*cos(3*a-.56);
   let fold=.014*sin(a*4+46*t)*pow(sin(a),3)*bell((t-.226)/.26,0)
    +.011*sin(fall*62)*bell(fall/.117,(a-.86)/.71)
    +.015*sin(23*t+3*a)*bell((t-.69)/.213,(a-1.046)/.359)
    +.008*sin(a*8.1-2*t)*bell((t-.48)/.27,(a-.47)/.534)
    +.009*bell((t-.27-.214*sin(3*a))/.046,(a-.571)/.34)
    -.014*bell((t-.27-.259*sin(3*a))/.043,(a-.607)/.41)
    +.015*bell((a-.894+.483*t)/.217,(t-.291)/.239);
   return [s*sin(a)*(w+fold+offset),y+.009*sin(3*a+7*t),cos(a)*(d+fold+offset)]
  };
  mesh(chest,grid(mobileDevice?22:31,mobileDevice?28:39,(u,t)=>panel(u,t)),0x222127).geometry.userData.row=mobileDevice?22:31;
  for(let u of [.008,.048,.481])line(chest,u<.01?0xcc873c:0x37353e,Array.from({length:29},(_,i)=>panel(u,i/28,.002)),u<.01?.0083:.0032,32);
  line(chest,0x40383a,Array.from({length:17},(_,i)=>panel(.355*i/16,.081,.003)),.004,17,5);
  line(chest,0x292931,Array.from({length:12},(_,i)=>panel(.044+i*.019,.59+.012*i,.002)),.0038,14,4);
  // Pespuntes sobre el canesú, vista interior y cinturilla de punto.
  topstitch(chest,0x736358,Array.from({length:18},(_,i)=>panel(.037,i/17,.005)),47,.0022);
  topstitch(chest,0x786559,Array.from({length:12},(_,i)=>panel(.044+i*.019,.572+.012*i,.007)),14,.0022);
  const band=grid(19,5,(u,t)=>panel(.018+.352*u,.012+t*.074,.003+.0018*cos(19*PI*u)));
  mesh(chest,band,0x16151a).geometry.userData.row=19;
  line(chest,0x98754c,Array.from({length:11},(_,i)=>panel(.077+.023*i,.041,.008)),.0023,13,4);
  line(chest,0x141317,Array.from({length:21},(_,i)=>panel(.018,i/20,.003)),.0118,21,5);
  for(let i=0;i<37;i++){
   const [x,y,z]=panel(.008,i/36,.008);
   box(chest,0xffc975,x,y,z,.015,.008,.009)
  }
  const pocket=Array.from({length:10},(_,i)=>panel(.263-.0147*i,.136+.028*i,.009));
  line(chest,0x0c0c11,pocket,.017,13,7);
  line(chest,0xffba4b,pocket.map(([x,y,z])=>[x+.006*s,y,z+.012]),.0071,14,6);
  topstitch(chest,0x8c6c4e,Array.from({length:10},(_,i)=>panel(.302-.0147*i,.147+.028*i,.016)),13,.002);
  const pull=pocket[9];box(chest,0xf6bc6e,pull[0]+.007*s,pull[1]-.013,pull[2]+.016,.012,.034,.01);
  const straps=[[.186*s,.19,.124],[.218*s,.374,.147],[.224*s,.524,.109],[.196*s,.582,-.037],[.164*s,.474,-.154]];
  strand(chest,0x16151a,straps,.038,.034,17,9);
  for(let i of sides)line(chest,i===s?0x584936:0x3b3631,[[.21*s+.017*i,.308,.178],[.224*s+.017*i,.456,.168],[.217*s+.017*i,.546,.124]],.0034,10,5);
  topstitch(chest,0x806549,[[.201*s,.273,.167],[.205*s,.354,.182],[.211*s,.463,.169],[.202*s,.524,.142]],19,.0021);
  const clasp=group(chest,s*.213,.357,.182);clasp.rotation.z=-s*.132;clasp.rotation.y=.142*s;
  soft(clasp,0x17151d,0,0,0,.064,.068,.011,.63);
  line(clasp,0xc68d45,[[-.036,.023,.008],[-.024,.03,.009],[.027,.03,.008],[.035,.021,.008],[.035,-.023,.008],[.025,-.03,.008],[-.023,-.03,.008],[-.036,-.024,.008],[-.036,.024,.008]],.0057,19,6);
  rod(clasp,0xffd282,[0,.03,.009],[0,.009,.011],.0038);batch(clasp);
  let u=group(chest,s*.26,.454,0),f=group(u,0,-.285,0);
  tailoredSleeve(u,0x1e1d24,[[-.327,.057,.063],[-.298,.104,.108],[-.245,.111,.119],[-.213,.097,.106],[-.141,.102,.113],[-.051,.107,.12],[.051,.083,.096],[.097,.005,.005]],26,30,s,[[-.212,-.237,.024,.017,.4],[-.136,.361,.021,.012,-.22],[-.248,.119,.015,.013,.73]]);
  tailoredSleeve(f,0x1d1c24,[[-.255,.079,.078],[-.185,.099,.089],[-.153,.107,.103],[-.122,.098,.092],[-.083,.114,.11],[-.008,.107,.105],[.048,.092,.086],[.079,.053,.057],[.093,.002,.003]],24,28,s,[[-.055,.317,.018,.018,-.07],[-.124,-.153,.019,.014,.16],[-.171,-.054,.014,.013,1.06]]);
  line(u,0x343239,[[.041*s,.069,0],[.103*s,-.04,0],[.098*s,-.138,0]],.0035);
  const seam=Array.from({length:13},(_,i)=>{
   const a=i*PI/12;
   return [s*(.103*sin(a)+.002),-.092-.02*cos(a),.117*cos(a)]
  });
  strand(u,0x343239,seam,.004,.003,13,5);
  topstitch(u,0x837263,seam.map(([x,y,z])=>[x+.002*s,y+.009,z]),23,.0017,[s,0,0]);
  mesh(f,polish(f,[[-.274,.077,.077],[-.266,.086,.086],[-.206,.092,.092],[-.193,.089,.089]],22,7),0x16151a);
  cyl(f,gold,0,-.23,0,.092,.091,.012,26);
  cyl(f,0x443834,0,-.251,0,.089,.088,.004,24);
  const palm=hand(f,s);
  finishTailor(u,(x,y,z)=>1-.45*clamp(.4-s*x*7.4)-.18*bell((y+.248)/.033,z/.09));
  finishTailor(f,(x,y,z)=>1-.31*clamp(.41-s*x*5.4)-.23*bell(y/.056,z/.09));
  arms.push({u,f,s,palm});
  let a=group(p,s*.127,-.076,0),b=group(a,0,-.36,0),shoe=group(b,0,-.333,0);
  tailoredSleeve(a,0x18171d,[[-.414,.067,.081],[-.36,.112,.123],[-.286,.124,.134],[-.232,.131,.139],[-.097,.128,.136],[.018,.133,.134],[.075,.041,.06]],27,31,s,[[-.28,-.25,.025,.014,.81],[-.123,.354,.026,.016,1.37],[-.229,.278,.019,.011,-1.06]],.842);
  soft(a,0x222126,.121*s,-.193,.011,.051,.187,.159,.613);
  line(a,0x48423a,[[s*.142,-.147,.074],[s*.146,-.262,.067],[s*.149,-.279,.011],[s*.144,-.255,-.05],[s*.14,-.148,-.065]],.0037);
  soft(a,0x303036,.142*s,-.136,.011,.02,.061,.155,.48);
  oval(a,0xc49b5c,s*.156,-.149,.015,.009,.011,.01);
  const tab=[[s*.154,-.137,.084],[s*.156,-.153,.063],[s*.155,-.17,.007],[s*.153,-.149,-.047],[s*.15,-.139,-.062]];
  strand(a,0x29282b,tab,.005,.004,11,5);
  topstitch(a,0x816954,tab.map(([x,y,z])=>[x+.004*s,y+.008,z]),12,.0023,[1,0,0]);
  const gusset=[[s*.138,-.153,.084],[s*.142,-.234,.079],[s*.149,-.275,.047],[s*.15,-.276,-.028],[s*.141,-.224,-.061]];
  line(a,0x29282b,gusset,.0061,13,5);
  topstitch(a,0x77685a,gusset.map(([x,y,z])=>[x+.006*s,y+.004,z]),19,.0019,[1,0,0]);
  line(a,0xb78445,[[s*.127,-.135,.082],[s*.129,-.153,.084],[s*.129,-.175,.078]],.0045,6,4);
  tailoredSleeve(b,0x15141b,[[-.348,.089,.09],[-.285,.098,.098],[-.248,.123,.126],[-.219,.116,.117],[-.19,.119,.104],[-.111,.111,.115],[-.076,.12,.131],[-.042,.105,.109],[.017,.12,.128],[.071,.083,.094]],24,36,s,[[-.232,-.263,.018,.021,.96],[-.176,.239,.018,.014,.98],[-.094,.41,.02,.017,1.17],[-.041,-.21,.018,.019,-1.43]],.874);
  line(b,0x29282b,[[s*.107,-.027,-.025],[s*.117,-.077,.014],[s*.114,-.165,.007],[s*.121,-.238,-.006],[s*.091,-.29,.007]],.004,10,5);
  sneaker(shoe,s);
  finishTailor(a,(x,y,z)=>.997-.487*clamp(.21-x*s*7)-.467*clamp((y+.154)*7));
  finishTailor(b,(x,y,z)=>.96-.38*clamp(.05-x*s*7)-.371*clamp((y+.084)*14));
  legs.push({a,b,shoe,s})
 }
 buckle(chest,.096,-.069,.172,.031);
 scarf(chest,false);pack(chest,false);const head=boyHead(chest,eyes);
 finishTailor(chest,(x,y,z)=>.978-.41*bell(x/.19,(y-.468)/.129)-.392*bell((abs(x)-.202)/.061,(y-.294)/.196)-.39*bell(x/.12,(y+.091)/.043));
 return {head,chest,eyes,arms,legs}
}


