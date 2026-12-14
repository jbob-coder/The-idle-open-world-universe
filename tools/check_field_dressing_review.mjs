import test from 'node:test';
import assert from 'node:assert/strict';
import {createH1HealthReview} from './h1_health_review.mjs';
import {openB2EconomyReview,stageB2EconomyReview,economyChoices,economyBalance} from './b2_economy_review.mjs';
import {FIELD_DRESSING_ID,FIELD_DRESSING_ROW,FIELD_DRESSING_VERSION,stageFieldDressing,validFieldDressingReceipt} from './b2_field_dressing_review.mjs';
import {projectOwnInventory} from './own_inventory_custody.mjs';
import {validateM1aScopedReceipt} from './narrative_player_flow.mjs';
import {clockContentVersion} from './b2_m2_receipt_contract.mjs';
import {resolveNovelPassage} from '../mobile/b2_novel.mjs';
import {catalogRows,filterCatalog} from '../mobile/scoped_action_catalog.mjs';
import {projectFieldDressingUse} from '../mobile/owned_inventory_model.mjs';
const scope={world_id:'M1A-FIX',epoch_id:'E-DRESSING-REVIEW',actor_id:'FIX-P'},clone=x=>JSON.parse(JSON.stringify(x));
const policy={version:'H1-synthetic-review-v1',hp_period_ms:3600000,injury_rules:[]};
const eligible=[{actor_id:'FIX-P',allowed:true},{actor_id:'FIX-W',allowed:true}];
const healthStage=createH1HealthReview(policy);
function setup(hp=5){
 const w={version:'m1a-clock-h1-review-v1',world_id:scope.world_id,epoch_id:scope.epoch_id,revision:0,now_ms:100000,player:{actor_id:'FIX-P',location_id:'LOC-0003',transit:null},field_dressing_review:true};
 const finance={version:1,world_id:w.world_id,epoch_id:w.epoch_id,actor_id:'FIX-P',policy_id:'DRESSING-TEST',amount_minor:90};
 w.economy=openB2EconomyReview(w,finance);w.economy.shop.offer.item_id=FIELD_DRESSING_ID;
 w.health=healthStage.open(w,[{actor_id:'FIX-P',current_hp:hp,max_hp:10,initialization_id:'H1-INIT-P'},{actor_id:'FIX-W',current_hp:10,max_hp:10,initialization_id:'H1-INIT-W'}]);
 const bought=stageB2EconomyReview(w.economy,w.player,'BUY_SUPPLY',w.now_ms,w.now_ms+5000,1,finance);
 const h=healthStage.advance(w,w.health,{end_ms:w.now_ms+5000,eligible,damage:[]});
 return {w:{...w,economy:bought.state,health:h.state,revision:1,now_ms:w.now_ms+5000},buy:bought.effects[0]};
}
test('actual purchase, H1 restoration, custody and denial controls',()=>{
 const {w,buy}=setup(),before=clone(w);assert.equal(buy.item_id,FIELD_DRESSING_ID);assert.equal(buy.clean_spent_minor,20);
 assert.equal(economyBalance(w.economy).clean_minor,70);assert.deepEqual(projectOwnInventory(w),[{item_id:FIELD_DRESSING_ID,quantity:1}]);
 assert.match(economyChoices(w.economy,w.player,w.now_ms).find(c=>c.row==='BUY_SUPPLY').label,/field dressing/);
 const staged=stageFieldDressing(w,healthStage,eligible,w.now_ms+5000);assert.deepEqual(w,before);
 assert.deepEqual(staged.effects,[{kind:'field_dressing_used',item_id:FIELD_DRESSING_ID,quantity:1,hp_restored:1}]);
 const next={...w,economy:staged.state,health:staged.health,revision:2,now_ms:w.now_ms+5000};
 assert.equal(healthStage.ownHealth(next,next.health).health.current,6);assert.deepEqual(projectOwnInventory(next),[]);assert.equal(economyBalance(next.economy).clean_minor,70);assert.equal(next.economy.shop.offer.stock,2);
 assert.throws(()=>stageFieldDressing(next,healthStage,eligible,next.now_ms+5000));
 assert.throws(()=>stageFieldDressing({...w,field_dressing_review:false},healthStage,eligible,w.now_ms+5000));
 assert.throws(()=>stageFieldDressing({...w,player:{...w.player,transit:{}}},healthStage,eligible,w.now_ms+5000));
 assert.throws(()=>stageFieldDressing({...w,encounter:{phase:'active'}},healthStage,eligible,w.now_ms+5000));
 const full=setup(10).w;assert.throws(()=>stageFieldDressing(full,healthStage,eligible,full.now_ms+5000));assert.equal(projectOwnInventory(full)[0].quantity,1);
 const old=clone(w);old.economy.shop.offer.item_id='ECO-SUPPLY';old.economy.shop.inventory[0].item_id='ECO-SUPPLY';assert.throws(()=>stageFieldDressing(old,healthStage,eligible,old.now_ms+5000));
 assert.throws(()=>stageFieldDressing({...w,epoch_id:'FOREIGN'},healthStage,eligible,w.now_ms+5000));
});
test('typed receipt, second-person result and current Health action guidance',()=>{
 const r={...scope,receipt_id:'RCPT-USE',command_id:'USE',source_choice_id:FIELD_DRESSING_ROW+'-1',source_row_id:FIELD_DRESSING_ROW,start_ms:105000,end_ms:110000,outcome:'completed',visible_event_ids:['FIX-PLAYER-2'],observed_facts:[],own_effects:[{kind:'field_dressing_used',item_id:FIELD_DRESSING_ID,quantity:1,hp_restored:1}],visible_counterparty_response:null,activity_view:null,resulting_public_head:{actor_visible_revision:2},content_version:FIELD_DRESSING_VERSION};
 const binding={...scope,command_id:'USE',choice_id:r.source_choice_id,row_id:r.source_row_id,actor_visible_revision:1,prepared_ms:r.start_ms};
 assert.equal(clockContentVersion(FIELD_DRESSING_ROW),FIELD_DRESSING_VERSION);assert.ok(validFieldDressingReceipt(r));assert.deepEqual(validateM1aScopedReceipt(r,binding),r);
 assert.match(resolveNovelPassage({text:'fallback',receipt_bytes:JSON.stringify(r)}).text,/^You use one field dressing and recover 1 HP/);
 for(const patch of [{content_version:'m1a-demo-v1'},{own_effects:[{...r.own_effects[0],quantity:2}]},{own_effects:[{...r.own_effects[0],hp_restored:3}]},{end_ms:109999}])assert.throws(()=>validateM1aScopedReceipt({...r,...patch},binding));
 const view={revision:1,choices:[{id:FIELD_DRESSING_ROW+'-1',label:'Use a field dressing',expected_duration_ms:5000}],ownStatus:{inventory:[{item_id:FIELD_DRESSING_ID,quantity:1}]}};
 assert.equal(filterCatalog(catalogRows(view),{category:'Health'}).length,1);assert.equal(projectFieldDressingUse(view).label,'Use a field dressing');assert.equal(projectFieldDressingUse(view,{pending:true}),null);assert.equal(projectFieldDressingUse({...view,revision:2}),null);assert.equal(projectFieldDressingUse({...view,ownStatus:{inventory:[]}}),null);
});
