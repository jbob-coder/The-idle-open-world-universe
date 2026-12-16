import {freshNaturalValues} from './natural_attributes_v10.mjs';
import {resolveNatural15CharismaRole,replayNatural15CharismaRole} from './m1a_conversation.mjs';
// Opt-in disposable review only. Run: node --test tools/check_m1a_work_role_review.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolveM1aWorkRole,replayM1aWorkRole,resolveM1aConversation} from './m1a_conversation.mjs';
import {validateM1aScopedReceipt} from './narrative_player_flow.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
import {projectB2Exploration} from './b2_chronicle.mjs';
import {projectB2DailyActivity} from './b2_daily_activity_candidate.mjs';
import {resolveNovelPassage} from '../mobile/b2_novel.mjs';
import {catalogRows} from '../mobile/scoped_action_catalog.mjs';
const epoch='ROLE-TEST';
const n={world_id:'M1A-FIX',epoch_id:epoch,actor_id:'FIX-W',opening_ms:100000,location_id:'LOC-0003',condition:{life_status:'living'},goals:['preserve_privacy'],allocations:[],agreement:{id:'FIX-AGREEMENT',status:'accepted_active',worker_id:'FIX-W',worksite_id:'LOC-0003',task_id:'FIX-TASK-MAINTENANCE',accepted_event_id:'FIX-H-AGREE'},knowledge:[{recipient_id:'FIX-W',scope:'self_record',basis_event_id:'FIX-H-AGREE',claim:'own accepted agreement FIX-AGREEMENT at LOC-0003'}],history:[{id:'FIX-H-AGREE',kind:'work_agreement_accepted',agreement_id:'FIX-AGREEMENT'}]};
const prior={world_id:n.world_id,epoch_id:epoch,recipient_id:n.actor_id,visitor:'LOBBY-VISITOR',heard_action:'greeting',acquired_ms:100000};
const row='ASK_WORK_ROLE',version='m1a-work-role-review-v1';
test('work role reuses consent and actual self-record, not private information',()=>{
 const a=resolveM1aWorkRole(n,105000,110000,prior,false),b=resolveM1aWorkRole(n,105000,110000,prior,true);
 assert.equal(a.outcome,'completed');assert.equal(a.response.text,'I do maintenance work in this building.');
 assert.deepEqual(a.occupied,{start_ms:105000,end_ms:110000});
 assert.equal(b.outcome,'refused');assert.equal(b.occupied,null);
 for(const npc of [{...n,knowledge:[]},{...n,history:[]},{...n,agreement:{...n.agreement,status:'closed'}}])assert.equal(resolveM1aWorkRole(npc,105000,110000,prior,false).outcome,'refused');
 assert.deepEqual(replayM1aWorkRole(n,105000,110000,prior),a);
 assert.deepEqual(replayM1aWorkRole({...n,allocations:[{start_ms:105000,end_ms:110000}]},105000,110000,prior),b);
 assert.equal(resolveM1aConversation(n,105000,110000,prior,false).response.text,'I have a moment. Good to see you.');
 assert.throws(()=>resolveM1aWorkRole(n,105000,110000,{...prior,epoch_id:'OTHER'},false));
});
test('versioned receipt, scoped prose and action catalog deny invalid evidence',()=>{
 const binding={command_id:'ROLE-1',choice_id:row+'-0',row_id:row,world_id:'M1A-FIX',epoch_id:epoch,actor_id:'FIX-P',actor_visible_revision:0,prepared_ms:100000};
 const receipt={receipt_id:'RCPT-ROLE-1',command_id:'ROLE-1',world_id:binding.world_id,epoch_id:epoch,actor_id:binding.actor_id,source_choice_id:binding.choice_id,source_row_id:row,start_ms:100000,end_ms:105000,outcome:'completed',visible_event_ids:['FIX-PLAYER-1'],observed_facts:[],own_effects:[],visible_counterparty_response:{source_id:'LOBBY-PERSON',text:'I do maintenance work in this building.'},activity_view:null,resulting_public_head:{actor_visible_revision:1},content_version:version};
 const valid=validateM1aScopedReceipt(receipt,binding),segment={text:'fallback',receipt_bytes:JSON.stringify(valid)},p=resolveNovelPassage(segment);
 assert.equal(valid.content_version,version);assert.equal(p.version,'b2-work-role-review-v1');assert.equal(p.variant_id,'work-role.completed');assert.ok(p.text.includes(receipt.visible_counterparty_response.text));assert.deepEqual(resolveNovelPassage(segment),p);
 const refused={...receipt,outcome:'refused',visible_counterparty_response:{source_id:'LOBBY-PERSON',text:'I would rather not discuss my work right now.'}};
 assert.equal(validateM1aScopedReceipt(refused,binding).outcome,'refused');assert.equal(resolveNovelPassage({text:'fallback',receipt_bytes:JSON.stringify(refused)}).variant_id,'work-role.refused');
 for(const [key,bad] of [['content_version','m1a-demo-v1'],['end_ms',104999],['end_ms',110000],['visible_counterparty_response',{source_id:'LOBBY-PERSON',text:'My wage is 18 CR.'}],['visible_counterparty_response',null],['own_effects',[{kind:'arrival',location_label:'Building lobby'}]],['observed_facts',[{fact_id:'F1',source_id:'S1',as_of_ms:100000,text:'Private',certainty:'reported'}]]])assert.throws(()=>validateM1aScopedReceipt({...receipt,[key]:bad},binding));
 assert.equal(catalogRows({revision:2,choices:[{id:row+'-2',label:'Ask about work'}]})[0].category,'Conversation');
});
const json=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
test('actual opt-in Clock gateway learns role once and reconstructs it across reopen',async()=>{
 const fixture=json('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=json('../data/world/local_route_design.json'),store=createAtomicMemoryStore();
 const opts={store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:epoch,workRoleReview:true};
 let gateway=createM1aDemoGateway(opts),seq=0;
 const act=async name=>{const v=await gateway.readView(),c=v.choices.find(x=>x.row_id===name);assert.ok(c,'missing '+name+' '+v.display_date);const cmd={choice_id:c.choice_id,command_id:'ROLE-'+(++seq)},before=store.read();const result=await gateway.submit(cmd);assert.equal(result.status,'committed');assert.notEqual(store.read(),before);return {receipt:result.receipt,cmd}};
 assert.ok(!(await gateway.readView()).choices.some(c=>c.row_id===row));
 // The current deterministic work policy changes from work to personal time after sustained work.
 // Advance using existing actions rather than injecting NPC availability or editing the save.
 for(let i=0;i<6;i++)await act('REST_HOME');
 for(const name of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK','GREET'])await act(name);
 const talk=await act('TALK');assert.equal(talk.receipt.outcome,'completed');
 const name=await act('ASK_NAME');assert.equal(name.receipt.outcome,'completed');
 const before=await gateway.readFrame(),beforeSegments=before.receipts.map(r=>({receipt_bytes:JSON.stringify(r)}));
 const beforeDaily=projectB2DailyActivity(before.view,beforeSegments,epoch),beforeChronicle=projectB2Exploration(before.view,beforeSegments,epoch);
 assert.ok(beforeDaily&&beforeChronicle);
 const {receipt,cmd}=await act(row);assert.equal(receipt.outcome,'completed');assert.equal(receipt.content_version,version);assert.equal(receipt.visible_counterparty_response.text,'I do maintenance work in this building.');
 const frame=await gateway.readFrame(),segments=frame.receipts.map(r=>({receipt_bytes:JSON.stringify(r)}));
 assert.ok(frame.view.visible_facts.some(f=>f.fact_id.startsWith('FIX-WORK-ROLE-')&&f.certainty==='reported'&&f.text===receipt.visible_counterparty_response.text));
 assert.ok(!frame.view.choices.some(c=>c.row_id===row));assert.equal(resolveNovelPassage({text:'fallback',receipt_bytes:JSON.stringify(receipt)}).variant_id,'work-role.completed');
 const daily=projectB2DailyActivity(frame.view,segments,epoch),chronicle=projectB2Exploration(frame.view,segments,epoch);assert.ok(daily&&chronicle);
 assert.equal(daily.total.social_ms-beforeDaily.total.social_ms,receipt.end_ms-receipt.start_ms);
 assert.equal(chronicle.activity.accepted_conversations,beforeChronicle.activity.accepted_conversations);
 const saved=store.read();assert.deepEqual((await gateway.submit(cmd)).receipt,receipt);assert.equal(store.read(),saved);
 gateway=createM1aDemoGateway(opts);assert.deepEqual(await gateway.readFrame(),frame);assert.equal(store.read(),saved);
 await assert.rejects(async()=>createM1aDemoGateway({...opts,workRoleReview:false}).readView(),/work role review config mismatch/);
 // An already learned topic cannot be replayed under a new command or forged revision.
 assert.deepEqual(await gateway.submit({choice_id:cmd.choice_id,command_id:'ROLE-STALE'}),{status:'rejected'});
 assert.deepEqual(await gateway.submit({choice_id:row+'-'+frame.view.actor_visible_revision,command_id:'ROLE-FORGED'}),{status:'rejected'});
 assert.equal(store.read(),saved);
 // A structurally valid but causally false refusal cannot replace the actual reply.
 const tampered=JSON.parse(saved),last=tampered.receipts.at(-1).receipt;
 last.outcome='refused';last.visible_counterparty_response={source_id:'LOBBY-PERSON',text:'I would rather not discuss my work right now.'};
 const badStore=createAtomicMemoryStore(),badBytes=canonicalWorldJson(tampered);
 assert.ok(badStore.compareAndSwap(null,badBytes));
 await assert.rejects(async()=>createM1aDemoGateway({...opts,store:badStore}).readFrame(),/fixture receipt causal mismatch/);
 assert.equal(badStore.read(),badBytes);assert.equal(store.read(),saved);
 const off=createM1aDemoGateway({...opts,store:createAtomicMemoryStore(),workRoleReview:false});assert.ok(!(await off.readView()).choices.some(c=>c.row_id===row));
});

test('Natural15 opt-in role mode exercises Charisma through Clock and preserves old role mode',async()=>{
 for(const charisma of [1,5,20]){
  const fixture=json('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=json('../data/world/local_route_design.json'),store=createAtomicMemoryStore();
  const values={...freshNaturalValues(),charisma};
  const naturalBalanceReview={version:10,policy_id:'NATURAL-15-REVIEW',initial_values:values,npc_values:freshNaturalValues(),controlled_strike_min:{quick_agility:4,heavy_balance:4},hp_recovery_periods_ms:[0,...Array(20).fill(60000)]};
  const opts={store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:epoch,workRoleReview:'charisma-v1',naturalBalanceReview};
  let g=createM1aDemoGateway(opts),seq=0;
  const command=async row=>{const c=(await g.readView()).choices.find(x=>x.row_id===row);assert.ok(c,row);return {choice_id:c.choice_id,command_id:'CHAR-QA-'+(++seq)}};
  const act=async row=>{const x=await g.submit(await command(row));assert.equal(x.status,'committed');return x.receipt};
  for(let i=0;i<6;i++)await act('REST_HOME');
  for(const name of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK','GREET','TALK','ASK_NAME'])await act(name);
  const cmd=await command('ASK_WORK_ROLE'),before=store.read(),fault=createM1aDemoGateway({...opts,store:{read:()=>store.read(),compareAndSwap:()=>false}});
  assert.equal((await fault.submit(cmd)).status,'pending');assert.equal(store.read(),before);
  const result=await g.submit(cmd);assert.equal(result.status,'committed');const receipt=result.receipt;
  assert.equal(receipt.content_version,'natural15-charisma-role-v1');assert.equal(receipt.outcome,charisma>=5?'completed':'refused');
  const frame=await g.readFrame(),segments=frame.receipts.map(r=>({receipt_bytes:JSON.stringify(r)}));
  assert.equal(frame.view.visible_facts.some(f=>f.fact_id.startsWith('FIX-WORK-ROLE-')),charisma>=5);
  assert.ok(projectB2DailyActivity(frame.view,segments,epoch));assert.ok(projectB2Exploration(frame.view,segments,epoch));
  assert.equal(resolveNovelPassage({text:'fallback',receipt_bytes:JSON.stringify(receipt)}).variant_id,'charisma-role.'+receipt.outcome);
  const saved=store.read();assert.deepEqual((await g.submit(cmd)).receipt,receipt);assert.equal(store.read(),saved);
  g=createM1aDemoGateway(opts);assert.deepEqual(await g.readFrame(),frame);assert.equal(store.read(),saved);
  await assert.rejects(async()=>createM1aDemoGateway({...opts,workRoleReview:true}).readView(),/work role review config mismatch/);
 }
});

test('Charisma receipt enforces valid epoch and fictional calendar bounds',()=>{
 const binding={command_id:'CHAR-BOUND',choice_id:'ASK_WORK_ROLE-0',row_id:'ASK_WORK_ROLE',world_id:'M1A-FIX',epoch_id:'E-QA',actor_id:'FIX-P',actor_visible_revision:0,prepared_ms:10000};
 const receipt={receipt_id:'RCPT-CHAR-BOUND',command_id:binding.command_id,world_id:binding.world_id,epoch_id:binding.epoch_id,actor_id:binding.actor_id,source_choice_id:binding.choice_id,source_row_id:binding.row_id,start_ms:10000,end_ms:15000,outcome:'completed',visible_event_ids:['FIX-PLAYER-1'],observed_facts:[],own_effects:[],visible_counterparty_response:{source_id:'LOBBY-PERSON',text:'I do maintenance work in this building.'},activity_view:null,resulting_public_head:{actor_visible_revision:1},content_version:'natural15-charisma-role-v1'};
 assert.equal(resolveNovelPassage({text:'fallback',receipt_bytes:JSON.stringify(receipt)}).variant_id,'charisma-role.completed');
 for(const patch of [{start_ms:-5000,end_ms:0},{epoch_id:''},{epoch_id:'bad epoch'},{epoch_id:'A'.repeat(41)},{start_ms:315537897599999,end_ms:315537897604999}]){
  const bad={...receipt,...patch};
  assert.throws(()=>validateM1aScopedReceipt(bad,{...binding,epoch_id:bad.epoch_id,prepared_ms:bad.start_ms}));
  assert.equal(resolveNovelPassage({text:'fallback',receipt_bytes:JSON.stringify(bad)}).variant_id,null);
 }
});
