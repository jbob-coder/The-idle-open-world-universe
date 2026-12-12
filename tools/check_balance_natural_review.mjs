import test from 'node:test';
import assert from 'node:assert/strict';
import {BALANCE_REVIEW_POLICY,createBalanceProgressReview,validOwnBalanceProgress,advanceFoundation} from './b2_training.mjs';
const w0={world_id:'M1A-FIX',epoch_id:'BALANCE-REVIEW-A',player:{actor_id:'FIX-P',location_id:'LOC-0001',transit:null},revision:0,now_ms:0};
const T=createBalanceProgressReview(BALANCE_REVIEW_POLICY);
const receipt=(w,row,end=w.now_ms+(row.startsWith('TRAIN_')?60000:5000))=>({world_id:w.world_id,epoch_id:w.epoch_id,actor_id:w.player.actor_id,source_row_id:row,source_choice_id:row+'-'+w.revision,resulting_public_head:{actor_visible_revision:w.revision+1},start_ms:w.now_ms,end_ms:end,outcome:'completed',own_effects:[],visible_counterparty_response:null,observed_facts:[],activity_view:null});
function open(){return {w:w0,s:T.open(w0),foundation:0,last:null};}
function action(x,row){const r=receipt(x.w,row),s=T.advance(x.w,x.s,r,x.foundation,x.last);return {w:{...x.w,revision:x.w.revision+1,now_ms:r.end_ms},s,foundation:advanceFoundation(x.foundation,row),last:row==='TRAIN_CONTROL'?r.end_ms:x.last};}
test('natural value advances only on qualifying committed practice and changes eligibility',()=>{
 let x=open();assert.equal(T.own(x.w,x.s).value,7);assert.equal(T.allowsControl(x.w,x.s),false);
 for(let i=0;i<3;i++)x=action(x,'TRAIN_BALANCE');
 assert.equal(x.foundation,3);assert.equal(x.s.value,7);assert.equal(x.s.credit,3);
 assert.throws(()=>action(x,'TRAIN_CONTROL'),/not eligible/);
 x=action(x,'TRAIN_BALANCE');assert.equal(x.s.value,8);assert.equal(x.s.credit,0);assert.equal(T.allowsControl(x.w,x.s),true);
 const a=action(x,'TRAIN_BALANCE');assert.equal(a.s.value,8);assert.equal(a.s.credit,0);
 x=action(x,'TRAIN_CONTROL');assert.equal(x.s.credit,1);assert.throws(()=>action(x,'TRAIN_CONTROL'),/not eligible/);
 for(let i=0;i<12;i++)x=action(x,'WAIT');
 assert.equal(x.s.credit,1);
 for(let i=0;i<3;i++){x=action(x,'TRAIN_CONTROL');for(let j=0;j<12;j++)x=action(x,'WAIT');}
 assert.equal(x.s.value,9);assert.equal(x.s.credit,0);
});
test('bounded natural cap, deterministic replay and no growth from unrelated time',()=>{
 let x=open();for(let i=0;i<4;i++)x=action(x,'TRAIN_BALANCE');
 for(let i=0;i<50;i++){x=action(x,'TRAIN_CONTROL');for(let j=0;j<12;j++)x=action(x,'WAIT');}
 assert.equal(x.s.value,20);assert.equal(x.s.credit,0);assert.equal(T.own(x.w,x.s).required,0);
 assert.deepEqual(action(JSON.parse(JSON.stringify(x)),'WAIT'),action(x,'WAIT'));
 assert.equal(x.s.value,20);
});
test('scope, interruption, invalid policy and malformed status fail closed',()=>{
 const x=open(),r=receipt(x.w,'TRAIN_BALANCE'),before=JSON.stringify(x);
 for(const patch of [{epoch_id:'OTHER'},{actor_id:'OTHER'},{source_choice_id:'TRAIN_BALANCE-9'},{outcome:'interrupted'},{end_ms:59999},{own_effects:[{kind:'reward'}]}])assert.throws(()=>T.advance(x.w,x.s,{...r,...patch},0,null));
 assert.throws(()=>T.advance({...x.w,player:{...x.w.player,transit:{}}},x.s,r,0,null));
 assert.throws(()=>createBalanceProgressReview({...BALANCE_REVIEW_POLICY,initial:8}));
 assert.throws(()=>T.open({...x.w,epoch_id:'OTHER'}));
 const p=T.own(x.w,x.s),scope={world_id:x.w.world_id,epoch_id:x.w.epoch_id,actor_id:'FIX-P',revision:0};
 assert.equal(validOwnBalanceProgress(p,scope),true);
 for(const patch of [{value:21},{credit:4},{required:0},{revision:1},{actor_id:'N'},{age:12}])assert.equal(validOwnBalanceProgress({...p,...patch},scope),false);
 assert.equal(JSON.stringify(x),before);
});

test('admitted policy is immutable even if caller changes its input object',()=>{
 const supplied={...BALANCE_REVIEW_POLICY},stage=createBalanceProgressReview(supplied);
 supplied.initial=20;supplied.control_min=7;supplied.steps_per_increase=1;
 const s=stage.open(w0);assert.equal(stage.own(w0,s).value,7);assert.equal(stage.allowsControl(w0,s),false);
 const a=stage.advance(w0,s,receipt(w0,'TRAIN_BALANCE'),0,null);assert.equal(a.value,7);assert.equal(a.credit,1);
});
