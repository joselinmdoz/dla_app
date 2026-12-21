'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
// Requiere playwright-core y su navegador WebKit en el entorno de pruebas.
const {webkit,devices}=require('playwright-core'),launch=require('../browser.cjs');
const dir=path.resolve(process.argv[2]||path.join(__dirname,'../../web/dash'));
(async()=>{
 const results=[];
 for(const [profile,run] of [['iPhone 13',()=>webkit.launch({headless:true})],['Pixel 7',launch]]){
  const b=await run();
  const r={name:profile,version:b.version(),errors:[],purchases:[]};
  try{
   const c=await b.newContext({...devices[profile],serviceWorkers:'block',deviceScaleFactor:1});
   const base='https://prueba.invalid/dash/';
   await c.route('**/*',route=>{
    const url=route.request().url();
    const file=url.slice(base.length).split('?')[0]||'index.html';
    if(!url.startsWith(base)||!/^(?:(assets|src|vendor)\/)?[a-zA-Z0-9.-]+$/.test(file)||file.includes('..')){r.errors.push('Externa o inesperada');return route.abort()}
    return route.fulfill({path:path.join(dir,file)})
   });
   const p=await c.newPage();p.setDefaultTimeout(20000);
   p.on('pageerror',e=>r.errors.push(e.message));
   await p.goto(base);await p.waitForSelector('#play');
   assert.equal(await p.textContent('#actorName'),'DANI');
   assert.equal(await p.evaluate(()=>prefs.coins),0);
   await p.tap('#skins');await p.tap('#suit10');
   assert.ok(await p.isDisabled('#buySuit'));assert.equal(await p.locator('.strip button').count(),11);
   await p.evaluate(()=>{prefs.coins=600000;storePrefs()});
   for(const id of [0,1]){
    if(id)await p.tap('#suitHero');
    await p.tap('#suit10');
    const name=await p.textContent('.browse b');
    assert.equal(name,id?'Fénix':'Dragón Imperial');await p.tap('#buySuit');await p.tap('#applySuit');
    await p.waitForFunction(()=>!purchaseBusy&&prefs.equipped[selected]===10);
    assert.equal(await p.evaluate(()=>prefs.coins),id?0:300000);r.purchases.push(name)
   }
   await p.reload();await p.waitForSelector('#play');
   assert.equal(await p.textContent('#actorName'),'LEO');
   assert.deepEqual(await p.evaluate(()=>prefs.equipped),[10,10]);
   await p.tap('#play');await p.waitForFunction(()=>mode==='intro'||mode==='run');
   if(await p.evaluate(()=>mode==='intro'))await p.tap('#skipScene');
   await p.waitForFunction(()=>mode==='run'&&run.d>3);
   r.racing=await p.evaluate(()=>actors[selected].skin===10&&bruja92.activa);
   assert.ok(r.racing);assert.deepEqual(r.errors,[]);console.log(r);results.push(r)
  }finally{await b.close()}
 }
 fs.writeFileSync(path.join(__dirname,'movil-final.json'),JSON.stringify(results,null,2))
})().catch(err=>{console.error(err);process.exitCode=1})


