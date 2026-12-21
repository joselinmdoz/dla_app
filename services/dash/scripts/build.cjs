'use strict';
// Generate the PWA after all source modifications, preserving its integrity manifest.
const {execFileSync}=require('node:child_process');
const path=require('node:path');
execFileSync(process.execPath,[path.join(__dirname,'../game/qa/web.cjs')],{stdio:'inherit'});
