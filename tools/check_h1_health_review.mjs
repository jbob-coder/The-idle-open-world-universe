import test from 'node:test';
import assert from 'node:assert/strict';
import {createH1HealthReview} from './h1_health_review.mjs';
import {validateH1ClockReview} from './h1_clock_binding_review.mjs';
import {drillRows} from './b2_m2_receipt_contract.mjs';
import {MAX_TICK} from './world_calendar.mjs';
import {readFileSync} from 'node:fs';
import {stageM1aPurchaseWithOwnEffectCandidate} from './m1a_purchase_stage_candidate.mjs';
import {projectOwnInventory} from './own_inventory_custody.mjs';
const policy=JSON.parse(readFileSync(new URL('../data/health/h1_synthetic_policy.review.json',import.meta.url),'utf8'));
const H=createH1HealthReview(policy);
const W={world_id:'W',epoch_id:'E',revision:0,now_ms:0,player:{actor_id:'P'}};
const subjects=[{actor_id:'P',current_hp:10,max_hp:10,initialization_id:'INIT-P'},{actor_id:'N',current_hp:7,max_hp:10,initialization_id:'INIT-N'}];
const initial=()=>({w:W,s:H.open(W,subjects)});
const eligible=(p=true,n=true)=>[{actor_id:'P',allowed:p},{actor_id:'N',allowed:n}];
const hit=(x,i,at,loss,kind,actor='P')=>({event_id:'H1-'+(x.w.revision+1)+'-'+i,actor_id:actor,at_ms:at,hp_loss:loss,injury_kind:kind});
function advance(x,end,damage=[],allowed=eligible()){
 const r=H.advance(x.w,x.s,{end_ms:end,eligible:allowed,damage});
 return {w:{...x.w,revision:x.w.revision+1,now_ms:end},s:r.state,effects:r.effects};
}
const own=x=>H.ownHealth(x.w,x.s);
test('elapsed coverage before damage does not bank health; NPC recovers independently',()=>{
 const x=initial(),a=advance(x,60000,[hit(x,0,60000,4,'fixture-leg-bruise')]);
 assert.deepEqual(own(a),{health:{current:6,max:10},limits:['sprint'],health_dependent_actions:true});
 assert.equal(a.s.actors[1].current_hp,8);assert.equal(a.s.actors[0].carry_ms,0);
 assert.equal(a.s.through_ms,60000);assert.equal(x.s.actors[0].current_hp,10);assert.equal(x.s.actors[0].injuries.length,0);
});
test('HP and local injury recovery are independent; severe limits survive natural recovery',()=>{
 let x=initial();x=advance(x,1000,[hit(x,0,1000,1,'fixture-leg-bruise'),hit(x,1,1000,1,'fixture-leg-severe')]);
 x=advance(x,61000);assert.equal(own(x).health.current,9);assert.deepEqual(own(x).limits,['jump','sprint']);
 x=advance(x,121000);assert.equal(own(x).health.current,10);assert.deepEqual(own(x).limits,['jump','sprint']);assert.equal(x.s.actors[0].injuries[0].resolved_ms,121000);assert.equal(x.s.actors[0].injuries[1].resolved_ms,null);
 x=advance(x,301000);assert.deepEqual(own(x).limits,['jump','sprint']);
});
test('partitioned recovery has same health and injury outcome, rest is not a second stream',()=>{
 const x=initial(),a=advance(x,1000,[hit(x,0,1000,4,'fixture-arm-bruise')]);
 const one=advance(a,181000),two=advance(advance(a,30500),181000);
 assert.deepEqual(own(one),own(two));assert.deepEqual(one.s.actors[0].injuries,two.s.actors[0].injuries);assert.equal(one.s.actors[0].carry_ms,two.s.actors[0].carry_ms);assert.equal(own(one).health.current,9);assert.deepEqual(own(one).limits,[]);
});
test('ineligible time advances cursor without credit, but retains earned partial time',()=>{
 const x=initial(),a=advance(x,1000,[hit(x,0,1000,2,'fixture-leg-bruise')]),b=advance(a,31000),c=advance(b,91000,[],eligible(false,true)),d=advance(c,121000);
 assert.equal(own(b).health.current,8);assert.equal(own(c).health.current,8);assert.equal(c.s.through_ms,91000);assert.equal(own(d).health.current,9);assert.equal(d.s.actors[0].injuries[0].eligible_ms,60000);
});
test('zero health disables health-dependent actions but does not assert death or automatic revival',()=>{
 const x=initial(),a=advance(x,1000,[hit(x,0,1000,999,null)]),b=advance(a,181000);
 assert.equal(own(b).health.current,0);assert.equal(own(b).health_dependent_actions,false);assert.equal(Object.hasOwn(own(b),'dead'),false);assert.equal(a.effects[0].amount,10);
});
test('scope, stale revision, unsupported effects and invalid chronology reject without mutation',()=>{
 const x=initial(),before=JSON.stringify(x.s),e=hit(x,0,1000,1,'fixture-leg-bruise');
 for(const bad of [{...e,actor_id:'foreign'},{...e,at_ms:1001},{...e,event_id:'other'},{...e,injury_kind:'unknown'},{...e,hp_loss:0}]){
  assert.throws(()=>advance(x,1000,[bad]));assert.equal(JSON.stringify(x.s),before);
 }
 assert.throws(()=>advance(x,0));assert.throws(()=>advance(x,MAX_TICK+1));assert.throws(()=>advance(x,1000,[],eligible().slice(0,1)));
 assert.throws(()=>H.advance({...x.w,epoch_id:'OTHER'},x.s,{end_ms:1000,eligible:eligible(),damage:[]}));
 const a=advance(x,1000,[e]);assert.throws(()=>H.advance(a.w,x.s,{end_ms:2000,eligible:eligible(),damage:[]}));
 assert.throws(()=>advance(a,2000,[e]));
});
test('detached replay and own projection preserve state and do not disclose NPC internals',()=>{
 const x=initial(),e=hit(x,0,500,2,'fixture-leg-bruise','N'),a=advance(x,1000,[e]);
 assert.deepEqual(advance(JSON.parse(JSON.stringify(x)),1000,[e]),a);
 assert.deepEqual(own(a),{health:{current:10,max:10},limits:[],health_dependent_actions:true});
 assert.equal(a.s.actors[1].current_hp,5);assert.equal(a.s.actors[1].injuries.length,1);assert.equal(Object.hasOwn(own(a),'actors'),false);
 assert.throws(()=>H.open(W,subjects.slice(1)));
});

test('Clock contact drill admission respects own grip impairment until actual recovery',()=>{
 const config={policy,subjects,eligible:eligible()};
 const binding=validateH1ClockReview(config),w={...W,npc:{actor_id:'N'}},h=binding.open(w);
 const injured=(kind,actor='P',loss=1)=>binding.domainStage.advance(w,h,{end_ms:1000,eligible:config.eligible,damage:[{event_id:'H1-1-0',actor_id:actor,at_ms:1000,hp_loss:loss,injury_kind:kind}]}).state;
 const w1={...w,revision:1,now_ms:1000},arm=injured('fixture-arm-bruise'),leg=injured('fixture-leg-bruise'),npc=injured('fixture-arm-bruise','N'),zero=injured(null,'P',10);
 const restored=binding.advance(w1,arm,181000).state,w2={...w1,revision:2,now_ms:181000};
 for(const row of drillRows){
  assert.equal(binding.allows(w,h,row),true);
  assert.equal(binding.allows(w1,arm,row),false);
  assert.equal(binding.allows(w1,leg,row),true);
  assert.equal(binding.allows(w1,npc,row),true);
  assert.equal(binding.allows(w2,restored,row),true);
  assert.equal(binding.allows(w1,zero,row),false);
 }
 for(const row of ['WAIT','WAIT_MINUTE','REST_HOME','TRAVEL'])assert.equal(binding.allows(w1,arm,row),true);
 assert.equal(binding.allows(w1,zero,'TRAVEL'),false);
 for(const row of ['WAIT','WAIT_MINUTE','REST_HOME'])assert.equal(binding.allows(w1,zero,row),true);
});

test('opt-in treatment resolves only targeted persistent injury with one owned item',()=>{
 const care={version:'H1-treatment-review-v1',injury_kind:'fixture-leg-severe',item_id:'FIX-CARE-SUPPLY',provider_id:'FIX-CARE-PROVIDER',location_id:'FIX-CLINIC',duration_ms:5000};
 const medical=createH1HealthReview(policy,care);
 const w={...W,player:{...W.player,location_id:'FIX-CLINIC',transit:null},economy:{world_id:'W',epoch_id:'E',worker:{world_id:'W',epoch_id:'E',actor_id:'P',accounts:{worker:{owner_id:'P'}}},shop:{revision:0,inventory:[{item_id:'FIX-CARE-SUPPLY',quantity:2},{item_id:'ECO-SUPPLY',quantity:3}]}}};
 const init=medical.open(w,subjects);
 const injured=medical.advance(w,init,{end_ms:1000,eligible:eligible(),damage:[hit({w},0,1000,1,'fixture-leg-severe'),hit({w},1,1000,1,'fixture-leg-severe')]});
 const w1={...w,now_ms:1000,revision:1},t={event_id:'H1-TREAT-2',world_id:'W',epoch_id:'E',actor_id:'P',expected_revision:1,injury_id:'H1-1-0',item_id:care.item_id,provider_id:care.provider_id,consent_event_id:'CARE-CONSENT-1',at_ms:6000};
 const input={end_ms:6000,eligible:eligible(),damage:[],treatment:t};
 const before=JSON.stringify([w1,injured.state,input]);
 const treated=medical.advance(w1,injured.state,input),w2={...w1,revision:2,now_ms:6000,economy:treated.economy};
 assert.equal(treated.state.version,'H1-health-treatment-review-v3');assert.equal(treated.economy.shop.inventory[0].quantity,1);assert.equal(treated.economy.shop.inventory[1].quantity,3);
 assert.deepEqual(medical.ownHealth(w2,treated.state),{health:{current:8,max:10},limits:['jump','sprint'],health_dependent_actions:true});
 assert.equal(medical.ownInjuries(w2,treated.state).length,1);assert.equal(medical.ownInjuries(w2,treated.state)[0].injury_id,'H1-1-1');
 assert.equal(treated.state.actors[0].injuries[0].treatment_event_id,'H1-TREAT-2');
 assert.deepEqual(treated.effects.filter(e=>e.kind==='injury_treated'),[{kind:'injury_treated',actor_id:'P',injury_id:'H1-1-0',at_ms:6000,event_id:'H1-TREAT-2',consent_event_id:'CARE-CONSENT-1',item_id:'FIX-CARE-SUPPLY',quantity:1}]);
 assert.deepEqual(medical.advance(JSON.parse(JSON.stringify(w1)),JSON.parse(JSON.stringify(injured.state)),input),treated);
 assert.equal(JSON.stringify([w1,injured.state,input]),before);
 const second=medical.advance(w2,treated.state,{end_ms:11000,eligible:eligible(),damage:[],treatment:{...t,event_id:'H1-TREAT-3',expected_revision:2,injury_id:'H1-1-1',at_ms:11000,consent_event_id:'CARE-CONSENT-2'}});
 const w3={...w2,revision:3,now_ms:11000,economy:second.economy};
 assert.deepEqual(medical.ownHealth(w3,second.state).limits,[]);assert.equal(second.economy.shop.inventory[0].quantity,0);assert.equal(medical.ownHealth(w3,second.state).health.current,8);
 assert.throws(()=>medical.advance(w2,treated.state,input));
 assert.throws(()=>medical.advance(w2,treated.state,{end_ms:11000,eligible:eligible(),damage:[],treatment:{...t,event_id:'H1-TREAT-3',expected_revision:2,at_ms:11000}}));
 assert.throws(()=>H.ownHealth(w2,treated.state));
 assert.throws(()=>medical.ownHealth(W,H.open(W,subjects)));
});
test('treatment fails closed on missing stock, generic supply, incompatible injury and foreign authority',()=>{
 const care={version:'H1-treatment-review-v1',injury_kind:'fixture-leg-severe',item_id:'FIX-CARE-SUPPLY',provider_id:'FIX-CARE-PROVIDER',location_id:'FIX-CLINIC',duration_ms:5000};
 for(const item_id of ['ECO-SUPPLY','METEORITE-FRAGMENT','METEORITE-INERT'])assert.throws(()=>createH1HealthReview(policy,{...care,item_id}));
 const medical=createH1HealthReview(policy,care);
 const w={...W,player:{...W.player,location_id:care.location_id,transit:null},economy:{world_id:'W',epoch_id:'E',worker:{world_id:'W',epoch_id:'E',actor_id:'P',accounts:{worker:{owner_id:'P'}}},shop:{revision:0,inventory:[{item_id:care.item_id,quantity:1}]}}};
 const injured=medical.advance(w,medical.open(w,subjects),{end_ms:1000,eligible:eligible(),damage:[hit({w},0,1000,1,'fixture-leg-severe'),hit({w},1,1000,1,'fixture-leg-bruise'),hit({w},2,1000,1,'fixture-leg-severe','N')]});
 const w1={...w,now_ms:1000,revision:1},t={event_id:'H1-TREAT-2',world_id:'W',epoch_id:'E',actor_id:'P',expected_revision:1,injury_id:'H1-1-0',item_id:care.item_id,provider_id:care.provider_id,consent_event_id:'CONSENT',at_ms:6000},input={end_ms:6000,eligible:eligible(),damage:[],treatment:t};
 const before=JSON.stringify([w1,injured.state,input]);
 for(const patch of [{world_id:'OTHER'},{epoch_id:'OTHER'},{actor_id:'N'},{expected_revision:0},{event_id:'OTHER'},{injury_id:'H1-1-1'},{injury_id:'H1-1-2'},{item_id:'ECO-SUPPLY'},{provider_id:'OTHER'},{consent_event_id:''},{at_ms:5999}])assert.throws(()=>medical.advance(w1,injured.state,{...input,treatment:{...t,...patch}}));
 for(const inventory of [[],[{item_id:care.item_id,quantity:0}],[{item_id:care.item_id,quantity:-1}],[{item_id:care.item_id,quantity:1},{item_id:care.item_id,quantity:1}],[{item_id:'ECO-SUPPLY',quantity:5}]])assert.throws(()=>medical.advance({...w1,economy:{...w1.economy,shop:{...w1.economy.shop,inventory}}},injured.state,input));
 assert.throws(()=>medical.advance({...w1,player:{...w1.player,location_id:'OTHER'}},injured.state,input));
 assert.throws(()=>medical.advance({...w1,player:{...w1.player,transit:{}}},injured.state,input));
 assert.throws(()=>medical.advance({...w1,economy:{...w1.economy,epoch_id:'OTHER'}},injured.state,input));
 assert.throws(()=>medical.advance(w1,injured.state,{...input,end_ms:5999}));
 assert.throws(()=>medical.advance(w1,injured.state,{...input,damage:[hit({w:w1},0,6000,1,null)]}));
 assert.equal(JSON.stringify([w1,injured.state,input]),before);
 const natural=medical.advance(w1,injured.state,{end_ms:301000,eligible:eligible(),damage:[]});
 const w2={...w1,now_ms:301000,revision:2};
 assert.equal(medical.ownHealth(w2,natural.state).health.current,10);
 assert.deepEqual(medical.ownHealth(w2,natural.state).limits,['jump','sprint']);
 assert.equal(Object.hasOwn(natural,'economy'),false);
});

test('purchase-backed treatment advances existing custody revision and rejects a stale purchase',()=>{
 const care={version:'H1-treatment-review-v1',injury_kind:'fixture-leg-severe',item_id:'FIX-CARE-SUPPLY',provider_id:'FIX-CARE-PROVIDER',location_id:'FIX-CLINIC',duration_ms:5000};
 const medical=createH1HealthReview(policy,care);
 const buyer={id:'P-ACCOUNT',owner_id:'P',lots:[{id:'CASH',class:'clean',amount_minor:20,origin_kind:'fixture',origin_event_id:'OPEN'}]};
 const seller={id:'S-ACCOUNT',owner_id:'SHOP',lots:[]};
 const offer={id:'OFFER',version:1,seller_account_id:seller.id,location_id:care.location_id,item_id:care.item_id,unit_price_minor:5,currency:'CR',expires_ms:100000,stock:4,open:true};
 const purchaseSource={version:'m1a-purchase-stage-review-v3',world_id:'W',epoch_id:'E',revision:0,now_ms:0,buyer,seller,buyer_location_id:care.location_id,buyer_in_transit:false,offer,inventory:[{item_id:'ECO-SUPPLY',quantity:2}],processed:{}};
 const buy={world_id:'W',epoch_id:'E',causal_event_id:'BUY-1',actor_id:'P',buyer_account_id:buyer.id,seller_account_id:seller.id,offer_id:offer.id,offer_version:1,item_id:care.item_id,quantity:1,quote_unit_price_minor:5,quote_currency:'CR',quote_expires_ms:100000,funding:[{source_lot_id:'CASH',transfer_lot_id:'SALE-1',amount_minor:5}],expected_subject_revision:0};
 const q=stageM1aPurchaseWithOwnEffectCandidate(purchaseSource,buy).state;
 const economy={world_id:'W',epoch_id:'E',worker:{world_id:'W',epoch_id:'E',actor_id:'P',accounts:{worker:q.buyer}},shop:{revision:q.revision,seller:q.seller,offer:q.offer,inventory:q.inventory,processed:q.processed}};
 const w={...W,player:{...W.player,location_id:care.location_id,transit:null},economy};
 const h=medical.advance(w,medical.open(w,subjects),{end_ms:1000,eligible:eligible(),damage:[hit({w},0,1000,1,'fixture-leg-severe'),hit({w},1,1000,1,'fixture-leg-severe')]});
 const w1={...w,revision:1,now_ms:1000},input={end_ms:6000,eligible:eligible(),damage:[],treatment:{event_id:'H1-TREAT-2',world_id:'W',epoch_id:'E',actor_id:'P',expected_revision:1,injury_id:'H1-1-0',item_id:care.item_id,provider_id:care.provider_id,consent_event_id:'CONSENT',at_ms:6000}};
 const before=JSON.stringify([w1,h.state,input]);
 const result=medical.advance(w1,h.state,input),w2={...w1,revision:2,now_ms:6000,economy:result.economy},shop=result.economy.shop;
 const afterPurchaseSource={...purchaseSource,revision:shop.revision,now_ms:6000,buyer:result.economy.worker.accounts.worker,seller:shop.seller,offer:shop.offer,inventory:shop.inventory,processed:shop.processed};
 const stale={...buy,causal_event_id:'BUY-2',funding:[{source_lot_id:'CASH',transfer_lot_id:'SALE-2',amount_minor:5}],expected_subject_revision:q.revision};
 assert.throws(()=>stageM1aPurchaseWithOwnEffectCandidate(afterPurchaseSource,stale),/stale offer or revision/);
 assert.equal(shop.revision,q.revision+1);
 assert.deepEqual(projectOwnInventory(w),[{item_id:'ECO-SUPPLY',quantity:2},{item_id:care.item_id,quantity:1}]);
 assert.deepEqual(projectOwnInventory(w2),[{item_id:'ECO-SUPPLY',quantity:2}]);
 assert.equal(medical.ownHealth(w2,result.state).health.current,8);
 assert.deepEqual(medical.ownHealth(w2,result.state).limits,['jump','sprint']);
 assert.equal(medical.ownInjuries(w2,result.state)[0].injury_id,'H1-1-1');
 assert.deepEqual(shop.offer,q.offer);assert.deepEqual(shop.seller,q.seller);assert.deepEqual(shop.processed,q.processed);assert.deepEqual(result.economy.worker.accounts.worker,q.buyer);
 assert.equal(JSON.stringify([w1,h.state,input]),before);
 assert.deepEqual(medical.advance(JSON.parse(JSON.stringify(w1)),JSON.parse(JSON.stringify(h.state)),input),result);
 const fresh=stageM1aPurchaseWithOwnEffectCandidate(afterPurchaseSource,{...stale,expected_subject_revision:shop.revision});
 assert.equal(fresh.state.revision,shop.revision+1);assert.equal(fresh.state.inventory.find(i=>i.item_id===care.item_id).quantity,1);
 const replay=stageM1aPurchaseWithOwnEffectCandidate(afterPurchaseSource,buy);
 assert.equal(replay.replayed,true);assert.equal(replay.own_effect,null);assert.deepEqual(replay.state.inventory,shop.inventory);
 for(const change of [e=>{e.worker.world_id='OTHER';},e=>{e.worker.epoch_id='OTHER';},e=>{e.shop.revision=-1;},e=>{e.shop.revision=Number.MAX_SAFE_INTEGER;}]){
  const bad=JSON.parse(JSON.stringify(w1));change(bad.economy);const bytes=JSON.stringify(bad);
  assert.throws(()=>medical.advance(bad,h.state,input),/invalid treatment custody/);assert.equal(JSON.stringify(bad),bytes);
 }
});

test('same-version treatment or natural configuration substitution is rejected on existing state',()=>{
 const care={version:'H1-treatment-review-v1',injury_kind:'fixture-leg-severe',item_id:'FIX-CARE-SUPPLY',provider_id:'FIX-CARE-PROVIDER',location_id:'FIX-CLINIC',duration_ms:5000};
 const medical=createH1HealthReview(policy,care),w={...W,player:{...W.player,location_id:care.location_id,transit:null},economy:{world_id:'W',epoch_id:'E',worker:{world_id:'W',epoch_id:'E',actor_id:'P',accounts:{worker:{owner_id:'P'}}},shop:{revision:0,inventory:[{item_id:care.item_id,quantity:1}]}}};
 const opened=medical.open(w,subjects),injured=medical.advance(w,opened,{end_ms:1000,eligible:eligible(),damage:[hit({w},0,1000,1,'fixture-leg-severe')]});
 const w1={...w,revision:1,now_ms:1000},before=JSON.stringify([w1,injured.state]);
 for(const patch of [{duration_ms:1000},{item_id:'OTHER-SUPPLY'},{provider_id:'OTHER-PROVIDER'},{location_id:'OTHER-CLINIC'}]){
  const alternate=createH1HealthReview(policy,{...care,...patch});
  assert.throws(()=>alternate.ownHealth(w1,injured.state));
  assert.throws(()=>alternate.advance(w1,injured.state,{end_ms:6000,eligible:eligible(),damage:[]}));
 }
 for(const altered of [{...policy,hp_period_ms:1000},{...policy,injury_rules:policy.injury_rules.map(r=>r.kind===care.injury_kind?{...r,limits:['grip']}:r)}]){
  const alternate=createH1HealthReview(altered,care);
  assert.throws(()=>alternate.ownHealth(w1,injured.state));
 }
 const reversed=Object.fromEntries(Object.entries(care).reverse()),same=createH1HealthReview(Object.fromEntries(Object.entries(policy).reverse()),reversed);
 assert.deepEqual(same.ownHealth(w1,JSON.parse(JSON.stringify(injured.state))),medical.ownHealth(w1,injured.state));
 assert.equal(JSON.stringify([w1,injured.state]),before);
});
test('complete policy binding survives serialization and fails closed on missing or altered config',()=>{
 const care={version:'H1-treatment-review-v1',injury_kind:'fixture-leg-severe',item_id:'FIX-CARE-SUPPLY',provider_id:'FIX-CARE-PROVIDER',location_id:'FIX-CLINIC',duration_ms:5000};
 const mutable=JSON.parse(JSON.stringify(care)),medical=createH1HealthReview(policy,mutable),s=medical.open(W,subjects);
 mutable.duration_ms=1;
 assert.deepEqual(medical.ownHealth(W,JSON.parse(JSON.stringify(s))),medical.ownHealth(W,s));
 assert.equal(s.version,'H1-health-treatment-review-v3');
 assert.deepEqual(JSON.parse(s.treatment_config),{health:policy,treatment:care});
 const missing={...s};delete missing.treatment_config;
 assert.throws(()=>medical.ownHealth(W,missing));
 assert.throws(()=>medical.ownHealth(W,{...s,treatment_config:'{}'}));
 assert.throws(()=>medical.ownHealth(W,{...missing,version:'H1-health-treatment-review-v2'}));
 const legacy=H.open(W,subjects);
 assert.equal(legacy.version,'H1-health-review-v1');assert.equal(Object.hasOwn(legacy,'treatment_config'),false);
 assert.throws(()=>H.ownHealth(W,s));
});
