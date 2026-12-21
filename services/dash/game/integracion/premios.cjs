'use strict';
// Adaptador de premios V10. Uso exclusivamente privado con datos sintéticos.
// El llamador ejecuta cada comando bajo BEGIN IMMEDIATE junto al cambio
// de versión de perfil que corresponda. Ningún método acepta saldos del cliente.
const {randomBytes, randomUUID, randomInt, createHash} = require('node:crypto');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const sql = readFileSync(join(__dirname,'premios.sql'),'utf8');
const DAY=86400000, MAX_DATE=4102444800000, HOLD=120000;
const {policy,category,snapshot}=require('./distribucion.cjs');
const {total:TOTAL,boxes,cents,version}=policy;
const economy=require('../src/economia.js');
const {suitNames}=require('../src/perfil.js');
const {regions}=require('./reglas.cjs');
const states=['available','redeemed','expired','revoked'];
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const hash=x=>createHash('sha256').update(x).digest('hex');
const testCode=()=> 'PRUEBA'+Array.from(randomBytes(26),n=>alphabet[n&31]).join('');
const validCode=/^PRUEBA[A-HJ-NP-Z2-9]{26}$/;
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(x);
const integer=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
const text=(x,a,b)=>typeof x==='string'&&x.trim().length>=a&&x.length<=b&&
  !/[<>\x00-\x09\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(x);
const rule=(ok,status=400,message='Solicitud de premios no válida.')=>{
  if(!ok)throw Object.assign(new Error(message),{status});
};
function fields(body,required=[],optional=[]){
  const allowed=[...required,...optional];
  rule(body!==null&&typeof body==='object'&&!Array.isArray(body)
    &&Object.keys(body).every(k=>allowed.includes(k))
    &&required.every(k=>Object.hasOwn(body,k)),400,'Faltan campos o hay datos inesperados.');
}
function defaults(now){
  return {id:null,revision:0,name:'DLA · Ensayo local',active:false,start:now,end:now+30*DAY,ttlDays:7,
    budget:5000,maximum:10,perPlayer:1,minLevel:1,limits:[2,2,2,2,1],
    products:policy.products,enabled:[true,true,true,true,true],
    rules:'Ensayo gratuito sin premios reales. No se requiere ninguna compra.',
    eligibility:'Cuentas de prueba registradas. Solo se aceptan carreras elegibles y validadas.',
    terms:'NO CANJEABLE. Solo para practicar en el panel local. Sin descuento ni valor comercial.'};
}
function validate(body,now,used){
  fields(body,Object.keys(defaults(now)));
  const {name,id,revision,active,start,end,budget,ttlDays,minLevel,maximum,perPlayer,enabled,limits}=body;
  rule(id===null?revision===0:uuid(id)&&integer(revision,1,2147483646));
  rule(typeof active==='boolean'&&text(name,3,70)&&!/[\r\n]/u.test(name),422,'Revisa el nombre de la campaña.');
  rule(Array.isArray(body.products)&&body.products.length===policy.products.length&&body.products.every((item,i)=>
    item===null?enabled?.[i]===false:
      typeof item==='object'&&!Array.isArray(item)&&Object.keys(item).length===2&&
      item.id===policy.products[i].id&&item.cents===cents[i]),422,'Producto o importe no autorizado para la categoría.');
  rule(integer(start,1,MAX_DATE)&&integer(end,start+1,Math.min(MAX_DATE,start+366*DAY))
       &&(!active||end>now)&&integer(ttlDays,1,90),422,'Revisa las fechas y la vigencia de los cupones.');
  rule(integer(minLevel,1,97)&&integer(maximum,Math.max(1,used.count),200)
    &&integer(perPlayer,Math.max(1,used.maxPlayer),maximum)&&integer(budget,Math.max(500,used.cents),100000)
    &&Array.isArray(enabled)&&enabled.length===5&&enabled.every(b=>typeof b==='boolean')
    &&Array.isArray(limits)&&limits.length===5&&limits.every((n,i)=>integer(n,Math.max(+enabled[i],used.counts[i]),200)),
    422,'Revisa el presupuesto y los topes. Deben cubrir también los cupones vencidos, revocados y usados.');
  for(const key of ['rules','eligibility','terms'])
    rule(text(body[key],10,1000),422,'Las condiciones deben tener entre 10 y 1.000 caracteres sin etiquetas.');
}
// No se incluyen en CSV códigos, referencias alfanuméricas de cobro, referencias externas
// a clientes, tickets de confirmación ni datos privados de la sesión.
function csv(table,keys){
  const quote=value=>{
    let s=value==null?'':typeof value==='object'?JSON.stringify(value):String(value);
    s=s.replace(/[\u0000-\u001f\u007f]/g,' ');
    if(/^\s*[=+\-@＝＋－＠]/u.test(s))s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  };
  return '\uFEFF'+[keys.map(quote).join(','),...table.map(row=>keys.map(k=>quote(row[k])).join(','))].join('\r\n')+'\r\n';
}
// El límite de V8 era de tres tickets genéricos. La reconstrucción conserva
// identificadores, importes y orden de aperturas. SQLite solo permite cambiar
// foreign_keys antes de abrir una transacción.
function schema(db){
  rule(!db.isTransaction,500,'Instala premios antes de aceptar operaciones.');
  db.exec('PRAGMA foreign_keys=ON; PRAGMA recursive_triggers=ON;');
  const legacy=()=>{const cols=db.prepare('PRAGMA table_info(prize_boxes)').all();return cols.length&&!cols.some(c=>c.name==='version')};
  if(legacy())db.exec('PRAGMA foreign_keys=OFF');
  try{
    db.exec('BEGIN IMMEDIATE');
    if(legacy()){
      const [tables,rest]=sql.split('-- FIN_TABLA_CAJAS');
      db.exec(`DROP TRIGGER IF EXISTS prize_reserve;
        DROP TRIGGER IF EXISTS prize_terminal;
        CREATE TEMP TABLE prior_boxes AS SELECT rowid AS seq,* FROM prize_boxes;
        DROP TABLE prize_boxes;`);
      db.exec(tables);
      db.prepare(`INSERT INTO prize_boxes(rowid,id,runId,ordinal,opened,kind,amount,weights,couponId,version,snapshot)
        SELECT b.seq,b.id,b.runId,b.ordinal,b.opened,b.kind,b.amount,b.weights,b.couponId,
          CASE WHEN b.opened IS NOT NULL THEN 'legacy' END,
          CASE WHEN c.id IS NOT NULL THEN json_object('product',json_extract(?,'$['||c.sku||'].id'),
          'box',json_extract(?,'$['||c.sku||']'),
          'cents',c.cents,'sku',c.sku,'name',json_extract(p.config,'$.name'),
          'terms',json_extract(p.config,'$.terms'),'rules',json_extract(p.config,'$.rules'),
          'eligibility',json_extract(p.config,'$.eligibility'),'ttlDays',json_extract(p.config,'$.ttlDays')) END
        FROM prior_boxes b LEFT JOIN prize_coupons c ON b.couponId=c.id
        LEFT JOIN prize_campaigns p ON p.id=c.campaign AND p.revision=c.revision`).run(JSON.stringify(policy.products),JSON.stringify(boxes));
      db.exec('DROP TABLE prior_boxes');
      db.exec(rest);
      rule(!db.prepare('PRAGMA foreign_key_check').get(),500,'Revisa las relaciones del libro de premios.');
    }else db.exec(sql);
    db.exec('COMMIT');
  }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  finally{db.exec('PRAGMA foreign_keys=ON')}
  rule(db.prepare('PRAGMA foreign_keys').get().foreign_keys===1,500,'Se requieren claves foráneas.');
}
function install(db){
  schema(db);
  const q=(s,...a)=>db.prepare(s).get(...a), all=(s,...a)=>db.prepare(s).all(...a);
  const put=(s,...a)=>db.prepare(s).run(...a);
  function atomic(){rule(db.isTransaction,500,'Se requiere una transacción de servidor.')}
  function audit(uid,event,details,now){
    put('INSERT INTO prize_audit(at,actor,event,details) VALUES(?,?,?,?)',now,uid,event,JSON.stringify(details));
  }
  function current(id){
    const row=id?q('SELECT config FROM prize_current WHERE id=?',id)
      :q("SELECT config FROM prize_current WHERE json_extract(config,'$.active')=1 AND json_extract(config,'$.policy')=?",version);
    return row?JSON.parse(row.config):null;
  }
  function usage(id,uid){
    const counts=[0,0,0,0,0];
    const tally={counts,count:0,cents:0,mine:0,maxPlayer:0};
    if(!id)return tally;
    for(const row of all('SELECT sku,count(*) AS n FROM prize_coupons WHERE campaign=? GROUP BY sku',id)){
      counts[row.sku]=row.n;tally.count+=row.n;tally.cents+=cents[row.sku]*row.n;
    }
    if(uid)tally.mine=q('SELECT count(*) AS n FROM prize_coupons WHERE campaign=? AND owner=?',id,uid).n;
    tally.maxPlayer=q('SELECT count(*) AS n FROM prize_coupons WHERE campaign=? GROUP BY owner ORDER BY n DESC LIMIT 1',id)?.n||0;
    return tally;
  }
  function configure(body,actor,now){
    const used=usage(uuid(body?.id)?body.id:null);
    validate(body,now,used);
    const saved=body.id?current(body.id):null;
    if(body.id)rule(saved&&body.revision===saved.revision,409,'La campaña cambió. Actualiza antes de volver a guardar.');
    const config={...body,name:body.name.trim(),id:body.id||randomUUID(),revision:body.revision+1};
    const live=current();
    rule(!config.active||!live||live.id===config.id,409,'Desactiva la otra campaña antes de activar esta.');
    put('INSERT INTO prize_campaigns(id,revision,at,actor,config) VALUES(?,?,?,?,?)',
      config.id,config.revision,now,actor.uid,JSON.stringify({...config,policy:version}));
    audit(actor.uid,config.active?'campaña activa':'campaña inactiva',
      {campaign:config.id,revision:config.revision,budget:config.budget,maximum:config.maximum,version},now);
    return {config};
  }
  function campaigns(now){
    const rows=all('SELECT config,at,actor FROM prize_campaigns ORDER BY seq DESC');
    return {
      policy,
      campaigns:all('SELECT config FROM prize_current ORDER BY seq DESC').map(r=>{
        const {weights,policy:revisionPolicy,...config}=JSON.parse(r.config);
        if(revisionPolicy!==version){config.active=false;config.products=policy.products}
        return config;
      }),
      history:rows.map(r=>({...r,config:JSON.parse(r.config)})),defaults:defaults(now)
    };
  }
  function weights(c,uid,level,now){
    if(!c||c.policy!==version||!c.active||c.start>now||c.end<=now||level<c.minLevel)return [TOTAL-policy.weights[1],policy.weights[1],0,0,0,0,0];
    const tally=usage(c.id,uid),w=[...policy.weights];
    for(let i=0;i<5;i++){
      if(!c.enabled[i]||c.products?.[i]?.id!==policy.products[i].id||c.products?.[i]?.cents!==cents[i]||
         tally.count>=c.maximum||tally.mine>=c.perPlayer||
         tally.counts[i]>=c.limits[i]||tally.cents+cents[i]>c.budget){
        w[0]+=w[i+2];w[i+2]=0;
      }
    }
    return w;
  }
  function grant(uid,runId,count,now,allowed=false){
    atomic();
    const run=q("SELECT * FROM runs WHERE id=? AND uid=? AND status='done' AND started<=finished AND finished<=?",runId,uid,now);
    rule(run&&Number.isSafeInteger(count)&&count>=0&&count===run.boxes,409,'La cantidad debe proceder de una partida validada.');
    rule(!q('SELECT 1 FROM prize_runs WHERE runId=?',runId),409,'Esa partida ya tiene recibo.');
    const campaign=q(`SELECT id,revision FROM prize_current WHERE
        json_extract(config,'$.active')=1 AND at<=? AND json_extract(config,'$.start')<=?
        AND json_extract(config,'$.end')>? AND json_extract(config,'$.minLevel')<=?
        AND json_extract(config,'$.policy')=?`,
        run.started,run.started,now,run.level,version);
    const c=allowed===true&&run.eligible===1&&!q('SELECT guest FROM players WHERE uid=?',uid)?.guest?campaign:null;
    put('INSERT INTO prize_runs(runId,owner,granted,campaign,revision) VALUES(?,?,?,?,?)',
        runId,uid,now,c?.id??null,c?.revision??null);
    const insert=db.prepare('INSERT INTO prize_boxes(id,runId,ordinal) VALUES(?,?,?)');
    const receipts=[];
    for(let i=1;i<=count;i++){
      const id=randomUUID();insert.run(id,runId,i);receipts.push(id);
    }
    audit(uid,'cajas validadas',{runId,count,campaign:c?.id??null},now);
    return receipts;
  }
  function state(row,now){
    return row.used!==null?'redeemed':row.revoked!==null?'revoked':now>=row.expires?'expired':'available';
  }
  const couponSelect=`SELECT c.*,b.snapshot,b.version,coalesce(i.account_uid,c.owner) AS holder FROM prize_coupons c
    JOIN prize_boxes b ON b.id=c.boxId LEFT JOIN identities i ON i.uid=c.owner`;
  function couponData(row,now,ownerView=false){
    const {id,holder:owner,campaign,revision,version,created,expires,used,employee,reference,revoked,runId,boxId}=row;
    const coupon={...JSON.parse(row.snapshot),id,campaign,revision,version,owner,created,expires,used,revoked,
      state:state(row,now),test:true};
    if(ownerView)Object.assign(coupon,{code:row.code,runId,boxId});
    else Object.assign(coupon,{employee,reference});
    return coupon;
  }
  function wallet(uid,now){
    const player=q('SELECT profile,guest FROM players WHERE uid=?',uid);
    rule(player,404,'No se encontró el perfil.');
    const pending=all(`SELECT b.id FROM prize_boxes b JOIN prize_runs h USING(runId)
      WHERE h.owner=? AND b.opened IS NULL ORDER BY h.granted,h.runId,b.ordinal`,uid).map(x=>x.id);
    const coupons=all(couponSelect+' WHERE c.owner=? ORDER BY c.created DESC,c.rowid DESC',uid).map(c=>couponData(c,now,true));
    const history=all(`SELECT b.id,b.runId,b.kind,b.amount,b.opened,b.couponId,b.version,b.hero,b.skin,b.converted FROM prize_boxes b JOIN prize_runs h USING(runId)
      WHERE h.owner=? AND b.opened IS NOT NULL ORDER BY b.opened DESC,b.rowid DESC LIMIT 250`,uid);
    const c=player.guest?null:current(),w=weights(c,uid,JSON.parse(player.profile).level??1,now);
    const terms=w.slice(2).some(Boolean)?{campaign:c.id,name:c.name,rules:c.rules,eligibility:c.eligibility,
      terms:c.terms,start:c.start,end:c.end,ttlDays:c.ttlDays,minLevel:c.minLevel,
      version,weights:w,total:TOTAL,available:boxes.flatMap((box,i)=>w[i+2]?[{box,sku:i,product:c.products[i].id,cents:cents[i],weight:w[i+2]}]:[])}:null;
    return {pending,coupons,history,terms};
  }
  function open(uid,boxId,level,now,upgrade=0,profile){
    atomic();
    rule(integer(level,1,97)&&integer(upgrade,0,5)&&uuid(boxId));
    const row=q(`SELECT b.runId,h.campaign,h.revision,r.eligible,r.level FROM prize_boxes b
       JOIN prize_runs h ON b.runId=h.runId JOIN runs r ON h.runId=r.id
       WHERE b.id=? AND b.opened IS NULL AND h.owner=? AND r.uid=h.owner AND r.status='done' AND h.granted<=?`,boxId,uid,now);
    rule(row,409,'La caja no está disponible o ya se abrió.');
    const c=row.eligible===1&&row.campaign?current(row.campaign):null;
    const w=weights(c&&row.revision===c.revision?c:null,uid,Math.min(level,row.level),now);
    const draw=randomInt(TOTAL),selected=category(draw),i=w[selected]?selected:0;
    const kind=i===0?'coins':i===1?'tickets':'coupon';
    const drop=kind==='tickets'?economy.draw(randomInt):null;
    const amount=i===0?economy.coin(randomInt,upgrade):drop?.amount??0;
    const converted=drop?economy.conversion(profile??economy.migrate(JSON.parse(q('SELECT profile FROM players WHERE uid=?',uid).profile)),drop.hero,drop.id,amount):null;
    const couponId=i>=2?randomUUID():null;
    const written=put(`UPDATE prize_boxes SET opened=?,kind=?,amount=?,weights=?,couponId=?,
      version=?,draw=?,hero=?,skin=?,converted=?,snapshot=? WHERE id=? AND opened IS NULL`,
      now,kind,amount,JSON.stringify(w),couponId,version,draw,drop?.hero??null,drop?.id??null,converted,
      couponId?snapshot(c,i-2):null,boxId);
    rule(written.changes===1,409,'La caja ya se abrió.');
    const reward={kind,amount,version};
    if(drop)Object.assign(reward,drop,{converted});
    if(couponId){
      const sku=i-2;
      put(`INSERT INTO prize_coupons(id,code,owner,runId,boxId,campaign,revision,sku,cents,created,expires)
        VALUES(?,?,?,?,?,?,?,?,?,?,?)`,couponId,testCode(),uid,row.runId,boxId,c.id,c.revision,sku,cents[sku],now,now+c.ttlDays*DAY);
      reward.coupon=couponData(q(couponSelect+' WHERE c.id=?',couponId),now,true);
      audit(uid,'emisión NO CANJEABLE',{couponId,campaign:c.id,revision:c.revision,sku,cents:cents[sku],version},now);
    }
    audit(uid,'caja abierta',{boxId,kind,amount,couponId,campaign:row.campaign,version,
      ...(drop?{hero:drop.hero,skin:drop.id,converted}:{}),fallback:selected!==i},now);
    return reward;
  }

  function query(body,actor,now){
    fields(body,['code']);
    rule(typeof body.code==='string'&&body.code.length<=48);
    const code=body.code.trim().toUpperCase().replace(/[ -]/g,'');
    rule(validCode.test(code),400,'Introduce el código de prueba completo.');
    const row=q(couponSelect+' WHERE c.code=?',code);
    rule(row,404,'Cupón de prueba no encontrado.');
    const coupon=couponData(row,now);
    let ticket=null,until=null;
    put('DELETE FROM prize_confirmations WHERE until<=? OR (session=? AND coupon=?)',now,actor.sid,row.id);
    if(coupon.state==='available'&&row.created<=now){
      ticket=randomBytes(32).toString('base64url');until=Math.min(now+HOLD,row.expires);
      put('INSERT INTO prize_confirmations VALUES(?,?,?,?,?)',hash(ticket),actor.uid,actor.sid,row.id,until);
    }
    audit(actor.uid,'consulta',{campaign:coupon.campaign,couponId:row.id,state:coupon.state},now);
    return {coupon,ticket,until};
  }
  function redeem(body,actor,now){
    fields(body,['ticket','owner','reference','confirm']);
    rule(body.confirm===true,422,'Confirma el canje de prueba de forma explícita.');
    rule(typeof body.ticket==='string'&&/^[A-Za-z0-9_-]{43}$/.test(body.ticket));
    rule(text(body.owner,1,64),422,'Introduce el identificador del titular de la operación.');
    rule(typeof body.reference==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,63}$/.test(body.reference),
        422,'Introduce una referencia única de hasta 64 caracteres. Empieza con una letra o un número.');
    const ref=body.reference.toUpperCase();
    const row=q(`SELECT coupon FROM prize_confirmations WHERE digest=? AND employee=? AND session=? AND until>?`,
      hash(body.ticket),actor.uid,actor.sid,now);
    rule(row,409,'Confirmación no disponible o vencida. Vuelve a consultar el cupón.');
    rule(!q('SELECT 1 FROM prize_coupons WHERE reference=?',ref),409,'Esa operación ya tiene un canje.');
    const changed=put(`UPDATE prize_coupons SET used=?,employee=?,reference=? WHERE id=?
      AND COALESCE((SELECT account_uid FROM identities i WHERE i.uid=prize_coupons.owner),owner)=?
      AND created<=? AND expires>? AND used IS NULL AND revoked IS NULL`,now,actor.uid,ref,row.coupon,body.owner,now,now);
    rule(changed.changes===1,409,'El titular no coincide o el cupón dejó de estar disponible. Vuelve a consultarlo.');
    put('DELETE FROM prize_confirmations WHERE coupon=?',row.coupon);
    const coupon=couponData(q(couponSelect+' WHERE c.id=?',row.coupon),now);
    audit(actor.uid,'canje NO CANJEABLE',{campaign:coupon.campaign,couponId:coupon.id,sku:coupon.sku,cents:coupon.cents},now);
    return {coupon};
  }
  function revoke(body,actor,now){
    fields(body,['id','reason']);rule(uuid(body.id)&&text(body.reason,5,200),422,'Indica el motivo de revocación en 5 a 200 caracteres.');
    rule(put(`UPDATE prize_coupons SET revoked=?,revokedBy=?,reason=? WHERE id=?
      AND created<=? AND expires>? AND used IS NULL AND revoked IS NULL`,now,actor.uid,body.reason.trim(),body.id,now,now).changes===1,
       409,'Solo se pueden revocar cupones de prueba disponibles.');
    put('DELETE FROM prize_confirmations WHERE coupon=?',body.id);
    const coupon=couponData(q(couponSelect+' WHERE c.id=?',body.id),now);
    audit(actor.uid,'revocación',{campaign:coupon.campaign,couponId:body.id,reason:body.reason.trim()},now);
    return {coupon};
  }
  function accounts(body,actor,now){
    fields(body,['search']);
    rule(text(body.search,0,64),422,'Introduce un apodo o identificador.');
    const search=body.search.trim().normalize('NFC');
    const accounts=all(`SELECT p.uid,i.account_uid AS account,p.rev,json_extract(p.profile,'$.alias') AS alias
      FROM players p JOIN identities i ON i.uid=p.uid
      WHERE p.guest=0 AND p.alias_key IS NOT NULL
       AND (instr(lower(json_extract(p.profile,'$.alias')),lower(?)) OR i.account_uid=? OR p.uid=?)
      ORDER BY p.updated DESC,p.uid LIMIT 50`,search,search,search);
    audit(actor.uid,'consulta de apodos',{rows:accounts.length},now);
    return {accounts};
  }
  function stats(body,actor,now,download){
    const opts=['from','to','campaign','sku','state'];
    const tables=['coupons','audit','ranking','rewards','summary','provinces','maps','heroes','skins'];
    fields(body,download?['table']:[],opts);
    rule(!download||tables.includes(body.table));
    const {from=0,to=MAX_DATE,campaign=null,sku=null,state:status=null,table}=body;
    rule(integer(from,0,MAX_DATE)&&integer(to,from+1,MAX_DATE)
        &&(campaign===null||uuid(campaign))&&(sku===null||integer(sku,0,4))&&(status===null||states.includes(status)),
        422,'Filtros de período, campaña, talla o estado no válidos.');
    rule(!campaign||current(campaign),404,'Campaña no encontrada.');
    const span=[from,to,campaign,campaign];
    const filter=` AND (? IS NULL OR c.sku=?) AND (? IS NULL OR ?=
      CASE WHEN c.id IS NULL THEN NULL WHEN c.used IS NOT NULL THEN 'redeemed' WHEN c.revoked IS NOT NULL THEN 'revoked'
      WHEN c.expires<=? THEN 'expired' ELSE 'available' END)`;
    const statusArgs=[sku,sku,status,status,now];
    const people=q(`SELECT count(*) FILTER(WHERE guest=0) registered,count(*) FILTER(WHERE guest=1) guests
      FROM players WHERE created>=? AND created<?`,from,to);
    const rFilter=` FROM runs r JOIN prize_runs h ON h.runId=r.id JOIN players p ON p.uid=r.uid
      LEFT JOIN run_rules m ON m.id=r.id WHERE r.status='done'
      AND r.finished>=? AND r.finished<? AND (? IS NULL OR h.campaign=?)`;
    const gameMetrics=`count(*) runs,count(DISTINCT r.uid) active,COALESCE(sum(r.boxes),0) earned,
      coalesce(sum(r.coins),0) trackCoins,coalesce(sum(r.meters),0) meters`;
    const totals=q('SELECT '+gameMetrics+`,
      count(DISTINCT r.uid) FILTER(WHERE p.guest=0) activeRegistered,
      count(DISTINCT r.uid) FILTER(WHERE p.guest=1) activeGuests,
      count(*) FILTER(WHERE r.abandoned=1) retired,
      count(*) FILTER(WHERE m.equalized=1) equalized`+rFilter,...span);
    const heroNames=['Dani','Leo'];
    const group=(key,names)=>all('SELECT r.'+key+' AS id,'+gameMetrics+rFilter+' GROUP BY r.'+key+' ORDER BY runs DESC,id',...span)
      .map(row=>({...row,name:names[row.id]??'Sin representación'}));
    const provinces=group('province',regions),maps=group('map',regions),heroes=group('hero',heroNames);
    const ranking=all(`WITH ranked AS (
      SELECT json_extract(p.profile,'$.alias') AS alias,r.province,r.map,r.hero,r.level,r.score,
        row_number() OVER(PARTITION BY r.province ORDER BY r.score DESC,r.finished,r.id) pos`
       +rFilter+` AND r.abandoned=0 AND r.eligible=1 AND r.digest IS NOT NULL AND r.score IS NOT NULL AND r.skill IS NOT NULL
        AND r.alias IS NOT NULL AND r.alias<>'' AND r.province IS NOT NULL AND p.alias_key IS NOT NULL
        AND p.guest=0 AND p.board_visible=1 AND dash_alias_allowed(json_extract(p.profile,'$.alias'))=1
        AND r.finished<=? AND m.contract=? AND m.equalized=0)
      SELECT alias,province,map,hero,level,score FROM ranked WHERE pos=1 ORDER BY score DESC,province`, ...span,now,economy.version);
    // El libro de gastos no atribuye compras ni cambios de apodo a una campaña.
    // Los indicadores de economía se calculan siempre sobre el intervalo completo.
    const purchases=` FROM (SELECT kind,json_extract(result,'$.hero') hero,json_extract(result,'$.id') skin,
        json_extract(result,'$.method') method,coalesce(json_extract(result,'$.converted'),0) converted,
        coalesce(json_extract(result,'$.coins'),0) coins,coalesce(json_extract(result,'$.tickets'),0) tickets,
        coalesce(json_extract(result,'$.fragments'),0) fragments FROM commands
        WHERE kind IN('skin','upgrade','identity') AND created>=? AND created<?)`;
    const acquired="kind='skin' AND (method IN ('coins','fragments') OR (method IS NULL AND tickets<0))";
    const spending=q(`SELECT count(*) FILTER(WHERE ${acquired}) skinsAcquired,
       coalesce(sum(converted-coins),0) coinsSpent,coalesce(sum(converted),0) skinConverted,
       coalesce(sum(converted-coins) FILTER(WHERE kind='skin'),0) coinsSkins,
       coalesce(sum(-coins) FILTER(WHERE kind='identity'),0) coinsAliases,
       coalesce(sum(-coins) FILTER(WHERE kind='upgrade'),0) coinsUpgrades,
       coalesce(sum(-tickets),0) legacySpent,coalesce(sum(-fragments),0) fragmentsRemoved`+purchases,from,to);
    const grants=q(`SELECT coalesce(sum(amount) FILTER(WHERE kind='coins'),0) boxCoins,
       coalesce(sum(converted),0) boxConverted,
       coalesce(sum(amount) FILTER(WHERE kind='tickets' AND version='legacy'),0) legacyTickets,
       coalesce(sum(amount) FILTER(WHERE kind='tickets' AND skin IS NOT NULL),0) fragments,
       count(*) FILTER(WHERE kind='tickets' AND skin IS NOT NULL) packs
       FROM prize_boxes WHERE opened>=? AND opened<?`,from,to);
    const trackTotal=campaign?q('SELECT coalesce(sum(r.coins),0) n'+rFilter,from,to,null,null).n:totals.trackCoins;
    const coinsGenerated=trackTotal+grants.boxCoins+grants.boxConverted+spending.skinConverted;
    const skins=all(`WITH purchases AS (
        SELECT hero,skin,count(*) acquired,count(*) FILTER(WHERE method='coins') bought,
          count(*) FILTER(WHERE method='fragments') collected`+purchases+`
        WHERE ${acquired} GROUP BY hero,skin),
      drops AS (SELECT hero,skin,sum(amount) fragments,sum(converted) converted
        FROM prize_boxes WHERE opened>=? AND opened<? AND skin IS NOT NULL GROUP BY hero,skin),
      designs AS (SELECT hero,skin FROM purchases UNION SELECT hero,skin FROM drops)
      SELECT d.hero,d.skin,coalesce(p.acquired,0) acquired,coalesce(p.bought,0) bought,coalesce(p.collected,0) collected,
        coalesce(b.fragments,0) fragments,coalesce(b.converted,0) converted
      FROM designs d LEFT JOIN purchases p ON d.hero IS p.hero AND d.skin IS p.skin
        LEFT JOIN drops b ON b.hero IS d.hero AND b.skin IS d.skin ORDER BY acquired DESC,fragments DESC,d.hero,d.skin`,
      from,to,from,to).map(row=>{
        // Una rareza corresponde a dos diseños. Se conserva la clave (hero,skin)
        // del recibo y se distinguen las compras sin identificador de V10.
        const known=economy.valid(row.hero,row.skin)&&row.skin>0;
        return {...row,name:heroNames[row.hero]??'Histórico',
          rarity:known?economy.rarities[economy.tier(row.skin)]:'Sin detalle',
          design:known?suitNames[row.hero][row.skin]:'Histórico'};
      });
    const rewardFilter=` FROM prize_boxes b JOIN prize_runs h ON h.runId=b.runId
      LEFT JOIN prize_coupons c ON b.couponId=c.id
      WHERE b.opened>=? AND b.opened<? AND (? IS NULL OR h.campaign=?)`+filter;
    const opened=q('SELECT count(*) n'+rewardFilter,...span,...statusArgs).n;
    const obligations=q(`SELECT COALESCE(sum(cents),0) n FROM prize_coupons WHERE (? IS NULL OR campaign=?)`,campaign,campaign).n;
    const budget=q(`SELECT COALESCE(sum(json_extract(config,'$.budget')),0) n FROM prize_current WHERE (? IS NULL OR id=?)`,campaign,campaign).n;
    const remaining=budget-obligations;
    const coupons=all(couponSelect+` WHERE c.created>=? AND c.created<? AND (? IS NULL OR c.campaign=?)`+filter
      +' ORDER BY c.created DESC,c.rowid DESC',...span,...statusArgs).map(row=>couponData(row,now));
    const byState=Object.fromEntries(states.map(s=>[s,0]));
    let nominal=0,discounts=0;
    const distribution=boxes.map((box,i)=>({sku:i,box,issued:0,redeemed:0,nominal:0,discounts:0}));
    for(const entry of coupons){
      const tally=distribution[entry.sku];tally.issued++;tally.nominal+=entry.cents;
      nominal+=entry.cents;byState[entry.state]++;
      if(entry.state==='redeemed'){tally.redeemed++;tally.discounts+=entry.cents;discounts+=entry.cents;}
    }
    const ceiling=50000;
    const history=all(`SELECT a.at,a.actor,a.event,a.details FROM prize_audit a
      LEFT JOIN prize_coupons c ON c.id=json_extract(a.details,'$.couponId')
      WHERE a.at>=? AND a.at<? AND (? IS NULL OR json_extract(a.details,'$.campaign')=?)
      `+filter+' ORDER BY a.at DESC,a.id DESC LIMIT ?',...span,...statusArgs,download?ceiling+1:200)
      .map(e=>({...e,details:JSON.parse(e.details)}));
    const summary={...people,...totals,...grants,...spending,trackTotal,coinsGenerated,opened,
      issued:coupons.length,...byState,nominal,discounts,budget,remaining};
    if(download){
      const groups=['id','name','active','runs','earned','trackCoins','meters'];
      const rewards=()=>all('SELECT b.id,b.version,b.kind,b.amount,b.hero,b.skin,b.converted,b.opened,h.campaign,b.couponId'+rewardFilter
        +' ORDER BY b.opened DESC,b.rowid DESC LIMIT ?',...span,...statusArgs,ceiling+1);
      const [records,keys]={
        summary:[[summary],Object.keys(summary)],provinces:[provinces,groups],maps:[maps,groups],heroes:[heroes,groups],
        skins:[skins,['hero','name','skin','rarity','acquired','bought','collected','fragments','converted','design']],
        coupons:[coupons,['id','campaign','revision','version','name','product','box','cents','created','expires','state','used','revoked','test']],
        audit:[history,['at','actor','event','details']],
        rewards:[table==='rewards'?rewards():[],['id','version','kind','amount','hero','skin','converted','opened','campaign','couponId']],
        ranking:[ranking,['alias','province','map','hero','level','score']]
      }[table];
      rule(records.length<=ceiling,413,'Acota el período para exportar hasta 50.000 registros.');
      audit(actor.uid,'exportación',{table,campaign,rows:records.length,from,to,sku,status},now);
      return {csv:csv(records,keys)};
    }
    return {...summary,provinces,maps,heroes,skins,distribution,ranking,audit:history,coupons:coupons.slice(0,200)};
  }
  function admin(path,body,actor,now){
    atomic();
    rule(actor&&typeof actor.uid==='string'&&actor.uid&&['staff','admin'].includes(actor.role),403,'Sin permiso para consultar cupones.');
    if(path==='staff/query'||path==='staff/redeem'){
      rule(typeof actor.sid==='string'&&actor.sid.length>=16,401,'Se requiere una sesión verificada.');
      return path==='staff/query'?query(body,actor,now):redeem(body,actor,now);
    }
    rule(actor.role==='admin',403,'Solo administración.');
    switch(path){
      case 'admin/campaigns':fields(body);return campaigns(now);
      case 'admin/configure':return configure(body,actor,now);
      case 'admin/revoke':return revoke(body,actor,now);
      case 'admin/accounts':return accounts(body,actor,now);
      case 'admin/stats':return stats(body,actor,now,false);
      case 'admin/export':return stats(body,actor,now,true);
      default:rule(false,404,'Operación no disponible.');
    }
  }
  return {grant,open,wallet,admin,audit};
}
module.exports={install};
