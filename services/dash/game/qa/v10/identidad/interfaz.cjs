'use strict';
// Edge en un perfil efímero. Web Share y portapapeles simulados.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const launch=require('../../browser.cjs'),{createApp}=require('../../../integracion/servidor.cjs');
const {client}=require('../../../integracion/pruebas.cjs'),{token}=require('../../../integracion/reglas.cjs');
const checks=[],errors=[],ok=s=>{checks.push(s);console.log(s)};
const source=process.argv.includes('--fuentes');
async function test(){
 const key=token(),app=createApp({testKey:key});
 let browser;
 try{
  browser=await launch();
  const origin=await app.listen(0);
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message));
  p.on('request',req=>{if(!req.url().startsWith(origin+'/')&&/^https?:/i.test(req.url()))errors.push('Solicitud externa inesperada')});
  if(source)await p.route(origin+'/dash/**',async route=>{
   const f=new URL(route.request().url()).pathname.slice(6)||'index.html';
   if(!/^(?:(?:assets|src|vendor)\/)?[a-zA-Z0-9_.-]+$/.test(f))return route.abort();
   return route.fulfill({path:path.join(__dirname,'../../..',f)})
  });
  await p.addInitScript(()=>{
   globalThis.shares=[];
   Object.defineProperty(navigator,'share',{configurable:true,value:async({text,url,files})=>shares.push({text,url,size:files?.[0].size,type:files?.[0].type})});
   Object.defineProperty(navigator,'canShare',{value:()=>true});
   Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>globalThis.copied=text}})
  });
  const remote=client(origin,key),login=await remote.login('player');
  app.db.prepare("UPDATE players SET profile=json_set(profile,'$.coins',50020) WHERE uid=?").run(login.user.uid);
  const snap=name=>p.screenshot({path:path.join(__dirname,name+'.png')});
  const tap=async id=>{await p.tap('#'+id);await p.waitForFunction(()=>!dashAccount.busy)};
  await p.goto(origin+'/');await p.fill('#key',key);await p.click('#test button');
  await p.waitForURL('**/dash/?cuenta=1');
  await p.waitForSelector('#omitProfile');await snap('primer-acceso');
  await tap('omitProfile');assert.equal((await remote('profile',{})).rev,0);
  await tap('ranking');await tap('profile');
  await p.fill('#alias','Adm_1n');await tap('saveAlias');
  await p.waitForFunction(()=>$('aliasMessage')?.textContent.includes('insultos'));
  await p.fill('#alias','Cubana10');await p.selectOption('#province','15');await tap('saveAlias');
  await p.waitForSelector('#board1');
  assert.equal((await remote('profile',{})).profile.coins,50020);
  ok('Se puede omitir el perfil, corregir un nombre rechazado y elegir gratis.');
  await tap('profile');await p.fill('#alias','Tocororo10');await tap('saveAlias');
  await p.waitForSelector('#confirmAlias');await snap('confirmar');
  await tap('editAlias');assert.equal((await remote('profile',{})).profile.coins,50020);
  await tap('saveAlias');await tap('confirmAlias');await p.waitForSelector('#board1');
  assert.equal((await remote('profile',{})).profile.coins,20);
  await tap('profile');await p.fill('#alias','Cocotero10');await tap('saveAlias');
  assert.match(await p.textContent('#aliasMessage'),/faltan/);await tap('back');
  ok('Confirmación independiente, vuelta sin pagar, descuento y aviso de saldo insuficiente.');
  for(const id of ['board1','measure2','period2','equalStart'])await tap(id);
  await p.waitForFunction(()=>['end','syncError'].includes(dialog)&&!dashAccount.busy,null,{timeout:65000});
  assert.equal(await p.evaluate(()=>dialog),'end');
  await tap('shareResult');await p.waitForSelector('#sendRace');
  assert.equal(await p.evaluate(()=>shares.length),0);
  await p.waitForFunction(()=>$('racePicture').naturalWidth===1080);
  const src=await p.getAttribute('#racePicture','src');
  fs.writeFileSync(path.join(__dirname,'tarjeta.jpg'),Buffer.from(src.split(',')[1],'base64'));
  await snap('compartir');await tap('sendRace');await tap('copyGame');
  const {copied,shares}=await p.evaluate(()=>({copied,shares}));
  assert.equal(copied,'https://dlaenvios.com/dash/');
  assert.equal(shares.length,1);assert.equal(shares[0].url,copied);
  assert.match(shares[0].text,/Tocororo10 por Isla de la Juventud/);
  assert.match(shares[0].text,/puntos de Copa.*m con DANI en La Habana/);
  assert.equal(shares[0].type,'image/jpeg');assert(shares[0].size>30000);
  assert(!shares[0].text.includes(login.user.uid));assert(!JSON.stringify(shares).includes('cuenta='));
  await tap('back');await p.waitForSelector('#shareResult');
  await p.evaluate(()=>Object.defineProperty(navigator,'share',{value:undefined}));
  await tap('shareResult');await p.waitForSelector('#saveRace');
  assert.equal(await p.locator('#sendRace').count(),0);
  await tap('back');await tap('exit');
  ok('Copa reproducida, vista previa local y enlace fijo. Se simuló Web Share con JPEG y se probó la alternativa sin compartir.');
  await tap('ranking');await p.waitForSelector('.pos.scored');
  assert.equal(await p.locator('.pos').count(),16);await snap('ranking');
  await tap('profile');assert(await p.locator('#province').isDisabled());
  await p.uncheck('#boardVisible');await tap('saveAlias');await p.waitForSelector('#board1');
  assert.equal(await p.locator('.pos.scored').count(),0);
  await p.setViewportSize({width:320,height:620});await tap('profile');
  assert(await p.evaluate(()=>$('card').scrollWidth<=$('card').clientWidth));await snap('privacidad');
  ok('Dieciséis territorios, provincia bloqueada, ocultación voluntaria y pantalla estrecha.');
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(__dirname,'interfaz.json'),JSON.stringify({source,checks,errors},null,2)+'\n')
 }catch(e){console.error(errors);throw e}
 finally{if(browser)await browser.close();await app.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1});
