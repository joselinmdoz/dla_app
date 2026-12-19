'use strict';
// Nueva Gerona · el canal, mármol, pinares y la franja de arena negra.
c6Kit('pinar',(g,k)=>{
 const r=seed(k*5711+621);
 for(let i=0;i<8;i++){
  const x=(i%4-1.5)*2.89+r(),z=-Math.floor(i/4)*4.339-r()*2,h=3.191+r()*5.1;
  rod(g,0x78402d,[x,.078,z],[x,h,z],.226,.08,7);
  for(let j=0;j<4;j++){
   const y=h*(.39+j*.164),w=h*(.257-j*.036);
   const offset=j*1.23+i*.47;
   mesh(g,grid(12,2,(u,t,m,n)=>{
    const a=u*TAU+offset,branch=m%2?.74:1.1;
    const radius=w*[branch,.664,.018][n]*(1+.122*cos(a*3+i));
    const lift=h*(.021*sin(4*a+i)+.048*(m%2))*(1-t);
    return [x+radius*sin(a),y+lift+h*.313*t,z+radius*cos(a)]
   }),[0x125741,0x0c7648,0x1f8a46,0x3e9c38][j])
  }
 }
 c6Fence(g,.817,1.307)
},2,8.84,3);
c6Kit('negra',null,7);
c6Kit('faro',(g,k)=>{
 cyl(g,0x9e8279,0,.542,0,2.28,3.369,.984,12);
 for(let j=0;j<5;j++){
  const w=2.173-.189*j;
  cyl(g,j%2?0xd5322a:ivory,0,2.083+j*2.13,0,w-.189,w,2.134,15);
  if(j%2===0)box(g,0x25384a,0,2.087+j*2.13,w-.047,.487,.985,.124)
 }
 cyl(g,0x3e3340,0,11.74,0,1.879,1.784,.316,14);
 cyl(g,0xffdb5c,0,12.673,0,1.235,1.238,1.617,12);
 for(let i=0;i<8;i++){
  const a=i*PI/4;
  rod(g,0x263942,[1.764*sin(a),11.84,1.764*cos(a)],[1.764*sin(a),12.659,1.764*cos(a)],.037,.037,5);
  rod(g,0x263942,[1.764*sin(a),12.653,1.764*cos(a)],[1.764*sin(a+PI/4),12.653,1.764*cos(a+PI/4)],.054,.054,5);
  rod(g,0x3f454c,[1.233*sin(a),11.832,1.233*cos(a)],[1.233*sin(a),13.528,1.233*cos(a)],.083)
 }
 cyl(g,0xca3021,0,14.072,0,.196,1.857,1.326,12);
 cyl(g,0x172c3c,0,15.178,0,.051,.088,1.179,8)
},2,10.121,1);
function c6Pesquero(q,s,k){
 const boat=c6Object(q.g,'pesca',k%3,(g,j)=>{
  const c=[0xf54733,0x0e8ba8,0xf6b520][j];
  loft(g,c,[[-.381,.37,1.977],[.363,.936,2.798],[.787,1.037,3.484],[.799,.035,.124]],16,.797);
  loft(g,trim,[[.519,.994,3.096],[.664,1.037,3.333]],16,.797);
  box(g,ivory,0,1.359,-.72,1.47,1.178,2.09);
  box(g,0x224b63,0,1.559,-.72,1.544,.636,2.127);
  box(g,c,0,2.059,-.729,1.908,.224,2.558);
  rod(g,wood,[0,2,-1.627],[0,3.936,-1.627],.056);
  for(let t of sides){
   rod(g,trim,[t*.859,.671,-2.069],[0,3.826,-1.627],.029);
   for(let i=0;i<8;i++){
    const a=i*PI/4,b=a+PI/4;
    rod(g,i%2?ivory:0xf1351c,[t*.861,1.205+.255*sin(a),-1.406+.255*cos(a)],[t*.861,1.205+.255*sin(b),-1.406+.255*cos(b)],.068,.068,5)
   }
   cyl(g,0x232437,t*1.019,.75,0,.357,.357,.197,10).rotation.z=PI/2;
   cyl(g,0x555360,t*1.127,.751,0,.174,.174,.044,10).rotation.z=PI/2
  }
  cubDriver(group(g,0,.822,1.544),true,0x4287c4,0xae602f)
 },s*(10.949+k%3*1.374),0,-.44,-s*.73,1.239);
 q.vessels.push(boat);
 c6Event(q,boat,(o,p,d)=>{o.position.z=3.79-7.38*clamp(d/73);o.rotation.x=.066*cos(2*p)},74)
}
c6Kit('gerona',(g,k)=>{
 const c=[0xffd673,0x88cacc,0xf4746c,0x8fcc8c][k];
 box(g,c,0,2.136,-3.41,12.076,5.082,6.87);
 for(let j=-2;j<=2;j++){
  const x=j*2.31;
  c6Window(g,x,1.985,.147,1.704,2.777,blue,j===0);
  c6Post(g,x,.151,1.346,3.542,trim,.151)
 }
 box(g,trim,0,3.793,.882,12.258,.25,2.554);
 for(let s of sides)box(g,0xb34834,0,4.584,-2.326+2.182*s,12.229,.231,4.742).rotation.x=.308*s;
 box(g,0x91462a,0,5.323,-2.326,12.299,.283,.268)
},0,8.73);
c6Map(15,[
 ['Nueva Gerona','gerona','muelle','marmol','faro',-1],
 ['Río Las Casas','muelle','gerona','marmol'],
 ['Sierra de Casas','pinar','parque','marmol'],
 ['Playa Bibijagua','negra','pinar','marmol'],
 ['Isla de Pinos','pinar','naranja','loma'],
 ['Embarcadero de pesca','mar','balneario',null,'faro',1],
 ['Arrecifes del sur','playa','muelle'],
 ['Punta Francés','parque','playa','loma']
],(q,j,s,k,r,rot,name)=>{
 if((name==='muelle'||name==='mar')&&j%2===1)c6Pesquero(q,s,k);
 if(name==='negra'||name==='playa'){
  q.fronds.push(palm(q.g,s*7.42,3.36,1.031+r()*.456,rot));
  if(j%3===0)c6Object(q.g,'sombrilla',k%3,c6Sombrilla,s*7.23,.009,-1.13,rot);
  if(j%4===1)c6Flamencos(q,s,k)
 }
});
