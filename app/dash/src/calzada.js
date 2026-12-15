'use strict';
// Los baches comparten las coordenadas de la carretera. Las muestras próximas
// están ancladas a la calle para que el borde no se mueva bajo los pies.
const rowsRoad=240,colsRoad=48,strip=colsRoad+1;
const roadOffset=j=>j<=192?j/3-16:48+2*(j-192);
function cutRoad(){
 const g=grid(colsRoad,rowsRoad,(u,w,i,j)=>[(u-.5)*9.38,0,-roadOffset(j)],(u,w,i,j)=>[u,(roadOffset(j)+16)/10]);
 g.setAttribute('color',new T.BufferAttribute(new Float32Array(g.attributes.position.array.length).fill(1),3));
 return g
}
const depths=[.195,.265,.184,.229,.21,.28],edgeAngles=[.07,.81,1.43,.23,1.94,2.37];
const pitDims=i=>[.89+.09*(i%3),1.14+.129*((i+2)%3)];
function pitRadius(i,a){return .927+.082*sin(3*a+edgeAngles[i])+.066*sin(7*a-i)+.043*sin(11*a+i)}
const poolWater=new T.MeshPhongMaterial({color:0x2c92a5,shininess:64,specular:0xc8ffff,emissive:0x062f41,side:T.DoubleSide});
function brokenStreet(g,i){
 const [w,l]=pitDims(i),wet=i%2===1,r=seed(i*331+405);
 const pt=(a,f,y)=>[w*pitRadius(i,a)*cos(a)*f,y,-l*pitRadius(i,a)*sin(a)*f];
 // Grietas, fragmentos sueltos y una lámina de agua encajada dentro del hueco.
 for(let n=0;n<13;n++){
  const a=n/13*TAU,sz=.032+r()*.065;
  const s=pt(a,1.114+r()*.169,.019);
  ball(g,n%3?0x615750:0xb0896a,...s,sz*1.19,.016+r()*.035,sz,6).rotation.y=r()*PI;
  if(n%2===0)line(g,0x422f2a,[pt(a,1.08,.026),pt(a+.094,1.21,.019),pt(a-.032,1.314,.019),pt(a+.065,1.468,.019)],.014,5,3)
 }
 if(wet){
  const water=mesh(g,grid(40,1,(u,t)=>pt(u*TAU,.855*(1-t),-.052)),poolWater);water.castShadow=false;
  for(let j=0;j<5;j++){
   const x=(r()-.5)*.712,z=(j-2)*.245;
   line(g,j%2?0xaee7e4:0x88cede,[[x-.14,-.042,z],[x,-.042,z-.019],[x+.17,-.042,z+.008]],.019,4,4)
  }
 }else{
  for(let j=0;j<15;j++)ball(g,j%2?0x4b372e:0x725340,...pt(j*2.7,.54*r(),-depths[i]+.017),.058,.031,.084,6)
 }
 const clods=batch(g);if(clods)clods.castShadow=false
}
function roadProfile(d){
 const {position:p,color:c,normal:n}=roadMesh.geometry.attributes;
 const snap=Math.floor(d*3)/3,offset=snap-d;
 // Un cambio de origen se absorbe con la matriz, sin regenerar la malla entre muestras.
 if(roadMesh.userData.at!==snap||roadMesh.userData.run!==run){
  roadMesh.userData.at=snap;roadMesh.userData.run=run;
  c.array.fill(1);
  const craters=items.filter(a=>a.key==='hole'&&a.d>=d-9&&a.d<d+49);
  for(let j=0;j<=rowsRoad;j++){
   const at=snap+roadOffset(j),x=bend(at)-bend(snap),y=hill(at)-hill(snap);
   const pit=craters.find(a=>abs(a.d-at)<2.3);
   const offset=j*strip,ny=slope(at);
   for(let i=0;i<=colsRoad;i++){
    const k=i+offset,u=9.38*(i/colsRoad-.5);
    let z=y;
    if(pit&&abs(u-pit.x)<1.68){
     const rx=(u-pit.x)/pit.w,rz=(at-pit.d)/pit.l;
     const f=sqrt(rx*rx+rz*rz)/pitRadius(pit.id,Math.atan2(rz,rx));
     if(f<1.25){
      const ledge=clamp(1-abs(f-1.07)*9),h=1-ease(clamp((f-.61)/.435));
      z+=.049*ledge-depths[pit.id]*h;
      const a=.095+.36*clamp(f-.37)+.075*sin(i*187+j*202)+.69*ledge;
      if(f<1.075)c.setXYZ(k,a,a*.73,a*.53)
      else c.setXYZ(k,mix(.52,1,(f-1.075)/.175),mix(.45,1,(f-1.075)/.175),mix(.38,1,(f-1.075)/.175))
     }
    }
    p.setXYZ(k,x+u,z,snap-at);n.setXYZ(k,0,1,ny)
   }
   if(pit&&j>1)for(let k=offset+1;k<offset+colsRoad;k++)n.setXYZ(k,(p.getY(k-1)-p.getY(k+1))*2.55,1,(p.getY(k)-p.getY(k-strip))*3)
  }
  c.needsUpdate=n.needsUpdate=p.needsUpdate=true;
  roadMesh.material.map.offset.y=((snap-16)/10)%1
 }
 roadMesh.position.set(center(snap),levelAt(snap),-offset)
}
function hitHole(a){
 const s=run;
 if(a.crossed)return;
 a.crossed=true;
 if(abs(s.x-a.x)>a.w+.04)return;
 if(s.y>.19||s.power.turbo>0){
  if(s.y>.19)raceGoal('clear','hole');
  return
 }
 if(a.row)a.row.hit=true;
 s.chain=s.streak=0;s.brake=1.65;s.stun=.383;
 raceGoal('hole',a.wet);stumble(s,a);sound.cue(a.wet?'splash':'hole');
 const n=a.wet?21:10;
 pop(s.x,.14,n);
 for(let j=0;j<n;j++){
  const b=bits[(bitCursor-1-j)%particleCount()];
  b.o.material=paint(a.wet?[0x58cdf6,0xafffff,0x258dd8][j%3]:[0xba916d,0x674934][j%2]);
  b.dy=1.26+(j%5)*1.1;b.dz+=2;b.dx=(j%2?1:-1)*(1+(j%4)*.58)
 }
 notice(a.wet?'¡Ese charco tenía fondo!':'¡Cuidado con los baches!',1.37)
}
// Las cajas se contabilizan al recogerlas y se liquidan fuera de la carrera.
function openMystery(s){
 s.boxes++;notice('Caja a salvo  ·  '+s.boxes+' en esta carrera')
}
