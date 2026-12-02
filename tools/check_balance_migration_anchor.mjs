// TEST-ONLY oracle for #254 non-genesis migration anchor; never import into gameplay.
// Source dependencies: #254 d474cfce. Fixture numbers and prospective-only credit
// are a review proposal, not approved balance. Trusted anchor creation/reload is
// simulated; exact receipt bytes are an oracle, not a proposed production storage format.
import test from 'node:test';
import assert from 'node:assert/strict';
import {projectB2Exploration} from './b2_chronicle.mjs';
import {projectB2PracticeHistory} from './b2_practice_history.mjs';
import {BALANCE_PRACTICE_MS,CONTROL_PRACTICE_ROW} from './b2_training.mjs';
import {MAX_TICK,toTick} from './world_calendar.mjs';

const scope={world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P'};
const scopeKeys=Object.keys(scope);
const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const tick=v=>Number.isSafeInteger(v)&&v>=0&&v<=MAX_TICK;
const sameScope=(a,b)=>scopeKeys.every(k=>a?.[k]===b?.[k]);
const checked=(view,segments)=>{
 const exploration=projectB2Exploration(view,segments);
 return projectB2PracticeHistory(view,segments,exploration);
};
// Authority is the host's validated, committed checkpoint, not a player-supplied
// object. The oracle copies the relevant values; persistence/authentication TBD.
function bindAnchor(checkpoint,policy){
 if(!exact(policy,['version','baseline','rate_ms'])||policy.version!=='anchor-qa-v1'||
    !Number.isSafeInteger(policy.baseline)||policy.baseline<0||policy.baseline>20||
    !Number.isSafeInteger(policy.rate_ms)||policy.rate_ms<BALANCE_PRACTICE_MS||policy.rate_ms>MAX_TICK||
    !checked(checkpoint?.view,checkpoint?.segments))return null;
 const {view,segments}=checkpoint;
 const authority=Object.freeze({...Object.fromEntries(scopeKeys.map(k=>[k,view[k]])),
  revision:view.actor_visible_revision,tick:view.now_ms,baseline:policy.baseline,rate_ms:policy.rate_ms,
  policy_version:policy.version,prefix:Object.freeze(segments.map(s=>s.receipt_bytes))});
 return Object.freeze({project(frame){
  const {view,segments}=frame??{};
  if(!sameScope(view,authority)||!tick(view?.now_ms)||view.now_ms<authority.tick||
    !Array.isArray(segments)||segments.length<authority.revision||
    !authority.prefix.every((bytes,i)=>segments[i]?.receipt_bytes===bytes))return null;
  const history=checked(view,segments);
  if(!history)return null;
  const suffix=segments.slice(authority.revision);
  if(suffix.length?JSON.parse(suffix[0].receipt_bytes).start_ms!==authority.tick:view.now_ms!==authority.tick)return null;
  let eligible=0;
  for(const s of suffix)if(JSON.parse(s.receipt_bytes).source_row_id===CONTROL_PRACTICE_ROW)eligible+=BALANCE_PRACTICE_MS;
  if(!Number.isSafeInteger(eligible)||eligible>history.total_ms||eligible>view.now_ms-authority.tick)return null;
  const gained=Math.min(20-authority.baseline,Math.floor(eligible/authority.rate_ms));
  const value=authority.baseline+gained;
  return Object.freeze({value,gained,eligible_ms:eligible,carry_ms:value===20?0:eligible-gained*authority.rate_ms,
    anchor_revision:authority.revision,policy_version:authority.policy_version});
 }});
}
const start=toTick({year:2025,month:1,day:1,hour:0,minute:0,second:0,millisecond:0});
const rows=['TRAIN_BALANCE','TRAIN_BALANCE','TRAIN_BALANCE','TRAIN_CONTROL','TRAIN_CONTROL'];
const policy=(baseline=8,rate_ms=120000)=>({version:'anchor-qa-v1',baseline,rate_ms});
const frame=(actions=rows)=>({view:{...scope,actor_visible_revision:actions.length,now_ms:start+actions.length*60000,location:{anchor_id:'LOC-0001',label:'Apartment B2'},choices:[]},segments:actions.map((row,i)=>({receipt_bytes:JSON.stringify({...scope,content_version:'m1a-demo-v1',source_row_id:row,source_choice_id:row+'-'+i,receipt_id:'R-'+i,start_ms:start+i*60000,end_ms:start+(i+1)*60000,outcome:'completed',own_effects:[],observed_facts:[],visible_counterparty_response:null,activity_view:null,resulting_public_head:{actor_visible_revision:i+1}})}))});
const more=['WAIT_MINUTE','TRAIN_CONTROL','WAIT_MINUTE','TRAIN_CONTROL'];
const mutate=(f,i,patch)=>{f.segments[i].receipt_bytes=JSON.stringify({...JSON.parse(f.segments[i].receipt_bytes),...patch});return f;};

test('nonzero migration anchor retains full history but credits only suffix',()=>{
 const before=frame(),oracle=bindAnchor(before,policy());
 assert.ok(oracle);assert.equal(oracle.project(before).value,8);
 const full=frame([...rows,...more]);const result=oracle.project(full);
 assert.equal(result.anchor_revision,5);assert.equal(result.eligible_ms,120000);assert.equal(result.gained,1);assert.equal(result.value,9);assert.equal(result.carry_ms,0);
 assert.equal(full.segments.length,9);assert.deepEqual(oracle.project(full),result);
});
test('trusted origin snapshot prevents input mutation and rate substitution',()=>{
 const before=frame(),p=policy(),oracle=bindAnchor(before,p);
 const full=frame([...rows,...more]),expected=oracle.project(full);
 p.baseline=19;p.rate_ms=60000;before.segments[0].receipt_bytes='tampered';before.view.now_ms=0;
 assert.deepEqual(oracle.project(full),expected);assert.equal(expected.value,9);
 assert.ok(Object.isFrozen(oracle));assert.ok(Object.isFrozen(expected));
});
test('prefix identity and scope mismatch fail without truncating history',()=>{
 const oracle=bindAnchor(frame(),policy());
 const full=frame([...rows,...more]);
 assert.equal(oracle.project(mutate(frame([...rows,...more]),0,{receipt_id:'NEW-ID'})),null);
 assert.equal(oracle.project({...full,segments:full.segments.slice(5)}),null);
 assert.equal(oracle.project(frame(rows.slice(0,4))),null);
 assert.equal(oracle.project({...full,view:{...full.view,epoch_id:'E2'}}),null);
 assert.equal(oracle.project({...full,view:{...full.view,actor_id:'OTHER'}}),null);
});
test('duplicate or malformed suffix cannot produce growth',()=>{
 const oracle=bindAnchor(frame(),policy());
 assert.equal(oracle.project(mutate(frame([...rows,...more]),6,{receipt_id:'R-3'})),null);
 assert.equal(oracle.project(mutate(frame([...rows,...more]),6,{activity_view:{remaining_mm:5}})),null);
 assert.equal(oracle.project(mutate(frame([...rows,...more]),6,{start_ms:start+360001})),null);
 assert.equal(oracle.project(frame([...rows,'WAIT_MINUTE'])).eligible_ms,0);
 assert.equal(oracle.project(frame([...rows,'WAIT_MINUTE','TRAIN_CONTROL'])).carry_ms,60000);
});
test('cap and simulated reopen reproduce exact values; no age proxy',()=>{
 const full=frame([...rows,...more]);
 const a=bindAnchor(frame(),policy(19,60000)),b=bindAnchor(frame(),policy(19,60000));
 const result=a.project(full);assert.equal(result.value,20);assert.equal(result.carry_ms,0);
 assert.deepEqual(result,b.project(full));assert.equal(Object.hasOwn(result,'age'),false);
 for(const bad of [null,{...policy(),age:17},{...policy(),baseline:21},{...policy(),rate_ms:0}])assert.equal(bindAnchor(frame(),bad),null);
});
test('genesis anchor uses prior foundation rules; incomplete foundation cannot award',()=>{
 const oracle=bindAnchor(frame([]),policy());
 assert.equal(oracle.project(frame(['TRAIN_CONTROL'])),null);
 assert.equal(oracle.project(frame(rows)).value,9);
 const partial=bindAnchor(frame(rows.slice(0,2)),policy());
 assert.equal(partial.project(frame(rows)).value,9);
});
