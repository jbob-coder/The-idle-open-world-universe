import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway} from '../tools/m1a_demo_gateway.mjs';
import {createM1aPlayerSession} from '../tools/m1a_player_session.mjs';
import {createAtomicMemoryStore} from '../tools/world_persistence_reference.mjs';
import {projectB2Journal} from './b2_journal.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
test('real gateway exploration journal is optional, completes only on arrival and reopens identically',async()=>{
 const store=createAtomicMemoryStore(),gateway=createM1aDemoGateway({store,fixture,routeCatalog,npcPolicy:()=> 'refuse'});
 let n=0;const make=()=>createM1aPlayerSession({gateway,newCommandId:()=> 'JOURNAL-'+(++n),projectJournal:projectB2Journal});
 const session=make();let m=await session.refresh();
 assert.equal(m.journal.status,'available');assert.match(m.journal.instruction,/landing/i);
 const step=async row=>{const before=store.read();const picked=session.select(m.view.choices.find(c=>c.id.startsWith(row+'-')).id);assert.equal(store.read(),before);assert.deepEqual(picked.journal,m.journal);m=await session.continue();};
 await step('WAIT');assert.equal(m.journal.status,'available');
 await step('TRAVEL');assert.equal(m.journal.status,'available');
 await step('RESUME');assert.equal(m.view.location,'Upper-floor landing');assert.equal(m.journal.status,'available');
 await step('TRAVEL');await step('RESUME');assert.equal(m.journal.status,'available');await step('RESUME');
 assert.equal(m.view.location,'Building lobby');assert.deepEqual(m.journal,{title:'Explore the building lobby',status:'completed',decision:'Resume the journey',outcome:'You reach the building lobby.'});
 const completed=m.journal;await step('WAIT');assert.deepEqual(m.journal,completed);
 const bytes=store.read(),reopen=await make().refresh();assert.deepEqual(reopen.journal,completed);assert.equal(store.read(),bytes);
 assert.doesNotMatch(JSON.stringify(completed),/FIX-REST|earned_minor|reward|deadline/i);
});
test('no eligible movement gives unavailable rather than invented instructions',()=>{
 const v={world_id:'M1A-FIX',actor_id:'FIX-P',epoch_id:'E',actor_visible_revision:0,choices:[{row_id:'WAIT',label:'Wait'}]};
 assert.deepEqual(projectB2Journal(v,[]),{title:'Explore the building lobby',status:'unavailable',instruction:null});
 assert.equal(projectB2Journal({...v,actor_id:'OTHER'},[]),null);
 assert.equal(projectB2Journal({...v,actor_visible_revision:1},[]),null);
});
test('foreign epoch or malformed receipt cannot complete the suggestion',()=>{
 const v={world_id:'M1A-FIX',actor_id:'FIX-P',epoch_id:'E',actor_visible_revision:1,choices:[]};
 const receipt={world_id:v.world_id,actor_id:v.actor_id,epoch_id:'OTHER',content_version:'m1a-demo-v1',resulting_public_head:{actor_visible_revision:1},source_row_id:'RESUME',source_choice_id:'RESUME-0',outcome:'completed',own_effects:[{kind:'arrival',location_label:'Building lobby'}]};
 assert.equal(projectB2Journal(v,[{receipt_bytes:JSON.stringify(receipt)}]),null);
 assert.equal(projectB2Journal(v,[{receipt_bytes:'{'}]),null);
});
