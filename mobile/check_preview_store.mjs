import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openPreviewStore,encodeUtf8,previewIdentity} from './preview_store.mjs';
import {canonicalWorldJson as canon} from '../tools/world_persistence_reference.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {createM1aPlayerSession} from '../tools/m1a_player_session.mjs';
import {novelPassage,resolveNovelPassage} from './b2_novel.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const digest=b=>createHash('sha256').update(b).digest('hex');
function open(path,mode,profile=null,worldMode='legacy'){const db=new DatabaseSync(path);return openPreviewStore({exec:s=>db.exec(s),get:(s,...p)=>db.prepare(s).get(...p),run:(s,...p)=>db.prepare(s).run(...p),inTransaction:()=>db.isTransaction,close:()=>db.close()},{mode,digest,profile,worldMode});}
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

const clockGateway=store=>createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED});
test('clock and legacy storage identities are distinct and unknown mode rejected',()=>{
 const a=previewIdentity(),b=previewIdentity('clock');
 for(const k of ['name','appId','seed'])assert.notEqual(a[k],b[k]);
 assert.equal(a.name,'godseed-b2-preview-v1.db');assert.equal(b.seed,NPC_CLOCK_FIXTURE_SEED);
 for(const mode of [null,'other','__proto__'])assert.throws(()=>previewIdentity(mode),/invalid preview world mode/);
});
test('clock gateway persists partial window, restarts and commits the next window atomically',isolated(async path=>{
 let s=open(path,'create',chosen,'clock');let g=clockGateway(s);
 const r=await g.submit({choice_id:'TRAVEL-0',command_id:'CLK-1'});assert.equal(r.status,'committed');
 const bytes=s.read(),first=JSON.parse(bytes).world;
 assert.equal(first.npc_clock.observed_ms-first.npc_clock.closed_ms,3000);assert.equal(first.npc.allocations.length,0);
 s.close();s=open(path,'open',null,'clock');
 try{g=clockGateway(s);assert.equal(s.read(),bytes);assert.deepEqual(s.readProfile(),chosen);
 const r=await g.submit({choice_id:'RESUME-1',command_id:'CLK-2'});assert.equal(r.status,'committed');
 const after=s.read(),w=JSON.parse(after).world;assert.equal(w.npc.allocations.length,1);assert.equal(w.npc_clock.observed_ms-w.npc_clock.closed_ms,1000);
 assert.equal((await g.submit({choice_id:'RESUME-1',command_id:'CLK-2'})).status,'committed');assert.equal(s.read(),after);
 }finally{s.close();}
}));
test('wrong storage mode rejects on reopen and cannot recreate another database',isolated(async path=>{
 let s=open(path,'create');gateway(s);const bytes=s.read();s.close();
 assert.throws(()=>open(path,'open',null,'clock'),/incompatible preview database/);
 assert.throws(()=>open(path,'create',null,'clock'),/existing/);
 s=open(path,'open');assert.equal(s.read(),bytes);s.close();
 const other=path+'.clock';s=open(other,'create',null,'clock');clockGateway(s);const clock=s.read();s.close();
 assert.throws(()=>open(other,'open'),/incompatible preview database/);
 assert.throws(()=>open(other,'create'),/existing/);
 s=open(other,'open',null,'clock');assert.equal(s.read(),clock);s.close();
}));
test('cross-mode and malformed clock checkpoints cannot commit',isolated(path=>{
 const s=open(path,'create',null,'clock');try{
 assert.throws(()=>s.compareAndSwap(null,root()),/incompatible preview checkpoint/);
 const wrong=JSON.parse(root());wrong.seed=NPC_CLOCK_FIXTURE_SEED;
 assert.throws(()=>s.compareAndSwap(null,canon(wrong)),/incompatible clock checkpoint/);
 clockGateway(s);const prior=s.read(),bad=JSON.parse(prior);bad.revision++;bad.world.revision++;bad.receipts.push({i:0});delete bad.world.npc_clock;
 assert.throws(()=>s.compareAndSwap(prior,canon(bad)),/incompatible clock checkpoint/);assert.equal(s.read(),prior);
 }finally{s.close();}
}));

test('explicit completion of previously missing v2 creation profile preserves actual clock history and rejects replacement',isolated(async path=>{
 let a=open(path,'create',null,'clock');const g=clockGateway(a);await g.submit({choice_id:'TRAVEL-0',command_id:'PROFILE-ADD-1'});
 const saved=a.read();assert.equal(a.canAttachProfile(),true);
 let b=open(path,'open',null,'clock');try{
  assert.throws(()=>a.attachProfile({...chosen,age:19}),/invalid completion/);
  assert.equal(a.read(),saved);assert.deepEqual(a.attachProfile(chosen),chosen);
  assert.equal(b.canAttachProfile(),false);assert.deepEqual(b.attachProfile(chosen),chosen);
  assert.throws(()=>b.attachProfile({...chosen,name:'Other'}),/existing character/);
  assert.equal(b.read(),saved);assert.deepEqual(b.readProfile(),chosen);
 }finally{a.close();b.close();}
 a=open(path,'open',null,'clock');try{assert.deepEqual(a.readProfile(),chosen);assert.equal(a.read(),saved);assert.equal(a.canAttachProfile(),false);assert.equal((await clockGateway(a).readView()).actor_visible_revision,1);}finally{a.close();}
}));
test('legacy v1 completion is not an implicit migration',isolated(path=>{
 let a=open(path,'create');a.compareAndSwap(null,root());a.close();let db=new DatabaseSync(path);db.exec('DROP TABLE preview_profile; PRAGMA user_version=1');db.close();
 a=open(path,'open');try{assert.equal(a.canAttachProfile(),false);assert.throws(()=>a.attachProfile(chosen),/unsupported/);assert.equal(a.read(),root());}finally{a.close();}
}));

for(const databaseVersion of [1,2])test(`authored prose and metadata survive SQLite v${databaseVersion} reopen without changing saved bytes`,isolated(async path=>{
 let store=open(path,'create');
 try{
  let n=0;
  const records=new Map();
  const renderPassage=segment=>{
   const bytes=store.read(),before=JSON.stringify(segment),result=resolveNovelPassage(segment);
   assert.equal(result.text,novelPassage(segment));
   assert.equal(JSON.stringify(segment),before);assert.equal(store.read(),bytes);
   records.set(segment.key,result);return result.text;
  };
  const make=()=>createM1aPlayerSession({gateway:gateway(store),newCommandId:()=> 'PROSE-'+(++n),renderPassage});
  const session=make();let state=await session.refresh();
  for(const row of ['TRAVEL','WAIT','RESUME','RETURN','RESUME']){
   const choice=state.view.choices.find(c=>c.id.startsWith(row+'-'));assert.ok(choice,row);
   const bytes=store.read();session.select(choice.id);assert.equal(store.read(),bytes);
   state=await session.continue();
  }
  assert.equal(state.view.location,'Apartment B2');
  const saved=store.read(),prior=[...records];
  assert.deepEqual(prior.map(([,p])=>p.variant_id),['progress.0','wait.1','arrival.landing','progress.0','arrival.b2']);
  assert.ok(prior.every(([,p])=>p.version==='b2-novel-v1'&&p.reason===null));
  assert.deepEqual(prior.map(([,p])=>p.text),state.passages.map(p=>p.text));
  store.close();
  // Create the supported legacy schema fixture; this is not an application migration.
  if(databaseVersion===1){
   const legacy=new DatabaseSync(path);
   try{legacy.exec('DROP TABLE preview_profile; PRAGMA user_version=1');}finally{legacy.close();}
  }
  const databaseBytes=readFileSync(path);
  store=open(path,'open');records.clear();
  const restored=await make().refresh();
  assert.deepEqual(restored.passages,state.passages);assert.deepEqual([...records],prior);
  assert.equal(store.read(),saved);
  store.close();
  assert.deepEqual(readFileSync(path),databaseBytes);
  const check=new DatabaseSync(path);
  try{
   assert.equal(check.prepare('PRAGMA user_version').get().user_version,databaseVersion);
   assert.equal(check.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name='preview_profile'").get().n,databaseVersion===1?0:1);
  }finally{check.close();}
 }finally{store.close();}
}));
