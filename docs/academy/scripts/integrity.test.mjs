import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {writeIntegrity,verifyIntegrity} from './build-integrity.mjs';
test('release inventory detects changed, missing and extra files',async()=>{
 const root=await mkdtemp(join(tmpdir(),'academy-integrity-'));
 try{
 await mkdir(join(root,'assets'));await writeFile(join(root,'academy-release.json'),JSON.stringify({commit:'test'}));await writeFile(join(root,'assets','app.js'),'sample');
 const data=await writeIntegrity(root);assert.equal(data.files.length,2);assert.deepEqual(await verifyIntegrity(root),data);
 await writeFile(join(root,'assets','app.js'),'altered');await assert.rejects(verifyIntegrity(root),/mismatch/);
 await writeFile(join(root,'assets','app.js'),'sample');await writeFile(join(root,'extra.txt'),'extra');await assert.rejects(verifyIntegrity(root),/mismatch/);
 await rm(join(root,'extra.txt'));await rm(join(root,'assets','app.js'));await assert.rejects(verifyIntegrity(root),/mismatch/);
 }finally{await rm(root,{recursive:true,force:true});}
});
