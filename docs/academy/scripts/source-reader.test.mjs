import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,webcrypto} from 'node:crypto';
import {sourceUrl,verifySourceBytes,findSourceLines,isTextSource} from '../src/sourceReader.js';
test('only immutable paths and fixed host are accepted',()=>{const ref='a'.repeat(40);assert.equal(sourceUrl(ref,'firmware/my file.ino'),'https://raw.githubusercontent.com/luckyprinter/OpenVLC-Public/'+ref+'/firmware/my%20file.ino');assert.throws(()=>sourceUrl('main','a.py'));assert.throws(()=>sourceUrl(ref,'a/../secret'));assert.equal(isTextSource('x.db'),false);});
test('source verification rejects tampering and unavailable hash support',async()=>{const bytes=new TextEncoder().encode('hello\n');const file={bytes:bytes.length,blob:createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')};assert.equal(await verifySourceBytes(bytes,file,webcrypto.subtle),'hello\n');await assert.rejects(verifySourceBytes(new Uint8Array(bytes.length),file,webcrypto.subtle));await assert.rejects(verifySourceBytes(bytes,file,null));});
test('source line search is case insensitive and one-based',()=>assert.deepEqual(findSourceLines('CRC\nvalue\ncrc32','crc'),[1,3]));
