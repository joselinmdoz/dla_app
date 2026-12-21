'use strict';
const { randomBytes, createHash } = require('node:crypto');
const { Hz, maxTicks } = require('./motor.cjs');

class Rejection extends Error {
  constructor(status,message){super(message);this.status=status}
}
function check(ok,status=400,msg='Datos no válidos.'){
  if(!ok)throw new Rejection(status,msg);
}
function fields(obj,names){
  check(obj && typeof obj==='object' && !Array.isArray(obj) &&
    Object.keys(obj).length===names.length && names.every(name=>Object.hasOwn(obj,name)),
    400,'Campos incompletos o inesperados.');
}
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const token=()=>randomBytes(32).toString('base64url');
const hash=x=>createHash('sha256').update(x).digest('hex');
const isToken=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{43}$/.test(x);
const regions=[
  'La Habana','Sancti Spíritus','Camagüey','Santiago de Cuba','Pinar del Río','Artemisa',
  'Mayabeque','Matanzas','Cienfuegos','Villa Clara','Ciego de Ávila','Las Tunas',
  'Holguín','Granma','Guantánamo','Isla de la Juventud'
];
const isMap=n=>integer(n,0,regions.length-1);
const aliasKey=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}|_/gu,'');
// Comparación secundaria para no aceptar «Lun4» como otro titular de «Luna».
// La clave original sigue siendo compatible con los perfiles existentes.
const letters=s=>s.replace(/\d/g,n=>'oizeasgtbq'[+n]);
const aliasShape=s=>letters(aliasKey(s)).replace(/l/g,'i');
const reserved=/adm[il]n|moderador|soporte|of{1,2}[il]c[il]a[il]|staff|equipo|sistema|supervisor|atencioncliente|dla|dia(envios|dash)|puta|puto|mierda|pinga|maricon|cabron|joder|cojon|pendejo|singao|singado|fuck|nigg|nazi|https?|www/;
function barred(key){
  const forms=[key,key.replace(/\d/g,''),letters(key),letters(key.replace(/1/g,'l').replace(/9/g,'g'))];
  return forms.some(s=>reserved.test(s)||reserved.test(s.replace(/(.)\1+/g,'$1')))
}
function nickname(raw){
  if(raw===null)return {alias:null,key:null};
  check(typeof raw==='string'&&raw.length<=40);
  const alias=raw.normalize('NFC').trim();
  const key=aliasKey(alias);
  check(/^[a-záéíóúüñ][a-záéíóúüñ0-9_]{2,15}$/i.test(alias) && key.length>=3 &&
    key.replace(/\D/g,'').length<5 && !barred(key),
    422,'Usa de 3 a 16 letras, dígitos o guiones bajos. Evita datos personales, insultos y nombres oficiales.');
  return {alias,key};
}
function controls(data){
  fields(data,['nonce','ticks','inputs']);
  const {nonce,ticks,inputs}=data;
  check(isToken(nonce)&&integer(ticks,1,maxTicks)&&Array.isArray(inputs)&&inputs.length<=12000);
  let last=-1,channel=-1;
  for(let i=0;i<inputs.length;i++){
    const pair=inputs[i];
    check(Array.isArray(pair)&&pair.length===2);
    const [t,a]=pair;
    const next=typeof a==='number'?0:1;
    check(integer(t,0,ticks-1)&&t>=last&&[1,-1,'jump','slide'].includes(a) &&
      (t!==last || channel!==next && (i<2 || inputs[i-2][0]!==t)) &&
      (i<14 || t-inputs[i-14][0]>=Hz),422,'Secuencia de controles inválida.');
    channel=next;last=t;
  }
}
function windowStart(period,now){
  if(period==='all')return 0;
  const d=new Date(now);
  if(period==='week')return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()-(d.getUTCDay()+6)%7);
  check(period==='month');
  return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1);
}
module.exports={Rejection,check,fields,integer,token,hash,isToken,regions,isMap,nickname,aliasShape,controls,windowStart};
