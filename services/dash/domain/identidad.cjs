'use strict';
const { check, fields, integer, hash, nickname, aliasShape, windowStart, Rejection } = require('./reglas.cjs');
const { version: contract, renamePrice: price } = require('../game/src/economia.js');
const verified = `r.status='done' AND r.abandoned=0 AND r.eligible=1 AND r.digest IS NOT NULL
 AND r.score IS NOT NULL AND r.skill IS NOT NULL AND r.alias IS NOT NULL AND r.alias<>''`;
function allowed(alias) {
    if (!alias)
        return 0;
    try {
        return +(nickname(alias).alias === alias);
    }
    catch (e) {
        if (e instanceof Rejection)
            return 0;
        throw e;
    }
}
// Todas las mutaciones se llaman desde la transacción BEGIN IMMEDIATE del
// servidor. checked y update son las mismas funciones que usa el inventario.
function identity({ db, prizes, clock, checked, update }) {
    const one = async (sql, ...args) => (await db.prepare(sql).get(...args));
    async function lockedUntil(uid) {
        const now = clock();
        const last = (await one(`SELECT r.finished FROM runs r JOIN run_rules m ON m.id=r.id
    WHERE m.contract=? AND r.uid=? AND ${verified}
    AND r.province IS NOT NULL AND r.finished BETWEEN ? AND ?
    ORDER BY r.finished DESC LIMIT 1`, contract, uid, Math.min(windowStart('week', now), windowStart('month', now)), now));
        if (!last)
            return 0;
        const d = new Date(last.finished);
        return Math.max(windowStart('week', last.finished) + 7 * 86400000, Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
    }
    async function info(p) {
        const alias = p.guest || !p.alias_key ? '' : p.profile.alias, moderated = !!alias && !allowed(alias);
        return { alias, team: p.profile.team, price: alias ? price : 0, visible: !!alias && !moderated && !!p.board_visible,
            moderated, lockedUntil: p.guest ? 0 : (await lockedUntil(p.uid)) };
    }
    async function team(p, next) {
        check(integer(next, -1, 15));
        if (next === p.profile.team)
            return;
        check(!(await lockedUntil(p.uid)), 409, 'La representación seguirá fija hasta el cierre de la semana y del mes en UTC.');
        p.profile.team = next;
    }
    async function rename(p, name, actor, kind, cost, op = null, reason = null, digest = null) {
        check(db.isTransaction, 500);
        const before = p.alias_key ? p.profile.alias : null;
        // Las reservas antiguas impiden que alguien adopte el nombre de otro
        // corredor cuando este decida cambiarlo. También se comparan variantes.
        check(!(await one('SELECT 1 FROM players WHERE alias_key=? AND uid<>?', name.key, p.uid)) &&
            !(await one('SELECT 1 FROM alias_history WHERE uid<>? AND shape=? LIMIT 1', p.uid, aliasShape(name.alias))), 409, 'Ese apodo ya existe o se parece a uno reservado. Prueba con otro.');
        check(integer(p.profile.coins, cost, Number.MAX_SAFE_INTEGER), 422, 'Saldo de monedas insuficiente.');
        const now = clock();
        (await db.prepare(`INSERT INTO alias_history(uid,old_alias,new_alias,kind,cost,rev,at,actor,reason,op,digest,shape)
   VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`).run(p.uid, before, name.alias, kind, cost, p.rev + 1, now, actor, reason, op, digest, aliasShape(name.alias)));
        p.profile.coins -= cost;
        p.profile.alias = name.alias;
        p.alias_key = name.key;
        (await prizes.audit(actor, kind === 'admin' ? 'alias.correccion' : 'alias.eleccion', { uid: p.uid, rev: p.rev + 1, before, after: name.alias, cost, reason, op }, now));
    }
    // Los clientes anteriores pueden comunicar su primera elección. Ninguna
    // salida ni sincronización pasiva puede gastar monedas o borrar un apodo.
    async function settings(p, data) {
        check(typeof data.alias === 'string' && data.alias.length <= 40);
        if (p.guest) {
            check(data.alias === p.profile.alias && data.team === p.profile.team, 403, 'Solo una cuenta puede participar en la clasificación.');
            return;
        }
        if (data.alias !== p.profile.alias) {
            const name = nickname(data.alias === '' ? null : data.alias);
            check(!p.alias_key && name.key, 409, 'Revisa el cambio de apodo en tu perfil.');
            (await rename(p, name, p.uid, 'player', 0));
            p.board_visible = 1;
        }
        (await team(p, data.team));
    }
    async function change(p, a, data, op) {
        check(a.role === 'player' && !p.guest && a.uid === p.uid, 403, 'Se requiere una cuenta de jugador.');
        fields(data, ['alias', 'team', 'price', ...(Object.hasOwn(data || {}, 'visible') ? ['visible'] : [])]);
        const name = nickname(data.alias === '' ? null : data.alias);
        check(name.alias || !p.alias_key, 422, 'Para salir de la clasificación, oculta tu apodo sin borrarlo.');
        const changed = !!name.alias && (!p.alias_key || name.alias !== p.profile.alias);
        const cost = changed && p.alias_key ? price : 0;
        check(data.price === cost, 409, 'Revisa el coste antes de confirmar el cambio de apodo.');
        const visible = 'visible' in data ? data.visible : p.alias_key ? !!p.board_visible : !!name.alias;
        check(typeof visible === 'boolean' && (!visible || name.alias), 422, 'Elige un apodo para figurar en la clasificación.');
        (await team(p, data.team));
        if (changed)
            (await rename(p, name, p.uid, 'player', cost, op));
        p.board_visible = +visible;
        return { kind: 'identity', coins: cost ? -cost : 0, team: p.profile.team, visible };
    }
    async function admin(a, b) {
        check(a.role === 'admin', 403);
        const read = Object.keys(b).length === 1;
        fields(b, read ? ['uid'] : ['uid', 'rev', 'alias', 'reason', 'op']);
        check(typeof b.uid === 'string' && b.uid.length === 36);
        const current = (await one("SELECT rev,profile::jsonb->>'alias' AS alias FROM players WHERE uid=? AND guest=0", b.uid));
        check(current, 404, 'Cuenta no encontrada.');
        if (read) {
            const rows = (await db.prepare(`SELECT old_alias AS "before",new_alias AS "after",at,cost,reason,kind
     FROM alias_history WHERE uid=? ORDER BY id DESC LIMIT 50`).all(b.uid));
            return { uid: b.uid, ...current, history: rows.map(({ kind, ...r }) => ({ ...r, admin: kind === 'admin' })) };
        }
        check(typeof b.op === 'string' && /^[a-f0-9]{32}$/i.test(b.op));
        check(typeof b.reason === 'string' && b.reason.trim().length >= 8 && b.reason.length <= 180 &&
            !/[\p{C}\p{Zl}\p{Zp}<>]/u.test(b.reason), 422, 'Indica un motivo de 8 a 180 caracteres, sin datos personales.');
        const digest = hash(JSON.stringify([b.uid, b.rev, b.alias, b.reason]));
        const old = (await one("SELECT uid,rev,new_alias AS alias,digest FROM alias_history WHERE kind='admin' AND actor=? AND op=?", a.uid, b.op));
        if (old) {
            check(digest === old.digest, 409, 'Identificador reutilizado con otros datos.');
            return { uid: old.uid, rev: old.rev, alias: old.alias, repeated: true };
        }
        const p = (await checked({ uid: b.uid }, b.rev)), name = nickname(b.alias);
        check(p.alias_key && name.key && p.profile.alias !== name.alias, 422, 'Indica una corrección para un apodo existente.');
        (await rename(p, name, a.uid, 'admin', 0, b.op, b.reason.trim(), digest));
        (await update(p));
        return { uid: p.uid, rev: p.rev + 1, alias: name.alias };
    }
    async function ranking(a, b) {
        check(a.role === 'player', 403);
        fields(b, ['period', 'metric', 'group', 'map']);
        check(['points', 'skill', 'equal'].includes(b.metric) && ['map', 'province', 'individual'].includes(b.group) &&
            (b.map === null || b.group === 'map' && integer(b.map, 0, 15)));
        const key = b.metric === 'points' ? 'score' : 'skill', group = b.group === 'province' ? 'province' : b.group === 'individual' ? 'uid' : 'map';
        const now = clock(), cutoff = windowStart(b.period, now), single = b.map !== null;
        const sql = `SELECT map,hero,level,province AS team,alias,score AS points,skill,finished AS at FROM (
    SELECT r.id,r.map,r.hero,r.level,r.province,r.score,r.skill,r.finished,p.profile::jsonb->>'alias' AS alias,
      ROW_NUMBER() OVER(PARTITION BY r.${group} ORDER BY r.${key} DESC,r.finished,r.id) pos
    FROM runs r JOIN players p ON p.uid=r.uid JOIN run_rules m ON m.id=r.id
    WHERE ${verified} AND r.${group} IS NOT NULL AND p.guest=0 AND p.board_visible=1
      AND p.alias_key IS NOT NULL 
      AND r.finished BETWEEN ? AND ? AND m.contract=? AND m.equalized=? ${single ? 'AND r.map=?' : ''})
    AS ranked WHERE pos<=? ORDER BY ${key} DESC,finished,id LIMIT 16`;
        return { test: false, public: true, rows: (await db.prepare(sql).all(cutoff, now, contract, +(b.metric === 'equal'), ...(single ? [b.map, 5] : [1]))) };
    }
    return { settings, info, change, admin, ranking };
}
module.exports = { identity };
