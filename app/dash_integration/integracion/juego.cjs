'use strict';
const {randomUUID,randomInt,createHmac,randomBytes}=require('node:crypto');
const {check,fields,integer,hash,controls}=require('./reglas.cjs');
const engine=require('./motor.cjs');
const economy=require('../src/economia.js');
const prices=economy.prices,upgrades=['bike','magnet','shield','turbo','double','box'];
const operation=/^[A-Za-z0-9_-]{22,64}$/;
const maxAge=45*60*1000;
const prefsKeys=['city','actor','mute','quality','fx','music','alias','team'];
function settings(body){
 fields(body,prefsKeys);
 check(integer(body.city,0,15)&&integer(body.actor,0,1)&&integer(body.quality,0,2)&&typeof body.mute==='boolean'&&integer(body.music,0,100)&&integer(body.fx,0,100)&&integer(body.team,-1,15));
 check(typeof body.alias==='string'&&body.alias.length<=64)
}
function storage(db,prizes,clock){
 const verifier=new engine.Verifier(),secret=randomBytes(32);
 const identity=require('./identidad.cjs').identity({db,prizes,clock,checked,update});
 const makeNonce=(id,sid)=>createHmac('sha256',secret).update(JSON.stringify([id,sid])).digest('base64url');
 const one=(sql,...args)=>db.prepare(sql).get(...args);
 const run=(sql,...args)=>db.prepare(sql).run(...args);
 function row(uid){
  const a=one('SELECT * FROM players WHERE uid=?',uid);check(a,401,'Sesión no disponible.');a.profile=economy.migrate(JSON.parse(a.profile));return a
 }
 function update(p){
  check(Number.isSafeInteger(p.profile.coins)&&p.profile.coins>=0&&Number.isSafeInteger(p.profile.tickets)&&p.profile.tickets>=0,500,'Saldo no válido.');
  p.profile.revision=p.rev+1;
  check(run('UPDATE players SET profile=?,updated=?,alias_key=?,board_visible=?,rev=rev+1 WHERE uid=? AND rev=?',
    JSON.stringify(p.profile),clock(),p.alias_key,p.board_visible,p.uid,p.rev).changes===1,409,'El perfil cambió. Actualiza antes de continuar.')
 }
 function clean(uid){
  run("UPDATE runs SET status='cancelled',eligible=0 WHERE uid=? AND status='active' AND (started<=? OR version<>?)",uid,clock()-maxAge,engine.version)
 }
 function active(uid){clean(uid);return one("SELECT id,started FROM runs WHERE uid=? AND status='active'",uid)}
 function view(a){
  const p=row(a.uid),wallet=prizes.wallet(a.uid,clock());
  if(p.guest)wallet.terms=null;
  const provinceRecords=db.prepare("SELECT map,max(score) AS score,max(meters) AS meters FROM runs WHERE uid=? AND status='done' GROUP BY map ORDER BY map").all(a.uid);
  const archive=one('SELECT summary FROM archives WHERE uid=?',a.uid);
  check(p.profile.earned-p.profile.opened===wallet.pending.length,500,'Revisar la integridad del libro de cajas.');
  return {rev:p.rev,identity:identity.info(p),profile:p.profile,wallet,provinceRecords,active:active(a.uid)||null,archive:archive?JSON.parse(archive.summary):null}
 }
 function checked(a,rev){
  const p=row(a.uid);
  check(Number.isSafeInteger(rev)&&rev===p.rev,409,'Este perfil cambió en otro dispositivo. Sincroniza y vuelve a revisar.');
  check(!active(a.uid),409,'Hay una partida abierta. Termínala antes de modificar el perfil.');return p
 }
 function setSettings(p,values){
  settings(values);
  identity.settings(p,values);
  for(const k of prefsKeys)if(k!=='alias'&&k!=='team')p.profile[k]=values[k]
 }
 function action(a,path,b){
  const uid=a.uid,now=clock();
  fields(b,['rev','op','data']);
  check(typeof b.op==='string'&&operation.test(b.op));
  const digest=hash(JSON.stringify([path,b])),previous=one('SELECT * FROM commands WHERE uid=? AND op=?',uid,b.op);
  if(previous){
   check(previous.digest===digest,409,'Identificador reutilizado con otros datos.');
   return {...view(a),receipt:JSON.parse(previous.result),repeated:true}
  }
  const p=checked(a,b.rev),profile=p.profile,d=b.data;
  let receipt={kind:path};
  if(path==='preferences')setSettings(p,d);
  else if(path==='identity')receipt=identity.change(p,a,d,b.op);
  else if(path==='upgrade'){
   fields(d,['key','target']);check(upgrades.includes(d.key)&&integer(d.target,1,5));
   const price=prices[d.target-1];
   check(profile.upgrades[d.key]+1===d.target,409,'Ese nivel ya no es el siguiente.');
   check(profile.coins>=price,422,'Saldo de monedas insuficiente.');
   profile.coins-=price;profile.upgrades[d.key]=d.target;receipt={kind:path,key:d.key,target:d.target,coins:-price}
  }else if(path==='skin'){
   fields(d,['hero','id','method']);
   check(d.method!=='fragments'||economy.hasDrops(d.id),400,'Este diseño no admite fichas ni tickets anteriores.');
   const change=economy.purchase(profile,d.hero,d.id,d.method);
   check(change!=='invalid',400,'Diseño o método de compra no válido.');
   check(change!=='changed',409,'La propiedad de la skin ha cambiado. Sincroniza antes de continuar.');
   check(change!=='low',422,'Saldo insuficiente para esta skin.');
   receipt=change
  }else if(path==='open'){
   fields(d,['first','amount']);
   const available=prizes.wallet(uid,now).pending;
   check(integer(d.amount,1,Math.min(500,available.length))&&d.first===available[0],409,'Esas cajas ya no están disponibles.');
   receipt=economy.receipt();
   for(const id of available.slice(0,d.amount)){
    const prize=prizes.open(uid,id,profile.level,now,profile.upgrades.box,profile);
    const reward=economy.grant(profile,receipt,prize);
    if(prize.kind==='tickets')check(reward.converted===prize.converted,500,'La conversión no coincide.');
    profile.opened++
   }
   profile.lastPrize=receipt
  }else if(path==='archive'){
   // Solo se conserva una ficha histórica no competitiva. Nunca se
   // transforma un documento de navegador en derechos económicos.
   check(a.role==='player',403);fields(d,['metres','best','goals','runs','hero','city']);
   check(integer(d.hero,0,1)&&integer(d.city,0,15)&&integer(d.goals,0,288)&&['metres','best','runs'].every(k=>integer(d[k],0,Number.MAX_SAFE_INTEGER)));
   const doc=JSON.stringify({metres:d.metres,best:d.best,goals:d.goals,runs:d.runs,hero:d.hero,city:d.city});
   check(run('INSERT OR IGNORE INTO archives VALUES(?,?,?,?)',uid,hash(doc),doc,now).changes===1,409,'Ya existe una ficha de invitado vinculada.')
  }else check(false,404,'Operación desconocida.');
  update(p);run('INSERT INTO commands VALUES(?,?,?,?,?,?)',uid,b.op,path,digest,JSON.stringify(receipt),now);
  prizes.audit(uid,'perfil.'+path,{op:b.op,receipt},now);
  return {...view(a),receipt}
 }
 function start(a,b){
  fields(b,['rev','settings',...('op' in b?['op']:[]),...('equal' in b?['equal']:[]),...('rules' in b?['rules']:[])]);
  const equal=b.equal??false,contract=require('../src/economia.js').version;
  check(!('equal' in b)||typeof b.equal==='boolean');
  check(!('rules' in b)||b.rules===contract,409,'Actualiza el juego antes de empezar.');
  const digest=hash(JSON.stringify([a.sid,b]));
  if('op' in b){
   check(typeof b.op==='string'&&operation.test(b.op));
   const old=one('SELECT x.digest AS fingerprint,r.* FROM start_ops x JOIN runs r ON x.race=r.id WHERE x.uid=? AND x.op=?',a.uid,b.op);
   if(old){
    const nonce=makeNonce(old.id,a.sid);
    check(old.fingerprint===digest&&old.status==='active'&&old.nonce_hash===hash(nonce)&&old.version===engine.version&&old.started+maxAge>clock(),409,'La salida ya fue procesada. Sincroniza el perfil.');
    return {id:old.id,nonce,seed:old.seed,equal,contract,rev:b.rev+1,version:engine.version,expires:old.started+maxAge,repeated:true}
   }
  }
  const p=checked(a,b.rev);setSettings(p,b.settings);
  const profile=p.profile,id=randomUUID(),nonce=makeNonce(id,a.sid),seed=randomInt(0,2147483647),now=clock();
  const starts=one('SELECT count(*) n FROM runs WHERE uid=? AND started>?',a.uid,now-60000).n;
  check(starts<15,429,'Demasiadas salidas seguidas. Espera un minuto.');
  update(p);
  run("INSERT INTO runs(id,uid,map,hero,level,started,status,eligible,seed,version,snapshot,nonce_hash) VALUES(?,?,?,?,?,?,'active',?,?,?,?,?)",
   id,a.uid,profile.city,profile.actor,profile.level,now,+!p.guest,seed,engine.version,JSON.stringify(profile),hash(nonce));
  run('INSERT INTO run_rules(id,equalized,contract) VALUES(?,?,?)',id,+equal,contract);
  if(b.op)run('INSERT INTO start_ops VALUES(?,?,?,?)',a.uid,b.op,digest,id);
  prizes.audit(a.uid,'salida',{id,equal,version:engine.version},now);
  return {id,nonce,seed,equal,contract,rev:p.rev+1,version:engine.version,expires:now+maxAge}
 }
 function cancel(a,b){
  fields(b,['id']);check(typeof b.id==='string'&&b.id.length===36);
  check(run("UPDATE runs SET status='cancelled',eligible=0 WHERE uid=? AND id=? AND status='active'",a.uid,b.id).changes===1,409,'La carrera ya se cerró.');
  prizes.audit(a.uid,'cancelacion',{id:b.id},clock());return view(a)
 }
 function challenge(a,b){
  fields(b,['nonce','ticks','inputs','retire']);
  const {nonce,ticks,inputs,retire}=b;
  check(typeof retire==='boolean');controls({nonce,ticks,inputs});
  const r=one('SELECT * FROM runs WHERE uid=? AND nonce_hash=?',a.uid,hash(nonce));
  check(r,404,'Carrera no encontrada.');
  const digest=hash(JSON.stringify([ticks,inputs,retire]));
  if(r.status==='done'){
   check(r.digest===digest,409,'Ya se recibió otro final para esta carrera.');return {already:true,receipt:{id:r.id,score:r.score,boxes:r.boxes,coins:r.coins}}
  }
  check(r.status==='active'&&clock()<r.started+maxAge&&engine.version===r.version,409,'La partida ya no está activa.');
  check(r.started+ticks*1000/engine.Hz<=clock()+180,422,'Duración incompatible con el reloj del servidor.');
  check(r.attempts<4,429,'Límite de comprobaciones alcanzado.');
  run('UPDATE runs SET attempts=attempts+1 WHERE id=?',r.id);
  const equal=!!one('SELECT equalized FROM run_rules WHERE id=?',r.id)?.equalized;
  return {r,digest,data:{equal,profile:JSON.parse(r.snapshot),map:r.map,hero:r.hero,seed:r.seed,ticks,inputs,retire}}
 }
 function accept(a,c,result){
  const now=clock(),r=c.r,p=row(a.uid),retire=+c.data.retire;
  check(result.valid&&result.profile.earned===p.profile.earned+result.boxes&&result.profile.coins===p.profile.coins+result.coins,422,'La repetición no coincide con un final válido.');
  check(p.rev===c.data.profile.revision&&r.uid===a.uid&&now<r.started+maxAge,409,'El perfil de esta carrera ha cambiado.');
  // El motor aislado solo puede acreditar las monedas y cajas que reproduce.
  const x=result.profile;
  for(const k of ['owned','fragments','tickets','equipped','upgrades','opened','alias','team'])
   check(JSON.stringify(p.profile[k])===JSON.stringify(x[k]),422,'Cambio de perfil ajeno a la carrera.');
  check(run("UPDATE runs SET status='done',finished=?,score=?,skill=?,coins=?,meters=?,boxes=?,province=?,alias=?,ticks=?,inputs=?,digest=?,abandoned=?,eligible=? WHERE uid=? AND id=? AND status='active'",
   now,result.score,result.skill,result.coins,result.distance,result.boxes,x.team<0?null:x.team,retire||p.guest||!identity.info(p).visible?null:x.alias||null,result.ticks,
   JSON.stringify(c.data.inputs),c.digest,retire,retire?0:r.eligible,a.uid,r.id).changes===1,409,'Carrera ya procesada.');
  const reason=p.guest?'guest':retire?'retired':c.data.equal?'cup':
   result.ticks<3600||result.dodges<12||c.data.inputs.length<6?'short':'checked';
  run('UPDATE run_rules SET actions=?,rows_passed=?,reason=? WHERE id=?',c.data.inputs.length,result.dodges,reason,r.id);
  p.profile=x;update(p);prizes.grant(a.uid,r.id,result.boxes,now,reason==='checked');
  prizes.audit(a.uid,'carrera.verificada',{id:r.id,reason,ticks:result.ticks,boxes:result.boxes,coins:result.coins,digest:c.digest},now);
  return {...view(a),receipt:{id:r.id,score:result.score,boxes:result.boxes,coins:result.coins}}
 }
 return {active,view,action,start,cancel,challenge,accept,ranking:identity.ranking,adminIdentity:identity.admin,row,verifier}

}
module.exports={storage};
