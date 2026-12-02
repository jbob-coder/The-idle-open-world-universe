// Review-only real mixed gateway. No production activation or save writes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from '../tools/world_persistence_reference.mjs';
import {createM1aPlayerSession} from '../tools/m1a_player_session.mjs';
import {stageNpcClockWindows} from '../tools/m1a_npc_clock_windows.mjs';
import {planNarrativeActivation,resolveBoundNarrative} from './narrative_version_binding.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const root=store=>JSON.parse(store.read());
function setup(){
 const store=createAtomicMemoryStore();
 const bind=(narrativeVersionReview=false)=>createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,narrativeVersionReview});
 let g=bind(),n=0;
 const id=()=> 'MIX-STALE-'+(++n);
 const act=async row=>{
  const v=await g.readView(),c=v.choices.find(x=>x.row_id===row);assert.ok(c,row);
  const result=await g.submit({choice_id:c.choice_id,command_id:id()});assert.equal(result.status,'committed');return result.receipt;
 };
 const activate=()=>{
  const before=store.read(),next=planNarrativeActivation(JSON.parse(before),null);
  assert.equal(store.compareAndSwap(before,canonicalWorldJson(next)),true);g=bind(true);return g;
 };
 const make=()=>createM1aPlayerSession({gateway:g,newCommandId:id,renderPassage:s=>resolveBoundNarrative(s).text});
 return {store,act,activate,make,gateway:()=>g};
}
const choice=(s,row)=>s.view.choices.find(x=>x.id.startsWith(row+'-'));
for(const mode of ['continue','move','refresh'])test('actual v2 stale '+mode+' never commits a substitute action',async()=>{
 const {store,act,activate,make}=setup();await act('WAIT');const prefix=root(store).receipts;
 activate();const session=make();let s=await session.refresh();const travel=choice(s,'TRAVEL');
 assert.ok(travel);const initial=store.read();
 if(mode!=='move')session.select(travel.id);
 assert.equal(store.read(),initial);
 const wait=await act('WAIT');assert.equal(wait.content_version,'m1a-demo-v2');
 const after=store.read();
 s=mode==='continue'?await session.continue():mode==='move'?await session.move(travel.id):await session.refresh();
 assert.match(s.notice,/no longer available/);
 assert.equal(s.selected,null);assert.equal(s.pending,false);assert.equal(s.view.location,'Apartment B2');
 assert.equal(s.passages.length,2);assert.equal(store.read(),after);
 assert.deepEqual(root(store).receipts.slice(0,1),prefix);
 assert.equal(s.view.activity.actions,2);assert.ok(s.view.practice);
 s=await session.continue();assert.equal(store.read(),after);
 const next=choice(s,'TRAVEL');assert.notEqual(next.id,travel.id);session.select(next.id);
 s=await session.continue();assert.equal(s.notice,null);assert.equal(s.view.location,'In transit');
 assert.equal(s.passages.length,3);assert.equal(root(store).receipts.at(-1).receipt.content_version,'m1a-demo-v2');
});
test('actual v2 stale outgoing message after consent does not send a duplicate or substitute',async()=>{
 const {store,act,activate,make,gateway}=setup();
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK','GREET'])await act(row);
 async function free(){
  for(let i=0;i<360;i++){
   const w=root(store).world,next=stageNpcClockWindows({npc:w.npc,cursor:w.npc_clock},{start_ms:w.now_ms,end_ms:w.now_ms+5000});
   if(!next.npc.allocations.some(a=>a.start_ms<w.now_ms+5000&&w.now_ms<a.end_ms))return;
   await act('WAIT');
  }
  assert.fail('fixture did not provide a free window');
 }
 await free();assert.equal((await act('TALK')).outcome,'completed');
 await free();assert.equal((await act('ASK_NAME')).outcome,'completed');
 await free();assert.equal((await act('ASK_CONTACT')).outcome,'completed');
 const prefix=root(store).receipts;activate();
 const stale=make(),other=make();let s=await stale.refresh(),t=await other.refresh();
 const old=s.whisper.choices[0];assert.ok(old);
 t=await other.send(old.id);assert.equal(t.whisper.history.length,1);
 const after=store.read();s=await stale.send(old.id);
 assert.match(s.notice,/message is no longer available/);assert.equal(s.selected,null);assert.equal(s.pending,false);
 assert.deepEqual(s.whisper,t.whisper);assert.equal(s.view.activity.messages_sent,1);assert.equal(store.read(),after);
 assert.deepEqual(root(store).receipts.slice(0,prefix.length),prefix);
 const remaining=s.whisper.choices[0];assert.ok(remaining);assert.notEqual(remaining.id,old.id);
 s=await stale.send(remaining.id);assert.equal(s.notice,null);assert.equal(s.whisper.history.length,2);
 assert.ok(s.whisper.history.every(x=>x.status==='sent_no_delivery_record'));
 const r=root(store).receipts.at(-1).receipt,bytes=store.read();assert.equal(r.content_version,'m1a-demo-v2');
 assert.deepEqual((await gateway().submit({choice_id:r.source_choice_id,command_id:r.command_id})).receipt,r);
 assert.equal(store.read(),bytes);assert.deepEqual(await make().refresh(),s);
});
