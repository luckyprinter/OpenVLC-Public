import test from 'node:test';
import assert from 'node:assert/strict';
import {settingsCommands,simulateApply} from '../src/settingsApplyModel.js';
test('TX sends only common link settings to non-DMA firmware',()=>{
 const commands=settingsCommands({role:'tx',dmaRequested:true});
 assert.deepEqual(commands,['MODE=4B5B','QUIET=1','FREQ=15000','GAP=0','FGAP=1','ACTIVE_LOW=1','IDLE_ON=1','CONFIG?','INTENSITY=35']);
 const capable=settingsCommands({role:'tx',dmaCapable:true,dmaRequested:true,activeLow:false});
 assert.ok(capable.includes('ACTIVE_LOW=0'));
 assert.deepEqual(capable.slice(-5),['DMA_MODE=1','PREAMBLE=64','CARRIER=30000','CONFIG?','INTENSITY=35']);
 assert.ok(settingsCommands({role:'tx',dmaCapable:true}).includes('DMA_MODE=0'));
});
test('RX sets reference target last and only calibrates in automatic mode',()=>{
 const manual=settingsCommands({role:'rx',majority:false,frequency:20000});
 assert.equal(manual[0],'FREQ=20000');assert.ok(manual.includes('MAJ=0'));assert.deepEqual(manual.slice(-2),['VREF_MODE=MANUAL','VREF_SET=1700']);
 assert.deepEqual(settingsCommands({role:'rx',autoReference:true}).slice(-3),['VREF_MODE=AUTO','VREF_SET=1700','VREF_CAL']);
});
test('write failure stops subsequent sends without claiming rollback',()=>{
 const commands=settingsCommands({role:'rx',autoReference:true});
 const failed=simulateApply(commands,'VREF_SET=1700');
 assert.equal(failed.sent,10);assert.equal(failed.success,false);assert.deepEqual(failed.rows.slice(-2).map(row=>row.status),['failed','skipped']);
 assert.ok(simulateApply(commands).success);
 assert.equal(simulateApply(commands,commands[0]).sent,0);
 assert.throws(()=>simulateApply(commands,'bogus'),RangeError);
 assert.throws(()=>settingsCommands({role:'bad'}),RangeError);
});
