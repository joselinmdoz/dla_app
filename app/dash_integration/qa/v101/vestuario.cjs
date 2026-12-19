'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const launch=require('../browser.cjs');
const target=pathToFileURL(path.join(__dirname,'../../web/dash/index.html')).href;
(async()=>{
 const b=await launch(),results={errors:[],dims:[],names:[]};
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',offline:true});
  p.on('pageerror',e=>{console.error(e.message);results.errors.push(e.message)});
  p.setDefaultTimeout(15000);
  const shot=k=>p.screenshot({path:path.join(__dirname,'vestuario-'+k+'.jpg'),quality:95});
  const touch=key=>p.tap('#'+key);
  const ready=async()=>{await p.waitForSelector('#play');await p.evaluate(()=>document.fonts.ready)};
  const check=async (h,id)=>{
   const look=await p.evaluate(()=>({id:suitIndex,actor:actors[selected].skin,hero:selected,title:document.querySelector('.browse b').textContent,
    type:document.querySelector('.suitSheet').dataset.tier, count:document.querySelectorAll('.strip button').length,actions:document.querySelectorAll('#confirmSuit').length,active:document.querySelector('.strip [aria-pressed=true]').id}));
   assert.equal(look.id,id);assert.equal(look.actor,id);assert.equal(look.hero,h);assert.equal(look.count,11);
   assert.equal(look.active,'suit'+id);assert.equal(Number(look.type),id>5?id-5:id);if(id>=6)assert.equal(look.actions,0);
   return look.title
  };
  const dims=async(w,h,id)=>{
   await p.setViewportSize({width:w,height:h});await touch('suit'+id);
   const r=await p.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect(),card=document.getElementById('card');
    const range=document.createRange();range.selectNodeContents(document.querySelector('.browse b'));
    const title=range.getBoundingClientRect();
    return {w:innerWidth,h:innerHeight,id:suitIndex,overflowX:card.scrollWidth-card.clientWidth,overflowY:card.scrollHeight-card.clientHeight,
     gap:Math.floor(Math.min(rect('#suitNext').left-title.right,title.left-rect('#suitPrev').right)),minW:Math.floor(rect('#suit10').width),minH:Math.floor(rect('#suit10').height)}
   });
   results.dims.push(r);console.log('dim',JSON.stringify(r));
   await shot(w+'-'+id);
  };
  await p.goto(target);await ready();
  assert.equal(await p.evaluate(()=>!!dashAccount.active),false);
  await touch('skins');await check(0,0);
  await touch('suitPrev');await check(0,10);assert.ok(await p.isDisabled('#buySuit'));
  await touch('suitNext');await check(0,0);
  for(const pair of [[320,568],[390,844],[844,390],[1366,768]]){
   await dims(...pair,8);await dims(...pair,5)
  }
  await p.setViewportSize({width:390,height:844});
  await p.evaluate(()=>{prefs.coins=1300000;prefs.tickets=100;storePrefs();});
  for(const h of [0,1]){
   if(h)await touch('suitHero');
   for(let i=0;i<=10;i++){
    await touch('suit'+i);const title=await check(h,i);results.names.push(title);
    if(!i)continue;
    if(i<6){assert.ok(await p.isEnabled('#confirmSuit'));continue}
    const before=await p.evaluate(()=>prefs.coins);
    assert.ok(await p.isEnabled('#buySuit'));if(i===10)await shot(h?'fenix':'dragon');
    await touch('buySuit');await touch('cancelSuit');assert.equal(await p.evaluate(()=>prefs.coins),before);
    await touch('buySuit');await touch('applySuit');
    await p.waitForFunction(id=>prefs.equipped[selected]===id&&!purchaseBusy,i);
    assert.equal(await p.evaluate(()=>prefs.coins),before-[15000,35000,75000,150000,300000][i-6]);
    assert.equal(await p.evaluate(()=>prefs.tickets),100);
   }
  }
  await p.reload();await ready();await touch('skins');await check(1,10);
  const persisted=await p.evaluate(()=>({owned:prefs.owned,equipped:prefs.equipped,balance:prefs.coins,tickets:prefs.tickets}));
  assert.deepEqual(persisted,{owned:[[0,6,7,8,9,10],[0,6,7,8,9,10]],equipped:[10,10],balance:150000,tickets:100});
  results.persisted=persisted;
  await touch('suit9');await touch('applySuit');await p.waitForFunction(()=>prefs.equipped[selected]===9&&!purchaseBusy);
  assert.equal(await p.evaluate(()=>prefs.coins),150000);
  await touch('suit3');await touch('confirmSuit');await touch('applySuit');
  await p.waitForFunction(()=>prefs.equipped[selected]===3&&!purchaseBusy);
  results.oldCanje=await p.evaluate(()=>[prefs.coins,prefs.tickets]);assert.deepEqual(results.oldCanje,[150000,97]);
  assert.ok(results.dims.every(v=>v.overflowX===0&&v.gap>=0));assert.deepEqual(results.errors,[]);
  console.log('OK',results.names.length,'apariencias, 10 compras, inventario restaurado, 1 canje antiguo');
 }finally{fs.writeFileSync(path.join(__dirname,'vestuario.json'),JSON.stringify(results,null,2));await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
