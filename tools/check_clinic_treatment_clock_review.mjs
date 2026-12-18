import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
import {clinicTreatmentRow,validClinicTreatmentReceipt} from './b2_m2_receipt_contract.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {novelPassage} from '../mobile/b2_novel.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const fixture=load('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=load('../data/world/local_route_design.json');
const rule={service_id:'FIX-HP-SERVICE',provider_id:'FIX-CLINICIAN',location_id:'LOC-0009',duration_ms:30000,fee_minor:25,hp_restore:3};
const config={version:'B2-clinic-paid-review-v1',organization_id:'ECO-CLINIC',account_id:'ECO-CLINIC-ACCOUNT',rule};
const roster={version:'B2-clinic-authored-staff-review-v1',provider_id:rule.provider_id,organization_id:config.organization_id,location_id:rule.location_id,service_id:rule.service_id,life_status:'living',windows:[{from_offset_ms:0,until_offset_ms:3600000}]};
const encounterReview={version:'m3-sparring-fixture-v1',status:'review_only',location_id:'LOC-0003',partner_id:'FIX-W',duration_ms:5000,max_exchanges:2,player_exchange_loss:2,partner_exchange_loss:1,player_injury_kind:'fixture-leg-bruise',authority:'existing review-only sparring contract'};
const healthReview={policy:{...load('../data/health/h1_synthetic_policy.review.json'),version:'H1-synthetic-treatment-policy-v1',hp_treatment_rule:rule,hp_period_ms:3600000},subjects:[{actor_id:'FIX-P',current_hp:5,max_hp:10,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:10,max_hp:10,initialization_id:'INIT-W'}],eligible:[{actor_id:'FIX-P',allowed:true},{actor_id:'FIX-W',allowed:true}]};
for(const [name,amount,enabled,encounter] of [['funded',90,true,false],['funded with encounter',90,true,true],['unfunded',0,true,false],['disabled',90,false,false]])test('actual clinic Clock '+name,async()=>{
 const store=createAtomicMemoryStore(),opts={store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'E-0123456789abcdef0123456789abcdef',economyReview:true,clinicApproachReview:true,healthReview,...(encounter?{encounterReview}:{}),openingFinanceReview:{version:1,policy_id:'CLINIC-CLOCK',amount_minor:amount},...(enabled?{clinicTreatmentReview:{config,roster}}:{})};
 let g=createM1aDemoGateway(opts),seq=0;const root=()=>JSON.parse(store.read());
 const act=async(row)=>{const c=(await g.readView()).choices.find(x=>x.row_id===row);assert.ok(c,row);const r=await g.submit({choice_id:c.choice_id,command_id:'CLINIC-'+(++seq)});assert.equal(r.status,'committed');return r.receipt;};
 for(let i=0;i<200&&root().world.player.location_id!=='LOC-0009';i++)await act(root().world.player.transit?'RESUME':'TRAVEL');
 assert.equal(root().world.player.location_id,'LOC-0009');
 const before=store.read(),view=await g.readView(),offer=view.choices.find(c=>c.row_id===clinicTreatmentRow);
 assert.equal(!!offer,enabled&&amount>=25);assert.equal(store.read(),before);
 if(!offer){assert.equal((await g.submit({choice_id:clinicTreatmentRow+'-'+root().revision,command_id:'DENIED'})).status,'rejected');assert.equal(store.read(),before);return;}
 const command={choice_id:offer.choice_id,command_id:'TREAT-1'},fault=createM1aDemoGateway({...opts,store:{read:()=>store.read(),compareAndSwap:()=>false}});
 assert.equal((await fault.submit(command)).status,'pending');assert.equal(store.read(),before);
 const done=await g.submit(command);assert.equal(done.status,'committed');assert.ok(validClinicTreatmentReceipt(done.receipt));assert.equal(done.receipt.own_effects[0].hp_restored,3);
 if(encounter){assert.equal(root().world.encounter.revision,root().revision);assert.equal(root().world.encounter.through_ms,root().world.now_ms);assert.equal(root().world.encounter.phase,'offered');}
 const saved=store.read();assert.deepEqual((await g.submit(command)).receipt,done.receipt);assert.equal(store.read(),saved);
 g=createM1aDemoGateway(opts);const session=createM1aPlayerSession({gateway:g,newCommandId:()=> 'SESSION',expectedEpoch:opts.expectedEpoch,renderPassage:novelPassage});const state=await session.refresh();
 assert.equal(state.recoveryRequired,false);assert.ok(state.map);assert.equal(state.view.ownStatus.health.current,8);assert.equal(state.view.ownStatus.credits.clean_minor,65);assert.equal(state.view.dailyActivity.total.medical_ms,30000);assert.equal(state.view.financeHistory.medical_spent_minor,25);assert.ok(state.passages.at(-1).text.startsWith('You receive treatment'));assert.equal(store.read(),saved);
 const bad=JSON.parse(saved);bad.receipts.at(-1).receipt.own_effects[0].hp_restored=2;
 assert.throws(()=>createM1aDemoGateway({...opts,store:{read:()=>canonicalWorldJson(bad),compareAndSwap:()=>{throw Error('no write');}}}));
 assert.throws(()=>createM1aDemoGateway({...opts,clinicTreatmentReview:null}));assert.equal(store.read(),saved);
});
