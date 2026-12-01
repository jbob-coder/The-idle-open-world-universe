import test from 'node:test';
import {openingGuide} from '../mobile/opening_guide.mjs';
import {chronicleAction,stageChronicleAction} from '../mobile/chronicle_actions.mjs';
import {novelPassage} from '../mobile/b2_novel.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {projectB2Exploration} from './b2_chronicle.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
function setup(options={}){
 const store=createAtomicMemoryStore(),gateway=createM1aDemoGateway({store,fixture,routeCatalog,...options});let n=0;
 const make=()=>createM1aPlayerSession({gateway,newCommandId:()=> 'MAP-'+(++n)});
 return {store,gateway,make,session:make()};
}
async function act(session,row){const c=session.state().view.choices.find(x=>x.id.startsWith(row+'-'));assert.ok(c);session.select(c.id);return session.continue();}
test('only actual arrivals reveal map locations and traversed routes; selection never writes',async()=>{
 const {session,store}=setup();let s=await session.refresh(),bytes=store.read();
 assert.deepEqual(s.map.locations.map(p=>p.label),['Apartment B2']);assert.deepEqual(s.map.routes,[]);
 session.select(s.view.choices.find(c=>c.id.startsWith('TRAVEL-')).id);
 assert.deepEqual(session.state().map,s.map);assert.equal(store.read(),bytes);
 s=await session.continue();assert.equal(s.map.current,'In transit');assert.equal(s.map.remaining_mm,3000);
 assert.deepEqual(s.map.locations.map(p=>p.label),['Apartment B2']);assert.equal(s.map.locations[0].current,false);assert.deepEqual(s.map.routes,[]);
 s=await act(session,'RESUME');assert.deepEqual(s.map.locations.map(p=>p.label),['Apartment B2','Upper-floor landing']);
 assert.deepEqual(s.map.routes,[{id:'RTE-0001',from:'LOC-0001',to:'LOC-0002'}]);assert.equal(s.map.locations[1].current,true);
 assert.ok(!JSON.stringify(s.map.locations).includes('Building lobby'));
});
for(const clock of [false,true])test('visited routes survive return and reopen: '+clock,async()=>{
 const {session,store,make}=setup(clock?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{});
 await session.refresh();for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','RETURN','RESUME','RESUME','RETURN','RESUME'])await act(session,row);
 const s=session.state(),bytes=store.read();assert.equal(s.map.current,'Apartment B2');assert.equal(s.map.locations.length,3);assert.equal(s.map.routes.length,2);
 assert.equal(s.map.locations.filter(p=>p.current).length,1);assert.equal(s.journal.objective.status,'completed');
 const again=await make().refresh();assert.deepEqual(again.map,s.map);assert.equal(store.read(),bytes);
 assert.ok(!/FIX-W|earned_minor|receipt_bytes|npc_clock|RCPT-/.test(JSON.stringify(s.map)));
});
test('blocked movement and inconsistent frame fail closed',async()=>{
 const {session,gateway}=setup({canTraverse:()=>false});const s=await session.refresh();assert.deepEqual(s.map.movement,[]);
 const v=await gateway.readView();assert.equal(projectB2Exploration({...v,actor_id:'OTHER'},[]),null);
 assert.equal(projectB2Exploration({...v,location:{anchor_id:'LOC-0001',label:'Forged'}},[]),null);
 assert.equal(projectB2Exploration({...v,actor_visible_revision:1},[]),null);
});

test('clock lobby observation preserves discovered map and completed tutorial through return and reopen',async()=>{
 const store=createAtomicMemoryStore(),gateway=createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED});
 let n=0;const make=()=>createM1aPlayerSession({gateway,newCommandId:()=> 'TOUR-'+(++n),renderPassage:novelPassage});
 let session=make(),s=await session.refresh();assert.ok(openingGuide(s.view,s.journal));
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])s=await act(session,row);
 const map=s.map,journal=s.journal,before=store.read();
 const look=s.view.choices.find(c=>c.id.startsWith('LOOK-'));assert.ok(look);
 session.select(look.id);assert.equal(store.read(),before);
 s=await session.continue();assert.deepEqual(s.map,map);assert.deepEqual(s.journal,journal);
 assert.match(s.passages.at(-1).text,/Someone else is present in the shared lobby/);
 for(const row of ['RETURN','RESUME','RESUME','RETURN','RESUME'])s=await act(session,row);
 assert.equal(s.map.current,'Apartment B2');assert.equal(s.map.routes.length,2);assert.equal(s.map.locations.length,3);
 assert.equal(s.journal.objective.status,'completed');assert.equal(openingGuide(s.view,s.journal),null);
 const bytes=store.read(),reopened=await make().refresh();assert.deepEqual(reopened.map,s.map);assert.deepEqual(reopened.journal,s.journal);
 assert.deepEqual(reopened.passages,s.passages);assert.equal(openingGuide(reopened.view,reopened.journal),null);assert.equal(store.read(),bytes);
 assert.ok(!/FIX-W|earned_minor|npc_clock|receipt_bytes/.test(JSON.stringify(reopened)));
});

test('live activity counters follow committed walking, waiting and observation; reopen is read only',async()=>{
 const {session,store,make}=setup({npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED});
 let s=await session.refresh(),before=store.read();
 const zero={actions:0,elapsed_ms:0,movement_ms:0,walked_mm:0,wait_ms:0,other_ms:0,arrivals:0,observations:0,accepted_conversations:0,messages_sent:0,balance_practice_ms:0,balance_sessions:0,balance_foundation_sessions:0,balance_control_sessions:0,control_spacing_remaining_ms:0};
 assert.deepEqual(s.view.activity,zero);
 session.select(s.view.choices.find(c=>c.id.startsWith('TRAVEL-')).id);assert.deepEqual(session.state().view.activity,zero);assert.equal(store.read(),before);
 s=await session.continue();assert.equal(s.view.activity.movement_ms,3000);assert.equal(s.view.activity.walked_mm,3000);assert.equal(s.view.activity.arrivals,0);
 s=await act(session,'WAIT');assert.equal(s.view.activity.wait_ms,5000);
 for(const row of ['RESUME','TRAVEL','RESUME','RESUME','LOOK'])s=await act(session,row);
 assert.deepEqual(s.view.activity,{...zero,actions:7,elapsed_ms:25000,movement_ms:15000,walked_mm:15000,wait_ms:5000,other_ms:5000,arrivals:2,observations:1});
 for(const row of ['RETURN','RESUME','RESUME','RETURN','RESUME'])s=await act(session,row);
 assert.equal(s.view.activity.arrivals,4);assert.equal(s.view.activity.movement_ms,30000);assert.equal(s.view.activity.walked_mm,30000);assert.equal(s.view.activity.elapsed_ms,40000);
 const expected=s.view.activity,bytes=store.read();const reopened=await make().refresh();assert.deepEqual(reopened.view.activity,expected);assert.equal(store.read(),bytes);
 assert.equal(expected.elapsed_ms,expected.movement_ms+expected.wait_ms+expected.other_ms);
 assert.ok(!/FIX-W|receipt_bytes|earned_minor/.test(JSON.stringify(expected)));
});

for(const clock of [false,true])test('lobby objective never recommends resuming a backward leg: '+clock,async()=>{
 const {session,store,make}=setup(clock?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{});
 let s=await session.refresh();
 s=await act(session,'TRAVEL');
 assert.equal(s.journal.objective.status,'available');
 assert.match(s.journal.objective.instruction,/Upper-floor landing/);
 s=await act(session,'RESUME');
 assert.match(s.journal.objective.instruction,/Building lobby/);
 s=await act(session,'RETURN');
 assert.equal(s.map.current,'In transit');
 assert.ok(s.map.movement.some(label=>label.includes('Apartment B2')));
 assert.equal(s.journal.objective.status,'unavailable');assert.equal(s.journal.objective.instruction,null);
 assert.equal(openingGuide(s.view,s.journal).action,null);
 const blockedBytes=store.read(),backward=s.view.choices.find(c=>c.id.startsWith('RESUME-'));
 assert.ok(backward);assert.equal(chronicleAction(s,'exploration'),null);
 assert.equal(stageChronicleAction(session,'exploration',backward.id),null);
 assert.equal(store.read(),blockedBytes);assert.equal(session.state().selected,s.selected);
 const before=store.read(),reopened=await make().refresh();
 assert.deepEqual(reopened.journal,s.journal);assert.deepEqual(reopened.map,s.map);
 assert.deepEqual(reopened.view.activity,s.view.activity);assert.equal(store.read(),before);
 s=await act(session,'RESUME');assert.equal(s.map.current,'Apartment B2');
 assert.equal(s.journal.objective.status,'available');assert.match(s.journal.objective.instruction,/Upper-floor landing/);
 const forward=chronicleAction(s,'exploration'),stagedBytes=store.read();assert.ok(forward);
 assert.equal(stageChronicleAction(session,'exploration',forward.id).selected,forward.id);assert.equal(store.read(),stagedBytes);
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])s=await act(session,row);
 assert.equal(s.journal.objective.status,'completed');
 assert.equal(openingGuide(s.view,s.journal),null);
});

test('balance practice is a real apartment-only action; no reward or duplicate progress',async()=>{
 const {session,store,make,gateway}=setup({npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED});
 const legacy=setup();assert.ok(!(await legacy.gateway.readView()).choices.some(c=>c.row_id==='TRAIN_BALANCE'));
 let s=await session.refresh(),before=store.read(),choice=s.view.choices.find(c=>c.id.startsWith('TRAIN_BALANCE-'));assert.ok(choice);assert.match(choice.consequence,/One minute/);
 const map=s.map,journal=s.journal;session.select(choice.id);assert.equal(store.read(),before);assert.equal(session.state().view.activity.balance_sessions,0);
 s=await session.continue();assert.equal(s.view.activity.balance_sessions,1);assert.equal(s.view.activity.balance_practice_ms,60000);assert.equal(s.view.activity.elapsed_ms,60000);assert.equal(s.view.activity.other_ms,60000);
 assert.deepEqual(s.map,map);assert.deepEqual(s.journal,journal);assert.deepEqual(s.view.ownStatus,{});
 const frame=await gateway.readFrame(),receipt=frame.receipts[0];assert.deepEqual(receipt.own_effects,[]);assert.match(novelPassage({receipt_bytes:JSON.stringify(receipt),text:'fallback'}),/practising balance/);
 const bytes=store.read();assert.deepEqual((await make().refresh()).view.activity,s.view.activity);assert.equal(store.read(),bytes);
 assert.equal((await gateway.submit({choice_id:choice.id,command_id:receipt.command_id})).status,'committed');assert.equal(store.read(),bytes);
 s=await act(session,'TRAVEL');assert.ok(!s.view.choices.some(c=>c.id.startsWith('TRAIN_BALANCE-')));
 const transitBytes=store.read();assert.deepEqual(await gateway.submit({choice_id:'TRAIN_BALANCE-'+s.view.revision,command_id:'INVALID-TRAIN'}),{status:'rejected'});assert.equal(store.read(),transitBytes);
 s=await act(session,'RESUME');assert.ok(!s.view.choices.some(c=>c.id.startsWith('TRAIN_BALANCE-')));
 for(const row of ['RETURN','RESUME'])s=await act(session,row);assert.equal(s.view.location,'Apartment B2');
 s=await act(session,'TRAIN_BALANCE');assert.equal(s.view.activity.balance_sessions,2);assert.equal(s.view.activity.balance_practice_ms,120000);assert.equal(s.view.activity.walked_mm,12000);assert.equal(s.view.activity.arrivals,2);assert.equal(s.view.activity.movement_ms,12000);assert.equal(s.view.activity.elapsed_ms,132000);
 const after=await gateway.readFrame(),segments=after.receipts.map(r=>({receipt_bytes:JSON.stringify(r)}));
 const forged=JSON.parse(segments[0].receipt_bytes);forged.end_ms-=1000;segments[0].receipt_bytes=JSON.stringify(forged);assert.equal(projectB2Exploration(after.view,segments),null);
});

test('distance evidence reconciles each interruption and last committed remainder; never guesses direct arrivals',()=>{
 const scope={world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P'};
 const receipt=(i,row,effect,outcome)=>({receipt_bytes:JSON.stringify({...scope,content_version:'m1a-demo-v1',resulting_public_head:{actor_visible_revision:i+1},receipt_id:'DIST-'+i,start_ms:i*3000,end_ms:(i+1)*3000,source_row_id:row,source_choice_id:row+'-'+i,outcome,own_effects:[effect]})});
 const progress=(n,r)=>({kind:'travel_progress',traversed_mm:n,remaining_mm:r});
 const first=receipt(0,'TRAVEL',progress(3000,6000),'interrupted');
 const second=receipt(1,'RESUME',progress(3000,3000),'interrupted');
 const arrival=receipt(2,'RESUME',{kind:'arrival',location_label:'Upper-floor landing'},'completed');
 const view=(n,location)=>({...scope,actor_visible_revision:n,now_ms:n*3000,choices:[],location});
 const transit=(n,r)=>({route_id:'RTE-0001',traversed_mm:n,remaining_mm:r});
 const atLanding={anchor_id:'LOC-0002',label:'Upper-floor landing'};
 assert.equal(projectB2Exploration(view(1,transit(3000,6000)),[first]).activity.walked_mm,3000);
 assert.equal(projectB2Exploration(view(2,transit(6000,3000)),[first,second]).activity.walked_mm,6000);
 assert.equal(projectB2Exploration(view(3,atLanding),[first,second,arrival]).activity.walked_mm,9000);
 assert.equal(projectB2Exploration(view(2,transit(6000,3000)),[first,receipt(1,'RESUME',progress(3000,4000),'interrupted')]),null);
 assert.equal(projectB2Exploration(view(1,transit(4000,6000)),[first]),null);
 assert.equal(projectB2Exploration(view(1,transit(3000,5000)),[first]),null);
 assert.equal(projectB2Exploration(view(1,atLanding),[receipt(0,'TRAVEL',{kind:'arrival',location_label:'Upper-floor landing'},'completed')]).activity.walked_mm,null);
});

test('foundation milestone unlocks controlled practice without awarding an attribute',async()=>{
 const {session,store,make,gateway}=setup({npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED});let s=await session.refresh();
 const control=()=>s.view.choices.find(c=>c.id.startsWith('TRAIN_CONTROL-'));
 const opening=store.read();assert.equal(control(),undefined);
 assert.deepEqual(await gateway.submit({choice_id:'TRAIN_CONTROL-0',command_id:'EARLY-CONTROL'}),{status:'rejected'});assert.equal(store.read(),opening);
 for(let i=1;i<=3;i++){s=await act(session,'TRAIN_BALANCE');assert.equal(s.view.activity.balance_foundation_sessions,i);assert.equal(!!control(),i===3);}
 s=await act(session,'TRAIN_BALANCE');assert.equal(s.view.activity.balance_foundation_sessions,3);assert.equal(s.view.activity.balance_sessions,4);
 const before=store.read();session.select(control().id);assert.equal(store.read(),before);assert.equal(session.state().view.activity.balance_control_sessions,0);
 s=await session.continue();assert.equal(s.view.activity.balance_control_sessions,1);assert.equal(s.view.activity.balance_sessions,5);assert.equal(s.view.activity.balance_practice_ms,300000);assert.equal(s.view.activity.elapsed_ms,300000);assert.deepEqual(s.view.ownStatus,{});
 const frame=await gateway.readFrame(),r=frame.receipts.at(-1);assert.equal(r.source_row_id,'TRAIN_CONTROL');assert.match(novelPassage({receipt_bytes:JSON.stringify(r),text:'fallback'}),/controlled weight shifts/);
 const bytes=store.read(),again=await make().refresh();assert.deepEqual(again.view.activity,s.view.activity);assert.equal(store.read(),bytes);
 assert.deepEqual((await gateway.submit({choice_id:r.source_choice_id,command_id:r.command_id})).receipt,r);assert.equal(store.read(),bytes);
 s=await act(session,'TRAVEL');assert.equal(control(),undefined);s=await act(session,'RESUME');assert.equal(control(),undefined);
 for(const row of ['RETURN','RESUME'])s=await act(session,row);assert.equal(control(),undefined);assert.equal(s.view.activity.walked_mm,12000);assert.equal(s.view.activity.control_spacing_remaining_ms,48000);
 s=await act(session,'WAIT_MINUTE');assert.ok(control());assert.equal(s.view.activity.control_spacing_remaining_ms,0);
});

test('controlled practice spacing follows committed time and exact boundary, not wall clock',async()=>{
 const {session,store,make,gateway}=setup({npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED});let s=await session.refresh();
 for(let i=0;i<3;i++)s=await act(session,'TRAIN_BALANCE');
 s=await act(session,'TRAIN_CONTROL');assert.equal(s.view.activity.control_spacing_remaining_ms,60000);
 const bytes=store.read();assert.deepEqual(await gateway.submit({choice_id:'TRAIN_CONTROL-'+s.view.revision,command_id:'TOO-SOON'}),{status:'rejected'});assert.equal(store.read(),bytes);
 assert.equal((await make().refresh()).view.activity.control_spacing_remaining_ms,60000);assert.equal(store.read(),bytes);
 for(let i=0;i<11;i++)s=await act(session,'WAIT');
 assert.equal(s.view.activity.control_spacing_remaining_ms,5000);assert.ok(!s.view.choices.some(c=>c.id.startsWith('TRAIN_CONTROL-')));
 s=await act(session,'WAIT');assert.equal(s.view.activity.control_spacing_remaining_ms,0);assert.ok(s.view.choices.some(c=>c.id.startsWith('TRAIN_CONTROL-')));
 s=await act(session,'TRAIN_CONTROL');assert.equal(s.view.activity.balance_control_sessions,2);assert.equal(s.view.activity.control_spacing_remaining_ms,60000);
 const frame=await gateway.readFrame(),last=frame.receipts.at(-1);const after=store.read();
 assert.equal((await gateway.submit({choice_id:last.source_choice_id,command_id:last.command_id})).status,'committed');assert.equal(store.read(),after);
});
