import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {verifyIntegrity,sha256} from './build-integrity.mjs';
const root=resolve('dist'),prefix='/lifi/academy/';
const manifest=await verifyIntegrity(root);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.xml':'application/xml','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 try{
 const url=new URL(req.url,'http://localhost');
 if(!url.pathname.startsWith(prefix)){res.writeHead(404);res.end('Outside Academy prefix');return;}
 const relative=decodeURIComponent(url.pathname.slice(prefix.length));
 const file=resolve(root,relative.endsWith('/')||!relative?relative+'index.html':relative);
 if(!file.startsWith(root+sep)){res.writeHead(403);res.end();return;}
 const bytes=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});res.end(bytes);
 }catch{res.writeHead(404);res.end('Missing');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+prefix;
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const report={basePath:prefix,commit:manifest.commit,files:manifest.files.length,checks:[]};
try{
 const page=await browser.newPage({viewport:{width:390,height:900},reducedMotion:'reduce'});
 const problems=[];page.on('pageerror',e=>problems.push(e.message));page.on('response',r=>{if(r.url().startsWith('http://127.0.0.1:')&&r.status()>=400)problems.push(r.url()+' '+r.status());});
 for(const file of manifest.files){
  const response=await page.request.get(base+file.path.split('/').map(encodeURIComponent).join('/'));assert.equal(response.status(),200,file.path);const bytes=await response.body();assert.equal(bytes.length,file.bytes,file.path);assert.equal(sha256(bytes),file.sha256,file.path);
 }
 report.checks.push('All generated files served at the GitHub Pages subpath match build SHA-256 inventory');
 await page.goto(base);await page.getByRole('heading',{name:/Data carried/}).waitFor();await page.getByRole('button',{name:'Send 0',exact:true}).click();await page.getByText('LED off · symbol 0',{exact:true}).waitFor();
 await page.goto(base+'#workshop');await page.getByRole('button',{name:'Use sample file'}).click();await page.getByRole('button',{name:'Prepare transmission'}).click();
 await page.goto(base+'#hardware');await page.getByLabel('Driver polarity').selectOption('active-low');assert.match(await page.locator('.hardware-flow').innerText(),/LOW/);
 await page.goto(base+'#progress');await page.getByRole('heading',{name:'Learn with a purpose.'}).waitFor();
 await page.goto(base+'#practice');await page.locator('.practice-answer-options').waitFor();
 await page.goto(base+'guide/');await page.getByRole('heading',{name:'OpenVLC Academy learning guide'}).waitFor();
 await page.goto(base+'review/');await page.getByRole('heading',{name:'Review the Academy'}).waitFor();
 assert.deepEqual(problems,[]);report.checks.push('Interactive lazy routes, practice, static guide and review page load without path errors');
 await page.close();
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));await mkdir('artifacts',{recursive:true});await writeFile('artifacts/subpath-smoke.json',JSON.stringify(report,null,2));}
console.log(JSON.stringify(report,null,2));
