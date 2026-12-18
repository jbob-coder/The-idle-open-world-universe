import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway} from './m1a_demo_gateway.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {projectB2Chronicle} from './b2_chronicle.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
function setup(opts={}){
 const store=createAtomicMemoryStore(),gateway=createM1aDemoGateway({store,fixture,routeCatalog,...opts});
 let n=0;const make=()=>createM1aPlayerSession({gateway,newCommandId:()=> 'CHRONICLE-'+(++n)});
 return {store,gateway,make,session:make()};
}
async function act(session,row){
 const choice=session.state().view.choices.find(c=>c.id.startsWith(row+'-'));
 assert.ok(choice);session.select(choice.id);return session.continue();
}
test('Chronicle is read-only; waiting or selecting does not complete exploration',async()=>{
 const {session,store}=setup();const initial=await session.refresh(),before=store.read();
 assert.equal(initial.journal.objective.status,'available');
 assert.equal(initial.journal.objective.deadline,null);assert.deepEqual(initial.journal.entries,[]);
 session.select(initial.view.choices[0].id);
 assert.deepEqual(session.state().journal,initial.journal);assert.equal(store.read(),before);
 await act(session,'WAIT');assert.deepEqual(session.state().journal.entries,[]);
 assert.equal(session.state().journal.objective.status,'available');
 assert.equal(session.state().journal.questAvailability,'not_connected');
});
test('actual arrival records both milestones and survives reopen without duplicate effects',async()=>{
 const {session,store,make}=setup();await session.refresh();
 await act(session,'TRAVEL');assert.equal(session.state().journal.entries.length,0);
 let s=await act(session,'RESUME');assert.equal(s.journal.entries.length,1);
 assert.match(s.journal.entries[0].outcome,/Upper-floor landing/);
 await act(session,'TRAVEL');await act(session,'RESUME');s=await act(session,'RESUME');
 assert.equal(s.journal.objective.status,'completed');assert.equal(s.journal.entries.length,2);
 assert.match(s.journal.entries[1].outcome,/Building lobby/);
 assert.equal(s.journal.objective.instruction,null);assert.equal(s.journal.objective.deadline,null);
 const bytes=store.read(),reopened=await make().refresh();
 assert.deepEqual(reopened.journal,s.journal);assert.equal(store.read(),bytes);
 assert.ok(!/FIX-W|earned_minor|receipt_bytes|RCPT-/.test(JSON.stringify(reopened.journal)));
 await act(session,'WAIT');assert.equal(session.state().journal.entries.length,2);
});
test('blocked movement does not fabricate an initiation path',async()=>{
 const {session}=setup({canTraverse:()=>false});const s=await session.refresh();
 assert.equal(s.journal.objective.status,'unavailable');assert.equal(s.journal.objective.instruction,null);
 assert.ok(s.view.choices.some(c=>c.id.startsWith('WAIT')));
});
test('reject inconsistent scope, receipt chain and forged WAIT arrival',async()=>{
 const {gateway}=setup();let v=await gateway.readView();
 assert.equal(projectB2Chronicle({...v,actor_id:'OTHER'},[]),null);
 const choice=v.choices.find(c=>c.row_id==='WAIT');
 await gateway.submit({choice_id:choice.choice_id,command_id:'BAD-1'});
 const frame=await gateway.readFrame(),r=frame.receipts[0];
 assert.equal(projectB2Chronicle(frame.view,[]),null);
 const fake={...r,own_effects:[{kind:'arrival',location_label:'Upper-floor landing'}]};
 assert.equal(projectB2Chronicle(frame.view,[{receipt_bytes:JSON.stringify(fake)}]),null);
 assert.equal(projectB2Chronicle({...frame.view,location:{anchor_id:'LOC-0003'}},[{receipt_bytes:JSON.stringify(r)}]),null);
});

test('first-visit milestones survive backtracking, repeat exploration and reopening',async()=>{
 const {session,store,make}=setup();await session.refresh();
 for(const row of ['TRAVEL','RESUME','RETURN','RESUME','TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await act(session,row);
 const initial=session.state().journal;assert.equal(initial.objective.status,'completed');assert.equal(initial.entries.length,2);
 for(const row of ['RETURN','RESUME','RESUME','RETURN','RESUME'])await act(session,row);
 assert.equal(session.state().view.location,'Apartment B2');assert.deepEqual(session.state().journal,initial);
 const bytes=store.read(),reopened=await make().refresh();assert.deepEqual(reopened.journal,initial);assert.equal(store.read(),bytes);
});
