'use strict';
const { randomUUID, randomInt } = require('node:crypto');
const { check, integer } = require('./reglas.cjs');
const economy = require('../game/src/economia.js');

// Production virtual rewards. No laboratory coupons or commercial entitlements.
function rewards(db) {
  async function audit(actor, event, details, at = Date.now()) {
    await db.query('INSERT INTO audit(at,actor,event,details) VALUES($1,$2,$3,$4)', [at, actor, event, details]);
  }
  async function wallet(uid) {
    const pending = (await db.query(`SELECT b.id FROM reward_boxes b JOIN reward_runs r USING(run_id)
      WHERE r.owner=$1 AND b.opened IS NULL ORDER BY r.granted,r.run_id,b.ordinal`, [uid])).rows;
    const history = (await db.query(`SELECT b.id,b.run_id AS "runId",b.opened,b.reward
      FROM reward_boxes b JOIN reward_runs r USING(run_id) WHERE r.owner=$1 AND b.opened IS NOT NULL
      ORDER BY b.opened DESC,b.id DESC LIMIT 250`, [uid])).rows;
    return { pending: pending.map(b => b.id),
      history: history.map(b => ({ ...b.reward, id:b.id, runId:b.runId, opened:b.opened, skin:b.reward.id, couponId:null })),
      coupons: [], terms: null };
  }
  async function grant(uid, runId, count, now) {
    check(db.isTransaction, 500);
    const r = (await db.query("SELECT boxes FROM runs WHERE id=$1 AND uid=$2 AND status='done' AND started<=finished AND finished<=$3", [runId,uid,now])).rows[0];
    check(r && integer(count,0,10000) && count === r.boxes, 409, 'La carrera no permite emitir esas cajas.');
    await db.query('INSERT INTO reward_runs VALUES($1,$2,$3)', [runId,uid,now]);
    await db.query(`INSERT INTO reward_boxes(id,run_id,ordinal)
      SELECT id,$1,ordinal::integer FROM unnest($2::text[]) WITH ORDINALITY AS boxes(id,ordinal)`,
      [runId, Array.from({length:count}, () => randomUUID())]);
    await audit(uid, 'cajas.verificadas', {runId,count}, now);
  }
  async function open(uid, boxId, level, now, upgrade, profile) {
    check(db.isTransaction && integer(level,1,97) && integer(upgrade,0,5), 400);
    const b = (await db.query(`SELECT b.id FROM reward_boxes b JOIN reward_runs r USING(run_id)
      WHERE b.id=$1 AND r.owner=$2 AND b.opened IS NULL`, [boxId,uid])).rows[0];
    check(b,409,'La caja ya no está disponible.');
    const drop = randomInt(100000) < economy.ticketWeight ? economy.draw(randomInt) : null;
    const reward = drop ? {kind:'tickets',...drop, converted:economy.conversion(profile,drop.hero,drop.id,drop.amount),version:'virtual-v10.1'}
      : {kind:'coins',amount:economy.coin(randomInt,upgrade),version:'virtual-v10.1'};
    const result = await db.query('UPDATE reward_boxes SET opened=$1,reward=$2 WHERE id=$3 AND opened IS NULL', [now,reward,boxId]);
    check(result.rowCount === 1,409,'La caja ya se abrió.');
    await audit(uid,'caja.abierta',{boxId,...reward},now);
    return reward;
  }
  return {audit,wallet,grant,open};
}
module.exports = { rewards };
