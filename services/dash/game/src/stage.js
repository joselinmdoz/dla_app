'use strict';
const canvas=document.querySelector('#game');
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:mobileDevice?'default':'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(), camera=new T.PerspectiveCamera(36,1,.06,240);
scene.fog=new T.FogExp2(0xabe7ff,.015);
const plaza=group(scene),track=group(scene);
const sun=put(scene,new T.DirectionalLight(0xffe4bf,2.15),5,9,4);
sun.castShadow=true;scene.add(sun.target);
sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00022;sun.shadow.normalBias=.014;
const hemi=put(scene,new T.HemisphereLight(0xfff9ff,0xffdfda,1.55));
const rim=put(scene,new T.DirectionalLight(0xfff5d9,1.55),-4,3,-5);
const fill=put(scene,new T.DirectionalLight(0xffefe4,.95),-4,1,6);
function lighting(menu){
 const region=menu?0:prefs.city,city=[0,1,2,3,1,3,2,3,0,2,1,2,1,3,3,0][region];
 const r=menu?5:17;
 Object.assign(sun.shadow.camera,{top:r,bottom:-r,left:-r,right:r,near:.2,far:78});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=menu?.008:.052;
 sun.position.set(menu?5:13,menu?8:24,menu?4:-3);
 sun.target.position.set(0,0,menu?0:-9);
 sun.intensity=menu?2.36:2.02;
 hemi.intensity=menu?1.68:1.57;
 rim.intensity=menu?2.01:.85;
 sun.color.set([0xffe4bf,0xffefd1,0xffc07c,0xfff2e9][city]);
 hemi.color.set([0xfff9ff,0xe4f3ff,0xffe4d7,0xe8fcff][city]);
 scene.fog.color.set([0xabe7ff,0x94d1ff,0xffd5a1,0xb4f5fa][city]);
 sky.material.uniforms.sunset.value=[0,.055,.72,.28,.09,.23,.55,.18,.01,.57,.16,.64,.11,.4,.25,.04][region];
 sky.material.uniforms.peaks.value=[0,.67,0,1,.46,.62,.12,.54,.09,.43,.11,.18,.65,.85,1,.4][region];
}
function skyMap(){
 return texture(3072,1536,(c,w,h)=>{
  const r=seed(419),grad=c.createLinearGradient(0,0,0,h);
  for(let [y,k] of [[0,'#0678dd'],[.27,'#28beff'],[.45,'#7ce1ff'],[.575,'#fffcce'],[1,'#97e9f9']])grad.addColorStop(y,k);
  c.fillStyle=grad;c.fillRect(0,0,w,h);
  const glow=c.createRadialGradient(2200,490,12,2200,490,770);glow.addColorStop(0,'#fffce8e8');glow.addColorStop(.19,'#fff4bd82');glow.addColorStop(1,'#fffaa000');
  c.fillStyle=glow;c.fillRect(0,0,w,h);
  function cloud(x,y,s){
   const pieces=[];
   for(let i=0;i<52;i++){
    let a=r()*2-1,b=(1-a*a)*r(),d=(.12+r()*.43)*(1-.66*abs(a));
    pieces.push([x+s*a,y-s*(b*.45+d*.23),s*d,s*d*(.44+.39*r())])
   }
   for(let j=0;j<3;j++){
    let m=c.createLinearGradient(x,y-.89*s,x,y+.1*s);
    m.addColorStop(0,'#fffff5');m.addColorStop(.55,['#bee4fa','#e1f5ff','#fffef6'][j]);m.addColorStop(1,['#85c9f4','#afddff','#ddf3ff'][j]);c.fillStyle=m;
    c.beginPath();
    for(let [a,b,d,e] of pieces){c.moveTo(a+d,b);c.ellipse(a+j*s*.04,b-j*.064*s,d*(1-j*.056),e*(1-j*.05),0,0,TAU)}
    c.fill();
   }
  }
  for(let j=0;j<28;j++)cloud(w*r(),805-r()*164,r()*148+45);
  for(let [x,y,s] of [[132,461,362],[541,557,214],[1234,486,244],[1660,473,104],[2440,538,287],[3041,329,427]])cloud(x,y,s);
  for(let j=0;j<3;j++){
   const ridge=(x)=>815+j*38-(1+sin(.0065*x+3*j))*(52+27*sin(.012*x+4*j))+(9*sin(.031*x+2*j)+4*sin(.094*x)+r()*3);
   c.beginPath();c.moveTo(0,900);
   for(let x=0;x<=w;x+=3)c.lineTo(x,ridge(x));c.lineTo(w,900);c.fillStyle=['#7acbe0','#48b5c4','#1a9d9c'][j];c.fill();
  }
  c.fillStyle='#98efff';c.fillRect(0,898,w,h-898)
 })
}
const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{tex:{value:skyMap()},size:{value:new T.Vector2(1,1)},horizon:{value:.55},sunset:{value:0},peaks:{value:0},offset:{value:0}},depthWrite:false,depthTest:false,
 vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,1.,1.);}',
 fragmentShader:`varying vec2 q;uniform vec2 size;uniform float horizon,sunset,peaks,offset;uniform sampler2D tex;void main(){
 vec2 t=vec2(.5,.45)+(q-vec2(.5,1.-horizon))*size;
 gl_FragColor=texture2D(tex,t);
 if(peaks>0.0){
  for(int i=0;i<3;i++){
   float l=float(i),x=(t.x+.016*l+offset*(1.0+.08*l))*12.+l*2.+peaks*5.;
   float ridge=.499-.037*l+peaks*(.065+.056*sin(x)+.025*cos(2.7*x)+.013*sin(x*6.39)+.005*sin(x*16.)+.002*sin(x*43.));
   float edge=1.-smoothstep(ridge-.002,ridge+.002,t.y);
   vec3 stone=mix(vec3(.217,.515,.674),vec3(.016,.227,.206),l*.5);
   stone*=.95+.056*sin(x*6.39+t.y*32.);
   stone=mix(vec3(.44,.68,.81),stone,smoothstep(.393,.553,t.y));
   gl_FragColor.rgb=mix(gl_FragColor.rgb,stone,edge*smoothstep(.291,.421,t.y));
  }
 }
 gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.53,.218)*(.49+.61*gl_FragColor.r),sunset*smoothstep(.0,.62,1.-q.y));
 #include <colorspace_fragment>
 }`}));
sky.frustumCulled=false;sky.renderOrder=-200;scene.add(sky);
function setSky(horizon,scale=1){
 let z=sky.material.uniforms;z.size.value.set(min(1,scale*camera.aspect/2),scale);z.horizon.value=horizon
}
const seaMat=new T.ShaderMaterial({uniforms:{time:{value:0},shift:{value:0},coast:{value:0}},
 vertexShader:`varying vec3 wp;void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`varying vec3 wp;uniform float time,shift,coast;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43137.1);}
 float noise(vec2 p){vec2 f=fract(p);vec2 i=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec2 p=wp.xz-vec2(coast,shift);
 p.x+=.34*sin(p.y*1.18+time)+.22*sin(p.y*2.91-time);
 float n=noise(p*vec2(.85,5.)+time*.63)+noise(p*vec2(1.85,13.)-time*.51)*.5;
 float d=distance(wp,cameraPosition);
 float foam=smoothstep(1.04,1.29,n);
 vec3 c=mix(vec3(.006,.71,.61),vec3(.0,.29,.59),smoothstep(2.,45.,d)+.11*n);
 c=mix(c,vec3(.25,.69,.94),smoothstep(34.,130.,d));
 float surf=1.-smoothstep(0.,.44,abs(fract(.56*p.x+.09*p.y+.33*time)-.48));
 c+=.49*surf*smoothstep(.26,.92,n)*exp(-.25*abs(p.x-12.));
 c+=.09*n+foam*.88+pow(max(.0,noise(p*.6-time*.28)),4.)*.27;
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`});
let ocean=plane(scene,seaMat,0,-.54,-53,340,210);ocean.rotation.x=-PI/2;
const actors=[makeActor(scene,0),makeActor(scene,1)];
let selected=0,vertical=false,width,height;
function resize(){
 width=Math.max(1,innerWidth);height=Math.max(1,innerHeight);vertical=width/height<1.02;
 camera.aspect=width/height;renderer.setPixelRatio(min(devicePixelRatio,mobileDevice?1.27:1.5));renderer.setSize(width,height,false);
 camera.updateProjectionMatrix()
}
function menuCamera(){
 const ar=camera.aspect,dist=vertical?max(7.45,3.15/ar):max(5.54,6/ar);
 camera.position.set(0,1.14,dist);
 camera.fov=36;camera.lookAt(0,vertical?1.54:1.134,0);camera.updateProjectionMatrix();
 setSky(vertical?.57:.49,.9);
 let x=vertical?0:min(1.37,.186*ar*dist*.65);
 actors.forEach(({root},i)=>{root.visible=i===selected;root.position.set(x,0,0);root.rotation.y=vertical?-.12:-.38});
 return x
}
window.addEventListener('resize',resize);resize();lighting(true);

