'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {snapshot,compile}=require('../build-pwa.cjs'),launch=require('../browser.cjs');
const dir=path.resolve(__dirname,'../..'),qa=__dirname;
const types={'.webmanifest':'application/manifest+json','.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const scope='/dash/';
async function verify(){
 const files=snapshot();
 assert(files['src/pwa.js']);
 assert(!files['assets/share.jpg']);
 const orig=compile(files);
 assert.equal(fs.readFileSync(path.join(dir,'sw.js'),'utf8').trim(),orig.source.trim(),'Regenerar sw.js');
 const updated={...files,'index.html':Buffer.from(files['index.html'].toString().replace('<body','<body data-revision="nueva"'))};
 const alt=compile(updated);
 let online=true,version='base',blocked=0;
 const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(!online){blocked++;req.socket.destroy();return}
  if(url.pathname==='/sitio.js'){
   res.setHeader('Content-Type','text/javascript');
   res.end('self.addEventListener("message",e=>e.waitUntil(caches.open("mensaje-ajeno")))')
   return
  }
  if(!url.pathname.startsWith(scope)){res.setHeader('Content-Type','text/html');res.end('fuera del juego');return}
  const name=url.pathname.slice(scope.length)||'index.html';
  let bytes=version==='base'?files[name]:updated[name];
  if(name==='sw.js')bytes=version==='base'?orig.source:alt.source;
  if(version==='bad'&&name==='assets/icon192.png')bytes='incorrecto';
  if(!bytes){res.writeHead(404);res.end('missing');return}
  res.setHeader('Content-Type',types[path.extname(name)]||'application/octet-stream');
  res.setHeader('Cache-Control','no-store');
  res.end(bytes)
 });
 await new Promise((r,j)=>server.once('error',j).listen(0,'127.0.0.1',r));
 const host='http://127.0.0.1:'+server.address().port,url=host+scope;
 const b=await launch();
 try{
  const errors=[],external=[];
  const context=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'allow'});
  const p=await context.newPage();
  p.setDefaultTimeout(13000);
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  p.on('request',req=>{if(/^https?:/.test(req.url())&&!req.url().startsWith(host+'/'))external.push(req.url())});
  const press=id=>p.tap('#'+id);
  const capture=async name=>{
   await p.waitForTimeout(250);await p.screenshot({path:path.join(qa,'pwa-'+name+'.jpg'),quality:94})
  };
  const isReady=async()=>p.waitForFunction(()=>document.querySelector('#offlineStatus')?.innerText.includes('Listo sin conexión'));
  // Comprobar la convivencia con un sitio que ya controla la raíz del dominio.
  await p.goto(host+'/');
  await p.evaluate(async()=>{await navigator.serviceWorker.register('/sitio.js');await navigator.serviceWorker.ready});
  await p.goto(url+'?entrada=1');
  await p.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.endsWith('/dash/sw.js')&&document.getElementById('play'));
  await press('settings');await isReady();await capture('ajustes');await press('back');
  const installed=await p.evaluate(async()=>{
   const registration=await navigator.serviceWorker.getRegistration();
   const manifest=await (await fetch(document.querySelector('link[rel=manifest]').href)).json();
   const touch=document.querySelector('link[rel=apple-touch-icon]').href;
   let sizes=[];
   for(const src of [touch,...manifest.icons.map(v=>v.src)]){
    const image=new Image();image.src=src;await image.decode();sizes.push([image.width,image.height])
   }
   const prefix='dla-dash-'+encodeURIComponent(new URL(registration.scope).pathname)+'@';
   const names=(await caches.keys()).filter(k=>k.startsWith(prefix));
   const cache=await caches.open(names[0]);
   return {scope:new URL(registration.scope).pathname,start:new URL(manifest.start_url,registration.scope).pathname,display:manifest.display,iconSizes:sizes,cache:names,assets:(await cache.keys()).map(r=>new URL(r.url).pathname)}
  });
  assert.equal(installed.scope,scope);assert.equal(installed.start,scope);assert.equal(installed.display,'standalone');
  assert.deepEqual(installed.iconSizes,[[180,180],[192,192],[512,512],[512,512]]);
  assert.deepEqual(installed.assets.sort(),Object.keys(files).map(f=>scope+f).sort());
  assert.equal(installed.cache.length,1);assert(installed.cache[0].endsWith(orig.revision));
  await p.evaluate(async()=>{const cache=await caches.open('prueba-raiz');await cache.put('/',new Response('independiente'))});
  await p.evaluate(()=>{prefs.earned=8;prefs.tickets=3;wearPurchase(1,2);prefs.coins=680;prefs.stats.coins=680;prefs.level=50;renewRights();storePrefs();updateHome()});
  await press('shop');await press('inspect-bike');await press('buy-bike-1');await press('back');
  await press('map');await press('city3');
  assert.deepEqual(await p.evaluate(()=>[prefs.upgrades.bike,prefs.coins,prefs.city]),[1,280,3]);
  await press('next');await p.waitForTimeout(450);
  await p.evaluate(()=>startGame(2756));await p.waitForFunction(()=>mode==='run'&&run.d>7);
  await press('pause');await press('exit');
  const profile=await p.evaluate(()=>({actor:selected,city:prefs.city,appearance:prefs.equipped,tickets:prefs.tickets,boxes:pendingCount(),upgrades:prefs.upgrades,coins:prefs.coins,stats:prefs.stats,missions:activeMissions().map(m=>[m.id,m.best]),level:prefs.level}));
  assert.equal(profile.actor,1);assert(profile.coins>0);assert(profile.stats.distance>=7);
  async function checkOffline(tag){
   online=false;await context.setOffline(true);
   const response=await p.goto(url+tag);
   assert(response.fromServiceWorker());
   await p.waitForFunction(()=>document.body.dataset.mode==='home');
   assert.deepEqual(await p.evaluate(()=>({actor:selected,city:prefs.city,appearance:prefs.equipped,tickets:prefs.tickets,boxes:pendingCount(),upgrades:prefs.upgrades,coins:prefs.coins,stats:prefs.stats,missions:activeMissions().map(m=>[m.id,m.best]),level:prefs.level})),profile);
   await press('settings');await isReady();await press('back');
   const check=await p.evaluate(async()=>{
    const m=await fetch('manifest.webmanifest');
    let foreign=false;
    try{foreign=(await fetch('/fuera-del-juego')).ok}catch{}
    return {foreign,manifest:m.ok,props:actors.length}
   });
   assert(check.manifest&&!check.foreign&&check.props>=2);
   await p.evaluate(()=>{startGame(921)});await p.waitForFunction(()=>mode==='run'&&run.d>9);
   assert(await p.evaluate(()=>bruja92.activa&&bruja92.escoba.visible&&boss.root.visible));
   await capture('carrera');
   await press('pause');await press('exit');
   Object.assign(profile,await p.evaluate(()=>({actor:selected,city:prefs.city,appearance:prefs.equipped,tickets:prefs.tickets,boxes:pendingCount(),upgrades:prefs.upgrades,coins:prefs.coins,stats:prefs.stats,missions:activeMissions().map(m=>[m.id,m.best]),level:prefs.level})));
   if(version==='bad')version='base';
   online=true;await context.setOffline(false);await p.waitForTimeout(250)
  }
  await checkOffline('index.html?offline=1');
  const trigger=()=>p.evaluate(async()=>{
   const reg=await navigator.serviceWorker.ready;
   if(reg.waiting)return reg.waiting.state;
   return await new Promise((done,fail)=>{
    reg.addEventListener('updatefound',()=>{
     const w=reg.installing;
     w.addEventListener('statechange',()=>{if(['installed','redundant'].includes(w.state))done(w.state)})
    },{once:true});
    reg.update().catch(fail);
    setTimeout(()=>fail(Error('Sin cambio en el service worker')),9000)
   })
  });
  version='bad';
  assert.equal(await trigger(),'redundant');
  assert.deepEqual(await p.evaluate(()=>caches.keys()),[installed.cache[0],'prueba-raiz']);
  await checkOffline('?offline=2');
  await p.evaluate(()=>startGame(852));await p.waitForFunction(()=>mode==='run'&&run.d>6);
  await press('pause');await press('settings2');
  version='updated';
  assert.equal(await trigger(),'installed');
  await p.waitForFunction(()=>document.querySelector('#offlineStatus')?.innerText.includes('Actualiza desde el menú'));
  assert.equal(await p.locator('#applyUpdate').isVisible(),false);
  assert.equal(await p.evaluate(()=>mode),'pause');
  await press('back');await press('exit');await press('settings');
  await p.waitForFunction(()=>document.querySelector('#applyUpdate')?.offsetHeight>0);
  await capture('actualizacion');
  assert.equal(await p.evaluate(()=>document.body.dataset.revision),undefined);
  Object.assign(profile,await p.evaluate(()=>({actor:selected,city:prefs.city,appearance:prefs.equipped,tickets:prefs.tickets,boxes:pendingCount(),upgrades:prefs.upgrades,coins:prefs.coins,stats:prefs.stats,missions:activeMissions().map(m=>[m.id,m.best]),level:prefs.level})));
  await Promise.all([p.waitForEvent('load'),press('applyUpdate')]);
  await p.waitForFunction(()=>document.body.dataset.revision==='nueva');
  assert.deepEqual(await p.evaluate(()=>({actor:selected,city:prefs.city,appearance:prefs.equipped,tickets:prefs.tickets,boxes:pendingCount(),upgrades:prefs.upgrades,coins:prefs.coins,stats:prefs.stats,missions:activeMissions().map(m=>[m.id,m.best]),level:prefs.level})),profile);
  const result=await p.evaluate(async()=>({keys:await caches.keys(),other:await(await(await caches.open('prueba-raiz')).match('/')).text()}));
  assert.equal(result.other,'independiente');assert.equal(result.keys.length,2);
  assert(result.keys.some(n=>n.endsWith(alt.revision)));assert(!result.keys.includes(installed.cache[0]));
  await checkOffline('?offline=3');
  const other=await context.newPage();await other.goto(host+'/');
  assert.equal(await other.evaluate(()=>navigator.serviceWorker.controller?.scriptURL),host+'/sitio.js');
  await other.close();
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  const report={installed,revision:orig.revision,update:alt.revision,offlineRuns:3,networkBlocked:blocked,staleBundleRejected:true,requiresConsentWhileOpen:true,progressPreserved:true,independentRoot:true,errors,external};
  fs.writeFileSync(path.join(qa,'pwa.json'),JSON.stringify(report,null,2));
  console.log({...report,installed:{...installed,assets:installed.assets.length}})
 }finally{await b.close();server.closeAllConnections();server.close()}
}
verify().catch(error=>{console.error(error);process.exitCode=1})


