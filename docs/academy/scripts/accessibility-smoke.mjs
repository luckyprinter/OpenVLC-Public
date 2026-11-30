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
const routes=[
 ['home','.academy-reading-home'],['progress','.learning-dashboard'],['path/start/0','.focused-lesson'],['journey','.journey-section'],['atlas','.app-atlas-section'],
 ['foundations','.foundation-lesson'],['lab','.transfer-lab'],['code','.code-studio'],['deepdive','.deep-dive-section'],
 ['practice','.practice-page'],['workshop','.workshop-page'],['receiver','.receiver-lab'],['hardware','.hardware-page'],['search','.academy-search-page'],['search/current','.revision-counts']
];
async function scan(page,width,route){
 const appearance=await page.locator('html').getAttribute('data-appearance');
 await page.evaluate(()=>document.fonts.ready.then(()=>true));
 const outcome=await page.evaluate(()=>window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));
 result.push({width,route,appearance,passes:outcome.passes.length,violations:outcome.violations.map(v=>({id:v.id,impact:v.impact,help:v.help,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))});
}
try{
 for(const colorScheme of ['light','dark'])for(const width of [390,1366]){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce',colorScheme});
  await page.addInitScript({path:axePath});
  for(const [route,selector] of routes){
   await page.goto('http://127.0.0.1:4174/#'+route,{waitUntil:'domcontentloaded'});
   await page.locator(selector).waitFor();
   if(route==='journey'){
    await page.locator('.stage-visual[data-motion="paused"]').waitFor();
    for(let index=0;index<8;index++){
     await page.locator('.stage-rail button').nth(index).click();
     await page.waitForFunction(i=>{const ids=['file','usb','frame','coding','light','detect','decode','verify'];return document.querySelector('.stage-scene')?.dataset.stage===ids[i];},index);
     await scan(page,width,route+'/stage-'+(index+1));
    }
   }else if(route==='workshop'){
    await scan(page,width,route+'/select');
    for(const [button,label] of [['Use sample file','configure'],['Prepare transmission','transmit'],['Start transmission','receive'],['Repeat full round','recovered'],['Inspect reference comparison','compare']]){
     await page.getByRole('button',{name:button,exact:true}).click();await scan(page,width,route+'/'+label);
    }
   }else if(route==='practice'){
    await scan(page,width,route+'/unanswered');await page.locator('.practice-answer-options button').first().click();await page.getByRole('button',{name:'CHECK ANSWER'}).click();await scan(page,width,route+'/incorrect');await page.getByRole('button',{name:'NEXT QUESTION'}).click();await page.locator('.practice-answer-options button').nth(2).click();await page.getByRole('button',{name:'CHECK ANSWER'}).click();await scan(page,width,route+'/correct');
   }else if(route==='hardware'){
    await scan(page,width,route+'/normal');
    await page.getByLabel('Driver polarity').selectOption('active-low');await page.getByLabel('Output mode').selectOption('idle');await scan(page,width,route+'/idle');
   }else if(route==='receiver'){
    await scan(page,width,route+'/initial');
    for(const n of [3,1,2])await page.getByRole('button',{name:'Receive part '+n,exact:true}).click();
    await scan(page,width,route+'/complete');
    await page.getByRole('button',{name:'Reset assembly'}).click();await page.getByRole('button',{name:'Receive part 1',exact:true}).click();await page.getByRole('button',{name:'Conflicting part 1'}).click();
    await page.getByRole('button',{name:/Oversized fragment/}).click();await scan(page,width,route+'/error');
   }else if(route==='atlas'){
    for(const name of ['TX APPLICATION','RX APPLICATION','SETTINGS','SIGNAL & DATA']){
     const tab=page.getByRole('tab',{name,exact:true});
     await tab.click();
     await scan(page,width,route+'/'+name);
     if(name==='SETTINGS'){
      await page.locator('.settings-apply-lab summary').click();
      await scan(page,width,route+'/settings-experiment-rx');
      await page.getByRole('button',{name:'TRANSMITTER',exact:true}).click();
      await page.locator('.settings-apply-lab summary').click();
      await page.getByLabel('Connected firmware supports DMA').check();
      await page.getByLabel('Simulated serial write failure').selectOption('CONFIG?');
      await page.getByRole('button',{name:'Run modeled Apply'}).click();
      await scan(page,width,route+'/settings-experiment-tx-failure');
     }
    }
   }else await scan(page,width,route);
  }
  await page.close();
 }
}finally{
 await browser.close();await new Promise(resolve=>server.httpServer.close(resolve));
 await writeFile('artifacts/accessibility.json',JSON.stringify(result,null,2));
}
const violations=result.flatMap(r=>r.violations.map(v=>({...v,route:r.route,width:r.width,appearance:r.appearance})));
console.log(JSON.stringify({pages:result.length,violations:violations.map(v=>({route:v.route,width:v.width,appearance:v.appearance,id:v.id,impact:v.impact,nodes:v.nodes.length}))},null,2));
if(violations.some(v=>v.impact==='critical'||v.impact==='serious'))process.exitCode=1;
