import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const require=createRequire(resolve('package.json'));
const {chromium,firefox,webkit}=require('playwright');
const base=new URL(process.env.ACADEMY_LIVE_URL);
assert.equal(base.protocol,'https:');
const expected=process.env.ACADEMY_EXPECTED_COMMIT;
const out='live-evidence';
await mkdir(out,{recursive:true});
const report={url:base.href,expected,started:new Date().toISOString(),manifest:null,headers:null,checks:[],issues:[],accessibility:[],geometry:[]};
const screenshot=async(page,label)=>{await page.evaluate(()=>document.fonts.ready);await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await page.screenshot({path:out+'/'+label+'.png',fullPage:true,animations:'disabled'});};
async function test(page,scope,name,fn){
 try{await fn();report.checks.push({scope,name,status:'pass'});}
 catch(error){report.checks.push({scope,name,status:'fail',error:String(error.message).slice(0,1500)});try{await screenshot(page,scope+'-FAIL-'+name.replace(/[^a-z0-9]+/gi,'-'));}catch{}}
 console.log(JSON.stringify(report.checks.at(-1)));
}
async function go(page,route,selector){
 const r=await page.goto(new URL(route,base).href,{waitUntil:'domcontentloaded',timeout:30000});
 if(r)assert.equal(r.status(),200);
 await page.locator(selector).first().waitFor({state:'visible',timeout:15000});
}
async function overflow(page,scope,route,width){
 const result=await page.evaluate(()=>({viewport:innerWidth,document:document.documentElement.scrollWidth,body:document.body.scrollWidth,clipped:[...document.querySelectorAll('button,a,input,select')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.left>=-1&&r.top>=0&&r.top<innerHeight&&r.right>innerWidth+1&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('pre,.editor-code,.deep-source-viewer');}).slice(0,8).map(e=>({text:(e.innerText||e.getAttribute('aria-label')||e.tagName).slice(0,80),right:Math.round(e.getBoundingClientRect().right)}))}));
 report.geometry.push({scope,route,...result});
 assert.ok(result.document<=width+1&&result.body<=width+1,'Document horizontal overflow: '+JSON.stringify(result));
 assert.equal(result.clipped.length,0,'Visible controls clipped horizontally: '+JSON.stringify(result.clipped));
}
async function scan(page,scope,route){
 if(!process.env.ACADEMY_AXE_SCRIPT)return;
 await page.evaluate(()=>document.fonts.ready);
 // Playwright evaluates the pinned axe bundle directly; no DOM script injection.
 if(!await page.evaluate(()=>!!window.axe))await page.evaluate(await readFile(process.env.ACADEMY_AXE_SCRIPT,'utf8'));
 const a=await page.evaluate(()=>window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));
 const violations=a.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));
 report.accessibility.push({scope,route,violations});
 assert.equal(violations.filter(v=>['critical','serious'].includes(v.impact)).length,0,'Serious axe issues: '+JSON.stringify(violations));
}
for(const engine of [chromium,firefox,webkit]){
 const browser=await engine.launch({headless:true});
 try{
 for(const width of engine===chromium?[320,390,768,1366]:[390,1366]){
 const scope=engine.name()+'-'+width;
 const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1,reducedMotion:'reduce',acceptDownloads:true});
 page.setDefaultTimeout(12000);
 page.on('pageerror',e=>report.issues.push({scope,kind:'pageerror',message:e.message,route:page.url()}));
 page.on('console',m=>{if(m.type()==='error')report.issues.push({scope,kind:'console',message:m.text().slice(0,450),route:page.url()});});
 page.on('requestfailed',r=>{if(!/ERR_ABORTED|NS_BINDING_ABORTED|cancelled/i.test(r.failure()?.errorText||''))report.issues.push({scope,kind:'network',url:r.url(),message:r.failure()?.errorText});});
 await test(page,scope,'Home and navigation',async()=>{
  await go(page,'','.academy-reading-home');await overflow(page,scope,'home',width);
  const skip=page.getByRole('button',{name:'Skip to content',exact:true});if(engine===chromium)await page.keyboard.press('Tab');else await skip.focus();
  await page.waitForFunction(()=>{const el=document.activeElement;if(!el?.classList.contains('academy-skip'))return false;const r=el.getBoundingClientRect();return r.top>=0&&r.right<=innerWidth&&el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));});
  await page.keyboard.press('Enter');assert.ok(await page.locator('main.academy-main').evaluate(el=>document.activeElement===el),'Skip control did not focus the main landmark');
  await page.getByRole('button',{name:'Send 0',exact:true}).click();
  await page.getByText('LED off · symbol 0',{exact:true}).waitFor();
  if(width<=720){await page.locator('.mobile-menu').focus();await page.keyboard.press('Enter');await page.waitForFunction(()=>document.activeElement?.textContent==='LEARNING PATHS');await page.getByRole('button',{name:'Hardware explorer',exact:true}).waitFor();await overflow(page,scope,'open navigation',width);await page.keyboard.press('Escape');assert.equal(await page.locator('.mobile-menu').getAttribute('aria-expanded'),'false');await page.waitForFunction(()=>document.activeElement?.classList.contains('mobile-menu'));}
  await screenshot(page,scope+'-home');
 });
 await test(page,scope,'Workshop corrupt and recover',async()=>{
  await go(page,'#workshop','.workshop-page');await page.getByRole('button',{name:'Use sample file'}).click();await page.getByRole('button',{name:'Prepare transmission'}).click();await page.getByRole('button',{name:'Start transmission'}).click();await page.getByText(/Incomplete — no verified file yet/).waitFor();await page.getByRole('button',{name:'Repeat full round'}).click();await page.getByRole('button',{name:'Inspect reference comparison'}).click();await page.getByText('Reconstructed bytes match the reference.',{exact:true}).waitFor();await overflow(page,scope,'workshop',width);await screenshot(page,scope+'-workshop');
 });
 await test(page,scope,'Hardware logic and polarity',async()=>{
  await go(page,'#hardware','.hardware-page');await page.getByLabel('Driver polarity').selectOption('active-low');assert.match(await page.locator('.hardware-flow').innerText(),/LOW/);await page.getByRole('button',{name:'Send 0',exact:true}).click();assert.match(await page.locator('.hardware-flow').innerText(),/HIGH/);await page.getByLabel('Output mode').selectOption('idle');assert.match(await page.locator('.hardware-flow').innerText(),/LOW/);await page.getByLabel('Sampling method').selectOption('fast');await page.getByText(/Center sample only/).waitFor();await overflow(page,scope,'hardware',width);await screenshot(page,scope+'-hardware');
 });
 await test(page,scope,'Appearance persistence and system preference',async()=>{
  const preference=page.locator('footer').getByLabel('Appearance');await preference.selectOption('dark');await page.waitForFunction(()=>document.documentElement.dataset.appearance==='dark');await page.reload();await page.waitForFunction(()=>document.documentElement.dataset.appearance==='dark');await overflow(page,scope,'hardware dark',width);await screenshot(page,scope+'-hardware-dark');await preference.selectOption('system');await page.emulateMedia({colorScheme:'light'});await page.waitForFunction(()=>document.documentElement.dataset.appearance==='light');await page.emulateMedia({colorScheme:'dark'});await page.waitForFunction(()=>document.documentElement.dataset.appearance==='dark');await page.emulateMedia({colorScheme:'light'});
 });
 await test(page,scope,'Newer settings Apply experiment',async()=>{
  await go(page,'#atlas','.app-atlas-section');await page.getByRole('tab',{name:'SETTINGS',exact:true}).click();
  await page.locator('.settings-apply-lab summary').click();await page.getByLabel('Automatic Vref mode').check();
  await page.getByLabel('Simulated serial write failure').selectOption('VREF_SET=1700');await page.getByRole('button',{name:'Run modeled Apply'}).click();
  await page.getByText('Apply stopped at VREF_SET=1700',{exact:true}).waitFor();assert.match(await page.locator('.settings-apply-trace li[data-state=skipped]').innerText(),/VREF_CAL/);
  await page.getByRole('button',{name:'TRANSMITTER',exact:true}).click();await page.locator('.settings-apply-lab summary').click();
  await page.getByLabel('Persisted DMA preference enabled').check();assert.equal(await page.locator('.settings-apply-trace code').filter({hasText:'DMA_MODE='}).count(),0);
  await page.getByLabel('Connected firmware supports DMA').check();await page.getByLabel('Simulated serial write failure').selectOption('CONFIG?');await page.getByRole('button',{name:'Run modeled Apply'}).click();
  assert.match(await page.locator('.settings-apply-trace li[data-state=skipped]').innerText(),/INTENSITY=35/);
  await overflow(page,scope,'settings experiment',width);await screenshot(page,scope+'-settings-apply');
  if(engine===chromium&&(width===390||width===1366)){
   const preference=page.locator('footer').getByLabel('Appearance');await preference.selectOption('dark');await page.waitForFunction(()=>document.documentElement.dataset.appearance==='dark');await scan(page,scope,'settings experiment dark');await screenshot(page,scope+'-settings-apply-dark');await preference.selectOption('system');await page.emulateMedia({colorScheme:'light'});
  }
 });
 if(width===320||width===768){await page.close();continue;}
 await test(page,scope,'Binary upload and exact downloaded bytes',async()=>{
  await go(page,'#lab','.transfer-lab');const bytes=Buffer.from(Array.from({length:1027},(_,i)=>(i*31)%256));
  await page.locator('input[type=file]').setInputFiles({name:'test-data.bin',mimeType:'application/octet-stream',buffer:bytes});
  await page.getByText('test-data.bin',{exact:true}).waitFor();await page.getByLabel('First-round condition').selectOption('clean');
  await page.getByRole('button',{name:'Send rest of round'}).click();const promise=page.waitForEvent('download');await page.getByRole('button',{name:'Download received file'}).click();const download=await promise;
  const stream=await download.createReadStream();const chunks=[];for await(const chunk of stream)chunks.push(chunk);assert.ok(bytes.equals(Buffer.concat(chunks)),'Downloaded bytes differ');await overflow(page,scope,'lab',width);await screenshot(page,scope+'-lab');
 });
 await test(page,scope,'Receiver assembly and serial recovery',async()=>{
  await go(page,'#receiver','.receiver-lab');for(const n of [3,1,1,2])await page.getByRole('button',{name:'Receive part '+n,exact:true}).click();
  await page.getByText(/Exact reference match/).waitFor();await page.getByRole('button',{name:'Reset assembly'}).click();await page.getByRole('button',{name:'Receive part 1',exact:true}).click();await page.getByRole('button',{name:'Conflicting part 1'}).click();await page.getByText(/Conflicting duplicate · incomplete group discarded/).waitFor();await page.getByRole('button',{name:/Partial read/}).click();await page.getByRole('button',{name:/Finish message/}).click();await page.getByText('RX_OK',{exact:true}).waitFor();await page.getByRole('button',{name:/Oversized fragment/}).click();await page.getByText('Discarding until newline',{exact:true}).waitFor();await page.getByRole('button',{name:/Recover at newline/}).click();await page.locator('.receiver-terminal').getByText('ACK',{exact:true}).waitFor();await overflow(page,scope,'receiver',width);await screenshot(page,scope+'-receiver');
 });
 await test(page,scope,'Learning progress keyboard and reload',async()=>{
  await go(page,'#progress','.learning-dashboard');await page.getByRole('link',{name:'Continue learning',exact:true}).click();await page.getByRole('button',{name:'MARK LESSON COMPLETE'}).click();await page.getByRole('button',{name:'NEXT',exact:true}).focus();await page.keyboard.press('Enter');await page.waitForFunction(()=>document.activeElement?.tagName==='H2');assert.ok(page.url().endsWith('#path/start/1'));await page.getByRole('link',{name:'My learning dashboard'}).click();await page.reload();await page.getByRole('heading',{name:'Learn with a purpose.'}).waitFor();assert.equal(await page.getByRole('progressbar',{name:'Learning progress',exact:true}).getAttribute('aria-valuenow'),'1');await overflow(page,scope,'progress',width);await screenshot(page,scope+'-progress');
 });
 await test(page,scope,'Real source fetch and verified hash',async()=>{
  await go(page,'#source/'+encodeURIComponent('application-source/gui_dev_v3/serial/transfer_plan.py'),'.current-source-page');
  await page.getByText('Source byte count and Git blob hash verified.').waitFor({timeout:20000});await page.getByRole('searchbox',{name:'Find text in this file'}).fill('part_size');await page.getByRole('button',{name:'Go to match'}).click();await page.locator('.source-line-active').waitFor();assert.match(await page.locator('.source-line-active').innerText(),/part_size/);await overflow(page,scope,'source',width);await screenshot(page,scope+'-source');
 });
 if(engine===chromium){
  await test(page,scope,'Journey trace and keyboard tabs',async()=>{
   await go(page,'#journey','.stage-visual');await page.locator('.stage-rail button').nth(7).click();await page.waitForFunction(()=>document.querySelector('.trace-copy h5')?.textContent==='After reception, the user inspects the result');await page.getByRole('tab',{name:'USER ACTION'}).focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');assert.equal(await page.getByRole('tab',{name:'USB SERIAL'}).getAttribute('aria-selected'),'true');await overflow(page,scope,'journey',width);await screenshot(page,scope+'-journey');
  });
  await test(page,scope,'Atlas RX settings and data provenance',async()=>{
   await go(page,'#atlas','.app-atlas-section');await page.getByRole('tab',{name:'RX APPLICATION'}).click();if(width<=720)await page.getByLabel('Choose an application screen').selectOption({label:'Inspect'});else await page.getByRole('button',{name:/Inspect/}).click();assert.match(await page.locator('.atlas-detail-card h3').innerText(),/Inspect/);await page.getByRole('tab',{name:'SETTINGS'}).click();await page.getByRole('button',{name:'RECEIVER'}).click();if(width<=720)await page.getByLabel('Choose a setting').selectOption({label:'Invert Symbols'});else await page.getByRole('button',{name:/Invert Symbols/}).click();assert.match(await page.locator('.atlas-setting-detail').innerText(),/NOT HANDLED BY PINNED FIRMWARE/);await overflow(page,scope,'atlas',width);await screenshot(page,scope+'-atlas');
  });
  await test(page,scope,'Code studio and pinned source outline',async()=>{
   await go(page,'#code/current-batch-duplicate','.code-studio');await page.getByRole('heading',{name:'Handle duplicate and conflicting parts'}).waitFor();await page.locator('.editor-line').nth(1).click();assert.ok((await page.locator('.inline-line-note').innerText()).trim());await overflow(page,scope,'code',width);await screenshot(page,scope+'-code');
   await go(page,'#deepdive','.deep-dive-section');await page.locator('.deep-search input').fill('tx_app_state.py');await page.locator('.deep-file-list button[data-path="application-source/gui_dev_v3/tx_app_state.py"]').click();await page.locator('.deep-symbol-list button').filter({hasText:'start_transmission'}).click();await page.waitForFunction(()=>document.querySelector('.deep-source-head')?.innerText.includes('LINES LOADED'),undefined,{timeout:20000});assert.match(await page.locator('.deep-source-viewer pre').innerText(),/def start_transmission/);await overflow(page,scope,'deepdive',width);await screenshot(page,scope+'-deepdive');
  });
  for(const [route,selector] of [['','.academy-reading-home'],['#workshop','.workshop-page'],['#receiver','.receiver-lab'],['#progress','.learning-dashboard'],['#atlas','.app-atlas-section'],['#hardware','.hardware-page']]){
   await test(page,scope,'Hosted accessibility '+(route||'home'),async()=>{await go(page,route,selector);await scan(page,scope,route||'home');});
  }
 }
 await test(page,scope,'Practice keyboard feedback and export',async()=>{
  await go(page,'#practice','.practice-answer-options');
  const keys=['b','c','b','b','a','c','b','a','b','c','b','a','b','b','b'];
  for(let i=0;i<keys.length;i++){await page.locator('.practice-answer-options button').nth(i===0?0:'abc'.indexOf(keys[i])).focus();await page.keyboard.press('Enter');await page.getByRole('button',{name:'CHECK ANSWER'}).focus();await page.keyboard.press('Enter');await page.waitForFunction(()=>document.activeElement?.matches('.practice-feedback>b'));await page.getByRole('button',{name:i===keys.length-1?'SEE RESULTS':'NEXT QUESTION'}).click();await page.waitForFunction(()=>document.activeElement?.matches('.code-practice-lab h4,.practice-results h3'));}
  await page.getByRole('heading',{name:'14 / 15 correct.'}).waitFor();assert.ok(await page.locator('.practice-review-link').evaluateAll(nodes=>nodes.every(node=>node.getBoundingClientRect().width>=110&&node.scrollWidth<=node.clientWidth+1)),'Practice review buttons must have readable width');const pending=page.waitForEvent('download');await page.getByRole('button',{name:'EXPORT RESULT',exact:true}).click();const download=await pending;const stream=await download.createReadStream();const chunks=[];for await(const chunk of stream)chunks.push(chunk);const record=JSON.parse(Buffer.concat(chunks).toString('utf8'));assert.equal(record.score,14);assert.equal(record.results.length,15);await overflow(page,scope,'practice results',width);await screenshot(page,scope+'-practice-results');await page.reload();await page.getByText('Latest completed attempt:').waitFor();await page.getByRole('button',{name:'Clear latest result'}).click();assert.equal(await page.locator('.practice-last').count(),0);
 });
 await page.close();
 }
 if(engine===chromium){
  const page=await browser.newPage({javaScriptEnabled:false,viewport:{width:1366,height:900}});
  await test(page,'chromium-static','Exact deployment manifest and security headers',async()=>{
   const response=await page.request.get(new URL('academy-release.json',base).href);assert.equal(response.status(),200);report.manifest=await response.json();assert.equal(report.manifest.commit,expected);const home=await page.request.get(base.href);report.headers=home.headers();for(const h of ['content-security-policy','x-content-type-options','x-frame-options','referrer-policy','permissions-policy','x-robots-tag'])assert.ok(report.headers[h],'Missing header '+h);
  });
  await test(page,'chromium-static','Published build file SHA-256 verification',async()=>{
   const response=await page.request.get(new URL('academy-integrity.json',base).href,{maxRedirects:0});assert.equal(response.status(),200);
   const manifest=await response.json();assert.equal(manifest.schema,1);assert.equal(manifest.algorithm,'SHA-256');assert.equal(manifest.commit,expected);
   assert.ok(Array.isArray(manifest.files)&&manifest.files.length>10&&manifest.files.length<=200);
   const seen=new Set();let totalBytes=0;
   for(const file of manifest.files){
    assert.ok(typeof file.path==='string'&&file.path.split('/').every(part=>part.length>0&&part!=='.'&&part!=='..'&&/^[a-zA-Z0-9_.-]+$/.test(part)), 'Invalid build path');
    assert.ok(!seen.has(file.path),'Duplicate path');seen.add(file.path);
    assert.ok(Number.isSafeInteger(file.bytes)&&file.bytes>=0&&file.bytes<=8*1024*1024);
    assert.match(file.sha256,/^[a-f0-9]{64}$/);
    totalBytes+=file.bytes;assert.ok(totalBytes<=32*1024*1024);
    const resource=await page.request.get(new URL(file.path,base).href,{maxRedirects:0});
    assert.equal(resource.status(),200,file.path);const bytes=await resource.body();
    assert.equal(bytes.length,file.bytes,'Byte count '+file.path);assert.equal(createHash('sha256').update(bytes).digest('hex'),file.sha256,'SHA-256 '+file.path);
   }
   for(const required of ['index.html','academy-release.json','guide/index.html','review/index.html','sitemap.xml'])assert.ok(seen.has(required),'Missing '+required);
   report.integrity={commit:manifest.commit,files:seen.size,totalBytes,method:'Hosted decoded response bytes compared with published manifest; not a signed attestation'};
  });
  await test(page,'chromium-static','No JavaScript guide and review',async()=>{await go(page,'','noscript main');await page.getByRole('link',{name:'Read the learning guide'}).click();await page.getByRole('heading',{name:'OpenVLC Academy learning guide'}).waitFor();await go(page,'review/','main');await page.getByRole('heading',{name:'Review the Academy'}).waitFor();await screenshot(page,'chromium-static-review');});
  await page.close();
 }
 }finally{await browser.close();await writeFile(out+'/report.json',JSON.stringify(report,null,2));}
}
report.finished=new Date().toISOString();
const failed=report.checks.filter(c=>c.status==='fail');
console.log(JSON.stringify({checks:report.checks.length,passed:report.checks.length-failed.length,failed,issueCount:report.issues.length,geometry:report.geometry.filter(g=>g.clipped.length),accessibilityScans:report.accessibility.length,manifest:report.manifest,headers:report.headers},null,2));
await writeFile(out+'/report.json',JSON.stringify(report,null,2));
if(failed.length||report.issues.some(i=>['pageerror','console','network'].includes(i.kind)))process.exitCode=1;
