import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
function setup(wrap=g=>g){
 const memory=createAtomicMemoryStore();let fail=false,n=0;
 const store={read:()=>memory.read(),compareAndSwap:(a,b)=>{if(fail){fail=false;return false}return memory.compareAndSwap(a,b)}};
 const gateway=createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED});
 const session=createM1aPlayerSession({gateway:wrap(gateway),newCommandId:()=> 'WARN-'+(++n)});
 return {store,gateway,session,fail:()=>{fail=true}};
}
function choose(p,row){const c=p.state().view.choices.find(c=>c.id.startsWith(row+'-'));assert.ok(c);return p.select(c.id)}
async function act(p,row){choose(p,row);return p.continue()}
async function lobby(p){for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK'])await act(p,row)}
test('real greeting and conversation warnings appear only for selected action; selection and cancel never write',async()=>{
 const {session:p,store}=setup();await p.refresh();await lobby(p);
 const before=store.read();assert.deepEqual(p.state().selectedWarnings,[]);
 assert.deepEqual(choose(p,'GREET').selectedWarnings,['A reply is not guaranteed.','Familiarity +1 if the person replies; +0 if no reply. This is recognition, not friendship.']);
 assert.deepEqual(choose(p,'WAIT').selectedWarnings,[]);
 assert.deepEqual(p.cancel().selectedWarnings,[]);assert.equal(store.read(),before);
 await act(p,'GREET');const saved=store.read();
 assert.deepEqual(choose(p,'TALK').selectedWarnings,['The person may decline. Time passes even if the conversation is refused.','Rapport +1 if the conversation is accepted; +0 if refused or unsuccessful.']);
 assert.equal(store.read(),saved);
 assert.deepEqual((await p.continue()).selectedWarnings,[]);
});
test('validated preview text and warnings are deduplicated, never leak to unrelated selection',async()=>{
 const {session:p,store}=setup(g=>({...g,readFrame:async()=>{const f=await g.readFrame();const c=f.view.choices.find(c=>c.row_id==='WAIT');c.warnings=['Notice A','Notice B'];c.preview.warning_text='Notice A';return f}}));
 await p.refresh();const before=store.read();
 assert.deepEqual(choose(p,'WAIT').selectedWarnings,['Notice A','Notice B']);
 assert.deepEqual(choose(p,'TRAVEL').selectedWarnings,[]);
 assert.deepEqual(p.cancel().selectedWarnings,[]);assert.equal(store.read(),before);
});
test('failed CAS hides selected warning while pending; recovery commits once and clears it',async()=>{
 const {session:p,store,fail}=setup();await p.refresh();await lobby(p);choose(p,'GREET');
 const before=store.read();fail();const pending=await p.continue();assert.equal(pending.pending,true);
 assert.deepEqual(pending.selectedWarnings,[]);assert.equal(store.read(),before);
 const resolved=await p.refresh();assert.equal(resolved.pending,false);assert.deepEqual(resolved.selectedWarnings,[]);
 assert.equal(resolved.view.revision,7);
});
