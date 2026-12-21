'use strict';
const {timingSafeEqual,randomUUID}=require('node:crypto');
const {check,fields,token,hash}=require('./reglas.cjs');
const {fresh}=require('./motor.cjs');
const cookie=(req,k)=>(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(k+'='))?.slice(k.length+1)||'';
function setCookie(res,k,v,age,secure=false){
 const old=res.getHeader('Set-Cookie')||[];
 res.setHeader('Set-Cookie',[...old,k+'='+v+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+age+(secure?'; Secure':'')])
}
const roles=Object.freeze({admin:'admin',staff:'staff',staff2:'staff',player:'player',other:'player',available:'player',redeemed:'player',none:'none'});
// Adaptador de sesión efímero EXCLUSIVO de la maqueta de bucle local.
// En producción, provideSession debe derivarse de la sesión autenticada de DLA.
function localIdentity(testKey,clock,secure=false){
 const sessionCookie=secure?'__Host-dashGuest':'dashLab';
 const sessions=new Map(),keyExpires=clock()+8*3600000;
 const issue=(res,subject,role)=>{
  const raw=token(),now=clock(),sid=hash(raw);
  check(sessions.size<512,503,'Demasiadas sesiones de laboratorio.');
  const row={subject,role,sid,csrf:token(),until:now+1800000,absolute:now+8*3600000};
  sessions.set(sid,row);setCookie(res,sessionCookie,raw,28800,secure);return row
 };
 function verify(req){
  const now=clock();
  for(const [sid,s] of sessions)if(s.until<=now||s.absolute<=now)sessions.delete(sid);
  const s=sessions.get(hash(cookie(req,sessionCookie)));
  if(!s)return null;
  if(req.method==='POST'&&req.url!=='/api/profile'&&req.headers['x-csrf']===s.csrf)s.until=Math.min(now+1800000,s.absolute);
  return s
 }
 function logout(req,res){sessions.delete(hash(cookie(req,sessionCookie)));setCookie(res,sessionCookie,'',0,secure)}
 function login(req,res,body){
  fields(body,['as','key']);
  check(clock()<keyExpires&&typeof body.key==='string'&&Object.hasOwn(roles,body.as)&&typeof body.as==='string'
   &&timingSafeEqual(Buffer.from(hash(body.key)),Buffer.from(hash(testKey))),403,'Clave de laboratorio incorrecta o vencida.');
  logout(req,res);return issue(res,'test:'+body.as,roles[body.as])
 }
 function revokeSubject(subject){for(const [id,s] of sessions)if(s.subject===subject)sessions.delete(id)}
 return {login,verify,logout,issue,revokeSubject}
}
// Contrato para la web anfitriona. No se aceptan tokens, cabeceras de
// identidad ni roles procedentes del cuerpo de las solicitudes del juego.
function integrateDLA({resolveSession,endSession,namespace,permissions}){
 check(typeof resolveSession==='function'&&typeof endSession==='function'&&typeof namespace==='string'&&namespace.trim().length>0&&permissions);
 return {
  async verify(req){
   const s=await resolveSession(req);
   if(!s||s.expires<=Date.now()||!Number.isSafeInteger(s.expires)||typeof s.sessionId!=='string'||!s.sessionId.trim()||typeof s.subject!=='string'||!s.subject.trim()||!Array.isArray(s.permissions))return null;
   const has=k=>typeof permissions[k]==='string'&&s.permissions.includes(permissions[k]);
   const role=has('admin')&&s.mfa===true?'admin':has('staff')&&s.mfa===true?'staff':has('player')?'player':'none';
   check(typeof s.csrf==='string'&&s.csrf.length>=32,401);
   return {subject:hash(JSON.stringify([namespace,s.subject])),sid:hash(namespace+'|'+s.sessionId),role,csrf:hash(JSON.stringify([namespace,s.subject,s.sessionId,s.csrf])),until:s.expires}
  },
  logout:endSession
 }
}
function accounts(db,clock,identity,secure=false){
 const linkCookie=secure?'__Host-dashLink':'dashLink';
 function player(guest=false){
  const uid=randomUUID(),now=clock();
  db.prepare('INSERT INTO players(uid,profile,rev,created,updated,guest) VALUES(?,?,0,?,?,?)')
    .run(uid,JSON.stringify(fresh()),now,now,+guest);return uid
 }
 const pendingGuest=req=>db.prepare('SELECT * FROM guests WHERE digest=? AND claimed IS NULL AND expires>?').get(hash(cookie(req,linkCookie)),clock());
 function actor(s){
  if(!s)return null;
  const a={...s,uid:s.subject};
  if(s.role==='guest'){
   const rec=db.prepare('SELECT * FROM guests WHERE uid=? AND claimed IS NULL AND expires>?').get(s.subject,clock());
   check(rec,401,'Invitado vinculado o vencido.');return a
  }
  if(s.role!=='player')return a;
  let rec=db.prepare('SELECT uid,account_uid FROM identities WHERE subject=?').get(s.subject);
  if(!rec){
   rec={uid:player()};rec.account_uid=rec.uid;db.prepare('INSERT INTO identities(subject,uid,linked,account_uid) VALUES(?,?,?,?)').run(s.subject,rec.uid,clock(),rec.uid)
  }
  a.uid=rec.uid;a.accountUid=rec.account_uid;return a
 }
 function visitor(req,res){
  let uid=pendingGuest(req)?.uid;
  if(!uid){
   const raw=token();uid=player(true);
   db.prepare('INSERT INTO guests VALUES(?,?,?,NULL)').run(hash(raw),uid,clock()+7*86400000);
   setCookie(res,linkCookie,raw,7*86400,secure)
  }
  identity.logout(req,res);return identity.issue(res,uid,'guest')
 }
 function link(req,res,a,active){
  const g=pendingGuest(req);
  check(a.role==='player'&&g,409,'No hay una partida de invitado pendiente en este navegador.');
  const current=db.prepare('SELECT * FROM players WHERE uid=?').get(a.uid);
  const exists=(table)=>db.prepare('SELECT 1 FROM '+table+' WHERE uid=? LIMIT 1').get(a.uid);
  check(current&&!current.guest&&!current.rev&&!exists('runs')&&!exists('archives')&&!exists('commands'),409,'El perfil de destino ya contiene datos. No se pueden fusionar saldos.');
  check(!db.prepare('SELECT 1 FROM prize_coupons WHERE owner=?').get(g.uid),409,'Revisar el historial del invitado.');
  check(!active(g.uid),409,'Termina antes la carrera de invitado.');
  check(db.prepare('UPDATE guests SET claimed=? WHERE uid=? AND claimed IS NULL').run(clock(),g.uid).changes===1,409);
  check(db.prepare('UPDATE identities SET uid=?,linked=? WHERE subject=? AND uid=?').run(g.uid,clock(),a.subject,a.uid).changes===1,409);
  db.prepare("UPDATE players SET guest=0,board_visible=0,alias_key=NULL,profile=json_set(profile,'$.revision',rev+1,'$.alias','','$.team',-1),rev=rev+1,updated=? WHERE uid=?").run(clock(),g.uid);
  db.prepare('DELETE FROM players WHERE uid=? AND rev=0').run(a.uid);
  identity.revokeSubject?.(g.uid);setCookie(res,linkCookie,'',0,secure);
  a.uid=g.uid;return g.uid
 }
 return {actor,visitor,link,pendingGuest}
}
module.exports={accounts,localIdentity,integrateDLA};
