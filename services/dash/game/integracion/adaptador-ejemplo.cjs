'use strict';
// Solo para conectar dependencias del backend anfitrión. Sin credenciales
// ni rutas de identidad elegibles desde el navegador.
const {integrateDLA}=require('./cuentas.cjs');
function connect({identity,env=process.env}){
 const permissions={player:env.DLA_DASH_ROLE_PLAYER,staff:env.DLA_DASH_ROLE_STAFF,admin:env.DLA_DASH_ROLE_ADMIN};
 if(Object.values(permissions).some(p=>typeof p!=='string'||!p.trim())||new Set(Object.values(permissions)).size!==3)throw Error('Define tres permisos diferentes.');
 if(!identity?.validateRequest||!identity?.logout)throw Error('Falta el adaptador de sesión del anfitrión.');
 return integrateDLA({
  namespace:env.DLA_DASH_NAMESPACE,permissions,
  async resolveSession(req){
   const s=await identity.validateRequest(req);
   if(!s)return null;
   return {subject:s.opaqueUserId,sessionId:s.opaqueSessionId,expires:s.expiresAtMs,
    permissions:s.grants,mfa:s.strongAuthentication===true,csrf:s.dashCsrf};
  },
  endSession:(req,res)=>identity.logout(req,res)
 })
}
module.exports={connect};
