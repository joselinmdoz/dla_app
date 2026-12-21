'use strict';
// Herramienta CLI del laboratorio privado, no se importa desde las rutas HTTP.
// No escribe en la base de origen. Cada recuperación crea otro nombre.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {DatabaseSync,backup}=require('node:sqlite');
const assert=require('node:assert/strict');
const VERSION=4,lab=path.join(__dirname,'.privado','v10');
const backupName=/^copia-\d{14}-[a-f0-9]{12}\.sqlite$/;
const recoveredName=/^recuperado-\d{14}-[a-f0-9]{12}\.sqlite$/;
function name(prefix){
  return prefix+'-'+new Date().toISOString().replace(/\D/g,'').slice(0,14)+'-'+crypto.randomBytes(6).toString('hex')+'.sqlite';
}
function check(ok,message){if(!ok)throw Error(message)}
function safeDir(dir,create=false){
  if(create&&!fs.existsSync(dir))fs.mkdirSync(dir,{mode:0o700});
  check(fs.existsSync(dir)&&fs.lstatSync(dir).isDirectory()&&!fs.lstatSync(dir).isSymbolicLink(),
    'Se requiere un directorio privado existente sin enlaces.');
  check(fs.realpathSync.native(dir).toLowerCase()===path.resolve(dir).toLowerCase(),
    'No se permiten rutas privadas redirigidas.');
  return dir;
}
function safeFile(file){
  const s=fs.lstatSync(file);
  check(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1&&s.size>0,'Se requiere un archivo regular privado sin enlaces.');
  return file;
}
function assertFree(file){
  for(const suffix of ['','-wal','-shm','-journal']){
    const s=fs.lstatSync(file+suffix,{throwIfNoEntry:false});
    check(!s,'El destino o uno de sus archivos auxiliares ya existe.');
  }
}
function hash(file){
  return new Promise((resolve,reject)=>{
    const h=crypto.createHash('sha256');
    const input=fs.createReadStream(safeFile(file));
    input.on('data',chunk=>h.update(chunk)).once('end',()=>resolve(h.digest('hex'))).once('error',reject);
  });
}
function readOnly(file){
  const db=new DatabaseSync(safeFile(file),{readOnly:true,allowExtension:false});
  db.exec('PRAGMA query_only=ON;PRAGMA trusted_schema=OFF;PRAGMA busy_timeout=5000');
  return db;
}
function inspect(file){
  const db=readOnly(file);
  try{
    const get=s=>db.prepare(s).get(),rows=s=>db.prepare(s).all();
    db.exec('BEGIN');
    const schema=get('PRAGMA user_version').user_version;
    check([1,2,3,VERSION].includes(schema),'Versión de datos incompatible.');
    const integrity=rows('PRAGMA integrity_check');
    check(integrity.length===1&&integrity[0].integrity_check==='ok','SQLite detectó daños de integridad.');
    check(rows('PRAGMA foreign_key_check').length===0,'Hay referencias rotas entre tablas.');
    const counts={};
    for(const t of ['players','identities','guests','archives','runs','commands','prize_campaigns','prize_runs',
      'prize_boxes','prize_coupons','prize_audit','prize_confirmations'])counts[t]=get('SELECT count(*) n FROM '+t).n;
    if(schema>=3)counts.alias_history=get('SELECT count(*) n FROM alias_history').n;
    if(schema>=4)counts.start_ops=get('SELECT count(*) n FROM start_ops').n;
    if(schema>=2)counts.run_rules=get('SELECT count(*) n FROM run_rules').n;
    const checks=[
      [`SELECT 1 FROM players p WHERE
         COALESCE(json_extract(p.profile,'$.earned'),-1) <>
           (SELECT count(*) FROM prize_boxes b JOIN prize_runs h USING(runId) WHERE h.owner=p.uid)
         OR COALESCE(json_extract(p.profile,'$.opened'),-1) <>
           (SELECT count(*) FROM prize_boxes b JOIN prize_runs h USING(runId) WHERE h.owner=p.uid AND b.opened IS NOT NULL)
         OR COALESCE(json_extract(p.profile,'$.tickets'),-1)<0 OR COALESCE(json_extract(p.profile,'$.coins'),-1)<0`,
        'Perfil y libro de recompensas no coinciden.'],
      [`SELECT 1 FROM runs r LEFT JOIN prize_runs h ON h.runId=r.id WHERE
        (r.status='done' AND (h.runId IS NULL OR h.owner<>r.uid OR r.boxes IS NULL
          OR r.boxes<>(SELECT count(*) FROM prize_boxes b WHERE b.runId=r.id)))
        OR (r.status<>'done' AND h.runId IS NOT NULL)`, 'Hay partidas y cajas sin conciliar.'],
      [`SELECT 1 FROM prize_boxes b JOIN prize_runs h USING(runId) JOIN runs r ON r.id=h.runId
          LEFT JOIN prize_coupons c ON c.boxId=b.id WHERE
         (b.kind='coupon' AND (c.id IS NULL OR c.id<>b.couponId OR c.owner<>h.owner OR r.eligible<>1
          OR c.runId<>r.id OR c.campaign IS NOT h.campaign OR c.revision IS NOT h.revision))
         OR (c.id IS NOT NULL AND (b.kind IS NOT 'coupon' OR c.test<>1))`,'Hay cupones sin su apertura validada.'],
      [`SELECT 1 FROM prize_current p WHERE
        (SELECT COALESCE(sum(cents),0) FROM prize_coupons c WHERE c.campaign=p.id)>json_extract(p.config,'$.budget')
        OR (SELECT count(*) FROM prize_coupons c WHERE c.campaign=p.id)>json_extract(p.config,'$.maximum')
        OR EXISTS(SELECT owner FROM prize_coupons c WHERE c.campaign=p.id GROUP BY owner
            HAVING count(*)>json_extract(p.config,'$.perPlayer'))
        OR EXISTS(SELECT sku FROM prize_coupons c WHERE c.campaign=p.id GROUP BY sku
            HAVING count(*)>json_extract(p.config,'$.limits['||sku||']'))`,'Se detectó un tope excedido.']
    ];
    for(const [s,message] of checks)check(!get(s+' LIMIT 1'),message);
    const extra=get(`SELECT count(used) redeemed,count(revoked) revoked,COALESCE(sum(cents),0) reserved FROM prize_coupons`);
    db.exec('COMMIT');
    return {version:schema,integrity:'ok',foreignKeys:'ok',ledger:'ok',counts,...extra};
  }finally{db.close()}
}
function tool(dir){
  function live(base){
    check(base==='laboratorio.sqlite'||recoveredName.test(base),'Nombre de laboratorio no admitido.');
    return safeFile(path.join(safeDir(dir),base));
  }
  function archive(base){
    check(backupName.test(base),'Solo se admiten nombres de copias creadas por esta herramienta.');
    const file=path.join(safeDir(path.join(safeDir(dir),'copias')),base);
    for(const tail of ['-wal','-journal','-shm'])
      check(!fs.lstatSync(file+tail,{throwIfNoEntry:false}),'La copia no está sellada o está abierta en otro proceso.');
    return safeFile(file);
  }
  async function snapshot(base='laboratorio.sqlite'){
    const source=live(base),copies=safeDir(path.join(dir,'copias'),true);
    const file=path.join(copies,name('copia'));
    assertFree(file);assertFree(file+'.json');
    const db=readOnly(source);
    try{
      // Reservar de modo exclusivo. sqlite.backup por sí solo reemplazaría un destino existente.
      const fd=fs.openSync(file,'wx',0o600);fs.closeSync(fd);
      await backup(db,file,{rate:64});
    }finally{db.close()}
    const copy=new DatabaseSync(safeFile(file));
    try{
      copy.exec('PRAGMA trusted_schema=OFF');
      // Solo se cambia el diario en la copia recién creada.
      check(copy.prepare('PRAGMA journal_mode=DELETE').get().journal_mode==='delete','No se pudo consolidar el diario.');
    }finally{copy.close()}
    const report={scope:'DLA-DASH-V10-TEST',file:path.basename(file),source:base,at:new Date().toISOString(),
      sha256:await hash(file),...inspect(file)};
    fs.writeFileSync(file+'.json',JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600,flush:true});
    return verify(report.file);
  }
  async function verify(base='laboratorio.sqlite'){
    if(!backupName.test(base))return {file:base,...inspect(live(base))};
    const file=archive(base),manifest=safeFile(file+'.json');
    check(fs.statSync(manifest).size<64000,'Manifiesto inadecuado.');
    const m=JSON.parse(fs.readFileSync(manifest,'utf8'));
    check(['DLA-DASH-V7-TEST','DLA-DASH-V8-TEST','DLA-DASH-V10-TEST'].includes(m.scope)&&m.file===base&&[1,2,3,VERSION].includes(m.version),'La copia y el manifiesto no coinciden.');
    check(m.sha256===await hash(file),'La huella SHA-256 de la copia no coincide.');
    const result=inspect(file);
    check(JSON.stringify(result.counts)===JSON.stringify(m.counts)&&result.redeemed===m.redeemed
      &&result.reserved===m.reserved,'Recuentos inesperados en la copia.');
    return {file:base,sha256:m.sha256,at:m.at,...result};
  }
  async function restore(base){
    const input=archive(base),report=await verify(base);
    const dest=path.join(dir,name('recuperado'));
    assertFree(dest);
    fs.copyFileSync(input,dest,fs.constants.COPYFILE_EXCL);
    const sha256=await hash(dest);
    check(sha256===report.sha256,'La copia restaurada no coincide con la verificada. No utilizarla.');
    return {file:path.basename(dest),original:base,sha256,...inspect(dest)};
  }
  return {snapshot,verify,restore};
}
async function selfTest(){
  const {createApp}=require('./servidor.cjs');
  const output=path.resolve(__dirname,'..','qa','v10');
  fs.mkdirSync(output,{recursive:true});
  const root=fs.mkdtempSync(path.join(output,'premios-copia-'));
  const ops=tool(root),source=path.join(root,'laboratorio.sqlite');
  const log={testOnly:true,prod:false,checks:[],errors:[]};
  let app=null,recovery=null;
  try{
    app=createApp({dbPath:source});
    const examples=await app.fixtures();
    assert.equal(examples.length,2);
    const initial=await ops.verify();
    assert.equal(initial.counts.prize_coupons,2);assert.equal(initial.redeemed,1);
    log.checks.push('Perfiles del servidor con dos partidas reproducidas, cartera y canje de ejemplo');
    // Se simula una segunda sesión de escritura antes de que confirme.
    app.db.exec('BEGIN IMMEDIATE');
    app.prizes.audit('test:admin','ensayo de escritura',{},Date.now());
    const copy=await ops.snapshot();
    app.db.exec('COMMIT');
    const after=await ops.verify();
    assert.equal(copy.counts.prize_audit,initial.counts.prize_audit);
    assert.equal(after.counts.prize_audit,copy.counts.prize_audit+1);
    log.checks.push('Respaldo con el servicio abierto y un cambio aún no confirmado');
    await assert.rejects(ops.restore('../'+copy.file),/nombres/);
    assert.throws(()=>assertFree(source),/ya existe/);
    await assert.rejects(ops.restore('laboratorio.sqlite'),/nombres/);
    log.checks.push('Rutas no admitidas y destinos ya existentes bloqueados');
    const restored=await ops.restore(copy.file);
    assert.notEqual(restored.file,'laboratorio.sqlite');assert.equal(copy.sha256,restored.sha256);
    assert.deepEqual(copy.counts,restored.counts);
    recovery=createApp({dbPath:path.join(root,restored.file)});
    for(const f of examples){
      const old=app.game.view({uid:f.uid,role:'player'}),reloaded=recovery.game.view({uid:f.uid,role:'player'});
      assert.deepEqual(old.wallet,reloaded.wallet);
      assert.deepEqual(old.profile,reloaded.profile);
      assert.equal(reloaded.wallet.coupons[0].state,f.redeem?'redeemed':'available');
    }
    log.checks.push('Recuperación a otro archivo, apertura desde createApp y comparación de perfil, cartera y estado');
    const manifest=path.join(root,'copias',copy.file+'.json');
    const record=JSON.parse(fs.readFileSync(manifest,'utf8'));
    record.sha256='0'.repeat(64);
    fs.writeFileSync(manifest,JSON.stringify(record));
    await assert.rejects(ops.restore(copy.file),/SHA-256/);
    assert.equal(fs.readdirSync(root).filter(x=>recoveredName.test(x)).length,1);
    log.checks.push('Rechazo de una huella de ejemplo alterada antes de crear el destino');
    assert.deepEqual(await ops.verify(),after);
    log.checks.push('La base fuente de ensayo conservó su escritura posterior');
    Object.assign(log,{copied:copy.counts,redeemed:copy.redeemed,reserved:copy.reserved,shaMatches:true});
    return log;
  }catch(e){log.errors.push(e.message);throw e}
  finally{
    if(app)await app.close();
    if(recovery)await recovery.close();
    fs.writeFileSync(path.join(output,'premios-operaciones.json'),JSON.stringify(log,null,2)+'\n');
    // Solo los archivos temporales de esta ejecución en qa/v10. Nunca se
    // pasa la carpeta del laboratorio a esta rama de limpieza.
    if(path.dirname(root)===output&&path.basename(root).startsWith('premios-copia-')){
      for(const dir of [path.join(root,'copias'),root]){
        if(!fs.existsSync(dir))continue;
        safeDir(dir);
        for(const f of fs.readdirSync(dir)){
          if(!/^(?:laboratorio|(?:copia|recuperado)-\d{14}-[a-f0-9]{12})\.sqlite(?:\.json|-wal|-shm|-journal)?$/.test(f))continue;
          const target=path.join(dir,f);
          if(fs.lstatSync(target).isFile())fs.unlinkSync(target);
        }
        fs.rmdirSync(dir);
      }
    }
  }
}
async function main(){
  const [cmd,base,...other]=process.argv.slice(2);
  check(process.env.NODE_ENV!=='production','Utilidad exclusiva del laboratorio.');
  check(!other.length,'Sobran argumentos.');
  const ops=tool(lab);
  if(cmd==='ensayo'&&!base)return selfTest();
  if(cmd==='respaldo')return ops.snapshot(base);
  if(cmd==='verificar')return ops.verify(base);
  if(cmd==='restaurar'&&base)return ops.restore(base);
  throw Error('Usa respaldo [base], verificar [base o copia], restaurar copia o ensayo.');
}
if(require.main===module)main().then(data=>console.log(JSON.stringify(data,null,2))).catch(e=>{
  console.error('Operación detenida. '+e.message);
  process.exitCode=1;
});
