'use strict';
// Laboratorio de persistencia aislado. No toca el servidor ni bases del jugador.
// Para comprobar los siete intervalos se fija SOLO el sorteo de esta prueba
// antes de cargar el módulo. No hay modos deterministas en las rutas HTTP.
const {DatabaseSync}=require('node:sqlite'),assert=require('node:assert/strict');
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const random=crypto.randomInt;
let roll=99800;
crypto.randomInt=n=>n===100000?roll:n===100?99:n===2?1:random(n);
const {install}=require('./premios.cjs');
crypto.randomInt=random;
const now=Date.UTC(2026,11,14,12),day=86400000;
const role=(uid,role='staff')=>({uid,role,sid:crypto.randomBytes(32).toString('hex')});
const admin=role('test:admin','admin'),staff=role('test:staff'),second=role('test:staff2');
const player=role('test:player','player');
const output=path.resolve(__dirname,'..','qa','v10','premios');
const summary={environment:'Node SQLite V10 / ensayo aislado',testOnly:true,clock:now,rng:'índices elegidos solo en este ensayo',passed:[],errors:[]};
function test(name,fn){fn();summary.passed.push(name)}
function failure(status,fn){assert.throws(fn,e=>e.status===status)}
function connect(file,create=false){
  const db=new DatabaseSync(file);
  db.exec('PRAGMA busy_timeout=5000;PRAGMA foreign_keys=ON;PRAGMA trusted_schema=OFF;PRAGMA synchronous=FULL');
  if(create)for(const file of fs.readdirSync(path.join(__dirname,'migraciones')).filter(x=>x.endsWith('.sql')).sort())
    db.exec(fs.readFileSync(path.join(__dirname,'migraciones',file),'utf8'));
  require('./identidad.cjs').identity({db});
  const api=install(db);
  const tx=fn=>{
    db.exec('BEGIN IMMEDIATE');
    try{const result=fn();db.exec('COMMIT');return result}
    catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  };
  const command=(route,body={},actor=admin,when=now)=>tx(()=>api.admin(route,body,actor,when));
  const configure=(config,when=now)=>command('admin/configure',config,admin,when).config;
  const settings=()=>command('admin/campaigns').defaults;
  const stats=(body={},when=now)=>command('admin/stats',body,admin,when);
  function add(uid,id,count=1,{eligible=1,guest=0,level=1,start=now,status='done',province=12,map=0,score=55}={}){
    db.prepare("INSERT OR IGNORE INTO players(uid,profile,rev,created,updated,guest,alias_key,board_visible) VALUES(?,?,0,?,?,?,?,1)")
      .run(uid,JSON.stringify({level,alias:uid}),now-1000,now,guest,guest?null:uid);
    db.prepare(`INSERT INTO runs(id,uid,map,hero,level,started,finished,status,score,skill,alias,province,boxes,eligible,seed,version,snapshot,nonce_hash,digest,coins,meters)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,'test','{}',?,'replay',17,100)`).run(id,uid,map,1,level,start,start,status,score,10,uid,province,count,eligible,id);
    db.prepare('INSERT INTO run_rules(id,equalized,contract) VALUES(?,0,?)').run(id,require('../src/economia.js').version);
  }
  function grant(uid,id,count=1,opts={}){
    add(uid,id,count,opts);
    return tx(()=>api.grant(uid,id,count,opts.start||now,true));
  }
  const open=(uid,id,level=1,at=now,upgrade=0)=>tx(()=>api.open(uid,id,level,at,upgrade));
  const query=(code,actor=staff,at=now)=>command('staff/query',{code},actor,at);
  const redeem=(ticket,reference='OP-TEST',actor=staff,at=now,owner='ana')=>command('staff/redeem',{ticket,owner,reference,confirm:true},actor,at);
  return {db,api,tx,command,configure,settings,stats,add,grant,open,query,redeem};
}
if(!isMainThread){
  const {file,action,payload,barrier}=workerData,lock=new Int32Array(barrier);
  const {db,open,redeem}=connect(file);
  parentPort.postMessage({ready:true});
  Atomics.wait(lock,0,0,10000);
  try{
    const result=action==='open'?open(...payload):redeem(...payload);
    parentPort.postMessage({result:result.kind||result.coupon.state});
  }catch(e){parentPort.postMessage({result:e.status||String(e)})}
  finally{db.close()}
}
async function race(file,action,cases){
  const barrier=new SharedArrayBuffer(4),lock=new Int32Array(barrier);
  let ready=0;
  const jobs=cases.map(payload=>new Promise((resolve,reject)=>{
    const w=new Worker(__filename,{workerData:{file,action,payload,barrier}});
    w.on('message',m=>{
      if(m.ready&&++ready===cases.length){Atomics.store(lock,0,1);Atomics.notify(lock,0)}
      if(m.result)resolve(m.result);
    });
    w.once('error',reject);
    w.once('exit',code=>{if(code)reject(new Error('Falló el trabajador '+code))});
  }));
  return (await Promise.all(jobs)).sort();
}
function validation(){
  const {db,api,tx,command,add,configure,settings,stats,grant,open,query,redeem}=connect(':memory:',true);
  const config={...settings(),active:true,perPlayer:10,maximum:50,budget:50000,limits:[20,20,20,20,20]};
  let campaign;
  test('Contrato inmutable y recuento exacto de las 100.000 posiciones',()=>{
    const {policy,category}=require('./distribucion.cjs');
    const counts=[0,0,0,0,0,0,0];
    for(let i=0;i<100000;i++)counts[category(i)]++;
    assert.deepEqual(counts,[91799,8000,50,50,50,50,1]);
    assert.deepEqual(policy.weights,counts);
    assert.throws(()=>policy.weights[0]=99999,TypeError);
    assert.throws(()=>policy.products[0].cents=2000,TypeError);
    for(const bad of [-1,1.5,NaN,100000,'0'])assert.throws(()=>category(bad));
    const {defaults,simulate}=require('./simulador.cjs');
    const scenario={...defaults,players:10000},m=simulate({a:scenario,b:{...scenario,boxes:0}});
    assert.equal(m.a.n,100000);assert.equal(m.a.count,201);assert.equal(m.a.expected,1010);assert.equal(m.a.coinW,91799);
    assert.equal(m.a.ticketWeight,8000);assert.deepEqual(m.a.categories.map(x=>x.units),counts.slice(2));
    assert.equal(m.b.firstPack,null);assert.equal(m.b.count,0);
    for(const edit of [{weights:counts},{p15:1000},{ticketWeight:0},{real:true}]){
      failure(400,()=>simulate({a:scenario,b:{...scenario,...edit}}));
    }
    summary.positions=counts;
  });
  test('Permisos y contrato cerrado',()=>{
    for(const who of [player,role('sin-rol','none'),role('guest','guest')]){
      failure(403,()=>command('staff/query',{code:'PRUEBA'},who));
      failure(403,()=>command('admin/campaigns',{},who));
    }
    for(const route of ['configure','stats','revoke','export','campaigns','accounts'])
      failure(403,()=>command('admin/'+route,{},staff));
    failure(401,()=>command('staff/query',{}, {...staff,sid:null}));
    failure(404,()=>command('admin/arbitrary',{}));
    failure(400,()=>command('admin/campaigns',{owner:'otro'}));
    failure(500,()=>api.admin('admin/stats',{},admin,now));
  });
  test('Desactivado al inicio y sin activación retroactiva',()=>{
    assert.equal(command('admin/campaigns').campaigns.length,0);
    const [a,b]=grant('prev','old',2);
    assert.equal(api.wallet('prev',now).terms,null);
    assert.equal(open('prev',a).kind,'coins');
    campaign=configure(config);
    assert.equal(open('prev',b).kind,'coins');
    assert.equal(api.wallet('prev',now).coupons.length,0);
  });
  test('Cotas de campaña y revisión obsoleta',()=>{
    failure(409,()=>configure(config));
    failure(409,()=>configure({...campaign,revision:2}));
    for(const patch of [{maximum:201},{budget:100001},{perPlayer:0},{ttlDays:91},{start:now+31*day},
      {end:now},{end:now+370*day},{minLevel:98},
      {name:'<script>alterar</script>'},{terms:'ab'},{rules:'Prohibido \\x00'.replace('\\x00','\u0000')}]){
      failure(422,()=>configure({...campaign,...patch}));
    }
    for(const extra of [{real:true},{version:'v11'},{policy:'v10.1'},{weights:[91799,8000,50,50,50,50,1]},{weights:[1,1,99998,0,0,0,0]}])
      failure(400,()=>configure({...campaign,...extra}));
    for(const bad of [null,{id:'DLA-15',cents:1000},{id:'DLA-12',cents:1000},{id:'Otro',cents:500},
                         {id:'DLA-12',cents:500,weight:9999}]){
      failure(422,()=>configure({...campaign,products:[bad,...campaign.products.slice(1)]}));
    }
    failure(400,()=>configure({...campaign,id:'A'}));
  });
  test('Partidas sin validar, cantidades adulteradas y perfiles ajenos',()=>{
    add('ok','invalida',1,{status:'active'});
    add('ok','vacio',0);
    for(const [uid,id,count] of [['ok','invalida',1],['ok','vacio',1],['otro','vacio',0],['ok','falsa',3]])
      failure(409,()=>tx(()=>api.grant(uid,id,count,now)));
    const [id]=grant('ok','única');
    failure(409,()=>tx(()=>api.grant('ok','única',1,now)));
    failure(409,()=>open('prev',id));
    failure(400,()=>open('ok','code'));
    failure(400,()=>open('ok',id,1,now,6));
    assert.equal(api.wallet('ok',now).pending.length,1);
  });
  test('Sin autorización explícita del verificador solo se crean recibos virtuales',()=>{
    add('solo','virtual',1,{});
    tx(()=>api.grant('solo','virtual',1,now));
    assert.equal(db.prepare("SELECT campaign FROM prize_runs WHERE runId='virtual'").get().campaign,null);
  });
  test('Solo virtual para invitado vinculado, retiro y alta anterior a campaña',()=>{
    const [g]=grant('invitado','invitacion',1,{eligible:0,guest:1});
    assert.equal(api.wallet('invitado',now).terms,null);
    db.exec("UPDATE players SET guest=0 WHERE uid='invitado'");
    assert.equal(open('invitado',g).kind,'coins');
    const [r]=grant('retiro','retirada',1,{eligible:0});
    assert.equal(open('retiro',r).kind,'coins');
    const [x]=grant('prev','anterior',1,{start:now-1});
    assert.equal(open('prev',x).kind,'coins');
  });
  const ids=grant('ana','premios',11);
  let issued=[];
  test('Siete franjas y cinco tamaños, descuento de $10 en el último intervalo',()=>{
    roll=91798;
    assert([10,15,20,25,30,35,45,60].map(x=>Math.round(x*1.6)).includes(open('ana',ids[0],1,now,5).amount));
    roll=91799;const drop=open('ana',ids[1]);assert.equal(drop.kind,'tickets');
    assert.equal(drop.hero,1);assert.equal(drop.id,5);assert.equal(drop.amount,5);assert.equal(drop.converted,0);
    roll=99798;assert.equal(open('ana',ids[2]).kind,'tickets');
    for(const [i,n] of [99799,99849,99899,99949,99999].entries()){
      roll=n;const result=open('ana',ids[3+i]);assert.equal(result.kind,'coupon');
      const c=result.coupon;issued.push(c);
      assert.equal(c.owner,'ana');assert.equal(c.sku,i);
      assert.equal(c.box,[12,14,16,18,15].map(x=>[x,x,x].join('×'))[i]);
      assert.equal(c.cents,i===4?1000:500);assert.equal(c.test,true);
      assert.equal(c.version,'v10.1');assert.equal(c.product,campaign.products[i].id);
      assert.equal(c.terms,campaign.terms);assert.equal(c.eligibility,campaign.eligibility);assert.equal(c.rules,campaign.rules);
      assert.match(c.code,/^PRUEBA[A-HJ-NP-Z2-9]{26}$/);
      assert.equal(c.runId,'premios');assert.equal(c.boxId,ids[3+i]);assert.equal(c.created,now);
      assert.equal(c.expires,now+7*day);assert(!('employee' in c));
    }
    assert.equal(new Set(issued.map(c=>c.code)).size,5);
    const w=api.wallet('ana',now);assert.equal(w.history.length,8);assert.equal(w.pending.length,3);
    assert.equal(w.coupons.length,5);assert.deepEqual(w.terms.weights,command('admin/campaigns').policy.weights);
    failure(409,()=>open('ana',ids[5]));
  });
  test('Validación de código, consulta inocua, rol, segunda sesión, confirmación y vencimiento del ticket',()=>{
    const {code}=issued[0];
    failure(400,()=>query('<script>'));
    failure(404,()=>query('PRUEBA'+'A'.repeat(26)));
    const a=query(code.toLowerCase().match(/.{4}/g).join('-'));
    assert.equal(a.coupon.owner,'ana');assert.equal(a.coupon.state,'available');
    assert.equal(a.until,now+120000);
    failure(409,()=>redeem(a.ticket,'OP',second));
    failure(409,()=>redeem(a.ticket,'OP',role(staff.uid)));
    failure(422,()=>command('staff/redeem',{ticket:a.ticket,owner:'ana',confirm:false,reference:'OP-1'},staff));
    failure(422,()=>redeem(a.ticket,'=1+1'));
    failure(422,()=>redeem(a.ticket,''));
    failure(409,()=>redeem(a.ticket,'OP',staff,now,'otro'));
    failure(400,()=>command('staff/redeem',{ticket:a.ticket,reference:'OP',confirm:true},staff));
    failure(409,()=>redeem(a.ticket,'OP',staff,a.until));
    assert.equal(api.wallet('ana',now).coupons.find(c=>c.code===code).state,'available');
  });
  test('Canje único y bloqueo de referencia repetida',()=>{
    const a=query(issued[0].code),b=query(issued[0].code);
    failure(409,()=>redeem(a.ticket));
    const receipt=redeem(b.ticket,'envio-1').coupon;
    assert.equal(receipt.employee,staff.uid);assert.equal(receipt.reference,'ENVIO-1');
    assert.equal(receipt.state,'redeemed');
    failure(409,()=>redeem(b.ticket));
    assert.equal(query(issued[0].code).ticket,null);
    failure(409,()=>redeem(query(issued[1].code).ticket,'Envio-1'));
    assert.equal(api.wallet('ana',now).coupons.find(c=>c.code===issued[0].code).state,'redeemed');
  });
  test('Revocación irrevocable, expiración y actualización de cartera',()=>{
    const [a,b,c]=issued;
    const txB=query(b.code);
    failure(409,()=>command('admin/revoke',{id:a.id,reason:'canjeado'}));
    assert.equal(command('admin/revoke',{id:b.id,reason:'Anulación de prueba'}).coupon.state,'revoked');
    failure(409,()=>redeem(txB.ticket));
    assert.equal(query(b.code).ticket,null);
    const late=query(c.code,staff,c.expires-10);
    assert.equal(late.until,c.expires);failure(409,()=>redeem(late.ticket,'OP',staff,c.expires));
    assert.equal(query(c.code,staff,c.expires).ticket,null);
    assert.deepEqual(api.wallet('ana',now+7*day).coupons.map(c=>c.state).sort(),
      ['expired','expired','expired','redeemed','revoked']);
    failure(409,()=>command('admin/revoke',{id:c.id,reason:'expirado'},admin,c.expires));
  });
  test('Estadísticas, clasificación y CSV sin códigos ni fórmulas',()=>{
    const s=stats();assert.equal(s.issued,5);assert.equal(s.available,3);assert.equal(s.redeemed,1);
    assert.equal(s.revoked,1);assert.equal(s.nominal,3000);assert.equal(s.discounts,500);
    assert.equal(s.remaining,campaign.budget-3000);assert.equal(s.distribution.length,5);
    assert.equal(s.ranking[0].map,0);assert.equal(s.ranking[0].province,12);
    assert.equal(stats({from:now,to:now+1,sku:4,state:'available',campaign:campaign.id}).issued,1);
    assert.equal(stats({state:'available'}).opened,3);
    assert.equal(stats({from:now+1}).issued,0);
    assert.equal(stats({state:'expired'},now+7*day).issued,3);
    failure(422,()=>stats({state:'inexistente'}));failure(422,()=>stats({sku:'PRUEBA'}));
    failure(400,()=>command('admin/export',{table:'jugadores'}));
    api.audit('test:admin',' =1+1',{x:'"\n,=2+2'},now);
    for(const table of ['coupons','ranking','rewards','audit','summary','provinces','maps','heroes','skins']){
      const csv=command('admin/export',{table}).csv;
      assert(csv.startsWith('\uFEFF"'));assert(!csv.includes(issued[0].code));
      if(table==='audit')assert(csv.includes("' =1+1"));
    }
    assert(!JSON.stringify(s).includes(issued[1].code));
  });
  test('Controles SQL adicionales y rollback de una apertura abortada',()=>{
    assert.throws(()=>db.exec('UPDATE prize_coupons SET used=NULL'));
    assert.throws(()=>db.exec('DELETE FROM prize_coupons'));
    assert.throws(()=>db.exec('UPDATE prize_boxes SET opened=NULL'));
    assert.throws(()=>db.exec('DELETE FROM prize_audit'));
    assert.throws(()=>db.exec('DELETE FROM prize_campaigns'));
    assert.throws(()=>db.exec('INSERT INTO prize_boxes(id,runId,ordinal) VALUES("falso","premios",99)'.replaceAll('"',"'")));
    const before=api.wallet('ana',now);
    assert.throws(()=>tx(()=>{api.open('ana',ids[8],1,now);throw Error('revertir')}),/revertir/);
    assert.deepEqual(api.wallet('ana',now),before);
  });
  test('Talla agotada, límites por jugador, mínimos de nivel y campaña inactiva',()=>{
    roll=99800;
    failure(422,()=>configure({...campaign,budget:2500}));
    const v2=configure({...campaign,minLevel:2,perPlayer:5,limits:[1,3,3,3,1]});
    const [x]=grant('ana','otro',1,{level:2});
    assert.notEqual(open('ana',x,2).kind,'coupon');
    const [y]=grant('bajo','no_cumple');
    roll=99850;assert.notEqual(open('bajo',y,97).kind,'coupon');
    const [z]=grant('nuevo','espera',1,{level:2});
    const t=api.wallet('nuevo',now).terms;assert.equal(t.weights[2],0);
    assert.equal(t.weights[6],0);assert.equal(t.weights.reduce((sum,n)=>sum+n,0),100000);
    assert.equal(t.available.length,3);
    configure({...v2,active:false,name:'Nombre posterior',terms:'Reglas distintas para otra temporada.'});
    assert.equal(api.wallet('nuevo',now).terms,null);
    assert.notEqual(open('nuevo',z,2).kind,'coupon');
    assert.equal(query(issued[4].code).coupon.state,'available');
    assert.deepEqual(api.wallet('ana',now).coupons.find(c=>c.id===issued[4].id),issued[4]);
    assert.equal(command('admin/campaigns').history.length,3);
  });
  test('Presupuesto reservado por campaña entre revisiones',()=>{
    const c=configure({...config,name:'Reserva 2',budget:500,maximum:2,perPlayer:2});
    roll=99800;
    const [u,v]=grant('final','validada',2);
    assert.equal(open('final',u).kind,'coupon');
    assert.equal(api.wallet('final',now).terms,null);
    assert.notEqual(open('final',v).kind,'coupon');
    configure({...c,name:'Reserva mantenida'});
    const [z]=grant('otro','prueba');
    assert.notEqual(open('otro',z).kind,'coupon');
    assert.equal(stats({campaign:c.id}).remaining,0);
    assert.equal(stats({campaign:c.id}).issued,1);
    // Se intenta registrar manualmente un segundo cargo en una transacción
    // de laboratorio. El límite debe actuar también sin pasar por weights().
    const [id]=grant('final','rollback');
    assert.throws(()=>tx(()=>{
      const cid=crypto.randomUUID();
      db.prepare("UPDATE prize_boxes SET opened=?,kind='coupon',amount=0,weights='[91799,8000,50,50,50,50,1]',couponId=?,version='v10.1',draw=99799,snapshot=? WHERE id=?")
        .run(now,cid,require('./distribucion.cjs').snapshot(c,0),id);
      db.prepare(`INSERT INTO prize_coupons(id,code,owner,runId,boxId,campaign,revision,sku,cents,created,expires)
        VALUES(?,?,'final','rollback',?,?,2,0,500,?,?)`).run(cid,'PRUEBA'+'B'.repeat(26),id,c.id,now,now+7*day);
    }),/Reserva de prueba no autorizada/);
    assert(api.wallet('final',now).pending.includes(id));
    assert.equal(stats({campaign:c.id}).issued,1);
  });
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
  assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);
  db.close();
}
function accounting(){
  const {db,api,configure,settings,stats,grant,open,query,redeem}=connect(':memory:',true);
  const config=settings();
  const c=configure({...config,active:true,enabled:[false,true,true,true,true],products:[null,...config.products.slice(1)],
    limits:[0,1,2,2,1],perPlayer:3});
  const ids=grant('Gema','categorias',8,{map:3,province:5});
  db.prepare("INSERT INTO identities VALUES(?,?,?,?)").run('LOCAL-1','Gema',now,'perfil-estable');
  test('Sin traslado de intervalos al desasignar o agotar otra categoría',()=>{
    roll=91799;assert.equal(open('Gema',ids[0]).kind,'tickets');
    roll=99799;assert.equal(open('Gema',ids[1]).kind,'coins');
    roll=99849;const x=open('Gema',ids[2]).coupon;assert.equal(x.product,'DLA-14');assert.equal(x.owner,'perfil-estable');
    roll=99898;assert.equal(open('Gema',ids[3]).kind,'coins');
    roll=99999;assert.equal(open('Gema',ids[4]).coupon.cents,1000);
    const confirmation=query(x.code);
    failure(409,()=>redeem(confirmation.ticket,'COMPRA-1',staff,now,'Gema'));
    assert.equal(redeem(confirmation.ticket,'COMPRA-1',staff,now,'perfil-estable').coupon.state,'redeemed');
    assert.equal(api.wallet('Gema',now).coupons.length,2);
    assert.equal(api.wallet('Gema',now).terms.weights[0],91900);
    const [late]=grant('Tarde','fuera',1);
    roll=99900;assert.equal(open('Tarde',late,1,c.end).kind,'coins');
  });
  test('Gastos y conversiones sin doble recuento, agrupación, privacidad y filtros',()=>{
    const e=require('../src/economia.js'),p=e.migrate({owned:[[0],[0,5]],equipped:[0,0]});
    db.prepare("UPDATE players SET profile=json_set(?, '$.alias','Amapola') WHERE uid='Gema'").run(JSON.stringify(p));
    roll=92500;
    assert.equal(open('Gema',ids[5]).converted,225);
    grant('Andrea','visita',0,{guest:1,map:2,province:null,eligible:0});
    const operations=[
      {kind:'upgrade',coins:-400},{kind:'identity',coins:-50000},
      {kind:'skin',hero:0,id:1,method:'coins',coins:-14970,converted:30,fragments:-2},
      {kind:'skin',hero:1,id:2,method:'fragments',coins:0,converted:0,fragments:-10},
      {kind:'skin',hero:0,id:1,method:'equip',coins:0},
      {kind:'open',coins:1000,tickets:5}
    ];
    for(const receipt of operations)db.prepare('INSERT INTO commands VALUES(?,?,?,?,?,?)')
      .run('Gema',crypto.randomUUID(),receipt.kind,'test',JSON.stringify(receipt),now);
    const s=stats({from:now-1000,to:now+1});
    assert.equal(s.registered,2);assert.equal(s.guests,1);assert.equal(s.active,3);assert.equal(s.activeGuests,1);assert.equal(s.activeRegistered,2);
    assert.equal(s.runs,3);assert.equal(s.earned,9);assert.equal(s.opened,6);
    assert.equal(s.fragments,10);assert.equal(s.fragmentsRemoved,12);
    assert.equal(s.boxConverted,225);assert.equal(s.skinConverted,30);
    assert.equal(s.coinsGenerated,3*17+225+30+s.boxCoins);
    assert.equal(s.coinsSpent,65400);assert.equal(s.coinsSkins,15000);assert.equal(s.coinsUpgrades,400);assert.equal(s.coinsAliases,50000);
    assert.equal(s.skinsAcquired,2);assert.equal(s.skins.find(x=>x.skin===5).fragments,10);
    assert.equal(s.skins.find(x=>x.skin===1).bought,1);assert.equal(s.skins.find(x=>x.skin===2).collected,1);
    assert.equal(s.heroes[0].runs,3);assert.equal(s.provinces.length,3);assert.equal(s.maps.length,3);
    assert(s.ranking.some(x=>x.alias==='Amapola'));
    db.exec("UPDATE players SET board_visible=0 WHERE uid='Gema'");
    assert(!stats().ranking.some(x=>x.alias==='Amapola'));
    db.exec("UPDATE players SET board_visible=1 WHERE uid='Gema'; UPDATE run_rules SET contract='8.1' WHERE id='categorias'");
    assert(!stats().ranking.some(x=>x.alias==='Amapola'));
    assert.equal(stats({from:now+1,to:now+100}).coinsSpent,0);
    summary.accounting={runs:s.runs,active:s.active,skins:s.skinsAcquired,packs:s.packs,fragments:s.fragments,coinsSpent:s.coinsSpent}
  });
  db.close();
}
async function concurrency(){
  const file=path.join(output,'premios-'+crypto.randomUUID()+'.sqlite');
  try{
    const setup=connect(file,true);
    setup.configure({...setup.settings(),active:true,budget:500,maximum:2,perPlayer:2});
    const [one]=setup.grant('A','r1'),[two]=setup.grant('B','r2');
    setup.db.close();
    const boxes=await race(file,'open',[['A',one],['B',two],['A',one],['B',two]]);
    assert.equal(boxes.filter(n=>n==='coupon').length,1);
    assert.equal(boxes.filter(n=>n===409).length,2);
    assert.equal(boxes.filter(n=>n==='tickets'||n==='coins').length,1);
    const stage=connect(file);
    const owner=stage.db.prepare('SELECT owner FROM prize_coupons').get().owner;
    const code=stage.api.wallet(owner,now).coupons[0].code;
    const oneTicket=stage.query(code,staff).ticket,twoTicket=stage.query(code,second).ticket;
    stage.db.close();
    const redeems=await race(file,'redeem',[[oneTicket,'OP-1',staff,now,owner],[twoTicket,'OP-2',second,now,owner]]);
    assert.deepEqual(redeems,[409,'redeemed']);
    const done=connect(file);
    const s=done.stats();
    assert.equal(s.issued,1);assert.equal(s.redeemed,1);
    assert.equal(s.nominal,500);assert.equal(s.discounts,500);assert.equal(s.remaining,0);
    assert.equal(done.db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
    assert.equal(done.db.prepare('PRAGMA foreign_key_check').all().length,0);
    done.db.close();
    summary.concurrent={boxes,redeems,issued:s.issued,used:s.redeemed,cents:s.nominal,remaining:s.remaining,integrity:'ok'};
    summary.passed.push('Conexiones SQLite simultáneas, presupuesto de una muestra y canje único');
  }finally{
    if(path.dirname(file)===output&&/^premios-[0-9a-f-]{36}\.sqlite$/.test(path.basename(file)))
      for(const suffix of ['','-journal','-wal','-shm'])if(fs.existsSync(file+suffix))fs.unlinkSync(file+suffix);
  }
}
if(isMainThread){
  (async()=>{
    fs.mkdirSync(output,{recursive:true});
    validation();accounting();await concurrency();
    console.log(summary);
  })().catch(error=>{summary.errors.push(error.message);console.error(error);process.exitCode=1})
    .finally(()=>fs.writeFileSync(path.join(output,'premios.json'),JSON.stringify(summary,null,2)+'\n'));
}

