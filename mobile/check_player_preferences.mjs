import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_PREFS,readPrefs,changePrefs,readingStyle,formatMinor,statusFields} from './player_preferences.mjs';
test('settings restore exact valid values, safely handle missing or corrupt preferences',()=>{
 const p=changePrefs(DEFAULT_PREFS,{textSize:24,alignment:'left',motion:false});
 assert.deepEqual(readPrefs(JSON.stringify(p)),p);
 assert.deepEqual(readPrefs(null),DEFAULT_PREFS);
 for(const bad of ['{','null','{"version":2}','{"version":1,"textSize":100,"alignment":"justify","motion":true}'])assert.deepEqual(readPrefs(bad),DEFAULT_PREFS);
 assert.throws(()=>changePrefs(p,{textSize:100}));assert.throws(()=>changePrefs(p,{world:1}));
 assert.deepEqual(readingStyle(p),{fontSize:24,lineHeight:38,textAlign:'left'});
 assert.equal(DEFAULT_PREFS.motion,true);
});
test('status shows only approved own data, distinguishes zero from unknown',()=>{
 assert.deepEqual(statusFields({actor:'FIX-P',ownStatus:{}}),{name:'FIX-P',health:null,clean:null,dirty:null,alignment:null,declaredPath:null,background:null});
 const s=statusFields({actor:'FIX-P',ownStatus:{display_name:'Ada',health:{current:0,max:100},credits:{clean_minor:125,dirty_minor:0},alignment:'Undefined',background:'family'}});
 assert.deepEqual(s,{name:'Ada',health:'0/100',clean:'1.25',dirty:'0',alignment:'Undefined',declaredPath:null,background:'family'});
 assert.equal(formatMinor(Number.MAX_SAFE_INTEGER),'90071992547409.91');
 assert.equal(formatMinor(-1),null);
});

test('saved creation identity fills missing display fields without inventing health or credits',()=>{const s=statusFields({actor:'FIX-P',ownStatus:{}},{name:'Ada',alignment:'Hero',background:'family'});assert.equal(s.name,'Ada');assert.equal(s.alignment,null);assert.equal(s.declaredPath,'Hero');assert.equal(s.background,'family');assert.equal(s.health,null);assert.equal(s.clean,null);assert.equal(s.dirty,null);});


test('current alignment is independent from the saved declared path',()=>{
 const s=statusFields({ownStatus:{alignment:'Villain'}},{alignment:'Hero'});
 assert.equal(s.alignment,'Villain');assert.equal(s.declaredPath,'Hero');
 assert.equal(statusFields({ownStatus:{alignment:'unknown'}},{alignment:'unknown'}).alignment,null);
});
test('malformed health is unknown instead of fabricated or invalid numbers',()=>{
 for(const health of [{},{current:101,max:100},{current:-1,max:100},{current:1.5,max:100},{current:'0',max:100}])assert.equal(statusFields({ownStatus:{health}}).health,null);
 assert.equal(statusFields({ownStatus:{health:{current:0,max:100}}}).health,'0/100');
});

test('health display rejects zero maximum and malformed or private nested fields',()=>{
 const array=Object.assign([],{current:0,max:10});
 const inherited=Object.create({current:0,max:10});
 for(const health of [{current:0,max:0},{current:0,max:-1},{current:0,max:1.5},{current:0,max:Number.MAX_SAFE_INTEGER+1},{current:0,max:'10'},array,inherited,{current:3,max:10,npc_private:'secret'},null]){
  assert.equal(statusFields({ownStatus:{health}}).health,null);
 }
 assert.equal(statusFields({ownStatus:{health:{current:0,max:10}}}).health,'0/10');
 assert.equal(statusFields({ownStatus:{health:{current:10,max:10}}}).health,'10/10');
 assert.equal(statusFields({ownStatus:{},health:{current:1,max:10}},{health:{current:1,max:10}}).health,null);
 assert.equal(statusFields({ownStatus:{health:{current:Number.MAX_SAFE_INTEGER,max:Number.MAX_SAFE_INTEGER}}}).health,Number.MAX_SAFE_INTEGER+'/'+Number.MAX_SAFE_INTEGER);
});
