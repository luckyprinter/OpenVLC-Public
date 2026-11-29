import {chromium} from 'playwright';
import {preview} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
await mkdir('artifacts',{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:4176,strictPort:true}});
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const results=[];
const median=values=>values.slice().sort((a,b)=>a-b)[Math.floor(values.length/2)];
try{
 for(const profile of [{name:'desktop',width:1366,cpu:1,latency:0,throughput:-1},{name:'mobile-emulated',width:390,cpu:4,latency:150,throughput:200000}]){
  const samples=[];
  for(let run=0;run<3;run++){
  const page=await browser.newPage({viewport:{width:profile.width,height:900},reducedMotion:'reduce'});
  await page.addInitScript(()=>{
   window.__academyVitals={lcp:null,cls:0};
   try{new PerformanceObserver(list=>{for(const entry of list.getEntries())window.__academyVitals.lcp=entry.startTime;}).observe({type:'largest-contentful-paint',buffered:true});}catch{}
   try{new PerformanceObserver(list=>{for(const entry of list.getEntries())if(!entry.hadRecentInput)window.__academyVitals.cls+=entry.value;}).observe({type:'layout-shift',buffered:true});}catch{}
  });
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:profile.cpu});
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:profile.latency,downloadThroughput:profile.throughput,uploadThroughput:profile.throughput});
  await page.goto('http://127.0.0.1:4176/',{waitUntil:'load'});
  await page.getByRole('heading',{name:/Data carried/}).waitFor();
  await page.waitForTimeout(1500);
  const measured=await page.evaluate(()=>({...window.__academyVitals,domContentLoaded:performance.getEntriesByType('navigation')[0]?.domContentLoadedEventEnd??null}));
  samples.push(measured);
  await page.close();
  }
  if(samples.some(s=>!Number.isFinite(s.lcp)||s.lcp<=0||!Number.isFinite(s.cls)))throw Error('Missing lab performance measurement: '+profile.name);
  results.push({...profile,lcp:median(samples.map(s=>s.lcp)),cls:median(samples.map(s=>s.cls)),samples,method:'Median of three fresh Chromium lab loads; not field Core Web Vitals or INP'});
 }
}finally{await browser.close();await new Promise(resolve=>server.httpServer.close(resolve));await writeFile('artifacts/performance-lab.json',JSON.stringify(results,null,2));}
console.log(JSON.stringify(results,null,2));

if(results.some(row=>row.lcp>2500||row.cls>.1)){console.error('Median lab performance budget exceeded');process.exitCode=1;}
