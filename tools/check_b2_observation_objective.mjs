import test from 'node:test';
import {projectDayframe} from '../mobile/dayframe.mjs';
import {toTick} from './world_calendar.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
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

test('calendar follows committed time and objective survives remembered greeting and reopen',async()=>{
 const a=setup(),p=a.host();let s=await p.refresh();
 const stamp=v=>{const c=projectDayframe(v);assert.ok(c);const [year,month,day]=c.date.split('-').map(Number),[hour,minute,second]=c.time.split(':').map(Number);return toTick({year,month,day,hour,minute,second,millisecond:0})};
 const start=stamp(s.view);
 await lobby(p);s=p.state();assert.equal(stamp(s.view),start+15000);
 const before=a.store.read(),calendar=projectDayframe(s.view);
 p.select(s.view.choices.find(c=>c.id.startsWith('LOOK-')).id);
 assert.deepEqual(projectDayframe(p.state().view),calendar);assert.equal(a.store.read(),before);
 s=await p.continue();const done=s.journal.observationObjective;
 assert.equal(done.status,'completed');assert.equal(stamp(s.view),start+20000);
 s=await act(p,'GREET');assert.equal(stamp(s.view),start+25000);
 for(const row of ['RETURN','RESUME','RESUME','TRAVEL','RESUME','RESUME','LOOK','GREET_AGAIN'])s=await act(p,row);
 assert.deepEqual(s.journal.observationObjective,done);assert.equal(stamp(s.view),start+53000);
 const bytes=a.store.read(),reopened=await a.host().refresh();
 assert.deepEqual(projectDayframe(reopened.view),projectDayframe(s.view));assert.deepEqual(reopened.journal,s.journal);assert.equal(a.store.read(),bytes);
 assert.equal(projectDayframe(s.view).appointments,'not_connected');
});
