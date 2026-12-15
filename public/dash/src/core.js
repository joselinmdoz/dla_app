'use strict';
const T=THREE, PI=Math.PI, TAU=2*PI, {sin,cos,abs,sqrt,min,max,pow}=Math;
const clamp=(x,a=0,b=1)=>max(a,min(x,b)), mix=(a,b,t)=>a+(b-a)*t, ease=t=>t*t*(3-2*t);
const v=(...p)=>new T.Vector3(...p), col=c=>new T.Color(c), choose=(a,r=Math.random)=>a[Math.floor(r()*a.length)];
function seed(n){return ()=>((n=Math.imul(1664525,n)+1013904223|0)>>>0)/4294967296}
function put(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
const group=(p,...q)=>put(p,new T.Group(),...q);
const mats=new Map(),geoms=new Map();
function geom(key,fn){if(!geoms.has(key))geoms.set(key,fn());return geoms.get(key)}
function paint(c){if(c.isMaterial)return c;if(!mats.has(c))mats.set(c,new T.MeshPhongMaterial({color:c,specular:0x121212,shininess:14}));return mats.get(c)}
function mesh(p,g,c,...xyz){
 const o=put(p,new T.Mesh(g,paint(c)),...xyz);o.castShadow=o.receiveShadow=true;return o
}
function box(p,c,x,y,z,w,h,d){let o=mesh(p,geom('box',()=>new T.BoxGeometry()),c,x,y,z);o.scale.set(w,h,d);return o}
function ball(p,c,x,y,z,a,b=a,d=a,n=12){
 if(mobileDevice&&n>8)n=max(8,Math.round(n*.736));let o=mesh(p,geom('s'+n,()=>new T.SphereGeometry(1,n,Math.max(5,n*.66|0))),c,x,y,z);o.scale.set(a,b,d);return o}
function cyl(p,c,x,y,z,a,b,h,n=12){
 let k=+(a/b).toFixed(3);let o=mesh(p,geom('c'+k+'-'+n,()=>new T.CylinderGeometry(k,1,1,n)),c,x,y,z);o.scale.set(b,h,b);return o
}
function rod(p,c,s,e,r,t=r,n=8){
 const a=v(...s),b=v(...e),o=cyl(p,c,...a.clone().lerp(b,.5).toArray(),t,r,a.distanceTo(b),n);
 o.quaternion.setFromUnitVectors(v(0,1,0),b.sub(a).normalize());return o
}
function line(p,c,pts,r=.01,n=12,m=6){
 return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>v(...q))),n,r,m,false),c)
}
function grid(nx,ny,fn,uvfn){
 const ps=[],uv=[],idx=[];
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  let u=i/nx,w=j/ny,k=j*(nx+1)+i;
  ps.push(...fn(u,w,i,j));uv.push(...(uvfn?uvfn(u,w,i,j):[u,w]));
  if(j&&i)idx.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1)
 }
 let g=new T.BufferGeometry();
 g.setIndex(idx);g.setAttribute("position",new T.Float32BufferAttribute(ps,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g
}
// Secciones de la silueta desde la base hasta la coronilla. La potencia controla el redondeo.
function loft(p,c,rows,n=32,exp=1){
 const sp=x=>Math.sign(x)*pow(abs(x),exp);
 const g=grid(n,rows.length-1,(u,w,i,j)=>{let [y,x,z,dz=0,dx=0]=rows[j];return [dx+x*sp(sin(TAU*u)),y,dz+z*sp(cos(TAU*u))]});
 let normal=g.attributes.normal;
 for(let j=0;j<rows.length;j++){
  const i=j*(n+1),a=v().fromBufferAttribute(normal,i).add(v().fromBufferAttribute(normal,i+n)).normalize();
  normal.setXYZ(i,...a.toArray());normal.setXYZ(i+n,...a.toArray())
 }
 return mesh(p,g,c)
}
function soft(p,c,x,y,z,w,h,d,t=.22){
 let a=h*.5,b=min(a*.8,w*.18,d*.18),o=loft(p,c,[[-a,.001,.001],[-a,w*.422,d*.422],[-a+b*.26,w*.48,d*.48],[-a+b,w*.5,d*.5],[a-b,w*.5,d*.5],[a-b*.26,w*.48,d*.48],[a,w*.422,d*.422],[a,.001,.001]],24,t);
 o.position.set(x,y,z);return o
}
function texture(w,h,fn){
 const cv=document.createElement('canvas'),scale=mobileDevice&&w>=1024?.5:1;
 cv.width=w*scale;cv.height=h*scale;
 const ctx=cv.getContext('2d');ctx.scale(scale,scale);fn(ctx,w,h);
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=mobileDevice?2:4;return t
}
function plane(p,c,x,y,z,w,h){let o=mesh(p,geom('plane',()=>new T.PlaneGeometry()),c,x,y,z);o.scale.set(w,h,1);o.castShadow=false;return o}
function radial(color,opacity){
 return new T.MeshBasicMaterial({map:texture(96,96,c=>{let g=c.createRadialGradient(48,48,1,48,48,48);g.addColorStop(0,'white');g.addColorStop(.5,'#ffffffaa');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,96,96)}),color,transparent:true,opacity,depthWrite:false})
}
const aoMat=radial(0x190f27,.43);
function contact(p,x,z,w,d,y=.012){const o=plane(p,aoMat,x,y,z,w,d);o.rotation.x=-PI/2;o.receiveShadow=false;return o}
// Hornear las piezas rígidas una vez, sin fusionar las articulaciones ni sus transformaciones.
const batchMat=new T.MeshPhongMaterial({vertexColors:true,specular:0x0a0a0a,shininess:14,side:T.DoubleSide});
function batch(p,deep=false){
 let list=[],nv=0,ni=0;
 function add(o){if(o.isMesh && mats.get(o.material.color?.getHex())===o.material){
   list.push(o);nv+=o.geometry.attributes.position.count;ni+=o.geometry.index.count
 }else if(deep&&o.isGroup)o.children.forEach(add)}
 p.children.forEach(add);if(!list.length)return;
 let ps=new Float32Array(nv*3),ns=new Float32Array(nv*3),cs=new Float32Array(nv*3),is=nv>65535?new Uint32Array(ni):new Uint16Array(ni);
 let inv=p.matrixWorld.clone(),mm=new T.Matrix4(),nm=new T.Matrix3(),a=v(),k=0,l=0;
 p.updateWorldMatrix(true,true);inv.copy(p.matrixWorld).invert();
 for(let o of list){
  let g=o.geometry,at=g.attributes;
  mm.multiplyMatrices(inv,o.matrixWorld);nm.getNormalMatrix(mm);
  for(let t of g.index.array)is[l++]=t+k;
  for(let j=0;j<at.position.count;j++,k++){
    a.fromBufferAttribute(at.position,j).applyMatrix4(mm).toArray(ps,3*k);
    a.fromBufferAttribute(at.normal,j).applyNormalMatrix(nm).toArray(ns,3*k);
    o.material.color.toArray(cs,3*k)
  }
  o.removeFromParent()
 }
 let g=new T.BufferGeometry();
 for(let [name,buf] of [['position',ps],['normal',ns],['color',cs]])g.setAttribute(name,new T.BufferAttribute(buf,3));
 g.setIndex(new T.BufferAttribute(is,1));return mesh(p,g,batchMat)
}
const gold=0xffb32f, ivory=0xfff6df, ink=0x151621, black=0x090a10;
const emblem=new T.MeshPhongMaterial({map:texture(256,256,(c,w,h)=>{
 c.fillStyle='#10111a';c.fillRect(0,0,w,h);c.lineWidth=7;c.strokeStyle='#ffbf41';c.beginPath();c.arc(128,128,118,0,TAU);c.stroke();
 c.fillStyle='#ffb821';c.fill(new Path2D('M91 169L130 158L166 169V208L128 219L91 208Z'));
 c.strokeStyle='#5b3109';c.lineWidth=4;c.stroke(new Path2D('M91 169L128 181L166 169M128 181V219'));
 c.fillStyle='#fff';c.fill(new Path2D('M36 65Q93 109 180 65Q130 2 63 64Q129 -10 199 55L238 38Q220 70 178 97Q104 131 70 168Q49 193 84 212Q27 192 25 140Q92 140 132 111Q42 142 18 99Q80 119 130 100Q56 112 36 65Z'));
 c.fillStyle='#ff443c';c.fill(new Path2D('M190 103L217 88L194 117Z'))
})});
function badge(p,x,y,z,r){let o=mesh(p,geom('disk',()=>new T.CircleGeometry(1,48)),emblem,x,y,z);o.scale.setScalar(r);return o}

