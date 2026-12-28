'use strict';
const { randomUUID } = require('node:crypto');
const { fresh } = require('./domain/motor.cjs');
const { hash, token, check } = require('./domain/reglas.cjs');
function cookie(req, name) {
  return (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(name+'='))?.slice(name.length+1) || '';
}
function setCookie(res,name,value,age,secure) {
  const existing=res.getHeader('Set-Cookie') || [];
  res.setHeader('Set-Cookie',[...(Array.isArray(existing)?existing:[existing]),
    `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure?'; Secure':''}`]);
}
function accounts(db,config) {
  const name=config.secure?'__Host-dashSession':'dashSession';
  const linkName=config.secure?'__Host-dashLink':'dashLink';
  const adminName=config.secure?'__Host-dashAdmin':'dashAdmin';
  const age=config.sessionDays*86400;
  async function issue(res,subject,role='player') {
    const raw=token(),now=Date.now();
    const lifetime=role==='guest'?Math.min(age,7*86400):age;
    await db.query('INSERT INTO sessions VALUES($1,$2,$3,$4,$5,$6)',[hash(raw),subject,role,token(),now+lifetime*1000,now]);
    setCookie(res,name,raw,lifetime,config.secure);
  }
  async function verify(req) {
    const s=(await db.query(`SELECT s.* FROM sessions s LEFT JOIN identities i ON i.subject=s.subject
      WHERE s.digest=$1 AND s.expires>$2 AND coalesce(i.blocked,false)=false
      AND coalesce(i.dla_disabled,false)=false`,[hash(cookie(req,name)),Date.now()])).rows[0];
    return s?{subject:s.subject,sid:s.digest,role:s.role,csrf:s.csrf,until:s.expires}:null;
  }
  async function logout(req,res) {
    await db.query('DELETE FROM sessions WHERE digest=$1',[hash(cookie(req,name))]);
    setCookie(res,name,'',0,config.secure);
  }
  async function issueAdmin(res,subject) {
    const raw=token(),now=Date.now(),lifetime=3600;
    await db.query('INSERT INTO panel_sessions VALUES($1,$2,$3,$4,$5)',[hash(raw),subject,token(),now+lifetime*1000,now]);
    setCookie(res,adminName,raw,lifetime,config.secure);
  }
  async function verifyAdmin(req) {
    const row=(await db.query('SELECT * FROM panel_sessions WHERE digest=$1 AND expires>$2',[hash(cookie(req,adminName)),Date.now()])).rows[0];
    return row?{subject:row.subject,sid:row.digest,csrf:row.csrf,until:row.expires}:null;
  }
  async function logoutAdmin(req,res) {
    await db.query('DELETE FROM panel_sessions WHERE digest=$1',[hash(cookie(req,adminName))]);
    setCookie(res,adminName,'',0,config.secure);
  }
  async function player(guest=false) {
    const uid=randomUUID(),now=Date.now();
    await db.query('INSERT INTO players(uid,profile,created,updated,guest) VALUES($1,$2,$3,$3,$4)',[uid,JSON.stringify(fresh()),now,+guest]);
    return uid;
  }
  async function actor(s) {
    if(!s)return null;
    if(s.role==='guest'){
      const g=(await db.query('SELECT uid FROM guests WHERE uid=$1 AND claimed IS NULL AND expires>$2',[s.subject,Date.now()])).rows[0];
      check(g,401,'Invitado vencido o vinculado.');return {...s,uid:g.uid};
    }
    let r=(await db.query('SELECT * FROM identities WHERE subject=$1',[s.subject])).rows[0];
    check(!r?.blocked&&!r?.dla_disabled,403,'Esta cuenta está suspendida en el juego o en DLA.');
    if(!r){
      const uid=await player();
      r={uid,account_uid:uid};
      await db.query('INSERT INTO identities(subject,uid,account_uid,linked) VALUES($1,$2,$2,$3)',[s.subject,uid,Date.now()]);
    }
    return {...s,uid:r.uid,accountUid:r.account_uid};
  }
  async function pendingGuest(req) {
    return (await db.query('SELECT * FROM guests WHERE digest=$1 AND claimed IS NULL AND expires>$2',[hash(cookie(req,linkName)),Date.now()])).rows[0];
  }
  async function visitor(req,res) {
    let g=await pendingGuest(req);
    if(!g){
      const raw=token(),uid=await player(true);
      await db.query('INSERT INTO guests VALUES($1,$2,$3,NULL)',[hash(raw),uid,Date.now()+7*86400000]);
      setCookie(res,linkName,raw,7*86400,config.secure);g={uid};
    }
    await logout(req,res);await issue(res,g.uid,'guest');
  }
  async function link(req,res,a,active) {
    const g=await pendingGuest(req);
    check(a.role==='player'&&g,409,'No hay invitado vinculable.');
    const p=(await db.query('SELECT rev FROM players WHERE uid=$1',[a.uid])).rows[0];
    const used=(await db.query(`SELECT 1 FROM runs WHERE uid=$1 UNION ALL SELECT 1 FROM commands WHERE uid=$1
      UNION ALL SELECT 1 FROM archives WHERE uid=$1 LIMIT 1`,[a.uid])).rows.length;
    check(p?.rev===0&&!used,409,'La cuenta ya tiene progreso; no se pueden fusionar saldos.');
    check(!await active(g.uid),409,'Termina la carrera del invitado antes de vincular.');
    await db.query('UPDATE guests SET claimed=$1 WHERE uid=$2',[Date.now(),g.uid]);
    await db.query('UPDATE identities SET uid=$1,linked=$2 WHERE subject=$3',[g.uid,Date.now(),a.subject]);
    await db.query(`UPDATE players SET guest=0,board_visible=0,alias_key=NULL,
      profile=(profile::jsonb || jsonb_build_object('revision',rev+1,'alias','','team',-1))::text,
      rev=rev+1,updated=$1 WHERE uid=$2`,[Date.now(),g.uid]);
    await db.query('DELETE FROM players WHERE uid=$1',[a.uid]);
    await db.query("DELETE FROM sessions WHERE subject=$1 AND role='guest'",[g.uid]);
    setCookie(res,linkName,'',0,config.secure);a.uid=g.uid;
  }
  return {issue,verify,logout,issueAdmin,verifyAdmin,logoutAdmin,actor,visitor,pendingGuest,link};
}
module.exports={accounts,cookie,setCookie};
