'use strict';
// Laboratorio privado. Nunca se distribuye el directorio de datos.
const fs=require('node:fs'),path=require('node:path');
const {createApp}=require('./servidor.cjs'),{token}=require('./reglas.cjs');
const args=process.argv.slice(2),get=(k,d)=>args.includes(k)?args[args.indexOf(k)+1]:d;
const base=get('--base','laboratorio.sqlite'),port=Number(get('--puerto',8787));
const folder=path.join(__dirname,'.privado','v10');
const print=({origin,key,expires})=>{
 console.log('\nDLA DASH V10   |   ENTORNO DE ENSAYO   |   SIN VALOR COMERCIAL\n');
 console.log('Abre en esta PC: '+origin+'/');
 console.log('Clave temporal para los perfiles de prueba:  '+key+'\n');
 console.log('Acceso hasta '+new Date(expires).toLocaleString('es')+'. No compartas la clave.');
 console.log('Para probar el canje, abre una ventana normal como cliente y otra InPrivate como empleado.');
 console.log('Para detener el laboratorio: node integracion/local.cjs --detener --puerto '+port)
};
async function main(){
 if(process.env.NODE_ENV==='production'||!Number.isInteger(port)||port<1024||port>65535||!(/^(laboratorio|recuperado-\d{14}-[a-f0-9]{12})\.sqlite$/).test(base))throw Error('Parámetros no válidos');
 const addr='http://127.0.0.1:'+port,dbPath=path.join(folder,base),info=path.join(folder,'acceso-'+port+'.json'),stop=info+'.stop';
 fs.mkdirSync(folder,{recursive:true,mode:0o700});
 if(fs.lstatSync(folder).isSymbolicLink()||[dbPath,info,stop].some(f=>fs.existsSync(f)&&!fs.lstatSync(f).isFile()))throw Error('Revisar la carpeta de ensayo.');
 const existing=fs.existsSync(info)?JSON.parse(fs.readFileSync(info,'utf8')):null;
 if(existing&&existing.origin===addr){
  const up=await fetch(addr+'/api/session',{redirect:'error',signal:AbortSignal.timeout(1500)}).then(r=>r.json()).catch(()=>null);
  if(up?.test){
   if(args.includes('--detener')){
    fs.writeFileSync(stop,existing.instance,{mode:0o600});console.log('Cierre solicitado para '+addr);return
   }
   if(existing.base!==base||existing.expires<=Date.now())throw Error('Detén primero el laboratorio de ese puerto y vuelve a abrirlo.');
   if(!args.includes('--servir'))print(existing);return
  }
 }
 if(args.includes('--detener')){console.log('El laboratorio no está activo.');return}
 if(base!=='laboratorio.sqlite'&&!fs.existsSync(dbPath))throw Error('No se encontró la copia recuperada.');
 const key=token(),instance=token(),expires=Date.now()+8*3600000;
 const app=createApp({dbPath,testKey:key});
 try{
  if(base==='laboratorio.sqlite'&&!app.db.prepare('SELECT 1 FROM players').get())await app.fixtures();
  const origin=await app.listen(port),data={origin,instance,key,expires,base};
  fs.writeFileSync(info,JSON.stringify(data),{mode:0o600});
  let stopping=false;
  async function shutdown(){
   if(stopping)return;stopping=true;
   clearInterval(watch);
   if(fs.existsSync(info)&&JSON.parse(fs.readFileSync(info,'utf8')).instance===instance)fs.unlinkSync(info);
   if(fs.existsSync(stop)&&fs.readFileSync(stop,'utf8')===instance)fs.unlinkSync(stop);
   await app.close()
  }
  const watch=setInterval(()=>{if(Date.now()>=expires||fs.existsSync(stop)&&fs.readFileSync(stop,'utf8')===instance)shutdown()},750);
  process.once('SIGINT',shutdown);process.once('SIGTERM',shutdown);
  if(!args.includes('--servir')){print(data);console.log('\nMantén abierta esta consola mientras haces las pruebas.')}
 }catch(e){await app.close();throw e}
}
main().catch(e=>{console.error('Laboratorio detenido.',e.message);process.exitCode=1});
