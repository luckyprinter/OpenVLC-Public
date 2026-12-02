import test from 'node:test';import assert from 'node:assert/strict';import {normalizeAppearance,readAppearance,saveAppearance,resolveAppearance,APPEARANCE_KEY} from '../src/appearance.js';
test('appearance follows system only when configured',()=>{assert.equal(resolveAppearance('system',true),'dark');assert.equal(resolveAppearance('light',true),'light');assert.equal(resolveAppearance('dark',false),'dark');assert.equal(normalizeAppearance('invalid'),'graphite');});
test('appearance storage is scoped and errors are safe',()=>{const m=new Map();const storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};assert.equal(readAppearance(storage),'graphite');assert.ok(saveAppearance('dark',storage));assert.equal(m.get(APPEARANCE_KEY),'dark');assert.equal(readAppearance(storage),'dark');assert.equal(readAppearance({getItem(){throw Error()}}),'graphite');assert.equal(saveAppearance('light',{setItem(){throw Error()}}),false);});

test('new palette defaults to graphite and legacy modes still work',()=>{
 assert.equal(readAppearance({getItem:()=>null}),'graphite');
 assert.equal(resolveAppearance('graphite',false),'dark');
 assert.equal(resolveAppearance('mint',false),'dark');
 assert.equal(resolveAppearance('system',false),'light');
 const values=new Map();const storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
 for(const mode of ['graphite','mint','light','dark','system']){assert.equal(saveAppearance(mode,storage),true);assert.equal(readAppearance(storage),mode);}
});
