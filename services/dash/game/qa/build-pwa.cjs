'use strict';
// Regenerar después de modificar el juego. No se publican pruebas ni respaldos.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
function snapshot(){
 const files={};
 function include(name){
  if(!/^[\w.\-/]+$/.test(name)||name.includes('..')||name.startsWith('/'))throw Error('Ruta no local '+name);
  files[name]=fs.readFileSync(path.join(root,name))
 }
 include('index.html');include('manifest.webmanifest');
 for(const match of files['index.html'].toString().matchAll(/(?:src|href)="([^"]+)"/g)){
  const file=match[1].replace(/^\.\//,'');
  if(/^(?:src|assets|vendor)\//.test(file)&&file!=='assets/share.jpg')include(file)
 }
 for(const file of fs.readdirSync(path.join(root,'assets')).sort()){
  if(file!=='share.jpg'&&/\.(?:png|svg|webp|woff2|css|avif|jpe?g|webm|mp3|ogg|wav)$/i.test(file))include('assets/'+file)
 }
 return files
}
function compile(files){
 const hashes=Object.fromEntries(Object.entries(files).map(([file,bytes])=>[file,sha(bytes)]));
 const source=`// Generado por node qa/build-pwa.cjs. Las partidas se guardan fuera de esta caché.
'use strict';
const RELEASE='__VERSION__';
const FILES=${JSON.stringify(hashes,null,1)};
const ROOT=self.registration.scope;
const PREFIX='dla-dash-'+encodeURIComponent(new URL(ROOT).pathname)+'@';
const CACHE=PREFIX+RELEASE;
const assets=new Map(Object.keys(FILES).map(key=>[new URL(key,ROOT).href,key]));
async function download(name){
 const response=await fetch(name==='index.html'?ROOT:new URL(name,ROOT).href,{cache:'no-store',credentials:'same-origin',redirect:'error'});
 if(!response.ok)throw Error('No se ha podido descargar '+name);
 const digest=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer());
 const hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
 if(hash!==FILES[name])throw Error('El archivo no corresponde a la versión actual '+name);
 return response
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 // Descargar y validar la versión completa antes de publicarla.
 const bundle=await Promise.all([...assets].map(async([url,key])=>[url,await download(key)]));
 const cache=await caches.open(CACHE);
 try{
  for(const [url,response] of bundle)await cache.put(url,response)
 }catch(error){await caches.delete(CACHE);throw error}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CACHE)await caches.delete(name);
 await self.clients.claim()
})()));
self.addEventListener('message',event=>{
 if(event.data?.type==='DLA_APPLY_UPDATE')event.waitUntil(self.skipWaiting());
 if(event.data?.type==='DLA_CHECK_CACHE'&&event.source)event.waitUntil((async()=>{
  let ready=false;
  try{
   const cache=await caches.open(CACHE);
   const have=new Set((await cache.keys()).map(r=>r.url));
   const missing=[...assets].filter(([url])=>!have.has(url));
   for(const [url,name] of missing)await cache.put(url,await download(name));
   ready=true
  }catch{}
  event.source.postMessage({type:'DLA_CACHE_STATE',ready,version:RELEASE})
 })())
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||request.headers.has('range'))return;
 const url=new URL(request.url);url.search='';url.hash='';
 const key=url.href===ROOT?new URL('index.html',ROOT).href:url.href;
 if(!assets.has(key))return;
 event.respondWith((async()=>{
  try{
   const cache=await caches.open(CACHE),hit=await cache.match(key);
   if(hit)return hit;
   const response=await download(assets.get(key));
   try{await cache.put(key,response.clone())}catch{}
   return response
  }catch{return fetch(request)}
 })())
});`;
 const revision=sha(source).slice(0,20);
 return {source:source.replace('__VERSION__',revision),revision}
}
if(require.main===module){
 const files=snapshot(),build=compile(files);
 if(!files['src/pwa.js'])throw Error('Falta el script src/pwa.js en index.html');
 fs.writeFileSync(path.join(root,'sw.js'),build.source+'\n');
 console.log('DLA Dash',build.revision,Object.keys(files).length,'recursos',Object.values(files).reduce((a,b)=>a+b.length,0),'bytes')
}
module.exports={snapshot,compile};
