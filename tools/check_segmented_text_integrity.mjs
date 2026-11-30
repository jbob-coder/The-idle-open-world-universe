// Node 22.16+ native SQLite adapter regression; synthetic records only.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { openSegmentedWorldStore } from './world_journal_segments.mjs';
import { canonicalWorldJson as canon } from './world_persistence_reference.mjs';

const identity={world_id:'fixture',seed:'seed'};
const fixture=fn=>{const dir=mkdtempSync(join(tmpdir(),'godseed-segment-text-'));try{fn(join(dir,'world.db'))}finally{rmSync(dir,{recursive:true,force:true})}};
const withStore=(path,mode,i,fn)=>{const s=openSegmentedWorldStore(path,{mode,identity:i,segmentSize:2});try{fn(s)}finally{s.close()}};
const record=(i,revision=0,text='')=>canon({format:'world-reference-v1',adapter_version:'test',...i,player_id:'P',initial:{world_id:i.world_id},revision,journal:Array.from({length:revision},(_,n)=>({revision:n+1,transaction_id:'tx'+(n+1),command:{kind:'test',text}})),checkpoint:{text}});

test('invalid manifest seed rejected before file creation',()=>fixture(p=>{
 for(const seed of ['a\0b','\ud800','\udfff']){
  assert.throws(()=>openSegmentedWorldStore(p,{mode:'create',identity:{...identity,seed}}),/invalid identity/);
  assert.equal(existsSync(p),false);
 }
 withStore(p,'create',identity,s=>assert.equal(s.read(),null));
}));
test('identity captured once before validation and manifest write',()=>fixture(p=>{
 let reads=0;const i={world_id:'fixture',get seed(){return ++reads===1?'seed':'\ud800'}};
 withStore(p,'create',i,s=>assert.equal(s.compareAndSwap(null,record(identity)),true));
 assert.equal(reads,1);
 withStore(p,'open',identity,s=>assert.equal(s.read(),record(identity)));
}));
test('multilingual manifest, journal and checkpoint round trip',()=>fixture(p=>{
 const i={...identity,seed:'semilla-ñ-世界-🌱'},text='Mañana 日本語 🌍 e\u0301';
 const a=record(i),b=record(i,1,text),c=record(i,2,text);
 withStore(p,'create',i,s=>{assert.equal(s.compareAndSwap(null,a),true);assert.equal(s.compareAndSwap(a,b),true);assert.equal(s.compareAndSwap(b,c),true);assert.equal(s.describe().segments[0].sealed,true)});
 withStore(p,'open',i,s=>{assert.equal(s.read(),c);assert.equal(s.compareAndSwap(b,c),false)});
}));
test('canonical escaped JSON is lossless; raw unpaired surrogate rejected',()=>fixture(p=>{
 const a=record(identity),b=record(identity,1,'\ud800\0');
 withStore(p,'create',identity,s=>{assert.equal(s.compareAndSwap(null,a),true);assert.throws(()=>s.compareAndSwap(a,b.replace('\\ud800','\ud800')),/invalid world record/);assert.equal(s.read(),a);assert.equal(s.compareAndSwap(a,b),true)});
 withStore(p,'open',identity,s=>assert.equal(s.read(),b));
}));
