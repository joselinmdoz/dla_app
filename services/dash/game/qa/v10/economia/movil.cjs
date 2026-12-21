'use strict';
// Perfil nuevo de Edge en memoria. Las peticiones solo leen fuentes locales.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const launch=require('../../browser.cjs');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
const lab='http://coleccion.invalid/dash/',root=path.resolve(__dirname,'../../..');
const report={errors:[],sizes:[]},file=name=>path.join(__dirname,name);
(async()=>{
 const b=await launch();
 try{
  const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});
  await c.route('**/*',r=>{
   const url=r.request().url();
   if(!url.startsWith(lab))return r.abort();
   const name=url.slice(lab.length).split('?')[0]||'index.html';
   if(!/^(index\.html|manifest\.webmanifest|(?:assets|src|vendor)\/[\w.-]+)$/.test(name))return r.abort();
   return r.fulfill({path:path.join(root,name),contentType:mime[path.extname(name)]})
  });
  await c.addInitScript(()=>window.requestAnimationFrame=f=>window.stepView=f);
  c.on('page',p=>{
   p.on('pageerror',e=>report.errors.push(e.stack));
   p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())});p.setDefaultTimeout(12000)
  });
  const p=await c.newPage(),tap=id=>p.tap('#'+id),wait=()=>p.waitForFunction(()=>!opening&&!purchaseBusy,null,{polling:50});
  const snap=async name=>{
   await p.evaluate(async()=>{await document.fonts.ready;draw(.01)});
   await p.screenshot({path:file(name+'.jpg'),quality:92})
  };
  await p.goto(lab);
  await p.evaluate(()=>{
   const old={...prefs,coins:62800,owned:[[0,3],[0,4]],equipped:[3,4],earned:9,opened:1,tickets:6};
   delete old.fragments;localStorage.setItem(keyName,JSON.stringify(old))
  });
  await p.reload();
  report.legacy=await p.evaluate(()=>[prefs.coins,prefs.owned,prefs.equipped,pendingCount(),prefs.tickets,dashEconomy.total(prefs)]);
  assert.deepEqual(report.legacy,[62800,[[0,3],[0,4]],[3,4],8,6,0]);
  await tap('skins');await tap('suit5');await tap('confirmSuit');await snap('confirmar-legado');await tap('applySuit');await wait();
  await p.reload();
  assert.deepEqual(await p.evaluate(()=>[prefs.coins,prefs.tickets,prefs.equipped[0],prefs.guestRewards.length]),[62800,0,5,1]);
  await p.evaluate(()=>{prefs.fragments[0][1]=3;prefs.fragments[1][2]=10;storePrefs()});
  for(const [width,height] of [[390,844],[320,568],[844,390],[1024,768],[1366,768]]){
   await p.setViewportSize({width,height});await p.evaluate(()=>{resize();configure();layoutMenu()});
   await tap('skins');await tap('suit1');await snap('vestuario-'+width);
   const measure=()=>p.evaluate(()=>[$('card').scrollWidth-$('card').clientWidth,$('card').scrollHeight-$('card').clientHeight]);
   const suit=await measure();await tap('closePanel');await tap('boxes');await snap('cajas-'+width);
   report.sizes.push({width,height,suit,boxes:await measure()});await tap('back')
  }
  await p.setViewportSize({width:390,height:844});await p.evaluate(()=>{resize();layoutMenu()});
  await tap('skins');await tap('suit1');await tap('buySuit');await snap('confirmar-monedas');await tap('cancelSuit');
  assert.equal(await p.evaluate(()=>prefs.coins),62800);await tap('buySuit');await tap('applySuit');await wait();
  await tap('suitHero');await tap('suit2');await snap('canje');await tap('confirmSuit');await tap('applySuit');await wait();
  await p.reload();report.post=await p.evaluate(()=>[prefs.coins,prefs.equipped,prefs.fragments[0][1],prefs.fragments[1][2],prefs.guestRewards.map(prizeSummary)]);
  assert.deepEqual(report.post.slice(0,4),[47845,[1,2],0,0]);
  await p.evaluate(()=>{
   // Solo en esta página, una caja determinada para verificar animación e historial.
   const values=[0,60,0,1];fairInt=()=>values.shift()
  });
  await tap('boxes');await tap('oneBox');await wait();await p.evaluate(()=>draw(.68));await snap('fichas');
  await tap('dropSuit');assert.deepEqual(await p.evaluate(()=>[selected,suitIndex,dialog]),[0,3,'skins']);
  await p.reload();report.drop=await p.evaluate(()=>[prefs.coins,prefs.lastPrize,prizeSummary(prefs.guestRewards[0])]);
  assert.equal(report.drop[0],47945);
  report.rollback=await p.evaluate(()=>{
   const before=JSON.stringify(prefs),save=Storage.prototype.setItem;
   Storage.prototype.setItem=()=>{throw Error('Sin espacio')};
   try{return [claimBoxes(2,1),wearPurchase(0,2,'coins'),before===JSON.stringify(prefs)]}finally{Storage.prototype.setItem=save}
  });
  assert.deepEqual(report.rollback,['storage','storage',true]);
  const q=await c.newPage();await q.goto(lab);
  const claim=page=>page.evaluate(()=>walletTurn(()=>claimBoxes(2,1)));
  report.concurrentBox=await Promise.all([claim(p),claim(q)]);
  assert.equal(report.concurrentBox.filter(a=>a==='changed').length,1);
  await p.reload();await q.reload();
  const purchase=page=>page.evaluate(()=>walletTurn(()=>wearPurchase(0,2,'coins')));
  report.concurrentPurchase=await Promise.all([purchase(p),purchase(q)]);
  assert.deepEqual([...report.concurrentPurchase].sort(),['changed','ok']);await q.close();await p.reload();
  const coins=report.drop[0]+report.concurrentBox.find(x=>typeof x==='object').coins-35000;
  assert.deepEqual(await p.evaluate(()=>[prefs.coins,prefs.equipped[0],pendingCount()]),[coins,2,6]);
  await tap('boxes');await tap('allBoxes');await wait();await p.reload();
  assert.equal(await p.evaluate(()=>pendingCount()),0);
  await tap('wallet');await tap('filter-history');await snap('historial');
  assert.deepEqual(report.errors,[]);
  assert.ok(report.sizes.every(s=>[...s.suit,...s.boxes].every(n=>n<=1)),'Panel desbordado')
 }catch(e){report.errors.push(e.stack);process.exitCode=1}
 finally{await b.close();fs.writeFileSync(file('movil.json'),JSON.stringify(report,null,2)+'\n');console.log(report)}
})().catch(e=>{console.error(e);process.exitCode=1})
