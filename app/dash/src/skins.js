'use strict';
// El vestuario se monta directamente sobre las articulaciones originales. Las
// prendas base conservan su malla. Solo existe un conjunto de accesorios por héroe.
const wearSkin=(()=>{
 const current=[null,null],zones=new WeakMap();
 const butter=0xffdf8c,copper=0x94471b,umber=0x542718,leaf=0x16604c,azure=0x184ca8,
   cherry=0xdf1e3e,brass=0xf4a62e,indigo=0x101d42,sea=0x0c918d,cloud=0xfff5db,blue=0x279ed0;
 // chaqueta, manga, puño, ribete, pantalón, zapato, mochila, bolsillo, pañuelo, vivo.
 const looks=[
  null,
  [0xfff0cd,0xf6dfb6,0x93452d,0xbc7e44,0x314a72,0x6b3724,0x9e5125,0xc28039,0xbe1629,0xffe9c2],
  [0x174ab5,0xfff2df,0xbc1631,0xf2efe4,0x202958,0xd72838,0x163884,0xd82738,0xc61b3f,0xffedd6],
  [0x73331e,0x55211a,0x302538,0xfac369,0x2f3342,0x502619,0x563130,0x8c4926,0xd81b39,0xffd395],
  [0x12a99c,0x078286,0x053a47,0xffe086,0xecd7a8,0xf25643,0xdc9139,0xc54f28,0x008983,0xffeb9b],
  [0x282135,0x201932,0x181123,0xffb023,0x171325,0x22172e,0x2d2240,0x151125,0x17101f,0xffc340]
 ];
 const scout=[0,0,0,0,0,0,0x635b2e,0xb57532,0xcf4d19,0xffedba];
 const panels=new Map();
 for(const [j,colors] of [
   [0,[0x222127]],[1,[0x1e1d24,0x1d1c24,0x343239]],[2,[0x101015,0x0c0c11,0x16151a]],
   [3,[0xffba4b,0xcc873c,0xd08e38,0xffb73e]],[4,[0x18171d,0x15141b,0x1b1a1f,0x222126,0x303036,0x29282b,0x48423a]],
   [5,[0x18171c,0x25232a]],[6,[0x292931]],[7,[0x1b1b21,0x0d0d14]],
   [8,[0x18181e,0x16141a,ink]],[9,[0x0e0e15,0x333137,0x222025]]
 ])for(const c of colors)panels.set(c,j);
 function fit(actor,id,owl){
  const {chest,arms,legs}=actor.parts;
  if(!zones.has(actor)){
   const dye=[],pack=chest.getObjectByName('mochila'),scarf=chest.getObjectByName('pañuelo');
   // Compilar una vez los tramos contiguos de tela recoloreable. No se guardan
   // copias del personaje ni se vuelve a leer la paleta de una skin anterior.
   function register(o){
    if(!o.isMesh||!(o.material===velvet||o.material===down||o.material===tailored))return;
    const at=o.geometry.attributes.color;if(!at)return;
    const runs=[],c=col(0),buf=at.array;
    for(let a=0,b;a<buf.length;a=b){
     b=a+3;
     while(b<buf.length&&buf[b]===buf[a]&&buf[b+1]===buf[a+1]&&buf[b+2]===buf[a+2])b+=3;
     const j=panels.get(c.fromArray(buf,a).getHex());
     if(j!==undefined)runs.push([a,b,j,c.clone()])
    }
    if(runs.length)dye.push({at,runs})
   }
   pack.traverse(register);scarf.traverse(register);
   if(!owl){
    chest.children.forEach(register);
    for(const {u} of arms)u.traverse(register);
    for(const {a} of legs)a.traverse(register)
   }
   zones.set(actor,dye)
  }
  const tones=id&&(id===10?tonosMiticos[+owl]:id>5?(owl?tonosKiko:tonosNico)[id]:owl&&id===2?scout:looks[id]).map(col);
  for(const {at,runs} of zones.get(actor)){
   for(const [a,b,j,original] of runs){
    const shade=id?tones[j]:original;
    for(let i=a;i<b;i+=3)shade.toArray(at.array,i)
   }
   at.needsUpdate=true
  }
 }
 function ellipse(g,c,w,d,y,r,dy=0,n=40){
  line(g,c,Array.from({length:21},(_,i)=>[w*sin(i*PI/10),y+dy*cos(i*PI/10),d*cos(i*PI/10)]),r,n,5)
 }
 function band(g,c,x,z,y,h,w=0){
  return loft(g,c,[[y,x-.014,z-.014],[y+.004,x,z],[y+h-.004,x-w,z-w],[y+h,x-w-.014,z-w-.014]],40)
 }
 function star(g,c,x,y,z,r,angle=0){
  mesh(g,grid(10,2,(u,t,i)=>{
   const a=u*TAU+angle,w=i%2?r*.456:r;
   return [t*w*sin(a),t*w*cos(a),r*.33*(1-t)]
  }),c,x,y,z)
 }
 // La trama se crea al vestir la variante, una vez por diseño. Las seis
 // costuras coinciden con las hendiduras de la malla de cada gorro.
 const fabrics=new Map();
 function swatch(c){
  if(fabrics.has(c))return fabrics.get(c);
  const pilot=c===0x68341e,tropic=c===sea,champ=c===0x221b35,scout=c===0xd9aa66;
  const thread=pilot?'#fab369':tropic?'#fce779':champ?'#ffc150':scout?'#995a28':'#92c5ff';
  const map=texture(768,256,(ctx,w,h)=>{
   const rng=seed(c);
   ctx.fillStyle='#'+col(c).getHexString();ctx.fillRect(0,0,w,h);
   const arc=(x,y,r,fill)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=fill;ctx.fill()
   };
   for(let x=0;x<w;x+=128){
    const edge=ctx.createLinearGradient(x,0,x+128,0);
    for(const [t,b] of [[0,'#0d00118f'],[.04,'#16091244'],[.13,'#fff0dd19'],[.42,'#ffffff06'],[.89,'#11051210'],[1,'#0d00119a']])edge.addColorStop(t,b);
    ctx.fillStyle=edge;ctx.fillRect(x,0,128,h);
    for(let k=0;k<2;k++){
     ctx.strokeStyle=thread+'b8';ctx.lineWidth=1.6;ctx.setLineDash([5,4]);ctx.beginPath();
     ctx.moveTo(x+6+k*116,2);ctx.lineTo(x+6+k*116,h);ctx.stroke();ctx.setLineDash([])
    }
    if(tropic){
     for(let n=0;n<3;n++){
      ctx.save();ctx.translate(x+(n%2?88:44),224-n*71);ctx.rotate(n%2?.52:-.55);
      for(const s of sides)for(let j=0;j<6;j++){
       const y=-j*10,l=(.66+.34*sin(j*.657))*(24+5*rng());
       ctx.fillStyle=j%2?'#9ffac488':'#043d485d';ctx.beginPath();ctx.moveTo(0,y);
       ctx.quadraticCurveTo(l*.6*s,y-10,l*s,y-27);ctx.quadraticCurveTo(l*.81*s,y-11,0,y+6);ctx.fill()
      }
      ctx.restore()
     }
    }else if(champ||c===azure){
     ctx.strokeStyle=champ?'#ffc46a42':'#7dbfff6c';ctx.lineWidth=1.6;
     for(let j=0;j<10;j++){
      const y=j*26;
      ctx.beginPath();ctx.moveTo(x+12,y);ctx.lineTo(x+64,y+(champ?19:10));ctx.lineTo(x+116,y);
      if(champ)ctx.lineTo(x+64,y-19);ctx.stroke()
     }
    }else if(scout){
     for(let i=0;i<6;i++)for(let j=0;j<3;j++){
      arc(x+24+16*i,97+j*12,3.4,'#fff5b794');arc(x+24+16*i,96+j*12,2.8,'#4c260baa')
     }
    }
    if(!tropic&&!champ){
     const y=pilot?115:76;
     arc(x+64,y,9,'#1b092366');arc(x+64,y,7.5,thread);arc(x+64,y,5.8,'#372234');arc(x+64,y,4,'#0a0b17')
    }
   }
   for(let i=0;i<11800;i++){
    ctx.fillStyle=i%2?'#ffdebd1c':'#05021426';
    const x=rng()*w,y=rng()*h;
    ctx.fillRect(x,y,pilot?2:1,pilot?1.8:3)
   }
  });
  map.wrapS=T.RepeatWrapping;
  const mat=new T.MeshPhongMaterial({map,bumpMap:mobileDevice?null:map,bumpScale:.00052,side:T.DoubleSide,
   shininess:pilot?27:13,specular:pilot?0x422516:0x151220});
  mat.name=pilot?'Cuero de vuelo':tropic?'Helechos bordados':champ?'Brocado de gala':scout?'Lona de campo':'Sarga de competición';
  fabrics.set(c,mat);return mat
 }
 const regalia=new T.MeshPhongMaterial({vertexColors:true,shininess:23,specular:0x151214,side:T.DoubleSide});
 regalia.name='Hilo, latón y esmalte';
 regalia.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 base=diffuseColor.rgb;
   float brass=smoothstep(.62,.88,base.r)*smoothstep(.09,.23,base.g-base.b);
   vec3 ray=reflect(-normalize(vViewPosition),normal);
   float bounce=.47+.33*cos(7.3*ray.y+2.4*ray.x)+.21*sin(ray.x*10.);
   float line=pow(max(0.,1.-abs(ray.y-.41)),19.);
   float rim=1.-max(0.,dot(normal,normalize(vViewPosition)));
   outgoingLight*=1.+brass*(bounce-.61)*.64;
   outgoingLight+=brass*vec3(1.,.82,.49)*(line*.66+rim*rim*.35)+vec3(.046,.04,.073)*rim*rim;
   #include <opaque_fragment>`)
 };
 function capBase(g,c,h=.367){
  const dome=[[0,.384,.373],[.053,.391,.38],[.144,.377,.359],[.254,.332,.31],[.32,.241,.225],[.36,.103,.108],[.371,.003,.003]];
  const field=grid(mobileDevice?60:96,mobileDevice?18:25,(u,t)=>{
   const a=(u-.5)*TAU,y=.371*sin(t*PI*.497),[w,d]=profile(dome,y);
   const seam=pow(.5+.5*cos(a*6),13),k=1-(.028*seam+.009*sin(a*15+y*19))*(.54+.46*t);
   return [k*w*sin(a),y*h/.371-.003*seam*t,k*d*cos(a)]
  });
  mesh(g,field,swatch(c));
  if(c!==sea)ball(g,c===0x221b35?brass:c,0,h+.002,0,.034,.014,.034,14);
  return dome
 }
 function brim(g,c,trim,w,d,y,k){
  const edge=(a,t,f=0)=>[(.368+(w-.368)*t)*sin(a),
   y+(.035*sin(a)*sin(a)-.009*cos(a)+.011*sin(3*a))*t*t+k*t+f,
   (.346+(d-.346)*t)*cos(a)];
  mesh(g,grid(56,5,(u,t)=>edge(u*TAU,t)),c);
  for(const [m,t] of [[trim,1],[c.isMaterial?0xffda88:c,.935]])
   line(g,m,Array.from({length:29},(_,i)=>edge(i*PI/14,t,.001)),t===1?.011:.004,56,6)
 }
 // Los materiales se crean la primera vez que se prueba cada accesorio.
 let palmFabric;
 function woven(){
  if(palmFabric)return palmFabric;
  const map=texture(256,128,c=>{
   const rng=seed(2087);
   c.fillStyle='#ae6127';c.fillRect(0,0,256,128);
   for(let j=-1;j<9;j++)for(let i=-2;i<17;i++){
    const x=i*16,y=j*16,a=(i+j)%2?1:-1;
    c.save();c.translate(x,y);c.rotate(a*.58);
    const band=c.createLinearGradient(0,-7,0,7),b=rng();
    band.addColorStop(0,b>.45?'#d58e3f':'#d29048');
    band.addColorStop(.35,b>.45?'#ffdb85':'#ffe397');
    band.addColorStop(.73,b>.45?'#efba5c':'#fbc76e');
    band.addColorStop(1,'#ac6526');c.fillStyle=band;
    c.fillRect(-12,-7,26,15);c.restore()
   }
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(10,3.3);
  palmFabric=new T.MeshPhongMaterial({map,bumpMap:mobileDevice?null:map,bumpScale:.00035,shininess:12,specular:0x44220e,side:T.DoubleSide});
  return palmFabric
 }
 function straw(g,owl){
  const dome=[[0,.382,.366],[.046,.394,.37],[.182,.368,.34],[.267,.354,.324],[.325,.298,.287],[.328,.243,.216],[.281,.159,.132],[.267,.002,.003]];
  const n=mobileDevice?66:96;
  // Hendido de la copa, con dos pellizcos en los lados. Trenzas en la orilla.
  mesh(g,grid(n,dome.length-1,(u,t,i,j)=>{
   const [y,x,z]=dome[j],a=TAU*u;
   return [x*sin(a),y+.039*sin(a)**2*t*t,z*cos(a)-.047*bell((abs(sin(a))-.7)*5,(t-.58)*6)*max(0,cos(a))]
  }),woven());
  brim(g,woven(),0x9f572c,owl?.577:.647,owl?.562:.601,.032,-.004);
  for(let i=0;i<4;i++){
   const path=Array.from({length:41},(_,j)=>{
    const a=j*PI/20;
    return [((owl?.443:.503)+.04*i)*sin(a),.036+(.035*sin(a)**2-.009*cos(a)+.011*sin(3*a))*(.236+i*.21),((owl?.429:.474)+.039*i)*cos(a)]
   });
   line(g,i===3?0xc18136:0xffdc89,path,.0044,60,4)
  }
  for(let i=0;i<3;i++)ellipse(g,i%2?0xffea9c:0xcf872f,.376-i*.003,.347-i*.003,.153+.019*i,.004);
  band(g,0xac1524,.401,.386,.041,.093,.013);
  for(let i of sides)ellipse(g,cloud,.396-.004*i,.38-.004*i,.087+.034*i,.0045);
  badge(g,0,.104,.389,.059,emblem);
  // Lazada de la cinta sobre el lateral, con los cabos curvados.
  const knot=group(g,-.34,.112,.194);knot.rotation.y=-1.08;
  for(const s of sides){
   mesh(knot,grid(8,6,(u,t)=>{
    const a=TAU*u;
    return [s*(.009+.105*t),.026*sin(a)*(.56+t)-.015*t*t,.032*sin(t*PI)+.018*cos(a)-.012*t*t]
   }),s>0?0xef3240:0xb00c29);
   line(knot,0xffa15b,[[s*.011,.019,.013],[s*.06,.022,.039],[s*.11,.022,-.003]],.0038,8,4)
  }
  oval(knot,0xffbd46,0,0,.019,.024,.035,.029)
 }
 function rosette(g,x,y,z,r,s){
  // Flor de marpacífico. Un pliegue central, estambre y cálices alrededor.
  const flower=group(g,x,y,z);flower.rotation.y=s*.67;flower.rotation.z=-s*.318;
  for(let j=0;j<5;j++){
   const a=TAU*j/5;
   mesh(flower,grid(8,7,(u,t)=>{
    const h=(u-.5)*2,w=r*h*pow(sin(PI*t),.49)*(.23+.47*t);
    return [r*t*cos(a)-w*sin(a),r*t*sin(a)+w*cos(a),r*(.17*h*h+.19*sin(t*PI)+.12*t+.038*sin(13*u+4*t))]
   }),[0xe41946,0xff5e4e,0xfa294a,0xff4741,0xe91a38][j])
  }
  for(const h of sides){
   strand(flower,h>0?0x075347:0x53a157,[[0,0,0],[s*r*.62,h*.76*r,-.3*r],[s*r*1.08,h*r*1.25,-.43*r]],t=>.031*sin(t*PI),t=>.063*sin(t*PI),8,5)
  }
  line(flower,0xffb329,[[0,0,.01],[r*.06,r*.03,r*.47],[r*.17,r*.1,r*.64]],.009,7);
  ball(flower,0xffde58,r*.17,r*.1,r*.64,.021,.021,.021,8)
 }
 // La lente recoge una franja del cielo y el horizonte. El cristal es
 // opaco para que el cuero no aparezca a través de la montura.
 const lenses=[];
 function glassMaterial(tropical){
  if(lenses[+tropical])return lenses[+tropical];
  const map=texture(128,128,c=>{
   const horizon=c.createLinearGradient(0,0,0,128);
   const stops=tropical?['#107084','#27bad5','#89fff5','#075295','#07275c','#0b5f78']:['#152441','#335979','#a6cbdf','#394467','#151934','#50402c'];
   [0,.32,.474,.498,.68,1].forEach((t,j)=>horizon.addColorStop(t,stops[j]));
   c.fillStyle=horizon;c.fillRect(0,0,128,128);
   c.fillStyle='#fff7c4';c.beginPath();c.arc(82,45,8,0,TAU);c.fill();
   c.fillStyle=tropical?'#064463':'#202944';c.beginPath();c.moveTo(0,60);
   for(let i=0;i<65;i++)c.lineTo(i*2,60-13*bell((i-12)/9,0)-7*bell((i-49)/6,0)+sin(i*.719)*1.5);
   c.lineTo(128,64);c.lineTo(0,64);c.fill();
   const rand=seed(786);
   for(let i=0;i<45;i++){
    const y=64+rand()*36;
    c.fillStyle=i%2?'#f6ffff3b':'#ffef9a64';c.fillRect(81+rand()*(y-49)-(y-49)*.5,y,rand()*10+2,1)
   }
   if(tropical){
    c.strokeStyle='#06283e';c.lineWidth=3;
    c.beginPath();c.moveTo(18,61);c.quadraticCurveTo(22,51,34,30);c.stroke();
    for(let j=0;j<7;j++){
     c.beginPath();c.moveTo(34,30);c.quadraticCurveTo(31+(j-3)*7,12+(j%2)*11,34+(j-3)*7,20+abs(j-3)*9);c.stroke()
    }
   }
   for(const i of [0,1]){
    c.fillStyle=i?'#ffffef27':'#ffffef4e';const a=i*24;
    c.beginPath();c.moveTo(66+a,8);c.lineTo(91+a,8);c.lineTo(17+a,116);c.lineTo(4+a,116);c.fill()
   }
  });
  return lenses[+tropical]=new T.MeshPhongMaterial({map,shininess:48,specular:0x294581,side:T.DoubleSide})
 }
 function goggles(g,tropical=false){
  const glass=glassMaterial(tropical);
  for(let s of sides){
   const q=group(g,.158*s,.19,.347);q.rotation.set(-.274,.407*s,-.083*s);
   const w=tropical?.141:.135,h=tropical?.104:.129;
   ball(q,ink,0,0,.008,w+.018,h+.016,.055,16);
   mesh(q,grid(26,6,(u,t)=>{
    const x=t*sin(TAU*u),y=t*cos(TAU*u);
    return [w*x,h*y,.053+.038*(1-t*t)]
   },(u,t)=>[.5+.5*t*sin(TAU*u),.5+.49*t*cos(TAU*u)-.1*sin(TAU*u)**2*t*t]),glass);
   for(let j=0;j<2;j++){
    const a=j?.935:1;
    line(q,j?butter:tropical?ivory:brass,Array.from({length:21},(_,i)=>[a*w*sin(i*PI/10),a*h*cos(i*PI/10),.05+j*.008]),j?.004:.014,32,7)
   }
   line(q,tropical?0x3bede8:0x9ae1fd,[[-.093,.002,.071],[-.061,.056,.072],[-.023,.072,.071]],.01,12,6);
   line(q,tropical?blue:0x445b73,[[.018,-.078,.07],[.055,-.064,.069],[.081,-.029,.071]],.005,10,5)
  }
  line(g,umber,[[-.056,.194,.42],[0,.203,.431],[.056,.194,.42]],.023);
  line(g,brass,[[-.042,.203,.439],[0,.217,.444],[.042,.203,.439]],.011)
 }
 function pilot(g,owl){
  const dome=capBase(g,0x68341e);
  for(const s of sides){
   line(g,0xbe7a43,dome.map(([h,w,d])=>[s*w*.703,h,d*.726]),.006,16);
   line(g,0xb46536,dome.map(([h,w,d])=>[s*w*.703,h,-d*.726]),.007,16);
   line(g,umber,[[.252*s,.149,.282],[.38*s,.104,.068],[.358*s,.109,-.128],[.212*s,.117,-.311],[0,.128,-.372]],.041,24);
   const q=group(g,.397*s,.053,-.057);q.rotation.y=PI*.5*s;
   for(const [c,z,r] of [[umber,.011,.134],[copper,.041,.123],[brass,.047,.094],[indigo,.061,.079]])
    ball(q,c,0,0,z,r,r,.039,16);
   star(q,butter,0,0,.098,.048);
   mesh(q,new T.TorusGeometry(.099,.007,5,20),brass,0,0,.075);
   for(let i=0;i<6;i++)ball(q,0xf5e7b1,.094*sin(i*PI/3),.094*cos(i*PI/3),.08,.009,.009,.009,6)
  }
  band(g,0x43211b,.396,.381,.001,.045);
  ellipse(g,butter,.394,.381,.018,.006);
  goggles(g)
 }
 function crest(g,x,y,z,s,w,colour){
  // Placas facetadas con curvatura doble, a modo de plumas metálicas.
  for(let j=0;j<3;j++){
   mesh(g,grid(6,6,(u,t)=>{
    const h=2*u-1,k=1-j*.164;
    return [s*k*t*w,w*(.31*t*t+.11*t-j*.192+.135*h*(1-t*t)),w*(.118*cos(h*1.57)-.325*t*t)]
   }),j%2?colour:butter,x,y,z)
  }
 }
 function elite(g){
  capBase(g,0x221b35,.303);
  brim(g,ink,brass,.425,.541,.025,-.004);
  band(g,0x151227,.399,.388,.025,.154,.01);
  for(let i=0;i<3;i++)ellipse(g,[brass,butter,brass][i],.398-i*.004,.39-i*.004,.042+.057*i,i===1?.004:.012);
  for(const s of sides){
   crest(g,.071*s,.19,.384,s,.26,brass);
   // Laurel central cosido con hilo dorado y puntas de dos tonos.
   for(let j=0;j<7;j++){
    const a=.655+.201*j,b=a-.196,y=.153+.023*sin(a*2.6),x=.393*sin(a)*s,z=.386*cos(a);
    strand(g,j%2?0xffd260:0xe7851b,[[x,y,z],[.405*s*sin(a-.101),y+.045,.396*cos(a-.101)],[.382*s*sin(b),y+.072,.378*cos(b)]],
     t=>.011*sin(t*PI)+.001,t=>.019*sin(t*PI)+.001,5,4)
   }
   for(let j=0;j<7;j++){
    const a=.912+.286*j;
    ball(g,j%2?butter:brass,s*.397*sin(a),.103,.389*cos(a),.016,.016,.016,7)
   }
  }
  ball(g,brass,0,.198,.373,.116,.116,.046,22);
  badge(g,0,.198,.422,.1);
  const logo=badge(g,0,.109,-.394,.081,emblem);logo.rotation.y=PI
 }
 function sport(g){
  const dome=capBase(g,azure);
  for(let s of sides){
   const path=dome.map(([h,w,d])=>[s*w*.619,h,d*.792]);
   line(g,cloud,path,.011,22);
   line(g,cherry,dome.map(([h,w,d])=>[s*w*.719,h,d*.71]),.012,22);
   const side=group(g,s*.384,.004,-.026);side.rotation.y=s*PI*.5;
   // Almohadillas de los auriculares y diadema rígida.
   for(const [c,w,h,z] of [[ink,.124,.148,.016],[cherry,.112,.131,.04],[cloud,.089,.093,.062],[azure,.074,.077,.067]])
    ball(side,c,0,0,z,w,h,.034,18);
   star(side,cloud,0,0,.099,.047)
  }
  line(g,ink,[[-.402,.053,-.042],[-.369,.236,-.058],[-.237,.342,-.086],[0,.381,-.087],[.237,.342,-.086],[.369,.236,-.058],[.402,.053,-.042]],.026,28);
  line(g,cherry,[[-.408,.064,-.046],[-.378,.24,-.054],[-.238,.352,-.081],[0,.402,-.084],[.238,.352,-.081],[.378,.24,-.054],[.408,.064,-.046]],.016,28);
  const visor=(u,t,y=0)=>{
   const a=(u-.5)*2.322;
   return [(.391+.055*t)*sin(a),.024-.034*a*a+.029*sin(PI*t)-.015*t+y,.382*cos(a)+.214*t*cos(a*1.29)]
  };
  for(const j of [0,1]){
   mesh(g,grid(32,7,(u,t)=>visor(u,t,j*.018)),j?cherry:ink);
   line(g,j?cloud:cherry,Array.from({length:21},(_,i)=>visor(i/20,1,.015*j)),.01,34)
  }
  ball(g,ink,0,.143,.35,.139,.141,.041,16);
  mesh(g,new T.TorusGeometry(.121,.0095,6,22),cloud,0,.143,.372).rotation.x=-.141;
  star(g,cherry,0,.137,.389,.111);
  star(g,cloud,0,.14,.404,.075);
  const ribbon=group(g,0,.035,-.378);
  for(const s of sides){
   line(ribbon,s>0?cherry:cloud,[[0,0,0],[s*.177,.009,.035],[s*.273,.028,.11]],.014,12,5)
  }
  const logo=badge(g,0,.118,-.382,.084,emblem);logo.rotation.y=PI
 }
 function explorer(g){
  capBase(g,0xd9aa66,.342);
  brim(g,0xd8a255,0x8a511e,.491,.537,.021,-.007);
  band(g,0x65402b,.4,.378,.076,.087,.007);
  for(const s of sides){
   line(g,0x886331,[[s*.273,.01,.263],[s*.25,.168,.254],[s*.181,.294,.166],[0,.341,0],[s*.181,.294,-.166],[s*.25,.168,-.254],[s*.273,.01,-.263]],.008,25);
   for(const [x,y,z,c] of [[.354,.113,.19,brass],[.404,.117,.01,0xe0b561],[.324,.113,-.22,brass]])ball(g,c,x*s,y,z,.015,.016,.016,8)
  }
  for(const [c,r,z] of [[0x533820,.114,.37],[brass,.103,.431],[indigo,.093,.442],[0xc7fbff,.076,.452]]){
   const part=cyl(g,c,0,.143,z,r,r,.045,24);part.rotation.x=PI/2
  }
  for(let j=0;j<12;j++){
   const a=TAU*j/12;
   const stud=box(g,j%2?0x7b4d29:0x935524,.107*sin(a),.143+.107*cos(a),.422,.022,.016,.043);
   stud.rotation.z=-a
  }
  mesh(g,new T.TorusGeometry(.081,.005,6,24),butter,0,.143,.473);
  ball(g,0xefffff,0,.143,.478,.065,.065,.019,20);
  ball(g,0xffffff,-.026,.171,.492,.009,.009,.005,10);
  const logo=badge(g,0,.131,-.381,.076,emblem);logo.rotation.y=PI
 }
 function summer(g){
  capBase(g,sea,.321);
  band(g,cherry,.402,.395,.009,.101,.006);
  for(const s of sides)ellipse(g,s>0?butter:cloud,.4,.398,.058+.038*s,.008);
  goggles(g,true);
  for(let j=0;j<5;j++){
   const k=j/4;
   mesh(g,grid(6,9,(u,t)=>{
    const h=2*u-1,w=.097*h*sin(PI*t)**.66,tilt=k*1.72-.62;
    return [-.302-(.024+.075*k)*t-.028*cos(tilt)*t,
     .147+(.067+.277*k)*t-.114*t*t+w*sin(tilt),
     .136+(.115-.312*k)*t+w*cos(tilt)+.025*abs(h)*t+.008*sin(31*t)*abs(h)]
   }),j%2?0x126349:0x429d5d)
  }
  rosette(g,-.374,.213,.208,.149,-1);
  for(let i=-3;i<=3;i++){
   const x=.085*i;
   const a=Math.asin(x/.398);
   star(g,cloud,x,.06,-.401*cos(a),.019,.36*i)
  }
 }
 // Relieves en la cara exterior. Se hornean con el resto de cada mochila
 // y mantienen la profundidad y el paralaje al balancearse el tronco.
 function trimPack(g,id,owl){
  const tab=(x,y,z,r,c)=>{
   const pt=group(g,x,y,z);
   mesh(pt,new T.TorusGeometry(r,.0048,5,22),c);
   return pt
  };
  if(id===1){
   for(const s of sides){
    const pocket=group(g,.123*s,-.134,.18);pocket.rotation.y=.26*s;
    line(pocket,0x713013,[[s*.023,.045,0],[0,.006,.008],[-s*.011,-.054,.001]],.017,9,6);
    const clasp=tab(0,0,.192,.039,brass);
    clasp.position.set(.126*s,-.123,.198);
    clasp.scale.set(.45,.52,1);
    line(clasp,butter,[[0,-.03,0],[0,.016,.008]],.007,4,4);
    for(let i=0;i<4;i++){
     const x=s*(.08-i*.021);line(g,0xffd975,[[x,-.079,.199],[x-s*.011,-.079,.199]],.0029,3,4)
    }
   }
   const fold=group(g,-.246,-.002,.018);
   for(const s of sides)strand(fold,s>0?0x578741:0x70b53c,[[.01,0,.024],[s*.026,.091,.04],[s*.066,.113,.031],[s*.081,.131,-.016]],
   u=>.001+.027*sin(u*PI),u=>.003+.008*sin(u*PI),10,6)
  }else if(id===2&&owl){
   // El mapa plegado sobresale de la cartuchera y sigue sus curvas.
   const bag=group(g,.23,-.007,.021);bag.rotation.z=-.193;
   soft(bag,0x8e481c,0,-.042,0,.113,.194,.207,.56);
   for(let i=0;i<3;i++){
    const x=.027*i-.025;
    soft(bag,ivory,x,.064+i*.009,0,.022,.062,.154,.49);
    line(bag,0x917044,[[x-.011,.095+i*.009,.073],[x+.012,.095+i*.009,.073]],.003)
   }
   line(bag,0xf7c46a,[[-.05,.021,.08],[0,.009,.115],[.056,.021,.074]],.006)
  }else if(id===2){
   for(const s of sides){
    for(let k=0;k<2;k++)line(g,k?cloud:0xd01e3c,
     [[.104*s,-.163+k*.029,.187],[.15*s,-.134+k*.029,.186],[.2*s,-.14+k*.029,.151]],.009,9,5);
    const cap=tab(.235*s,.052,.065,.042,cloud);cap.rotation.x=-PI/2
   }
   tab(0,-.135,.205,.058,cloud);
  }else if(id===3){
   tab(0,-.128,.212,.071,0xb47431);
   tab(0,-.128,.213,.081,0xffd483);
   for(const s of sides){
    for(let i=0;i<3;i++)line(g,i===1?0x6f361b:0xb87939,[[s*.241,-.121+i*.023,.087],[s*.254,-.116+i*.023,.083],[s*.282,-.111+i*.023,.059]],.005,5,4);
    for(let j=0;j<3;j++){
     const x=(.119+.021*j)*s;
     ball(g,brass,x,-.12+.011*j,.195-.006*j,.007,.007,.006,6)
    }
   }
  }else if(id===4){
   const panel=group(g,0,-.12,.196);
   ball(panel,0xe36324,0,0,0,.081,.081,.014,16);
   ball(panel,0xffcb4a,0,.006,.007,.061,.061,.011,16);
   for(let j=0;j<3;j++)line(panel,j%2?sea:0x2ac5aa,[[-.076,-.009-j*.018,.017],[-.037,-.017-j*.018,.026],[.022,-.006-j*.018,.023],[.068,-.014-j*.018,.017]],.009,12,6);
   tab(0,-.12,.21,.081,ivory);
   for(const s of sides)for(let j=0;j<3;j++){
    const leaf=group(g,s*.162,-.15+.025*j,.185);
    leaf.rotation.z=s*(-.81+.351*j);
    mesh(leaf,grid(5,6,(u,t)=>[(u-.5)*.039*sin(PI*t)**.65,.082*t,.014*sin(PI*t)-.013*abs(2*u-1)]),j===1?0x318e5d:0x0b6556)
   }
  }else{
   for(const s of sides)for(let j=0;j<6;j++){
    const a=.34+j*.298,x=s*.091*sin(a),y=-.119-.07*cos(a);
    strand(g,j%2?butter:brass,[[x,y,.205],[x+s*.028,y+.012,.211],[x+s*.041,y+.026,.197]],t=>.012*sin(PI*t)+.001,t=>.007*sin(PI*t)+.001,6,5)
   }
  }
 }
 function packAccessory(g,id,owl){
  trimPack(g,id,owl);
  const sleepingRoll=id===1||id===2&&owl;
  if(sleepingRoll){
   const c=id===1?0x167764:0xfde1a2;
   const roll=group(g,0,.234,owl?.158:.115);
   roll.rotation.z=-.045;
   cyl(roll,c,0,0,0,.069,.069,.542,24).rotation.z=PI/2;
   for(const s of sides){
    for(let j=0;j<4;j++){
     const radius=.066-.016*j;
     mesh(roll,new T.TorusGeometry(radius,.005,5,16),j%2?c:umber,s*.272,0,0).rotation.y=PI/2
    }
    for(const j of [0,1,2])cyl(roll,j===1?umber:brass,s*(.157+.021*j),0,0,.073,.073,j===1?.033:.007,16).rotation.z=PI/2;
    if(id===1){
     soft(g,c,.236*s,-.082,.011,.112,.196,.159,.61);
     line(g,butter,[[.184*s,-.054,.073],[.231*s,-.056,.095],[.285*s,-.061,.073]],.008)
    }else{
     // Prismáticos de campo sujetos a dos correas en la bolsa del explorador.
     const glass=group(g,s*.074,-.147,.188);
     glass.rotation.x=-PI*.5;
     for(const [color,y,r] of [[umber,-.015,.068],[brass,-.057,.065],[ink,-.069,.051],[blue,-.076,.035]]){
      cyl(glass,color,0,y,0,r,r,y===-.015?.073:.012,16)
     }
     line(g,0x4b341d,[[s*.074,-.181,.214],[s*.141,-.134,.208],[s*.159,.031,.143]],.011)
    }
   }
  }else if(id===2){
   for(const s of sides){
    const bottle=group(g,.236*s,-.036,.069);
    bottle.rotation.z=-s*.081;
    loft(bottle,cloud,[[-.118,.044,.044],[-.11,.056,.056],[.041,.052,.052],[.066,.036,.036],[.084,.036,.036]],16);
    cyl(bottle,cherry,0,.079,0,.039,.039,.022);
    cyl(bottle,indigo,0,.103,0,.017,.017,.031);
    cyl(bottle,azure,0,-.06,0,.057,.057,.062,16)
   }
   star(g,cloud,0,-.144,.194,.047)
  }else if(id===3||id===5){
   for(const s of sides){
    crest(g,.103*s,.067,.157,s,id===3?.213:.253,brass);
    if(id===3){
     // Botines de vuelo, con aletas y placa de latón.
     const c=group(g,.228*s,-.015,.032);
     loft(c,indigo,[[-.181,.031,.031],[-.109,.059,.059],[.093,.057,.057],[.16,.026,.026],[.183,.005,.005]],16);
     for(let i of sides)cyl(c,brass,0,.088*i,0,.061,.061,.021,16)
    }else{
     line(g,brass,[[0,-.208,.198],[.207*s,-.131,.163],[.212*s,.125,.109],[.16*s,.195,.127],[0,.209,.134]],.011,24);
     line(g,butter,[[0,-.166,.193],[.09*s,-.126,.189],[.139*s,-.071,.191]],.006)
    }
   }
   if(id===3){
    for(let i=0;i<3;i++){
     const a=TAU*i/3;
     ball(g,butter,.034*sin(a),-.127+.034*cos(a),.201,.014,.041,.009,9).rotation.z=-a+.157
    }
    ball(g,indigo,0,-.127,.212,.021,.021,.014,10)
   }else{
    star(g,brass,0,-.126,.204,.045);
    star(g,butter,0,-.126,.219,.024)
   }
  }else if(id===4){
   for(let i=0;i<5;i++){
    const y=-.182+i*.029;
    line(g,i%2?0xfeac32:butter,[[-.173,y,.171],[-.079,y,.187],[.089,y,.187],[.173,y,.171]],.006)
   }
   for(const s of sides)rosette(g,s*.192,.182,.128,.077,s)
  }
 }
 function apparel(g,id,owl,arms,legs,attach,chest){
  // El bordado consulta la misma superficie que la prenda. Evita
  // que las puntas de las insignias floten junto a la tela plegada.
  const pos=g.parent.userData.surface;
  const path=(color,s,t,a,b,r,n=17)=>line(g,color,Array.from({length:n},(_,i)=>pos(s*mix(a,b,i/(n-1)),t,.0049)),r,n+3,5);
  const pin=(a,t,w=.008)=>{
   const o=group(g,...pos(a,t,w));
   o.rotation.set(-.081,a,.121*sin(a));
   return o
  };
  for(const s of sides){
   if(id===1){
    if(!owl){
     for(let i=0;i<3;i++)line(chest,0xd5a474,[[s*(.119+.018*i),.031,.18-.01*i],[s*(.107+.017*i),.123,.165-.01*i],[s*(.099+.017*i),.391,.165-.009*i]],.004,12);
     for(let j=0;j<4;j++){
      const q=group(chest,s*.044,.033+j*.086,.151-.006*j);
      ball(q,0xc67d38,0,0,0,.014,.014,.007,8);
      line(q,butter,[[-.005,0,.006],[.005,0,.006]],.0028,3,4)
     }
    }
    path(0xffaf4b,s,.156,.281,1.17,.0044);
    for(let i=0;i<5;i++)star(pin(s*(i*.182+.409),.334,.009),butter,0,0,0,.013)
   }else if(id===2){
    if(owl){
     path(0x925621,s,.315,.35,1.14,.0074);
     path(0xffd181,s,.283,.35,1.14,.0028);
     if(s===1){
      // Brújula de latón con aguja a dos aguas.
      const q=pin(.688,.29,.019);
      ball(q,0x643922,0,0,0,.062,.064,.021,14);
      mesh(q,new T.TorusGeometry(.051,.007,6,21),brass,0,0,.014);
      ball(q,0xffeac5,0,0,.017,.047,.047,.006,12);
      for(const j of sides){
       mesh(q,grid(2,2,(u,t)=>[(2*u-1)*.012*(1-t)+j*.016*t,.041*t*j,.024+.006*(1-abs(2*u-1))]),j>0?cherry:indigo)
      }
      ball(q,brass,0,0,.03,.007,.007,.007,7)
     }
    }else{
     path(cloud,s,.185,0,1.5,.009);
     path(azure,s,.276,0,1.34,.005);
     if(s===1){
      const medal=pin(0,.437,.018);
      ball(medal,azure,0,0,0,.074,.074,.027,16);
      star(medal,cloud,0,0,.032,.058)
     }
    }
   }else if(id===3){
    path(0xffba54,s,.233,.31,1.09,.005);
    path(0xfff0cf,s,.137,.31,1.12,.006);
    for(let j=0;j<3;j++){
     const q=pin(s*(.479+j*.179),.463,.008);
     const t=1-j*.107;
     ball(q,0xa42329,0,0,0,.023*t,.024*t,.011,8);
     ball(q,j===1?butter:ivory,0,0,.006,.013*t,.013*t,.01,8)
    }
   }else if(id===4){
    path(leaf,s,.21,.35,1.439,.0075);
    for(let i=0;i<4;i++){
     const part=pin(s*(.418+i*.273),.25,.012);
     for(let j=0;j<5;j++){
      const h=j*TAU/5;
      ball(part,[0xff7b25,0xffebe1,0xcf1339,0xffb32f][i],.023*sin(h),.023*cos(h),.009,.014,.024,.011,7).rotation.z=-h
     }
     ball(part,0xffd352,0,0,.018,.012,.012,.013,7)
    }
   }else{
    path(0xb36d26,s,.176,.309,1.45,.0062);
    path(0xffe88a,s,.22,.309,1.45,.0034);
    for(let j=0;j<5;j++){
     const q=pin(s*(.399+.196*j),.386,.009);
     star(q,j%2?butter:brass,0,0,.002,.019)
    }
   }
  }
  if((id===3||id===5)&&!owl){
   ball(g,brass,0,-.038,.277,.065,.065,.016,12);
   badge(g,0,-.038,.295,.058)
  }
  if(owl)return;
  for(const {s,u} of arms){
   const sleeve=attach(u);
   if(id===2){
    const patch=group(sleeve,.075*s,-.032,.077);
    patch.rotation.y=s*.752;
    ball(patch,azure,0,0,0,.067,.067,.016,14);
    star(patch,cloud,0,0,.019,.051)
   }
   if(id===5||id===3){
    soft(sleeve,id===5?brass:0x68371f,.021*s,.082,0,.158,.057,.189,.58);
    for(let i=0;i<(id===5?3:2);i++)line(sleeve,i===1?butter:brass,[[.053*s,-.029-i*.036,.088],[.113*s,-.058-i*.036,0],[.063*s,-.031-i*.036,-.084]],.01)
   }else{
    for(let j=0;j<2;j++){
     mesh(sleeve,grid(24,2,(u,t)=>{
      const a=TAU*u,offset=j*.023+.016*t;
      return [s*(.115-.008*j)*sin(a),-.107-offset-.013*cos(a),(.122-.008*j)*cos(a)]
     }),id===2?(j?azure:cherry):id===1?0xd49a67:j?butter:cloud)
    }
    if(id===4)rosette(sleeve,s*.09,-.083,.058,.066,s)
   }
  }
  if(id===2||id===5)for(const {s,b} of legs){
   const gaiter=attach(b);
   for(let j=0;j<2;j++)line(gaiter,id===5?brass:j?cherry:cloud,[[.11*s,-.071,-.029+j*.042],[.116*s,-.176,-.024+j*.041],[.121*s,-.241,-.023+j*.042],[.096*s,-.316,-.021+j*.041]],.009,12)
  }
 }
// Aventuras · Nico. Patrones montados sobre los anclajes originales del corredor.
// Abrigo, manga, puño, vivo, pantalón, zapato, mochila, bolsillo, pañuelo y orilla.
const tonosNico={
 6:[0xe8b96e,0x247563,0x533225,0xe69230,0x405b39,0x784325,0x93502a,0x55301e,0xf24e20,0xffdd88],
 7:[0xfff9e9,0x164499,0xd41f32,0xe3293a,0xf7f4ea,0xd32137,0x0c3689,0xb41127,0x143981,0xfffefa],
 8:[0x132347,0x15294a,0x7b142b,0xeeb34b,0x35334b,0x44221a,0x66331e,0x362125,0xf6deac,0xad693e],
 9:[0x151929,0x591b24,0x2a171a,0xcc8027,0x1c1b29,0x191b27,0x351322,0x171626,0xab1824,0xf9a53a]
};
function aventuraNico({id,hat,pack,scarf,attach,chest,arms,legs,cleanup}){
 const [jacket,,,border,trousers,shoeColor]=tonosNico[id],sail=id===8,ballgame=id===7;
 const charcoal=0x161622,red=0xdf2132,white=0xfff8e5,blueInk=0x0b327b,teal=0x06706b,leather=0x60301b,sierra=0xa65c2d,brightGold=0xf4a931,sand=0xffda82;
 const steps=mobileDevice?30:44;
 const points=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));
 function bandage(o,c,x,z,y,h,w=0){
  // Banda de sección redondeada para puños, polainas y cintas.
  loft(o,c,[[y,x-.018,z-.018],[y+.006,x,z],[y+h-.006,x-w,z-w],[y+h,x-w-.018,z-w-.018]],18)
 }
 function hide(o){
  const visible=o.visible;
  cleanup(()=>{o.visible=visible});
  o.visible=false
 }
 // Una camisa nueva conserva los pivotes de hombros, cuello y cadera. Se retira
 // del render el lote de la chaqueta de calle y los tres cierres de esa pieza.
 for(const child of chest.children){
  if(child.material===tailored||
    (child.isGroup&&((abs(abs(child.position.x)-.213)<.0001&&child.position.y===.357)||
     (child.position.x===.096&&child.position.y===-.069))))hide(child)
 }
 if(id!==6)hide(scarf);
 const suit=attach(chest),bag=attach(pack);
 const jacketRows=[[-.084,.214,.148],[-.078,.266,.177],[-.023,.27,.177],[.051,.274,.183],[.144,.253,.167],[.314,.254,.174],[.427,.275,.17],[.492,.278,.156],[.531,.249,.142],[.581,.146,.12],[.592,.074,.074]];
 const body=(a,y,e=0)=>{
  const [x,z]=profile(jacketRows,y),r=e+.006*sin(7*a+6*y)*sin(a)**2+.0035*sin(y*51+sin(a*5))*bell((y-.079)*9,0);
  return [(x+r)*sin(a),y,(z+r)*cos(a)]
 };
 function panel(g,c,n,m,fn){return mesh(g,grid(n,m,fn),c)}
 function sash(c,h,w,dy,k=0){
  const strip=(u,t)=>body(TAU*u,h+t*w+dy*sin(TAU*u),.012+.007*sin(t*PI)+k);
  panel(suit,c,32,4,strip);
  return strip
 }
 function trim(g,c,fn,w=.005,n=14){line(g,c,points(n,fn),w,n,5)}
 function anchor(g,c,x,y,z,r){
  const o=group(g,x,y,z);
  o.scale.setScalar(r);
  mesh(o,new T.TorusGeometry(.186,.062,5,14),c,0,.702,0);
  line(o,c,[[0,.571,0],[0,.127,0],[0,-.67,0]],.094,5);
  line(o,c,[[-.434,.297,0],[0,.285,0],[.434,.297,0]],.069,6);
  for(const s of sides){
   line(o,c,[[0,-.692,0],[.43*s,-.561,0],[.654*s,-.309,0],[.722*s,-.133,0]],.09,8);
   const arrow=cyl(o,c,.677*s,-.123,0,.007,.239,.417,4);
   arrow.rotation.z=s*.347
  }
 }
 function circle(g,c,x,y,z,r,h=.007){
  cyl(g,c,x,y,z,r,r,h,22).rotation.x=PI/2
 }
 function jewel(g,c,x,y,z,r,d=1){
  const q=group(g,x,y,z);
  q.rotation.z=PI/4;q.scale.y=d;
  soft(q,brightGold,0,0,0,r,r,.012,.37);
  ball(q,c,0,0,.008,r*.417,r*.417,r*.17,8)
 }
 function buckleFront(y,r,c){
  soft(suit,leather,0,y,.201,r,.065,.031,.58);
  for(const s of sides){
   line(suit,c,[[s*r*.405,y+.035,.221],[s*r*.497,y+.029,.221],[s*r*.497,y-.028,.221],[s*r*.405,y-.034,.221]],.007,6,5);
   rod(suit,c,[r*.407,y+s*.034,.221],[-r*.407,y+s*.034,.221],.007)
  }
  rod(suit,c,[-.004,y,.225],[r*.56,y,.225],.006)
 }
 // Se remata también la parte posterior entre el cuello y la mochila.
 mesh(suit,polish(suit,[[-.189,.101,.091],[-.159,.212,.147],[-.095,.247,.157],[-.03,.223,.153]],20,10),trousers);
 ball(suit,skin,0,.572,0,.109,.133,.112,15);
 panel(suit,jacket,steps,19,(u,t)=>body(TAU*u,-.084+.676*t));
 for(const s of sides){
  const strap=[[s*.171,.115,.128],[s*.204,.302,.137],[s*.23,.451,.112],[s*.203,.542,.071],[s*.187,.551,-.053],[s*.163,.457,-.158]];
  const belt=ballgame?blueInk:sail?0x472128:id===9?charcoal:leather;
  strand(suit,belt,strap,.029,.022,14,6);
  line(suit,id===6?0xe4a867:id===7?red:brightGold,[[s*.191,.179,.154],[s*.213,.301,.156],[s*.237,.449,.133]],.004,10,5);
  soft(suit,ballgame?red:brightGold,s*.207,.294,.163,.052,.03,.015,.44).rotation.z=-s*.13
 }
 // Puños de bota y calzado siguen piezas distintas al pedalear.
 for(const {s,b,shoe} of legs){
  const lower=attach(b),foot=attach(shoe);
  if(ballgame){
   for(let j=0;j<2;j++){
    line(foot,j?white:blueInk,[[s*.102,.069-.025*j,-.073],[s*.12,.015-.022*j,-.003],[s*.11,.043-.023*j,.085]],.012,8);
    bandage(lower,j?blueInk:red,.119,.124,-.133+j*.032,.025)
   }
   bandage(lower,blueInk,.13,.131,-.282,.123,.004);
   bandage(lower,red,.13,.133,-.201,.023);
   star(foot,white,0,.031,-.155,.038);
  }else{
   const lining=id===6?0xb4703e:sail?0xac5731:0x333245;
   const h=sail?-.044:id===9?-.097:-.144;
   loft(lower,shoeColor,[[-.324,.112,.109],[-.3,.127,.128],[-.24,.128,.134],[h-.019,.126,.13],[h,.132,.138]],20,.893);
   bandage(lower,lining,.138,.143,h-.046,.063,-.003);
   bandage(lower,border,.136,.139,h-.058,.015);
   for(const j of [0,1]){
    const y=-.288+.049*j;
    bandage(lower,id===9?red:leather,.131,.14,y,.025);
    soft(lower,id===9?sand:brightGold,.13*s,y+.012,.022,.017,.023,.048,.57)
   }
   line(foot,lining,[[s*.098,.034,-.122],[s*.122,-.016,-.039],[s*.112,.024,.099]],.013,10);
   if(id===9){
    for(const s of sides)line(lower,red,[[s*.059,-.141,.12],[0,-.18,.137],[-s*.059,-.229,.123]],.01,8);
    line(foot,sand,[[-.08,.065,.119],[0,.082,.144],[.08,.065,.119]],.007)
   }
  }
 }
 if(id===6)aventurero();
 if(id===7)pelotero();
 if(id===8)corsario();
 if(id===9)samurai();

 function aventurero(){
  // Sombrero de monte. Copa pinzada y ala recogida en un lateral.
  const clay=0xd89d50;
  const capRows=[[.015,.389,.376],[.094,.387,.373],[.21,.357,.34],[.284,.347,.332],[.319,.314,.306],[.326,.275,.266],[.289,.174,.144],[.269,.001,.001]];
  panel(hat,clay,steps,capRows.length-1,(u,t,i,j)=>{
   const [y,w,d]=capRows[j],a=TAU*u;
   const pinch=bell((abs(sin(a))-.55)*6,(y-.249)*9)*max(0,cos(a));
   return [(w-.031*pinch)*sin(a),y+(.037*sin(a)**2+.014*cos(3*a))*t,(d-.068*pinch)*cos(a)]
  });
  const edge=(u,t,k=0)=>{
   const a=TAU*u,s=sin(a),c=cos(a),lift=max(0,-s)**4;
   return [s*(.339+.229*t-.04*lift*t*t),.033+.144*lift*t*t+.034*s*s*t-.043*c*t+.014*cos(3*a)*t*t+k,c*(.33+.24*t)]
  };
  panel(hat,0xeab462,steps,6,(u,t)=>edge(u,t));
  trim(hat,leather,u=>edge(u,1),.012,steps);
  trim(hat,0xfbd88e,u=>edge(u,.925,.003),.005,steps);
  band(hat,0x4f321f,.407,.398,.018,.127,.014);
  for(const j of [0,1])ellipse(hat,0xc78143,.407-j*.01,.397-j*.01,.061+j*.068,.005);
  // Escarapela de brújula y hojas asimétricas.
  const pin=group(hat,-.209,.13,.342);pin.rotation.y=-.512;
  for(const s of sides){
   const path=[[-.051,.03,-.011],[-.085,.115,.005],[-.13+.068*s,.198+.039*s,-.015]];
   strand(pin,s<0?teal:0x639034,path,t=>.003+.035*sin(PI*t),t=>.003+.018*sin(PI*t),8,6);
   line(pin,0xcbd98b,path.map(([x,y,z])=>[x,y,z+.012]),.003)
  }
  for(const [r,z,c] of [[.083,0,brightGold],[.07,.009,0x184942],[.058,.014,white]])circle(pin,c,0,0,z,r,.015);
  for(const s of sides)panel(pin,s===1?red:blueInk,2,2,(u,t)=>[(u-.5)*.038*(1-t)+s*.026*t,s*.052*t,.026+.004*(1-abs(u*2-1))]);
  ball(pin,brightGold,0,0,.034,.008,.008,.008,7);
  panel(suit,0xfdf1ce,10,9,(u,t)=>body((u-.5)*(.418+.32*t),-.055+.535*t,.007));
  for(let j=0;j<4;j++)ball(suit,leather,0,.041+.091*j,.197-.004*j,.012,.012,.006,8);
  for(const s of sides){
   trim(suit,sierra,t=>body(s*(.211+.158*t),-.053+.541*t,.014),.008);
   // Bolsillos de fuelle con tapetas triangulares sobre el chaleco.
   for(let j=0;j<2;j++){
    const pocket=group(suit,.139*s,.092+.194*j,.161);
    pocket.rotation.y=s*.394;
    const r=j?.061:.075,h=j?.061:.074;
    soft(pocket,0xbd8749,0,0,0,r*2,h*2,.052,.453);
    soft(pocket,0xe7b064,0,-.002,.015,r*1.71,h*1.86,.039,.465);
    panel(pocket,0xffd690,8,3,(u,t)=>[r*(u*2-1),h*(1.1-.66*t-.34*t*sin(PI*u)),.03+.016*sin(PI*t*.65)]);
    ball(pocket,leather,0,.02,.046,.012,.012,.008,8)
   }
  }
  const knot=attach(scarf);
  for(const s of sides)trim(knot,0xffdb79,u=>scarf.userData.surface(s*u*1.48,.154,.005),.004);
  ball(knot,leather,0,-.08,.285,.039,.037,.025,12);
  circle(knot,brass,0,-.08,.309,.022);
  for(const {u} of arms){
   const sleeve=attach(u);
   bandage(sleeve,0xc38447,.114,.127,-.146,.045);
   bandage(sleeve,sand,.116,.129,-.119,.013)
  }
  // Manta atada, mapa enrollado y cantimplora a ambos lados.
  const roll=group(bag,0,.217,.126);
  cyl(roll,teal,0,0,0,.076,.076,.554,20).rotation.z=PI/2;
  for(const s of sides){
   for(let j=0;j<3;j++)mesh(roll,new T.TorusGeometry(.071-.023*j,.005,4,14),0x69b090,s*.278,0,0).rotation.y=PI/2;
   cyl(roll,leather,s*.173,0,0,.081,.081,.039,18).rotation.z=PI/2;
   soft(roll,brass,s*.173,0,.081,.052,.03,.011,.41)
  }
  const bottle=group(bag,.232,-.018,.068);bottle.rotation.z=-.142;
  loft(bottle,0x448d84,[[-.113,.033,.033],[-.101,.055,.055],[.052,.055,.055],[.079,.029,.029],[.097,.026,.026]],14);
  cyl(bottle,brass,0,.105,0,.032,.032,.029);
  bandage(bottle,leather,.057,.057,-.063,.044);
  const sheet=group(bag,-.223,.008,.082);sheet.rotation.z=.168;
  cyl(sheet,cream,0,0,0,.047,.047,.273,16);
  for(const s of sides)cyl(sheet,sierra,0,.061*s,0,.051,.051,.037,14);
  trimPack(bag,1,false)
 }
 function pelotero(){
  // Seis gajos con costuras hundidas, visera envolvente y C en relieve.
  const rows=[[0,.386,.377],[.102,.391,.375],[.218,.359,.348],[.303,.289,.271],[.349,.211,.193],[.379,.124,.115],[.392,.001,.001]];
  const crown=(a,t,depth=0)=>{
   const y=.392*sin(t*PI/2),[x,z]=profile(rows,y),r=.001-.007*pow((1+cos(6*(a+PI/6)))/2,18);
   return [(x+r+depth)*sin(a),y,(z+r+depth)*cos(a)]
  };
  for(let j=0;j<6;j++){
   const a=j*PI/3;
   panel(hat,j===0?0xfff8e8:j===3?red:blueInk,10,13,(u,t)=>crown(a+PI/3*(u-.5),t));
   trim(hat,j===1||j===0?red:0x6485c1,t=>crown(a-PI/6,t,.007),.0044,13);
   const h=group(hat,...crown(a,.567,.001));h.rotation.order='YXZ';h.rotation.y=a;h.rotation.x=-.61;
   circle(h,j===0?0xbf9f7c:0xabcfec,0,0,0,.016);circle(h,indigo,0,0,.004,.011)
  }
  const visor=(u,t,e=0)=>{
   const a=(u-.5)*2.31;
   return [sin(a)*(.372+.068*t),.013-.037*a*a+.018*sin(PI*t)+.017*t+e,(.36*cos(a)+t*.236*cos(1.289*a))]
  };
  panel(hat,0x951321,28,5,(u,t)=>visor(u,t,-.019));
  panel(hat,red,28,5,(u,t)=>visor(u,t));
  trim(hat,red,u=>visor(u,1,-.008),.012,28);
  trim(hat,white,u=>visor(u,1,-.011),.004,28);
  trim(hat,0xff6f62,u=>visor(u,.88,.003),.003,28);
  ball(hat,red,0,.397,0,.037,.016,.037,12);
  for(const [c,r,d] of [[blueInk,.034,.007],[red,.021,.023]]){
   const stroke=t=>{
    const a=mix(.728,TAU-.71,t),x=.077*cos(a)+.022*sin(a),y=.168+.088*sin(a),[w,z]=profile(rows,y);
    return [x,y,z*sqrt(1-(x/w)**2)+d]
   };
   trim(hat,c,stroke,r,24);
   for(const j of [0,1])ball(hat,c,...stroke(j),r,r,r,8)
  }
  star(hat,red,.027,.166,.381,.034);
  // Pequeño emblema de la agencia en el panel del costado.
  const pin=group(hat,-.35,.152,.132);pin.rotation.order='YXZ';pin.rotation.y=-1.2;pin.rotation.x=-.22;
  badge(pin,0,0,.01,.079,emblem);
  for(const s of sides)trim(hat,white,t=>crown(PI+s*(.086+t*.414),.086,.004),.007);
  // Dorsal 10 con bloque y contrabloque dibujados sobre los dos paneles.
  function number(g,x,y,z,k,shadow,maincol){
   const n=group(g,x,y,z);n.scale.setScalar(k);
   for(const [c,d,w] of [[shadow,0,.044],[maincol,.019,.026]]){
    const a=group(n,0,0,d);
    box(a,c,-.096,0,0,w*2,.29,.02);
    box(a,c,-.128,.097,0,.106,w*2,.02).rotation.z=.563;
    box(a,c,-.091,-.124,0,.154,w*1.27,.02);
    line(a,c,[[.102,.124,0],[.034,.116,0],[.022,0,0],[.035,-.108,0],[.097,-.119,0],[.155,-.108,0],[.164,0,0],[.154,.108,0],[.102,.124,0]],w,25,7)
   }
  }
  panel(suit,blueInk,12,7,(u,t)=>body((u*2-1)*.49*t,.414+.145*t,.008));
  band(suit,blueInk,.184,.168,.528,.057,.056);
  for(const s of sides){
   // Pespuntes y vivos que siguen el hombro.
   const neck=(u,t)=>body(s*(t*.48+u*.179),.413+.146*t-.008*u,.011);
   panel(suit,blueInk,4,10,neck);
   trim(suit,red,t=>neck(1,t),.007);
   trim(suit,red,t=>body(.045*s,.022+.392*t,.01),.004);
   for(let j=1;j<=8;j++)trim(suit,0xb4bdcc,t=>body(s*(.063+j*.209),.029+(j<3?.402:.476)*t,.0035),.0018,13)
  }
  for(let j=0;j<4;j++)ball(suit,white,0,.078+.064*j,.188,.012,.012,.006,9);
  sash(blueInk,-.071,.089,0);sash(red,-.018,.021,0,.003);
  buckleFront(-.029,.109,white);
  number(suit,-.101,.228,.171,.344,blueInk,red);
  const sponsor=group(suit,.105,.319,.17);sponsor.rotation.y=.336;
  badge(sponsor,0,0,0,.067);
  for(const {u,s} of arms){
   const jersey=attach(u);
   loft(jersey,white,[[-.144,.12,.125],[-.125,.12,.13],[-.046,.12,.132],[.031,.107,.125],[.083,.074,.086],[.105,.002,.003]],22);
   bandage(jersey,red,.125,.137,-.141,.032);
   bandage(jersey,blueInk,.126,.139,-.096,.019);
   const patch=group(jersey,.121*s,-.014,0);patch.rotation.y=s*PI/2;
   circle(patch,blueInk,0,0,0,.047);star(patch,white,0,0,.005,.038);
   const side=attach(legs.find(a=>a.s===s).a);
   for(let j=0;j<2;j++)line(side,j?red:blueInk,[[s*.13,-.081,.028*j],[s*.159,-.15,.028*j],[s*.154,-.23,.028*j],[s*.128,-.321,.028*j]],.009,11)
  }
  number(bag,.008,-.134,.215,.404,red,white);
  // Pelota cosida en el bolsillo lateral.
  const ballHolder=group(bag,.235,.015,.053);ballHolder.rotation.y=.44;
  ball(ballHolder,white,0,.002,0,.088,.088,.088,18);
  for(const s of sides){
   const track=t=>{
    const y=mix(-1.15,1.15,t),a=s*(.421+.938*y*y);
    return [.089*cos(y)*sin(a),.089*sin(y),.089*cos(a)*cos(y)]
   };
   trim(ballHolder,red,track,.003,14);
   for(let i=1;i<8;i++){const [x,y,z]=track(i/8);line(ballHolder,red,[[x-.006,y-.002,z+.003*s],[x+.006,y+.002,z-.003*s]],.0024,3,4)}
  }
  bandage(ballHolder,blueInk,.089,.092,-.111,.089,-.004);
  bandage(ballHolder,red,.097,.098,-.046,.014);
  for(const s of sides)trim(bag,white,t=>[s*(.164+.046*sin(t*PI)),.162-.332*t,.108+.02*sin(t*PI)],.008);
  star(bag,white,-.153,-.151,.19,.031)
 }
 function corsario(){
  // El ala se pliega hacia la copa en tres puntos. Una escarapela sujeta
  // dos plumas de guacamaya al lado izquierdo del sombrero.
  const midnight=0x101c39,scarlet=0xbc1229,ribbon=0xe7a343;
  const capRows=[[-.02,.38,.371],[.023,.401,.391],[.151,.385,.373],[.239,.327,.318],[.32,.246,.258],[.36,.135,.13],[.368,.003,.003]];
  mesh(hat,polish(hat,capRows,32,14),0x232d48);
  const wrap=(u,t)=>{
   const a=TAU*u;
   return [(.394+.011*sin(PI*t))*sin(a),-.016+.091*t+.012*sin(3*a+t),(.39+.009*sin(PI*t))*cos(a)]
  };
  panel(hat,scarlet,36,6,wrap);
  trim(hat,red,u=>wrap(u,.26),.007,30);
  const edge=(u,t,k=0)=>{
   const a=TAU*u,bend=.5+.5*cos(3*a),front=max(0,cos(a))**6;
   const r=.381+(.222-.194*bend)*t+.075*bend*sin(PI*t)+.074*t*front+k;
   const y=.043+t*(.071+.206*bend+.068*front)+.015*t*sin(5*a)-.031*bend*sin(t*PI);
   return [r*sin(a),y,r*cos(a)]
  };
  panel(hat,midnight,60,8,(u,t)=>edge(u,t));
  trim(hat,0x794221,u=>edge(u,.988),.022,60);
  trim(hat,brightGold,u=>edge(u,1,.007),.017,60);
  trim(hat,sand,u=>edge(u,.962,.019),.004,60);
  trim(hat,ribbon,u=>edge(u,.837,.005),.006,60);
  for(const s of sides){
   for(let j=0;j<3;j++){
    const u=(.091+j*.018)*s;
    line(hat,sand,[edge(u,.511,.005),edge(u,.743,.005),edge(u,.956,.008)],.006,5,4)
   }
   const tail=group(hat,.237,-.008,-.298);
   tail.rotation.z=s*.34;
   panel(tail,s>0?red:scarlet,5,9,(u,t)=>[.027+.077*(u-.5)+.186*t,-.126*t+.033*sin(5*t)+.019*cos(6*u),-.021*t-.046*sin(3*t)-.016*u]);
  }
  ball(hat,scarlet,.266,.013,-.303,.058,.063,.049,12);
  const stem=(t,j)=>[-.333-.127*t-.231*t*t+.083*j*t,.146+(.354+j*.077)*sin(t*2.04),.368-.216*t-.173*t*t];
  for(const j of [0,1])for(const s of sides){
   panel(hat,j===0?(s<0?scarlet:0xfe492a):(s<0?0xe19a38:0xffd276),4,23,(u,t)=>{
    const [x,y,z]=stem(t,j),notch=1-.245*pow(max(0,cos(38*t)),7);
    const w=s*u*(.078-.031*j)*sin(t*PI)**.739*notch;
    return [x+w*(1-.99*t),y+w*(.29+t),z+.038*abs(w)-.026*u*u]
   });
   if(s===1)trim(hat,j?ribbon:sand,t=>stem(t,j),.005,16)
  }
  const pin=group(hat,-.345,.122,.397);pin.rotation.y=-.676;
  for(const [r,z,c] of [[.079,0,0x7f1a22],[.061,.013,brightGold],[.041,.029,teal]])circle(pin,c,0,0,z,r,.016);
  ball(pin,0x9ff1ef,-.008,.04,.038,.012,.012,.006,7);
  const insignia=group(hat,0,.201,.516);insignia.rotation.x=.041;
  anchor(insignia,brightGold,0,0,0,.122);
  // Cuello claro y chorrera de tres volantes, solapas de galón ancho.
  band(suit,white,.181,.178,.48,.113,.069);
  panel(suit,white,12,13,(u,t)=>body((2*u-1)*(.257+.194*t),.065+.468*t,.007));
  for(let i=0;i<3;i++){
   const level=.427-i*.082;
   const flounce=(u,t)=>[.092*(u*2-1)*(1.36-.46*t-.153*i),level+.071*t-.033*sin(PI*u)+.012*cos(7*PI*u),.169+.039*(1-t)+.012*sin(9*PI*u)];
   panel(suit,i%2?0xf5deb6:white,18,5,flounce);
   trim(suit,0xf7c777,t=>flounce(t,0),.004,18)
  }
  jewel(suit,teal,0,.465,.218,.065);
  for(const s of sides){
   const lapel=(u,t)=>body(s*(.315+.192*t+u*(.16+.263*t)),.066+.458*t,.011+.015*u);
   panel(suit,0x283953,5,11,lapel);
   trim(suit,brightGold,t=>lapel(.115,t),.008);
   trim(suit,0xd99038,t=>lapel(.277,t),.0035);
   for(let i=0;i<4;i++){
    const t=.103+.195*i;
    const [x,y,z]=lapel(.714,t);
    ball(suit,brass,x,y,z+.005,.018,.018,.01,9);
    trim(suit,sand,u=>lapel(.157+u*.447,t-.026*sin(PI*u)),.0038,6)
   }
  }
  sash(red,.015,.069,.031);
  sash(leather,-.062,.084,.011,.008);
  buckleFront(-.014,.143,brightGold);
  for(const {u,s,f} of arms){
   const shoulder=attach(u),sleeve=attach(f);
   bandage(sleeve,scarlet,.117,.119,-.257,.103,.002);
   for(let j=0;j<2;j++)bandage(sleeve,brightGold,.123,.124,-.25+.064*j,.016);
   ball(shoulder,0xb86b28,s*.039,.065,0,.126,.048,.14,14);
   ball(shoulder,brightGold,s*.044,.075,0,.128,.041,.143,14);
   for(let i=0;i<9;i++){
    const a=i*PI/8,x=s*(.039+.127*sin(a)),z=.128*cos(a);
    line(shoulder,i%2?sand:brightGold,[[x,.08,z],[x+s*.009,.029,z*1.05],[x+s*.015,-.023-.021*sin(a),z*1.079]],.009,7,4)
   }
  }
  // Herrajes de baúl y pergamino. Las tapas no ocultan la marca DLA.
  for(const s of sides){
   trim(bag,ribbon,t=>[s*(.145+.033*sin(t*PI)),.191-.367*t,.108+.043*sin(t*PI)+.049*t],.015);
   for(let i=0;i<5;i++)ball(bag,sand,s*(.145+.033*sin(i*PI/4)),.191-.09175*i,.12+.043*sin(i*PI/4)+.01225*i,.009,.009,.009,7)
  }
  const chart=group(bag,-.239,.009,.104);chart.rotation.z=.125;
  cyl(chart,0xf0ce92,0,0,0,.052,.052,.36,16);
  for(const s of sides)bandage(chart,scarlet,.056,.056,-.024+.081*s,.043);
  anchor(bag,brightGold,0,-.132,.222,.077);
  star(bag,sand,.085,-.096,.202,.024);
  star(bag,sand,-.085,-.146,.21,.018)
 }
 function samurai(){
  const plum=0x241627,blackLacquer=0x1a1a2a,crimson=0xba1228,vermilion=0xf43127,mid=0x343049;
  // Recogido corto. Las mechas se dirigen a la atadura sobre la nuca.
  const rows=[[-.016,.37,.359,-.003],[.078,.379,.37,-.008],[.168,.352,.337,-.021],[.249,.292,.277,-.049],[.31,.201,.216,-.083],[.34,.101,.145,-.102],[.372,.011,.024,-.131]];
  const mane=(a,t,d=0)=>{
   const y=-.016+.388*t,[x,z,k]=profile(rows,y),r=.007*cos(a*13+1.057*t)*sin(PI*t)+d;
   return [(x+r)*sin(a),y+.008*sin(a*8+1.33*t),k+(z+r)*cos(a)]
  };
  panel(hat,0x211516,48,15,(u,t)=>mane(u*TAU,t));
  for(let j=0;j<16;j++){
   const a=j*TAU/16;
   const lane=points(5,t=>mane(a+.277*t,.298+.643*t,.002));
   strand(hat,j%2?0x28191a:0x321f1b,lane,t=>.003+.024*sin(PI*t),.012,9,5)
  }
  const bun=group(hat,0,.331,-.114);bun.rotation.x=-.414;
  loft(bun,0x211216,[[-.06,.097,.094],[.062,.111,.103],[.088,.151,.142],[.128,.166,.155],[.188,.142,.125],[.223,.093,.091],[.239,.016,.016]],22);
  for(let j=0;j<12;j++){
   const a=j*TAU/12,s=sin(a),c=cos(a);
   strand(bun,j%2?0x281619:0x351d19,[[s*.112,.061,c*.108],[s*.155,.121,c*.148],[s*.131,.19,c*.125],[s*.061,.229,c*.061],[0,.23,0]],t=>.007+.024*sin(PI*t),.019,8,5)
  }
  bandage(bun,red,.121,.111,-.008,.087);bandage(bun,brightGold,.125,.116,.009,.021);
  const fabric=(u,t)=>{
   const a=TAU*u,b=.392+.009*sin(PI*t)-.012*t*t;
   return [b*sin(a),.005+.117*t+.013*cos(a*3+.481*t),-.008+b*cos(a)]
  };
  panel(hat,crimson,40,7,fabric);
  trim(hat,vermilion,u=>fabric(u,.311),.008,38);
  trim(hat,brightGold,u=>fabric(u,.89),.005,38);
  const tie=group(hat,0,.039,-.388);
  for(const s of sides){
   const cloth=(u,t)=>[s*(.034+.213*t+.051*t*t)+s*.046*(u-.5),-.176*t+.096*s*t+.046*sin(5*t)+.061*u,-.091*sin(PI*t*.9)-.02*sin(7*u+4*t)];
   panel(tie,s>0?vermilion:crimson,6,12,cloth);
   trim(tie,brass,u=>cloth(u,.871),.008,7)
  }
  ball(tie,red,0,.032,0,.071,.059,.038,10);
  // Creciente de media luna en latón repujado y flor de ciruelo.
  function blossom(g,x,y,z,r){
   const flower=group(g,x,y,z);flower.scale.setScalar(r);
   circle(flower,plum,0,0,0,1,.116);
   mesh(flower,new T.TorusGeometry(.967,.059,4,18),brightGold,0,0,.046);
   for(let j=0;j<5;j++){
    const a=j*TAU/5;
    ball(flower,brightGold,.459*sin(a),.459*cos(a),.092,.221,.362,.103,8).rotation.z=-a
   }
   circle(flower,red,0,0,.168,.179,.111)
  }
  for(const s of sides){
   const arc=(u,t)=>[s*(.038+.172*sin(1.648*t)+.018*t*t+.036*u*sin(PI*t)),.078+.206*t*t+.053*(1-u)*(1-t*t),.38-.089*t*t+.023*sin(u*PI)*(1-t)];
   panel(hat,brightGold,5,16,arc);
   trim(hat,sand,t=>arc(.013,t),.005);
   for(let j=0;j<3;j++){
    const a=.844+j*.229;
    ball(hat,brightGold,s*.394*sin(a),.064,.394*cos(a)-.009,.012,.012,.011,7)
   }
  }
  blossom(hat,0,.106,.389,.081);
  // Cuello cruzado de kimono, peto articulado y faja ancha de dos tonos.
  panel(suit,crimson,12,6,(u,t)=>body((u*2-1)*.684*t,.365+.196*t,.006));
  band(suit,crimson,.179,.167,.52,.072,.053);
  for(const s of sides){
   const trimLine=(u,t)=>body(s*(-.381+1.211*t+.293*u),.274+.267*t-.019*u,.009+(s>0?.009:0));
   panel(suit,s>0?crimson:mid,4,12,trimLine);
   trim(suit,brightGold,t=>trimLine(0,t),.005);
   trim(suit,vermilion,t=>trimLine(.849,t),.004)
  }
  for(let j=0;j<4;j++){
   const plate=(u,t)=>body((u*2-1)*1.195,.097+j*.065+t*.059+.024*u*(1-u)+.011*cos(TAU*u),.014+.019*t);
   panel(suit,j%2?blackLacquer:mid,21,4,plate);
   trim(suit,j===3?brightGold:crimson,t=>plate(t,.863),.006,18);
   for(let i=0;i<4;i++){
    const x=.151+.217*i;
    trim(suit,vermilion,t=>plate(x+.048*t,.781-.576*t),.006,4);
    trim(suit,i===0||i===3?brightGold:crimson,t=>plate(x+.048*t,.18+.572*t),.006,4)
   }
  }
  blossom(suit,0,.321,.223,.063);
  sash(mid,-.081,.159,0);
  sash(crimson,-.047,.093,.022,.014);
  sash(vermilion,-.021,.034,-.017,.024);
  for(const s of sides){
   const knot=group(suit,s*.052,-.007,.221);
   knot.rotation.z=.261*s;
   line(knot,red,points(12,t=>[.061*sin(TAU*t),.029*cos(TAU*t),.018*sin(PI*t)]),.015,16,6)
  }
  jewel(suit,red,0,-.009,.247,.061);
  for(const {u,s,f} of arms){
   const armor=attach(u),guard=attach(f);
   // Las láminas del hombro siguen al húmero, evitan el cuello y las orejas.
   for(let j=0;j<3;j++){
    const scale=(u,t)=>{
     const a=mix(-.049,PI+.049,u),rad=.11+.014*j+.019*(1-t);
     return [s*(rad*sin(a)+.003*j),.055-.059*j-.072*(1-t)+.023*sin(a),rad*cos(a)]
    };
    panel(armor,j===1?blackLacquer:crimson,14,3,scale);
    trim(armor,brightGold,t=>scale(t,0),.005,12);
    for(const i of [2,5,8]){
     const a=scale(.1*i,.417);
     ball(armor,brass,...a,.012,.012,.012,7)
    }
   }
   bandage(guard,blackLacquer,.118,.119,-.242,.144);
   for(const [c,y] of [[red,-.223],[brightGold,-.176],[red,-.127]])bandage(guard,c,.122,.121,y,.016)
  }
  // El escudo de flor bordado en el bolsillo identifica a la casa del pequeño guerrero.
  blossom(bag,0,-.127,.214,.077);
  for(const s of sides){
   for(let j=0;j<5;j++){
    const y=-.144+j*.061;
    trim(bag,j%2?mid:crimson,t=>[s*(.174+.061*sin(t*PI)),y+.006*cos(t*PI),.13-.19*t],.021,9);
    ball(bag,brightGold,s*.19,y,.133,.012,.013,.012,8)
   }
   trim(bag,red,t=>[s*(.173+.012*sin(t*PI)),.136-.266*t,.128+.018*t],.009)
  }
 }

}

// Kiko · Colección de Aventuras. Estas recetas se ejecutan al vestir una sola
// prenda. Los accesorios rígidos se unen en el espacio local de su articulación.
const tonosKiko={
 6:[0,0,0,0,0,0,0x163465,0x206ca4,0xbf1828,0xffeed0],
 7:[0,0,0,0,0,0,0x9d261e,0xffd59b,0xc92723,0xffeacd],
 8:[0,0,0,0,0,0,0x352365,0x572878,0x643bb8,0xffcc63],
 9:[0,0,0,0,0,0,0x164579,0x227aa9,0x55b9da,0xc4faff]
};
function aventuraKiko({actor,id,hat,pack,scarf,attach,head,chest,arms,legs,cleanup,animate}){
 const snow=0xfffcf1,navy=0x10264b,royal=0x145997,ruby=0xd71d2b,wood=0x864026;
 const sky=0x53ccf3,silver=0xc6e0f5,steel=0x3e6a99,frost=0xe9ffff,ocean=0x123b73;
 const violet=0x50268b,night=0x211645,brocade=0x353088,teal=0x00bfcb;
 const dress=attach(chest),bag=attach(pack);
 // Al rodar sobre la mochila ceden los objetos textiles junto al bolsillo.
 animate((t,phase,m)=>{
  const fold=ease(clamp(((m.slide||0)-.53)/.47));
  bag.scale.z=1-.217*fold;bag.position.y=.014*fold
 });
 const old=scarf.visible;
 scarf.visible=false;cleanup(()=>{scarf.visible=old});
 const body=[[-.35,.228,.216],[-.267,.374,.357],[-.113,.477,.458],[.083,.536,.493],[.309,.545,.494],[.5,.505,.447],[.652,.393,.376]];
 // Las costuras y el paño se apoyan en las mismas secciones que la pechera.
 function surface(a,y,delta=0){
  const [w,d]=profile(body,y);
  const dr=.018+delta+.004*sin(11*a+4*y)*cos(7*y);
  return [(w+dr)*sin(a),y,(d+dr)*cos(a)]
 }
 function seam(g,c,fn,r=.008,n=16){
  return line(g,c,Array.from({length:n+1},(_,i)=>fn(i/n)),r,n+2,5)
 }
 const arc=(c,a,b,fn,r=.009,n=22)=>seam(dress,c,t=>fn(mix(a,b,t)),r,n);
 const panel=(c,n,m,fn)=>mesh(dress,grid(n,m,fn),c);
 function coat(c,border,hem=-.171){
  const edge=a=>hem+.017*cos(a*2)+.013*sin(a*5);
  panel(c,mobileDevice?32:48,13,(u,t)=>{
   const a=(u-.5)*TAU;
   return surface(a,mix(edge(a),.526,t),.004*cos(25*a+3*t)*pow(1-t,3))
  });
  arc(border,-PI,PI,a=>surface(a,edge(a)),.014,42)
 }
 function torus(g,c,x,y,z,r,w,n=24){
  return mesh(g,new T.TorusGeometry(r,w,5,n),c,x,y,z)
 }
 function disc(g,c,x,y,z,r){
  return cyl(g,c,x,y,z,r,r,.012,24).rotateX(PI/2)
 }
 // Bordado de cuatro puntas abombado, con puntas de longitud desigual.
 function gleam(g,c,x,y,z,h,tilt=0){
  const m=mesh(g,grid(8,2,(u,t,i)=>{
   const r=h*(i%2?.257:1)*t;
   return [r*.72*sin(TAU*u),r*cos(TAU*u),h*.19*(1-t)]
  }),c,x,y,z);
  m.rotation.z=tilt
 }
 function jewel(g,x,y,z,r,c,base){
  const q=group(g,x,y,z);
  for(const [a,h,b,shift] of [[1,.28,base,0],[.74,.58,c,.011]]){
   const g=grid(4,1,(u,t)=>{
    const s=r*t*a;
    return [.73*s*sin(TAU*u),s*cos(TAU*u),shift+r*h*(1-t)]
   }).toNonIndexed();
   g.computeVertexNormals();g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
   mesh(q,g,b)
  }
  gleam(q,frost,-r*.21,r*.28,r*.36+.012,r*.132)
 }
 function knot(y){
  for(const s of sides){
   // Dos cintas con corte al bies y un pliegue en la costura.
   const p=(u,t)=>{
    const a=(u-.5)*2;
    return [s*(.012+.107*t+.059*a*(.6+t*.55)),y-.163*t-.022*a*t*t+.021*sin(PI*t),.558+.026*sin(PI*t)+.019*(1-a*a)+.014*a-.014*t*t]
   };
   panel(s===1?ruby:0xb6092a,8,9,p);
   seam(dress,0xf96332,k=>p(.914,k),.004,7)
  }
  const g=group(dress,0,y,.565);g.rotation.z=-.16;
  mesh(g,polish(g,[[-.061,.048,.027],[-.048,.073,.045],[0,.078,.057],[.041,.069,.046],[.053,.052,.028]],16,9,.83),ruby);
  line(g,0xf04b27,[[-.059,.031,.031],[-.009,.001,.057],[.062,-.017,.037]],.005,9,4)
 }
 // Ancla bordada que se lee de frente y en los pequeños parches del morral.
 function anchor(g,x,y,z,r,c){
  const a=group(g,x,y,z);a.scale.setScalar(r);
  torus(a,c,0,.716,0,.194,.078,12);
  rod(a,c,[0,-.75,0],[0,.531,0],.091);
  rod(a,c,[-.413,.292,0],[.413,.292,0],.083);
  for(const s of sides){
   line(a,c,[[0,-.77,0],[s*.456,-.616,0],[s*.723,-.22,0]],.091,7,5);
   mesh(a,new T.ConeGeometry(.178,.331,5),c,s*.683,-.154,0).rotation.z=-s*.338
  }
 }
 // Faldón partido. Se mueve junto a la mochila y deja libres las puntas de las alas.
 function cape(c,trim,inside){
  const mantle=attach(pack);
  for(const s of sides){
   const p=(u,t,extra=0)=>{
    const w=mix(.171,.314,t),fold=sin(PI*u*3.2-.41*t);
    return [s*(.014+w*u+.021*sin(PI*t)),.196-t*(.619-.129*u+.036*cos(PI*u*3)),.018+.113*t*t+.044*sin(PI*t)+fold*(.013+.031*t)-.088*u+extra]
   };
   mesh(mantle,grid(14,11,(u,t)=>p(u,t)),c);
   mesh(mantle,grid(14,2,(u,t)=>p(u,.899+.094*t,.003)),inside);
   seam(mantle,trim,u=>p(u,.99,.004),.009,16);
   seam(mantle,trim,t=>p(.997,t,.004),.008,10);
   seam(mantle,trim,u=>p(u,.897,.004),.004,15);
   const [x,y,z]=p(.62,.812,.021);gleam(mantle,trim,x,y,z,.044,s*.157)
  }
  animate((t,phase,m)=>{
   const slide=m.slide||0;
   mantle.scale.y=1-.32*slide;mantle.scale.z=1-.284*slide;
   mantle.rotation.x=(-.046-.057*sin(phase*2-.4)*(m.idle?.23:1)-.081*(m.air||0))*(1-slide)+.092*slide;
   mantle.rotation.y=.053*sin(4*t)+.086*(m.lean||0)
  })
 }
 function sailor(){
  // Gorra francesa con corona plegada, borla escarlata y dos cintas de popa.
  const rows=[[-.011,.35,.331],[0,.38,.366],[.085,.377,.361],[.113,.435,.41],[.16,.459,.43],[.187,.451,.422],[.221,.401,.381],[.263,.251,.224],[.282,.014,.015]];
  mesh(hat,grid(56,20,(u,t)=>{
   const a=TAU*u,y=mix(-.011,.282,t),[w,d]=profile(rows,y),fold=1-.025*pow(.5+.5*cos(12*a),3)*sin(PI*t);
   return [w*fold*sin(a)-.036*t*t,y+.026*t*sin(a),d*fold*cos(a)-.014*t*t]
  }),snow);
  band(hat,navy,.393,.38,0,.11,.002);
  for(const y of [.009,.099])ellipse(hat,brass,.394,.381,y,.005);
  ellipse(hat,0xd4e0ef,.438,.411,.129,.006,.011);
  const tuft=group(hat,-.039,.299,-.01);
  ball(tuft,ruby,0,.021,0,.086,.091,.087,16);
  for(let k=0;k<9;k++){
   const a=k*TAU/9;
   ball(tuft,k%2?0xd71a29:0xe32823,.059*sin(a),.025+.009*sin(3*a),.059*cos(a),.029,.054,.029,8)
  }
  const pin=group(hat,0,.065,.404);pin.rotation.x=.331;
  disc(pin,navy,0,0,0,.087);torus(pin,brass,0,0,.009,.076,.007);
  anchor(pin,0,0,.016,.059,butter);
  for(const s of sides){
   const p=(u,t)=>[s*(.009+.132*t+.068*u),.057-.284*t-.017*t*t*cos(2*PI*u),-.373-.055*t-.009*sin(PI*u)-.017*sin(t*PI)];
   mesh(hat,grid(6,10,p),navy);seam(hat,brass,u=>p(u,.862),.005,6)
  }
  coat(0xe5f2fd,navy,-.195);
  for(const y of [-.124,-.053,.018])panel(navy,48,2,(u,t)=>{
   const a=(u-.5)*TAU;
   return surface(a,y+.035*t+.012*sin(2*a)+.004*cos(6*a),.007)
  });
  const lower=a=>.197+.18*abs(sin(a));
  panel(navy,32,9,(u,t)=>{
   const a=mix(-1.53,1.53,u);
   return surface(a,mix(lower(a),.57,t),.025+.023*cos(PI*t*2))
  });
  for(const dy of [.017,.048])arc(snow,-1.48,1.48,a=>surface(a,lower(a)+dy,.053-dy*.32),.007,32);
  for(const s of sides){
   const sash=(u,t)=>surface(s*(.973*t+.061*(2*u-1)),.244+.286*t-.045*(2*u-1),.075+.016*sin(PI*u));
   panel(ruby,6,12,sash);seam(dress,0xeb4225,t=>sash(.17,t),.005,10);
   const button=group(dress,...surface(s*.389,.183,.007));button.rotation.y=.389*s;
   ball(button,brass,0,0,0,.022,.023,.011,8)
  }
  panel(0xfff1d4,14,5,(u,t)=>{
   const a=2*u-1;
   return surface(.699*a,.323+.22*t+.139*(1-t)*abs(a),.065)
  });
  arc(royal,-.512,.512,a=>surface(a,.387+.217*abs(a),.074),.008);
  knot(.238);
  const ring=group(bag,0,-.116,.213);
  torus(ring,snow,0,0,0,.087,.023);
  for(let i=0;i<4;i++)mesh(ring,new T.TorusGeometry(.087,.024,6,6,.602),ruby).rotation.z=.48+i*PI/2;
  for(const s of sides){
   line(bag,butter,[[s*.065,-.177,.213],[s*.184,-.147,.172],[s*.213,.021,.106],[s*.177,.166,.133],[s*.084,.171,.146]],.008,15,5);
   for(const h of [.013,.046])line(bag,snow,[[s*.111,h,.155],[s*.169,h,.142],[s*.2,h,.109]],.008,7,5)
  }
 }
 function chef(){
  // El toque se abomba en lóbulos continuos. El paño se estrecha en la base.
  const rows=[[0,.32,.31],[.103,.323,.309],[.144,.368,.358],[.196,.426,.413],[.291,.452,.434],[.374,.418,.396],[.416,.323,.312],[.439,.171,.167],[.449,.01,.008]];
  mesh(hat,grid(mobileDevice?56:80,22,(u,t)=>{
   const a=TAU*u,y=.449*t,[w,d]=profile(rows,y);
   const fold=sin(PI*t)**.69*(.016*cos(a*8+.21*t)-.046*pow(.5-.5*cos(8*a+.21*t),4)+.004*cos(16*a));
   return [(w+fold)*sin(a)+.04*t*t,y+.016*sin(a*3)*t*(1-t)+.73*fold*t,(d+fold)*cos(a)-.029*t*t]
  }),snow);
  loft(hat,0xfff5d9,[[-.01,.318,.293],[0,.373,.353],[.021,.377,.358],[.137,.363,.354],[.153,.359,.349]],40);
  for(const h of [.019,.045])ellipse(hat,ruby,.377,.359,h,.006);
  ellipse(hat,0xe8c492,.365,.356,.131,.007);
  // Distintivo del horno. Dos espigas de trigo bajo el emblema DLA.
  badge(hat,0,.091,.367,.063);
  for(const s of sides)for(let j=0;j<4;j++){
   const a=.221+.041*j;
   ball(hat,brass,s*.375*sin(a),.07+.012*j,.361*cos(a),.007,.017,.006,7).rotation.z=s*(j%2?.391:-.87)
  }
  coat(0xf3c990,ruby,-.128);
  // Delantal con bolsillo curvo, costuras y botones de chaquetilla.
  function apron(u,t,d=0){
   const a=(u*2-1)*(.979-.259*t),y=mix(-.236+.071*(2*u-1)**2,.389,t);
   return surface(a,y,.028+.011*sin(PI*t)+.008*cos(11*a)*pow(1-t,2)+d)
  }
  panel(snow,30,14,(u,t)=>apron(u,t));
  for(let i=0;i<2;i++){
   seam(dress,ruby,u=>apron(u,.069+i*.031,.007),.005,23);
   seam(dress,0xf7c373,t=>apron(i,t,.002),.009);
   for(let j=0;j<3;j++){
    const point=apron(i?.199:.801,.766-.146*j,.009);
    ball(dress,navy,...point,.023,.023,.016,10)
   }
  }
  panel(0xffefd4,12,4,(u,t)=>apron(.349+u*.302,.173+.236*t,.014));
  seam(dress,ruby,t=>apron(.349+t*.302,.397,.026),.009);
  const cuff=group(dress,0,-.061,.575);
  for(const s of sides)ball(cuff,ruby,.016*s,0,0,.021,.038,.008,9).rotation.z=-.697*s;
  for(const s of sides){
   const collar=(u,t)=>{
    const a=1.18*u;
    return surface(a*s,mix(.297+.141*sin(a),.539,t),.055+.015*sin(t*PI)+.008*sin(4*t*PI-2*a)*sin(t*PI))
   };
   panel(0xbb1023,16,8,collar);seam(dress,ruby,u=>collar(u,.104),.014);
   seam(dress,0xef3b2b,u=>collar(u,.588),.006);
  }
  knot(.306);
  // En la espalda, espátula de madera, cuchara y pan de masa madre.
  for(const s of sides){
   const tool=group(bag,s*.228,.052,.087);tool.rotation.z=-s*.191;
   cyl(tool,wood,0,.037,0,.011,.013,.248,9);
   if(s>0){
    soft(tool,0xbd8036,0,.175,0,.087,.107,.022,.62);
    for(const j of [-1,0,1])soft(tool,0x8e481c,.019*j,.179,.012,.009,.061,.004,.83)
   }else{
    ball(tool,0xc9843d,0,.178,0,.046,.081,.019,12);
    ball(tool,0x975327,0,.189,.01,.033,.054,.01,12)
   }
   soft(bag,0xffd99b,s*.234,-.065,.054,.083,.136,.157,.63);
   for(let i=0;i<2;i++)line(bag,ruby,[[s*.201,-.013-i*.021,.132],[s*.259,-.013-i*.021,.128],[s*.271,-.013-i*.021,.047]],.006,7,4)
  }
  const bread=group(bag,0,-.121,.201);bread.rotation.z=.16;
  ball(bread,0xd47b27,0,0,0,.128,.057,.041,16);
  for(const k of [-1,0,1])ball(bread,0xffcb6d,.049*k,.007,.038-.004*k*k,.01,.036,.004,7).rotation.z=-.35
 }
 // El creciente va recortado en la tela. No se añade luz ni una lámina de fondo.
 function moon(g,x,y,z,r){
  const q=group(g,x,y,z);q.rotation.z=.487;
  mesh(q,grid(4,20,(u,t)=>{
   const a=(t-.5)*4.962;
   return [r*(-cos(a)+(.737+sin(PI*u)*.081)*sin(t*PI)*u),r*sin(a)*(1-.548*u*sin(PI*t)),.016*sin(PI*u)*sin(PI*t)]
  }),brass);
  gleam(q,butter,.37*r,.151*r,.007,r*.47,-.33)
 }
 function mage(){
  // Sombrero de astrónomo en terciopelo con punta vencida. La corona se
  // arquea siguiendo el menisco de una medialuna, no un cono recto.
  const rings=[
   [.008,.389,.368,0,0],[.134,.351,.338,0,-.013],[.183,.312,.29,.01,-.026],
   [.225,.3,.28,.018,-.029],[.317,.23,.228,.047,-.061],[.418,.177,.161,.089,-.068],
   [.497,.127,.121,.166,-.088],[.556,.092,.092,.237,-.094],
   [.584,.061,.079,.302,-.091],[.587,.034,.038,.384,-.068],[.549,.004,.004,.452,-.028]];
  mesh(hat,grid(42,rings.length-1,(u,t,i,j)=>{
   const a=TAU*u,[y,w,d,x,z]=rings[j],bend=ease(clamp((t-.42)*1.94))*1.6;
   const k=1+.024*cos(a*6+t*2.85)*sin(PI*t);
   return [x+w*sin(a)*cos(bend)*k,y-w*sin(a)*sin(bend)*k,z+d*cos(a)*k]
  }),brocade);
  const brimPoint=(a,t,top=0)=>{
   const bend=.034*sin(a)-.016*cos(a*3)+.043*sin(a*2+.21)-.027*cos(a);
   return [(mix(.359,.568,t)+.009*t*cos(3*a))*sin(a),.019+t*t*bend+.016*sin(a)**2+top,mix(.337,.508,t)*cos(a)]
  };
  for(const k of [0,1])mesh(hat,grid(48,6,(u,t)=>brimPoint(TAU*u,t,.022*k)),k?brocade:night);
  for(const [r,y,c,width] of [[1,.012,brass,.014],[.826,.023,0xeea951,.0045]])seam(hat,c,t=>brimPoint(TAU*t,r,y),width,42);
  const belt=(a,t)=>[(.393-.038*t)*sin(a),.043+.097*t+.014*sin(a-.3),(.372-.036*t)*cos(a)-.009*t];
  mesh(hat,grid(40,3,(u,t)=>belt(TAU*u,t)),violet);
  for(const j of [0,1])seam(hat,brass,u=>belt(TAU*u,j),.007,40);
  for(let i=1;i<16;i++){
   const a=i*TAU/16,h=group(hat,...belt(a,.5));
   h.rotation.y=a;gleam(h,butter,0,0,.003,i%2?.029:.042)
  }
  const pin=group(hat,0,.132,.356);pin.rotation.x=-.32;
  disc(pin,night,0,0,.006,.108);torus(pin,brass,0,0,.013,.107,.009);
  moon(pin,0,.001,.024,.083);
  for(let i=0;i<12;i++){
   const a=i*2.403-.907,k=i%3;
   const [y,w,d,x,z]=rings[3+k];
   const q=group(hat,x+w*sin(a),y,z+d*cos(a));q.rotation.set(-.51,a,.13,'YXZ');
   if(i%2)star(q,brass,0,0,.004,k===1?.048:.034,.226);
   else gleam(q,butter,0,0,.005,k===2?.033:.042)
  }
  line(hat,brass,[[.441,.557,-.04],[.457,.516,-.026],[.463,.469,-.016]],.0055,8,5);
  star(hat,brass,.462,.424,-.016,.059,.09);ball(hat,butter,.462,.426,.001,.014,.014,.009,8);
  coat(brocade,brass,-.213);
  // Dos solapas cruzadas con vivo metálico y pequeño broche de cabujón.
  for(const s of sides){
   const edge=(u,t)=>surface(s*(.793*t-.214+u*.205),-.197+.638*t,.021+.012*sin(PI*u)+.014*s);
   panel(violet,5,11,edge);
   seam(dress,brass,t=>edge(.948,t),.009,16);
   for(let j=0;j<3;j++){
    const a=s*(.814-.17*j),p=group(dress,...surface(a,.201-.14*j,.024));
    p.rotation.y=a;p.rotation.x=-.165+.206*j;
    if(j)gleam(p,butter,0,0,0,.038);
    else star(p,brass,0,0,0,.055)
   }
   const border=(a,h=0)=>surface(a,.228+.179*abs(sin(a))+h,.074);
   panel(violet,18,9,(u,t)=>{
    const a=s*1.33*u;
    return surface(a,mix(.226+.183*sin(abs(a)),.568,t),.071+.01*sin(PI*t)+.008*sin(t*14+a)*sin(t*PI))
   });
   arc(brass,0,s*1.33,a=>border(a),.016);
   arc(0x9e6acf,0,s*1.33,a=>surface(a,.281+.17*abs(sin(a)),.091),.007);
   for(let i=0;i<3;i++){
    const a=s*(.24+.24*i),badge=group(dress,...surface(a,.394+.091*abs(sin(a)),.097));badge.rotation.y=a;
    gleam(badge,i===1?butter:brass,0,0,0,i===1?.038:.019)
   }
  }
  jewel(dress,0,.245,.594,.115,teal,brass);
  cape(violet,brass,night);
  // Libro pequeño con lomo redondo en el bolsillo posterior.
  const tome=group(bag,0,-.132,.204);tome.rotation.z=-.12;
  soft(tome,night,0,0,0,.239,.155,.058,.29);
  soft(tome,butter,0,0,.007,.24,.136,.034,.34);
  soft(tome,brocade,0,0,.031,.245,.148,.019,.35);
  moon(tome,0,0,.044,.053);
  for(const s of sides){
   for(const j of sides)line(tome,brass,[[s*.068,j*.073,.041],[s*.112,j*.066,.042],[s*.119,j*.031,.041]],.007,6,5);
   for(const j of [0,1])gleam(bag,butter,s*(.168-.023*j),.044+.076*j,.154,.027,.17)
  }
 }
 function winter(){
  // Una paleta de plumaje sobre los mismos vértices. No se toca la malla,
  // la anatomía ni los materiales de ojos, cejas, pico o garras. Los dos LOD
  // de cada parte comparten el atributo y lo recuperan al quitar la prenda.
  const original=[],seen=new Set(),coatMat=chest.getObjectByName('Pechera y plumón').material;
  const light=col(0xfffcf6),blueIce=col(0xa3dff7),deep=col(0x427fbd),tip=col(0x37bcd8),shade=col(0x465b90);
  const tone=col(0);
  actor.root.traverse(o=>{
   const plume=o.material===vaneMat,mask=o.name==='Discos faciales',flight=o.name==='Remeras';
   const tuft=o.parent===head&&o.material===down;
   if(!plume&&!mask&&!tuft&&o.material!==coatMat)return;
   const {color:c,position:p}=o.geometry.attributes;
   if(!c||seen.has(c))return;
   original.push([c,c.array.slice()]);seen.add(c);
   for(let i=0;i<c.count;i++){
    const value=c.getX(i),x=p.getX(i),y=p.getY(i);
    const level=clamp((Math.sqrt(value)-.14)*2.3);
    tone.copy(blueIce).lerp(light,.22+.78*level);
    if(mask){
     tone.lerp(shade,.28*clamp((.173-value)*7));
     tone.lerp(deep,.21*clamp((abs(x)-.398)*5));
    }else if(tuft)tone.lerp(deep,.65*clamp((abs(x)-.469)*4.33));
    else if(flight)tone.lerp(tip,.44*clamp(-y*2.46)).lerp(deep,.69*clamp((-y-.245)*6.9));
    else if(plume)tone.lerp(deep,.24*clamp((.177-value)*9));
    tone.multiplyScalar(mask?.94:.7+level*.57);
    c.setXYZ(i,tone.r,tone.g,tone.b)
   }
   c.needsUpdate=true
  });
  cleanup(()=>{for(const [c,buf] of original){c.array.set(buf);c.needsUpdate=true}});
  // Diadema de plata engastada. Las aletas se abren como plumas, detrás
  // del cristal frontal y lejos del punto lateral del regaño.
  const curve=(a,t)=>{
   const y=-.043+.073*t+(.013+.053*t)*cos(2*a);
   return [(.365-.023*t+.012*sin(t*PI))*sin(a),y,(.320-.007*t+.014*sin(t*PI))*cos(a)]
  };
  // Forro ceñido de la diadema, incluida la nuca para los giros de cabeza.
  loft(hat,0x377aab,[[-.058,.33,.304],[-.001,.358,.312],[.092,.33,.301],[.145,.251,.234],[.191,.132,.114],[.199,.002,.002]],36);
  mesh(hat,grid(42,6,(u,t)=>curve(TAU*u,t)),steel);
  for(const t of [0,1])seam(hat,silver,u=>curve(u*TAU,t),.014,42);
  for(const s of sides){
   for(let j=0;j<3;j++){
    const p=(u,t)=>{
     const width=(u-.5)*.126*sin(PI*t)**.62;
     return [s*(.037+(.242+.038*j)*t+width*.51),.061+(.313-.094*j)*t+.042*sin(PI*t)-width,.329-.139*t*t-.029*j*t+.021*(1-abs(u*2-1))*sin(PI*t)]
    };
    mesh(hat,grid(4,9,p),j%2?sky:silver);
    seam(hat,frost,t=>p(.49,t),.007,10)
   }
   for(let j=0;j<5;j++){
    const a=s*(1.054+.421*j),q=group(hat,...curve(a,.45));
    q.rotation.y=a;gleam(q,frost,0,0,.012,.035)
   }
  }
  jewel(hat,0,.141,.348,.147,0x0c99d9,silver);
  const clasp=group(hat,0,.079,-.309);clasp.rotation.y=PI;
  jewel(clasp,0,0,0,.101,0x23afef,silver);
  coat(ocean,sky,-.166);
  // Láminas del peto nervadas y superpuestas, no un bloque rígido.
  for(let j=0;j<3;j++){
   const edge=(u,t)=>{
    const a=(u-.5)*(1.87+.102*j),x=abs(sin(a));
    return surface(a,-.128+.156*j+.186*t+.147*x,.032+j*.012+.012*sin(PI*t)+.017*(1-x))
   };
   panel([steel,0x77abdd,silver][j],22,6,edge);
   seam(dress,j?frost:sky,u=>edge(u,0),.013,19)
  }
  for(const s of sides){
   line(dress,ocean,[[0,.261,.587],[s*.176,.344,.553],[s*.342,.467,.433],[s*.456,.544,.251]],.037,14,6);
   line(dress,sky,[[0,.231,.592],[s*.176,.313,.562],[s*.345,.443,.453],[s*.462,.524,.267]],.011,14,5)
  }
  jewel(dress,0,.251,.61,.114,0x0a8bc8,frost);
  // Pequeñas hombreras con recorte para el movimiento del codo.
  for(const {u,s} of arms){
   const q=attach(u);
   const cover=(u,t)=>{
    const a=mix(-1.54,1.54,u),v=t*PI*.52;
    return [s*.289*cos(a)*sin(v),.176-.294*(1-cos(v))+.051*sin(a)**2*t,.012+.321*sin(v)*sin(a)]
   };
   mesh(q,grid(18,8,cover),silver);
   for(const t of [1,.831])seam(q,t===1?ocean:sky,x=>cover(x,t),.01,17);
   const pin=group(q,.284*s,-.016,.031);pin.rotation.y=s*PI/2;
   jewel(pin,0,0,0,.064,steel,frost)
  }
  cape(ocean,frost,sky);
  for(const s of sides){
   for(let i=0;i<3;i++){
    const h=.104-.044*i;
    strand(bag,i===1?sky:silver,[[s*.11,h-.061,.16],[s*.187,h-.047,.138],[s*.235,h+.008,.122]],t=>.003+.023*sin(PI*t),.013,8,5)
   }
  }
  // Copo bordado en el bolsillo.
  const pin=group(bag,0,-.121,.203);
  for(let j=0;j<6;j++){
   const r=group(pin);r.rotation.z=TAU*j/6;
   rod(r,frost,[0,.009,0],[0,.069,0],.005);
   for(const s of sides)rod(r,sky,[0,.039,0],[.019*s,.058,0],.004)
  }
  ball(pin,frost,0,0,0,.018,.018,.009,9)
 }
 [sailor,chef,mage,winter][id-6]();
}

// Míticas · las piezas nuevas se resuelven en el espacio de cada articulación.
// Los perfiles pintados aprovechan el material de los bordados de V10.
const tonosMiticos=[
 [0xbf1923,0x890f24,0x241827,0xffb731,0x241828,0xa41c25,0x50132a,0xb31b26,0x301324,0xffb639],
 [0,0,0,0,0,0,0x912139,0x5b1325,0x691127,0xffc34a]
];
function aventuraMitica({owl,hat,pack,scarf,attach,head,chest,arms,legs,cleanup,animate}){
 const ruby=0xb40b24,scarlet=0xf33820,wine=0x68112b,night=0x301323;
 const coin=0xf7a625,silk=0xffdd77,jade=0x00a698;
 const gradients=new Map();
 function blend(stops,t){
  if(!gradients.has(stops))gradients.set(stops,stops.map(col));
  const p=gradients.get(stops),at=clamp(t)*(p.length-1),k=min(p.length-2,Math.floor(at));
  return p[k].clone().lerp(p[k+1],at-k)
 }
 // Una única superficie por articulación para el relieve y los degradados.
 function loom(slot){
  const xyz=[],rgb=[],index=[];
  function patch(n,h,vertex){
   const offset=xyz.length/3;
   for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
    const [point,color]=vertex(i/n,j/h,i,j);
    xyz.push(...point);rgb.push(color.r,color.g,color.b);
    const k=offset+j*(n+1)+i;
    if(i&&j)index.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
   }
  }
  function finish(){
   if(!index.length)return;
   const g=new T.BufferGeometry();
   g.setIndex(index);g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
   const o=mesh(slot,g,regalia);o.castShadow=false
  }
  // Pluma curvada con una parte cóncava que enmarca el raquis y un
  // borde muy estrecho dorado. La longitud nunca depende de la cámara.
  function plume(points,normal,w,tone,vein=false,lift=.25){
   const curve=new T.CatmullRomCurve3(points.map(p=>v(...p))),side=v(),out=v(),pos=v(),dir=v(),axis=v(...normal);
   const N=vein?8:6,M=mobileDevice?8:11;
   patch(N,M,(u,t,i)=>{
    if(!i){
     curve.getPointAt(t,pos);curve.getTangentAt(t,dir);
     side.crossVectors(axis,dir).normalize();out.crossVectors(dir,side).normalize()
    }
    const q=2*u-1,d=abs(q),wide=w*(.012+sin(PI*t)**.73*(1.25-.56*t));
    const p=pos.clone().addScaledVector(side,q*wide).addScaledVector(out,wide*lift*(1.15-d*d+.2*(q===0)));
    const c=blend(tone,t+.096*d*d).multiplyScalar((1.02-.33*d*d)*(.95+.083*q));
    if(vein){
     if(d===1)c.lerp(col(0xffad19),.79);
     if(d===0)c.lerp(col(0xffdb62),.19+.31*t)
    }
    return [p.toArray(),c]
   })
  }
  return {patch,plume,finish}
 }
 function cabochon(g,x,y,z,size){
  const clasp=group(g,x,y,z);clasp.scale.setScalar(size);
  for(const [paint,offset,w,h] of [[night,-.1,1.18,1.19],[coin,0,1.04,1.09],[silk,.08,.86,.89],[jade,.14,.77,.8]]){
   mesh(clasp,grid(12,6,(u,t)=>{
    const a=u*TAU,alpha=t*PI,r=.706*w*sin(alpha)*(.5+.84*t);
    return [r*sin(a),h*cos(alpha),offset+.54*r*cos(a)]
   }),paint)
  }
  ball(clasp,0x98fff2,-.153,.14,.432,.083,.119,.057,7)
 }
 const neck=attach(scarf),surface=scarf.userData.surface,bag=attach(pack);
 for(const s of sides){
  const rail=(j,t,d)=>Array.from({length:14},(_,i)=>surface(s*(j+1.17*i/13),t,.006+d));
  line(neck,coin,rail(owl?.313:0,.132,0),.0058,16,4);
  line(neck,0xffdf95,rail(owl?.319:0,.198,.001),.0022,16,3);
  // Ramas dobladas en la boca de la mochila, dejando libre el emblema.
  const arc=[[.064*s,-.172,.196],[.159*s,-.102,.182],[.198*s,.015,.138],[.187*s,.122,.108],[.078*s,.202,.12]];
  line(bag,coin,arc,.007,18,5);
  const embroidery=loom(bag);
  for(let j=0;j<3;j++){
   const x=.164+j*.021,y=.006+j*.052;
   embroidery.plume([[.137*s,y-.065,.152],[.192*s,y,.154],[s*(x+.094),y+.093,.113]],[0,0,1],.035,[wine,owl?scarlet:ruby,coin],true)
  }
  embroidery.finish()
 }
 if(owl)phoenix();else dragon();

 function phoenix(){
  // Las dos resoluciones de cada ave comparten los mismos atributos.
  // Se conserva cada valor original hasta que se quite el traje.
  const copperSun=[0x87102d,0xe6231e,0xff6813,0xffbe2e,0xffea90];
  const dawn=[0xa61a25,0xf63112,0xff8b14,0xffc938,0xffeda1];
  const primaries=[0x80122e,0xd91925,0xff4311,0xffa211,0xffe55e];
  const face=[0xa51523,0xec3316,0xff7312,0xffac2c],belly=[0xd42014,0xff7216,0xffc448,0xfff1a6];
  const fire=[0x851123,0xc11622,0xfc6c0a,0xffae1b];
  const save=[];
  function dye(o,fn){
   if(!o)return;
   const {color,position:p,uv}=o.geometry.attributes;
   if(!color)return;
   save.push([color,color.array.slice()]);
   const base=col(0);
   for(let i=0;i<p.count;i++){
    base.fromBufferAttribute(color,i);
    const tone=fn(p.getX(i),p.getY(i),p.getZ(i),base,uv?uv.getY(i):0);
    color.setXYZ(i,tone.r,tone.g,tone.b)
   }
   color.needsUpdate=true
  }
  cleanup(()=>{for(const [a,orig] of save){a.array.set(orig);a.needsUpdate=true}});
  function crownTone(x,y,z,base){
   const mask=ease(clamp((base.g-.152)*2.88));
   const goldSide=clamp(.21+.53*y+.18*sin(x*12+2.21*y)+.23*z);
   return blend(face,goldSide).multiplyScalar(.57+1.25*base.r).lerp(base,mask)
  }
  dye(head.getObjectByName('Discos faciales'),crownTone);
  for(const obj of head.children){
   if(obj.material===vaneMat)dye(obj,crownTone);
   if(obj.material===down)dye(obj,(x,y,z,c)=>blend(dawn,clamp(1.23*c.r+.76*(y-.34))).multiplyScalar(.79))
  }
  dye(chest.getObjectByName('Pechera y plumón'),(x,y,z,c)=>{
   const light=.17+.66*c.r+.17*z-.51*abs(x);
   return blend(belly,light).multiplyScalar(.68+.32*c.r)
  });
  for(const {s,u,f} of arms){
   dye(u.getObjectByName('Cobertoras'),(x,y,z,c)=>blend(fire,.652-y*.32+.093*z+.23*c.r).multiplyScalar(.79+1.08*c.r));
   dye(u.getObjectByName('Secundarias'),(x,y,z,c,t)=>{
    // El plumón fino tiene las coordenadas del atlas en las tres esquinas
    // de su triángulo. Se tiñe con el hombro, sin bandas discontinuas.
    if(t===Math.fround(.89)||t===Math.fround(.38))return blend(fire,.678-y*.35+.093*z+.23*c.r).multiplyScalar(.75+.84*c.r);
    return blend(copperSun,.191-y*.43+.42*t+.105*z).multiplyScalar(.72+.84*c.r)
   });
   dye(f.getObjectByName('Remeras'),(x,y,z,c,t)=>blend(primaries,.109+.804*t+.2*abs(z)).multiplyScalar(.79+1.05*c.r));
   const wing=loom(attach(u));
   for(let j=-1;j<=1;j++){
    const k=abs(j);
    wing.plume([[s*.145,.077,.042+j*.056],[s*(.242-.026*k),-.093,.026+j*.102],
      [s*(.242-.024*k),-.228+.022*k,-.017+j*.126],[s*(.202-.026*k),-.385+.102*k,-.081+j*.135]],
      [s,.024,j*.405],.063-.012*k,k?primaries:copperSun,!k,.46)
   }
   wing.finish()
  }
  for(const {a} of legs)for(const o of a.children)if(o.isMesh)dye(o,(x,y,z,c)=>blend(dawn,.38+c.r));
  // Penacho en tres niveles. La silueta del búho se mantiene abierta a
  // ambos lados de la cabeza para el contacto de La Jefa.
  const fan=loom(hat);
  for(const s of sides){
   for(let j=0;j<3;j++){
    const k=j/2;
    fan.plume([[s*(.035+.089*k),.024,.075],[s*(.086+.113*k),.243-.093*k,-.057],
      [s*(.139+.096*k),.268-.17*k,-.242],[s*(.173+.131*k),.253-.25*k,-.432+.076*k]],
      [s*.19,.76,.82],.112-.018*k,j===0?dawn:copperSun,j===1,.41)
   }
   fan.plume([[s*.02,-.021,.215],[s*.112,.151,.207],[s*.198,.234,.053],[s*.204,.389,-.064]],[0,.16,1],.083,copperSun,true,.51);
   fan.plume([[s*.03,-.024,.258],[s*.173,.073,.221],[s*.27,.116,.142],[s*.324,.218,.028]],[s*.51,.32,1],.066,dawn,false,.43);
   fan.plume([[s*.017,-.013,.275],[s*.088,.066,.27],[s*.135,.159,.22]],[0,0,1],.043,dawn,false,.4);
   strand(hat,coin,[[.008*s,-.043,.284],[.136*s,-.015,.251],[.289*s,.022,.134],[.339*s,.016,-.025]],
    t=>.011*(1-t**3),t=>.018*(1-t**3),14,6);
   for(let j=0;j<3;j++){
    const x=s*(.057+.044*j);
    ball(hat,silk,x,-.04+.009*j,.282-.012*j-.005*j*j,.01,.01,.01,7)
   }
  }
  fan.plume([[0,0,.161],[0,.225,.121],[0,.336,-.049],[0,.356,-.216],[0,.454,-.318]],
    [0,.83,1],.116,copperSun,true,.43);
  fan.plume([[0,-.037,.26],[0,.114,.274],[0,.266,.196],[0,.366,.055]],[0,.5,1],.082,dawn,true,.38);
  fan.finish();cabochon(hat,0,.025,.309,.067);
  // Cola en abanico cosida al faldón de la mochila.
  const train=attach(pack);train.position.set(0,-.131,.114);
  const plume=loom(train);
  for(let i=-3;i<=3;i++){
   const k=i/3,t=abs(k),width=.084-.023*t;
   plume.plume([[k*.089,.02,-.019],[k*.179,-.091,.103],[k*.263,-.204+.067*t,.238-.039*t],
     [k*.301,-.391+.213*t,.397-.106*t],[k*.357,-.51+.331*t,.595-.217*t]],
    [k*.19,1,.51],width,i%2===0?dawn:primaries,true,.38)
  }
  for(let j=-2;j<=2;j++){
   const k=j*.5;
   plume.plume([[k*.031,.013,.026],[k*.152,-.084,.164],[k*.247,-.191+.073*abs(k),.276]],
    [k*.19,1,.55],.066,copperSun,true,.34)
  }
  plume.finish();
  const sun=loom(bag);
  for(let j=-3;j<=3;j++){
   const a=.336*j;
   sun.plume([[.067*sin(a),-.12,.201],[.116*sin(a),-.139-.031*cos(a),.21],[.184*sin(a),-.1-.133*cos(a),.197]],[0,0,1],.024,dawn,true)
  }
  sun.finish();cabochon(bag,0,-.117,.211,.034);
  animate((t,phase,m)=>{
   const tuck=m.slide||0;
   train.rotation.set(-.255+.047*sin(t*4.1)+.128*(m.air||0)-1.5*tuck,.159*sin(t*3.2)+.11*(m.lean||0),.043*sin(phase));
   train.position.y=-.131+.074*tuck;
   train.scale.set(1-.19*tuck,1-.56*tuck,1-.48*tuck)
  })
 }
 function dragon(){
  // Capucha de seda. El faldón sigue la curva de la nuca por detrás de
  // las orejas. El flequillo queda libre bajo la cinta delantera.
  const shade=[0x5a1223,0x99142a,0xd92020,0xf34a22],scale=[wine,ruby,scarlet,0xff8d23],ivories=[0x91461b,0xf5a729,0xffdb75,0xfff2c8];
  const outline=[[-.37,.302,.291],[-.3,.365,.374],[-.201,.403,.409],[-.128,.438,.425],[-.03,.426,.401],[.079,.405,.388],[.189,.369,.356],[.279,.308,.306],[.357,.188,.181],[.394,.005,.006]];
  function border(a){return .022-.354*ease(clamp((.685-cos(a))*.719))-.029*bell(a/.22,0)}
  function dome(a,y,pad=0){
   const [w,d]=profile(outline,y);
   return [sin(a)*(w+pad),y,cos(a)*(d+pad)-.018]
  }
  const hood=loom(hat);
  hood.patch(mobileDevice?48:72,mobileDevice?20:29,(u,t)=>{
   const a=(u-.5)*TAU,y=mix(border(a),.394,t),fold=.005*sin(11*a+2*y)*sin(PI*t);
   return [dome(a,y,fold),blend(shade,.14+.65*t+.085*cos(a*8))]
  });
  const edge=Array.from({length:41},(_,i)=>(i/20-1)*PI);
  for(const [color,h,r,delta] of [[night,.009,.023,.002],[coin,.023,.009,.023],[silk,.031,.003,.013]]){
   line(hat,color,edge.map(a=>dome(a,border(a)+h,delta)),r,54,5)
  }
  // Escamas lacadas en hileras trabadas con fino canto dorado.
  function tiles(f,surface,q,dy,m,row){
   const color=[ruby,0xe2311f,0x9a1326],edge=col(coin);
   f.patch(6,4,(u,t)=>{
    const side=2*u-1,round=1-side*side;
    const fall=dy*(.58+.42*round),height=.005+.009*t+.007*round*sin(PI*t);
    const tone=blend(color,t).multiplyScalar(1-.28*side*side);
    if(t===1)tone.lerp(edge,(m+row)%4===0?.91:.53);
    return [surface(side*q,t*fall,height),tone]
   })
  }
  for(let row=0;row<5;row++)for(let j=-6;j<=6;j++){
   const a=PI+(j+.5*(row%2))*.285,y=.276-row*.117;
   if(y-.128<border(a)+.047)continue;
   tiles(hood,(p,h,r)=>dome(a+p,y-h,r),.152,.119,j,row)
  }
  // Dos astas de dragón oriental de color marfil con casquillo de oro.
  function tine(points,radius){
   const arc=new T.CatmullRomCurve3(points.map(p=>v(...p))),N=12,frame=arc.computeFrenetFrames(N,false);
   hood.patch(10,N,(u,t,i,j)=>{
    const a=u*TAU,r=radius*(.025+.975*(1-t)**.69)*(1+.047*cos(a*5+t*3));
    const point=arc.getPointAt(t).addScaledVector(frame.normals[j],r*cos(a)).addScaledVector(frame.binormals[j],r*sin(a));
    return [point.toArray(),blend(ivories,t).multiplyScalar(.93+.13*cos(a*3+t))]
   })
  }
  for(const s of sides){
   tine([[.217*s,.22,.043],[.27*s,.322,.032],[.346*s,.413,-.034],[.365*s,.526,-.12],[.327*s,.605,-.16]],.078);
   tine([[.314*s,.383,-.02],[.42*s,.426,-.032],[.469*s,.513,-.061]],.037);
   const ring=group(hat,s*.27,.299,.034);ring.rotation.z=-s*.53;ring.rotation.x=-.41;
   for(const [y,c,r,h] of [[0,night,.081,.069],[-.025,coin,.092,.019],[.031,silk,.076,.012]])cyl(ring,c,0,y,0,r,r,h,15);
   // Aletas laterales de dos puntas, orientadas hacia la nuca.
   for(let j=0;j<2;j++){
    const y=.148-j*.1;
    hood.plume([[.312*s,y,.071],[.405*s,y+.038,.047],[.518*s,y+.08,-.079],[.574*s,y+.197-j*.087,-.173]],
      [s*.45,.02,1],.089-j*.021,scale,true,.45)
   }
   const brow=[[.018*s,.058,.395],[.147*s,.086,.359],[.261*s,.146,.268],[.341*s,.203,.111]];
   strand(hat,coin,brow,t=>.002+.023*sin(PI*t),t=>.004+.043*sin(PI*t),14,7);
   line(hat,silk,brow.map(([x,y,z])=>[x,y+.024,z+.008]),.005,13,4);
   hood.plume([[.018*s,.104,.369],[.086*s,.202,.315],[.141*s,.278,.242],[.162*s,.331,.108]],
     [s*.19,.55,1],.057,[0x6a0e23,ruby,coin],true,.37);
   line(hat,coin,[[.116*s,.047,.374],[.241*s,.062,.303],[.316*s,.103,.228],[.327*s,.139,.204]],.008,14,4);
   ball(hat,silk,.332*s,.139,.209,.017,.017,.017,8)
  }
  hood.plume([[0,.092,.376],[0,.254,.29],[0,.342,.174],[0,.437,.025]],[0,.67,1],.089,scale,true,.59);
  cabochon(hat,0,.089,.397,.069);
  for(let j=0;j<4;j++){
   const a=.67+j*.459;
   const tip=(r,h=0)=>[0,(.383+r)*cos(a+h),-(.408+r)*sin(a+h)-.013];
   hood.plume([tip(-.061,-.15),tip(.037),tip(.086,.146),tip(.084,.332)],[1,0,0],.068,[wine,scarlet,coin],true,.88)
  }
  hood.finish();
  cabochon(neck,0,-.03,.292,.049);
  for(const {s,u} of arms){
   const sleeve=attach(u),layers=loom(sleeve);
   for(let row=0;row<3;row++)for(let j=-1;j<=1;j++){
    const a=.858*j+.132*(row%2);
    tiles(layers,(p,h,r)=>{
     const y=.049-row*.071-h,rad=.11+r+.004*(2-row)-.022*max(y,0)*17;
     return [s*rad*cos(a+p),y,(rad+.012)*sin(a+p)]
    },.471,.091,j,row)
   }
   layers.finish()
  }
  for(const {s,b} of legs){
   const shin=attach(b);
   for(const [y,c] of [[-.099,ruby],[-.151,night],[-.202,ruby]]){
    const curve=Array.from({length:11},(_,i)=>{
     const a=(i/10-.45)*2.36;
     return [.121*s*sin(a),y-.043*cos(a),.129*cos(a)]
    });
    line(shin,c,curve,.022,12,6);
    line(shin,coin,curve.map(([x,y,z])=>[x*1.105,y-.015,z*1.108]),.0065,12,4)
   }
  }
  // Cola corta de terciopelo rojo y cresta de tela. Sigue a la mochila,
  // no a la pierna en movimiento, y se recoge al deslizar sobre la pista.
  const tail=attach(pack);tail.position.set(0,-.159,.08);
  const form=loom(tail),arc=new T.CatmullRomCurve3([[0,0,0],[.072,-.116,.174],[.269,-.167,.32],[.422,-.102,.426],[.468,.022,.517]].map(p=>v(...p)));
  const R=19,frame=arc.computeFrenetFrames(R,false);
  form.patch(13,R,(u,t,i,j)=>{
   const a=u*TAU,r=.014+.092*(1-t)**.8+.003*cos(t*TAU*6);
   const p=arc.getPointAt(t).addScaledVector(frame.normals[j],r*cos(a)).addScaledVector(frame.binormals[j],r*sin(a));
   return [p.toArray(),blend(shade,.46+.21*sin(a)+.193*cos(TAU*t*6))]
  });
  for(let j=1;j<6;j++){
   const t=j/7,a=arc.getPointAt(t),b=arc.getPointAt(t+.126),h=.11-.067*t;
   form.plume([a.toArray(),[a.x,a.y+h,a.z+.048],[b.x,b.y+h+.037,b.z+.043]],[-.29,0,1],.036,[ruby,coin,silk],false,.49)
  }
  for(let j=-1;j<=1;j++){
   form.plume([[.456,.006,.502],[.484+j*.038,.087,.568],[.486+j*.093,.203-abs(j)*.048,.59]],[-.42,.22,1],.044,scale,true,.34)
  }
  form.finish();
  animate((t,phase,m)=>{
   tail.rotation.y=.145*sin(3.8*t)+.123*(m.lean||0);
   tail.rotation.z=.094*sin(phase-.48)+.119*(m.air||0);
   tail.rotation.x=.108*sin(4.2*t)-1.325*(m.slide||0);
   tail.scale.setScalar(1-.33*(m.slide||0))
  })
 }
}

 function discard(previous){
  for(const restore of previous.undo.reverse())restore();
  const reused=new Set(geoms.values());
  for(const anchor of previous.roots){
   anchor.removeFromParent();
   anchor.traverse(o=>{if(o.isMesh&&!reused.has(o.geometry))o.geometry.dispose()})
  }
 }
 return function wearSkin(hero,id){
  if((hero!==0&&hero!==1)||!Number.isInteger(id)||id<0||id>10)return;
  const actor=actors[hero],previous=current[hero];
  if(previous?.id===id||(!previous&&!id))return actor;
  const {head,chest,arms,legs}=actor.parts,owl=!!hero;
  const cap=head.getObjectByName('gorra'),scarf=chest.getObjectByName('pañuelo'),pack=chest.getObjectByName('mochila');
  const roots=[];
  if(previous)discard(previous);
  cap.visible=id===0;head.costumeHat=null;
  const undo=[],cleanup=fn=>undo.push(fn);
  function animate(fn){
   const pose=actor.pose;
   actor.pose=function(t,phase,m){pose.call(actor,t,phase,m);fn(t,phase,m)};
   cleanup(()=>actor.pose=pose)
  }
  current[hero]={roots,id,undo};actor.skin=id;
  fit(actor,id,owl);
  if(!id)return actor;
  const attach=anchor=>{
   const slot=group(anchor);roots.push(slot);return slot
  };
  const hat=attach(head);
  hat.position.copy(cap.position);hat.scale.copy(cap.scale);hat.rotation.copy(cap.rotation);
  // El ala de cada sombrero responde al golpe de aire y deja libre la
  // oreja durante el gesto de captura. El pivote sigue siendo la cabeza.
  head.costumeHat=hat;
  if(id>5){
   const design=id===10?aventuraMitica:owl?aventuraKiko:aventuraNico;
   design({actor,owl,id,hat,pack,scarf,attach,head,chest,arms,legs,cleanup,animate});
  }else{
  [null,straw,owl?explorer:sport,pilot,summer,elite][id](hat,owl);
  packAccessory(attach(pack),id,owl);
  const neck=attach(scarf);
  apparel(neck,id,owl,arms,legs,attach,!owl&&id===1?attach(chest):null);
  }
  for(const slot of roots){
   const model=batch(slot,true);if(model){
    model.material=regalia;
    // Sombra suave bajo la cinta y borde más claro en la copa.
    if(slot===hat){
     const {position:ps,color:cs}=model.geometry.attributes;
     for(let k=0;k<ps.count;k++){
      const d=.765+.269*ease(clamp((ps.getY(k)-.017)*4.418))+.072*abs(ps.getX(k));
      cs.setXYZ(k,cs.getX(k)*d,cs.getY(k)*d,cs.getZ(k)*d)
     }
    }
   }
  }
  return actor
 }
})();
