'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const {snapshot,compile}=require('./build-pwa.cjs');
const files=snapshot(),build=compile(files),out=path.join(root,'web','dash');
for(const f of fs.readdirSync(path.join(root,'vendor')).filter(f=>f.endsWith('LICENSE.txt')))files['vendor/'+f]=fs.readFileSync(path.join(root,'vendor',f));
if(fs.existsSync(path.join(root,'assets','share.jpg')))files['assets/share.jpg']=fs.readFileSync(path.join(root,'assets','share.jpg'));
files['sw.js']=Buffer.from(build.source+'\n');fs.writeFileSync(path.join(root,'sw.js'),files['sw.js']);
let total=0;
for(const [key,data] of Object.entries(files)){
 const target=path.join(out,key);
 fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,data);total+=data.length
}
console.log('web/dash',Object.keys(files).length,total,'bytes')
