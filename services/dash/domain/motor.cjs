'use strict';
// Siempre se compila código local del juego. La red solo proporciona una lista
// de controles discretos y el instante del último tick de simulación.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createHash } = require('node:crypto');
const { Worker, parentPort, workerData } = require('node:worker_threads');
const Hz = 120, maxTicks = Hz * 60 * 30;
const read = name => fs.readFileSync(path.join(__dirname, '../game/src/', name + '.js'), 'utf8');
function fragment(file, begin, end) {
  const s = read(file), i = s.indexOf(begin), j = end ? s.indexOf(end, i + 1) : s.length;
  if (i < 0 || j < i) throw Error('El adaptador requiere revisión en ' + file + '.js (' + begin + ')');
  return s.slice(i, j);
}
const line = (file, begin) => fragment(file, begin, '\n');
const source = [
  "'use strict'; const THREE={};",
  fragment('core', 'const T=THREE', 'function put('),
  line('course','const laneW='),
  line('props','const boosts='),
  "const mobileDevice=false,innerWidth=1200;",
  read('economia'),read('misiones'),read('perfil'),
  fragment('progress','const missions=', 'function readSave('),
  fragment('progress','function renewRights()', 'function migrateGoals('),
  fragment('progress','function beginProgress()'),
  "function storePrefs(){return true}",
  fragment('runner','const hazards=', 'const runnerDetail='),
  read('difficulty'),
  fragment('runner','function spawn(', 'function roadPitch('),
  fragment('runner','function resetRun(', 'const coinParts='),
  line('calzada','const pitDims='),
  fragment('calzada','function hitHole(').split('\n}')[0]+'\n}',
  fragment('chase','function smoothAt(', 'function setStageCamera('),
  fragment('bici','function resetBike(', 'const bikeDown='),
  fragment('runner','function pop(', 'function updateBits('),
  // El perfil inicial procede exclusivamente de la fila reservada por el servidor.
  "let run,random,mode='run',bitCursor=0, firulais={root:{},shade:{}};",
  "const {seed:initialSeed,hero:selected,map:city,profile,ticks,inputs,retire:stopEarly}=JSON.parse(payload);",
  "if(profile)Object.assign(prefs,profile);prefs.actor=selected;prefs.city=city;openMissions();",
  "const sides=[-1,1], crypto={getRandomValues:a=>a.fill(1)},",
  "camera={aspect:.46},boss={root:{}},bossShade={},prank={},bikeRig={hide(){},model(){}},",
  "actors=[],coinParts=[],segments=new Map(),bits=[{o:{position:{set(){}}}}],sparkColors=[],",
  "sound={cue(){},bark(){}},track={remove(){}};",
  "function modeTo(m){mode=m}",
  "function openMystery(s){s.boxes++} function prop(){return {getObjectByName(){}}}",
  "function vehicleLights(){return {}} function particleCount(){return 1}",
  "function updateBits(){}",
  "function cityZone(){return ''} function dropRoute(){} function paint(){}",
  'resetRun(initialSeed,JSON.parse(payload).equal===true);',
].join('\n');
const play = [
  "let elapsed=0,cursor=0;",
  "while(elapsed<ticks && mode==='run'){",
  "  while(cursor<inputs.length && inputs[cursor][0]===elapsed)inputAction(inputs[cursor++][1]);",
  "  simulate(tickStep);elapsed++;",
  "}",
  "const valid=(stopEarly?mode==='run':mode==='hit') && elapsed===ticks && cursor===inputs.length;",
  "JSON.stringify({valid,profile:prefs,ticks:elapsed,score:Math.floor(run.score),skill:skillScore(run),",
  " distance:Math.floor(run.d),coins:run.coins,boxes:run.boxes,dodges:run.dodges,clean:run.clean})"
].join('\n');
const script = new vm.Script(source+'\n'+play,{filename:'motor-local-v10.js'});
const version = createHash('sha256').update(source+'\n'+play).digest('hex').slice(0,24);
function replay(challenge) {
  const result = script.runInNewContext({payload:JSON.stringify(challenge)}, {
    timeout: 6500, contextCodeGeneration: {strings:false,wasm:false}
  });
  return JSON.parse(result);
}
if (workerData?.purpose==='replay') {
  parentPort.on('message', data => {
    try {
      if (version !== data.version) throw Error('Versión incompatible');
      parentPort.postMessage({result:replay(data.challenge)});
    } catch { parentPort.postMessage({error:true}); }
  });
}
// Los cálculos no bloquean las transacciones de apertura, el panel ni las
// lecturas de clasificación. Solo se procesa una carrera a la vez.
class Verifier {
  #worker;
  #running = false;
  get busy(){ return this.#running; }
  async verify(challenge) {
    if (this.#running) throw Error('Validador ocupado');
    this.#running=true;
    try {
      if(!this.#worker) {
        this.#worker=new Worker(__filename,{workerData:{purpose:'replay'},resourceLimits:{maxOldGenerationSizeMb:96}});
        this.#worker.on('exit',()=>{this.#worker=null;});
      }
      const worker=this.#worker;
      return await new Promise((resolve,reject)=>{
        const clear=()=>{worker.off('message',done);worker.off('error',fail);worker.off('exit',fail)};
        const done=msg=>{clear();if(msg.result)resolve(msg.result);else reject(Error('Reproducción fallida'))};
        const fail=()=>{clear();reject(Error('Motor no disponible'))};
        worker.once('message',done);
        worker.once('error',fail);
        worker.once('exit',fail);
        worker.postMessage({challenge,version});
      });
    } finally {this.#running=false}
  }
  close(){return this.#worker?.terminate()}
}
function fresh(){
 const state=new vm.Script(source.split("resetRun(initialSeed,")[0]+'JSON.stringify(prefs)');
 return JSON.parse(state.runInNewContext({payload:'{"map":0,"hero":0}'},{timeout:1000}))
}
module.exports={fresh,Hz,maxTicks,version,replay,Verifier,source};
