import test from 'node:test';
import assert from 'node:assert/strict';
import {findMatches} from '../src/searchModel.js';
const rows=[
 {title:'CRC validation',description:'Check a frame',keywords:'receiver',scope:'code'},
 {title:'Receiver',description:'CRC checksum validation',scope:'learn'},
 {title:'controllers.py',description:'serial/controllers.py',scope:'current',status:'changed'},
 {title:'controllers.py',description:'serial/controllers.py',scope:'pinned'},
];
test('all search terms are required and title matches rank first',()=>{
 assert.deepEqual(findMatches(rows,'crc VALIDATION').map(r=>r.scope),['code','learn']);
 assert.equal(findMatches(rows,'crc absent').length,0);
});
test('scope and status constrain results without hiding other scope searches',()=>{
 assert.equal(findMatches(rows,'controllers','current','changed').length,1);
 assert.equal(findMatches(rows,'controllers','current','added').length,0);
 assert.equal(findMatches(rows,'controllers','pinned').length,1);
});
