'use strict';
// Dos procesos de Edge temporales. Solo el servidor local sirve web/dash.
// Se simula el evento de foco y se adelanta el reloj del laboratorio.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const launch=require('../browser.cjs');
const {createApp}=require('../../integracion/servidor.cjs');
const {client}=require('../../integracion/pruebas.cjs');
const {token,hash}=require('../../integracion/reglas.cjs');
const {fresh}=require('../../integracion/motor.cjs');
const economy=require('../../src/economia.js');
const saveKey='dlaDash.cuba.v6';
const report={database:'SQLite en memoria',source:'web/dash',rules:economy.version,
 focus:'Evento focus simulado en la portada de Edge',checks:[],sessions:[],purchases:[],sync:[],errors:[]};
report.clientSha256=Object.fromEntries(['src/cuenta.js','src/economia.js','src/coleccion.js'].map(
 f=>[f,hash(fs.readFileSync(path.resolve(__dirname,'../../web/dash',f)))]));
const ok=text=>{report.checks.push(text);console.log(text)};
const state=page=>page.evaluate(()=>({
 rev:prefs.revision,actor:selected,alias:prefs.alias,coins:prefs.coins,tickets:prefs.tickets,
 equipped:prefs.equipped,owned:prefs.owned,fragments:prefs.fragments,
 model:actors[selected].skin||0,displayCoins:$('bank').textContent,displayFragments:$('suitBank').textContent
}));
const ready=(page,alias)=>page.waitForFunction(name=>globalThis.dashAccount?.player&&
 !dashAccount.busy&&mode==='home'&&!dialog&&!ui.hidden&&prefs.alias===name,alias);
const focus=page=>page.evaluate(()=>window.dispatchEvent(new FocusEvent('focus')));
const response=(page,route)=>page.waitForResponse(r=>new URL(r.url()).pathname==='/api/'+route);
const click=async(page,id)=>{
 const btn=page.locator('#'+id);
 if(await page.evaluate(()=>navigator.maxTouchPoints>0))await btn.tap();else await btn.click();
 await page.waitForFunction(()=>!dashAccount.busy&&!purchaseBusy)
};
function summary(s){
 const {rev,actor,coins,equipped,owned,fragments,model}=s;
 return {rev,actor,coins,equipped,owned,fragments,model}
}
async function test(){
 const key=token(),browsers=[];
 let now=Date.now();
 const app=createApp({testKey:key,clock:()=>now}),{db}=app;
 try{
  const origin=await app.listen(0);
  const loginViaApi=async(account,alias,coins)=>{
   const api=client(origin,key),{uid}=(await api.login(account)).user;
   const seed=await api('identity',{op:token(),rev:0,data:{alias,team:12,visible:true,price:0}});
   const profile=seed.profile;
   Object.assign(profile,{coins,quality:0,mute:true});
   if(account==='player'){
    profile.fragments[0][1]=2;profile.fragments[1][2]=10;
    profile.fragments[1][1]=3
   }
   db.prepare('UPDATE players SET profile=? WHERE uid=?').run(JSON.stringify(profile),uid);
   return uid
  };
  const main=await loginViaApi('player','Brisa10',53000);
  const other=await loginViaApi('other','Mangle10',820);
  const unchanged=JSON.stringify(app.game.row(other).profile);
  async function open(label,mobile){
   const browser=await launch();browsers.push(browser);
   const viewport=mobile?{width:390,height:844}:{width:960,height:640};
   const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
   page.setDefaultTimeout(30000);
   page.on('pageerror',e=>report.errors.push(e.message));
   page.on('request',req=>{
    if(/^https?:/.test(req.url())&&new URL(req.url()).origin!==origin)report.errors.push('Solicitud externa inesperada en '+label)
   });
   await page.goto(origin+'/');
   const local=economy.migrate({...fresh(),coins:mobile?773:332,actor:1,mute:true,quality:0,
    stamp:'aislado-'+label,alias:'Local'+label,revision:9,tickets:4});
   local.fragments[0][3]=7;
   const raw=JSON.stringify(local);
   await page.evaluate(([name,raw])=>{
    localStorage.setItem(name,raw);localStorage.setItem(name+'.backup',raw)
   },[saveKey,raw]);
   const checkLocal=async()=>{
    const saved=await page.evaluate(name=>[localStorage.getItem(name),localStorage.getItem(name+'.backup')],saveKey);
    for(const copy of saved)assert.equal(hash(copy||''),hash(raw),'Cambió el perfil local de '+label)
   };
   await page.selectOption('#as','player');await page.fill('#key',key);await page.click('#test button');
   await page.waitForURL('**/dash/?cuenta=1');await ready(page,'Brisa10');
   await checkLocal();
   const session=await (await page.context().request.get(origin+'/api/session')).json();
   assert.equal(session.user.uid,main);
   const version=browser.version();
   report.sessions.push({device:label,version,viewport,simulatedMobile:mobile});
   return {page,checkLocal,local,csrf:session.csrf}
  }
  const a=await open('A',false),b=await open('B',true),A=a.page,B=b.page;
  assert.notEqual(a.csrf,b.csrf);
  const start=await state(A);
  assert.deepEqual(summary(start),summary(await state(B)));
  assert.equal(start.coins,53000);assert.equal(start.tickets,0);
  assert.equal(start.displayFragments,'15');assert.equal(start.actor,0);
  report.initial=summary(start);
  ok('Dos navegadores, sesiones distintas para la misma cuenta y dos perfiles locales independientes.');

  async function purchase(page,id,button,method){
   await click(page,'suit'+id);await click(page,button);
   const before=await state(page);
   const [result]=await Promise.all([response(page,'skin'),click(page,'applySuit')]);
   assert.equal(result.status(),200);
   const {receipt}=await result.json();
   assert.equal(receipt.method,method);assert.equal(receipt.id,id);
   assert.match(await page.textContent('.suitNote'),/equipada/);
   await click(page,'back');await ready(page,'Brisa10');
   const after=await state(page);
   assert.equal(after.model,id);
   assert.equal(after.coins,before.coins+receipt.coins);
   assert.equal(after.rev,before.rev+1);
   report.purchases.push({device:page===A?'A':'B',receipt,before:summary(before),after:summary(after)});
   return after
  }
  async function synchronize(target,from,expected){
   const old=await state(target);
   assert(old.rev<expected.rev,'Se requiere una revisión anterior al recuperar el foco');
   const [session,profile]=await Promise.all([response(target,'session'),response(target,'profile'),focus(target)]);
   assert.equal(session.status(),200);assert.equal(profile.status(),200);
   await target.waitForFunction(rev=>prefs.revision===rev&&!dashAccount.busy,expected.rev);
   const current=await state(target);
   assert.deepEqual(summary(current),summary(expected));
   assert.equal(current.displayFragments,expected.displayFragments);
   assert.equal(current.alias,'Brisa10');
   const server=app.game.row(main);
   assert.equal(current.rev,server.rev);
   for(const name of ['owned','fragments','equipped','coins','tickets'])assert.deepEqual(current[name],server.profile[name]);
   report.sync.push({from,to:from==='A'?'B':'A',previous:old.rev,received:summary(current),
    header:{coins:current.displayCoins,fragments:current.displayFragments}});
   await a.checkLocal();await b.checkLocal()
  }
  await click(A,'skins');
  const paid=await purchase(A,1,'buySuit','coins');
  assert.equal(paid.coins,38030);assert.equal(paid.fragments[0][1],0);
  assert.equal(paid.fragments[1][1],3);assert.deepEqual(paid.equipped,[1,0]);
  assert.equal(paid.displayFragments,'13');assert.equal(paid.displayCoins,'38.030');
  await synchronize(B,'A',paid);
  ok('A compró Guajiro de Dani por 15.000 monedas. Dos fichas devolvieron 30 monedas. B recuperó saldo, modelo e inventario al volver a la portada.');
  await click(B,'skins');
  const [preference]=await Promise.all([response(B,'preferences'),click(B,'suitHero')]);
  assert.equal(preference.status(),200);
  await B.waitForFunction(rev=>prefs.revision>rev,paid.rev);
  const exchanged=await purchase(B,2,'confirmSuit','fragments');
  assert.equal(exchanged.coins,38030);assert.equal(exchanged.tickets,0);
  assert.equal(exchanged.fragments[1][2],0);assert.equal(exchanged.fragments[1][1],3);
  assert.deepEqual(exchanged.equipped,[1,2]);assert.deepEqual(exchanged.owned,[[0,1],[0,2]]);
  assert.equal(exchanged.displayFragments,'3');
  await synchronize(A,'B',exchanged);
  ok('B canjeó 10 fichas de Explorador de Leo sin gastar monedas. A recuperó al personaje, los dos diseños y las tres fichas restantes.');
  const receipts=()=>db.prepare("SELECT result FROM commands WHERE uid=? AND kind='skin' ORDER BY rowid")
   .all(main).map(r=>JSON.parse(r.result));
  assert.deepEqual(receipts(),report.purchases.map(p=>p.receipt));
  const stable=JSON.stringify(app.game.row(main).profile);
  await B.reload();await ready(B,'Brisa10');assert.deepEqual(summary(await state(B)),summary(exchanged));
  await click(A,'wallet');await A.waitForSelector('#accountPanel');
  // Se sustituye la sesión en el mismo almacén de cookies que usaría otra pestaña.
  const replacement=await A.context().request.post(origin+'/api/test/login',{headers:{origin},data:{as:'other',key}});
  assert.equal(replacement.status(),200);
  await focus(A);await ready(A,'Mangle10');
  assert.equal((await (await A.context().request.get(origin+'/api/session')).json()).user.uid,other);
  assert.equal((await (await B.context().request.get(origin+'/api/session')).json()).user.uid,main);
  const newAccount=await state(A);
  assert.equal(newAccount.coins,820);assert.deepEqual(newAccount.equipped,[0,0]);
  assert.deepEqual(newAccount.owned,[[0],[0]]);assert.equal(newAccount.displayFragments,'0');
  assert.deepEqual(summary(await state(B)),summary(exchanged));
  await a.checkLocal();await b.checkLocal();
  report.afterUserChange={A:summary(newAccount),B:summary(await state(B))};
  ok('Al cambiar de usuario con la cartera abierta se sustituyó la sesión A. B conservó su inventario incluso tras recargar.');
  now+=31*60000;
  for(const d of [a,b]){
   await focus(d.page);
   await d.page.waitForSelector('#goOffline');
   assert(await d.page.evaluate(()=>dialog==='syncError'&&!dashAccount.player&&!dashAccount.busy&&!$('card').textContent.match(/Mangle10|Brisa10/)));
   assert.equal((await (await d.page.context().request.get(origin+'/api/session')).json()).user,null);
   await d.checkLocal();
   await d.page.click('#goOffline');await d.page.waitForURL('**/dash/?invitado=1');
   await d.page.waitForFunction(alias=>globalThis.dashAccount&&!dashAccount.active&&mode==='home'&&prefs.alias===alias,d.local.alias);
   const guest=await state(d.page);
   for(const field of ['coins','tickets','alias','fragments','owned','equipped'])assert.deepEqual(guest[field],d.local[field]);
   await d.checkLocal()
  }
  assert.equal(stable,JSON.stringify(app.game.row(main).profile));
  assert.equal(unchanged,JSON.stringify(app.game.row(other).profile));
  assert.equal(receipts().length,2);
  report.expiration={simulatedMinutes:31,disconnected:2,localCopiesIntact:4,unchangedServerProfiles:2};
  ok('Tras 31 minutos simulados ambas sesiones vencieron. Los documentos locales y sus respaldos se conservaron byte por byte.');
  assert.deepEqual(report.errors,[])
 }finally{
  await Promise.all(browsers.map(b=>b.close()));await app.close()
 }
}
test().then(()=>{
 fs.writeFileSync(path.join(__dirname,'dispositivos.json'),JSON.stringify(report,null,2)+'\n')
}).catch(e=>{console.error(e);console.error(report.errors);process.exitCode=1});
