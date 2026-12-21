'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..'),dash=path.join(root,'web/dash');
const {compile,snapshot}=require('../build-pwa.cjs');
const {suitNames}=require('../../src/perfil.js'),e=require('../../src/economia.js');
const cat=require('../../Catalogo-DLA-Aventuras.json');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const files=dir=>fs.readdirSync(dir,{recursive:true}).filter(f=>fs.statSync(path.join(dir,f)).isFile()).map(x=>x.replaceAll('\\','/')).sort();
const web=files(dash),assets=snapshot(),build=compile(assets);
const allowed=[...Object.keys(assets),'sw.js','assets/share.jpg',...files(path.join(root,'vendor')).filter(n=>n.endsWith('LICENSE.txt')).map(n=>'vendor/'+n)].sort();
assert.deepEqual(web,allowed);
assert.equal(fs.readFileSync(path.join(dash,'sw.js'),'utf8'),build.source+'\n');
const hashes={};let bytes=0;
for(const name of web){
 assert.ok(/^(?:(?:assets|src|vendor)\/)?[\w.-]+$/.test(name));
 const data=fs.readFileSync(path.join(dash,name));bytes+=data.length;
 hashes[name]=hash(data);assert.equal(hash(fs.readFileSync(path.join(root,name))),hashes[name]);
 if(name.startsWith('src/')||name==='index.html'){
  assert.doesNotMatch(data.toString(),/vestirPrueba|memoriaPrueba|parametrosPrueba|aventuras\.volatil|dla\.evaluacion|testKey|pruebas-vestuario/);
 }
}
assert.match(assets['index.html'].toString(),/name="dla-api" content=""/);
assert.equal(cat.draft,false);
assert.deepEqual(cat.originals,['nico-00','kiko-00']);
assert.equal(new Set(cat.choices.map(c=>c.key)).size,20);
assert.equal(cat.choices.length,20);
assert.deepEqual(e.skinWeights,[0,33,25,17,15,10]);assert.equal(e.ticketWeight,8000);
for(const h of [0,1]){
 assert.equal(suitNames[h].length,11);
 for(let i=1;i<=10;i++){
  const row=cat.choices.find(c=>c.key===(h?'kiko':'nico')+'-'+String(i).padStart(2,'0'));
  assert.equal(row.hero,h?'Leo':'Dani');assert.equal(row.decision,'keep');
  assert.equal(row.name,suitNames[h][i]);assert.equal(row.rarity,e.rarities[e.tier(i)]);
  const price=[0,15000,35000,75000,150000,300000][e.tier(i)];
  assert.equal(e.skinPrices[i],price);
  const p=e.migrate({coins:price-1,tickets:1000}),before=structuredClone(p);
  assert.equal(e.purchase(p,h,i,'coins'),'low');
  if(i>5){
   assert.equal(e.quote(p,h,i).canRedeem,false);
   assert.equal(e.purchase(p,h,i,'fragments'),'low');
   assert.throws(()=>e.grant(p,e.receipt(),{kind:'tickets',hero:h,id:i,amount:1}));
  }
  assert.deepEqual(p,before);
  p.coins++;assert.equal(e.purchase(p,h,i,'coins').coins,-price);
  assert.equal(p.coins,0);assert.equal(p.equipped[h],i);
  assert.equal(e.purchase(p,h,i,'coins'),'changed');assert.deepEqual(e.migrate(structuredClone(p)),p);
  assert.equal(p.fragments[h].length,6)
 }
}
const out={release:build.revision,webFiles:web.length,bytes,pwa:Object.keys(assets).length,looks:suitNames.flat().length,pricesChecked:20,hashes};
fs.writeFileSync(path.join(__dirname,'integridad.json'),JSON.stringify(out,null,2)+'\n');
console.log('OK',build.revision,web.length,bytes,'bytes, 22 apariencias');

