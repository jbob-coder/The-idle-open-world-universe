// Independent characterization of #260, not a production adapter.
// The real gateway still writes v1. A tagged suffix is a synthetic test oracle.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from '../tools/world_persistence_reference.mjs';
import {createNarrativePlayerFlow} from '../tools/narrative_player_flow.mjs';
import {projectB2Exploration} from '../tools/b2_chronicle.mjs';
import {projectB2PracticeHistory} from '../tools/b2_practice_history.mjs';
import {projectB2Contacts} from '../tools/b2_contacts.mjs';
import {projectB2Whisper} from '../tools/b2_whisper.mjs';
import {projectB2ObservationObjective} from '../tools/b2_observation_objective.mjs';
import {planNarrativeActivation,validateNarrativeCheckpoint,resolveBoundNarrative,LEGACY_RECEIPT_VERSION,NEXT_RECEIPT_VERSION} from './narrative_version_binding.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const clone=x=>JSON.parse(JSON.stringify(x));
async function history(){
 const store=createAtomicMemoryStore(),gateway=createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED});
 let n=0;
 const flow=createNarrativePlayerFlow({gateway,newCommandId:()=> 'PROJ-'+(++n)});
 await flow.refresh();
 async function act(row){
  const c=flow.state().view.choices.find(c=>c.row_id===row);assert.ok(c,row);
  flow.select(c.choice_id);assert.equal((await flow.continueSelection()).status,'committed');await flow.refresh();
 }
 await act('TRAIN_BALANCE');
 const prefix=JSON.parse(store.read()),planned=planNarrativeActivation(prefix,null);
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK','GREET'])await act(row);
 const before=store.read(),actual=JSON.parse(before),state=flow.state(),mixed={...clone(actual),format:planned.format,narrative_activation_revision:planned.narrative_activation_revision};
 for(const item of mixed.receipts.slice(prefix.revision))item.receipt.content_version=NEXT_RECEIPT_VERSION;
 validateNarrativeCheckpoint(mixed);
 const segments=state.segments.map((s,i)=>i<prefix.revision?s:{...s,content_version:NEXT_RECEIPT_VERSION,receipt_bytes:JSON.stringify(mixed.receipts[i].receipt)});
 return {store,before,gateway,state,prefix,mixed,segments};
}
function projections(view,segments){
 const exploration=projectB2Exploration(view,segments),contacts=projectB2Contacts(view,exploration);
 return {exploration,practice:projectB2PracticeHistory(view,segments,exploration),contacts,
  whisper:projectB2Whisper(view,segments,contacts),objective:projectB2ObservationObjective(view,segments,exploration,true)};
}
// Test-only oracle: equivalent action semantics, validated complete version chain.
// Never use this transformation for persistence, narrative rendering, or causal audit.
function legacySemanticCopies(root,segments){
 validateNarrativeCheckpoint(root);
 assert.equal(root.receipts.length,segments.length);
 return segments.map((s,i)=>{
  const r=JSON.parse(s.receipt_bytes);
  assert.deepEqual(r,root.receipts[i].receipt);
  assert.equal(s.content_version,r.content_version);
  return {...s,content_version:LEGACY_RECEIPT_VERSION,receipt_bytes:JSON.stringify({...r,content_version:LEGACY_RECEIPT_VERSION})};
 });
}
test('current domain projections fail closed on a structurally valid mixed-version history',async()=>{
 const {state,segments,store,before}=await history();
 const old=projections(state.view,state.segments);
 assert.equal(old.exploration.map.current,'Building lobby');
 assert.equal(old.practice.sessions,1);
 assert.deepEqual(old.contacts,[]);
 assert.equal(old.whisper.active,false);
 assert.equal(old.objective.status,'completed');
 assert.deepEqual(projections(state.view,segments),{exploration:null,practice:null,contacts:null,whisper:null,objective:null});
 assert.equal(store.read(),before);
});
test('copy-only same-semantics oracle preserves all five domain projections and original versioned narration',async()=>{
 const {state,mixed,segments,store,before,prefix}=await history(),original=JSON.stringify(segments),checkpoint=JSON.stringify(mixed);
 const copies=legacySemanticCopies(mixed,segments);
 assert.deepEqual(projections(state.view,copies),projections(state.view,state.segments));
 assert.equal(JSON.stringify(segments),original);assert.equal(JSON.stringify(mixed),checkpoint);
 assert.equal(store.read(),before);
 assert.deepEqual(mixed.receipts.slice(0,prefix.revision),prefix.receipts);
 assert.equal(resolveBoundNarrative(segments[0]).version,'b2-novel-v1');
 assert.equal(resolveBoundNarrative(segments.at(-1)).version,'b2-novel-v2');
});
test('oracle refuses unknown versions, downgrade, mismatched receipt evidence and segment version',async()=>{
 const {mixed,segments,prefix,store,before}=await history();
 for(const version of [LEGACY_RECEIPT_VERSION,'future-v3']){
  const bad=clone(mixed);bad.receipts[prefix.revision].receipt.content_version=version;
  assert.throws(()=>legacySemanticCopies(bad,segments));
 }
 const bad=clone(segments);bad[prefix.revision].content_version=LEGACY_RECEIPT_VERSION;
 assert.throws(()=>legacySemanticCopies(mixed,bad));
 const edited=clone(segments),r=JSON.parse(edited.at(-1).receipt_bytes);r.visible_event_ids.push('FABRICATED');
 edited.at(-1).receipt_bytes=JSON.stringify(r);
 assert.throws(()=>legacySemanticCopies(mixed,edited));assert.equal(store.read(),before);
});
test('current actor controller refuses mixed history before rendering or publishing partial state',async()=>{
 const {gateway,mixed,store,before}=await history();
 const frame=await gateway.readFrame();
 const flow=createNarrativePlayerFlow({gateway:{...gateway,readFrame:async()=>({...frame,receipts:mixed.receipts.map(x=>x.receipt)})},newCommandId:()=>assert.fail('read must not issue command')});
 await assert.rejects(()=>flow.refresh(),/invalid committed history chain/);
 assert.equal(flow.state().view,null);assert.deepEqual(flow.state().segments,[]);assert.equal(store.read(),before);
});
