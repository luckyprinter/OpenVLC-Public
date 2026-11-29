import {chromium,firefox,webkit} from 'playwright';
import {preview} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
await mkdir('artifacts',{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:4175,strictPort:true}});
const results=[];
try{
 for(const engine of [chromium,firefox,webkit]){
  const browser=await engine.launch({headless:true});
  try{
   for(const width of [390,1366]){
    const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto('http://127.0.0.1:4175/#lab',{waitUntil:'domcontentloaded'});
    await page.getByRole('heading',{name:'File transfer lab'}).waitFor();
    await page.getByLabel('First-round condition').selectOption('corrupt');
    await page.getByRole('button',{name:'Send rest of round'}).click();
    assert.ok(await page.getByRole('button',{name:'Download received file'}).isDisabled());
    await page.getByRole('button',{name:'Repeat full round'}).click();
    await page.getByRole('button',{name:'Send rest of round'}).click();
    assert.ok(await page.getByRole('button',{name:'Download received file'}).isEnabled());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth)<=width+1);
    await page.goto('http://127.0.0.1:4175/#search',{waitUntil:'domcontentloaded'});
    await page.getByRole('searchbox',{name:'Search Academy content'}).fill('CRC');
    await page.getByRole('button',{name:'Code lessons',exact:true}).click();
    assert.ok(await page.locator('.academy-search-results li').count()>0);
    assert.deepEqual(errors,[]);
    results.push({engine:engine.name(),width,status:'pass'});
    await page.close();
   }
  }finally{await browser.close();}
 }
}finally{await new Promise(resolve=>server.httpServer.close(resolve));await writeFile('artifacts/cross-browser.json',JSON.stringify(results,null,2));}
console.log(JSON.stringify(results,null,2));
