import test from 'node:test';
import assert from 'node:assert/strict';
import {firstAppendedPassage,recoveryOffset,MAX_ANCHOR_ATTEMPTS} from './reading_anchor.mjs';
const p=(key,text=key)=>({key,text});
test('first new passage rather than last when several arrive',()=>assert.deepEqual(firstAppendedPassage([p('a')],[p('a'),p('b'),p('c')]),{index:1,key:'b'}));
test('first action anchors first passage',()=>assert.deepEqual(firstAppendedPassage([],[p('a')]),{index:0,key:'a'}));
test('selection, overlay, duplicate acknowledgement and reflow do not request a jump',()=>assert.equal(firstAppendedPassage([p('a')],[p('a')]),null));
test('rewind or changed existing narrative is not an append',()=>{
 assert.equal(firstAppendedPassage([p('a'),p('b')],[p('a')]),null);
 assert.equal(firstAppendedPassage([p('a')],[p('a','different'),p('b')]),null);
 assert.equal(firstAppendedPassage([p('a')],[p('x'),p('b')]),null);
});
test('duplicate or malformed passage identities fail closed',()=>{
 assert.equal(firstAppendedPassage([p('a')],[p('a'),p('a')]),null);
 assert.equal(firstAppendedPassage([],[{key:'b'}]),null);
 assert.equal(firstAppendedPassage(null,[p('b')]),null);
});
test('unmeasured cell recovery includes header and rejects invalid metrics',()=>{
 assert.equal(recoveryOffset(4,200,120),920);
 assert.equal(recoveryOffset(0,200,120),120);
 for (const bad of [NaN,Infinity,-1,0]) assert.equal(recoveryOffset(4,bad,120),null);
 assert.equal(recoveryOffset(-1,200,120),null);
 assert.equal(MAX_ANCHOR_ATTEMPTS,3);
});
