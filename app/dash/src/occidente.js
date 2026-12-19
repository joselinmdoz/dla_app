'use strict';
// V6 · Los catálogos guardan recetas, nunca mallas. prop() materializa únicamente
// lo que entra en la ventana de carrera y switchDistrict() libera los prototipos.
// Los locales miran hacia +Z. Un módulo ocupa 12 metros a lo largo de la vía.
const c6Maps=[],c6Kits=Object.create(null),c6Eight=Array(8).fill(8);
function c6Kit(name,build,kind=0,at=8.2,count=4){
 c6Kits[name]={build,kind,at,count}
}
function c6Map(id,zones,dress){
 c6Maps[id]={zones,dress}
}
function zonaCuba(d,area=run.area){return c6Maps[area].zones[cubSector(Math.floor(d/12),c6Eight).id][0]}
function c6Object(p,name,k,build,x=0,y=0,z=0,rot=0,scale=1){
 return prop(p,'v6:'+name+':'+k,o=>{
  build(o,k);
  const rigid=batch(o,true);
  if(rigid)c6Patina(rigid.geometry.attributes,name);
  function prune(p){
   for(let i=p.children.length-1;i>=0;i--){
    const child=p.children[i];
    if(child.isGroup){
     prune(child);
     if(!child.children.length)p.remove(child)
    }
   }
  }
  prune(o)
 },x,y,z,rot,scale)
}
// Se hornean oclusión en los zócalos, luminosidad superior de las copas
// y estratos en las paredes. Sin mapas de textura ni cálculo por fragmento.
function c6Patina({position,normal,color},name){
 const mountain=name.startsWith('cerro'),xyz=position.array,n=normal.array,c=color.array;
 for(let i=0;i<c.length;i+=3){
  const x=xyz[i],y=xyz[i+1],z=xyz[i+2],ny=n[i+1];
  let k=.682+.318*clamp((y+.08)*.392)+.062*ny;
  if(mountain){
   const groove=sin(x*1.92+z*.84+.053*y)+.52*sin(4.46*z-.131*y);
   k=.67+.24*clamp(y*.05)+.135*groove+.101*ny
  }else if(c[i+1]>c[i]*1.39&&c[i+1]>c[i+2]*1.26){
   k*=.86+.17*ny+.091*sin(x*3.641+3.8*z+y*.739)
  }
  c[i]*=k;c[i+1]*=k;c[i+2]*=k+.074*(1-clamp(y*.218))
 }
}
function c6Agua(){
 for(const q of segments.values())if(q.coast||run.area===1&&q.zone===8)return true;
 return false
}
function c6Event(q,o,animate,far=64){q.events.push({kind:'v6',o,animate,far});return o}
function animateCuba(d,t,quality,area=run.area){
 for(const [n,q] of segments){
  const dist=n*12-d,phase=t+n*1.531;
  for(const e of q.events){
   e.o.visible=dist<(e.far||[26,33,42][quality]);
   if(!e.o.visible)continue;
   if(e.kind==='v6')e.animate(e.o,phase,dist,t);
   else if(e.kind==='carreta')triRodar(e,phase,dist);
   else cubStreetEvent(e,dist,phase)
  }
 }
}
// Remates laterales para los puntos donde termina un tramo de costa.
// Las dos orillas se resuelven por separado, también en las vueltas permutadas.
function cubWetBand(area,num,s){
 const {id,j}=cubSector(num,c6Eight),row=c6Maps[area].zones[id],right=s>0;
 const sign=row[5]||((area+id)%3?1:-1);
 const band=row[right?2:1];
 const key=row[4]&&j===4+((id+area)%2)&&s===sign?row[4]:
   Array.isArray(band)?band[(j+(right?1:0))%band.length]:band;
 return c6Kits[key].kind>=5
}
function cubRiprap(g,k){
 const natural=k===1;
 for(let i=0;i<13;i++){
  const x=2.832+i*1.728,a=sin(i*2.147),z=6.834+.32*cos(i*1.51);
  const sand=natural?0xb58854:0xc39372;
  mesh(g,grid(8,3,(u,w,m,n)=>{
   const t=TAU*u,r=[1.961,1.806,1.346,.02][n]*(1+.076*sin(t*3+i));
   return [x+r*sin(t),[-12,-2.1-.64*a,-.32+.19*a,.09][n],z+r*.717*cos(t)]
  }),i%2?sand:0x976953);
  if(i>2&&i%2){
   cubCrown(g,i%3?0x528c35:0x64983f,x,.142,6.417,1.823,.456+.157*a,1.126,i);
   if(natural)for(let l=-1;l<=1;l++)ball(g,0xff9542,x+.43*l,.441+.13*a,7.133,.227,.173,.224,5)
  }
 }
}
// Cada fila indica nombre, dos franjas independientes de fachadas, relieve y
// un hito de plaza. Los extremos de campo abierto quedan plantados al pasar a
// casco urbano. Las permutaciones posteriores mantienen juntos los barrios.
function makeCuba(num,area=run.area){
 const g=group(track),{id,j}=cubSector(num,c6Eight),r=seed(61031*num+571*area+(num>4?run.scenery:0));
 const {zones,dress}=c6Maps[area],row=zones[id],q={g,fronds:[],walkers:[],cars:[],vessels:[],events:[],zone:id,num,area};
 const anchor=4+((id+area)%2),sign=row[5]||((area+id)%3?1:-1);
 for(const s of sides){
  const rot=-s*PI/2,rt=s>0,k=(Math.abs(num)*3+area+(rt?1:3)+Math.floor(r()*3))%12;
  const band=row[rt?2:1],hero=row[4]&&j===anchor&&s===sign;
  const approach=row[4]&&s===sign&&j===anchor-1;
  const name=hero?row[4]:Array.isArray(band)?band[(j+(rt?1:0))%band.length]:band;
  const {build,kind,at,count}=c6Kits[name],variant=k%count,sea=kind>=5,park=kind===1||kind===4,rural=kind===2;
  const x0=4.57/sqrt(1+direction(num*12)**2);
  if(sea){
   q.coast=true;
   c6Object(g,'orilla',kind,c6Orilla,s*x0).scale.x=s;
   if(kind===5&&j%4===1)q.vessels.push(crewedSail(g,s*(16+r()*10),-1.7,.8+r()*.5));
   if([5,6,7].includes(kind)&&j%3===1){
    const wave=prop(g,'hSurf',habanaSurf,s*(kind===5?6.83:9.61),0,1,rot);
    c6Event(q,wave,(o,p)=>{o.position.y=-1.15+.51*cos(p*2.7);o.scale.y=.56+max(0,sin(p*2.7))*.52},46)
   }
  }else{
   const walk=prop(g,'triPiso'+kind,m=>cubSidewalk(m,kind),s*x0);walk.scale.x=s;
   for(const edge of sides)if(cubWetBand(area,num-edge,s)){
    const coast=c6Object(g,'escollera',rural||park?1:0,cubRiprap,s*x0);
    coast.scale.x=s;coast.scale.z=edge
   }
  }
  if(build){
   const yaw=hero?rot*.73:rot;
   const setback=approach&&(kind===0||park)?4.1:0;
   c6Object(g,name,variant,build,s*(at+setback),0,0,yaw);
   if(!hero&&(name==='bayamo'||name==='portico'&&variant%3!==0||name==='baracoa')&&j%2===Number(rt)){
    const pos=name==='baracoa'?3:0,reach=name==='baracoa'?1.511:name==='bayamo'?1.641:1.721;
    c6Object(g,'balconFlor',k%2,c6Balcon,s*(at+setback-reach),name==='portico'?4.984:name==='baracoa'?4.77:4.543,s*pos,rot)
   }
   if(kind===0&&!hero&&!setback&&j%3===(rt?0:1)){
    c6Object(g,'toldo',variant%3,c6Awning,s*(at-1.62),0,-1.58,rot)
   }
   if(name==='parque'&&!approach&&j%3===1){
    const flag=prop(g,'hBandera',insigniaCuba,s*6.84,.144,-2.541,s>0?.061:PI+.071,.986);
    c6Event(q,flag.getObjectByName('estrella'),(m,p)=>{m.rotation.y=.31*sin(3.85*p);m.rotation.z=.047*sin(4.141*p)},52)
   }
  }
  if(!sea){
   if((rural||park||kind===3)&&(!row[3]||kind===3)&&!cubWetBand(area,num-1,s)&&!cubWetBand(area,num+1,s))c6Object(g,'fondo',k%2,c6Margen,s*19.41,0,0,rot);
   if(name==='parque'&&!row[3]&&j%3!==1&&!approach){
    const rear=area===10?'avileño':area===8?'jagua':area===11?'tunera':'portico';
    c6Object(g,rear,k%4,c6Kits[rear].build,s*17.484,0,0,rot)
   }
  }
  if(row[3]&&!sea&&((j+(rt?1:0))%2===0||j===1)){
   let land=row[3];const i=k%3;
   if(land==='yunque'&&!(j===5&&s>0||j===4&&s<0))land='loma';
   const mesa=land==='yunque',roc=land==='mogote',offset=mesa?21:roc?23:29;
   c6Object(g,'cerro'+land,i,(o,n)=>c6Massif(o,n,land),s*(offset+(mesa?0:r()*5)),-2.5,-1,rot+.14*r(),mesa?.847:roc?.891+.119*r():.913+.387*r())
  }
  // Deja libre la franja de juego incluso en las curvas más cerradas.
  const border=j===0||j===7,m=(j+id+(rt?2:0))%5;
  if(!sea&&!hero&&kind!==3&&!approach){
   if(rural||park||border){
    if(m===3&&at>9.5)prop(g,'hTree'+k%3,o=>coralTree(o,k%3),s*7.78,.15,3.6,rot,.86+r()*.26);
    else if(m!==0&&(!rural||m!==2)&&name!=='pinar')q.fronds.push(palm(g,s*(park?7.42:6.35),-4.45,.84+r()*.43,rot))
   }
   if(park&&j%3===0)prop(g,'triBanco',habanaBench,s*7.32,.14,.6,rot);
   else if(!rural&&m===0)prop(g,'hCycle'+k%2,o=>habanaCycle(o,k%2),s*6.25,.14,-2.43,rot,.92);
   if(!rural&&m%2===1)lamp(g,s*5.38,4.49,.936)
  }
  if(kind!==3&&kind!==8&&kind!==9&&!(area===13&&name==='parque'&&id<2&&(j===1||j===5))){
   if((j+id+(rt?2:0))%5===0)cubBirds(q,s,-1.1,rural);
   else if(!rural&&r()>(sea?.77:.42))habanaActor(q,k%6,s,s*5.42,.28)
  }
  if(kind===0&&!hero&&!approach&&j%4===(rt?2:3)){
   const xs=s*(at-2.263);
   prop(g,'triFlor',habanaSprouts,xs,.147,2.421,rot,.904);
   if(name!=='portal'&&name!=='batey')prop(g,'triFlor',habanaSprouts,xs,.147,-2.419,rot,.883)
  }
  if(kind===0&&j===3&&s===1&&at>8.2&&!approach&&c6Kits[Array.isArray(row[1])?row[1][j%row[1].length]:row[1]].kind!==3){
   prop(g,'v6:guirnalda',o=>{
    flags(o,-6.07,8.866,0,12.14);
    for(let t of sides){
     rod(o,0x453d47,[t*6.073,.144,0],[t*6.073,9.032,0],.067,.041);
     ball(o,gold,t*6.073,9.044,0,.114,.125,.114,6)
    }
    batch(o)
   },0,0,-3.37)
  }
  if(!sea&&j===1&&s===-1&&kind!==3&&m%2===0&&name!=='parque')c6Wayfinding(q,s);
  dress(q,j,s,k,r,rot,name)
 }
 return q
}
// Paseo marítimo, playa de arena, arena oscura, tablero y muelle artesanal.
function c6Orilla(g,kind){
 const pier=kind===9,sand=kind===6||kind===7,edge=sand?4.88:kind===8?1.21:2.13;
 box(g,pier?0x7a4433:sand?(kind===6?0xf7c572:0x575068):0xb9805e,edge*.5-.11,-5.95,0,edge+.23,12.16,13.24);
 if(sand){
  const sandColor=kind===6?0xffd588:0x6b6678;
  for(let i=0;i<7;i++){
   const z=-5.7+i*1.91;
   ball(g,sandColor,4.21,-.29,z,.93,.46,1.44,7);
   ball(g,kind===6?0xffe6ab:0x8b8493,2.38+.785*sin(i*2.1),.129,z,.39+.21*cos(i),.017,.515,7);
   ball(g,kind===6?0xe2a862:0x403b4b,2.055+.754*sin(i*2.1),.14,z+.218,.291,.018,.222,6);
   ball(g,kind===6?0xffedde:0xb0b0b7,1.26+1.08*cos(i),.151,z+.218,.108,.053,.078,6)
  }
  mesh(g,grid(1,1,(u,v)=>[4.588+v*3,-.08-v*8.82,13.26*(u-.5)]),sandColor);
  return
 }
 if(pier)for(let i=0;i<24;i++)box(g,i%3?0xb5673e:0xca8051,.94,.13,6-i*.52,2.24,.049,.49);
 const stone=kind===8?0xbf4933:pier?0x68382b:trim;
 for(let i=-3;i<=3;i++){
  box(g,stone,edge-.11,.426,i*1.911,.229,.962,.227);
  if(!pier)box(g,stone,edge-.11,.896,i*1.911,.343,.181,.346)
 }
 box(g,stone,edge-.11,.845,0,.191,.136,13.46);
 box(g,pier?0xb17b41:stone,edge-.11,.358,0,.093,.093,13.4)
}
// Estratos no concéntricos, contornos distintos para cada tipo de sierra.
function c6Massif(g,k,land){
 const r=seed(1523+k*331),mesa=land==='yunque',karst=land==='mogote',chalk=land==='marmol',hill=land==='loma';
 const h=(mesa?17:karst?14:hill?8:chalk?12:14)*(.91+.24*r());
 const radii=mesa?[1.28,1.18,1.06,.974,.95,.95,.91,.78,.01]:
 karst?[1.3,1.11,1,.94,.94,.88,.73,.46,.001]:
 chalk?[1.23,1,.91,.86,.7,.75,.56,.39,.001]:
 hill?[1.44,1.28,1.11,.994,.893,.774,.65,.438,.01]:[1.8,1.39,1.16,.844,.795,.531,.345,.147,.001];
 const cols=chalk?[0x9296a0,0xd5c7bf,0xffedd8]:karst?[0x266f46,0x877450,0x51952c]:mesa?[0x077968,0x306859,0x329b55]:[0x48853d,0x297c53,0x419e48];
 const at=(u,w,i,j)=>{
  const a=u*TAU,rad=radii[j]*(1+.091*sin(a*3+k)+.043*cos(a*8+j*.4)+.046*sin(a*5+k*.87));
  const top=mesa?.027:.084;
  return [11.74*rad*sin(a)+w*(k-1)*3.5,h*(1-pow(1-w,1.23)+top*rad*sin(2*a+k)),9.56*rad*cos(a)]
 };
 for(let i=0;i<3;i++){
  const start=[0,3,6][i],n=[3,3,2][i];
  mesh(g,grid(karst||mesa?32:22,n,(u,w,a,b)=>at(u,(b+start)/8,a,b+start)),cols[i])
 }
 for(let j=0;j<18;j++){
  const a=r()*.45-.225,point=1+Math.floor(r()*6),w=point/8,[x,y,z]=at(a,w,0,point);
  cubCrown(g,[0x135f43,0x2d8038,0x59a231,0x34793b][j%4],x,y,z-.78,1.13+r()*1.34,r()*(karst?1.94:1.204)+.887,1.612,j+k)
 }
}
// Motivos pequeños compartidos. Los hitos se dibujan por territorio.
function c6Post(g,x,y,z,h,color=trim,w=.171){
 cyl(g,color,x,y+h/2,z,w*.82,w,h,8);
 for(let t of [0,1]){box(g,color,x,y+t*(h-.15)+.075,z,w*3,.15,w*3);cyl(g,color,x,y+t*(h-.34)+.17,z,w*1.4,w*1.4,.139,8)}
}
function c6Window(g,x,y,z,w,h,c=blue,door=false){
 box(g,trim,x,y,z,w+.246,h+.26,.166);
 box(g,0x19384a,x,y,z+.084,w,h,.11);
 if(!door){
  const sunset=c===wood||c===0x624233;
  cubPanel(g,sunset?0x785551:0x28526b,x,y,z+.148,.685*w,h*.952);
  cubPanel(g,sunset?0xe7a45a:0x6aa6ad,x,y+h*.316,z+.154,.665*w,h*.275);
  cubPanel(g,sunset?0xbd8052:0x477d8a,x,y-h*.103,z+.154,.665*w,h*.452);
  for(const s of sides){
   const blind=box(g,c,x+s*w*.395,y,z+.206,w*.231,h,.184);
   blind.rotation.y=-s*.3;
   for(let i=-2;i<=2;i++){
    const bar=cubPanel(g,0x1d3a47,x+s*(w*.395-.028),y+i*.16*h,z+.302,.19*w,.028*h);
    bar.rotation.y=-s*.3
   }
  }
  box(g,trim,x,y,z+.169,.061,h,.093);box(g,trim,x,y+.16*h,z+.169,w,.077,.093)
 }else{
  for(let s of sides){
   box(g,c,x+s*w*.246,y,z+.155,w*.46,h-.072,.133);
   box(g,trim,x+s*.063,y,z+.26,.053,.215,.04);
   for(const top of sides){
    cubPanel(g,0x302637,x+s*w*.246,y+top*h*.224,z+.231,w*.36,h*.356);
    cubPanel(g,c,x+s*w*.246,y+top*h*.224-.029,z+.237,w*.319,h*.326)
   }
  }
 }
 box(g,trim,x,y-.5*h-.134,z+.051,w+.44,.174,.345)
}
function c6Pediment(g,y,z,w,h,c=trim){
 mesh(g,grid(1,1,(u,v)=>[(u-.5)*w*(1-v),y+v*h,z]),c);
 for(let s of sides)rod(g,ivory,[s*w*.52,y,z+.04],[0,y+h+.04,z+.04],.129,.126,6);
 box(g,ivory,0,y,z,w+.18,.23,.34)
}
function c6Fence(g,y=1,z=0,w=12.2,c=0x916544){
 for(let j=-2;j<=2;j++)box(g,c,j*w*.229,y*.51,z,.16,y*1.118,.178);
 for(let a of [.39,.84])box(g,c,0,a*y,z,w,.131,.124)
}
function c6Leaves(g,x,y,z,k,id=0){
 for(let a=0;a<7;a++){
  const w=(id===1?.24:.42)*k,l=(id===1?1.17:1.026)*k,h=(id===2?1.84:.67)*k,A=a*2.4+x*3;
  const o=mesh(g,grid(2,4,(u,t)=>[(u-.5)*w*sin(t*PI),h*t+.45*k*sin(t*PI)-abs(u-.5)*.13*k,t*l]),[0x59992b,0x8ac51b,0x318942,0x287342][a%4],x,y,z);
  o.rotation.y=A;o.rotation.x=.064*a
 }
}
function c6Crop(g,k,id){
 const soil=id===2?0xbb5733:id===1?0xb55a32:0x9e522d;
 box(g,soil,0,.15,-5.74,12,.18,12.6);
 for(let i=0;i<5;i++){
  const x=i*2.36-4.72;
  box(g,0x844128,x,.269,-5.69,1.68,.117,12.12);
  for(let j=0;j<3;j++){
   const z=.1-1.74*j,scale=.82+.25*cos(i*3+j*2+k);
   c6Leaves(g,x,.31,z,scale,id);
   if(id===2){
    for(let f=-1;f<=1;f++){
     const top=1.03+(1.58+.3*sin(4*f+j))*scale;
     const x2=x+f*.288+.17*sin(i+f);
     rod(g,f?0xa7bc35:0xd5cc60,[x+f*.16,.26,z],[x2,top,z],.053,.033,4);
     if(!f)rod(g,0xe1e39e,[x2,top-.142,z],[x2+.05,top+.38,z],.089,.01,5)
    }
   }
   if(id===0&&j===0){
    for(let f=0;f<3;f++){
     const a=f*2.09+i*.622;
     mesh(g,grid(2,3,(u,t)=>[x+t*sin(a)+(u-.5)*.68*sin(t*PI)*cos(a),.39+scale*(.832*t+.52*sin(t*PI)-.1*abs(2*u-1)),z+t*cos(a)-(u-.5)*.68*sin(t*PI)*sin(a)]),f%2?0xa2c83e:0x639832)
    }
   }
   if(id===1){
    ball(g,0xffad19,x,.97,z,.236,.389,.236,7);
    c6Leaves(g,x,1.24,z,.277)
   }
  }
  box(g,0x66a026,x,.518,-8.388,1.8,.6,6.3);
  for(let j=0;j<4;j++)ball(g,0x509530,x,.745,-5.29-1.79*j,.91,.71,1.19,6)
 }
 c6Fence(g,1.11,1.13)
}
// Silueta lobulada con oclusión pintada por vértice en c6Patina.
function cubCrown(g,c,x,y,z,w,h,d,p){
 mesh(g,grid(10,4,(u,t,i,j)=>{
  const a=u*TAU,b=(t-.5)*PI,r=cos(b)*(1+.107*cos(5*a+p)+.07*sin(3*a+b*2));
  return [x+w*r*sin(a),y+h*(sin(b)+r*.14*sin(a*4+p+b)),z+d*r*cos(a)]
 }),c)
}
function c6Arbol(g,k,x,z,fruit=false){
 rod(g,0x683828,[x,.056,z],[x+.21,2.65,z],.248,.139);
 for(let j=0;j<5;j++){
  const a=j*2.4+k,x1=x+1.05*sin(a),z1=z+cos(a),y=2.61+.31*j;
  rod(g,0x824329,[x+.07,1.37,z],[x1,y,z1],.128,.081,6);
  cubCrown(g,[0x227c42,0x579b26,0x329844,0x72aa24,0x77b63a][j],x1,y,z1,1.51,1.134,1.49,a);
  if(!fruit&&j===3&&k%2){
   for(let i=0;i<6;i++){
    const f=i*2.4;
    ball(g,i%3?0xfa5530:0xff9621,x1+1.31*cos(f),y+.374+.17*sin(3*f),z1+1.29*sin(f),.56,.421,.598,5)
   }
  }
  if(fruit)for(let i=0;i<4;i++){
   const b=1.89*i+a;
   ball(g,i%3?0xff9c12:0xffdc35,x1+sin(b)*1.26,y-.529,z1+cos(b)*1.35,.154,.15,.141,6)
  }
 }
}
function c6Margen(g,k){
 // Los bordes se rematan con un talud continuo hasta la cota de mar.
 box(g,0x916749,0,-5.874,-3.126,12.38,12,12);
 for(let j=0;j<4;j++){
  const x=j*3.06-4.59;
  cubCrown(g,j%2===0?0x589c29:0x2c8743,x,.11,-2.59,2.17,1.94+.541*cos(k+j*1.5),3.75,j+k)
 }
}
function c6Park(g,k){
 for(let s of sides){
  const x=s*3.11;
  cyl(g,trim,x,.316,-.79,1.96,1.86,.34,10);
  cyl(g,0x389937,x,.494,-.79,1.8,1.72,.19,10);
  if(s<0)c6Arbol(g,k,x,-.79);
  else {
   ball(g,0x217843,x,.71,-.79,1.52,.537,1.53,7);
   for(let i=0;i<26;i++){
    let a=i*2.4,d=sqrt((i+.5)/26);
    ball(g,i%3?0xec2954:k===1?0xff7d2a:0xffbb15,x+sin(a)*d*1.42,1.397-.392*d,-.79+cos(a)*d*1.42,.22,.165,.189,5)
   }
  }
 }
 box(g,0xf1d192,0,.154,-4.273,12,.073,.26)
}
c6Kit('parque',c6Park,1,10.51,2);
c6Kit('caña',(g,k)=>c6Crop(g,k,2),2,8.55,2);
c6Kit('mar',null,5);
c6Kit('playa',null,6);
c6Kit('muelle',null,9);

// Vueltabajo · Casitas de tablas con portal y sillones, casas de curar y vegas.
function c6Yagua(g,w,d,h,pitch,c){
 const a=Math.atan2(pitch,d*.54),len=Math.hypot(d*.54,pitch);
 for(const s of sides){
  const roof=group(g,0,h+pitch*.5,s*d*.269-d*.5);roof.rotation.x=a*s;
  box(roof,c,0,0,0,w,.155,len);
  for(let i=0;i<23;i++)box(roof,i%3?0xd89b45:0xbb6c31,w*((i+.5)/23-.5),.072,0,w/23.8,.072,len+.116*sin(i));
  mesh(g,grid(1,1,(u,v)=>[s*(w*.5-.22),h+pitch*v,d*((u-.5)*(1-v)-.5)]),0xa35225)
 }
 box(g,0x904825,0,h+pitch,-d*.5,w+.15,.219,.242)
}
c6Kit('vega',(g,k)=>c6Crop(g,k,0),2,8.5,2);
c6Kit('secadero',(g,k)=>{
 box(g,0x9f5526,0,1.42,-3.4,10.04,3.61,6.7);
 for(let j=-14;j<=14;j++)box(g,j%4?0xbc7136:0x83422b,j*.341,1.662,-.02,.317,2.92,.109);
 box(g,0x452e31,0,1.58,.092,2.728,2.84,.12);
 for(let s of sides){
  box(g,0xe6ae64,s*1.491,1.58,.116,.179,2.891,.194);
  rod(g,0x7b3521,[s*4.89,.29,.16],[s*1.67,3.04,.16],.092);
  for(let i=0;i<4;i++)ball(g,0xa9682c,s*(.15+i*.32),2.34,.19,.135,.482,.14,6)
 }
 c6Yagua(g,10.8,6.9,3.24,3.69,0xe6b254);
 for(let j=-13;j<=13;j++){
  const x=j*.394;
  cubPanel(g,j%3?0xd08a43:0xb8793d,x,3.14,.217,.306,.332+.17*sin(6.1*j))
 }
 c6Fence(g,1.13,1.11)
},2,10.86,1);
c6Kit('portal',(g,k)=>{
 const c=[0xf2545b,0xffb62d,0x36ccc2,0x539add,0xed82b5,0x98c939][k],a=[0x8c3d45,0x137d88,0x215170][k%3];
 box(g,c,0,1.78,-3,10.16,4.11,6);
 for(let i=0;i<14;i++)box(g,a,0,.4+i*.247,.025,10.19,.018,.051);
 box(g,trim,0,.198,.861,10.58,.349,2.4);
 box(g,a,0,3.79,.876,10.64,.216,2.471);
 triTeja(g,10.8,3.89,1.02);
 for(let s of sides){
  for(let j=1;j<=2;j++){
   const x=s*j*2.47;
   c6Window(g,x,1.74,.084,1.29,1.9,a);
   c6Post(g,x,.34,1.816,3.41,ivory,.109);
   if(j===2)continue;
   for(let u of sides)rod(g,trim,[x,2.96,1.831],[x+u*.781,3.791,1.83],.078,.062);
   const chair=group(g,x*1.44,.395,1.12);chair.rotation.y=-s*.471;
   box(chair,a,0,.426,0,.61,.102,.57);
   box(chair,a,0,.81,-.257,.609,.798,.116).rotation.x=-.21;
   for(let f of sides)rod(chair,0x764230,[f*.23,.036,-.24],[f*.23,.683,.163],.057)
  }
 }
 c6Window(g,0,1.681,.099,1.57,2.696,a,true)
},0,8.77,6);
function c6Mariposas(q,s,k){
 for(let i=0;i<3;i++){
  const o=prop(q.g,'v6:mariposa'+i,g=>{
   for(let side of sides){
    const ala=group(g);
    ball(ala,[0xff6139,0xffc428,0x00cbec][i],side*.11,0,.02,.126,.028,.12,6);
    ball(ala,0x263659,side*.078,0,-.093,.078,.018,.073,6);
    batch(ala)
   }
  },s*5.54,1,0);
  c6Event(q,o,(o,p)=>{
   const t=p+i*1.88;
   o.position.set(s*(5.69+.664*sin(t*1.7)),1.36+.49*sin(t*2)+.281*i,2.951*cos(t*1.5));
   o.rotation.y=t*1.56;
   o.children.forEach((wing,n)=>wing.rotation.z=(n?1:-1)*1.197*sin(t*24))
  },27)
 }
}
c6Map(4,[
 ['Viñales',['portal','vega','portal'],'vega','mogote','secadero'],
 ['Vega de tabaco','vega',['vega','secadero','vega'],'mogote'],
 ['Los Portales','portal','portal','loma','portal'],
 ['Pinar del Río',['portal','parque'],'portico','loma','teatro'],
 ['Río San Juan','parque','vega','mogote','portal'],
 ['Vuelta Abajo',['caña','vega'],'secadero','loma','portal'],
 ['Sendero de los Mogotes','vega','parque','mogote','secadero'],
 ['Valle de la Sierra','portal',['parque','vega'],'mogote','parque']
],(q,j,s,k,r,rot,name)=>{
 if(j%4===2&&s===1)c6Mariposas(q,s,k);
 if(name==='vega'&&s===-1&&j===3)c6Carreta(q,s,k,6.14)
});

// Sierra del Rosario · el frente del cafetal, los jardines escalonados, la
// tirolesa y los contenedores de Mariel siguen perfiles de cubierta distintos.
c6Kit('terrazas',(g,k)=>{
 for(let i=0;i<3;i++){
  const z=-i*2.53,y=i*3.02;
  box(g,0xf9e7cf,0,y+1.04,z-3.6,11.96,3.781,7.21);
  box(g,ivory,0,y+2.92,z-3.05,12.09,.354,8.28);
  for(let j=-2;j<=2;j++){
   const x=j*2.28;
   box(g,0x204458,x,y+1.53,z+.087,1.814,2.31,.114);
   for(let h=0;h<4;h++)box(g,0x976042,x,y+2.31-h*.19,z+.184,1.84,.11,.153).rotation.x=.473;
   box(g,0x773d2d,x,y+.461,z+.921,2.25,.483,.55);
   cubCrown(g,[0x237c38,0x7fbc24,0x2c9b49][(k+i+j+3)%3],x,y+.719,z+1.036,1.29,.497,.752,k+j);
   if((k+j+i)%3===0)for(let f=-2;f<=2;f++){
    const v=.768-.241*sin((f+2)*.757);
    ball(g,f%2?0xf51b65:0xff7199,x+f*.286,y+v,z+1.682,.266,.25,.234,5)
   }
  }
 }
 c6Arbol(g,k,2, -5.68);c6Arbol(g,k,-4, -5.68)
},2,9.36,2);
c6Kit('cafetal',(g,k)=>{
 for(let i=-3;i<=3;i++){
  const x=1.64*i,h=3+.653*cos(i+k);
  box(g,0xb57445,x,h*.5,-.53,1.64,h,1.21);
  arch(g,x,0,.131,1.43,1.89,0xe8b578,0x594332);
  box(g,0xdbc188,x,h,-.53,1.78,.159,1.41)
 }
 for(let i=0;i<4;i++)c6Arbol(g,i,-4+2.7*i,-3.6);
 c6Fence(g,.86,1.543)
},2,9.451,2);
c6Kit('carga',(g,k)=>{
 const n=1+k%3;
 for(let i=0;i<n;i++){
  const c=[0x20608a,0xe84f32,0x228478,0xfdb833][(k+i)%4];
  const y=1.58+i*2.876;
  box(g,c,0,y,-1.24,11.43,2.82,2.72);
  for(let j=-11;j<=11;j++)box(g,c,j*.469,y,.142,.209,2.55,.151);
  for(let s of sides){
   box(g,trim,5.44*s,y,.18,.106,2.593,.091);
   for(const u of sides){
    const a=group(g,5.73*s,y,u*.637-1.24);a.rotation.y=s*PI/2;
    cubPanel(a,0x393b47,0,0,.004,1.246,2.71);
    cubPanel(a,c,0,0,.009,1.191,2.56);
    for(const t of sides)box(a,0xe6cb9b,t*.423,0,.018,.063,2.698,.061);
    cubPanel(a,trim,.293,-.346,.06,.338,.06)
   }
  }
  box(g,ivory,-3.594,y+.579,.224,2.207,.533,.035);
  for(let n=-2;n<3;n++)cubPanel(g,c,-3.59+n*.351,y+.579,.249,.159,.429,.34)
 }
},3,8.36,4);
function c6Grua(g){
 box(g,0xa36844,0,-.339,-.694,7.997,.654,3.46);
 for(const s of sides)for(const n of sides)cyl(g,0x653933,s*3.181,-6.012,-.695+n, .38,.45,12,8);
 for(let s of sides){
  rod(g,0xf16332,[s*3.16,0,-.85],[s*1.47,11.1,-.85],.399);
  rod(g,0xe85a1f,[s*3.16,0,-.85],[-s*1.47,7.2,-.85],.21);
  rod(g,0x775368,[s*1.47,11.1,-.85],[s*4.29,8.28,-.85],.068)
 }
 box(g,0xf87d28,0,8.12,-.85,11.5,.76,1.23);
 box(g,trim,1.68,7.27,-.85,1.96,1.02,1.18);
 box(g,0x266a87,1.68,7.43,-.172,1.66,.45,.166)
}
c6Kit('grua',c6Grua,9,7.48,1);
function c6Tirolina(q){
 const cable=c6Object(q.g,'cable',0,o=>{
  for(let s of sides)rod(o,wood,[s*7.18,0,0],[s*7.18,10+s,0],.158,.119);
  rod(o,ink,[-7.18,9,0],[7.18,11,0],.044)
 });
 const o=prop(q.g,'v6:tirolina',g=>{
  cubDriver(g,false,0xff4327,0xbd7049);
  for(let s of sides){
   rod(g,0x353043,[0,0,0],[s*.111,0,.284],.107,.114);
   rod(g,blue,[s*.111,0,.284],[s*.144,-.38,.519],.114,.08);
   rod(g,trim,[s*.144,-.38,.519],[s*.144,-.39,.721],.098,.086);
   rod(g,ink,[s*.21,0,0],[0,1.533,0],.027);
   rod(g,wood,[s*.216,.317,.529],[0,1.533,0],.019)
  }
  batch(g)
 },0,7,0,-PI/2,1.43);
 c6Event(q,o,(o,p,d)=>{let a=clamp((d+8)/71);o.position.set(mix(-7.03,7.03,a),6.82+a*1.96,0);o.rotation.z=.1*sin(6*p)},69)
}
c6Map(5,[
 ['Las Terrazas','terrazas',['parque','cafetal'],'loma'],
 ['Canopy del San Juan','cafetal','terrazas','sierra'],
 ['Antiguo cafetal',['cafetal','caña'],'parque','loma','terrazas'],
 ['Candelaria','portal','parque','loma','portico'],
 ['Parque de Artemisa','portico','portal',null,'iglesia'],
 ['Llanura roja','caña',['portal','caña'],'loma'],
 ['Mariel','carga',['muelle','grua','mar'],null,'carga'],
 ['Sierra del Rosario','parque','cafetal','sierra','terrazas']
],(q,j,s,k,r,rot,name)=>{
 if([0,1,7].includes(q.zone)&&s===1&&j===4)c6Tirolina(q);
 if(name==='grua'){
  const o=c6Object(q.g,'gancho',0,g=>{
   for(let t of sides)rod(g,ink,[t*.79,0,0],[t*.79,-2.43,0],.051);
   box(g,gold,0,-2.842,0,2.009,.895,.92)
  },s*6.63,7.82,0,rot);
  c6Event(q,o,(o,p)=>o.position.z=3.54*sin(.73*p))
 }
});

// Mayabeque · el tren eléctrico discurre por su propia vía y mueve el
// pantógrafo bajo la catenaria. El mismo balasto sirve a la estación central.
function c6Carril(g,electric){
 for(let i=-7;i<=7;i++)box(g,wood,i*.864,.218,0,.343,.184,2.53);
 for(let s of sides)box(g,0x554855,0,.367,s*.833,13.672,.198,.129);
 if(electric){
  rod(g,0x485966,[3,0,-2.27],[3,6.18,-2.27],.134,.099);
  rod(g,0x485966,[3,5.762,-2.27],[3,5.762,.37],.077);
  rod(g,ink,[-6.62,5.707,0],[6.62,5.707,0],.031)
 }
}
c6Kit('hershey',g=>c6Carril(g,true),3,8.34,1);
function c6Train(g,k){
 const c=k===0?0x147356:k===1?0x962f34:0x95583a;
 for(let s of sides){
  for(let u of sides){
   for(let i of [2.44,3.57])cyl(g,ink,s*.866,.429,u*i,.411,.411,.241,11).rotation.z=PI/2;
   box(g,0x4c4452,s*.886,.519,u*3,.266,.186,1.88)
  }
 }
 box(g,ink,0,.849,0,2.32,.413,9.13);
 if(k===2){
  box(g,c,0,2.021,0,2.45,2.369,9.67);
  box(g,0x633e32,0,2.748,0,2.47,1.318,9.733);
  for(const s of sides){
   for(let j=-2;j<=2;j++){
    box(g,0xb47948,s*1.25,2.2,j*2.339,.122,2.416,.152);
    if(j<2)rod(g,0xc28a59,[s*1.247,1.15,j*2.339],[s*1.247,3.282,(j+1)*2.339],.084,.084,4)
   }
  }
 }else{
  // Cabina abierta en profundidad. El conductor está detrás de la moldura.
  box(g,c,0,1.557,0,2.45,1.403,9.67);
  box(g,0x17394a,0,2.773,0,2.336,1.317,7.038);
  for(let y of [2.237,3.294])box(g,trim,0,y,0,2.506,.206,9.765);
  for(let s of sides){
   box(g,trim,0,2.72,s*4.846,.109,1.058,.139);
   for(let t of sides)box(g,trim,s*1.157,2.72,t*4.676,.174,1.042,.391)
  }
  box(g,0x644f3e,0,1.074,4.864,2.583,.232,.217);
  box(g,0xd3b36f,0,1.948,4.863,2.478,.082,.095);
  for(let i=-4;i<=4;i++)box(g,0x192934,i*.119,1.531,4.841,.061,.362,.066)
 }
 box(g,0x374351,0,3.458,0,2.695,.271,9.966);
 for(let s of sides){
  if(k===2){
   for(let i=-4;i<=4;i++)box(g,c,s*1.235,2.254,i*1.099,.17,2.39,.197);
   box(g,c,s*1.23,2.178,0,.147,2.399,3.02);
   box(g,0x492834,s*1.32,2.167,0,.121,2.193,.061);
   continue
  }
  for(let i=-4;i<=4;i++){
   box(g,trim,s*1.201,2.752,i-.492,.139,.952,.124);
   if(i===4)continue;
   box(g,0x173b54,s*.899,2.752,i,.091,.89,.971);
   box(g,0x5290aa,s*1.182,3.108,i,.039,.123,.913);
   if((i+4)%3===1){
    const a=group(g,s*.993,2.359,i);a.rotation.y=s*1.389;
    ball(a,i?0x2086ae:0xe58e24,0,.03,.066,.22,.143,.125,6);
    ball(a,0xb77848,0,.273,.076,.175,.191,.152,7);
    ball(a,0x392534,0,.399,.04,.188,.114,.172,6);
    for(let t of sides)ball(a,ink,t*.071,.295,.201,.017,.025,.018,5)
   }
  }
  box(g,0xfad548,s*1.245,1.911,0,.043,.132,9.72);
  for(let t of sides){
   if(t<0)box(g,0x183b52,s*.576,2.793,t*4.801,1.04,.89,.108);
   cyl(g,0x5f4837,s*.798,1.739,t*4.806,.209,.209,.172,9).rotation.x=PI/2;
   cyl(g,0xffdb61,s*.798,1.739,t*4.89,.171,.171,.133,9).rotation.x=PI/2
  }
  rod(g,ink,[0,3.581,0],[0,4.389,s*1.49],.045);
  rod(g,ink,[0,4.389,s*1.49],[0,5.222,0],.042)
 }
 if(k!==2){
  cubDriver(group(g,-.54,2.052,4.045),false,0x53a8bb,0xca7647);
  box(g,0x66727b,0,2.295,4.53,2.131,.184,.318);
  box(g,ink,0,5.222,0,1.87,.07,.127)
 }
}
function c6Riel(q,s,k,moving=true){
 const o=c6Object(q.g,'tren',k,c6Train,s*8.34,.47,0,moving?0:PI);
 if(moving)c6Event(q,o,(o,p,d)=>o.position.z=2.77-5.12*clamp((d+9)/80),79)
}
c6Kit('naranja',(g,k)=>{
 for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)c6Arbol(g,k+j*3,i*3.83,-j*4.15,j===0);
 c6Fence(g,1.08,2.16,12.17,0xffefc2)
},2,9.87,2);
c6Kit('batey',(g,k)=>{
 const c=[0xf8bd5d,0xd6e794,0xf68e68,0xb7def4][k];
 for(let s of sides){
  const o=group(g,2.95*s,0,-.43);
  box(o,c,0,1.749,-2.94,5.73,4.05,5.88);
  for(let i=0;i<11;i++)box(o,0xb16d47,0,.348+i*.319,.036,5.73,.026,.04);
  c6Window(o,-1.17,1.84,.04,1.78,1.798,wood);
  c6Window(o,1.289,1.671,.04,1.272,2.793,wood,true);
  c6Pediment(o,3.79,.085,5.68,1.629,c);
  cubPanel(o,0x734337,0,4.421,.167,1.031,.522);
  for(let i=-1;i<=1;i++)cubPanel(o,trim,0,4.421+i*.153,.182,1.128,.054);
  for(let t of sides){
   box(o,k%2?0x3b6c7c:0xb4382c,t*1.459,4.619,-2.76,3.417,.172,6.663).rotation.z=-t*.513;
   c6Post(o,2.362*t,.141,1.39,2.777,ivory,.117)
  }
  box(o,trim,0,3.167,.909,5.294,.17,1.911).rotation.x=.226;
  c6Fence(o,1.121,1.421,4.9,trim)
 }
},0,8.517);
c6Map(6,[
 ['Vía de Hershey','batey','hershey','loma'],
 ['Batey de Camilo Cienfuegos','naranja','hershey',null,'batey',-1],
 ['San José de las Lajas','portico',['batey','parque'],null,'iglesia'],
 ['Los Naranjales','naranja','caña','loma'],
 ['Escaleras de Jaruco','cafetal','naranja','mogote'],
 ['Playa Jibacoa','playa','batey','loma'],
 ['Santa Cruz del Norte','mar',['parque','portico'],'loma','muelle'],
 ['Camino de Güines','caña','batey',null,'naranja']
],(q,j,s,k,r,rot,name)=>{
 if(name==='hershey'&&j%4===2)c6Riel(q,s,k%2);
 if(name==='playa'&&j%2===0)q.fronds.push(palm(q.g,s*7.28,2,.984+r()*.474));
 if(name==='naranja'&&j===2)c6Mariposas(q,s,k)
});

// Matanzas · celosías de hierro de los puentes sobre el San Juan y el Yumurí.
c6Kit('bowstring',(g,k)=>{
 const paint=0x296277,rail=0x184451;
 box(g,rail,0,1.123,0,12.33,.257,.283);
 const top=x=>1.114+3.423*(1-x*x/36);
 for(let j=0;j<12;j++){
  const x=j-6;
  rod(g,paint,[x,top(x),0],[x+1,top(x+1),0],.183,.178,6);
  if(j>0)box(g,paint,x,top(x)*.5+.532,0,.097,top(x)-1.051,.185);
  if(j%3===0)box(g,0xe9b448,x,1.194,.157,.297,.257,.049)
 }
},8,5.69,1);
c6Kit('puente',(g,k)=>{
 const c=k?0xad3d31:0xc44931;
 box(g,c,0,5.85,0,12.293,.318,.294);
 box(g,0x892d28,0,.755,0,12.34,.419,.331);
 for(let i=0;i<4;i++){
  const x=i*3-6;
  box(g,c,x,3.069,0,.197,5.918,.247);
  for(let s of sides)rod(g,c,[x,s===1?.761:5.85,0],[x+3,s===1?5.85:.761,0],.131,.131,5);
  for(let y of [.802,3.25,5.844])ball(g,0xffb868,x,y,.174,.087,.087,.058,6)
 }
},8,5.63,2);
c6Kit('portico',(g,k)=>{
 const c=[0xffbe57,0xf18071,0x43bebe,0x6eaecc,0xf69649,0xe5556c][k],h=k%3===0?4.23:7.97;
 box(g,c,0,h*.5-.5,-3.03,12.086,h+1,6.08);
 for(let j=-2;j<=2;j++){
  const x=j*2.316;
  arch(g,x,.239,.133,1.836,2.287,trim,0x204156);
  if(j!==2)c6Post(g,x+1.158,.162,1.565,3.723,ivory,.173);
  if(h>5)c6Window(g,x,5.98,.095,1.33,2.735,k%2?0xae4033:blue)
 }
 for(let t of [3.77,h-.169,h+.265])box(g,ivory,0,t,.709,12.184,.269,t>4?1.08:2.341);
 if(h>5){
  for(const side of sides){
   const wall=group(g,side*6.066,0,-3.01);wall.rotation.y=side*PI/2;
   cubPanel(wall,trim,0,7.657,.012,6.034,.209);
   for(let col=-1;col<=1;col++){
    const x=col*1.879;
    cubPanel(wall,trim,x,5.953,.018,1.341,2.134);
    cubPanel(wall,0x31637b,x,5.953,.029,1.159,1.937);
    for(const v of sides)cubPanel(wall,0x245165,x+v*.239,5.953,.037,.431,1.866);
    cubPanel(wall,trim,x,6.273,.042,1.267,.088)
   }
  }
  for(let i=-15;i<=15;i++)box(g,blue,i*.38,4.461,1.674,.043,1.1,.075);
  box(g,wood,0,5.012,1.668,12.088,.107,.112)
 }
},0,8.97,6);
c6Kit('teatro',(g,k)=>{
 const c=[0xffc86d,0xf5dfcc,0xffdf8a][k];
 box(g,c,0,4.23,-3.622,11.989,9.24,7.25);
 for(let i=-2;i<=2;i++){
  arch(g,i*2.356,.177,.13,2.189,3.172,ivory,0x523e3e);
  c6Window(g,i*2.356,6.62,.101,1.747,2.773,0x4c7473)
 }
 for(let j=0;j<=5;j++)c6Post(g,-5.716+j*2.285,.22,1.349,8.48,trim,.24);
 for(let h of [4.54,8.682,9.27])box(g,ivory,0,h,.725,12.135,.36,2.34);
 c6Pediment(g,9.332,1.648,11.791,2.042,c);
 for(let s of sides)cyl(g,trim,5.474*s,9.938,1.634,.136,.388,1.127,8)
},1,11.18,3);
c6Kit('balneario',(g,k)=>{
 for(let j=-1;j<=1;j++){
  const o=group(g,j*3.688,0,0),c=[0xf84e52,0x16c5b7,0xffb513,0x287ebd][(j+k+1)%4];
  box(o,c,0,1.239,-1.83,3.181,2.246,3.514);
  c6Pediment(o,2.374,.077,3.153,.87,c);
  c6Window(o,0,1.221,0,.975,1.956,blue,true);
  for(let s of sides)box(o,ivory,s*.849,2.849,-1.84,2.102,.144,4.1).rotation.z=-s*.498
 }
},2,8.98,3);
function c6Sombrilla(g,k){
 rod(g,wood,[0,.075,0],[0,2.69,0],.045,.053);
 for(let i=0;i<10;i++){
  const c=i%2===0?ivory:[0xf93f5a,0xffbe16,0x188cac][k];
  mesh(g,grid(4,2,(u,w)=>[1.362*w*sin((i+u)*TAU/10),2.69-.487*w*w-.144*w*sin(PI*u),1.362*w*cos((i+u)*TAU/10)]),c)
 }
 for(let s of sides){
  box(g,ivory,.75*s,.427,0,.623,.122,1.812);
  box(g,0x2797aa,.75*s,.711,-.802,.617,.122,.857).rotation.x=.794;
  for(let j of sides)rod(g,wood,[s*.78,.141,.594*j],[s*.78,.435,.27*j],.061)
 }
}
c6Map(7,[
 ['Puente sobre el Yumurí','puente','puente'],
 ['Parque de la Libertad','portico','parque',null,'teatro'],
 ['Teatro Sauto','mar',['parque','parque','portico'],'loma','teatro',1],
 ['Orillas del San Juan','balneario','muelle'],
 ['Puente de hierro','bowstring','bowstring','loma'],
 ['Valle del Yumurí','parque','caña','mogote','portal'],
 ['Costa de Varadero','playa','balneario'],
 ['Bahía de Matanzas','portico','mar',null,'balneario']
],(q,j,s,k,r,rot,name)=>{
 if(name==='puente'&&s===1){
  c6Object(q.g,'riostra',0,o=>{
   box(o,0xb0372a,0,7.561,0,11.51,.365,.37);
   for(let h of sides){
    rod(o,0xae392a,[h*5.668,5.826,0],[h*5.668,7.667,0],.174);
    rod(o,0xc2442b,[h*5.669,5.841,0],[h*3.08,7.57,0],.151)
   }
  },0,0,0);
  if(j%3===0)q.vessels.push(crewedSail(q.g,-12.4,0,.832))
 }
 if(name==='playa'){
  c6Object(q.g,'sombrilla',k%3,c6Sombrilla,s*7.42,.02,-2,rot);
  q.fronds.push(palm(q.g,s*7.54,3.7,.8+r()*.52,rot))
 }
});

function c6Balcon(g,k){
 for(let s of sides){
  const x=s*1.368;
  box(g,0xb24d2a,x,-.084,.078,1.959,.218,.391);
  box(g,0xe18c52,x,.017,.078,2.013,.093,.453);
  for(let i=0;i<10;i++){
   const a=x+(i-4.5)*.198,h=.142+.051*cos(2.819*i);
   ball(g,i%3?0x3a8a35:0x79b32f,a,h,.143,.207,.146,.159,5);
   ball(g,i%3?0xf1304b:k?0xff9921:0xdf3181,a,h+.083,.213,.126,.128,.117,6);
   if(i%3===0)ball(g,0x196632,a,h-.152,.292,.078,.191,.098,6)
  }
 }
}
function c6Awning(g,k){
 const c=[0xd93144,0x17968a,0xff8225][k];
 for(let i=-5;i<=5;i++){
  box(g,i%2?c:ivory,i*.277,3.291,.448,.278,.136,1.417).rotation.x=.278;
  box(g,i%2?c:ivory,i*.277,2.991,1.101,.278,.267,.096);
  cyl(g,i%2?c:ivory,i*.277,2.852,1.102,.138,.138,.097,8).rotation.x=PI/2
 }
 for(let s of sides){
  rod(g,0x523a36,[s*1.409,2.492,-1.64],[s*1.409,3.007,1.012],.044);
  rod(g,0x523a36,[s*1.409,3.419,-1.64],[s*1.409,3.444,-.039],.043)
 }
}
function c6Wayfinding(q,s){
 // Se libera la placa de cada barrio al viajar.
 c6Object(q.g,'calle'+q.area,q.zone,(g,k)=>{
  const c=0x183547;
  rod(g,c,[0,0,0],[0,3.057,0],.063,.051);
  box(g,0xffcb6d,0,2.658,0,2.381,.555,.133);
  const mat=new T.MeshPhongMaterial({map:texture(256,64,ctx=>{
   ctx.fillStyle='#124050';ctx.fillRect(0,0,256,64);
   ctx.fillStyle='#fff8dc';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 33px Arial';
   ctx.fillText(c6Maps[q.area].zones[k][0].toUpperCase(),128,32,237)
  })});
  mat.userData.cityOwned=true;plane(g,mat,0,2.658,.071,2.224,.459);
  ball(g,gold,0,3.067,0,.093,.127,.099,7)
 },s*6.138,.147,3.575,.58,.927)
}
