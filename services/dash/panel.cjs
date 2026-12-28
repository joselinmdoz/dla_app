'use strict';
const {check,fields,regions}=require('./domain/reglas.cjs');
const {suitNames}=require('./game/src/perfil.js');
const simulation=require('./domain/simulador.cjs');
function makePanel(db,game,prizes){
  const q=async(sql,args=[]) => (await db.query(sql,args)).rows;
  async function stats(b){
    fields(b,['from','to']);
    check(Number.isSafeInteger(b.from)&&Number.isSafeInteger(b.to)&&b.from>=0&&b.from<b.to,400,'Rango de fechas no válido.');
    const args=[b.from,b.to];
    const [summary]=await q(`SELECT
      (SELECT count(*) FROM players WHERE guest=0 AND created >= $1 AND created < $2) registered,
      (SELECT count(*) FROM players WHERE guest=1 AND created >= $1 AND created < $2) guests,
      (SELECT count(DISTINCT uid) FROM runs WHERE status='done' AND finished >= $1 AND finished < $2) active,
      (SELECT count(*) FROM runs WHERE status='done' AND finished >= $1 AND finished < $2) runs,
      (SELECT count(*) FROM runs WHERE status='done' AND abandoned=1 AND finished >= $1 AND finished < $2) retired,
      (SELECT coalesce(sum(boxes),0) FROM runs WHERE status='done' AND finished >= $1 AND finished < $2) boxes,
      (SELECT coalesce(sum(coins),0) FROM runs WHERE status='done' AND finished >= $1 AND finished < $2) coins,
      (SELECT count(*) FROM reward_boxes WHERE opened >= $1 AND opened < $2) opened`,args);
    const maps=await q(`SELECT map,count(*) runs,count(DISTINCT uid) active,coalesce(sum(meters),0) meters,
      coalesce(sum(coins),0) coins,coalesce(sum(boxes),0) boxes FROM runs
      WHERE status='done' AND finished >= $1 AND finished < $2 GROUP BY map ORDER BY map`,args);
    const heroes=await q(`SELECT hero,count(*) runs,count(DISTINCT uid) active,coalesce(sum(meters),0) meters,
      coalesce(sum(coins),0) coins,coalesce(sum(boxes),0) boxes FROM runs
      WHERE status='done' AND finished >= $1 AND finished < $2 GROUP BY hero ORDER BY hero`,args);
    const provinces=await q(`SELECT province,count(*) runs,count(DISTINCT uid) active,coalesce(sum(meters),0) meters,
      coalesce(sum(coins),0) coins,coalesce(sum(boxes),0) boxes FROM runs
      WHERE status='done' AND province IS NOT NULL AND finished >= $1 AND finished < $2 GROUP BY province ORDER BY province`,args);
    const skins=await q(`SELECT (result::jsonb->>'hero')::int hero,(result::jsonb->>'id')::int skin,
      count(*) acquired,count(*) FILTER(WHERE result::jsonb->>'method'='coins') bought,
      count(*) FILTER(WHERE result::jsonb->>'method'='fragments') collected FROM commands
      WHERE kind='skin' AND result::jsonb->>'method' IN ('coins','fragments') AND created >= $1 AND created < $2
      GROUP BY 1,2 ORDER BY 1,2`,args);
    const ranking=await q(`SELECT r.province,r.map,r.hero,r.level,r.score,r.finished,p.profile::jsonb->>'alias' alias
      FROM runs r JOIN players p ON p.uid=r.uid JOIN run_rules m ON m.id=r.id
      WHERE r.status='done' AND r.eligible=1 AND r.abandoned=0 AND r.digest IS NOT NULL AND m.equalized=0
      AND r.province IS NOT NULL AND p.board_visible=1 AND p.guest=0
      AND r.finished >= $1 AND r.finished < $2 ORDER BY r.score DESC,r.finished LIMIT 50`,args);
    const audit=await q('SELECT at,actor,event,details FROM audit WHERE at >= $1 AND at < $2 ORDER BY id DESC LIMIT 200',args);
    return {summary,maps:maps.map(r=>({...r,name:regions[r.map]})),
      provinces:provinces.map(r=>({...r,name:regions[r.province]})),
      heroes:heroes.map(r=>({...r,name:r.hero?'Leo':'Dani'})),
      skins:skins.map(r=>({...r,name:r.hero?'Leo':'Dani',design:suitNames[r.hero]?.[r.skin]||'Desconocido'})),ranking,audit,regions};
  }
  async function players(b){
    fields(b,['search']);check(typeof b.search==='string'&&b.search.trim().length<=100);
    const term=b.search.trim().replace(/[\\%_]/g,'\\$&');
    return {players:await q(`SELECT p.uid,p.rev,p.profile::jsonb->>'alias' alias,p.profile::jsonb->>'coins' coins,
      i.account_uid account,i.subject,i.blocked,i.dla_disabled AS "dlaDisabled",p.updated
      FROM players p JOIN identities i ON i.uid=p.uid WHERE p.guest=0
      AND (p.profile::jsonb->>'alias' ILIKE $1 ESCAPE '\\' OR i.account_uid ILIKE $1 ESCAPE '\\' OR i.subject ILIKE $1 ESCAPE '\\')
      ORDER BY p.updated DESC LIMIT 50`,['%'+term+'%'])};
  }
  async function account(b,actor){
    fields(b,['subject','blocked']);check(typeof b.subject==='string'&&b.subject.length>0&&b.subject.length<=128&&typeof b.blocked==='boolean');
    const updated=await db.query('UPDATE identities SET blocked=$1 WHERE subject=$2 RETURNING uid',[b.blocked,b.subject]);
    check(updated.rowCount===1,404,'Jugador no encontrado.');
    if(b.blocked)await db.query('DELETE FROM sessions WHERE subject=$1',[b.subject]);
    await prizes.audit(actor,'cuenta.acceso',{subject:b.subject,blocked:b.blocked});return {ok:true};
  }
  async function settings(b,actor){
    fields(b,['revision','rankingEnabled','maintenance','message']);
    check(Number.isInteger(b.revision)&&typeof b.rankingEnabled==='boolean'&&typeof b.maintenance==='boolean'&&typeof b.message==='string'&&b.message.length<=300);
    const r=await db.query(`UPDATE game_settings SET revision=revision+1,ranking_enabled=$1,maintenance=$2,message=$3,updated_at=$4
      WHERE id=1 AND revision=$5 RETURNING *`,[b.rankingEnabled,b.maintenance,b.message,Date.now(),b.revision]);
    check(r.rowCount===1,409,'La configuración cambió. Actualiza antes de guardar.');
    await prizes.audit(actor,'configuracion.actualizada',b);return r.rows[0];
  }
  async function handle(route,b,actor){
    if(route==='stats')return stats(b);
    if(route==='players')return players(b);
    if(route==='account')return account(b,actor.subject);
    if(route==='settings')return settings(b,actor.subject);
    if(route==='alias')return game.adminIdentity({role:'admin',uid:actor.subject},b);
    if(route==='configuration'){fields(b,[]);return (await q('SELECT * FROM game_settings WHERE id=1'))[0];}
    if(route==='simulate'){
      if(!Object.keys(b).length)return {defaults:simulation.defaults};
      return simulation.simulate(b);
    }
    check(false,404,'Operación no disponible.');
  }
  return {handle};
}
module.exports={makePanel};
