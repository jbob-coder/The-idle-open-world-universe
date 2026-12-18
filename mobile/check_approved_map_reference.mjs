import test from 'node:test';
import assert from 'node:assert/strict';
import {APPROVED_MAP,verifyApprovedMap} from './approved_map_reference.mjs';
function bytes(){const b=new Uint8Array(APPROVED_MAP.bytes);b.set([137,80,78,71,13,10,26,10]);const v=new DataView(b.buffer);v.setUint32(16,1536);v.setUint32(20,1024);return b;}
test('only approved map identity is admitted',()=>{const b=bytes();assert.equal(verifyApprovedMap(b,()=>APPROVED_MAP.sha256),true);assert.equal(verifyApprovedMap(b,()=> 'wrong'),false);assert.equal(verifyApprovedMap(b.subarray(0,30),()=>APPROVED_MAP.sha256),false);});
test('reject invalid PNG and dimensions before digest',()=>{const b=bytes();b[0]=0;assert.equal(verifyApprovedMap(b,()=>{throw Error('must not hash');}),false);b[0]=137;new DataView(b.buffer).setUint32(16,100);assert.equal(verifyApprovedMap(b,()=>{throw Error('must not hash');}),false);});
