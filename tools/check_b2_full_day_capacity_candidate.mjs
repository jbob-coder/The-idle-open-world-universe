// M1 named capacity blocker, not a full-day benchmark or gameplay rule.
// Character lower bound excludes player receipts, fixed NPC fields and punctuation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {toTick} from './world_calendar.mjs';
import {canonicalWorldJson as canon} from './world_persistence_reference.mjs';
import {openM1aNpc,stageM1aWork,stageM1aRefusal} from './npc_life_m1a.mjs';
import {decideM1aNpcIntent} from './m1a_npc_intents.mjs';
import {openNpcClockWindows,stageNpcClockWindows} from './m1a_npc_clock_windows.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const gatewaySource=readFileSync(new URL('./m1a_demo_gateway.mjs',import.meta.url),'utf8');
const t=toTick(fixture.opening_civil),STEP=5000,DAY=86400000;
const fresh=()=>openM1aNpc(fixture,{world_id:'M1A-FIX',epoch_id:'E1',region_id:'FIX-REGION',reservation_id:'FIX-RESERVATION',generation_version:'g1',opening_key:fixture.opening_key,opening_ms:t,opening_event_id:'FIX-OPEN-ENDOW'});
const scope=n=>({world_id:n.world_id,epoch_id:n.epoch_id,actor_id:n.actor_id,causal_event_id:'FIX-CLOCK-1',expected_subject_revision:n.revision});
function footprint(n){
 const row=n.allocations[0]??n.decisions[0],[key,value]=Object.entries(n.processed)[0];
 return canon(row).length+canon(key).length+1+canon(value).length;
}
test('actual first hour retains one permanent event and fingerprint per five-second window',()=>{
 let npc=fresh(),s={npc,cursor:openNpcClockWindows(npc)};
 const observations=[];
 for(let i=1;i<=2;i++){
  s=stageNpcClockWindows(s,{start_ms:s.cursor.observed_ms,end_ms:t+i*1800000});
  const n=s.npc;
  assert.equal(n.allocations.length+n.decisions.length,i*360);
  assert.equal(Object.keys(n.processed).length,i*360);
  assert.equal(n.revision,i*360);
  observations.push({minutes:i*30,allocations:n.allocations.length,decisions:n.decisions.length,chars:canon(n).length,earned_minor:n.agreement.earned_minor});
 }
 assert.deepEqual(observations,[{minutes:30,allocations:324,decisions:36,chars:144492,earned_minor:810},{minutes:60,allocations:324,decisions:396,chars:234492,earned_minor:810}]);
 console.log('Measured first-hour fixture samples:',JSON.stringify(observations));
});
test('unchanged Clock fixture cannot retain a 24h history under current gateway size cap',()=>{
 const npc=fresh(),a=npc.agreement;
 const work=stageM1aWork(npc,{...scope(npc),activity_id:'ACT-WORK-1',agreement_id:a.id,agreement_version:a.version,employer_entity_id:a.employer_entity_id,employer_account_id:a.employer_account_id,worksite_id:a.worksite_id,start_ms:t,end_ms:t+STEP,eligible_elapsed_ms:STEP,authorization_evidence_id:a.accepted_event_id,task_evidence_id:a.task_id}).state;
 const refusal=stageM1aRefusal(npc,{...scope(npc),at_ms:t+STEP,opportunity_id:'FIX-WORK-OP',decision_id:'FIX-REST'}).state;
 assert.equal(footprint(work),402);assert.equal(footprint(refusal),240);
 // Actual policy depends on the rolling-work pressure integer 0..10.
 // With fixed fixture location/condition/knowledge/agreement, work is feasible:
 // work score = 110 - 7p (>=40), so a work/refusal event is always selected.
 // Sample every possible pressure using valid chronological own-work intervals.
 for(let p=0;p<=10;p++){
  const n=fresh(),now=t+3600000;
  if(p>0)n.allocations=[{start_ms:now-p*180000,end_ms:now}];
  assert.ok(['work','refuse'].includes(decideM1aNpcIntent(n,{start_ms:now,end_ms:now+STEP})));
 }
 // Actual work/refusal serializers retain the entry AND the fingerprint.
 // In this fixed fixture IDs and integer time/revision fields cannot become shorter
 // than the first event; no clock reducer deletes either record.
 const minimum=Math.min(footprint(work),footprint(refusal));
 const cap=Number(gatewaySource.match(/const MAX_CHECKPOINT_CHARS=(\d+);/)?.[1]);
 assert.equal(cap,3000000);
 assert.match(gatewaySource,/if\(nextBytes\.length>=MAX_CHECKPOINT_CHARS\)return \{status:'rejected'\}/);
 const windows=DAY/STEP,lowerBound=minimum*windows,maxWindows=Math.floor((cap-1)/minimum);
 assert.equal(windows,17280);assert.equal(lowerBound,4147200);assert.ok(lowerBound>=cap);
 assert.equal(maxWindows,12499);
 console.log('Conservative NPC-only full-day bound:',JSON.stringify({minimum,windows,lowerBound,cap,maxWindows,maxElapsedMs:maxWindows*STEP}));
});
