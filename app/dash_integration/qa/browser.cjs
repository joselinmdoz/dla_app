const local=require('node:fs').existsSync(require('node:path').join(__dirname,'tools/playwright/package.json'));
const {chromium}=local?require('./tools/playwright'):require('playwright-core');
module.exports=async()=>chromium.launch({executablePath:process.env.DLA_QA_EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--no-first-run','--disable-background-networking','--disable-extensions','--enable-unsafe-swiftshader']});
if(require.main===module)module.exports().then(async b=>{const p=await b.newPage();console.log(await p.evaluate(()=>{let g=document.createElement("canvas").getContext('webgl2');return g?.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}));await b.close()})
