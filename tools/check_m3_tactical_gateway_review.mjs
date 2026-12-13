import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
import {openDurableWorldStore} from './durable_world_store.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {novelPassage} from '../mobile/b2_novel.mjs';
import {combatContext} from '../mobile/combat_context.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const healthReview={policy:read('../data/health/h1_synthetic_policy.review.json'),subjects:[{actor_id:'FIX-P',current_hp:10,max_hp:10,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:10,max_hp:10,initialization_id:'INIT-W'}],eligible:[{actor_id:'FIX-P',allowed:true},{actor_id:'FIX-W',allowed:true}]};
const encounterReview=read('../data/combat/m3_tactical_fixture.review.json');
for(const mode of ['memory','sqlite'])test(mode+' tactical Clock/session/replay/history',async()=>{
 const dir=mode==='sqlite'?mkdtempSync(join(tmpdir(),'godseed-tactical-')):null,path=dir?join(dir,'world.sqlite'):null;
 const storageOpts={identity:{world_id:'M1A-FIX',seed:NPC_CLOCK_FIXTURE_SEED},recordFormat:'m1a-demo-gateway-v1',segmentSize:2};
 let store=dir?openDurableWorldStore(path,{...storageOpts,mode:'create'}):createAtomicMemoryStore(),gateway,session,n=0;
 let rejectNext=false,loseAck=false,rejectedWrites=0,lostAcks=0;const submissions=[];
 const opts={fixture:read('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog:read('../data/world/local_route_design.json'),npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'M3-TACTICAL-A',healthReview,encounterReview};
 const bind=()=>{
  const faultStore={read:()=>store.read(),compareAndSwap:(prior,next)=>{
   if(rejectNext){rejectNext=false;rejectedWrites++;return false;}
   return store.compareAndSwap(prior,next);
  }};
  const actual=createM1aDemoGateway({...opts,store:faultStore});
  gateway={...actual,submit:async command=>{
   submissions.push(command.command_id);const result=await actual.submit(command);
   if(loseAck&&result.status==='committed'){loseAck=false;lostAcks++;throw Error('disposable acknowledgement loss');}
   return result;
  }};
  session=createM1aPlayerSession({gateway,newCommandId:()=> 'TACT-'+(++n),expectedEpoch:opts.expectedEpoch,renderPassage:novelPassage});
 };
 const act=async(row,fault=null)=>{
  const v=await gateway.readView(),c=v.choices.find(x=>x.row_id===row);assert.ok(c,row);
  const before=store.read(),index=submissions.length;await session.refresh();session.select(c.choice_id);assert.equal(store.read(),before);
  if(fault==='cas')rejectNext=true;if(fault==='ack')loseAck=true;
  let s=await session.continue();
  if(fault){
   assert.equal(s.pending,true);
   const command=submissions[index];assert.ok(command);
   const pending=store.read();
   if(fault==='cas'){assert.equal(rejectedWrites,1);assert.equal(pending,before);assert.equal((await gateway.reconcile({command_id:command})).status,'pending');}
   else{assert.equal(lostAcks,1);assert.notEqual(pending,before);assert.equal((await gateway.reconcile({command_id:command})).status,'committed');}
   // Continuing while unresolved cannot submit a different action.
   await session.continue();assert.deepEqual(submissions.slice(index),[command]);assert.equal(store.read(),pending);
   s=await session.refresh();assert.equal(s.pending,false);
   assert.deepEqual(submissions.slice(index),fault==='cas'?[command,command]:[command]);
   if(fault==='ack')assert.equal(store.read(),pending);
   const committed=(await gateway.readFrame()).receipts.filter(r=>r.command_id===command);
   assert.equal(committed.length,1);assert.equal(committed[0].source_choice_id,c.choice_id);
  }
  assert.equal(s.recoveryRequired,false);assert.equal(s.view.revision,v.actor_visible_revision+1);
  return (await gateway.readFrame()).receipts.at(-1);
 };
 try{
  bind();assert.ok(!(await gateway.readView()).choices.some(c=>c.row_id.startsWith('M3_TACTICAL')));
  for(let i=0;i<6;i++)await act('REST_HOME');
  for(let i=0;i<10&&(await gateway.readView()).location.anchor_id!=='LOC-0003';i++)await act((await gateway.readView()).location.route_id?'RESUME':'TRAVEL');
  assert.equal((await gateway.readView()).location.anchor_id,'LOC-0003');
  for(let i=0;i<360&&!(await gateway.readView()).choices.some(c=>c.row_id==='M3_TACTICAL_ENTER');i++)await act('WAIT');
  await act('M3_TACTICAL_ENTER');assert.ok(combatContext(session.state().view));assert.ok(!session.state().view.choices.some(c=>c.id.startsWith('M3_EXCHANGE-')));
  const light=await act('M3_TACTICAL_STRIKE',dir?null:'cas');assert.equal(light.own_effects[0].own_hp_lost,1);
  const before=store.read(),frame=await gateway.readFrame();assert.deepEqual((await gateway.submit({choice_id:light.source_choice_id,command_id:light.command_id})).receipt,light);assert.equal(store.read(),before);
  if(dir){store.close();store=openDurableWorldStore(path,storageOpts);}bind();assert.deepEqual(await gateway.readFrame(),frame);await session.refresh();assert.ok(combatContext(session.state().view));
  await act('M3_TACTICAL_GUARD',dir?null:'ack');const final=await act('M3_TACTICAL_STRIKE');assert.equal(final.own_effects[0].own_hp_lost,0);assert.equal(final.own_effects[0].ending,'completed');assert.equal((await gateway.readView()).own_status.health.current,9);assert.equal(session.state().view.dailyActivity.total.encounter_ms,20000);assert.equal(combatContext(session.state().view),null);
  const bytes=store.read(),done=await gateway.readFrame();assert.throws(()=>createM1aDemoGateway({...opts,store,encounterReview:{...encounterReview,threats:['heavy','light','opening']}}));
  const stale=await gateway.submit({choice_id:light.source_choice_id,command_id:'STALE-TACTICAL'});assert.equal(stale.status,'rejected');assert.equal(store.read(),bytes);
  const mutations=[
   root=>{root.receipts.find(x=>x.receipt.source_row_id==='M3_TACTICAL_STRIKE').receipt.own_effects[0].own_hp_lost=2;},
   root=>{root.receipts.find(x=>x.receipt.source_row_id==='M3_TACTICAL_ENTER').receipt.own_effects[0].next_threat='heavy';}
  ];
  for(const change of mutations){
   const bad=JSON.parse(bytes);change(bad);
   if(dir){assert.throws(()=>store.compareAndSwap(bytes,canonicalWorldJson(bad)),/nonsequential commit revision/);assert.equal(store.read(),bytes);}
   else {assert.equal(store.compareAndSwap(bytes,canonicalWorldJson(bad)),true);await assert.rejects(()=>gateway.readFrame());assert.equal(store.compareAndSwap(store.read(),bytes),true);}
   assert.deepEqual(await gateway.readFrame(),done);
  }
 }finally{store?.close?.();if(dir)rmSync(dir,{recursive:true,force:true});}
});
