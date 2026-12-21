'use strict';
const laneW=2.88;
// Amplitudes y frecuencias longitudinales, ajustadas para mantener las tres vías a la vista.
const relief=[
 [8,.029,4,.038,2.95,.026,.94,.041],[12,.018,3,.042,2.14,.034,1.02,.05],
 [7,.022,6,.034,1.28,.031,.67,.054],[8,.032,4,.04,3.28,.03,.77,.047],
 [11,.016,3,.024,.47,.028,.65,.039],[9,.03,3,.045,1.66,.043,.72,.056],
 [6,.027,5,.032,.84,.029,.67,.041],[12,.021,3,.032,1.18,.026,.68,.038],
 [9,.026,4,.044,3.66,.029,1.27,.054],[7,.032,6,.024,2.14,.033,.91,.043],
 [10,.023,5,.037,3.7,.033,1.23,.046],[7,.03,6,.034,1.19,.03,.71,.051]
];
function bend(d){
 const map=run.area;
 if(map>=4){const a=relief[map-4];return a[0]*sin(d*a[1])+a[2]*sin(d*a[3]+map)}
 if(map===1)return 8.28*sin(d*.0314)+3.887*sin(d*.041);
 if(map===2)return 7.452*sin(d*.019)+5.26*sin(d*.046);
 if(map===3)return 5.688*sin(d*.016)+5.117*sin(d*.032);
 return 10.86*sin(d*.022)+5.1*sin(d*.037-.53)
}
function hill(d){
 if(run.area>=4){const a=relief[run.area-4];return a[4]*sin(d*a[5]+run.area)+a[6]*cos(d*a[7])}
 if(run.area===1)return 1.42*sin(d*.033+.83)+.59*sin(d*.06);
 if(run.area===2)return 1.417*sin(d*.056)+.477*cos(d*.081);
 if(run.area===3)return 4.9*sin(d*.035+1.77)+1.42*sin(d*.052);
 return 1.174*sin(d*.041-.61)+.81*sin(d*.029)
}
const direction=d=>(bend(d+.25)-bend(d-.25))*2;
const slope=d=>(hill(d+.25)-hill(d-.25))*2;
const oceanLevels=[-2.94,-3.05,-2.9,-7.64,...relief.map(a=>-(a[4]+a[6]+.98))];
const waterY=()=>oceanLevels[run.area];
let origin=0;
function center(d){return bend(d)-bend(origin)}
const levelAt=d=>hill(d)-hill(origin);
function place(o,d,x=0,y=0){
 o.position.set(center(d)+x,levelAt(d)+y,origin-d);
 o.rotation.set(Math.atan(slope(d)),-Math.atan(direction(d)),0,'YXZ')
}
const roadMesh=mesh(track,cutRoad(),new T.MeshPhongMaterial({vertexColors:true,map:roadMap,specular:0x0b0a0c}));
roadMesh.frustumCulled=false;roadMesh.castShadow=false;
function ground(d){
 origin=d;
 roadProfile(d);
 ocean.position.y=waterY()-hill(d);seaMat.uniforms.shift.value=d;seaMat.uniforms.coast.value=-bend(d)
}
function kiosk(g,id){
 let c=accents[id%5];
 for(let j of sides)rod(g,wood,[1.366*j,0,0],[1.366*j,3,0],.069);
 box(g,wood,0,.55,0,2.86,1.121,1.38);
 for(let j=-5;j<=5;j++){
  box(g,j%2?ivory:c,j*.314,2.562,.2,.314,.195,2.697).rotation.x=.265;
  box(g,j%2?ivory:c,j*.314,2.135,1.498,.314,.366,.142);
  for(let i=-1;i<=1;i++)ball(g,[0xff5539,0xfec61b,0x7ad72a][i+1],j*.242,1.172,i*.34,.197,.198,.18,6)
 }
 batch(g)
}
const segments=new Map();
function detail(g,near){
 // Los lotes pequeños quedan fuera de la pasada de sombra distante.
 g.traverse(o=>{if(o.isMesh){
  if(!o.userData.lod)o.userData.lod={casts:o.castShadow};
  o.castShadow=near&&o.userData.lod.casts;
  if(o.name==='fronds')return;
  if(o.geometry.attributes.position.count<350&&o.parent!==g)o.visible=near||o.material===batchMat
 }})
}
function updateCity(d,t,quality){
 switchDistrict(run.area);
 ground(d);
 roadMesh.material.map=roadMap;
 roadMesh.material.color.set([0xfffdfa,0xffe5c5,0xeacfc0,0xffe3d0,0xffe7bc,0xfff7d7,0xffeae5,0xf1efef,0xfeeee4,0xffedd6,0xffeff1,0xffe5bd,0xffe4ce,0xffeace,0xffedd2,0xfffce2][run.area]);
 let n=Math.floor(d/12),ahead=mobileDevice?[5,6,8][quality]:quality===0?6:quality===1?8:10;
 for(let [i,q] of segments)if(i<n-1||i>n+ahead){track.remove(q.g);segments.delete(i)}
 for(let i=n-1;i<=n+ahead;i++){
  if(!segments.has(i))segments.set(i,loadDistrict(i));
  let {g,fronds,walkers,cars,vessels}=segments.get(i);
  let close=i<=n+(quality===2?4:3);
  if(g.userData.close!==close){detail(g,close);g.userData.close=close}
  walkers.forEach(o=>o.visible=close);
  place(g,i*12);g.scale.z=sqrt(1+direction(i*12)**2+slope(i*12)**2);
  fronds.forEach((o,j)=>o.getObjectByName('fronds').rotation.z=.071*sin(t*1.88+i+j));
  walkers.forEach((o,j)=>{o.position.z=sin(t*.67+i)*2.04-.65;o.position.y=.164+.053*abs(sin(t*6.67+i));o.rotation.y=1.57-1.53*clamp(cos(t*.67+i)*6,-1,1);for(let c of o.children)if(c.name==="step")c.rotation.x=.47*sin(t*6.67+i)*Math.sign(c.position.x)});
  cars.forEach(o=>{
   // Solo avanzan en el sentido del morro. El tramo libre termina antes de las palmeras.
   o.position.z=-1.22+Math.sign(o.position.x)*(1.599-3.198*clamp((d-i*12+46)/58));
   animateVehicle(o,t,abs(i*12-d),true)
  });

 }
 if(run.area!==0){
  sky.material.uniforms.offset.value=.051*direction(d)+.00079*bend(d);
  cubAtmosphere(d,n,ahead);
  if(run.area===1&&typeof animateTrinidad==='function')animateTrinidad(d,t,quality);
  if(run.area===2&&typeof animateCamaguey==='function')animateCamaguey(d,t,quality);
  if(run.area===3&&typeof animateSantiago==='function')animateSantiago(d,t,quality);
  if(run.area>=4)animateCuba(d,t,quality,run.area)
 }
 if(run.area===0&&typeof animateHabana==='function')animateHabana(d,t,quality);
 // El mar permanece horizontal aunque los módulos de carretera tengan peralte.
 // Se calcula la flotación después de animar la posición local de cada barco.
 for(const [i,{g,vessels}] of segments)if(vessels.length){
  const pitch=g.rotation.x,dy=ocean.position.y-g.position.y-.054+.127*sin(t+i);
  for(const o of vessels){
   o.position.y=(dy+o.position.z*g.scale.z*sin(pitch))/cos(pitch);
   o.rotation.set(-pitch,o.rotation.y,.081*sin(t*1.36+i),'XYZ')
  }
 }
}
function chase(dt,state){
 let aspect=camera.aspect;
 camera.fov=clamp(59+max(0,1.14-aspect)*36+state.power.turbo/duration('turbo')*4,57,91);
 const ride=state.ride?.camera||0;
 camera.position.set(center(origin-7.36)+state.camX*.58,5.04+.31*ride+state.camY*.28+levelAt(origin-6.1),7.36+.85*ride);
 camera.lookAt(center(origin+9.2)+state.camX*.38,1.122+state.camY*.17+levelAt(origin+9),-9.2);
 camera.updateProjectionMatrix();setSky(.5+Math.atan(camera.getWorldDirection(v()).y)/(camera.fov*PI/180),1);
}

