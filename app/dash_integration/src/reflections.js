'use strict';
// Reflejo planar reducido. Se conserva la matriz de la toma para reproyectarla entre actualizaciones.
const reflection=new T.WebGLRenderTarget(mobileDevice?256:512,mobileDevice?144:288,{depthBuffer:true});
const reflectedCamera=new T.PerspectiveCamera();
const mirrorMatrix=new T.Matrix4(),sight=v(),clearColor=col(0);
Object.assign(seaMat.uniforms,{reflection:{value:reflection.texture},reflected:{value:mirrorMatrix},weight:{value:0}});
seaMat.fragmentShader=seaMat.fragmentShader
 .replace('uniform float time,shift,coast;',`uniform float time,shift,coast,weight;
 uniform mat4 reflected;uniform sampler2D reflection;`)
 .replace('gl_FragColor=vec4(c,1.);',`
 if(weight>0.){
  vec4 q=reflected*vec4(wp,1.);
  vec2 uv=q.xy/q.w*.5+.5;
  uv+=vec2(.005,.034)*(n-.62);
  float edge=smoothstep(0.,.06,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
  vec3 mirror=texture2D(reflection,uv).rgb;
  c=mix(c,mirror*vec3(.83,1.,1.12)+vec3(.01,.084,.12),edge*weight*(1.-foam));
 }
 gl_FragColor=vec4(c,1.);`);
let lastMirror=-1;
function renderWorld(){
 const coast=mode==='home'||run.area===0&&(typeof habanaBeachVisible==='undefined'||habanaBeachVisible)||run.area===3||run.area!==0&&c6Agua();
 ocean.visible=coast;
 const enabled=prefs.quality>1&&coast;
 seaMat.uniforms.weight.value=enabled?.36:0;
 const time=mode==='home'?homeTime:clockGame;
 if(enabled&&(lastMirror>time||time-lastMirror>1/(mobileDevice?17:34))){
  const c=reflectedCamera;lastMirror=time;
  camera.updateMatrixWorld();c.copy(camera);
  c.position.y=2*ocean.position.y-camera.position.y;
  camera.getWorldDirection(sight);sight.y*=-1;
  c.lookAt(sight.add(c.position));c.updateMatrixWorld();
  mirrorMatrix.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
  sky.visible=ocean.visible=false;
  renderer.getClearColor(clearColor);renderer.setClearColor(0x93e9ff);
  renderer.shadowMap.autoUpdate=false;
  renderer.setRenderTarget(reflection);renderer.render(scene,c);
  renderer.setRenderTarget(null);renderer.setClearColor(clearColor);
  renderer.shadowMap.autoUpdate=true;
  sky.visible=ocean.visible=true
 }
 renderer.render(scene,camera)
}

