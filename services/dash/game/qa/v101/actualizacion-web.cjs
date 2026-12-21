'use strict';
// Prueba de dos árboles web reales bajo el mismo origen HTTP temporal.
// Solo se sirve en loopback. El navegador siempre usa un perfil independiente.
// Uso: node actualizacion-web.cjs [ruta/al/dash/anterior] [ruta/al/dash/nuevo]
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const sibling=path.resolve(__dirname,'../../qa/browser.cjs');
const launch=require(fs.existsSync(sibling)?sibling:'../browser.cjs');
const old=path.resolve(process.argv[2]||path.join(__dirname,'../v10/base/web/dash'));
const next=path.resolve(process.argv[3]||path.join(__dirname,'../../web/dash'));
const scope='/dash/';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.webmanifest':'application/manifest+json','.webp':'image/webp','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2'};
const sha=b=>createHash('sha256').update(b).digest('hex');
function readBundle(dir){
 const entries=new Map(),worker=fs.readFileSync(path.join(dir,'sw.js'),'utf8');
 const release=worker.match(/const RELEASE='([a-f0-9]+)'/)[1];
 const hashes=JSON.parse(worker.match(/const FILES=(\{[\s\S]*?\});/)[1]);
 for(const [name,digest] of Object.entries(hashes)){
  assert.match(name,/^[\w.\/-]+$/);assert(!name.includes('..')&&!name.startsWith('/'));
  const b=fs.readFileSync(path.join(dir,name));
  assert.equal(sha(b),digest,'Huella distinta al trabajador publicado: '+name);
  entries.set(name,b)
 }
 entries.set('sw.js',Buffer.from(worker));
 return {release,hashes,entries}
}
async function main(){
 const v10=readBundle(old),v101=readBundle(next);
 assert.notEqual(v10.release,v101.release,'Falta regenerar el service worker de V10.1');
 let current=v10,offline=false,browser;
 const errors=[],external=[],missing=[],blocked=[];
 const server=http.createServer((req,res)=>{
  if(offline){blocked.push(req.url);req.socket.destroy();return}
  const pathname=req.url.split('?')[0],name=pathname.slice(scope.length)||'index.html';
  if(!pathname.startsWith(scope)||!current.entries.has(name)||req.method!=='GET'){
   missing.push(pathname);res.writeHead(404);res.end();return
  }
  res.writeHead(200,{'Cache-Control':'no-store','Content-Type':types[path.extname(name)]||'application/octet-stream'});
  res.end(current.entries.get(name))
 });
 await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok));
 try{
  const origin='http://127.0.0.1:'+server.address().port,url=origin+scope;
  browser=await launch();
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'allow'});
  const page=await context.newPage();
  page.setDefaultTimeout(22000);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  context.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin+'/'))external.push(r.url())});
  const tap=id=>page.tap('#'+id);
  const ready=async()=>{
   await page.waitForFunction(()=>document.body.dataset.mode==='home'&&navigator.serviceWorker.controller?.scriptURL.endsWith('/dash/sw.js'));
   await tap('settings');
   await page.waitForFunction(()=>document.querySelector('#offlineStatus')?.innerText.includes('Listo sin conexión'));
   await tap('back')
  };
  async function inventory(){
   return page.evaluate(()=>{
    const {coins,tickets,fragments,owned,equipped,stats,heroes,record,actor,city,done,active,level,upgrades,alias,team,earned,opened,guestRewards,mute,music,fx,quality}=prefs;
    return {coins,tickets,fragments,owned,equipped,stats,heroes,record,actor,city,done,active,level,upgrades,alias,team,earned,opened,guestRewards,mute,music,fx,quality}
   })
  }
  async function checkCache(bundle){
   const installed=await page.evaluate(async()=>{
    const r=await navigator.serviceWorker.ready,keys=await caches.keys();
    const ours=keys.filter(key=>key.startsWith('dla-dash-'));
    const names=(await (await caches.open(ours[0])).keys()).map(req=>new URL(req.url).pathname);
    return {scope:new URL(r.scope).pathname,ours,names:names.sort(),extra:await (await (await caches.open('marca-qa')).match('/externo'))?.text()}
   });
   assert.equal(installed.scope,scope);assert.equal(installed.ours.length,1);assert(installed.ours[0].endsWith(bundle.release));
   assert.deepEqual(installed.names,Object.keys(bundle.hashes).map(k=>scope+k).sort());
   assert.equal(installed.extra,'conservada');return installed.names.length
  }
  async function loadOffline(name){
   const response=await page.goto(url+'index.html?offline='+name);
   assert(response.fromServiceWorker()&&response.ok());await ready();
   assert.equal(await page.evaluate(()=>navigator.onLine),false)
  }
  const actor=()=>page.locator('#actorName').innerText().then(name=>name.trim().toUpperCase());
  const photo=id=>page.screenshot({path:path.join(__dirname,'actualizacion-'+id+'.jpg'),quality:90});
  await page.goto(url);await ready();
  assert.equal(await actor(),'NICO');
  const results=await page.evaluate(async()=>{
   if(dashAccount.active||localStorage.getItem(keyName))throw Error('Se exige un perfil nuevo en este contexto de prueba');
   await (await caches.open('marca-qa')).put('/externo',new Response('conservada'));
   Object.assign(prefs,{coins:782124,tickets:2,earned:18,opened:11,alias:'Ensayo',team:5,mute:true,city:2,record:87654});
   Object.assign(prefs.stats,{coins:782124,record:87654,runs:27,meters:8075});
   Object.assign(prefs.heroes[1],{coins:782124,record:87654,runs:27,meters:8075});
   prefs.upgrades.bike=2;prefs.upgrades.magnet=1;
   prefs.done=missions.slice(0,9).map(x=>x.id);prefs.active=[];renewRights();openMissions();
   prefs.active[0].value=prefs.active[0].best=1;
   prefs.fragments[0]=[0,3,4,0,22,31];prefs.fragments[1]=[0,1,9,11,19,0];
   if(!storePrefs())throw Error('No se pudo crear el perfil temporal');
   const r=[wearPurchase(0,3,'coins'),wearPurchase(1,5,'coins')];
   switchHero();return r
  });
  assert.deepEqual(results,['ok','ok']);assert.equal(await actor(),'KIKO');
  const fixture=await inventory();
  assert.equal(fixture.coins,407124);assert.deepEqual(fixture.equipped,[3,5]);
  assert.equal(fixture.fragments[0][5],31);assert.equal(fixture.fragments[1][4],19);
  const installedV10=await checkCache(v10);
  offline=true;await context.setOffline(true);await loadOffline('antes');
  assert.deepEqual(await inventory(),fixture);
  await photo('antes');
  offline=false;await context.setOffline(false);
  await page.evaluate(()=>startGame(307));
  await page.waitForFunction(()=>mode==='run'&&run.d>4);await tap('pause');await tap('settings2');
  current=v101;
  await page.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;await reg.update()});
  await page.waitForFunction(()=>document.querySelector('#offlineStatus')?.innerText.includes('Actualiza desde el menú'));
  assert.equal(await page.locator('#applyUpdate').isVisible(),false);assert.equal(await page.evaluate(()=>mode),'pause');
  await tap('back');await tap('exit');await tap('settings');
  await page.locator('#applyUpdate').waitFor({state:'visible'});
  assert.equal(await actor(),'KIKO');
  await photo('aviso');const before=await inventory();
  await Promise.all([page.waitForEvent('load'),tap('applyUpdate')]);
  await ready();
  assert.equal(await actor(),'LEO');assert.equal(await page.evaluate(()=>actors[selected].skin),5);
  const after=await inventory();assert.deepEqual(after,before);
  const installedV101=await checkCache(v101);
  await photo('despues');
  offline=true;await context.setOffline(true);await loadOffline('despues');
  assert.deepEqual(await inventory(),before);
  assert.equal(await actor(),'LEO');await tap('prev');assert.equal(await actor(),'DANI');
  assert.equal(await page.evaluate(()=>actors[selected].skin),3);
  const catalog=await page.evaluate(()=>suitNames);
  assert.deepEqual(catalog.map(h=>h.length),[11,11]);
  assert.equal(catalog[0][10],'Dragón Imperial');assert.equal(catalog[1][10],'Fénix');
  await tap('skins');await tap('suit10');
  await page.waitForFunction(()=>suitIndex===10&&actors[selected].skin===10);
  await tap('buySuit');await tap('applySuit');
  await page.waitForFunction(()=>prefs.equipped[0]===10&&!purchaseBusy);
  await photo('compra');
  const newLook=await inventory();
  assert.equal(newLook.coins,before.coins-300000);
  assert.deepEqual(newLook.fragments,before.fragments);assert.equal(newLook.tickets,before.tickets);
  assert.deepEqual(newLook.equipped,[10,5]);assert.deepEqual(newLook.owned,[[0,3,10],[0,5]]);
  await loadOffline('compra');
  assert.deepEqual(await inventory(),newLook);
  assert.equal(await actor(),'DANI');assert.equal(await page.evaluate(()=>actors[selected].skin),10);
  await page.evaluate(()=>startGame(208));
  await page.waitForFunction(()=>mode==='run'&&run.d>4);
  assert(await page.evaluate(()=>actors[selected].skin===10&&bruja92.activa&&boss.root.visible));
  await photo('carrera');
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.deepEqual(missing,[]);
  const report={browser:browser.version(),profile:'Perfil sintético invitado en Edge con emulación táctil 390 × 844',scope,
   update:{from:v10.release,to:v101.release,installedV10,installedV101,blockedWhileRunning:true,confirmedInMenu:true,foreignCachePreserved:true},
   sameInventory:true,before,after,names:['Dani','Leo'],catalog,offlineLoads:3,offlinePurchase:{skin:catalog[0][10],coins:newLook.coins,equipped:newLook.equipped,owned:newLook.owned,persisted:true,fragmentsPreserved:true},
   gameplayOffline:true,blocked,errors,external,missing};
  fs.writeFileSync(path.join(__dirname,'actualizacion-web.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify({...report,before:undefined,after:undefined}));
 }finally{
  if(browser)await browser.close();
  server.closeAllConnections();server.close()
 }
}
main().catch(err=>{console.error(err);process.exitCode=1});
