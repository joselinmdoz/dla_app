'use strict';
const hazards=['car','cart','moto','hole','barrel','fence','crate','gate'];
const jumpable=['barrel','fence','crate','car','moto'];
function raceGoal(key,value){goalEvent(key,value)}
const lowTop={barrel:1.06,fence:.95,crate:1.01,car:1.91,moto:2.48};
const pool=new Map(),items=[],trails=[],branches=[];
// Solo se reduce el coste de dibujo. Ni el generador de la pista ni la
// distancia de colisión dependen de la calidad, la orientación o el teléfono.
const runnerDetail=[
 {dust:36,sparks:14,lines:6,coins:48,objects:60},
 {dust:64,sparks:24,lines:10,coins:56,objects:70},
 {dust:100,sparks:34,lines:14,coins:70,objects:82}
];
function particleCount(){return mobileDevice?runnerDetail[prefs.quality].sparks:bits.length}
const motes=(()=>{
 let pts=[],r=seed(90);
 for(let i=0;i<(mobileDevice?100:170);i++)pts.push(r()*30-15,r()*11,r()*52-47);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 let o=new T.Points(g,new T.PointsMaterial({size:.046,color:0xffedb2,transparent:true,opacity:.76,depthWrite:false}));
 scene.add(o);return o
})();
const avatarShade=contact(track,0,0,1.68,.998);
const shell=new T.Mesh(new T.SphereGeometry(1,mobileDevice?20:32,mobileDevice?14:20),new T.ShaderMaterial({
 uniforms:{tint:{value:col(0x14dfff)}},transparent:true,depthWrite:false,
 vertexShader:'varying vec3 n;varying vec3 eye;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;eye=-p.xyz;gl_Position=projectionMatrix*p;}',
 fragmentShader:`varying vec3 n;varying vec3 eye;uniform vec3 tint;void main(){float f=1.-max(dot(normalize(n),normalize(eye)),0.);gl_FragColor=vec4(tint+f*f*.36,.06+.88*pow(f,2.3));
 #include <colorspace_fragment>
 }`
}));
track.add(shell);
let run,random;
const sparkColors=[0xffdd25,0xfff6ad,0x1be5ff,0xff4d60];
const bits=Array.from({length:mobileDevice?34:62},(_,i)=>{
 const o=box(track,sparkColors[i%4],0,0,0,.086,.086,.086);o.castShadow=o.visible=false;return {o,life:0}
});
let bitCursor=0;
function pop(x,y,n=7){
 const cap=particleCount();
 for(let i=0;i<n;i++){
  const a=bits[bitCursor++%cap];
  a.o.material=paint(sparkColors[bitCursor%4]);a.life=.36+Math.random()*.25;a.o.visible=true;a.o.position.set(x,y,.199);
  a.dx=(Math.random()-.5)*6;a.dy=1+Math.random()*4;a.dz=1+Math.random()*5
 }
}
function updateBits(dt){
 for(const a of bits)if(a.life>0){
  a.life-=dt;a.dy-=12*dt;
  let o=a.o;o.position.x+=dt*a.dx;o.position.y+=dt*a.dy;o.position.z+=a.dz*dt;
  o.rotation.z+=dt*7;o.scale.set(.125*a.life,.236*a.life,.133*a.life);o.visible=a.life>0
 }
}
const trailMat=new T.MeshBasicMaterial({color:0xfff9bb,transparent:true,opacity:.38});
for(let i=0;i<(mobileDevice?14:24);i++){
 const o=box(track,trailMat,0,0,0,.028,.022,1.8);o.castShadow=false;trails.push(o)
}
const frontLights=radial(0xffdf7b,.82),pavementLights=radial(0xffad32,.56);
function vehicleLights(o,car){
 const groupLight=group(o);
 groupLight.name='headlights';
 for(let s of (car?sides:[0])){
  const x=car?s*.718:0;
  const glare=plane(groupLight,frontLights,x,car?.811:1.346,car?2.161:.845,1.04,.682);
  const beam=plane(groupLight,pavementLights,x,.058,car?2.868:1.928,1.252,2.949);
  beam.rotation.x=-PI/2;beam.castShadow=glare.castShadow=false
 }
 return groupLight
}
function spawn(key,lane,d,h=0,raised=false){
 let hazard=hazards.includes(key),id=key==='car'?Math.floor(random()*5):key==='hole'?run.pitIndex++%6:key==='bike'?run.bikeIndex++%3:0,k=key+id+(hazard?'-'+run.area:'');
 if(!pool.has(k))pool.set(k,[]);
 let o=pool.get(k).pop()||prop(track,'obj'+k,g=>key==='hole'?brokenStreet(g,id):key==='bike'&&typeof buildBikePickup==='function'?buildBikePickup(g,id):hazard?obstacle(g,key,id,run.area):token(g,key));
 o.visible=true;
 const headlights=(key==='car'||key==='moto')?(o.getObjectByName('headlights')||vehicleLights(o,key==='car')):null;
 const item={key,k,o,id,headlights,d,lane,h,hazard,raised,x:lane*laneW,used:false,pull:0};
 if(key==='hole'){[item.w,item.l]=pitDims(id);item.wet=!!(id%2)}
 items.push(item);return item
}
function retire(a){a.o.visible=false;pool.get(a.k).push(a.o)}

// Alturas respecto a la calzada local. La malla y las colisiones comparten
// secciones cada metro y los taludes que unen el carril central con los altos.
const mainRamp=[0,routeLen,12,2.15];
const sideRamps=[[4,45,10,1.48],null,[1,40,11,1.19],[9,46,9,1.75]];
const bankX=[.86,1.09,2.22,2.45,4.26],bankH=[0,.084,.916,1,1];
function rampBank(x){
 const a=abs(x);
 if(a<=bankX[0])return 0;
 for(let i=1;i<4;i++)if(a<bankX[i])return mix(bankH[i-1],bankH[i],(a-bankX[i-1])/(bankX[i]-bankX[i-1]));
 return 1
}
function routeY(u,profile=mainRamp){
 if(!profile||u<=profile[0]||u>=profile[1])return 0;
 const j=Math.floor(u),height=q=>profile[3]*ease(clamp(min(q-profile[0],profile[1]-q)/profile[2]));
 return mix(height(j),height(j+1),u-j)
}
function rampFloor(x,d){
 const u=routeOffset(d);
 if(u<=0||u>=routeLen||abs(x)<=bankX[0])return 0;
 const profile=x>0?mainRamp:sideRamps[Math.floor(d/routeSpan())%sideRamps.length];
 return rampBank(x)*routeY(u,profile)
}
function roadPitch(x,d){
 return Math.atan(slope(d)+(rampFloor(x,d+.15)-rampFloor(x,d-.15))/.30)
}
function routeMesh(g,variant){
 for(let side of sides){
  const profile=side>0?mainRamp:sideRamps[variant];if(!profile)continue;
  const [start,end]=profile;
  // El último panel se pliega hacia la base para cerrar el lateral exterior.
  const xs=[...bankX,4.26],hs=[...bankH,0];
  mesh(g,grid(5,end-start,(u,t,i,j)=>{
   const k=side>0?i:5-i;
   return [side*xs[k],routeY(start+j,profile)*hs[k]+.035,-start-j]
  }),side>0?0x008d98:0x2469ba);
  for(let x of [2.45,4.12]){
   mesh(g,grid(1,end-start,(u,t,i,j)=>[side*x+u*.13,routeY(start+j,profile)+.055,-start-j]),gold)
  }
  for(let j=start+1;j<end-1;j+=3){
   const y=routeY(j,profile);
   for(let s of sides){
    const arrow=box(g,ivory,3.015*side+s*.228,y+.092,-j,.536,.041,.204);
    arrow.rotation.set(Math.atan((routeY(j+.1,profile)-routeY(j-.1,profile))*5),-s*.52,0)
   }
  }
 }
 batch(g).castShadow=false
}
// La curvatura es fija en coordenadas del recorrido. Deformar una vez
// al crear el tramo y desplazar el conjunto evita trabajo por vértice y cuadro.
function placeRamp(b){
 const base=b.d;
 b.o.position.set(center(base),levelAt(base),origin-base);
 if(b.geometry)return;
 const top=b.o.children[0],g=b.geometry=top.geometry=top.geometry.clone();
 const points=g.attributes.position,x=bend(base),y=hill(base);
 for(let i=0;i<points.count;i++){
  const at=base-points.getZ(i);
  points.setXY(i,points.getX(i)+bend(at)-x,points.getY(i)+hill(at)-y)
 }
 g.computeVertexNormals();g.computeBoundingSphere()
}
function dropRoute(b){track.remove(b.o);b.geometry?.dispose()}
function resetRun(n,equal=false){
 equalRace=equal===true;
 for(const {instances} of coinParts)instances.visible=false;
 for(let a of items)retire(a);
 for(let b of branches)dropRoute(b);
 items.length=branches.length=0;for(let a of bits){a.life=0;a.o.visible=false}
 random=seed(n);remaining=0;segments.forEach(({g})=>track.remove(g));segments.clear();
 if(run&&run.area!==prefs.city){
  const oldProps=[];
  for(const [key,objects] of pool)if(key.endsWith('-'+run.area)){
   for(const o of objects)o.removeFromParent();
   pool.delete(key);oldProps.push('obj'+key)
  }
  releasePrototypes(oldProps)
 }
 run={equal:equalRace,scenery:n>>>0,rows:[],pattern:"",lastMove:"",brake:0,pitIndex:1,bikeIndex:n%3,nextBike:101,nextHole:68,powerDue:0,nextPower:5.6,powerIndex:0,dodges:0,clean:0,streak:0,powers:0,boxes:0,grade:0,d:0,time:0,next:30,index:0,safe:0,routeNext:0,branch:-1,lastRoute:-1,altitude:0,floor:0,grounded:true,edgeTime:0,jumpBuffer:0,lane:0,x:0,y:0,vy:0,slide:0,duck:0,phase:0,bank:0,land:0,camX:0,camY:0,
  power:{shield:0,turbo:0,magnet:0,double:0,box:0,bike:0},coins:0,score:0,chain:0,grace:0,stun:0,pick:0,tip:'',tipTime:0,area:prefs.city,zoneTime:1.72,loss:0,newBest:false,recordShown:false,collect:0};
 for(let i=0;i<7;i++)spawn('coin',i<3?0:-1,i<3?6+i*2.5:17+(i-3)*3.4,.977);
 beginProgress();if(typeof resetPursuit==='function')resetPursuit(run);resetBike();layout()
}
function launchJump(s){
 raceGoal('jump');s.slide=s.jumpBuffer=s.edgeTime=0;s.grounded=false;s.vy=14.31;sound.cue('jump')
}
function inputAction(action){
 if(mode!=='run')return;
 if(globalThis.dashAccount?.active&&!globalThis.dashAccount.record(action,run.time))return;
 if(action==='jump'){
  if(run.grounded||run.edgeTime>0)launchJump(run);
  else run.jumpBuffer=.121
 }else if(action==='slide'){
  if(run.slide<=0)raceGoal('slide');run.jumpBuffer=run.edgeTime=0;run.vy=min(run.vy,-19);run.slide=.709;sound.cue('slide')
 }else run.lane=clamp(run.lane+action,-1,1)
}
function moveRunner(s,dt){
 const oldX=s.x;
 s.x+=clamp(s.lane*laneW-s.x,-dt*15.44,dt*15.44);
 s.bank=mix(s.bank,clamp((s.lane*laneW-s.x)*.731,-1,1),1-Math.exp(-18*dt));
 s.floor=rampFloor(s.x,s.d);
 s.land=max(0,s.land-dt);s.edgeTime=max(0,s.edgeTime-dt);s.jumpBuffer=max(0,s.jumpBuffer-dt);
 // Salir por el lateral conserva la altura de los pies. En los primeros 120 ms
 // todavía se puede saltar aunque el gesto horizontal haya llegado antes.
 if(s.grounded&&s.floor<s.altitude&&oldX!==s.x&&s.floor<rampFloor(oldX,s.d)-.0001){
  s.grounded=false;s.edgeTime=s.slide?0:.12;s.vy=s.slide?-17:0
 }
 if(s.grounded){
  s.altitude=s.floor;s.vy=0
 }else{
  s.vy-=34.35*dt;s.altitude+=s.vy*dt;
  if(s.altitude<=s.floor){
   s.altitude=s.floor;
   // Si una ladera alcanza los pies durante el ascenso, se conserva el
   // impulso. Solo se puede encadenar el salto al tocar suelo en descenso.
   if(s.vy<=0){
    if(!s.slide&&s.vy<-3)s.land=.197;
    s.vy=0;s.grounded=true;s.edgeTime=0;
    if(s.jumpBuffer>0)launchJump(s)
   }
  }
 }
 s.y=s.altitude-s.floor;
 const u=routeOffset(s.d),z=Math.floor(s.d/routeSpan());
 s.branch=u>=0&&u<routeLen&&s.x>=laneW*.5?z:-1;
 if(s.branch>=0&&s.lastRoute!==z&&s.grounded&&s.x>=laneW-.61){
  s.lastRoute=z;
  const points=175*multiplier();s.score+=points;notice('Ruta alta  ·  +'+points,1.7);sound.cue('route')
 }
 // Con una pantalla estrecha el protagonista debe caber incluso al cruzar
 // dos carriles en un salto. Solo cambia el seguimiento, nunca la velocidad.
 const follow=6+7*clamp((.78-camera.aspect)/.32);
 s.camX=mix(s.camX,s.x,1-Math.exp(-follow*dt));
 s.camY=mix(s.camY,s.altitude*1.55+s.floor*1.1,1-Math.exp(-5*dt))
}
function notice(t,sec=1.65){run.tip=t;run.tipTime=sec}
function multiplier(){return (prefs.level||1)*(run.power.double>0?2:1)}
function reward(key,a){
 run.pick=.156;pop(run.x,run.altitude+1.2,key==='coin'?4:21);sound.cue(key);
 if(key==='coin'){
  run.coins++;run.chain++;run.score+=10*multiplier();
  if(run.chain%25===0){const bonus=50*multiplier();run.score+=bonus;notice('¡Racha de '+run.chain+'!   +'+bonus+' pts')}
 }else{
  run.power[key]=duration(key);run.score+=75*multiplier();
  if(key==='box')openMystery(run);
  else {
   if(key==='bike'&&typeof startBike==='function')startBike(run,a?.id||0);
   run.powers++;notice(key==='bike'?'¡Pedalea! Ahí viene Firulais':boosts[key][0]+'  ·  '+duration(key)+' s')
  }
 }
 raceGoal('pickup',key)
}
function crash(a){
 if(a.row)a.row.hit=true;
 run.streak=0;
 if(run.grace>0||run.power.turbo>0){a.used=true;pop(run.x,run.altitude+1.35,10);return}
 sound.cue('hit');run.chain=0;pop(run.x,run.altitude+1.31,24);
 if(run.power.shield>0){
  run.power.shield=0;run.stun=.37;run.grace=.57;a.used=true;notice('El escudo te protegió');
  if(typeof stumble==='function')stumble(run,a);return
 }
 if(typeof canStumble==='function'&&canStumble(run,a)){
  run.stun=.37;run.grace=.79;a.used=true;stumble(run,a);return
 }
 modeTo('hit');run.loss=.001;run.newBest=Math.floor(run.score)>run.previous.record;saveProgress()
}
function simulate(dt){
 let s=run;
 if(mode==='hit'){s.loss+=dt;s.y=max(0,s.y-6*dt);s.altitude=s.floor+s.y;s.duck=max(0,s.duck-4*dt);updateBits(dt);
  if(s.newBest&&s.loss>=.71&&s.loss<.71+dt)pop(s.x,s.altitude+2.2,43);
  if(s.loss>2.75)finish();return}
 if(mode!=='run')return;
 s.time+=dt;
 if(s.power.turbo>0&&s.power.turbo<=dt)s.grace=max(.55,s.grace);
 for(let k in s.power)s.power[k]=max(0,s.power[k]-dt);
 for(let k of ['slide','grace','stun','pick','tipTime','zoneTime','brake'])s[k]=max(0,s[k]-dt);
 s.duck=mix(s.duck,s.slide>0?1:0,1-Math.exp(-26*dt));
 const travel=travelSpeed(s)*dt;
 s.phase+=travel*(.937-.25*clamp((s.d-222)/1777));s.d+=travel;s.score+=travel*multiplier();
 if(!s.recordShown&&s.previous.record>0&&s.score>s.previous.record){s.recordShown=true;sound.cue('record');notice('¡Nuevo récord!',2.51);pop(s.x,s.altitude+2,26)}
 if(s.power.double>0&&Math.floor(s.time*16)!==Math.floor((s.time-dt)*16)){
  let b=bits[bitCursor++%particleCount()];b.o.position.set(s.x+.61*cos(s.time*17),s.y+.76+liftHeight(),.195);
  b.dx=.22;b.dy=3.13;b.dz=2;b.life=.53;b.o.visible=true;b.o.material=paint(0xcc7eff)
 }
 const stage=grade(courseTime(s.time));
 s.grade=stage;
 const zone=cityZone(s.d);
 if(zone!==s.zone){s.zone=zone;s.zoneTime=s.d<1080?1.46:0}
 if(s.d>7&&s.d<9&&!s.tip&&!s.power.turbo)notice('Salta o cambia de carril',1.44);
 let rd=routeOffset(s.d);
 if(rd>=-36&&rd< -36+travel)notice('Rampa a la derecha   ↗',1.54);
 moveRunner(s,dt);
 if(typeof stepPursuit==='function')stepPursuit(s,dt);
 stepBike(s,dt);
 layout();
 for(let a of items){
  if(a.used)continue;
  let z=actualDistance(a,s.d)-s.d,dx=abs(s.x-a.x);
  if(a.hazard){
   if(a.key==='hole'){
    if(z<=0&&!a.crossed)hitHole(a);
    if(z>0&&z<23&&!a.warned&&s.pitIndex===2){a.warned=true;notice('Bache  ·  Salta o esquívalo',1.15)}
    continue
   }
   const half=a.key==='car'?2.121:a.key==='moto'?1.28:a.key==='gate'?.489:.788;
   if(z< -half&&a.clearing&&!a.crossed&&!a.row?.hit){
    a.crossed=true;raceGoal('clear',a.key)
   }
   if(abs(z)>half||dx>(a.key==='moto'?.86:1.125)+s.grade*.047)continue;
   // Comparar el pie con el apoyo del obstáculo, incluso al cruzar de ruta.
   const foot=s.altitude-rampFloor(a.x,s.d);
   if(a.key==='gate'&&s.slide>0&&foot<.25){if(z<=0&&dx<.99)a.clearing=true;continue}
   const top=jumpable.includes(a.key)?lowTop[a.key]+s.grade*.012:a.key==='gate'?3.36:3.3;
   if(foot>top){if(z<=0&&dx<.99&&!s.power.turbo)a.clearing=true;continue}
   crash(a);if(mode==='hit')break
  }else{
   if(a.key==='coin'&&s.power.magnet>0&&z<magnetRange()&&z>-.88)a.pull=clamp(a.pull+dt*4.54);
   if(a.pull>=1||abs(z)<1.08&&(a.pull>0||dx<.984&&abs(s.altitude+.94-rampFloor(a.x,a.d)-a.h)<1.49)){
    a.used=true;reward(a.key,a)
   }
  }
 }
 if(mode==='run'){creditRows(s);updateProgress()}
 for(let j=items.length-1;j>=0;j--){
  let a=items[j];if(a.used||a.d<s.d-9){retire(a);items.splice(j,1)}
 }
 for(let j=branches.length-1;j>=0;j--)if(branches[j].d+routeLen<s.d-11){dropRoute(branches[j]);branches.splice(j,1)}
 updateBits(dt)
}
function liftHeight(){return run.floor}
// Las monedas conservan volumen y textura. En móvil se dibujan los cantos
// y ambas caras en tres llamadas, sea cual sea el número de monedas visibles.
const coinParts=[],coinMatrix=new T.Matrix4(),coinCapacity=64;
function submitCoin(model,index){
 if(!coinParts.length){
  for(const piece of model.children){
   piece.updateMatrix();
   const instances=new T.InstancedMesh(piece.geometry,piece.material,coinCapacity);
   instances.instanceMatrix.setUsage(T.DynamicDrawUsage);
   instances.frustumCulled=false;instances.receiveShadow=true;
   track.add(instances);
   coinParts.push({instances,local:piece.matrix.clone()})
  }
 }
 model.visible=false;model.updateMatrix();
 for(const p of coinParts)p.instances.setMatrixAt(index,coinMatrix.multiplyMatrices(model.matrix,p.local))
}
function showTrack(t){
 const s=run,d=s.d,h=liftHeight(),turbo=s.power.turbo>0;
 const detail=mobileDevice?runnerDetail[prefs.quality]:null;
 if(detail)motes.geometry.setDrawRange(0,detail.dust);
 const visibility=travelSpeed(s)*1.47;
 let coinCount=0;
 updateCity(d,t,prefs.quality);chase(0,s);
 for(let b of branches)placeRamp(b);
 for(let a of items){
  let {o,key,x}=a,z=a.d-d;
  const range=detail?(key==='coin'?detail.coins:detail.objects):(prefs.quality===0?64:92);
  o.visible=z<max(range,a.hazard?visibility:0)&&z>(s.loss>0?4.7:key==='gate'?-.54:-3.41);if(!o.visible)continue;
  if(a.hazard){
   const u=actualDistance(a,d);
   const base=rampFloor(x,u);
   place(o,u,x,base+(base>0?.048:0));
   if(key==='hole'){
    o.rotation.set(Math.atan(slope(u)),0,0);
    o.matrixAutoUpdate=false;
    o.matrix.set(1,0,-direction(u),center(u)+x,0,1,-slope(u),levelAt(u),0,0,1,origin-u,0,0,0,1);o.matrixWorldNeedsUpdate=true
   }else if(base)o.rotation.x=roadPitch(x,u);
   if(typeof animateDriver==='function')animateDriver(a,t);
   if(a.moving){o.rotation.z+=sin(t*13+a.d)*.018;a.headlights.scale.y=1+.021*sin(t*9+a.d)}
  }
  else{
   o.position.set(mix(center(a.d)+x,s.x,a.pull),mix(levelAt(a.d)+a.h+.111*sin(t*4+a.d)+rampFloor(x,a.d),h+1.11+s.y,a.pull),mix(-z,0,a.pull));
   o.rotation.y=key==='coin'?sin(t*3.66+a.d*.31)*.72:key==='bike'?.24*sin(t*2):sin(t*2)*.45;
   if(detail&&key==='coin'&&coinCount<coinCapacity)submitCoin(o,coinCount++)
  }
 }
 for(const p of coinParts){
  p.instances.count=coinCount;p.instances.visible=coinCount>0;
  if(coinCount)p.instances.instanceMatrix.needsUpdate=true
 }
 const {root,pose}=actors[selected],win=s.newBest?ease(clamp((s.loss-.47)*3)):0,lost=clamp(s.loss*2.74)*(1-win);
 const lean=s.bank;
 root.position.set(s.x,s.y+h,0);root.rotation.y=PI-Math.atan(direction(d))-.14*lean+.92*lost+win*(PI+.04);
 pose(t,strideAngle(s),{magnet:s.power.magnet,air:clamp(s.y*2.5),lean,land:sin(PI*s.land/.197),fall:clamp(-s.vy*.14)*clamp(s.y*3),slide:s.duck,pick:s.pick*6,stun:s.stun*2.6+sin(lost*PI),turbo:+turbo,start:clamp(1-s.time),loss:lost,win});
 avatarShade.position.set(s.x,h+.093,0);avatarShade.rotation.set(-PI/2+roadPitch(s.x,d),-Math.atan((rampFloor(s.x+.13,d)-rampFloor(s.x-.13,d))/.26),0);
 shell.visible=s.power.shield>0||turbo;shell.position.set(s.x,1.22+h+s.y,0);shell.scale.set(1.06,1.42,1.03);
 shell.material.uniforms.tint.value.set(turbo?0x8dff39:0x22dfff);
 trails.forEach((o,j)=>{o.visible=(turbo||s.d>1500)&&(!detail||j<detail.lines);if(o.visible){
  let z=(t*35+j*2.74)%14-8;o.position.set((j%2?1:-1)*(3.2+sin(j)+.22*z)+s.camX*.6,1.18+(j%7)*.738,z);o.rotation.y=-direction(d)
 }});
 showBike(s,t)
}
