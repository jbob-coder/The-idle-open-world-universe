// Actual age-free Clock/session review. No production save, native UI or new authority.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {stageNpcClockWindows} from './m1a_npc_clock_windows.mjs';
import {conversationWindow} from './m1a_conversation.mjs';
import {novelPassage} from '../mobile/b2_novel.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
test('actual dialogue preview and committed outcome agree; no private totals, duplicate reward or lost feedback',async()=>{
 const memory=createAtomicMemoryStore();let fail=false,failRead=false,n=0;
 const store={read:()=>memory.read(),compareAndSwap:(a,b)=>fail?false:memory.compareAndSwap(a,b)};
 const opts={store,fixture:read('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog:read('../data/world/local_route_design.json'),npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'REL-FEEDBACK'};
 let gateway=createM1aDemoGateway(opts);
 const make=()=>createM1aPlayerSession({gateway:{...gateway,readFrame:async()=>{if(failRead){failRead=false;throw Error('disposable refresh failure');}return gateway.readFrame();}},newCommandId:()=> 'REL-'+(++n),expectedEpoch:opts.expectedEpoch,renderPassage:novelPassage});
 let session=make();
 const act=async row=>{const v=await gateway.readView(),c=v.choices.find(x=>x.row_id===row);assert.ok(c,row);const before=store.read();await session.refresh();session.select(c.choice_id);assert.equal(store.read(),before);const after=await session.continue();assert.equal(after.view.revision,v.actor_visible_revision+1);return after;};
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK','GREET'])await act(row);
 let m=session.state();assert.match(m.passages.at(-1).text,/Familiarity \+1 \(recognition, not friendship\)\.$/);
 assert.match(m.view.choices.find(c=>c.id.startsWith('TALK-')).consequence,/Rapport \+1 if/);
 m=await act('TALK');assert.match(m.passages.at(-1).text,/Rapport \+0\.$/);
 assert.equal((await gateway.readFrame()).receipts.at(-1).outcome,'refused');
 assert.ok(!m.view.choices.some(c=>c.id.startsWith('ASK_NAME-')));
 // Return home and use actual rest intervals to reach the next free NPC window efficiently.
 for(const row of ['RETURN','RESUME','RESUME','RETURN','RESUME'])await act(row);
 for(let i=0;i<6;i++)await act('REST_HOME');
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK'])await act(row);
 async function free(){
  for(let i=0;i<360;i++){
   const w=JSON.parse(store.read()).world,{begin,end}=conversationWindow(w.npc.opening_ms,w.now_ms),next=stageNpcClockWindows({npc:w.npc,cursor:w.npc_clock},{start_ms:w.now_ms,end_ms:end});
   if(!next.npc.allocations.some(a=>a.start_ms<end&&begin<a.end_ms))return;
   await act('WAIT');
  }throw Error('no actual free interval');
 }
 await free();m=await session.refresh();const c=m.view.choices.find(c=>c.id.startsWith('TALK-'));assert.match(c.consequence,/Rapport \+1 if/);const before=store.read(),passages=m.passages.length;
 session.select(c.id);fail=true;m=await session.continue();assert.equal(m.pending,true);assert.equal(store.read(),before);assert.equal(m.passages.length,passages);
 fail=false;m=await session.refresh();assert.equal(m.pending,false);assert.match(m.passages.at(-1).text,/Rapport \+1\.$/);assert.equal((await gateway.readFrame()).receipts.at(-1).outcome,'completed');assert.ok(m.view.choices.some(c=>c.id.startsWith('ASK_NAME-')));
 const bytes=store.read(),committed=m.passages;gateway=createM1aDemoGateway(opts);session=make();m=await session.refresh();assert.deepEqual(m.passages,committed);assert.equal(store.read(),bytes);
 assert.match(m.view.choices.find(c=>c.id.startsWith('TALK-')).consequence,/Rapport \+0/);
 await free();m=await session.refresh();session.select(m.view.choices.find(c=>c.id.startsWith('TALK-')).id);
 failRead=true;m=await session.continue();assert.equal(m.view,null);assert.match(m.passages.at(-1).text,/Rapport \+0\.$/);assert.equal((await gateway.readFrame()).receipts.at(-1).outcome,'completed');
 const after=store.read(),shown=m.passages;m=await session.refresh();assert.deepEqual(m.passages,shown);assert.equal(store.read(),after);
 assert.equal(m.passages.filter(p=>/Rapport \+1\.$/.test(p.text)).length,1);
 assert.ok(!/recipient_id|last_rapport_evidence|FIX-W|LOBBY-VISITOR/.test(JSON.stringify(m)));
});
