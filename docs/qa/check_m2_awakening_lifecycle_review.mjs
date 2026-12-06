// Review-only lifecycle composition on disposable SQLite. The fixture starts at
// the landing; return travel, visibility, contact and eligibility are synthetic.
// No live gateway, production receipt/schema, route execution or authentication.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {nextMasteryDaySlice as day} from './m2_mastery_day_slice_review.mjs';
import {projectReplayBoundOwnAbilityStatusReview as project} from './m2_ability_status_review.mjs';
import {createCoreAcquisitionReview} from './core_acquisition_review.mjs';
const ab=process.env.GODSEED_ABILITIES_DIR,clock=process.env.GODSEED_CLOCK_DIR;
assert(ab&&clock,'set pinned ability and clock source directories');
function pin(path,sha){
  const b=readFileSync(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha);return b.toString('utf8');
}
const local=(name,sha)=>pin(fileURLToPath(new URL(name,import.meta.url)),sha);
const load=async(dir,path,sha)=>{const p=resolve(dir,path);pin(p,sha);return import(pathToFileURL(p).href);};
local('./m2_mastery_day_slice_review.mjs','cec836239c7d74a2ee75a119387a02b94551511b');
local('./m2_ability_status_review.mjs','e89122b33b38a632084c286b072f32b5d8113f90');
local('./core_acquisition_review.mjs','4fb6aa6d5cd58767c31ff3b8ded2efb5cdeca92f');
pin(resolve(ab,'tools/pilot_mastery_review.mjs'),'9bead56529966cb69ad395e9e72156207c345d11');
pin(resolve(ab,'tools/contact_bias_review.mjs'),'06af1315166a22693da8e7c9fe4c20d2c97020fb');
const {createContactDrillReview,CONTACT_DRILL_ROW}=await load(ab,'tools/contact_drill_review.mjs','697a5013cabfbf40acc7426b5c306942f36dd273');
const {createMeteoriteEncounterReview}=await load(ab,'tools/meteorite_encounter_review.mjs','1358a737b07c1c2255c0ca69093376e9de0e00ff');
const {openDurableWorldStore}=await load(clock,'tools/durable_world_store.mjs','0e1d09c8ecc9a293725544f16abeccc58c1c1389');
const cal=await load(clock,'tools/world_calendar.mjs','0ff8c58a413f2d6dd99de7b41a3efc9fd960e826');
const catalogBlob='3b21da26985707e284441ca394f5f8b7b0904dfd',policyBlob='ff99ff77703f577031f61bd735cb1f78329ce9e9';
const catalog=JSON.parse(pin(resolve(ab,'data/abilities/pilot_owner_rules_v03.review.json'),catalogBlob));
const policy=JSON.parse(pin(resolve(ab,'data/abilities/pilot_mastery_calibration_v01.review.json'),policyBlob));
const definition=JSON.parse(pin(resolve(ab,'data/abilities/meteorite_encounter_v01.review.json'),'097a939fe2badf8bb19f6556ddbb32cc732bfabe'));
const encounter=createMeteoriteEncounterReview(definition,catalog,policy).project;
const acquire=createCoreAcquisitionReview(catalog.abilities.map(a=>({core:a.id,potentials:policy.ranks}))).stage;
const drill=createContactDrillReview(catalog,policy,(s,e)=>day(cal,s,e)).stage;
const allocation=definition.initialAllocation,F=allocation.fragmentId,A='FIX-A';
const CORE=allocation.coreId,ROOT=catalog.abilities.find(a=>a.id===CORE).root,BRANCH='AB-00001-N02';
const identity={world_id:'M2-LIFECYCLE',seed:'review-only'};
const scope={worldId:identity.world_id,epochId:'FIX-E',actorId:A};
const start=cal.toTick({year:2004,month:2,day:28,hour:12,minute:0,second:0,millisecond:0});
const initial=()=>({format:'world-reference-v1',...identity,fixture:'M2-lifecycle-only',revision:0,nowMs:start,location:definition.locationId,known:null,awakenedAtMs:null,history:[],mastery:null,receipts:[],acquisition:{world:scope.worldId,epoch:scope.epochId,revision:0,actors:{[A]:{core:null,potential:null,basicUnderstanding:false,acquisition:null}},fragments:{[F]:{id:F,core:CORE,potential:allocation.potentialRank,custodian:null,inert:false}},ops:[],evidence:[]}});
const actor=h=>h.acquisition.actors[A];
function scene(h){
  const f=h.acquisition.fragments[F];
  return encounter({...scope,revision:h.revision,locationId:h.location,inTransit:false,clock:true,access:true,visible:h.location===definition.locationId,knownFragmentId:h.known,awakened:actor(h).core!==null},{worldId:scope.worldId,epochId:scope.epochId,...allocation,locationId:definition.locationId,custodianId:f.custodian,inert:f.inert});
}
function panel(h){
  const binding={world_id:scope.worldId,epoch_id:scope.epochId,actor_id:A,actor_visible_revision:h.revision};
  const a=actor(h),awake=a.core!==null,progression=h.mastery;
  const own={...binding,catalog_version:catalog.version,acquisition_state:awake?'awakened':'unawakened',core_id:a.core,potential_rank:a.potential,core_mastery_credit:progression?.core??null,techniques:awake?catalog.abilities.find(c=>c.id===a.core).nodes.map(n=>({technique_id:n.id,state:progression.available.includes(n.id)?'available':'locked_mastery',mastery_credit:progression.totals[n.id]??0})):[]};
  return project({version:'ActorViewM1A-v1',...binding},own,catalog,policy,'status',{...binding,version:'M2VerifiedAbilityReplay-review-v1',catalog_blob:catalogBlob,policy_blob:policyBlob,acquisition_state:own.acquisition_state,core_id:a.core,potential_rank:a.potential,progression});
}
const request=(h,row,id)=>({id,row,revision:h.revision,choiceId:row+'-'+h.revision});
// Minimal fixture coordinator: request only identifies a choice; no caller rank,
// proof, duration, mastery or result. Real observations and travel not simulated.
function proposed(h,r){
  assert.deepEqual(r,request(h,r.row,r.id));assert(typeof r.id==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(r.id));
  const n=structuredClone(h),a=actor(h);let result;
  if(r.row.startsWith('M2_')){
    const c=scene(h).choices.find(c=>c.choiceId===r.choiceId&&c.rowId===r.row);assert(c,'unavailable encounter choice');
    n.nowMs+=c.durationMs;
    if(r.row==='M2_INSPECT'){n.known=F;result={kind:'inspected',fragment:F};}
    else{
      const kind=r.row==='M2_CLAIM'?'claim':'activate';
      const cmd={world:scope.worldId,epoch:scope.epochId,expected:h.revision,id:r.id,actor:A,kind,fragment:F,proof:'FIX-'+r.id};
      const p={id:cmd.proof,actor:A,kind,fragment:F,world:cmd.world,epoch:cmd.epoch,expected:cmd.expected,commandId:cmd.id,eligible:true};
      const staged=acquire(h.acquisition,cmd,p);n.acquisition=staged.next;result=staged.receipt.effect;
      if(kind==='activate'){n.awakenedAtMs=n.nowMs;n.mastery={core:0,totals:{},available:[ROOT]};}
    }
  }else if(r.row==='FIXTURE_RETURN'){
    assert(h.location===definition.locationId);n.location='LOC-0001';n.nowMs+=1;result={kind:'fixture_arrival'};
  }else if(r.row===CONTACT_DRILL_ROW){
    assert(a.core!==null&&h.awakenedAtMs!==null,'not awakened');
    const frame={...scope,revision:h.revision,nowMs:h.nowMs,locationId:h.location,clock:true,inTransit:false,access:true,limbUsable:true,actor:{actorId:A,coreId:a.core,rank:a.potential,awakenedAtMs:h.awakenedAtMs}};
    const action={...scope,revision:h.revision,commandId:r.id,rowId:r.row,startMs:h.nowMs,endMs:h.nowMs+60000,techniqueId:ROOT,surfaceId:'FIX-S'};
    const obs=Array.from({length:6},(_,slot)=>({slot,meaningful:true,contact:{actorId:A,contactId:r.id+'-'+slot,surfaceId:'FIX-S',directionId:'FIX-D',solid:true,controllable:true,maintained:true,normalLoadPresent:true,areaMm2:3000,baseCoefficientPermille:500,heldMs:5000,startMs:h.nowMs+slot*10000,endMs:h.nowMs+slot*10000+5000}}));
    result=drill(frame,action,obs,h.history);n.nowMs=action.endMs;n.history.push(...result.addedSlices);n.mastery=result.mastery;
  }else throw Error('unsupported fixture row');
  n.revision=h.revision+1;n.acquisition.revision=n.revision;n.receipts.push({request:r,result});return n;
}
function verify(raw){
  const h=JSON.parse(raw);let rebuilt=initial();const seen=new Set();
  for(const row of h.receipts){assert(!seen.has(row.request.id),'duplicate command');seen.add(row.request.id);rebuilt=proposed(rebuilt,row.request);assert.deepEqual(rebuilt.receipts.at(-1),row);}
  assert.deepEqual(rebuilt,h,'fixture differs from replay');return h;
}
function commit(store,r){
  const raw=store.read(),h=verify(raw),old=h.receipts.find(x=>x.request.id===r.id);
  if(old){assert.deepEqual(old.request,r,'divergent retry');return old.result;}
  const n=proposed(h,r);assert(store.compareAndSwap(raw,JSON.stringify(n)),'stale CAS');return n.receipts.at(-1).result;
}
function disposable(fn){
  const dir=mkdtempSync(join(tmpdir(),'godseed-m2-lifecycle-')),path=join(dir,'world.db');let s;
  const open=(mode='open')=>{s?.close();s=openDurableWorldStore(path,{mode,identity});};
  try{open('create');assert(s.compareAndSwap(null,JSON.stringify(initial())));fn({path,open,get store(){return s;},head:()=>verify(s.read()),act:(row,id)=>commit(s,request(verify(s.read()),row,id))});}finally{s?.close();rmSync(dir,{recursive:true,force:true});}
}
test('one continuous scene, acquisition, persisted training and status unlock',()=>disposable(ctx=>{
  const fresh=ctx.head();assert.equal(panel(fresh).ability,null);assert.equal(scene(fresh).knownFragment,null);
  assert.throws(()=>ctx.act('M2_ACTIVATE','EARLY'),/unavailable/);assert.throws(()=>ctx.act(CONTACT_DRILL_ROW,'EARLYDRILL'),/not awakened/);
  ctx.act('M2_INSPECT','INSPECT');assert.deepEqual(scene(ctx.head()).knownFragment,{name:'Contact Bias',potentialRank:'E'});
  ctx.act('M2_CLAIM','CLAIM');assert.equal(panel(ctx.head()).ability,null);assert.equal(ctx.head().acquisition.fragments[F].inert,false);
  const req=request(ctx.head(),'M2_ACTIVATE','ACTIVATE');const result=commit(ctx.store,req);assert.equal(result.kind,'awakened');
  const bytes=ctx.store.read();ctx.open();const awake=ctx.head();assert.equal(ctx.store.read(),bytes);assert.equal(awake.awakenedAtMs,start+15000);
  assert.equal(awake.acquisition.fragments[F].inert,true);assert.equal(panel(awake).ability.potential_rank,'E');assert.equal(panel(awake).techniques[0].state,'available');assert.deepEqual(scene(awake).choices,[]);
  assert.deepEqual(commit(ctx.store,req),result);assert.throws(()=>ctx.act('M2_ACTIVATE','AGAIN'),/unavailable/);assert.equal(ctx.store.read(),bytes);
  ctx.act('FIXTURE_RETURN','RETURN');for(let i=0;i<19;i++){const r=ctx.act(CONTACT_DRILL_ROW,'D'+i);assert.deepEqual(r.newlyAvailable,[]);}
  assert.equal(panel(ctx.head()).techniques[1].state,'locked_mastery');const last=ctx.act(CONTACT_DRILL_ROW,'D19');assert.deepEqual(last.newlyAvailable,[BRANCH]);
  const final=ctx.store.read();ctx.open();const restored=ctx.head();assert.equal(ctx.store.read(),final);assert.equal(restored.revision,24);assert.equal(restored.mastery.core,2400000);assert.equal(panel(restored).techniques[1].state,'available');assert.equal(panel(restored).techniques[2].state,'locked_mastery');
  assert(restored.history.every(s=>s.start>=restored.awakenedAtMs));assert.deepEqual(commit(ctx.store,req),result);assert.equal(ctx.store.read(),final);
}));
test('claim before inspection grants no activation choice; stale choice rejected',()=>disposable(ctx=>{
  const stale=request(ctx.head(),'M2_INSPECT','OLD');ctx.act('M2_CLAIM','CLAIM');assert.deepEqual(scene(ctx.head()).choices.map(c=>c.rowId),['M2_INSPECT']);
  assert.throws(()=>commit(ctx.store,stale));assert.throws(()=>ctx.act('M2_ACTIVATE','EARLY'),/unavailable/);assert.equal(panel(ctx.head()).ability,null);
  ctx.act('M2_INSPECT','INSPECT');assert.deepEqual(scene(ctx.head()).choices.map(c=>c.rowId),['M2_ACTIVATE']);
}));
test('activation SQL failure preserves custody, unused fragment, time and unawakened state',()=>disposable(ctx=>{
  ctx.act('M2_INSPECT','I');ctx.act('M2_CLAIM','C');const before=ctx.store.read(),req=request(ctx.head(),'M2_ACTIVATE','A');const db=new DatabaseSync(ctx.path);
  try{db.exec("CREATE TRIGGER fail_activation BEFORE UPDATE ON world_record BEGIN SELECT RAISE(ABORT,'fixture activation failure'); END;");assert.throws(()=>commit(ctx.store,req),/fixture activation failure/);assert.equal(ctx.store.read(),before);db.exec('DROP TRIGGER fail_activation');}finally{db.close();}
  ctx.open();assert.equal(ctx.store.read(),before);assert.equal(panel(ctx.head()).ability,null);assert.equal(ctx.head().acquisition.fragments[F].inert,false);assert.equal(ctx.head().awakenedAtMs,null);
  assert.equal(commit(ctx.store,req).kind,'awakened');assert.equal(ctx.head().awakenedAtMs,start+15000);
}));
test('replay rejects altered activation time, rank or fragment despite valid storage digest',()=>{
  for(const tamper of [h=>h.awakenedAtMs--,h=>h.acquisition.actors[A].potential='S',h=>h.acquisition.fragments[F].inert=false])disposable(ctx=>{
    ctx.act('M2_INSPECT','I');ctx.act('M2_CLAIM','C');const raw=ctx.store.read(),n=proposed(ctx.head(),request(ctx.head(),'M2_ACTIVATE','A'));tamper(n);
    assert(ctx.store.compareAndSwap(raw,JSON.stringify(n)));ctx.open();const bytes=ctx.store.read();assert.throws(()=>verify(bytes),/fixture differs from replay/);assert.equal(ctx.store.read(),bytes);
  });
});
