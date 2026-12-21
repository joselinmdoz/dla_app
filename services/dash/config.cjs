'use strict';
function config(env=process.env) {
  const production=env.NODE_ENV==='production';
  const origin=(name)=>{
    const u=new URL(env[name]);
    if(u.username||u.password||u.pathname!=='/'||u.search||u.hash||
      (u.protocol!=='https:'&&!(u.protocol==='http:'&&!production&&['localhost','127.0.0.1'].includes(u.hostname))))
      throw Error(name+' must be an HTTPS origin (local HTTP only in development)');
    return u.origin;
  };
  for(const name of ['DATABASE_URL','DASH_ORIGIN','DLA_ORIGIN','DASH_BRIDGE_SECRET','DASH_NONCE_SECRET'])
    if(!env[name])throw Error('Missing '+name);
  for(const name of ['DASH_BRIDGE_SECRET','DASH_NONCE_SECRET'])
    if(env[name].length<43)throw Error(name+' must contain at least 43 random characters');
  const dashOrigin=origin('DASH_ORIGIN');
  const sessionDays=Number(env.DASH_SESSION_DAYS||30);
  if(!Number.isInteger(sessionDays)||sessionDays<1||sessionDays>90)throw Error('DASH_SESSION_DAYS: 1–90');
  return {databaseUrl:env.DATABASE_URL,origin:dashOrigin,dlaOrigin:origin('DLA_ORIGIN'),
    bridgeSecret:env.DASH_BRIDGE_SECRET,nonceSecret:env.DASH_NONCE_SECRET,
    secure:dashOrigin.startsWith('https:'),sessionDays,port:Number(env.PORT||8787)};
}
module.exports={config};
