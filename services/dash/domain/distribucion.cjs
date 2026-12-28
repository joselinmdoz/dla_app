'use strict';
// Un único contrato para el emisor y el simulador privado. No se sirve como recurso web.
const products=[12,14,16,18,15].map(n=>Object.freeze({id:'DLA-'+n,cents:n===15?1000:500}));
const policy=Object.freeze({
 version:'v10.1',total:100000,
 products:Object.freeze(products),
 weights:Object.freeze([91799,8000,50,50,50,50,1]),
 boxes:Object.freeze(['12×12×12','14×14×14','16×16×16','18×18×18','15×15×15']),
 cents:Object.freeze(products.map(x=>x.cents))
});
if(policy.weights.reduce((total,n)=>total+n,0)!==policy.total||
   policy.weights[1]!==require('../game/src/economia.js').ticketWeight)
 throw Error('Distribución de recompensas incoherente.');
// Las franjas se determinan antes de aplicar restricciones. Eliminar una categoría
// nunca desplaza la franja de otra, ni siquiera la de fichas.
function category(draw){
 if(!Number.isInteger(draw)||draw<0||draw>=policy.total)throw RangeError('Posición de sorteo inválida.');
 return policy.weights.findIndex(n=>(draw-=n)<0)
}
function snapshot(c,sku){
 return JSON.stringify({product:c.products[sku].id,box:policy.boxes[sku],cents:c.products[sku].cents,sku,name:c.name,
   rules:c.rules,eligibility:c.eligibility,terms:c.terms,ttlDays:c.ttlDays})
}
module.exports=Object.freeze({policy,category,snapshot});
