'use strict';
// Solo se crean bases SQLite en memoria, sesiones ficticias y contextos aislados.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),crypto=require('node:crypto');
const launch=require('../qa/browser.cjs'),{createApp}=require('./servidor.cjs');
const out=path.resolve(__dirname,'../qa/v10/premios');fs.mkdirSync(out,{recursive:true});
const report={checks:[],screens:[],errors:[],warnings:[],network:[],camera:'simulada con MediaStream de canvas. Sin acceso a dispositivos.'};
const check=name=>{report.checks.push(name);console.log(name)};
const shot=async(p,key)=>{
 await p.evaluate(()=>document.fonts.ready);
 const result=await p.evaluate(()=>({width:innerWidth,content:document.documentElement.scrollWidth,screen:document.querySelector('h1')?.textContent}));
 const file='panel-'+key+'.png';await p.screenshot({path:path.join(out,file)});report.screens.push({file,...result});
 assert.equal(result.width,result.content,'Exceso de ancho en '+key)
};
async function suite(b){
 const key=crypto.randomBytes(40).toString('base64url'),app=createApp({dbPath:':memory:',testKey:key});
 try{
  const data=await app.fixtures(),origin=await app.listen(0);
  async function session(as,mobile=false){
   const c=await b.newContext({viewport:mobile?{width:390,height:844}:{width:1344,height:866},isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
   c.setDefaultTimeout(5400);
   const res=await c.request.post(origin+'/api/test/login',{headers:{Origin:origin},data:{key,as}});
   assert.equal(res.status(),200);
   const page=await c.newPage();
   page.on('console',m=>{if(m.type()==='error'&&!m.text().startsWith('Failed to load resource:'))report.errors.push(m.text())});
   page.on('pageerror',e=>report.errors.push(e.message));
   page.on('request',r=>{if(r.url().startsWith('http')&&!r.url().startsWith(origin+'/'))report.network.push(r.url())});
   await page.goto(origin+'/panel/');
   if(['staff','staff2','admin'].includes(as))await page.waitForSelector(as==='admin'?'#totals .stat':'#code');
   return page
  }
  const denied=await session('none');assert.equal(denied.url(),origin+'/');await denied.context().close();
  check('Sin permiso redirige al acceso');
  const p=await session('admin'),staff=await session('staff',true);
  const post=async (page,route,body)=>{
   const req=page.context().request;
   const {csrf}=await (await req.get(origin+'/api/session')).json();
   return req.post(origin+'/api/'+route,{data:body,headers:{Origin:origin,'X-CSRF':csrf}})
  };
  assert.equal(app.db.prepare('PRAGMA user_version').get().user_version,4);
  const client=await session('available',true);
  await client.goto(origin+'/dash/?cuenta=1');
  await client.tap('#omitProfile',{timeout:20000});await client.tap('#wallet');
  await client.waitForFunction(()=>document.querySelector('.dlaCoupon canvas')?.height>200);
  await client.addScriptTag({url:origin+'/qr/jsQR.js'});
  const verified=await client.evaluate(()=>{
   const card=document.querySelector('.dlaCoupon'),c=card.querySelector('canvas');
   const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height);
   return {code:jsQR(pixels.data,c.width,c.height)?.data,visible:card.textContent}
  });
  assert.equal(verified.code,data[0].code);assert(verified.visible.includes(data[0].uid));
  assert(verified.visible.includes('DLA-12'));assert(verified.visible.includes('12×12×12'));
  assert(verified.visible.includes('NO CANJEABLE'));await client.context().close();
  check('Cartera de 004 sin elegir apodo, titular, producto y QR coincidente');
  const {defaults}=await (await post(p,'admin/campaigns',{})).json();
  assert.equal((await post(p,'admin/configure',{...defaults,weights:[91799,8000,50,50,50,50,1]})).status(),400);
  assert.equal((await post(p,'admin/configure',{...defaults,products:[defaults.products[4],...defaults.products.slice(1)]})).status(),422);
  const model=(await (await post(p,'admin/simulate',{})).json()).defaults;
  assert.equal((await post(p,'admin/simulate',{a:model,b:{...model,p15:200}})).status(),400);
  for(const route of ['admin/stats','admin/export','admin/configure','admin/simulate','admin/accounts','admin/alias'])
    assert.equal((await post(staff,route,{})).status(),403);
  check('HTTP rechaza pesos, cambio de categoría y operaciones administrativas de empleados');
  await shot(p,'resumen');
  await p.setViewportSize({width:390,height:844});await shot(p,'resumen-390');
  await p.setViewportSize({width:1344,height:866});
  assert.equal(await staff.locator('nav button:visible').count(),0);
  assert.equal(await staff.locator('[data-admin]:visible').count(),0);
  await shot(staff,'canjes-390');
  await p.click('[data-screen="tickets"]');await p.waitForSelector('#issues tr td');
  assert.equal(await p.locator('#issues tbody tr').count(),2);await shot(p,'cupones');
  await p.click('#filterToggle');await p.selectOption('#stateFilter','available');
  await p.click('#filters button:not(#clear)');
  await p.waitForFunction(()=>document.querySelectorAll('#issues tbody tr').length===1);
  await p.waitForSelector('[data-export="coupons"]:enabled');
  const [d]=await Promise.all([p.waitForEvent('download'),p.click('[data-export="coupons"]')]);
  const csv=fs.readFileSync(await d.path(),'utf8');
  assert(csv.includes(data[0].couponId)&&!csv.includes(data[0].code)&&!csv.includes(data[1].couponId));
  check('Filtro de estado y CSV sin código público');
  await p.click('#clear');await p.waitForFunction(()=>document.querySelectorAll('#issues tbody tr').length===2);
  await p.click('[data-screen="campaign"]');await p.waitForSelector('#campaignForm:not([inert])');
  await p.click('#newCampaign');await p.fill('#name','Prueba aislada');
  assert.equal(await p.locator('#weights input[id^=weight]').count(),0);
  assert.deepEqual(await p.locator('#weights b').allTextContents(),['91,799 %','8,000 %','0,050 %','0,050 %','0,050 %','0,050 %','0,001 %']);
  assert.equal(await p.locator('#product4 option').count(),2);
  assert.equal(await p.inputValue('#product4'),'DLA-15');
  await p.selectOption('#product1','');assert(await p.isDisabled('#enabled1'));
  await p.click('#active');await p.fill('#budget','25.25');
  await p.click('#save');await p.click('#accept');await p.waitForFunction(()=>document.getElementById('campaignSummary').textContent.includes('activa'));
  await shot(p,'campana');
  const saved=app.db.prepare("SELECT * FROM prize_current WHERE json_extract(config,'$.active')=1").get();
  assert.equal(JSON.parse(saved.config).budget,2525);
  assert.equal(JSON.parse(saved.config).products[1],null);assert.equal(JSON.parse(saved.config).enabled[1],false);
  await p.waitForSelector('#toast',{state:'hidden'});
  await p.locator('#weights').evaluate(el=>el.scrollIntoView({block:'center'}));await shot(p,'productos');
  await p.uncheck('#active');await p.click('#save');await p.click('#accept');
  await p.waitForFunction(()=>document.querySelectorAll('#history tbody tr').length===2);
  assert(!Object.hasOwn(JSON.parse(saved.config),'weights'));check('Pesos de solo lectura, configuración y pausa con dos revisiones');
  for(let width of [320,390,844,1000]){
   await p.setViewportSize({width,height:width===844?390:844});await shot(p,'campana-'+width)
  }
  await p.setViewportSize({width:390,height:844});
  await p.waitForSelector('#toast',{state:'hidden'});
  await p.locator('#weights').evaluate(el=>el.parentNode.scrollIntoView({block:'start'}));await shot(p,'productos-390');
  await p.setViewportSize({width:1344,height:866});
  await p.click('[data-screen="sim"]');await p.waitForSelector('.modelOut .modelRow');
  assert.equal(await p.locator('#model-a-p15,#model-a-ticketWeight').count(),0);
  await p.fill('#model-b-runs','6');await p.click('#model-compare');
  await p.waitForSelector('.modelOut .modelRow');await shot(p,'simular');
  for(const width of [320,390]){
   await p.setViewportSize({width,height:844});await shot(p,'simular-'+width)
  }
  check('Simulador sin edición de probabilidades y proyección por rareza');
  const uid=data[0].uid;
  app.tx(()=>app.game.action({uid,role:'player'},'identity',{op:crypto.randomUUID(),rev:app.game.row(uid).rev,
    data:{alias:'Estrella',team:0,price:0,visible:true}}));
  const coins=app.game.row(uid).profile.coins;
  await p.click('[data-screen="players"]');await p.waitForSelector('#counts .row');await shot(p,'jugadores-390');
  await p.setViewportSize({width:1344,height:866});await shot(p,'jugadores');
  await p.click('[data-group="heroes"]');await p.waitForSelector('#heroes table');
  assert.equal(await p.locator('#heroes tbody tr').count(),2);
  await p.fill('#playerSearch','Estrella');await p.click('#lookupPlayer button');await p.click('#accounts button');
  await p.fill('#newAlias','Lucero');await p.click('#accept');assert(await p.isVisible('#confirm'));
  await p.fill('#aliasReason','Ensayo de moderación de apodos');await shot(p,'correccion');
  await p.click('#accept');await p.waitForFunction(()=>document.getElementById('accounts').textContent.includes('Lucero'));
  assert.equal(app.game.row(uid).profile.alias,'Lucero');assert.equal(app.game.row(uid).profile.coins,coins);
  check('Corrección administrativa con motivo, sin cobro y visible en búsqueda');
  for(const table of ['summary','provinces','maps','heroes','skins']){
   const [file]=await Promise.all([p.waitForEvent('download'),p.click('[data-export="'+table+'"]')]);
   assert(fs.statSync(await file.path()).size>10);assert(!fs.readFileSync(await file.path(),'utf8').includes(data[0].code))
  }
  check('Resumen, provincias, personajes, mapas y diseños exportables');
  await p.click('[data-screen="scan"]');await p.fill('#code','PRUEBA'+'A'.repeat(26));await p.click('#lookup');
  await p.waitForSelector('#error:visible');assert.equal(await p.locator('#verify').count(),0);
  check('Código inexistente no ofrece canje');
  await p.fill('#code',data[1].code.toLowerCase().replace(/(.{4})/g,'$1 '));await p.click('#lookup');
  await p.waitForSelector('#outcome [data-tone="redeemed"]');assert.equal(await p.locator('#verify').count(),0);
  check('Consulta manual y cupón previamente usado');
  // Generar el mismo QR que utiliza la cartera, con el recurso local real.
  await staff.addScriptTag({url:origin+'/qr/qrcode.js'});
  const encoded=code=>staff.evaluate(code=>{
   const qr=qrcode(0,'Q');qr.addData(code,'Alphanumeric');qr.make();
   const canvas=document.createElement('canvas');canvas.width=canvas.height=704;
   const ctx=canvas.getContext('2d'),n=qr.getModuleCount();ctx.fillStyle='#fff';ctx.fillRect(0,0,704,704);
   const doc=document.createElement('canvas');doc.width=doc.height=12*n;
   const m=doc.getContext('2d');m.fillStyle='#fff';m.fillRect(0,0,doc.width,doc.height);m.fillStyle='#101117';
   for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(qr.isDark(i,j))m.fillRect(j*12,i*12,12,12);
   ctx.translate(352,352);ctx.rotate(.204);ctx.drawImage(doc,-n*6,-n*6);
   window.qrTest=canvas;return canvas.toDataURL().split(',')[1]
  },code);
  const calls=[];
  staff.on('request',r=>{if(r.url().startsWith(origin+'/api/staff/'))calls.push(new URL(r.url()).pathname)});
  const bogus=await encoded('AJENO123');
  await staff.setInputFiles('#imageFile',{name:'otro.png',mimeType:'image/png',buffer:Buffer.from(bogus,'base64')});
  await staff.waitForFunction(()=>document.getElementById('scanState').textContent.includes('no corresponde'));
  assert.deepEqual(calls,[]);check('QR ajeno rechazado sin enviar al servidor');
  const png=await encoded(data[0].code);
  await staff.setInputFiles('#imageFile',{name:'cupon.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await staff.waitForSelector('#verify');assert.deepEqual(calls,['/api/staff/query']);
  assert((await staff.locator('#outcome').textContent()).includes(data[0].uid));
  await shot(staff,'validado-390');check('QR inclinado de imagen leído por jsQR y consultado sin canje');
  await staff.evaluate(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Prueba de denegación','NotAllowedError')}});
  await staff.click('#startScan');await staff.waitForFunction(()=>document.getElementById('scanState').textContent.includes('denegado'));
  assert.equal(await staff.locator('#code').isEnabled(),true);
  check('Permiso de cámara denegado conserva la entrada manual');
  await staff.evaluate(()=>{
   window.requests=0;
   navigator.mediaDevices.getUserMedia=async options=>{
    if(options.audio!==false)throw Error('Solicitud de sonido incorrecta');
    requests++;
    window.fake=qrTest.captureStream(10);
    setTimeout(()=>qrTest.getContext('2d').fillRect(2,2,1,1),180);
    return fake
   }
  });
  assert.equal(await staff.evaluate(()=>requests),0);
  await staff.click('#startScan');
  await staff.waitForFunction(()=>window.requests===1&&window.fake.getTracks()[0].readyState==='ended');
  await staff.waitForSelector('#verify');
  assert.deepEqual(calls,['/api/staff/query','/api/staff/query']);
  check('Cámara simulada por MediaStream, activación expresa y apagado al leer');
  await staff.click('#verify');await staff.click('#accept');
  assert.equal(await staff.locator('#confirm').isVisible(),true);await staff.click('#cancel');
  assert(!calls.includes('/api/staff/redeem'));
  check('Sin confirmar y al cancelar no se consume el cupón');
  await staff.context().setOffline(true);await staff.waitForSelector('#offline:visible');
  assert.equal(await staff.locator('#verify').count(),0);await staff.context().setOffline(false);await staff.waitForSelector('#offline',{state:'hidden'});
  check('Desconexión borra la autorización de canje');
  await staff.fill('#code',data[0].code);await staff.click('#lookup');await staff.waitForSelector('#verify');
  await p.fill('#code',data[0].code);await p.click('#lookup');await p.waitForSelector('#verify');
  await shot(p,'validado');
  await Promise.all([staff.click('#verify'),p.click('#verify')]);
  await Promise.all([staff.check('#verified'),p.check('#verified')]);
  await staff.fill('#owner',data[0].uid);await p.fill('#owner',data[0].uid);
  await staff.fill('#reference','ENSAYO-1');await p.fill('#reference','ENSAYO-2');
  await shot(staff,'confirmacion-390');
  const result=await Promise.all([p.waitForResponse(origin+'/api/staff/redeem'),staff.waitForResponse(origin+'/api/staff/redeem'),p.click('#accept'),staff.click('#accept')]);
  assert.deepEqual(result.slice(0,2).map(x=>x.status()).sort(),[200,409]);
  const record=app.db.prepare('SELECT used,employee,reference FROM prize_coupons WHERE id=?').get(data[0].couponId);
  assert(record.used&&record.employee&&['ENSAYO-1','ENSAYO-2'].includes(record.reference));
  check('Dos confirmaciones concurrentes, una sola operación aceptada');
  await p.waitForSelector('#confirm',{state:'hidden'});
  await p.click('[data-screen="audit"]');await p.waitForSelector('#events tr td');await shot(p,'auditoria');
  await p.setViewportSize({width:390,height:844});await shot(p,'auditoria-390');
  for(const s of ['audit','ranking','rewards']){
   if(s==='ranking')await p.click('[data-screen="home"]');
   const [file]=await Promise.all([p.waitForEvent('download'),p.click('[data-export="'+s+'"]')]);
   assert(fs.statSync(await file.path()).size>10)
  }
  check('Auditoría, recompensas y ranking exportables');
  await staff.click('#exit');await staff.waitForURL(origin+'/');
  await staff.goto(origin+'/panel/');assert.equal(staff.url(),origin+'/');
  check('Cierre y retirada del acceso al panel');
  await staff.context().close();await p.context().close()
 }finally{await app.close()}
}
async function testStates(b,expired){
 const key=crypto.randomBytes(40).toString('base64url');
 let shift=0;
 const app=createApp({dbPath:':memory:',testKey:key,clock:()=>Date.now()+shift});
 const p=await b.newPage({viewport:{width:1040,height:800}});
 p.setDefaultTimeout(6000);p.on('pageerror',e=>report.errors.push(e.message));
 try{
  if(expired)shift=-31*86400000;
  const data=await app.fixtures();shift=0;
  const origin=await app.listen(0);
  const res=await p.context().request.post(origin+'/api/test/login',{headers:{Origin:origin},data:{key,as:'admin'}});
  assert.equal(res.status(),200);await p.goto(origin+'/panel/');
  await p.waitForSelector('#totals .stat');
  if(!expired){
   await p.click('[data-screen="tickets"]');
   const current=p.locator('#issues tr').filter({has:p.locator('[data-tone=available]')});
   await current.locator('button').click();
   await p.fill('#reason','Prueba local de revocación');
   await p.click('#accept');await p.waitForSelector('#issues [data-tone=revoked]')
  }
  await p.click('[data-screen="scan"]');await p.fill('#code',data[0].code);await p.click('#lookup');
  await p.waitForSelector('#outcome [data-tone='+(expired?'expired':'revoked')+']');
  assert.equal(await p.locator('#verify').count(),0);
  check(expired?'Cupón vencido sin opción de confirmar':'Revocación confirmada y rechazada en consulta');
  shift=31*60000;await p.fill('#code',data[0].code);await p.click('#lookup');await p.waitForSelector('#loading:visible');
  assert.equal(await p.locator('#layout').isVisible(),false);
  assert(!(await p.locator('body').textContent()).includes(data[0].uid))
 }finally{await p.context().close();await app.close()}
}
(async()=>{
 const b=await launch();report.browser=b.version();
 try{await suite(b);await testStates(b,false);await testStates(b,true);check('Expiración de sesión oculta información');assert.deepEqual(report.network,[]);assert.deepEqual(report.errors,[])}
 finally{
  await b.close();fs.writeFileSync(path.join(out,'panel.json'),JSON.stringify(report,null,2))
 }
})().catch(e=>{console.error(e);process.exitCode=1});
