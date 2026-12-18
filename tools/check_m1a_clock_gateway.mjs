// Actual gateway integration against explicit fresh clock-mode fixture.
import test from 'node:test';
import {conversationWindow,resolveM1aConversation,replayM1aConversation} from './m1a_conversation.mjs';
import {openB2Relationship,advanceB2Relationship} from './m1a_relationship.mjs';
import {resolveB2Contact} from './m1a_contact.mjs';
import {resolveB2Name} from './m1a_name_disclosure.mjs';
import {resolveM1aGreeting} from './m1a_greeting.mjs';
import {stageNpcClockWindows} from './m1a_npc_clock_windows.mjs';
import {novelPassage} from '../mobile/b2_novel.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {contactAction,stageContactAction} from '../mobile/contact_actions.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
import {createNarrativePlayerFlow} from './narrative_player_flow.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const setup=(store=createAtomicMemoryStore(),options={})=>({store,gateway:createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,...options})});
const state=store=>JSON.parse(store.read()).world;
async function act(gateway,row,id){const v=await gateway.readView();const c=v.choices.find(x=>x.row_id===row);assert.ok(c);const r=await gateway.submit({choice_id:c.choice_id,command_id:id});assert.equal(r.status,'committed');return r;}
test('actual gateway: five movement actions and three waits yield identical private NPC timeline',async()=>{
 const a=setup(),b=setup();
 for(const [i,row] of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'].entries())await act(a.gateway,row,'MOVE-'+i);
 for(let i=0;i<3;i++)await act(b.gateway,'WAIT','WAIT-'+i);
 const x=state(a.store),y=state(b.store);
 assert.equal(x.now_ms,y.now_ms);assert.deepEqual(x.npc,y.npc);assert.deepEqual(x.npc_clock,y.npc_clock);
 assert.equal(x.npc.allocations.length,3);assert.equal(x.player.location_id,'LOC-0003');assert.equal(y.player.location_id,'LOC-0001');
 assert.equal(x.npc_clock.closed_ms,x.now_ms);assert.equal(x.npc.agreement.earned_minor,7);
 const before=a.store.read();const frame=await a.gateway.readFrame();assert.ok(!JSON.stringify(frame).includes('npc_clock'));assert.ok(!JSON.stringify(frame).includes('earned_minor'));assert.equal(a.store.read(),before);
});
test('actual gateway: partial window restart and lost acknowledgement do not duplicate NPC effects',async()=>{
 const {store,gateway}=setup();await act(gateway,'TRAVEL','FIRST');
 const a=state(store);assert.equal(a.npc.allocations.length,0);assert.equal(a.npc_clock.observed_ms-a.npc_clock.closed_ms,3000);
 const bytes=store.read(),b=setup(store).gateway;assert.equal(store.read(),bytes);
 const flow=createNarrativePlayerFlow({gateway:{...b,submit:async c=>{await b.submit(c);throw Error('lost acknowledgement');}},newCommandId:()=> 'SECOND'});
 await flow.refresh();flow.select('RESUME-1');assert.equal((await flow.continueSelection()).status,'uncertain');
 const s=await flow.refresh();assert.equal(s.pending,null);assert.equal(s.segments.length,2);
 const c=state(store);assert.equal(c.npc.allocations.length,1);assert.equal(c.npc_clock.observed_ms-c.npc_clock.closed_ms,1000);
 const after=store.read();assert.equal((await b.submit({choice_id:'RESUME-1',command_id:'SECOND'})).status,'committed');assert.equal(store.read(),after);
});
test('tampered cursor or private state rejected even if canonical checkpoint envelope is consistent',async()=>{
 const {store,gateway}=setup();await act(gateway,'WAIT','FIRST');const original=store.read();
 for(const mutate of [
  root=>{root.world.npc_clock.closed_ms-=5000;root.world.npc_clock.observed_ms-=5000;},
  root=>{root.world.npc_clock.npc_revision=0;},
  root=>{root.world.npc.agreement.earned_minor+=1;},
  root=>{root.world.npc.allocations=[];}
 ]){const root=JSON.parse(original);mutate(root);const bad=canonicalWorldJson(root);assert.throws(()=>setup({read:()=>bad,compareAndSwap:()=>{throw Error('must not write');}}),/NPC clock causal mismatch/);}
 assert.equal(store.read(),original);
});
test('clock fixture CAS conflict publishes neither player nor NPC state',async()=>{
 const live=createAtomicMemoryStore(),store={read:()=>live.read(),compareAndSwap:(old,next)=>old===null?live.compareAndSwap(old,next):false};
 const {gateway}=setup(store);const before=live.read();
 assert.deepEqual(await gateway.submit({choice_id:'WAIT-0',command_id:'FAIL'}),{status:'pending'});assert.equal(live.read(),before);
 assert.equal((await gateway.reconcile({command_id:'FAIL'})).status,'pending');
});
test('legacy fixtures remain unchanged; opt-in mode refuses incompatible seed and policy',()=>{
 const store=createAtomicMemoryStore();createM1aDemoGateway({store,fixture,routeCatalog});const bytes=store.read();
 assert.throws(()=>setup(store),/invalid fixture checkpoint/);assert.equal(store.read(),bytes);
 assert.throws(()=>setup(createAtomicMemoryStore(),{seed:'M1A-FIXTURE-v1'}),/incompatible NPC clock/);
 assert.throws(()=>setup(createAtomicMemoryStore(),{npcPolicy:()=> 'idle'}),/incompatible NPC clock/);
 const clock=setup();const saved=clock.store.read();
 assert.throws(()=>createM1aDemoGateway({store:clock.store,fixture,routeCatalog,seed:NPC_CLOCK_FIXTURE_SEED}),/incompatible NPC clock/);
 assert.equal(clock.store.read(),saved);
});

test('clock mode: explicit failed-CAS recovery preserves exact partial window and NPC effects',async()=>{
 const memory=createAtomicMemoryStore();let fail=false,lose=false,attempts=[];
 const store={read:()=>memory.read(),compareAndSwap:(old,next)=>{if(fail){fail=false;return false}return memory.compareAndSwap(old,next)}};
 const {gateway}=setup(store);
 const session=createM1aPlayerSession({gateway:{...gateway,submit:async c=>{attempts.push({...c});const r=await gateway.submit(c);if(lose){lose=false;throw Error('lost ack')}return r}},newCommandId:()=> 'UI-'+(attempts.length+1)});
 let s=await session.refresh();session.select(s.view.choices.find(c=>c.id.startsWith('TRAVEL')).id);s=await session.continue();
 assert.equal(s.view.revision,1);assert.equal(state(store).npc_clock.observed_ms-state(store).npc_clock.closed_ms,3000);
 const before=store.read();session.select(s.view.choices.find(c=>c.id.startsWith('RESUME')).id);
 fail=true;assert.equal((await session.continue()).pending,true);assert.equal(store.read(),before);
 lose=true;assert.equal((await session.refresh()).pending,true);
 s=await session.refresh();assert.equal(s.pending,false);assert.equal(s.view.revision,2);assert.equal(s.passages.length,2);
 assert.deepEqual(attempts[1],attempts[2]);assert.equal(attempts.length,3);
 const world=state(store);assert.equal(world.npc.allocations.length,1);assert.equal(world.npc_clock.observed_ms-world.npc_clock.closed_ms,1000);assert.equal(world.npc.agreement.earned_minor,2);
 const saved=store.read(),reopened=setup(store).gateway;await reopened.readFrame();assert.equal(store.read(),saved);
 assert.ok(!JSON.stringify(s).includes('earned_minor'));
});

for(const clock of [false,true])test('superseded pending choice unlocks after authoritative rejection: clock='+clock,async()=>{
 const store=createAtomicMemoryStore();
 const gateway=createM1aDemoGateway({store,fixture,routeCatalog,...(clock?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{})});
 let first=true,attempts=0;
 const session=createM1aPlayerSession({gateway:{...gateway,submit:async c=>{
   attempts++;
   if(first){first=false;await act(gateway,'WAIT','RIVAL');return {status:'pending'}}
   return gateway.submit(c);
 }},newCommandId:()=> 'PLAYER-'+(attempts+1)});
 let s=await session.refresh();session.select(s.view.choices.find(c=>c.id.startsWith('TRAVEL')).id);
 assert.equal((await session.continue()).pending,true);
 const before=store.read();
 s=await session.refresh();assert.equal(s.pending,false);assert.equal(s.view.revision,1);
 assert.equal(s.passages.length,1);assert.equal(store.read(),before);assert.equal(attempts,1);
 s=await session.refresh();assert.equal(s.pending,false);assert.equal(store.read(),before);
 session.select(s.view.choices.find(c=>c.id.startsWith('WAIT')).id);
 s=await session.continue();assert.equal(s.pending,false);assert.equal(s.view.revision,2);assert.equal(s.passages.length,2);
});
test('prepared reconciliation is read-only, prioritizes exact commit, and rejects foreign or invalid time bindings',async()=>{
 const {store,gateway}=setup();
 const v=await gateway.readView(),c=v.choices.find(x=>x.row_id==='WAIT');
 const binding={command_id:'ORIGINAL',choice_id:c.choice_id,row_id:c.row_id,prepared_ms:c.prepared_ms,
   world_id:v.world_id,epoch_id:v.epoch_id,actor_id:v.actor_id,actor_visible_revision:v.actor_visible_revision};
 const before=store.read();assert.deepEqual(await gateway.reconcilePrepared(binding),{status:'pending'});assert.equal(store.read(),before);
 await act(gateway,'WAIT','ORIGINAL');const after=store.read();
 assert.equal((await gateway.reconcilePrepared(binding)).status,'committed');
 assert.deepEqual(await gateway.reconcilePrepared({...binding,command_id:'ABSENT'}),{status:'rejected'});
 await assert.rejects(()=>gateway.reconcilePrepared({...binding,command_id:'ABSENT',epoch_id:'E2'}),/foreign/);
 await assert.rejects(()=>gateway.reconcilePrepared({...binding,command_id:'ABSENT',prepared_ms:binding.prepared_ms+1}),/time/);
 assert.equal(store.read(),after);
});

test('lobby observation is location-scoped, committed once and independent of NPC work',async()=>{
 const a=setup(),b=setup();
 const original=a.store.read();assert.ok(!(await a.gateway.readView()).choices.some(c=>c.row_id==='LOOK'));
 assert.deepEqual(await a.gateway.submit({choice_id:'LOOK-0',command_id:'REMOTE'}),{status:'rejected'});assert.equal(a.store.read(),original);
 for(const [i,row] of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'].entries())await act(a.gateway,row,'MOVE-'+i);
 for(let i=0;i<4;i++)await act(b.gateway,'WAIT','WAIT-'+i);
 const frame=await a.gateway.readFrame(),before=a.store.read();
 assert.equal(frame.view.visible_facts.length,0);assert.ok(frame.view.choices.some(c=>c.row_id==='LOOK'));assert.equal(a.store.read(),before);
 const p=createM1aPlayerSession({gateway:a.gateway,newCommandId:()=> 'OBSERVE',renderPassage:novelPassage});
 let s=await p.refresh();p.select(s.view.choices.find(c=>c.id.startsWith('LOOK')).id);assert.equal(a.store.read(),before);s=await p.continue();
 assert.equal(s.pending,false);assert.equal(s.view.revision,6);assert.equal(s.journal.entries.length,2);assert.equal(s.journal.objective.status,'completed');
 assert.match(s.passages.at(-1).text,/Someone else is present/);assert.ok(!/FIX-W|earned_minor|FIX-AGREEMENT|reply/.test(s.passages.at(-1).text));
 const x=state(a.store),y=state(b.store);assert.equal(x.now_ms,y.now_ms);assert.deepEqual(x.npc,y.npc);assert.deepEqual(x.npc_clock,y.npc_clock);
 const f=await a.gateway.readFrame(),r=f.receipts.at(-1);assert.equal(r.observed_facts.length,1);assert.equal(r.observed_facts[0].as_of_ms,r.end_ms);assert.equal(r.visible_counterparty_response,null);
 const saved=a.store.read(),reopen=setup(a.store).gateway;
 assert.deepEqual((await reopen.submit({choice_id:'LOOK-5',command_id:'OBSERVE'})).receipt,r);assert.equal(a.store.read(),saved);
 const restored=await createM1aPlayerSession({gateway:reopen,newCommandId:()=> 'NEW',renderPassage:novelPassage}).refresh();assert.deepEqual(restored.passages,s.passages);
 await act(reopen,'RETURN','LEAVE');assert.ok(!(await reopen.readView()).choices.some(c=>c.row_id==='LOOK'));
});
test('forged observation content and source are rejected at recovery',async()=>{
 const {store,gateway}=setup();for(const [i,row] of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'].entries())await act(gateway,row,'MOVE-'+i);
 await act(gateway,'LOOK','LOOK-ONCE');const bytes=store.read();
 for(const change of [f=>{f.text='The NPC earns 1800 credits.'},f=>{f.source_id='OTHER'},f=>{f.as_of_ms--}]){
  const root=JSON.parse(bytes);change(root.receipts.at(-1).receipt.observed_facts[0]);
  assert.throws(()=>setup({read:()=>canonicalWorldJson(root),compareAndSwap:()=>{throw Error('must not write')}}),/fixture receipt causal mismatch/);
 }assert.equal(store.read(),bytes);
});
test('legacy lobby remains unchanged and cannot admit LOOK',async()=>{
 const store=createAtomicMemoryStore(),g=createM1aDemoGateway({store,fixture,routeCatalog});
 for(const [i,row] of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'].entries())await act(g,row,'MOVE-'+i);
 const before=store.read();assert.ok(!(await g.readView()).choices.some(c=>c.row_id==='LOOK'));
 assert.deepEqual(await g.submit({choice_id:'LOOK-5',command_id:'BAD'}),{status:'rejected'});assert.equal(store.read(),before);
});

test('greeting after observation preserves independent work and replays actual refusal',async()=>{
 const a=setup(),b=setup();for(const [i,row] of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'].entries())await act(a.gateway,row,'G-MOVE-'+i);
 assert.ok(!(await a.gateway.readView()).choices.some(c=>c.row_id==='GREET'));
 await act(a.gateway,'LOOK','G-LOOK');
 const before=a.store.read(),session=createM1aPlayerSession({gateway:a.gateway,newCommandId:()=> 'GREET-ONCE',renderPassage:novelPassage});
 let s=await session.refresh();session.select(s.view.choices.find(c=>c.id.startsWith('GREET')).id);assert.equal(a.store.read(),before);
 s=await session.continue();assert.equal(s.pending,false);assert.equal(s.journal.objective.status,'completed');assert.equal(s.journal.entries.length,2);assert.equal(s.map.current,'Building lobby');assert.equal(s.map.locations.length,3);assert.equal(s.map.routes.length,2);
 assert.match(s.passages.at(-1).text,/Not right now/);assert.ok(!/FIX-W|earned_minor|privacy/.test(s.passages.at(-1).text));
 for(let i=0;i<5;i++)await act(b.gateway,'WAIT','G-WAIT-'+i);
 assert.deepEqual(state(a.store).npc,state(b.store).npc);assert.deepEqual(state(a.store).npc_clock,state(b.store).npc_clock);
 const frame=await a.gateway.readFrame(),r=frame.receipts.at(-1);assert.equal(r.outcome,'refused');assert.equal(r.visible_counterparty_response.source_id,'LOBBY-PERSON');
 const bytes=a.store.read(),reopen=setup(a.store).gateway;
 assert.deepEqual((await reopen.submit({choice_id:'GREET-6',command_id:'GREET-ONCE'})).receipt,r);assert.equal(a.store.read(),bytes);
 const fake=JSON.parse(bytes);fake.receipts.at(-1).receipt.visible_counterparty_response.text='Hello.';
 assert.throws(()=>setup({read:()=>canonicalWorldJson(fake),compareAndSwap:()=>{throw Error('must not write')}}),/fixture receipt causal mismatch/);
 await act(reopen,'RETURN','G-LEAVE');assert.ok(!(await reopen.readView()).choices.some(c=>c.row_id==='GREET'));
 await act(reopen,'RESUME','G-LEAVE2');await act(reopen,'RESUME','G-LEAVE3');
 await act(reopen,'TRAVEL','G-BACK1');await act(reopen,'RESUME','G-BACK2');await act(reopen,'RESUME','G-BACK3');
 assert.ok(!(await reopen.readView()).choices.some(c=>c.row_id==='GREET'));await act(reopen,'LOOK','G-NEWLOOK');assert.ok((await reopen.readView()).choices.some(c=>c.row_id==='GREET_AGAIN'));
 const saved=a.store.read(),again=await createM1aPlayerSession({gateway:setup(a.store).gateway,newCommandId:()=> 'G-REOPEN',renderPassage:novelPassage}).refresh();assert.equal(again.map.current,'Building lobby');assert.deepEqual(again.journal,s.journal);assert.deepEqual(again.map.routes,s.map.routes);assert.equal(a.store.read(),saved);
});
test('actual deterministic NPC timeline can choose acknowledgement when not working',()=>{
 const {store}=setup();const w=state(store);let snapshot={npc:w.npc,cursor:w.npc_clock};const opening=w.now_ms;
 // Review-only policy demonstration using actual staged NPC timeline, not injected reply.
 let accepted=false;
 for(let i=0;i<5&&!accepted;i++){
  const start=snapshot.cursor.observed_ms; snapshot=stageNpcClockWindows(snapshot,{start_ms:start,end_ms:start+1800000});
  const last=snapshot.npc.decisions.at(-1);
  if(last&&last.at_ms>opening){const reply=resolveM1aGreeting(snapshot.npc,last.at_ms-5000,last.at_ms);assert.equal(reply.outcome,'completed');assert.equal(reply.response.text,'Hello.');accepted=true;}
 }
 assert.ok(accepted);
});

test('NPC recalls a greeting across departure and reopen using committed evidence only',async()=>{
 const {store,gateway}=setup();
 for(const [i,row] of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK','GREET','RETURN','RESUME','RESUME','TRAVEL','RESUME','RESUME'].entries())await act(gateway,row,'MEM-'+i);
 let v=await gateway.readView();assert.ok(!v.choices.some(c=>c.row_id.startsWith('GREET')));
 await act(gateway,'LOOK','LOOK-AGAIN');const before=store.read();
 const reopened=setup(store).gateway;v=await reopened.readView();
 assert.ok(v.choices.some(c=>c.row_id==='GREET_AGAIN'));assert.equal(store.read(),before);
 assert.ok(!/recipient_id|LOBBY-VISITOR|heard_action|FIX-W/.test(JSON.stringify(v)));
 const session=createM1aPlayerSession({gateway:reopened,newCommandId:()=> 'REPEAT',renderPassage:novelPassage});
 let s=await session.refresh();session.select(s.view.choices.find(c=>c.id.startsWith('GREET_AGAIN')).id);
 s=await session.continue();assert.match(s.passages.at(-1).text,/Hello again\. Not right now/);assert.equal(s.journal.entries.length,2);assert.equal(s.map.current,'Building lobby');assert.equal(s.map.routes.length,2);
 const frame=await reopened.readFrame(),r=frame.receipts.at(-1),bytes=store.read();
 assert.equal(r.source_row_id,'GREET_AGAIN');assert.equal(r.outcome,'refused');
 assert.deepEqual((await setup(store).gateway.submit({choice_id:'GREET_AGAIN-14',command_id:'REPEAT'})).receipt,r);
 assert.equal(store.read(),bytes);
 const fake=JSON.parse(bytes);fake.receipts.at(-1).receipt.visible_counterparty_response.text='Not right now, please.';
 assert.throws(()=>setup({read:()=>canonicalWorldJson(fake),compareAndSwap:()=>{throw Error('must not write')}}),/fixture receipt causal mismatch/);
});
test('failed greeting commit cannot create prior encounter memory',async()=>{
 const live=createAtomicMemoryStore();let fail=false;
 const store={read:()=>live.read(),compareAndSwap:(old,next)=>fail?false:live.compareAndSwap(old,next)};
 const {gateway}=setup(store);
 for(const [i,row] of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK'].entries())await act(gateway,row,'NO-MEM-'+i);
 const before=store.read();fail=true;
 assert.deepEqual(await gateway.submit({choice_id:'GREET-6',command_id:'FAILED'}),{status:'pending'});assert.equal(store.read(),before);
 assert.ok((await setup(store).gateway.readView()).choices.some(c=>c.row_id==='GREET'));
 assert.ok(!(await gateway.readView()).choices.some(c=>c.row_id==='GREET_AGAIN'));
});

test('obsolete prepared first greeting is rejected without writing after recall is available',async()=>{
 const {store,gateway}=setup();
 for(const [i,row] of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK','GREET'].entries())await act(gateway,row,'OLD-'+i);
 const v=await gateway.readView(),before=store.read();assert.ok(v.choices.some(c=>c.row_id==='GREET_AGAIN'));assert.ok(!v.choices.some(c=>c.row_id==='GREET'));
 assert.deepEqual(await gateway.submit({choice_id:'GREET-'+v.actor_visible_revision,command_id:'OLD-PREPARED'}),{status:'rejected'});assert.equal(store.read(),before);
 await act(gateway,'GREET_AGAIN','NEW-PREPARED');assert.equal((await gateway.readFrame()).receipts.length,8);
});

test('conversation request requires observation and greeting; busy NPC refuses without lost work',async()=>{
 const a=setup(),b=setup();for(const [i,row] of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK'].entries())await act(a.gateway,row,'T-MOVE-'+i);
 assert.ok(!(await a.gateway.readView()).choices.some(c=>c.row_id==='TALK'));
 await act(a.gateway,'GREET','T-GREET');const before=a.store.read();
 const session=createM1aPlayerSession({gateway:a.gateway,newCommandId:()=> 'TALK-ONCE',renderPassage:novelPassage});
 let s=await session.refresh();session.select(s.view.choices.find(c=>c.id.startsWith('TALK')).id);assert.equal(a.store.read(),before);
 s=await session.continue();assert.match(s.passages.at(-1).text,/cannot talk right now/);assert.equal(s.journal.entries.length,2);assert.match(s.view.choices.find(x=>x.id.startsWith('TALK-')).consequence,/Rapport \+1 if/);assert.match(s.view.choices.find(x=>x.id.startsWith('GREET_AGAIN-')).consequence,/Familiarity \+0/);
 for(let i=0;i<6;i++)await act(b.gateway,'WAIT','T-WAIT-'+i);
 assert.deepEqual(state(a.store).npc,state(b.store).npc);assert.deepEqual(state(a.store).npc_clock,state(b.store).npc_clock);
 const frame=await a.gateway.readFrame(),r=frame.receipts.at(-1),bytes=a.store.read();
 assert.equal(r.outcome,'refused');assert.equal(r.end_ms-r.start_ms,5000);assert.ok(!frame.view.choices.some(x=>x.row_id==='ASK_NAME'));assert.ok(!JSON.stringify(frame).includes('Mara'));
 assert.deepEqual((await setup(a.store).gateway.submit({choice_id:'TALK-7',command_id:'TALK-ONCE'})).receipt,r);assert.equal(a.store.read(),bytes);
 const fake=JSON.parse(bytes);fake.receipts.at(-1).receipt.outcome='completed';
 assert.throws(()=>setup({read:()=>canonicalWorldJson(fake),compareAndSwap:()=>{throw Error('must not write')}}),/fixture receipt causal mismatch/);
});
test('actual non-work clock window admits consent without overlapping work; alignment and replay agree',()=>{
 const {store}=setup(),world=state(store),opening=world.now_ms;let snapshot={npc:world.npc,cursor:world.npc_clock};
 const prior={world_id:world.world_id,epoch_id:world.epoch_id,recipient_id:'FIX-W',visitor:'LOBBY-VISITOR',heard_action:'greeting',acquired_ms:opening};
 let found=false;
 for(let i=0;i<5&&!found;i++){
  const start=snapshot.cursor.observed_ms;snapshot=stageNpcClockWindows(snapshot,{start_ms:start,end_ms:start+1800000});
  const last=snapshot.npc.decisions.at(-1);if(!last)continue;
  const end=last.at_ms,request=end-7000,window=conversationWindow(opening,request);
  assert.equal(window.end,end);assert.equal(window.begin,end-5000);
  const resolved=replayM1aConversation(snapshot.npc,request,end,prior);
  assert.equal(resolved.outcome,'completed');assert.deepEqual(resolved.occupied,{start_ms:end-5000,end_ms:end});
  assert.ok(!snapshot.npc.allocations.some(x=>x.start_ms<end&&window.begin<x.end_ms));
  assert.deepEqual(resolved,resolveM1aConversation(snapshot.npc,request,end,prior,false));found=true;
 }
 assert.ok(found);
});

test('actual gateway admits a short conversation in a free window and recovers the exact commit',async()=>{
 const live=createAtomicMemoryStore();let fail=false;
 const store={read:()=>live.read(),compareAndSwap:(old,next)=>fail?false:live.compareAndSwap(old,next)};
 const {gateway}=setup(store);
 for(const [i,row] of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK','GREET'].entries())await act(gateway,row,'ACCEPT-'+i);
 let expected=null;
 for(let i=0;i<360;i++){
  const w=state(store),next=stageNpcClockWindows({npc:w.npc,cursor:w.npc_clock},{start_ms:w.now_ms,end_ms:w.now_ms+5000});
  if(!next.npc.allocations.some(x=>x.start_ms<w.now_ms+5000&&w.now_ms<x.end_ms)){expected=next;break;}
  await act(gateway,'WAIT','UNTIL-FREE-'+i);
 }
 assert.ok(expected,'expected a naturally available NPC interval');
 const v=await gateway.readView(),c=v.choices.find(x=>x.row_id==='TALK');assert.ok(c);
 assert.match(c.preview.warning_text,/Rapport \+1 if/);
 const command={choice_id:c.choice_id,command_id:'ACCEPTED-TALK'},before=store.read();
 fail=true;assert.deepEqual(await gateway.submit(command),{status:'pending'});assert.equal(store.read(),before);
 assert.match((await gateway.readView()).choices.find(x=>x.row_id==='TALK').preview.warning_text,/Rapport \+1 if/);
 fail=false;const r=await gateway.submit(command);assert.equal(r.status,'committed');assert.equal(r.receipt.outcome,'completed');
 assert.match(r.receipt.visible_counterparty_response.text,/I have a moment/);
 const after=state(store);assert.deepEqual(after.npc,expected.npc);assert.deepEqual(after.npc_clock,expected.cursor);
 assert.ok(!after.npc.allocations.some(x=>x.start_ms<r.receipt.end_ms&&r.receipt.start_ms<x.end_ms));
 const bytes=store.read(),reopened=setup(store).gateway;
 assert.deepEqual(await reopened.submit(command),r);assert.equal(store.read(),bytes);
 const session=await createM1aPlayerSession({gateway:reopened,newCommandId:()=> 'AFTER-TALK',renderPassage:novelPassage}).refresh();
 assert.match(session.passages.at(-1).text,/brief conversation/);assert.equal(session.journal.entries.length,2);assert.equal(session.map.current,'Building lobby');assert.equal(session.map.routes.length,2);assert.equal(session.view.activity.accepted_conversations,1);
 assert.match(session.view.choices.find(x=>x.id.startsWith('TALK-')).consequence,/Rapport \+0/);assert.ok(!/recipient_id|last_rapport_evidence|FIX-W/.test(JSON.stringify(session)));
 const frame=await reopened.readFrame();const projection=frame.receipts.filter(x=>['GREET','GREET_AGAIN','TALK'].includes(x.source_row_id)).reduce(advanceB2Relationship,openB2Relationship(after.npc));assert.equal(projection.familiarity,1);assert.equal(projection.rapport,1);assert.equal(projection.last_rapport_evidence,r.receipt.receipt_id);assert.equal(store.read(),bytes);
 const nameView=await reopened.readView();assert.ok(!JSON.stringify(nameView).includes('Mara'));assert.ok(nameView.choices.some(x=>x.row_id==='ASK_NAME'));
 const w=state(store),end=conversationWindow(w.npc.opening_ms,w.now_ms).end;
 assert.equal(resolveB2Name(w.npc,w.now_ms,end,projection,true).outcome,'refused');
 assert.throws(()=>resolveB2Name(w.npc,w.now_ms,end,{...projection,epoch_id:'OTHER'},false),/invalid name disclosure authority/);
 let free=false;for(let i=0;i<360;i++){
  const x=state(store),next=stageNpcClockWindows({npc:x.npc,cursor:x.npc_clock},{start_ms:x.now_ms,end_ms:x.now_ms+5000});
  if(!next.npc.allocations.some(a=>a.start_ms<x.now_ms+5000&&x.now_ms<a.end_ms)){free=true;break;}
  await act(reopened,'WAIT','NAME-WAIT-'+i);
 }
 assert.ok(free);const request=(await reopened.readView()).choices.find(x=>x.row_id==='ASK_NAME'),priorBytes=store.read();
 fail=true;assert.deepEqual(await reopened.submit({choice_id:request.choice_id,command_id:'NAME'}),{status:'pending'});assert.equal(store.read(),priorBytes);assert.ok(!(await reopened.readView()).visible_facts.length);
 fail=false;const named=await reopened.submit({choice_id:request.choice_id,command_id:'NAME'});assert.equal(named.receipt.outcome,'completed');assert.equal(named.receipt.visible_counterparty_response.text,'My name is Mara.');
 const nameBytes=store.read(),restored=setup(store).gateway,known=await restored.readView();assert.equal(known.visible_facts[0].text,'My name is Mara.');assert.equal(known.visible_facts[0].certainty,'reported');assert.ok(!known.choices.some(x=>x.row_id==='ASK_NAME'));assert.ok(known.choices.some(x=>x.row_id==='ASK_CONTACT'));
 assert.deepEqual(await restored.submit({choice_id:request.choice_id,command_id:'NAME'}),named);assert.equal(store.read(),nameBytes);
 const reopenedSession=await createM1aPlayerSession({gateway:restored,newCommandId:()=> 'AFTER-NAME',renderPassage:novelPassage}).refresh();assert.match(reopenedSession.passages.at(-1).text,/My name is Mara/);assert.equal(reopenedSession.map.current,'Building lobby');assert.deepEqual(reopenedSession.contacts,[]);
 const fakeName=JSON.parse(nameBytes);fakeName.receipts.at(-1).receipt.visible_counterparty_response.text='My name is Someone Else.';assert.throws(()=>setup({read:()=>canonicalWorldJson(fakeName),compareAndSwap:()=>{throw Error('must not write')}}),/fixture receipt causal mismatch/);
 const cw=state(store),contactEnd=conversationWindow(cw.npc.opening_ms,cw.now_ms).end;
 assert.equal(resolveB2Contact(cw.npc,cw.now_ms,contactEnd,projection,known.visible_facts[0],true).outcome,'refused');
 assert.throws(()=>resolveB2Contact(cw.npc,cw.now_ms,contactEnd,projection,null,false),/invalid contact consent authority/);
 // A later accepted conversation cannot invalidate an earlier valid name disclosure.
 const newerRapport={...projection,rapport:projection.rapport+1,last_rapport_ms:cw.now_ms+86400000};
 const later=cw.now_ms+86400000+5000;
 assert.equal(resolveB2Contact(cw.npc,later,conversationWindow(cw.npc.opening_ms,later).end,newerRapport,known.visible_facts[0],false).outcome,'completed');
 let contactFree=false;for(let i=0;i<360;i++){
  const x=state(store),next=stageNpcClockWindows({npc:x.npc,cursor:x.npc_clock},{start_ms:x.now_ms,end_ms:x.now_ms+5000});
  if(!next.npc.allocations.some(a=>a.start_ms<x.now_ms+5000&&x.now_ms<a.end_ms)){contactFree=true;break;}
  await act(restored,'WAIT','CONTACT-WAIT-'+i);
 }
 assert.ok(contactFree);const contact=(await restored.readView()).choices.find(x=>x.row_id==='ASK_CONTACT'),contactBytes=store.read();
 const requestHost=createM1aPlayerSession({gateway:restored,newCommandId:()=> 'CONTACT-STAGE'});const requestModel=await requestHost.refresh();
 const prepared=contactAction(requestModel);assert.equal(prepared.id,contact.choice_id);assert.match(prepared.consequence,/decline/);
 assert.equal(stageContactAction(requestHost,'ASK_CONTACT-999'),null);
 assert.equal(contactAction({...requestModel,pending:true}),null);assert.equal(contactAction({...requestModel,busy:true}),null);
 assert.equal(contactAction({...requestModel,view:{...requestModel.view,choices:[...requestModel.view.choices,prepared]}}),null);
 assert.equal(stageContactAction(requestHost,prepared.id).selected,prepared.id);assert.equal(store.read(),contactBytes);assert.deepEqual(requestHost.state().contacts,[]);
 fail=true;assert.deepEqual(await restored.submit({choice_id:contact.choice_id,command_id:'CONTACT'}),{status:'pending'});assert.equal(store.read(),contactBytes);
 assert.ok(!(await restored.readView()).visible_facts.some(f=>f.fact_id.startsWith('FIX-CONTACT-')));
 fail=false;const grant=await restored.submit({choice_id:contact.choice_id,command_id:'CONTACT'});assert.equal(grant.receipt.outcome,'completed');
 const grantedBytes=store.read(),again=setup(store).gateway;
 const contactSession=await createM1aPlayerSession({gateway:again,newCommandId:()=> 'AFTER-CONTACT',renderPassage:novelPassage}).refresh();
 assert.deepEqual(contactSession.contacts,[{id:'LOBBY-PERSON',name:'Mara',status:'permission_granted'}]);assert.equal(contactSession.whisper.choices.length,2);assert.equal(contactSession.whisper.history.length,0);assert.ok(!contactSession.view.choices.some(c=>c.id.startsWith('MSG_')));assert.equal(contactSession.map.current,'Building lobby');
 assert.deepEqual(await again.submit({choice_id:contact.choice_id,command_id:'CONTACT'}),grant);assert.equal(store.read(),grantedBytes);
 const fakeGrant=JSON.parse(grantedBytes);fakeGrant.receipts.at(-1).receipt.visible_counterparty_response.text='Here is my real phone number.';assert.throws(()=>setup({read:()=>canonicalWorldJson(fakeGrant),compareAndSwap:()=>{throw Error('must not write')}}),/fixture receipt causal mismatch/);
 const staleSending=createM1aPlayerSession({gateway:again,newCommandId:()=> 'WHISPER-STALE',renderPassage:novelPassage});
 const staleModel=await staleSending.refresh(),staleMessage=staleModel.whisper.choices[0];
 const sending=createM1aPlayerSession({gateway:again,newCommandId:()=> 'WHISPER-1',renderPassage:novelPassage});
 let sendModel=await sending.refresh();const message=sendModel.whisper.choices[0];sending.select(message.id);assert.equal(sending.state().selected,null);assert.equal(store.read(),grantedBytes);
 fail=true;sendModel=await sending.send(message.id);assert.ok(sendModel.pending);assert.equal(store.read(),grantedBytes);assert.equal(sendModel.whisper.history.length,0);assert.equal(sendModel.view.activity.messages_sent,0);
 fail=false;sendModel=await sending.refresh();assert.equal(sendModel.pending,false);assert.equal(sendModel.whisper.history.length,1);assert.equal(sendModel.view.activity.messages_sent,1);assert.equal(sendModel.whisper.history[0].text,message.label);assert.equal(sendModel.whisper.choices.length,1);
 const sentBytes=store.read(),staleResult=await staleSending.send(staleMessage.id);
 assert.match(staleResult.notice,/message is no longer available/);assert.equal(staleResult.pending,false);assert.equal(staleResult.selected,null);
 assert.deepEqual(staleResult.whisper,sendModel.whisper);assert.equal(store.read(),sentBytes);
 const sentFrame=await again.readFrame(),sent=sentFrame.receipts.at(-1);assert.equal(sent.visible_counterparty_response,null);assert.equal(sent.end_ms-sent.start_ms,5000);
 assert.deepEqual((await again.submit({choice_id:message.id,command_id:'WHISPER-1'})).receipt,sent);assert.equal(store.read(),sentBytes);
 assert.deepEqual(await again.submit({choice_id:sent.source_row_id+'-'+sentFrame.view.actor_visible_revision,command_id:'WHISPER-DUPLICATE'}),{status:'rejected'});assert.equal(store.read(),sentBytes);
 const reopenedWhisper=await createM1aPlayerSession({gateway:setup(store).gateway,newCommandId:()=> 'REOPEN-WHISPER'}).refresh();assert.deepEqual(reopenedWhisper.whisper,sendModel.whisper);assert.deepEqual(reopenedWhisper.view.activity,sendModel.view.activity);
 await act(again,'RETURN','CONTACT-LEAVE');assert.ok(!(await again.readView()).choices.some(x=>x.row_id==='END_CONTACT'));
 await act(again,'RESUME','CONTACT-LEAVE2');await act(again,'RESUME','CONTACT-LEAVE3');
 const withdrawalHost=createM1aPlayerSession({gateway:again,newCommandId:()=> 'CONTACT-END'});const withdrawalModel=await withdrawalHost.refresh(),withdrawalBytes=store.read();
 const withdraw=contactAction(withdrawalModel);assert.ok(withdraw.id.startsWith('END_CONTACT-'));assert.match(withdraw.consequence,/Withdraw/);
 assert.equal(stageContactAction(withdrawalHost,withdraw.id).selected,withdraw.id);assert.equal(store.read(),withdrawalBytes);
 assert.equal(withdrawalHost.state().contacts.length,1);
 const resolvedWithdrawal=await withdrawalHost.continue();assert.deepEqual(resolvedWithdrawal.contacts,[]);assert.equal(resolvedWithdrawal.whisper.history.length,1);assert.equal(contactAction(resolvedWithdrawal),null);
 const withdrawal=(await again.readFrame()).receipts.at(-1);assert.equal(withdrawal.visible_counterparty_response,null);
 const revokedBytes=store.read(),revoked=setup(store).gateway,revokedSession=await createM1aPlayerSession({gateway:revoked,newCommandId:()=> 'AFTER-END',renderPassage:novelPassage}).refresh();
 assert.deepEqual(revokedSession.contacts,[]);assert.equal(revokedSession.whisper.active,false);assert.equal(revokedSession.whisper.history.length,1);assert.deepEqual(revokedSession.whisper.choices,[]);assert.deepEqual(await revoked.submit({choice_id:'MSG_HELLO-'+(await revoked.readView()).actor_visible_revision,command_id:'AFTER-REVOKE'}),{status:'rejected'});assert.equal(revokedSession.map.current,'Upper-floor landing');
 assert.equal((await revoked.readView()).visible_facts.length,1);assert.deepEqual(await revoked.submit({choice_id:contact.choice_id,command_id:'CONTACT'}),grant);
 assert.equal(store.read(),revokedBytes);assert.equal((await revoked.readView()).visible_facts.length,1);
});

test('one balance practice interval and twelve waits advance the same NPC timeline',async()=>{
 const a=setup(),b=setup();
 const initial=state(a.store);const committed=await act(a.gateway,'TRAIN_BALANCE','PRACTICE');
 assert.equal(committed.receipt.end_ms-committed.receipt.start_ms,60000);assert.deepEqual(committed.receipt.own_effects,[]);
 for(let i=0;i<12;i++)await act(b.gateway,'WAIT','PRACTICE-WAIT-'+i);
 const x=state(a.store),y=state(b.store);assert.equal(x.now_ms,initial.now_ms+60000);assert.deepEqual(x.npc,y.npc);assert.deepEqual(x.npc_clock,y.npc_clock);assert.deepEqual(x.player,y.player);
 const bytes=a.store.read(),forged=JSON.parse(bytes);forged.receipts[0].receipt.start_ms+=1;
 assert.throws(()=>setup({read:()=>canonicalWorldJson(forged),compareAndSwap:()=>assert.fail('must not write')}));
 assert.equal(a.store.read(),bytes);
});
test('failed practice CAS and exact retry never duplicate elapsed time',async()=>{
 const memory=createAtomicMemoryStore();let fail=false;
 const store={read:()=>memory.read(),compareAndSwap:(old,next)=>fail?false:memory.compareAndSwap(old,next)};
 const {gateway}=setup(store),session=createM1aPlayerSession({gateway,newCommandId:()=> 'TRAIN-RETRY',renderPassage:novelPassage});
 let s=await session.refresh(),before=store.read();session.select(s.view.choices.find(c=>c.id.startsWith('TRAIN_BALANCE-')).id);
 fail=true;s=await session.continue();assert.equal(s.pending,true);assert.equal(store.read(),before);assert.equal(s.view.activity.balance_sessions,0);
 fail=false;s=await session.refresh();assert.equal(s.pending,false);assert.equal(s.view.activity.balance_sessions,1);assert.equal(s.view.activity.elapsed_ms,60000);assert.equal(s.passages.length,1);
 const bytes=store.read(),again=await createM1aPlayerSession({gateway:setup(store).gateway,newCommandId:()=> 'TRAIN-REOPEN'}).refresh();assert.deepEqual(again.view.activity,s.view.activity);assert.equal(store.read(),bytes);
});

test('controlled practice cannot be inserted into historical receipts before foundation',async()=>{
 const {gateway,store}=setup();await act(gateway,'TRAIN_BALANCE','BASIC');
 const bytes=store.read(),bad=JSON.parse(bytes),item=bad.receipts[0];
 item.choice_id='TRAIN_CONTROL-0';item.receipt.source_choice_id=item.choice_id;item.receipt.source_row_id='TRAIN_CONTROL';
 assert.throws(()=>setup({read:()=>canonicalWorldJson(bad),compareAndSwap:()=>assert.fail('must not write')}),/fixture training not authorized/);
 assert.equal(store.read(),bytes);
});
