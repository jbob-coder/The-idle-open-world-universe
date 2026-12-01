import test from 'node:test';
import assert from 'node:assert/strict';
import {projectNaturalBalance,NATURAL_BALANCE_POLICY_VERSION} from './natural_balance_progression.mjs';
import {toTick} from './world_calendar.mjs';
const scope={world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P'};
const civil=(year,month=1,day=1)=>({year,month,day,hour:0,minute:0,second:0,millisecond:0});
const birth=civil(1986),start=toTick(civil(2025,1,1));
const origin=(start_ms=start,balance=8,cost=120000)=>({...scope,start_ms,birth_civil:birth,balance,policy:{version:NATURAL_BALANCE_POLICY_VERSION,controlled_ms_per_point:cost}});
const rows=(controls=2)=>[...Array(3).fill('TRAIN_BALANCE'),...Array(controls).fill('TRAIN_CONTROL')];
function frame(start,rows){
 const segments=rows.map((row,i)=>({receipt_bytes:JSON.stringify({...scope,content_version:'m1a-demo-v1',source_row_id:row,source_choice_id:row+'-'+i,receipt_id:'BAL-'+i,start_ms:start+i*60000,end_ms:start+(i+1)*60000,outcome:'completed',own_effects:[],observed_facts:[],visible_counterparty_response:null,activity_view:null,resulting_public_head:{actor_visible_revision:i+1}})}));
 return {view:{...scope,actor_visible_revision:rows.length,now_ms:start+rows.length*60000,location:{anchor_id:'LOC-0001',label:'Apartment B2'},choices:[]},segments};
}
const project=(f,o)=>projectNaturalBalance(f.view,f.segments,o);
test('reviewed-rate input produces only controlled practice growth; exact replay is deterministic',()=>{
 const f=frame(start,rows(3)),o=origin(),bytes=JSON.stringify([f,o]);
 const p=project(f,o);assert.equal(p.age,39);assert.equal(p.natural_balance,9);assert.equal(p.points_gained,1);assert.equal(p.eligible_controlled_ms,180000);assert.equal(p.carry_ms,60000);assert.equal(p.growth_available,true);
 assert.deepEqual(project(f,o),p);assert.equal(JSON.stringify([f,o]),bytes);assert.ok(Object.isFrozen(p));
 const basics=frame(start,Array(7).fill('TRAIN_BALANCE'));assert.equal(project(basics,o).natural_balance,8);assert.equal(project(basics,o).eligible_controlled_ms,0);
});
test('natural ceiling 20 never spills into another attribute or retains spendable overflow',()=>{
 const f=frame(start,rows(5)),p=project(f,origin(start,19,60000));
 assert.equal(p.natural_balance,20);assert.equal(p.points_gained,1);assert.equal(p.carry_ms,0);assert.equal(p.growth_available,false);
 assert.equal(project(f,origin(start,20,60000)).points_gained,0);
});
test('half-open 40th birthday boundary counts only pre-plateau time and retains prior partial credit',()=>{
 const plateau=toTick(civil(2026)),a=plateau-210000,f=frame(a,rows(2)),p=project(f,origin(a));
 assert.equal(p.age,40);assert.equal(p.eligible_controlled_ms,30000);assert.equal(p.plateau_controlled_ms,90000);assert.equal(p.carry_ms,30000);assert.equal(p.natural_balance,8);assert.equal(p.growth_available,false);
 const after=frame(plateau,rows(2));assert.equal(project(after,origin(plateau)).eligible_controlled_ms,0);assert.equal(project(after,origin(plateau)).natural_balance,8);
 const boundary=frame(plateau-240000,rows(2));assert.equal(project(boundary,origin(plateau-240000,8,60000)).natural_balance,9);
});
test('known origin, exact policy and full scoped history are mandatory',()=>{
 const f=frame(start,rows()),o=origin();
 for(const bad of [null,{...o,birth_civil:null},{...o,policy:null},{...o,policy:{...o.policy,controlled_ms_per_point:0}},{...o,policy:{...o.policy,version:'unknown'}},{...o,balance:21},{...o,actor_id:'OTHER'},{...o,start_ms:start-1}])assert.equal(project(f,bad),null);
 const empty=frame(start,[]);assert.equal(project(empty,o).natural_balance,8);
 assert.equal(project(empty,{...o,start_ms:start-1}),null);
 assert.equal(project(frame(start,['TRAIN_CONTROL']),o),null);
 for(const patch of [{receipt_id:'BAL-0'},{actor_id:'OTHER'},{outcome:'refused'},{start_ms:start+180001},{own_effects:[{kind:'reward'}]}]){
  const bad=frame(start,rows());bad.segments[3].receipt_bytes=JSON.stringify({...JSON.parse(bad.segments[3].receipt_bytes),...patch});assert.equal(project(bad,o),null);
 }
});


test('stationary training with contradictory or absent activity_view cannot award natural Balance',()=>{
 const f=frame(start,rows()),o=origin();
 assert.equal(project(f,o).natural_balance,9);
 for(const index of [0,3]){
  for(const activity of [{remaining_mm:500},undefined]){
   const bad=frame(start,rows());
   const receipt=JSON.parse(bad.segments[index].receipt_bytes);
   receipt.activity_view=activity;
   bad.segments[index].receipt_bytes=JSON.stringify(receipt);
   assert.equal(project(bad,o),null);
  }
 }
});
