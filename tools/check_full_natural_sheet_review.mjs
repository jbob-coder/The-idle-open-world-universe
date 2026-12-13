import test from 'node:test';
import assert from 'node:assert/strict';
import {NATURAL_ATTRIBUTE_IDS,validNaturalBalancePolicy,openNaturalBalance,advanceNaturalBalance,projectNaturalBalance,validNaturalBalanceStatus} from './b2_training.mjs';
import {buildApprovedStatus,ATTRIBUTE_CATALOG,coreStatTiles,characterProgress} from '../mobile/approved_status_model.mjs';
import {normalizeClockFeatureReview} from '../mobile/clock_feature_review_options.mjs';
const values=Object.fromEntries(NATURAL_ATTRIBUTE_IDS.map((id,i)=>[id,6+i%6]));
values.balance=7;values.flexibility=0;values.recovery=20;
const policy={version:2,policy_id:'NATURAL-SHEET-REVIEW',initial_value:7,sessions_per_point:2,initial_values:values};
const oldPolicy={version:1,policy_id:'BALANCE-VERTICAL-REVIEW',initial_value:7,sessions_per_point:2};
const w={world_id:'M1A-FIX',epoch_id:'E-SHEET',revision:0,now_ms:1000,player:{actor_id:'FIX-P'}};
const scope=s=>({world_id:s.world_id,epoch_id:s.epoch_id,actor_id:s.actor_id,actor_visible_revision:s.revision});
const view=s=>({worldId:s.world_id,epochId:s.epoch_id,actor:s.actor_id,revision:s.revision,ownStatus:{natural_balance:projectNaturalBalance(s)}});
const data=v=>buildApprovedStatus(v,null,{},[]);
const sheet=v=>Object.fromEntries(data(v).attributes.map(a=>[a.id,a.value]));
const receipt=(s,row='TRAIN_CONTROL')=>({world_id:s.world_id,epoch_id:s.epoch_id,actor_id:s.actor_id,source_row_id:row,source_choice_id:row+'-'+s.revision,start_ms:s.through_ms,end_ms:s.through_ms+60000,outcome:'completed',own_effects:[],visible_counterparty_response:null,observed_facts:[],activity_view:null,resulting_public_head:{actor_visible_revision:s.revision+1}});
test('full catalog, scope, limits, old policy compatibility',()=>{
 assert.deepEqual(NATURAL_ATTRIBUTE_IDS,ATTRIBUTE_CATALOG.map(x=>x.id));
 assert.equal(validNaturalBalancePolicy(policy),true);assert.equal(validNaturalBalancePolicy(oldPolicy),true);
 for(const bad of [null,{...policy,age:18},{...policy,initial_value:8},{...policy,initial_values:{...values,strength:21}},{...policy,initial_values:{...values,strength:-1}},{...policy,initial_values:{...values,strength:7.5}},{...policy,initial_values:{...values,unknown:8}},{...policy,initial_values:{balance:7}}])assert.equal(validNaturalBalancePolicy(bad),false);
 const s=openNaturalBalance(w,policy),p=projectNaturalBalance(s);
 assert.deepEqual(sheet(view(s)),values);assert.equal(validNaturalBalanceStatus(p,scope(s)),true);
 assert.equal(coreStatTiles(data(view(s))).every(a=>a.progress!==null),true);
 assert.equal(characterProgress(data(view(s))).slice(1).every(a=>a.progress===null),true);
 for(const bad of [{...p,epoch_id:'E-FOREIGN'},{...p,revision:1},{...p,actor_id:'OTHER'},{...p,values:{...p.values,balance:8}},{...p,values:{...p.values,recovery:21}}]){
  assert.equal(validNaturalBalanceStatus(bad,scope(s)),false);assert.equal(Object.values(sheet({...view(s),ownStatus:{natural_balance:bad}})).every(x=>x===null),true);
 }
 const old=openNaturalBalance(w,oldPolicy);assert.equal(projectNaturalBalance(old).version,1);assert.equal(Object.values(sheet(view(old))).filter(x=>x!==null).length,1);
 assert.throws(()=>openNaturalBalance({...w,epoch_id:'E1'},policy));
 const changed={...policy,initial_values:{...values}};const detached=openNaturalBalance(w,changed);changed.initial_values.strength=20;assert.equal(detached.policy.initial_values.strength,values.strength);
 p.values.strength=20;assert.equal(projectNaturalBalance(s).values.strength,values.strength);
 const f=()=>null,c={economyReview:true,awakeningReview:{open:f,choices:f,advance:f,capabilities:f,status:f},healthReview:{policy:{},subjects:[],eligible:[]},encounterReview:{status:'review_only'},naturalBalanceReview:policy};
 const n=normalizeClockFeatureReview(c);assert.deepEqual(n.naturalBalanceReview,policy);assert.ok(Object.isFrozen(n.naturalBalanceReview.initial_values));
});
test('same reducer, complete sheet through practice and serialized reconstruction',()=>{
 const s=openNaturalBalance(w,policy),a=advanceNaturalBalance(s,receipt(s,'TRAIN_BALANCE')),b=advanceNaturalBalance(a,receipt(a)),c=advanceNaturalBalance(b,receipt(b,'WAIT_MINUTE')),d=advanceNaturalBalance(c,receipt(c));
 assert.deepEqual(sheet(view(a)),values);assert.deepEqual(sheet(view(b)),values);
 assert.deepEqual(sheet(view(d)),{...values,balance:8});assert.equal(d.revision,4);
 assert.deepEqual(sheet(view(JSON.parse(JSON.stringify(d)))),sheet(view(d)));
 assert.throws(()=>advanceNaturalBalance(b,receipt(b)));
 assert.throws(()=>advanceNaturalBalance(d,receipt(c)));
 assert.deepEqual(sheet(view(s)),values);
});
