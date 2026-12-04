import test,{mock} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {openPreviewStore} from './preview_store.mjs';
import {migratePreviewProfileCandidate} from './atomic_profile_migration_candidate.mjs';

import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {novelPassage} from './b2_novel.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const digest=b=>createHash('sha256').update(b).digest('hex');
const wrap=d=>({exec:s=>d.exec(s),get:(s,...p)=>d.prepare(s).get(...p),run:(s,...p)=>d.prepare(s).run(...p),inTransaction:()=>d.isTransaction,close:()=>d.close()});
const profile={version:1,name:'Gameplay fixture',age:18,alias:null,background:'family',custom:null,allocation:{'0:0':6},alignment:'Undefined'};
async function use(worldMode,fn){
 const dir=mkdtempSync(join(tmpdir(),'gs-v3-gameplay-')),path=join(dir,'world.db');let old,db,other;
 try{
  old=openPreviewStore(wrap(new DatabaseSync(path)),{mode:'create',digest,profile,worldMode});
  const gateway=createM1aDemoGateway({store:old,fixture,routeCatalog,...worldMode==='clock'?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{}});
  assert.equal((await gateway.submit({choice_id:'WAIT-0',command_id:'LEGACY-ONE'})).status,'committed');
  const opts={worldMode,digest,fixture,routeCatalog,assertExclusive:()=>true};
  db=new DatabaseSync(path);other=new DatabaseSync(path);
  const migrated=await migratePreviewProfileCandidate(wrap(db),{...opts,store:old,gateway,journal:{readRaw:()=>null,compareAndClear:()=>false}});
  assert.equal(migrated.status,'migrated');
  const rows=()=>({record:db.prepare('SELECT * FROM preview_record').get(),profile:db.prepare('SELECT * FROM preview_profile').get(),manifest:db.prepare('SELECT * FROM preview_manifest').get(),journal:db.prepare('SELECT * FROM preview_pending_v3').get()});
  let counter=0;
  const open=(connection=db,patch={})=>openMigratedGameplayCandidate(wrap(connection),{...opts,owner:'HOST-'+(++counter),newCommandId:()=> 'COMMAND-'+counter,renderPassage:novelPassage,...patch});
  await fn({db,other,rows,open,migrated,old});
 }finally{other?.close();db?.close();old?.close();rmSync(dir,{recursive:true,force:true});}
}

// Test-only injection at the gateway factory. Production host and gateway remain unchanged.
// Original gateway performs all validation, staging and SQLite CAS.
let injection=null,lastOutcome=null,queries=0;
mock.module(new URL('../tools/m1a_demo_gateway.mjs',import.meta.url).href,{
 namedExports:{NPC_CLOCK_FIXTURE_SEED,createM1aDemoGateway:opts=>{
  let insideSubmit=false;
  const g=createM1aDemoGateway({...opts,canTraverse:q=>{
   if(!['RTE-0001','RTE-0002'].includes(q.route_id))return false;
   if(insideSubmit&&injection&&++queries===2){
    if(injection==='error')throw Error('injected route authority failure');
    return false;
   }
   return true;
  }});
  return Object.freeze({...g,submit:async command=>{
   insideSubmit=true;queries=0;lastOutcome=null;
   try{const r=await g.submit(command);lastOutcome=r.status;return r;}
   catch(e){lastOutcome='thrown';throw e;}
   finally{insideSubmit=false;}
  }});
 }}
});
const {openMigratedGameplayCandidate}=await import('./migrated_gameplay_candidate.mjs');

for(const mode of ['legacy','clock'])for(const row of ['TRAVEL','RESUME']){
 test(mode+' '+row+' definitive denial clears V3 journal without world mutation',()=>use(mode,async f=>{
  let sequence=0;
  const h=f.open(f.db,{newCommandId:()=> 'ROUTE-'+(++sequence)});
  try{
   let s=await h.refresh();
   if(row==='RESUME'){
    s=await h.move(s.view.choices.find(c=>c.id.startsWith('TRAVEL-')).id);
    assert.equal(s.pending,false);
   }
   const choice=s.view.choices.find(c=>c.id.startsWith(row+'-'));
   assert.ok(choice,'expected actual prepared route');
   const before=f.rows();
   injection='denial';
   s=await h.move(choice.id);
   injection=null;
   assert.equal(lastOutcome,'rejected','actual gateway must return definite denial');
   assert.equal(queries,2,'deny only final authority check');
   assert.deepEqual(f.rows().record,before.record,'no world mutation');
   assert.deepEqual(f.rows().profile,before.profile);
   assert.deepEqual(f.rows().manifest,before.manifest);
   assert.equal(f.rows().journal.bytes,null,'terminal denial must clear exact pending journal');
   assert.equal(s.pending,false,'session must not strand player');
   s=await h.refresh();
   s=await h.move(s.view.choices.find(c=>c.id.startsWith(row+'-')).id);
   assert.equal(s.pending,false);
   assert.equal(s.view.revision,before.record.revision+1);
   const after=f.rows();assert.equal(after.journal.bytes,null);
   h.close();
   const reopened=f.open(f.other);
   assert.equal((await reopened.refresh()).view.revision,after.record.revision);
   assert.deepEqual(f.rows().record,after.record);
   reopened.close();
  }finally{injection=null;}
 }));
 test(mode+' '+row+' thrown route authority failure retains exact pending until retry',()=>use(mode,async f=>{
  let sequence=0;
  const h=f.open(f.db,{newCommandId:()=> 'ROUTE-'+(++sequence)});
  try{
   let s=await h.refresh();
   if(row==='RESUME'){
    s=await h.move(s.view.choices.find(c=>c.id.startsWith('TRAVEL-')).id);
    assert.equal(s.pending,false);
   }
   const choice=s.view.choices.find(c=>c.id.startsWith(row+'-'));assert.ok(choice);
   const before=f.rows();injection='error';s=await h.move(choice.id);injection=null;
   assert.equal(lastOutcome,'thrown');assert.equal(queries,2);
   assert.equal(s.pending,true);assert.deepEqual(f.rows().record,before.record);
   const saved=JSON.parse(f.rows().journal.bytes).snapshot.pending;
   assert.equal(saved.choice_id,choice.id);assert.equal(saved.command_id,'ROUTE-'+sequence);
   assert.throws(()=>h.close(),/unresolved/);
   s=await h.refresh();assert.equal(s.pending,false);
   assert.equal(s.view.revision,before.record.revision+1);
   const after=f.rows();assert.equal(after.journal.bytes,null);
   assert.equal(JSON.parse(after.record.bytes).receipts.at(-1).command_id,saved.command_id);
   h.close();
  }finally{injection=null;}
 }));
}
