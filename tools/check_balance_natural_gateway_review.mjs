import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {BALANCE_REVIEW_POLICY} from './b2_training.mjs';
import {projectApprovedStatus} from '../mobile/approved_status_model.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic_agefree.review.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
test('actual Clock CAS persists natural Balance and changes prepared control eligibility',async()=>{
 const memory=createAtomicMemoryStore();let fail=false,seq=0;
 const store={read:()=>memory.read(),compareAndSwap:(a,b)=>{if(fail){fail=false;return false;}return memory.compareAndSwap(a,b);}};
 const options={store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'BALANCE-REVIEW-A',balanceReview:BALANCE_REVIEW_POLICY};
 let gateway=createM1aDemoGateway(options),session=createM1aPlayerSession({gateway,expectedEpoch:options.expectedEpoch,newCommandId:()=> 'BAL-'+(++seq)});
 let s=await session.refresh();
 const val=()=>projectApprovedStatus(s.view,null,{pending:s.pending,busy:s.busy}).attributes.find(x=>x.id==='balance');
 assert.equal(val().value,7);assert.equal(val().training,'0 / 4 qualifying sessions (review)');
 const action=async(row)=>{const choice=s.view.choices.find(x=>x.id===row+'-'+s.view.revision);assert.ok(choice);const before=store.read();session.select(choice.id);assert.equal(store.read(),before);s=await session.continue();assert.equal(s.pending,false);assert.equal(s.recoveryRequired,false);};
 for(let i=0;i<3;i++)await action('TRAIN_BALANCE');
 assert.equal(s.view.activity.balance_foundation_sessions,3);assert.equal(val().value,7);
 assert.ok(!s.view.choices.some(x=>x.id.startsWith('TRAIN_CONTROL-')));
 const before=store.read(),choice=s.view.choices.find(x=>x.id.startsWith('TRAIN_BALANCE-'));session.select(choice.id);fail=true;s=await session.continue();assert.equal(s.pending,true);assert.equal(store.read(),before);assert.equal(val().value,null);
 s=await session.refresh();assert.equal(s.pending,false);assert.equal(val().value,8);assert.ok(s.view.choices.some(x=>x.id.startsWith('TRAIN_CONTROL-')));
 const frame=await gateway.readFrame(),last=frame.receipts.at(-1),bytes=store.read();
 assert.deepEqual((await gateway.submit({choice_id:last.source_choice_id,command_id:last.command_id})).receipt,last);assert.equal(store.read(),bytes);
 await action('TRAIN_CONTROL');assert.equal(val().training,'1 / 4 qualifying sessions (review)');assert.ok(!s.view.choices.some(x=>x.id.startsWith('TRAIN_CONTROL-')));
 const saved=store.read();gateway=createM1aDemoGateway(options);session=createM1aPlayerSession({gateway,expectedEpoch:options.expectedEpoch,newCommandId:()=> 'BAL-'+(++seq)});s=await session.refresh();assert.equal(store.read(),saved);assert.equal(val().value,8);assert.equal(val().training,'1 / 4 qualifying sessions (review)');
 assert.throws(()=>createM1aDemoGateway({...options,balanceReview:null}));assert.throws(()=>createM1aDemoGateway({...options,balanceReview:{...BALANCE_REVIEW_POLICY,initial:9}}));
 const altered=JSON.parse(saved);altered.world.balance_progress.value=12;const bad=createAtomicMemoryStore();assert.equal(bad.compareAndSwap(null,canonicalWorldJson(altered)),true);assert.throws(()=>createM1aDemoGateway({...options,store:bad}),/Balance replay mismatch/);
 // Continue the actual control course: waiting and ordinary basic practice do not grant growth.
 const at8=store.read();const denied=await gateway.submit({choice_id:'TRAIN_CONTROL-'+s.view.revision,command_id:'BAL-DENIED'});
 assert.equal(denied.status,'rejected');assert.equal(store.read(),at8);
 await action('TRAIN_BALANCE');assert.equal(val().value,8);assert.equal(val().training,'1 / 4 qualifying sessions (review)');
 for(let i=0;i<3;i++){
  const prior=val().training;
  if(!s.view.choices.some(x=>x.id.startsWith('TRAIN_CONTROL-')))await action('WAIT_MINUTE');
  assert.equal(val().value,8);assert.equal(val().training,prior);
  await action('TRAIN_CONTROL');
 }
 assert.equal(val().value,9);assert.equal(val().training,'0 / 4 qualifying sessions (review)');
 const completed=store.read(),after=await gateway.readFrame();assert.equal(after.view.own_status.balance_progress.value,9);
 assert.equal((await createM1aDemoGateway(options).readFrame()).view.own_status.balance_progress.value,9);assert.equal(store.read(),completed);
 const plain=createAtomicMemoryStore(),g=createM1aDemoGateway({...options,store:plain,expectedEpoch:'BALANCE-LEGACY-CHECK',balanceReview:null});
 assert.equal(Object.hasOwn((await g.readFrame()).view.own_status,'balance_progress'),false);
 for(let i=0;i<3;i++){const v=await g.readView(),c=v.choices.find(x=>x.row_id==='TRAIN_BALANCE');assert.ok(c);assert.equal((await g.submit({choice_id:c.choice_id,command_id:'OLD-BAL-'+i})).status,'committed');}
 assert.ok((await g.readView()).choices.some(x=>x.row_id==='TRAIN_CONTROL'));
 assert.equal(Object.hasOwn((await g.readView()).own_status,'balance_progress'),false);
});
