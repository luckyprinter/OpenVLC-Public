import test from 'node:test';
import assert from 'node:assert/strict';
import {planParts,compareBits,detector,startRound,sampleFile} from '../src/workshopModel.js';
test('current part planner obeys byte and chunk limits',()=>{assert.deepEqual(planParts(250000,256),{partSize:81920,partCount:4});assert.deepEqual(planParts(1000,1,100,8),{partSize:8,partCount:125});assert.equal(planParts(0,256).partCount,1);assert.throws(()=>planParts(-1,256),RangeError);});
test('strict BER counts missing and extra bits',()=>{const a=Uint8Array.of(65,66,67,68);assert.equal(compareBits(a,a.slice(0,3)).overlapBer,0);assert.equal(compareBits(a,a.slice(0,3)).strictBer,.25);assert.equal(compareBits(a,Uint8Array.of(65,67,67,68)).strictErrors,1);assert.equal(compareBits(new Uint8Array(),new Uint8Array()).strictBer,null);});
test('workshop models loss and corruption then repairs by replay',()=>{for(const scenario of ['loss','corrupt']){const first=startRound(sampleFile,256,scenario);assert.equal(first.result,null);const next=startRound(sampleFile,256,scenario,first);assert.equal(next.result.exactMatch,true);assert.equal(next.state.round,2);}});
test('threshold and majority are deterministic',()=>{assert.deepEqual(detector([.38,.63,.69],.5),{bits:[0,1,1],decision:1});assert.equal(detector([.38,.63,.69],.7).decision,0);});
