'use strict';
const boss=makeJefa(scene,false),bossShade=contact(track,0,0,1.73,1.19);
const prank=group(track),parcel=group(prank),sparkles=[];
const reelSeen=new Set();
let reel=0;
function smoothAt(t,a,b){return ease(clamp((t-a)/(b-a)))}
function resetPursuit(s){
 s.pursuit={gap:6.8,x:0,step:2.2,elapsed:99,count:0,hold:0,side:1,reach:0,close:false};
 boss.root.visible=bossShade.visible=prank.visible=false
}
// Un roce lateral o un salto por poco fallido admite recuperación. Los golpes frontales deciden la carrera.
function canStumble(s,a){
 if(s.pursuit.close||(!s.ride&&s.pursuit.gap<4.6))return false;
 const edge=abs(s.x-a.x)>(a.key==='moto'?.61:.82)+s.grade*.036;
 return edge||jumpable.includes(a.key)&&s.y>.37||a.key==='gate'&&s.slide>0&&s.y<.61
}
function stumble(s){
 const q=s.pursuit;
 q.elapsed=0;q.count++;q.hold=1.56;q.side=s.x>.41?-1:s.x<-.41?1:q.count%2?1:-1;
 q.close=true;sound.cue('alert');
 notice(q.count%2?'¡La Jefa te pisa los talones!':'¡Otra vez La Jefa!',1.67)
}
function stepPursuit(s,dt){
 const q=s.pursuit;
 q.step+=dt*(14.1+.172*baseSpeed(s.time)+(q.elapsed<.67?4:0));q.elapsed+=dt;
 if(q.hold>0){q.hold-=dt;q.gap=max(1.24,q.gap-10.32*dt)}
 else {
  const target=s.power.bike>0?3.71:6.8;
  q.gap+=clamp(target-q.gap,-4*dt,dt*(s.power.turbo>0?4.86:1.53))
 }
 if(s.x*q.side>1.79)q.side=-q.side;
 const align=clamp(s.x+q.side*(1.039+.142*q.gap),-3.39,3.39);
 q.x+=clamp(align-q.x,-13.06*dt,13.06*dt);
 q.reach=(.61+.39*sin(q.elapsed*9.64))*clamp((2.41-q.gap)/.91);
 if(q.close&&q.hold<=0&&q.gap>=(s.power.bike>0?3.68:4.6)){q.close=false;notice('¡La despistaste!',1.26);sound.cue('away')}
}
function setStageCamera(x,y,z,tx,ty,tz,fov){
 camera.position.set(x,y,z);camera.fov=fov;camera.lookAt(tx,ty,tz);camera.updateProjectionMatrix();
 setSky(.5+Math.atan(camera.getWorldDirection(v()).y)/(camera.fov*PI/180),1)
}
function footShadow(shadow,p,d){
 shadow.visible=true;shadow.position.copy(p);shadow.position.y+=.059;
 shadow.rotation.x=-PI/2+Math.atan(slope(d))
}
function showPursuit(t){
 const s=run,q=s.pursuit,p=boss.root,d=s.d;
 if(s.loss>0){showCapture(t);return}
 // Al arrancar, un breve pase por detrás del corredor, también al
 // omitir la travesura. La cámara y el alcance siguen el hueco real.
 const entrada=bruja92.activa?1-smoothAt(s.time,1.22,3.21):0;
 const weight=1-smoothAt(q.gap,3.7,6.7);
 if(weight<=0&&!entrada){
  bossShade.visible=p.visible=false;return
 }
 // Cámara detrás del dúo. La Jefa corre hacia el hombro que mira al interior de la calle.
 const x=bruja92.activa?bruja92.costado(s,entrada):q.x;
 const gap=bruja92.activa?bruja92.distancia(q.gap,s.ride,entrada,t,x-s.x):q.gap;
 const u=d-gap,dir=direction(u),floor=rampFloor(x,u);
 p.visible=true;p.position.set(center(u)+x,levelAt(u)+floor,gap);
 const lean=clamp((s.x-x)*.6,-1,1);
 const close=1-smoothAt(gap,1.38,2.68);
 const pull=lean*(.25+.29*q.reach);
 p.rotation.set(-roadPitch(x,u),PI-Math.atan(dir)-pull,.03*lean*close,'YXZ');
 boss.pose(t,q.step,{run:1,sprint:clamp(1.4-q.elapsed+.19*close),reach:q.reach,turn:-lean*(.305+.127*close),stern:.85,tilt:lean*.67,behind:true,deferArms:bruja92.activa});
 // La mirada anticipa el intento, el pecho y la visera lo siguen.
 boss.head.rotation.y-=lean*.11*close;
 boss.head.rotation.x+=.037*close*sin(q.step-.68);
 if(bruja92.activa)bruja92.carrera(t,s,lean);
 footShadow(bossShade,p.position,u);
 if(!weight)return;
 const cam=camera.position;
 setStageCamera(cam.x,cam.y+weight*.74,cam.z+weight*1.49,center(d+9.2)+s.camX*.38,1.122+s.camY*.17+levelAt(d+9),-9.2,camera.fov)
}
function resetFaces(){
 boss.root.rotation.set(0,0,0);
 for(const a of actors){
  const hat=a.parts.head.getObjectByName('gorra');
  if(hat){hat.position.y=a===actors[1]?.601:.526;hat.rotation.set(-.032,0,0)}
 }

 const head=actors[0].parts.head;
 head.userData.moods.forEach((o,i)=>o.visible=i===0);
 head.userData.ear.rotation.z=-.277;
 for(const eye of actors[0].parts.eyes)eye.brow.rotation.z=0
}
// El gesto se mide por el reloj de la derrota y no por la frecuencia
// de refresco. La mirada precede al doble asentimiento de los dos amigos.
function catchPose(a,sec,turn){
 const {head,eyes,arms}=a.parts;
 const surprise=smoothAt(sec,.615,1.003)*(1-smoothAt(sec,1.355,1.693));
 const shy=smoothAt(sec,1.358,1.784),reply=bell((sec-1.808)/.098,0)+.78*bell((sec-2.107)/.102,0);
 const sheepish=smoothAt(sec,2.18,2.504);
 const up=surprise*.44+shy*.8;
 // El borde del sombrero se aparta de la pinza. No se mueve la pluma
 // después de resolver el punto de contacto.
 const hat=head.costumeHat||head.getObjectByName('gorra');
 if(hat){
  const tilt=smoothAt(sec,.51,1.04);
  hat.rotation.z=tilt*(selected?.233+.028*surprise+.01*reply:.057);
  hat.rotation.x=-.032-(selected?.051:.014)*tilt;
  hat.position.y=(selected?.601:.526)+(selected?.067:.009)*tilt
 }
 head.rotation.y+=.247*turn-.193*shy+.049*sheepish;
 head.rotation.x=mix(head.rotation.x,-.144*surprise+.049*shy+.138*reply-.111*sheepish,turn);
 head.rotation.z+=(selected?.091:.11)*turn-.082*shy+.104*sheepish;
 const pinch=clamp(1.35*bell((sec-1.531)/.054,0)+.31*reply);
 for(const [i,e] of eyes.entries()){
  e.gaze.rotation.y+=.126*turn-.139*shy+.128*sheepish;
  e.gaze.rotation.x+=.109*shy-.139*surprise-.225*sheepish;
  if(turn>.9){
   e.visible=pinch<.748;e.lid.visible=!e.visible;
   e.scale.y=1+.076*surprise-.023*shy;e.open(clamp(1-.061*shy-pinch))
  }
  if(e.brow){
   e.brow.position.y+=.026*surprise+.009*shy+(i?-.004:.014)*sheepish;
   e.brow.rotation.z=(i===0?1:-1)*(.213*shy-.106*sheepish)
  }
 }
 for(const arm of arms){
  const {s,u,f,palm}=arm;
  u.rotation.z+=s*surprise*(selected?.412:.351);
  u.rotation.x-=.309*surprise+.096*shy;
  if(selected)f.rotation.z+=s*(.204*up+.127*reply);
  else if(palm)palm.rotation.y+=s*.139*shy
 }
 if(selected){
  const jaw=head.getObjectByName('jaw');jaw.scale.y=.86+.682*surprise-.362*shy+.212*sheepish
 }else{
  head.userData.ear.rotation.z=-.277+.123*turn;
  head.userData.moods.forEach((o,i)=>o.visible=i===(sec<.636?0:sec<1.533?1:2))
 }
}

// El corredor frena y se planta; sin salto brusco entre la última
// zancada y la postura de reposo. Solo durante esos décimos se muestrean
// las dos poses. Se reutiliza el pequeño conjunto de transformaciones.
const stopFrames=new WeakMap();
function settleHero(hero,t,s,settled,approach,sec){
 const stride=strideAngle(s);
 if(settled<1)hero.pose(t,stride,{loss:(1-settled)*sin(clamp(sec*1.21)*PI)*.657,stun:1-approach,lean:-.213*(1-settled)});
 if(settled===0)return;
 if(settled===1){hero.pose(t,stride,{idle:true});return}
 let buffer=stopFrames.get(hero);
 if(!buffer){
  const {chest,head,arms,legs}=hero.parts;
  buffer=[chest.parent,chest,head,...arms.flatMap(r=>[r.u,r.f,r.palm]),...legs.flatMap(r=>[r.a,r.b,r.shoe])].filter(Boolean).map(o=>({o,p:v(),q:new T.Quaternion(),k:v()}));
  stopFrames.set(hero,buffer)
 }
 for(const {o,p,q,k} of buffer){p.copy(o.position);q.copy(o.quaternion);k.copy(o.scale)}
 hero.pose(t,stride,{idle:true});
 for(const {o,p,q,k} of buffer){
  o.position.lerp(p,1-settled);o.quaternion.slerp(q,1-settled);o.scale.lerp(k,1-settled)
 }
}

function reachShoulder(s,goal,strength,wrist=.453){
 if(strength<=0)return;
 const {u,f}=boss.arms.find(a=>a.s===s),arm=.369;
 const ray=u.parent.worldToLocal(goal.clone()).sub(u.position),d=clamp(ray.length(),.1,arm+wrist-.001);
 ray.normalize();
 const k=(d*d+arm*arm-wrist*wrist)/(2*d),out=v(s*.17,-1,-.836);
 out.addScaledVector(ray,-out.dot(ray)).normalize();
 const joint=ray.clone().multiplyScalar(k).addScaledVector(out,sqrt(max(0,arm*arm-k*k)));
 const down=v(0,-1,0),target=new T.Quaternion().setFromUnitVectors(down,joint.clone().normalize());
 const fore=ray.multiplyScalar(d).sub(joint).normalize().applyQuaternion(target.clone().invert());
 u.quaternion.slerp(target,strength);
 f.quaternion.slerp(new T.Quaternion().setFromUnitVectors(down,fore),strength)
}
// Resolver primero el centro de la pinza y luego los dos segmentos
// hasta la muñeca. La articulación de la mano sigue el giro de la cabeza
// sin girar también el codo ni alargar el antebrazo.
function holdHero(hero,amount,q){
 if(amount<=0)return;
 const {head}=hero.parts;
 const point=selected?head.localToWorld(v(.573,.558,.1232)):head.userData.ear.localToWorld(v(.065,.036,.0019));
 const {palm,grip,f}=boss.arms[0],{rig,tips}=grip;
 palm.visible=amount<.29;rig.visible=!palm.visible;
 const orientation=head.getWorldQuaternion(new T.Quaternion());
 const mid=rig.worldToLocal(grip.close(smoothAt(amount,.5,1),selected));
 const wristPoint=point.clone().sub(mid.applyQuaternion(orientation));
 reachShoulder(-1,wristPoint,amount,.348);
 rig.quaternion.copy(f.getWorldQuaternion(new T.Quaternion()).invert().multiply(orientation));
 const thumb=tips[1].getWorldPosition(v()),index=tips[0].getWorldPosition(v());
 q.contactSpan=thumb.distanceTo(index);
 q.contactError=thumb.lerp(index,.5).distanceTo(point)
}
const captureBeats=[[.49,'caught'],[.968,'gulp']];
function showCapture(t){
 const s=run,q=s.pursuit,hero=actors[selected],p=boss.root,sec=s.loss;
 while((q.cueCursor||0)<captureBeats.length){
  const index=q.cueCursor||0,[at,key]=captureBeats[index];
  if(sec<at)break;
  q.cueCursor=index+1;
  if(sec-at<.139)sound.cue(key)
 }
 const approach=smoothAt(sec,0,.56),turn=smoothAt(sec,.45,1.07),settled=smoothAt(sec,.69,1.15);
 const high=s.floor>.16&&abs(s.x)>1.51;
 const left=selected?.669:.551,right=selected?.627:.536;
 let base=high?Math.sign(s.x)*3.13:s.x+(s.x>1.55?-1:1)*.39;
 // Si el golpe fue en un cambio de carril, el talud puede quedar
 // entre ambos personajes. Terminan el giro en una misma superficie.
 const levelGap=abs(rampFloor(base-left,s.d)-rampFloor(base+right,s.d+.147));
 if(!high&&levelGap>.113)base=clamp(s.x,-.171,.175);
 const z=mix(min(bruja92.activa?2.83:5.45,q.gap),.613,approach)-.76*turn;
 const paso=bruja92.activa?.616*(1-approach):0;
 const hx=mix(s.x,base-left,turn),bx=mix(high?clamp(s.x+.817+paso,-3.83,3.83):s.x+.817+paso,base+right,turn);
 const support=rampFloor(hx,s.d),h=mix(s.floor,support,settled);
 for(let a of items)if(a.d-s.d<4.7||a.key==='coin')a.o.visible=false;
 // En móvil las monedas se dibujan en lotes. Evitar que una moneda
 // proyectada sobre la mano o la cara distraiga durante el primer plano.
 if(typeof coinParts!=='undefined')for(const part of coinParts)part.instances.visible=false;
 for(let o of trails)o.visible=false;
 shell.visible=false;
 hero.root.position.set(hx,s.y+support,0);hero.root.rotation.y=PI-(PI-.22)*turn;
 settleHero(hero,t,s,settled,approach,sec);
 catchPose(hero,sec,settled);
 avatarShade.position.set(hx,support+.065,0);
 p.visible=true;p.position.set(bx,rampFloor(bx,s.d-z)+levelAt(s.d-z),z);
 p.rotation.set(-roadPitch(bx,s.d-z)*(1-turn),PI+(PI-.38)*turn+.71*(1-turn)*approach,0,'YXZ');
 // Dos meneos del índice, una ceja levantada y una mirada de complicidad.
 // La pinza independiente sigue la oreja o la pluma en todo momento.
 const lecture=smoothAt(sec,.859,1.199)*(1-smoothAt(sec,2.091,2.426));
 const beat=smoothAt(sec,1.104,1.276)*(1-smoothAt(sec,1.977,2.147));
 const wag=beat*cos((sec-1.278)*TAU/.351);
 const accents=bell((sec-1.291)/.086,0)+.84*bell((sec-1.986)/.098,0);
 const soften=smoothAt(sec,1.997,2.46),glance=smoothAt(sec,2.141,2.531);
 const stern=clamp(.587+.262*lecture+.132*accents-.575*soften);
 const chuckle=soften*sin((sec-2.308)*TAU/.158)*(1-smoothAt(sec,2.484,2.716));
 const no=lecture*sin((sec-1.167)*TAU/.703);
 boss.pose(t,q.step+sec*16,{glance,lecture,accent:accents,run:1-turn,sprint:1-approach,reach:smoothAt(sec,.09,.48)*(1-settled),stern,win:.396*soften,turn:-.202*settled,look:settled,deferArms:true});
 // Cargar el peso en una cadera antes del gesto. El contacto se vuelve
 // a calcular después de la torsión del pecho para no tirar de la oreja.
 boss.chest.rotation.z+=.047*lecture+.013*chuckle;
 boss.chest.rotation.x+=.044*accents-.018*chuckle;
 if(bruja92.activa)bruja92.descenso(t,sec);
 holdHero(hero,smoothAt(turn,.346,.965),q);
 boss.head.rotation.x+=.073*accents+.027*lecture-.107*glance+.029*chuckle;
 boss.head.rotation.y+=.033*wag+.061*no+.406*glance;
 boss.head.rotation.z+=.028*wag+.043*no-.132*glance;
 const free=boss.arms[1];
 free.u.rotation.z=mix(free.u.rotation.z,.98,settled);
 free.f.rotation.z=mix(free.f.rotation.z,-1.71,settled);
 free.f.rotation.x=mix(free.f.rotation.x,-.62,settled);
 boss.warn(lecture,smoothAt(sec,.993,1.228)*(1-smoothAt(sec,2.077,2.288)),wag);
 boss.skinArms();

 footShadow(bossShade,p.position,s.d-z);
 const w=smoothAt(sec,0,.823),cam=camera.position;
 const focus=smoothAt(sec,.743,1.32);
 const encuadre=bruja92.activa&&!vertical?1:0;
 const targetY=h+1.539+focus*(vertical?.096:.391)+.013*accents+encuadre*.104;
 const cameraX=base+(vertical&&selected?-.045*focus:0);
 const emphasis=vertical?0:smoothAt(sec,1.044,1.616)*(1-smoothAt(sec,2.142,2.669));
 setStageCamera(mix(cam.x,cameraX+.057-.121*emphasis,w),mix(cam.y,1.706+h+.253*focus,w),mix(cam.z,5.726-.854*focus-.237*emphasis,w),mix(center(s.d+9.2)+s.camX*.38,cameraX,w),mix(1.12+s.camY*.17+levelAt(s.d+9),targetY,w),-9.2*(1-w),mix(camera.fov,max(39-6*focus+encuadre*(2.8+2.5*focus),2*Math.atan((1.78-(selected?.143:.343)*focus)/(camera.aspect*(5.726-.854*focus)))*180/PI),w))
}
function buildParcel(){
 if(parcel.children.length)return;
 soft(parcel,0xe49639,0,0,0,.585,.473,.491,.23);
 for(let s of sides){
  box(parcel,0x9f5523,0,-.114,s*.247,.568,.007,.004);
  box(parcel,0xffda72,0,0,s*.248,.132,.474,.005);
  box(parcel,0xfbc463,s*.293,0,0,.005,.103,.493);
  badge(parcel,0,.01,s*.253,.123).rotation.y=s<0?PI:0
 }
 // La cinta rodea las seis caras durante la voltereta.
 for(const side of sides){
  box(parcel,0xffda72,0,side*.238,0,.132,.006,.498);
  box(parcel,0xc57b29,0,side*.241,0,.58,.005,.086);
  badge(parcel,0,side*.246,0,.128).rotation.x=-side*PI/2;
  for(const offset of [-.184,.183]){
   box(parcel,0x91461c,offset,side*.24,.14,.068,.005,.009);
   box(parcel,0x91461c,offset,side*.24,.167,.068,.005,.009)
  }
 }
 batch(parcel);
 for(let i=0;i<21;i++)sparkles.push(box(prank,[gold,ivory,0xe74458,0x26dedb][i%4],0,0,0,.067,.133,.025))
}
function openRun(replay=false){
 if(!replay&&reelSeen.has(selected)){startGame();return}
 startGame(undefined,true)
}
function beginReel(){
 buildParcel();reelSeen.add(selected);reel=0;prank.visible=true;
 modeTo('intro');sound.cue('mischief')
}
function playFromReel(){
 if(mode!=='intro')return;
 prank.visible=boss.root.visible=bossShade.visible=false;modeTo('run');clockGame=remaining=0;
 lastStamp=performance.now();sound.cue('start');raceEvent('start');draw(0)
}
function skipScene(){
 if(mode==='intro')playFromReel();else if(mode==='hit')finish()
}
// La caja sigue las dos manos o los extremos de las alas hasta el
// lanzamiento. Las articulaciones se resuelven en el espacio del pecho,
// independientemente del balanceo y del ángulo de la cámara.
function carryParcel(a,t,wind,throwing){
 const grip=1-smoothAt(t,.62,.956);
 if(!grip)return;
 const {chest,arms}=a.parts,mid=v(),rot=new T.Quaternion(),angle=new T.Euler();
 const shoulder=(selected?-1.279:-.946)+.169*wind-.407*throwing;
 const elbow=(selected?-1.589:-1.69)+.112*wind-.237*throwing;
 for(const {s,u,f,palm} of arms){
  rot.setFromEuler(angle.set(shoulder,0,s*(selected?.056:.363)));
  u.quaternion.slerp(rot,grip);
  rot.invert().multiply(new T.Quaternion().setFromEuler(angle.set(elbow,0,-s*(selected?.567:.049))));
  f.quaternion.slerp(rot,grip);
  if(palm)palm.rotation.set(.076,s*.131,.058*s);
  const edge=selected?f.localToWorld(v(s*.027,-.408,-.082)):palm.localToWorld(v(0,-.064,0));
  mid.addScaledVector(edge,.5)
 }
 const contact=1-smoothAt(t,.55,.674);
 if(!contact)return;
 chest.getWorldQuaternion(rot);
 mid.add(v(0,selected?.003:.041,selected?.114:.022).applyQuaternion(rot));
 parcel.position.lerp(mid,contact);
 parcel.quaternion.slerp(rot,contact)
}
function showReel(dt){
 const prev=reel,t=reel+=dt,a=actors[selected],p=boss.root;
 for(const [at,key] of [[.57,'toss'],[1.354,'boing'],[2.23,'alert']])if(prev<at&&t>=at)sound.cue(key);
 if(t>=3.62){playFromReel();return}
 const launch=clamp((t-.55)/.814),bounce=clamp((t-1.364)/.752),spark=clamp((t-1.364)/.884);
 const shock=smoothAt(t,1.26,1.41)*(1-smoothAt(t,1.94,2.36));
 const wind=smoothAt(t,.09,.437)*(1-smoothAt(t,.447,.626)),throwing=smoothAt(t,.39,.61)*(1-smoothAt(t,.692,1.26));
 const alarm=smoothAt(t,1.366,1.644),go=smoothAt(t,2.47,3.08),dash=smoothAt(t,2.817,3.62),takeoff=smoothAt(t,2.88,3.62);
 const x=mix(selected?-.728-.137*bell((t-.707)/.217,0):-.824,0,dash),y=(selected?.081:.054)*throwing-(selected?.009:.04)*wind;
 updateCity(0,t,prefs.quality);
 for(let obj of [...items,...branches])obj.o.visible=false;
 for(let o of trails)o.visible=false;shell.visible=false;
 a.root.position.set(x,y,-1.9*dash);a.root.rotation.y=.67+.206*alarm+go*(PI-.876);
 a.pose(t,t*15,{idle:go<.17,lean:wind*.282,start:go});
 const caughtOut=smoothAt(t,2.033,2.288)*(1-smoothAt(t,2.719,3.171));
 a.parts.head.rotation.x+=-.38*throwing-.23*launch+.26*dash+.127*wind;
 if(wind)for(const {a:thigh,b,shoe} of a.parts.legs){
  thigh.rotation.x-=.303*wind;b.rotation.x+=.611*wind;shoe.rotation.x-=.308*wind
 }
 for(const eye of a.parts.eyes){
  eye.gaze.rotation.x+=.14*wind-.136*throwing-.127*caughtOut;
  eye.gaze.rotation.y+=.128*caughtOut;
  eye.brow.position.y+=.025*caughtOut
 }
 if(selected)a.parts.head.getObjectByName('jaw').scale.y+=.611*caughtOut;
 else if(caughtOut>.475)a.parts.head.userData.moods.forEach((o,i)=>o.visible=i===1);
 a.parts.head.rotation.y+=.268*(1-go);
 for(let {s,u,f} of a.parts.arms)if(go<.996){
  const weight=1-go;
  u.rotation.x=mix(u.rotation.x,-.82-.857*throwing+.246*wind,weight);
  u.rotation.z=mix(u.rotation.z,s*(selected?.082:.182),weight);
  if(selected){u.rotation.x-=.277*weight;u.rotation.y=mix(u.rotation.y,-s*.517,weight)}
  f.rotation.z=mix(f.rotation.z,-s*.388,weight);
  f.rotation.x=mix(f.rotation.x,-.861-.104*throwing,weight)
 }
 avatarShade.position.set(x,.031,-1.9*dash);
 p.visible=bossShade.visible=true;
 p.position.set(.837-.376*takeoff+(selected?.148*(1-smoothAt(t,.842,1.308)):0),0,-.441-.65*takeoff);
 p.rotation.y=-.272-.395*alarm-(PI-.667)*takeoff;
 // Seguir el vuelo del envío. El giro comienza en la mirada y termina
 // en el moño; la sorpresa queda legible de tres cuartos en pantalla estrecha.
 const trackBox=smoothAt(t,.61,1.239)*(1-smoothAt(t,1.885,2.429));
 const risita=bruja92.activa?smoothAt(t,2.543,2.86)*(1-smoothAt(t,3.13,3.45)):0;
 boss.pose(t,t*15,{run:takeoff,shock,stern:alarm*(1-shock)*(1-risita),win:.69*risita,turn:(-.369+.31*trackBox)*(1-go),look:1-trackBox,sprint:takeoff,reach:.55*takeoff});
 boss.head.rotation.x-=.131*trackBox;
 boss.head.rotation.y+=.284*trackBox;
 if(bruja92.activa)bruja92.intro(t);
 footShadow(bossShade,p.position,0);
 parcel.visible=bounce<.98;
 // Un arco hacia delante deja pasar la visera y las alas de los sombreros.
 const clear=smoothAt(t,.545,.733)*(1-smoothAt(t,.734,1.267));
 parcel.position.set(mix(selected?-.237:-.45,.576,launch)-.28*bounce+clear*(selected?.286:.313),1.26-(selected?.234:0)*(1-launch)-.13*wind+1.614*launch+sin(launch*PI)*1.161+.691*sin(bounce*PI)-2.626*bounce*bounce,.55-.462*launch+.952*bounce+(selected?.251:.201)*clear);
 parcel.rotation.set(-launch*TAU*.972-bounce*PI,.37+launch*2.761,.251*wind+.532*bounce);
 carryParcel(a,t,wind,throwing);
 for(let [i,o] of sparkles.entries()){
  const ang=i*2.4; o.visible=spark>0&&spark<1;
  o.position.set(.61+cos(ang)*spark*1.85,2.83+spark*(1.3+sin(ang)*2.45)-3.48*spark*spark,.03+spark*(i%5)*.269);
  o.rotation.set(ang+spark*10,ang,spark*14);o.scale.y=.134*(1-spark)
 }
 const close=smoothAt(t,.61,1.316)*(1-smoothAt(t,2.254,2.956));
 const wide=(vertical?max(7.45,4.364/camera.aspect):5.91)+(bruja92.activa?(vertical?1.38:1.13)*smoothAt(t,1.96,2.571)*(1-dash):0);
 setStageCamera(-.375+.827*close,.985+.93*close+3.184*dash,wide-(vertical?.847:1.127)*close+1.52*dash,(vertical?-.061:.056)+(vertical?.116:.35)*close,1.535+.75*close-.43*dash,-.18-5.73*dash,40+dash*15);
}





