// Native integration tests for synthetic B2 M1-A. No production activation.
// Run: node --test tools/check_m1a_demo_gateway.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
import {createM1aDemoGateway} from './m1a_demo_gateway.mjs';
import {createNarrativePlayerFlow} from './narrative_player_flow.mjs';
import {toTick} from './world_calendar.mjs';

const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const initialTick=toTick(fixture.opening_civil);
const make=(opts={})=>{
 const store=opts.store??createAtomicMemoryStore();
 const gateway=createM1aDemoGateway({store,fixture,routeCatalog,...opts});
 return {store,gateway};
};
const privateState=store=>JSON.parse(store.read());
const firstChoice=async(gateway,row='TRAVEL')=>(await gateway.readView()).choices.find(c=>c.row_id===row);
const submit=async(gateway,row='TRAVEL',id='CMD-1')=>{
 const choice=await firstChoice(gateway,row);
 assert.ok(choice,`missing ${row}`);
 return gateway.submit({choice_id:choice.choice_id,command_id:id});
};

test('starts at Apartment B2 with no clock advance on repeated reads',async()=>{
 const {store,gateway}=make();
 const before=store.read(),a=await gateway.readView(),b=await gateway.readView();
 assert.deepEqual(a,b);
 assert.equal(a.location.anchor_id,'LOC-0001');
 assert.equal(a.now_ms,initialTick);
 assert.equal(a.actor_id,'FIX-P');
 assert.deepEqual(a.visible_facts,[]);
 assert.deepEqual(a.known_capabilities,[]);
 assert.equal(a.choices.length,2);
 assert.equal(store.read(),before);
});

test('select then Continue commits one shared 3-second interval and a private NPC wage',async()=>{
 const {store,gateway}=make(),p=createNarrativePlayerFlow({gateway,newCommandId:()=> 'CMD-1'});
 const before=store.read();
 await p.refresh();
 p.select('TRAVEL-0');
 assert.equal(store.read(),before);
 const committed=await p.continueSelection();
 assert.equal(committed.status,'committed');
 assert.match(committed.segment.text,/You travel 3000 millimeters/);
 assert.equal(committed.segment.evidence_ids.length,1);
 assert.equal(p.state().view,null);
 const root=privateState(store);
 assert.equal(root.world.revision,1);
 assert.equal(root.world.now_ms,initialTick+3000);
 assert.equal(root.world.player.transit.progress_mm,3000);
 assert.equal(root.world.npc.agreement.earned_minor,1);
 assert.equal(root.world.npc.agreement.payable_minor,1);
 assert.equal(root.world.npc.agreement.paid_minor,0);
 assert.equal(root.world.npc.agreement.carry_numerator,1800000);
 assert.equal(root.world.npc.accounts.worker.lots.length,0);
 assert.ok(!JSON.stringify(committed).includes('earned_minor'));
 assert.ok(!JSON.stringify(committed).includes('FIX-AGREEMENT'));
 assert.ok(!JSON.stringify(await gateway.readView()).includes('FIX-AGREEMENT'));
});

test('duplicate command returns identical receipt without new effects; divergent reuse rejected',async()=>{
 const {gateway,store}=make();
 const choice=await firstChoice(gateway),cmd={choice_id:choice.choice_id,command_id:'CMD-1'};
 const a=await gateway.submit(cmd),once=store.read(),b=await gateway.submit(cmd);
 assert.deepEqual(a,b);
 assert.equal(store.read(),once);
 await assert.rejects(()=>gateway.submit({...cmd,choice_id:'WAIT-0'}),/divergent/);
 assert.equal(store.read(),once);
});

test('stale and forged choice IDs cannot advance world or pay worker',async()=>{
 const {gateway,store}=make();
 const before=store.read();
 assert.deepEqual(await gateway.submit({choice_id:'FORGED',command_id:'CMD-X'}),{status:'rejected'});
 assert.equal(store.read(),before);
 assert.equal((await submit(gateway,'TRAVEL','CMD-1')).status,'committed');
 const saved=store.read();
 assert.deepEqual(await gateway.submit({choice_id:'TRAVEL-0',command_id:'CMD-2'}),{status:'rejected'});
 assert.equal(store.read(),saved);
});

test('full B2 to landing to lobby traversal follows actual graph and independent work shares time',async()=>{
 const {gateway,store}=make();
 const decisions=[['TRAVEL','CMD-1'],['RESUME','CMD-2'],['TRAVEL','CMD-3'],
   ['RESUME','CMD-4'],['RESUME','CMD-5']];
 let receipts=[];
 for(const [row,id] of decisions){
   const result=await submit(gateway,row,id);
   assert.equal(result.status,'committed');
   receipts.push(result.receipt);
 }
 const w=privateState(store).world;
 assert.equal(w.player.location_id,'LOC-0003');
 assert.equal(w.player.transit,null);
 assert.equal(w.now_ms,initialTick+15000);
 assert.equal(w.revision,5);
 assert.equal(w.npc.agreement.earned_minor,7);
 assert.equal(w.npc.agreement.carry_numerator,1800000);
 assert.equal(w.npc.agreement.paid_minor,0);
 assert.equal(receipts[1].own_effects[0].location_label,'Upper-floor landing');
 assert.equal(receipts[4].own_effects[0].location_label,'Building lobby');
 const latest=await gateway.readView();
 assert.equal(latest.location.label,'Building lobby');
 assert.deepEqual(latest.choices.map(c=>c.row_id),['RETURN','WAIT']);
 assert.ok(!JSON.stringify(latest).includes('paid_minor'));
});

test('waiting while travel is paused leaves distance intact, advances shared time and earns wages',async()=>{
 const {gateway,store}=make();
 await submit(gateway,'TRAVEL','CMD-1');
 const before=privateState(store).world.player.transit.progress_mm;
 const wait=await submit(gateway,'WAIT','CMD-2');
 assert.equal(wait.status,'committed');
 assert.deepEqual(wait.receipt.own_effects,[]);
 const state=privateState(store).world;
 assert.equal(state.now_ms,initialTick+8000);
 assert.equal(state.player.transit.progress_mm,before);
 assert.equal(state.npc.agreement.earned_minor,4);
 assert.equal((await gateway.readView()).active_activity.remaining_mm,3000);
 await submit(gateway,'RESUME','CMD-3');
 assert.equal(privateState(store).world.player.location_id,'LOC-0002');
});

test('NPC can privately refuse while player travels or waits; no forced wages',async()=>{
 const {store,gateway}=make({npcPolicy:()=> 'refuse'});
 const arrival=await submit(gateway,'TRAVEL','CMD-1');
 assert.equal(arrival.status,'committed');
 const rest=await submit(gateway,'WAIT','CMD-2');
 assert.equal(rest.status,'committed');
 const state=privateState(store).world;
 assert.equal(state.now_ms,initialTick+8000);
 assert.equal(state.npc.agreement.earned_minor,0);
 assert.equal(state.npc.decisions.length,2);
 assert.equal(state.npc.decisions[0].outcome,'refused');
 assert.equal(state.player.transit.progress_mm,3000);
 assert.ok(!JSON.stringify(arrival).includes('refused'));
 assert.ok(!JSON.stringify(rest).includes('FIX-REST'));
});

test('unauthorized route access is not inferred from structural graph',async()=>{
 const {gateway,store}=make({canTraverse:()=>false});
 const view=await gateway.readView(),before=store.read();
 assert.deepEqual(view.choices.map(x=>x.row_id),['WAIT']);
 assert.deepEqual(await gateway.submit({choice_id:'TRAVEL-0',command_id:'CMD-X'}),{status:'rejected'});
 assert.equal(store.read(),before);
});

test('failed NPC decision or forged authorization rolls back both world domains',async()=>{
 const {gateway,store}=make({npcPolicy:()=> 'teleport'});
 const before=store.read(),cmd={choice_id:'TRAVEL-0',command_id:'CMD-X'};
 await assert.rejects(()=>gateway.submit(cmd),/NPC intent/);
 assert.equal(store.read(),before);
});
test('CAS conflict reports pending and never publishes an uncommitted receipt',async()=>{
 const live=createAtomicMemoryStore();
 const store={read:()=>live.read(),compareAndSwap:(old,bytes)=>
    old===null?live.compareAndSwap(old,bytes):false};
 const {gateway}=make({store});
 const original=live.read();
 assert.deepEqual(await gateway.submit({choice_id:'TRAVEL-0',command_id:'CMD-X'}),{status:'pending'});
 assert.equal(live.read(),original);
 assert.deepEqual(await gateway.reconcile({command_id:'CMD-X'}),{status:'pending'});
});

test('exact committed receipt reconciles across controller/gateway recreation',async()=>{
 const store=createAtomicMemoryStore(),a=make({store});
 const choice=await firstChoice(a.gateway);
 const command={choice_id:choice.choice_id,command_id:'CMD-PERSIST'};
 const receipt=await a.gateway.submit(command);
 assert.equal(receipt.status,'committed');
 const b=make({store});
 const recovered=await b.gateway.reconcile({command_id:'CMD-PERSIST'});
 assert.deepEqual(recovered,receipt);
 assert.equal(privateState(store).world.revision,1);
 assert.equal((await b.gateway.submit(command)).status,'committed');
 assert.equal(privateState(store).world.revision,1);
});

test('pending unknown command never invents a completed action',async()=>{
 const {gateway,store}=make(),before=store.read();
 assert.deepEqual(await gateway.reconcile({command_id:'MISSING'}),{status:'pending'});
 assert.equal(store.read(),before);
});

test('fixture credentials and world IDs are verified on initialization',async()=>{
 const store=createAtomicMemoryStore();
 assert.throws(()=>createM1aDemoGateway({store,fixture,routeCatalog,playerId:'OTHER'}),/actor/);
 assert.equal(store.read(),null);
 assert.throws(()=>createM1aDemoGateway({store,fixture:{...fixture,status:'active'},routeCatalog}),/fixture/);
 assert.equal(store.read(),null);
});

function corruptReceiptStore(store, mutate){
 const root=privateState(store);mutate(root);
 const bytes=canonicalWorldJson(root);
 return {read:()=>bytes,compareAndSwap:()=>{throw Error('must not write')}};
}
test('well-shaped fabricated arrival cannot replace actual partial movement',async()=>{
 const {store,gateway}=make();await submit(gateway);
 const fake=corruptReceiptStore(store,root=>{
   const r=root.receipts[0].receipt;r.outcome='completed';
   r.own_effects=[{kind:'arrival',location_label:'Building lobby'}];r.activity_view=null;
 });
 assert.throws(()=>make({store:fake}),/fixture receipt causal mismatch/);
});
test('a WAIT receipt cannot claim movement or unauthorized facts',async()=>{
 const {store,gateway}=make();await submit(gateway,'WAIT');
 for(const mutate of [
   r=>{r.own_effects=[{kind:'arrival',location_label:'Building lobby'}]},
   r=>{r.observed_facts=[{fact_id:'FAKE',source_id:'FAKE',as_of_ms:r.end_ms,text:'Not observed'}]},
   r=>{r.visible_event_ids=['FAKE-EVENT']},
   r=>{r.visible_counterparty_response={source_id:'FAKE',text:'Not heard'}}
 ]){
   const fake=corruptReceiptStore(store,root=>mutate(root.receipts[0].receipt));
   assert.throws(()=>make({store:fake}),/fixture receipt causal mismatch/);
 }
});
test('receipt and clock cannot agree on a fabricated action duration',async()=>{
 const {store,gateway}=make();await submit(gateway,'WAIT');
 const fake=corruptReceiptStore(store,root=>{root.receipts[0].receipt.end_ms+=1;root.world.now_ms+=1;});
 assert.throws(()=>make({store:fake}),/fixture receipt interval mismatch/);
});
test('receipt chain must reconstruct exact player head including paused transit',async()=>{
 const {store,gateway}=make();await submit(gateway);
 const fake=corruptReceiptStore(store,root=>{root.world.player.transit.progress_mm+=1;});
 assert.throws(()=>make({store:fake}),/fixture receipt player head mismatch/);
});
test('historical checks never call current access or NPC policies',async()=>{
 const {store,gateway}=make();await submit(gateway);await submit(gateway,'WAIT','CMD-2');
 await submit(gateway,'RESUME','CMD-3');
 const before=store.read(), reopened=make({store,npcPolicy:()=>{throw Error('historical NPC policy')},canTraverse:()=>false}).gateway;
 const frame=await reopened.readFrame();
 assert.equal(frame.view.location.anchor_id,'LOC-0002');assert.equal(frame.receipts.length,3);
 assert.equal((await reopened.reconcile({command_id:'CMD-1'})).status,'committed');
 assert.equal(store.read(),before);
});

test('combined recovery retains 260+ committed receipts and exact first-command replay',async()=>{
 const {store,gateway}=make({npcPolicy:()=> 'idle'});
 const first=await gateway.readView();let earliest;
 for(let i=0;i<260;i++){
   const result=await gateway.submit({choice_id:'WAIT-'+i,command_id:'LONG-'+i});
   assert.equal(result.status,'committed');
   if(i===0)earliest=result;
 }
 const bytes=store.read(),reopened=make({store,npcPolicy:()=> 'idle'}).gateway;
 const wrapped={...reopened,submit:async c=>{await reopened.submit(c);throw Error('lost acknowledgement');}};
 const p=createNarrativePlayerFlow({gateway:wrapped,newCommandId:()=> 'LONG-260'});
 let s=await p.refresh();assert.equal(s.segments.length,260);
 assert.equal(s.view.now_ms,first.now_ms+260*5000);
 assert.deepEqual(await reopened.submit({choice_id:'WAIT-0',command_id:'LONG-0'}),earliest);
 assert.equal(store.read(),bytes);
 p.select('WAIT-260');assert.equal((await p.continueSelection()).status,'uncertain');
 s=await p.refresh();assert.equal(s.pending,null);assert.equal(s.segments.length,261);
 const after=store.read(),restored=createNarrativePlayerFlow({gateway:reopened,newCommandId:()=> 'NEXT',saved:p.snapshot()});
 assert.deepEqual((await restored.refresh()).segments,s.segments);
 assert.equal(store.read(),after);
});

test('both building routes permit return; clock mode matches equal elapsed waits',async()=>{
 const rows=['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','RETURN','RESUME','RESUME','RETURN','RESUME'];
 const opts={npcClock:true,seed:'M1A-FIXTURE-clock-v1'},a=make(opts),b=make(opts);
 for(let i=0;i<rows.length;i++)assert.equal((await submit(a.gateway,rows[i],'ROUND-'+i)).status,'committed');
 for(let i=0;i<6;i++)assert.equal((await submit(b.gateway,'WAIT','WAIT-'+i)).status,'committed');
 const x=privateState(a.store).world,y=privateState(b.store).world;
 assert.equal(x.player.location_id,'LOC-0001');assert.equal(x.now_ms,initialTick+30000);
 assert.deepEqual(x.npc,y.npc);assert.deepEqual(x.npc_clock,y.npc_clock);
 const before=a.store.read(),reopen=make({...opts,store:a.store}).gateway;
 assert.equal((await reopen.readView()).location.anchor_id,'LOC-0001');
 assert.equal((await reopen.submit({choice_id:'RETURN-5',command_id:'ROUND-5'})).status,'committed');
 assert.equal(a.store.read(),before);
});
test('return route authorization is directional and no unauthorized action is committed',async()=>{
 const {gateway,store}=make({canTraverse:({from,to})=>from<to});
 await submit(gateway,'TRAVEL','OUT-0');await submit(gateway,'RESUME','OUT-1');
 const before=store.read();assert.equal((await firstChoice(gateway,'RETURN')),undefined);
 assert.deepEqual(await gateway.submit({choice_id:'RETURN-2',command_id:'BLOCKED'}),{status:'rejected'});
 assert.equal(store.read(),before);
});

test('explicit route denial at final admission is a clean rejection in both gateway modes',async()=>{
 for(const npcClock of [false,true])for(const row of ['TRAVEL','RESUME']){
  let queries=0,revoke=false;
  const canTraverse=()=>{
   if(!revoke)return true;
   return ++queries===1; // Availability passes, the final authority read denies this leg.
  };
  const {gateway,store}=make({npcClock,...(npcClock?{seed:'M1A-FIXTURE-clock-v1'}:{}),canTraverse});
  if(row==='RESUME')assert.equal((await submit(gateway,'TRAVEL','OPEN-LEG')).status,'committed');
  const choice=await firstChoice(gateway,row),before=store.read();
  assert.ok(choice);
  revoke=true;
  const command={choice_id:choice.choice_id,command_id:'LATE-DENIAL'};
  assert.deepEqual(await gateway.submit(command),{status:'rejected'});
  assert.equal(queries,2);
  assert.equal(store.read(),before);
  revoke=false;
  const after=await gateway.submit(command);
  assert.equal(after.status,'committed');
  assert.equal(after.receipt.end_ms-after.receipt.start_ms,3000);
  const committed=store.read();
  assert.deepEqual(await gateway.submit(command),after);
  assert.equal(store.read(),committed);
 }
});

test('unexpected route authority failure is not misreported as definitive denial',async()=>{
 let fail=false,queries=0;
 const {gateway,store}=make({canTraverse:()=>{
  if(fail&&++queries===2)throw Error('route authority unavailable');
  return true;
 }});
 const choice=await firstChoice(gateway),before=store.read();
 fail=true;
 await assert.rejects(gateway.submit({choice_id:choice.choice_id,command_id:'ROUTE-ERROR'}),/route authority unavailable/);
 assert.equal(store.read(),before);
});

 // A malformed policy is not a denial. Neither availability nor final
 // admission may manufacture a terminal rejection from an invalid value.
 for(const npcClock of [false,true])for(const row of ['TRAVEL','RESUME','RETURN'])
 test((npcClock?'clock':'legacy')+' '+row+' malformed route authority stays uncertain',async()=>{
  let phase='allow',value,queries=0;
  const {gateway,store}=make({npcClock,...(npcClock?{seed:'M1A-FIXTURE-clock-v1'}:{}),canTraverse:q=>{
   // RETURN at the landing also queries the unrelated outbound route.
   if(q.route_id!=='RTE-0001')return true;
   queries++;
   return phase==='early'||(phase==='late'&&queries===2)?value:true;
  }});
  if(row!=='TRAVEL')assert.equal((await submit(gateway,'TRAVEL','SETUP-1')).status,'committed');
  if(row==='RETURN')assert.equal((await submit(gateway,'RESUME','SETUP-2')).status,'committed');
  const choice=await firstChoice(gateway,row);assert.ok(choice);
  const command={choice_id:choice.choice_id,command_id:'MALFORMED-ORIGINAL'},before=store.read();
  for(const malformed of [undefined,null,0,1,'false','true',{},[],new Boolean(false),Promise.resolve(false)]){
   value=malformed;phase='early';queries=0;
   await assert.rejects(()=>gateway.readView(),/invalid route authority result/);
   assert.equal(store.read(),before);
   await assert.rejects(()=>gateway.readFrame(),/invalid route authority result/);
   assert.equal(store.read(),before);
   queries=0;
   await assert.rejects(()=>gateway.submit(command),/invalid route authority result/);
   assert.equal(queries,1);assert.equal(store.read(),before);
   assert.deepEqual(await gateway.reconcile({command_id:command.command_id}),{status:'pending'});
   phase='late';queries=0;
   await assert.rejects(()=>gateway.submit(command),/invalid route authority result/);
   assert.equal(queries,2);assert.equal(store.read(),before);
   assert.deepEqual(await gateway.reconcile({command_id:command.command_id}),{status:'pending'});
  }
  value=false;phase='early';queries=0;
  assert.deepEqual(await gateway.submit(command),{status:'rejected'});
  assert.equal(store.read(),before);
  phase='allow';queries=0;
  const committed=await gateway.submit(command);
  assert.equal(committed.status,'committed');const after=store.read();
  assert.equal(privateState(store).revision,JSON.parse(before).revision+1);
  assert.deepEqual(await gateway.submit(command),committed);assert.equal(store.read(),after);
  // A historical exact replay never requires the current policy.
  phase='early';value=null;queries=0;
  assert.deepEqual(await gateway.submit(command),committed);assert.equal(queries,0);
  assert.equal(store.read(),after);
 });
