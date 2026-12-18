import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {chronicleAction,stageChronicleAction} from '../mobile/chronicle_actions.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
function setup(clock=true){
 const memory=createAtomicMemoryStore();let fail=false,n=0;
 const store={read:()=>memory.read(),compareAndSwap:(a,b)=>{if(fail){fail=false;return false}return memory.compareAndSwap(a,b)}};
 const bind=()=>createM1aDemoGateway({store,fixture,routeCatalog,...(clock?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{})});
 const host=()=>createM1aPlayerSession({gateway:bind(),newCommandId:()=> 'Q-CMD-'+(++n),clockObjectives:clock});
 return {store,host,fail:()=>{fail=true}};
}
async function act(p,row){const choice=p.state().view.choices.find(c=>c.id.startsWith(row+'-'));assert.ok(choice);p.select(choice.id);return p.continue();}
async function lobby(p){for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await act(p,row);}
test('actual clock objective offered by arrival, selection read-only, LOOK completes once and reopens',async()=>{
 const a=setup(),p=a.host();let s=await p.refresh();assert.equal(s.journal.observationObjective,null);
 await lobby(p);s=p.state();assert.equal(s.journal.observationObjective.status,'available');
 assert.equal(s.journal.observationObjective.deadline,null);
 const before=a.store.read();p.select(s.view.choices.find(c=>c.id.startsWith('LOOK-')).id);
 assert.equal(a.store.read(),before);assert.equal(p.state().journal.observationObjective.status,'available');
 s=await p.continue();const done=s.journal.observationObjective;
 assert.equal(done.status,'completed');assert.ok(done.evidence_id);
 await act(p,'LOOK');assert.deepEqual(p.state().journal.observationObjective,done);
 const saved=a.store.read();assert.deepEqual((await a.host().refresh()).journal.observationObjective,done);assert.equal(a.store.read(),saved);
});
test('departure preserves optional objective; failed CAS cannot complete it',async()=>{
 const a=setup(),p=a.host();await p.refresh();await lobby(p);
 await act(p,'RETURN');assert.equal(p.state().journal.observationObjective.status,'available');
 assert.equal(p.state().journal.observationObjective.instruction,'Return to the lobby when you are ready.');
 await act(p,'RESUME');await act(p,'RESUME');await act(p,'TRAVEL');await act(p,'RESUME');await act(p,'RESUME');
 const before=a.store.read();a.fail();const s=await act(p,'LOOK');
 assert.equal(s.pending,true);assert.equal(s.journal.observationObjective.status,'available');assert.equal(a.store.read(),before);
 assert.equal((await p.refresh()).journal.observationObjective.status,'completed');
});
test('legacy preview never receives clock objective',async()=>{
 const a=setup(false),p=a.host();await p.refresh();await lobby(p);
 assert.equal(Object.hasOwn(p.state().journal,'observationObjective'),false);
});


test('Chronicle stages real exploration and observation choices without advancing time or modifying the save',async()=>{
 const a=setup(),p=a.host();let s=await p.refresh();
 let choice=chronicleAction(s,'exploration');assert.ok(choice);
 let bytes=a.store.read();const revision=s.view.revision;
 s=stageChronicleAction(p,'exploration',choice.id);
 assert.equal(s.selected,choice.id);assert.equal(s.view.revision,revision);assert.equal(a.store.read(),bytes);
 await p.continue();assert.equal(stageChronicleAction(p,'exploration',choice.id),null);
 for(const row of ['RESUME','TRAVEL','RESUME','RESUME'])await act(p,row);
 s=p.state();assert.equal(chronicleAction(s,'exploration'),null);
 choice=chronicleAction(s,'observation');assert.ok(choice);bytes=a.store.read();
 assert.equal(stageChronicleAction(p,'observation',choice.id).selected,choice.id);assert.equal(a.store.read(),bytes);
 s=await p.continue();assert.equal(s.journal.observationObjective.status,'completed');assert.equal(chronicleAction(s,'observation'),null);
 assert.equal(stageChronicleAction(p,'observation',choice.id),null);
});
test('Chronicle rejects stale, unavailable, ambiguous, busy and pending objective actions',async()=>{
 const a=setup(),p=a.host();await p.refresh();await lobby(p);const s=p.state(),choice=chronicleAction(s,'observation');
 assert.ok(choice);const bytes=a.store.read();
 for(const state of [{...s,busy:true},{...s,pending:true},{...s,view:{...s.view,revision:s.view.revision+1}},{...s,view:{...s.view,choices:[...s.view.choices,choice]}},{...s,journal:null}]){
  assert.equal(chronicleAction(state,'observation'),null);
 }
 assert.equal(stageChronicleAction(p,'observation','LOOK-999'),null);assert.equal(a.store.read(),bytes);
 await act(p,'RETURN');assert.match(chronicleAction(p.state(),'observation').id,/^RESUME-/);assert.equal(stageChronicleAction(p,'observation',choice.id),null);
});

test('Chronicle guides a deferred observation objective from apartment to lobby through real admitted actions',async()=>{
 const a=setup(),p=a.host();await p.refresh();await lobby(p);
 for(const row of ['RETURN','RESUME','RESUME','RETURN','RESUME'])await act(p,row);
 assert.equal(p.state().view.location,'Apartment B2');
 const expected=['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK'];
 for(const row of expected){
  const before=p.state(),bytes=a.store.read(),choice=chronicleAction(before,'observation');
  assert.ok(choice);assert.ok(choice.id.startsWith(row+'-'));
  const staged=stageChronicleAction(p,'observation',choice.id);
  assert.equal(staged.selected,choice.id);assert.equal(staged.view.revision,before.view.revision);assert.equal(a.store.read(),bytes);
  const after=await p.continue();assert.equal(after.view.revision,before.view.revision+1);
 }
 const done=p.state().journal.observationObjective;
 assert.equal(done.status,'completed');assert.equal(chronicleAction(p.state(),'observation'),null);
 const bytes=a.store.read();assert.deepEqual((await a.host().refresh()).journal.observationObjective,done);assert.equal(a.store.read(),bytes);
});
