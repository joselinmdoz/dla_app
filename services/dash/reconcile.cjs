'use strict';
// An unavailable DLA never logs players out. Apply only complete, validated responses.
function reconciler(db,config,audit) {
  let running=false;
  return async function reconcile() {
    if(running)return;
    running=true;
    try{
      const subjects=(await db.query(`SELECT subject FROM identities UNION SELECT subject FROM panel_sessions ORDER BY subject`)).rows.map(r=>r.subject);
      for(let offset=0;offset<subjects.length;offset+=100){
        const batch=subjects.slice(offset,offset+100);
        let response;
        try{response=await fetch(new URL('/api/dash/accounts',config.dlaOrigin),{method:'POST',redirect:'error',
          headers:{'Content-Type':'application/json',Authorization:'Bearer '+config.bridgeSecret},
          body:JSON.stringify({subjects:batch}),signal:AbortSignal.timeout(8000)});}catch{return;}
        if(!response.ok)return;
        const body=await response.json();
        if(!Array.isArray(body.accounts)||body.accounts.length!==batch.length||new Set(body.accounts.map(a=>a.subject)).size!==batch.length||
          !body.accounts.every(a=>batch.includes(a.subject)&&typeof a.active==='boolean'))return;
        await db.tx(async()=>{
          for(const account of body.accounts){
            const result=await db.query('UPDATE identities SET dla_disabled=$1 WHERE subject=$2 AND dla_disabled<>$1',
              [!account.active,account.subject]);
            if(!account.active)await db.query('DELETE FROM sessions WHERE subject=$1',[account.subject]);
            if(!account.active||account.canManageDash!==true)await db.query('DELETE FROM panel_sessions WHERE subject=$1',[account.subject]);
            if(result.rowCount)await audit('DLA','cuenta.conciliada',{subject:account.subject,active:account.active});
          }
        });
      }
    }catch(error){console.error('Account reconciliation unavailable:',error.code||error.name);}
    finally{running=false;}
  };
}
module.exports={reconciler};
