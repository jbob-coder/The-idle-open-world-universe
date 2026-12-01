import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openPreviewStore,encodeUtf8} from './preview_store.mjs';
import {canonicalWorldJson as canon} from '../tools/world_persistence_reference.mjs';
import {createM1aDemoGateway} from '../tools/m1a_demo_gateway.mjs';
import {createM1aPlayerSession} from '../tools/m1a_player_session.mjs';
import {novelPassage,novelPresentation} from './b2_novel.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const digest=b=>createHash('sha256').update(b).digest('hex');
function open(path,mode,profile=null){const db=new DatabaseSync(path);return openPreviewStore({exec:s=>db.exec(s),get:(s,...p)=>db.prepare(s).get(...p),run:(s,...p)=>db.prepare(s).run(...p),inTransaction:()=>db.isTransaction,close:()=>db.close()},{mode,digest,profile});}
const gateway=store=>createM1aDemoGateway({store,fixture,routeCatalog});
const root=(revision=0)=>canon({format:'m1a-demo-gateway-v1',world_id:'M1A-FIX',seed:'M1A-FIXTURE-v1',revision,world:{world_id:'M1A-FIX',epoch_id:'E1',revision,player:{actor_id:'FIX-P'}},receipts:Array.from({length:revision},(_,i)=>({i}))});
function isolated(fn){return async()=>{const dir=mkdtempSync(join(tmpdir(),'godseed-mobile-'));try{await fn(join(dir,'preview.db'));}finally{rmSync(dir,{recursive:true,force:true});}}}
test('UTF-8 encoding matches Node for multilingual and astral text',()=>{for(const v of ['','Godseed','存在 É Ω','a🚀𐍈'])assert.deepEqual(Buffer.from(encodeUtf8(v)),Buffer.from(v,'utf8'));assert.throws(()=>encodeUtf8('\ud800'));});
test('real gateway commits, closes and reopens same world/history',isolated(async path=>{
 let store=open(path,'create'),n=0;let session=createM1aPlayerSession({gateway:gateway(store),newCommandId:()=> 'SAVE-'+(++n)});
 let v=await session.refresh();session.select(v.view.choices[0].id);v=await session.continue();assert.equal(v.view.revision,1);
 const prior=store.read();store.close();store=open(path,'open');try{
  const restored=createM1aPlayerSession({gateway:gateway(store),newCommandId:()=> 'REOPEN-'+(++n)});
  const s=await restored.refresh();assert.deepEqual(s.passages,v.passages);assert.equal(s.view.date,v.view.date);assert.equal(store.read(),prior);
  restored.select(s.view.choices.find(c=>c.id.startsWith('WAIT')).id);const next=await restored.continue();assert.equal(next.view.revision,2);
 }finally{store.close();}
}));
test('stale CAS, skipped revision and history rewrite rejected',isolated(path=>{
 const s=open(path,'create');try{assert.equal(s.compareAndSwap(null,root()),true);assert.equal(s.compareAndSwap(null,root(1)),false);assert.throws(()=>s.compareAndSwap(root(),root(2)),/nonsequential/);
 assert.equal(s.compareAndSwap(root(),root(1)),true);
 const changed=JSON.parse(root(2));changed.receipts[0].i=99;assert.throws(()=>s.compareAndSwap(root(1),canon(changed)),/rewrite/);assert.equal(s.read(),root(1));}finally{s.close();}
}));
test('existing database cannot be recreated; corrupted or missing record fails closed',isolated(path=>{
 const s=open(path,'create');s.compareAndSwap(null,root());s.close();
 assert.throws(()=>open(path,'create'),/existing/);
 const db=new DatabaseSync(path);db.exec("UPDATE preview_record SET digest=printf('%064d',0)");db.close();assert.throws(()=>open(path,'open'),/checksum/);
 const db2=new DatabaseSync(path);db2.exec('DELETE FROM preview_record');db2.close();assert.throws(()=>open(path,'open'),/missing/);
}));
test('incomplete initialization and foreign DB are not silently reset',isolated(path=>{
 const s=open(path,'create');s.close();assert.throws(()=>open(path,'open'),/incomplete/);
 const db=new DatabaseSync(path);db.exec('PRAGMA application_id=1');db.close();assert.throws(()=>open(path,'open'),/incompatible/);
}));
test('two connections cannot both commit same expected bytes',isolated(path=>{
 const a=open(path,'create');a.compareAndSwap(null,root());const b=open(path,'open');try{assert.equal(a.compareAndSwap(root(),root(1)),true);assert.equal(b.compareAndSwap(root(),root(1)),false);assert.equal(b.read(),root(1));}finally{a.close();b.close();}
}));

const chosen={version:1,name:'Ada 存在',age:12,alias:'A',background:'family',custom:null,allocation:{'1:0':6},alignment:'Undefined'};
test('selected creation profile commits with world and survives actual gateway reopen',isolated(async path=>{
 let s=open(path,'create',chosen);assert.equal(s.readProfile(),null);
 let g=gateway(s);assert.deepEqual(s.readProfile(),chosen);
 const original=s.read();const view=await g.readView();assert.deepEqual(view.own_status,{});
 const session=createM1aPlayerSession({gateway:g,newCommandId:()=> 'PROFILE-1'});const v=await session.refresh();session.select(v.view.choices[0].id);await session.continue();
 const saved=s.read();assert.notEqual(saved,original);s.close();s=open(path,'open');try{assert.deepEqual(s.readProfile(),chosen);assert.equal(s.read(),saved);assert.equal((await gateway(s).readView()).actor_visible_revision,1);const p=s.readProfile();p.name='Other';assert.equal(s.readProfile().name,chosen.name);}finally{s.close();}
}));
test('old v1 preview remains readable without profile migration or reset',isolated(path=>{
 let s=open(path,'create');s.compareAndSwap(null,root());s.close();const db=new DatabaseSync(path);db.exec('DROP TABLE preview_profile; PRAGMA user_version=1');db.close();
 s=open(path,'open');try{assert.equal(s.readProfile(),null);assert.equal(s.read(),root());assert.equal(s.compareAndSwap(root(),root(1)),true);}finally{s.close();}
 const check=new DatabaseSync(path);assert.equal(check.prepare('PRAGMA user_version').get().user_version,1);assert.equal(check.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name='preview_profile'").get().n,0);check.close();
}));
test('profile corruption or invalid creation input cannot silently become a character',isolated(path=>{
 assert.throws(()=>open(path,'create',{...chosen,age:19}),/invalid creation/);
 const s=open(path,'create',chosen);s.compareAndSwap(null,root());s.close();const db=new DatabaseSync(path);db.exec("UPDATE preview_profile SET bytes='null'");db.close();assert.throws(()=>open(path,'open'),/profile checksum/);
}));

for(const databaseVersion of [1,2])test(`B2 authored passages and identity survive SQLite v${databaseVersion} close/reopen without migration`,isolated(async path=>{
 let store=open(path,'create');
 try{
  let n=0;
  const make=()=>createM1aPlayerSession({gateway:gateway(store),newCommandId:()=> 'CATALOG-'+(++n),renderPassage:novelPassage});
  const session=make();let state=await session.refresh();
  for(const row of ['TRAVEL','WAIT','RESUME']){
   session.select(state.view.choices.find(c=>c.id.startsWith(row+'-')).id);
   state=await session.continue();
  }
  const saved=store.read();
  const presentations=()=>JSON.parse(store.read()).receipts.map(({receipt})=>novelPresentation({
   receipt_bytes:JSON.stringify(receipt),text:'Unexpected fallback'
  }));
  const before=presentations();
  assert.ok(before.every(p=>p.supported&&p.catalog_version==='b2-novel-v1'));
  assert.deepEqual(before.map(p=>p.variant_id),['progress.farther','wait.time-pass','arrival.upper-floor-landing']);
  assert.deepEqual(before.map(p=>p.text),state.passages.map(p=>p.text));
  assert.equal(state.view.location,'Upper-floor landing');
  store.close();
  if(databaseVersion===1){
   const legacy=new DatabaseSync(path);
   try{legacy.exec('DROP TABLE preview_profile; PRAGMA user_version=1');}finally{legacy.close();}
  }
  store=open(path,'open');
  const reopened=await make().refresh();
  assert.deepEqual(reopened.passages,state.passages);
  assert.deepEqual(presentations(),before);
  assert.equal(store.read(),saved);
  const check=new DatabaseSync(path);
  try{assert.equal(check.prepare('PRAGMA user_version').get().user_version,databaseVersion);}finally{check.close();}
 }finally{store.close();}
}));
