import {chromium} from 'playwright';
import {preview} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const axePath=process.env.ACADEMY_AXE_SCRIPT||require.resolve('axe-core/axe.min.js');
await mkdir('artifacts',{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:4174,strictPort:true}});
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const result=[];
const routes=['home','journey','atlas','foundations','lab','code','deepdive','practice','search','search/current'];
try{
 for(const width of [390,1366]){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
  for(const route of routes){
   await page.goto('http://127.0.0.1:4174/#'+route,{waitUntil:'domcontentloaded'});
   await page.locator('main section, main .reading-surface').first().waitFor();
   await page.waitForFunction(()=>!document.querySelector('.deep-dive-loading'));
   await page.addScriptTag({path:axePath});
   const scan=await page.evaluate(()=>window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));
   result.push({width,route,passes:scan.passes.length,violations:scan.violations.map(v=>({id:v.id,impact:v.impact,help:v.help,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))});
  }
  await page.close();
 }
}finally{
 await browser.close();await new Promise(resolve=>server.httpServer.close(resolve));
 await writeFile('artifacts/accessibility.json',JSON.stringify(result,null,2));
}
const violations=result.flatMap(r=>r.violations.map(v=>({...v,route:r.route,width:r.width})));
console.log(JSON.stringify({pages:result.length,violations:violations.map(v=>({route:v.route,width:v.width,id:v.id,impact:v.impact,nodes:v.nodes.length}))},null,2));
if(violations.some(v=>v.impact==='critical'||v.impact==='serious'))process.exitCode=1;
