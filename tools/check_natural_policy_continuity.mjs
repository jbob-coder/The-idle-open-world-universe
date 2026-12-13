import * as engine from './b2_training.mjs';
import test from 'node:test';

// Successor policies must extend, not accidentally remove, prior mechanics.
// A supplied successor is a review fixture; no policy is generated here.
const clone=x=>JSON.parse(JSON.stringify(x));
const eq=(a,b,msg)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(msg+': '+JSON.stringify(a)+' != '+JSON.stringify(b));};
const yes=(x,msg)=>{if(!x)throw Error(msg);};
const throws=(f,msg)=>{let rejected=false;try{f();}catch{rejected=true;}yes(rejected,msg);};
const values=Object.fromEntries(engine.NATURAL_ATTRIBUTE_IDS.map(id=>[id,8]));
const rates=Array.from({length:21},(_,i)=>i===0?0:600+i*50);
const common={initial_value:7,sessions_per_point:2};
const v1={...common,version:1,policy_id:'BALANCE-VERTICAL-REVIEW'};
const v2={...common,version:2,policy_id:'NATURAL-SHEET-REVIEW',initial_values:{...values,balance:7}};
const v3={...v2,version:3,policy_id:'NATURAL-MOVEMENT-REVIEW',walking_rates_mm_per_s:rates};
const v4={...v3,version:4,policy_id:'NATURAL-TACTICAL-REVIEW',controlled_strike_min:{quick_agility:8,heavy_balance:8}};
const genesis={world_id:'M1A-FIX',epoch_id:'E-CONTINUITY',revision:0,now_ms:1000,player:{actor_id:'FIX-P'}};
const asWorld=s=>({...genesis,revision:s.revision,now_ms:s.through_ms,natural_balance:s});
function receipt(s,row){
 return {world_id:s.world_id,epoch_id:s.epoch_id,actor_id:s.actor_id,source_row_id:row,source_choice_id:row+'-'+s.revision,start_ms:s.through_ms,end_ms:s.through_ms+60000,outcome:'completed',own_effects:[],visible_counterparty_response:null,observed_facts:[],activity_view:null,resulting_public_head:{actor_visible_revision:s.revision+1}};
}
function detached(a,b,path='policy'){
 if(a===null||typeof a!=='object')return;
 yes(a!==b,'shared mutable reference: '+path);
 for(const k of Object.keys(a))detached(a[k],b[k],path+'.'+k);
}
export function verifyTacticalPolicyContinuity(input){
 yes(Number.isInteger(input?.version)&&input.version>=4,'expected explicit V4 or successor policy');
 const policy=clone(input);
 // Fixed test calibration exercises the boundaries, not final-game tuning.
 policy.initial_value=7;policy.initial_values.balance=7;policy.initial_values.agility=7;
 policy.controlled_strike_min={quick_agility:8,heavy_balance:8};
 yes(engine.validNaturalBalancePolicy(policy),'successor fixture rejected');
 let state=engine.openNaturalBalance(genesis,policy);
 const before=clone(state);
 detached(policy,state.policy);
 policy.controlled_strike_min.quick_agility=0;
 eq(state,before,'external mutation changed state');
 eq(engine.controlledStrikeRequirement(asWorld(state),'light'),{attribute:'Agility',minimum:8},'quick restriction lost');
 eq(engine.controlledStrikeRequirement(asWorld(state),'heavy'),{attribute:'Balance',minimum:8},'heavy restriction lost');
 eq(engine.controlledStrikeRequirement(asWorld(state),'opening'),null,'opening restriction changed');
 for(const patch of [{revision:1},{now_ms:1001},{epoch_id:'E-OTHER'},{player:{actor_id:'OTHER'}}]){
  throws(()=>engine.controlledStrikeRequirement({...asWorld(state),...patch},'heavy'),'scope mismatch accepted');
 }
 const original=state;
 for(const row of ['TRAIN_BALANCE','TRAIN_BALANCE','TRAIN_BALANCE','TRAIN_CONTROL','WAIT_MINUTE','TRAIN_CONTROL']){
  const prior=state;state=engine.advanceNaturalBalance(prior,receipt(prior,row));
  detached(prior.policy,state.policy);
 }
 eq(original,before,'advancement mutated predecessor');
 eq(state.value,8,'Balance training lost');
 eq(engine.controlledStrikeRequirement(asWorld(state),'heavy'),null,'trained Balance did not unlock heavy exchange');
 eq(engine.controlledStrikeRequirement(asWorld(state),'light'),{attribute:'Agility',minimum:8},'Balance incorrectly unlocks agility');
 eq(engine.controlledStrikeRequirement(asWorld(clone(state)),'heavy'),null,'serialized historical state changed eligibility');
 eq(engine.projectNaturalBalance(state).values,{...before.policy.initial_values,balance:8},'full attribute projection changed');
 const agile=clone(input);
 agile.initial_value=7;agile.initial_values.balance=7;agile.initial_values.agility=8;
 agile.controlled_strike_min={quick_agility:8,heavy_balance:8};
 const a=engine.openNaturalBalance(genesis,agile);
 eq(engine.controlledStrikeRequirement(asWorld(a),'light'),null,'Agility threshold did not unlock quick exchange');
 eq(engine.controlledStrikeRequirement(asWorld(a),'heavy'),{attribute:'Balance',minimum:8},'Agility incorrectly unlocks heavy exchange');
}
test('legacy V1-V3 remain free of the new tactical qualification',()=>{
 for(const p of [v1,v2,v3]){
  const s=engine.openNaturalBalance(genesis,p);
  for(const threat of ['light','heavy','opening'])eq(engine.controlledStrikeRequirement(asWorld(s),threat),null,'legacy semantics changed');
 }
});
test('V4 tactical qualification and policy detachment remain intact',()=>verifyTacticalPolicyContinuity(v4));
// Run against the actual successor adapter when its trusted review fixture exists.
// Absence of this environment variable does NOT establish successor acceptance.
if(process.env.GODSEED_NATURAL_SUCCESSOR_POLICY_JSON){
 test('explicit successor retains V4 tactical qualification',()=>{
  const p=JSON.parse(process.env.GODSEED_NATURAL_SUCCESSOR_POLICY_JSON);
  yes(p.version>4,'successor must be newer than V4');
  verifyTacticalPolicyContinuity(p);
 });
}
