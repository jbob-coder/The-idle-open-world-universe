import {interventionVersion,interventionNarration} from './rpg_intervention_receipt.mjs';
import {validateM1aScopedReceipt} from './narrative_player_flow.mjs';
import {resolveNovelPassage} from '../mobile/b2_novel.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRpgInterventionReview,starterInterventionReview} from './rpg_intervention_review.mjs';
import {createH1HealthReview} from './h1_health_review.mjs';
import {openNaturalBalance,advanceNaturalBalance} from './b2_training.mjs';
import {backgroundReviewFixture} from '../mobile/background_natural_review_fixture.mjs';
const H=createH1HealthReview(JSON.parse(readFileSync(new URL('../data/health/h1_synthetic_policy.review.json',import.meta.url),'utf8')));
const epoch='E-0123456789abcdef0123456789abcdef',R=createRpgInterventionReview({review:'RPG-intervention-review-v1',expectedEpoch:epoch,health:H});
const row=k=>'INTERVENE_'+k;
const copy=x=>JSON.parse(JSON.stringify(x));
function run({agility=8,strength=8,balance=8,perception=8,ownHp=10,otherHp=10,starter=false}={}){
 const R=starter?createRpgInterventionReview({review:starterInterventionReview,expectedEpoch:epoch,health:H}):createRpgInterventionReview({review:'RPG-intervention-review-v1',expectedEpoch:epoch,health:H});
 const p=backgroundReviewFixture().base_policy;if(starter)for(const key of Object.keys(p.initial_values))p.initial_values[key]=1;Object.assign(p.initial_values,{agility,strength,balance,perception});p.initial_value=balance;
 let w={world_id:'M1A-FIX',epoch_id:epoch,revision:0,now_ms:86400000,player:{actor_id:'FIX-P',location_id:'LOC-0003',transit:null}};
 w.natural_balance=openNaturalBalance(w,p);
 w.health=H.open(w,[{actor_id:'FIX-P',current_hp:ownHp,max_hp:10,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:otherHp,max_hp:10,initialization_id:'INIT-W'}]);
 const eligible=w.health.actors.map(x=>({actor_id:x.actor_id,allowed:true}));
 const evidence=(extra={})=>({world_id:w.world_id,epoch_id:w.epoch_id,revision:w.revision,actor_id:'FIX-P',subject_id:'FIX-W',location_id:'LOC-0003',hazard_observed:true,subject_present:true,assistance_allowed:true,warning_reachable:true,...extra});
 let s=R.open(w,evidence());
 const advanceClock=(end,health,source)=>{const n=advanceNaturalBalance(w.natural_balance,{world_id:w.world_id,epoch_id:w.epoch_id,actor_id:'FIX-P',source_row_id:source,source_choice_id:source+'-'+w.revision,start_ms:w.now_ms,end_ms:end,resulting_public_head:{actor_visible_revision:w.revision+1}});w={...w,revision:w.revision+1,now_ms:end,health,natural_balance:n};};
 const act=(k,extra={})=>{const before=JSON.stringify({w,s}),end=w.now_ms+5000,z=R.advance(w,s,{row_id:row(k),end_ms:end,evidence:evidence(),eligible,...extra});assert.equal(JSON.stringify({w,s}),before);advanceClock(end,z.health,row(k));s=z.state;return z;};
 const wait=delta=>{const end=w.now_ms+delta,h=H.advance(w,w.health,{end_ms:end,eligible,damage:[]});advanceClock(end,h.state,'WAIT');};
 return {act,wait,evidence,has:(k,p={})=>R.choices(w,s,evidence(p)).some(c=>c.row_id===row(k)),view:()=>R.project(w,s),hp:()=>w.health.actors.map(x=>x.current_hp),injuries:()=>H.ownInjuries(w,w.health),get:()=>({w,s}),reopen:()=>{w=copy(w);s=copy(s);return R.project(w,s);}};
}
test('protect both windows: actual H1 injury, own risk and objective complete',()=>{
 const x=run();assert.equal(x.view().status,'available');assert.equal(x.has('SHIELD'),false);
 x.act('ACCEPT');assert.equal(x.view().next_hazard,'quick');assert.equal(x.has('SHIELD'),true);
 const a=x.act('SHIELD');assert.equal(a.outcome.own_hp_lost,1);assert.equal(a.outcome.subject_harmed,false);assert.deepEqual(x.hp(),[9,10]);assert.equal(x.view().next_hazard,'heavy');
 const b=x.act('SHIELD');assert.equal(b.outcome.status,'completed');assert.equal(b.outcome.own_hp_lost,3);assert.deepEqual(x.hp(),[6,10]);assert.equal(x.injuries().length,1);assert.equal(x.view().own_hp_lost,4);assert.equal(x.view().subject_harmed,false);assert.equal(x.has('ACCEPT'),false);assert.deepEqual(x.reopen(),x.view());assert.throws(()=>x.act('SHIELD'));
});
test('warning and self protection are different actual outcomes, never false success',()=>{
 const a=run(),b=run();for(const x of [a,b])x.act('ACCEPT');
 a.act('WARN');a.act('WARN');b.act('GUARD');b.act('GUARD');
 assert.deepEqual(a.hp(),[10,7]);assert.deepEqual(b.hp(),[10,5]);
 for(const x of [a,b]){assert.equal(x.view().status,'closed');assert.equal(x.view().subject_harmed,true);assert.equal(x.view().own_hp_lost,0);assert.equal(x.view().windows,2);assert.equal(x.injuries().length,0);}
});
test('initial attributes change feasible decisions in both windows',()=>{
 for(const [a,s,b,first,second] of [[7,9,8,false,true],[9,7,8,true,false],[8,8,7,true,false]]){
  const x=run({agility:a,strength:s,balance:b});x.act('ACCEPT');assert.equal(x.has('SHIELD'),first);if(!first)assert.throws(()=>x.act('SHIELD'));x.act(first?'SHIELD':'WARN');assert.equal(x.has('SHIELD'),second);if(!second)assert.throws(()=>x.act('SHIELD'));x.act(second?'SHIELD':'WARN');assert.equal(x.view().status,'closed');assert.equal(x.view().subject_harmed,true);
 }
 const y=run({perception:7,ownHp:2});y.act('ACCEPT');assert.equal(y.has('WARN'),false);assert.equal(y.has('SHIELD'),true);y.act('SHIELD');assert.equal(y.has('SHIELD'),false);assert.equal(y.has('WITHDRAW'),true);
});
test('decline, withdrawal and deadline never manufacture future harm',()=>{
 const a=run();a.act('DECLINE');assert.equal(a.view().status,'closed');assert.deepEqual(a.hp(),[10,10]);assert.equal(a.has('ACCEPT'),false);
 const b=run();b.act('ACCEPT');b.act('GUARD');b.act('WITHDRAW');assert.deepEqual(b.hp(),[10,8]);assert.equal(b.view().windows,1);assert.equal(b.view().status,'closed');
 const c=run();c.wait(25000);assert.equal(c.has('ACCEPT'),false);c.wait(5000);assert.equal(c.view().status,'expired');assert.deepEqual(c.hp(),[10,10]);
 const d=run();d.act('ACCEPT');d.act('SHIELD');d.wait(5000);assert.equal(d.has('SHIELD'),false);d.wait(5000);assert.equal(d.view().status,'expired');assert.deepEqual(d.hp(),[9,10]);
});
test('missing evidence, foreign scope and tampered history fail closed',()=>{
 const x=run();assert.equal(x.has('ACCEPT',{subject_present:false}),false);assert.equal(x.has('ACCEPT',{hazard_observed:false}),false);assert.throws(()=>x.has('ACCEPT',{epoch_id:'OTHER'}));assert.throws(()=>x.act('ACCEPT',{end_ms:86405001}));x.act('ACCEPT');assert.equal(x.has('SHIELD',{assistance_allowed:false}),false);assert.equal(x.has('WARN',{warning_reachable:false}),false);assert.equal(x.has('GUARD',{subject_present:false}),false);assert.equal(x.has('WITHDRAW',{subject_present:false}),true);assert.throws(()=>x.act('SHIELD',{evidence:x.evidence({revision:0})}));
 x.act('SHIELD');const {w,s}=x.get();for(const edit of [a=>a.history[1].own_loss=99,a=>a.history[1].revision=0,a=>a.history[1].end_ms+=1,a=>a.offer.epoch_id='OTHER',a=>a.history[1].row='INTERVENE_ACCEPT',a=>a.history[1].subject_loss=1]){const a=copy(s);edit(a);assert.throws(()=>R.project(w,a));}assert.equal(R.project({...w,player:{...w.player,location_id:'LOC-0002'}},s),null);
});
test('actual zero HP is incapacitation boundary, not invented death or second damage',()=>{
 const x=run({otherHp:1});x.act('ACCEPT');const r=x.act('GUARD');assert.equal(r.outcome.subject_incapacitated,true);assert.equal(r.outcome.status,'closed');assert.deepEqual(x.hp(),[10,0]);assert.equal(x.has('GUARD'),false);assert.equal(x.view().windows,1);assert.equal(x.view().subject_harmed,true);
});

test('unrecognized action fields and invalid recovery permission cannot be normalized into authorization',()=>{
 const x=run();assert.throws(()=>x.act('ACCEPT',{own_hp_lost:0}));assert.throws(()=>x.act('ACCEPT',{eligible:[{actor_id:'FIX-P',allowed:'yes'},{actor_id:'FIX-W',allowed:true}]}));assert.throws(()=>x.act('ACCEPT',{eligible:[{actor_id:'FIX-P'},{actor_id:'FIX-W',allowed:true}]}));assert.throws(()=>x.act('ACCEPT',{eligible:[{actor_id:'FIX-P',allowed:true,extra:true},{actor_id:'FIX-W',allowed:true}]}));assert.deepEqual(x.hp(),[10,10]);assert.equal(x.view().status,'available');x.act('ACCEPT');assert.equal(x.view().status,'accepted');
});

test('explicit starter review gives all-one player meaningful choices; historical review unchanged',()=>{
 const a=run({starter:true,agility:1,strength:1,balance:1,perception:1});assert.equal(Object.values(a.get().w.natural_balance.policy.initial_values).reduce((a,b)=>a+b,0),28);a.act('ACCEPT');assert.equal(a.has('WARN'),true);assert.equal(a.has('SHIELD'),true);a.act('SHIELD');assert.equal(a.has('SHIELD'),false);assert.equal(a.has('WARN'),true);const end=a.act('WARN');assert.deepEqual(a.hp(),[9,8]);assert.equal(end.outcome.status,'closed');assert.equal(a.view().subject_harmed,true);
 const b=run({starter:true,agility:1,strength:2,balance:2,perception:1});b.act('ACCEPT');b.act('SHIELD');assert.equal(b.has('SHIELD'),true);b.act('SHIELD');assert.deepEqual(b.hp(),[6,10]);assert.equal(b.view().status,'completed');
 const c=run({agility:1,strength:1,balance:1,perception:1});c.act('ACCEPT');assert.equal(c.has('WARN'),false);assert.equal(c.has('SHIELD'),false);
 const {w,s}=a.get();assert.throws(()=>R.project(w,s));assert.equal(a.reopen().status,'closed');
});

test('actual all-one staged outcomes pass the shared receipt and novel readers',()=>{
 const x=run({starter:true,agility:1,strength:1,balance:1,perception:1});
 for(const k of ['ACCEPT','SHIELD','WARN']){
  const {w}=x.get(),z=x.act(k),action=row(k),r={receipt_id:'R-'+w.revision,command_id:'C-'+w.revision,world_id:w.world_id,epoch_id:w.epoch_id,actor_id:'FIX-P',source_choice_id:action+'-'+w.revision,source_row_id:action,start_ms:w.now_ms,end_ms:z.end_ms,outcome:'completed',visible_event_ids:['EV-'+w.revision],observed_facts:[],own_effects:[{kind:'protective_intervention',...z.outcome}],visible_counterparty_response:null,activity_view:null,resulting_public_head:{actor_visible_revision:z.revision},content_version:interventionVersion};
  const binding={command_id:r.command_id,choice_id:r.source_choice_id,row_id:action,world_id:w.world_id,epoch_id:w.epoch_id,actor_id:'FIX-P',actor_visible_revision:w.revision,prepared_ms:w.now_ms};
  assert.deepEqual(validateM1aScopedReceipt(r,binding),r);const p=resolveNovelPassage({receipt_bytes:JSON.stringify(r),text:'fallback'});assert.equal(p.reason,null);assert.equal(p.text,interventionNarration(r));assert.equal(p.text.includes('protected the worker from both impacts'),false);
  if(k==='WARN')assert.equal(p.text.includes('could not prevent all harm'),true);
 }
 assert.deepEqual(x.hp(),[9,8]);assert.equal(x.view().status,'closed');
});
