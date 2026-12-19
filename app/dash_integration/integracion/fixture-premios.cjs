'use strict';
// Solo para inicialización de una base local de ensayos. No importar en HTTP.
// La semilla de ejemplo ya se reprodujo antes de llamar a este asistente.
// La apertura sintética se identifica en auditoría. Se comprueba la reserva SQL real.
const {randomBytes,randomUUID}=require('node:crypto');
const {policy,snapshot}=require('./distribucion.cjs');
module.exports=function fixture({db,prizes,now,fixtures}){
  if(!db.isTransaction||fixtures.length!==2||new Set(fixtures.map(f=>f.uid)).size!==2
     ||db.prepare('SELECT 1 FROM prize_campaigns').get()||db.prepare('SELECT 1 FROM prize_runs').get()
     ||db.prepare('SELECT count(*) n FROM runs').get().n!==2)
    throw Error('Este ensayo requiere una base nueva con solo las dos partidas de demostración.');
  const rows=fixtures.map(f=>db.prepare("SELECT * FROM runs WHERE uid=? AND id=? AND status='done' AND eligible=1 AND boxes>=1").get(f.uid,f.runId));
  if(rows.some((r,i)=>!r||r.boxes!==fixtures[i].boxes||r.level!==fixtures[i].level||r.finished>now))
    throw Error('Las partidas de ejemplo no tienen cajas verificadas.');
  const actor={uid:'test:bootstrap',role:'admin',sid:randomBytes(32).toString('hex')};
  const before=Math.min(...rows.map(r=>r.started))-1;
  const initial=prizes.admin('admin/campaigns',{},actor,before).defaults;
  // Fecha sintética para la campaña que acompaña las dos repeticiones de laboratorio.
  const {config}=prizes.admin('admin/configure',{...initial,name:'Inicio guiado · NO CANJEABLE',
    active:true,budget:1000,maximum:2,perPlayer:1,ttlDays:30,
    enabled:[true,true,true,true,true],limits:[2,1,1,1,1]},actor,before);
  const results=fixtures.map((f,index)=>{
    const [id]=prizes.grant(f.uid,f.runId,f.boxes,now,true);
    // No se alteran probabilidades ni se repite el sorteo hasta ganar. Estos dos
    // registros son datos de demostración, insertados solo en la base vacía.
    const code='PRUEBA'+Array.from(randomBytes(26),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n&31]).join('');
    const couponId=randomUUID(),sku=0;
    const weights=[...policy.weights];
    if(index){weights[0]+=weights[6];weights[6]=0} // ya solo quedan $5
    db.prepare(`UPDATE prize_boxes SET opened=?,kind='coupon',amount=0,weights=?,couponId=?,version=?,draw=?,snapshot=?
      WHERE id=? AND opened IS NULL`).run(now,JSON.stringify(weights),couponId,policy.version,
        policy.weights[0]+policy.weights[1],snapshot(config,sku),id);
    db.prepare(`INSERT INTO prize_coupons(id,code,owner,runId,boxId,campaign,revision,sku,cents,created,expires)
      VALUES(?,?,?,?,?,?,?,?,?,?,?)`).run(couponId,code,f.uid,f.runId,id,config.id,config.revision,sku,
        policy.cents[sku],now,now+86400000*config.ttlDays);
    prizes.audit(actor.uid,'emisión sintética NO CANJEABLE',{boxId:id,couponId,campaign:config.id,version:policy.version},now);
    if(f.redeem){
      const {ticket}=prizes.admin('staff/query',{code},actor,now);
      prizes.admin('staff/redeem',{ticket,owner:f.uid,reference:'LAB-INICIAL',confirm:true},actor,now);
    }
    return {uid:f.uid,code,redeem:f.redeem,couponId};
  });
  prizes.admin('admin/configure',{...config,active:false},actor,now);
  prizes.audit(actor.uid,'instalación de ejemplo',{campaign:config.id,count:results.length},now);
  return results;
}
