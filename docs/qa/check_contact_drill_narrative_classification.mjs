// Native synthetic classification tests. These are not receipt admission tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import {previewContactDrillNarrative as preview} from './contact_drill_narrative_review.mjs';
const rows=[
 ['completed_observed',60000,30000,0],
 ['completed_partial',60000,5000,0],
 ['completed_partial',60000,5000,5000],
 ['completed_failed_observed',60000,0,5000],
 ['completed_no_qualifying_evidence',60000,0,0],
 ['interrupted_observed',3000,3000,0],
 ['interrupted_failed_observed',3000,0,3000],
 ['interrupted_no_qualifying_evidence',3000,0,0]
];
const labels=[...new Set(rows.map(row=>row[0]))];
const fixture=([outcome,elapsedMs,qualifiedEffectMs,qualifiedFailedMs])=>({outcome,elapsedMs,qualifiedEffectMs,qualifiedFailedMs,
 qualifyingMs:qualifiedEffectMs+qualifiedFailedMs,masteryDelta:0,
 effects:qualifiedEffectMs?[{}]:[],failedAttempts:qualifiedFailedMs?[{meaningful:true}]:[],
 newlyAvailable:[],mastery:{available:['AB-00001-N01']}});
for(const [i,row] of rows.entries())test(`classification ${i+1}: ${row[0]}`,()=>{
 const stage=fixture(row),before=JSON.stringify(stage);
 for(const label of labels){
  const p=preview({...stage,outcome:label});
  if(label===row[0]){assert.equal(p?.variant_id,'contact-drill.'+label);assert.deepEqual(p.notices,[]);}
  else assert.equal(p,null,`incorrect label accepted: ${label}`);
 }
 assert.equal(JSON.stringify(stage),before);
});
test('zero qualifying practice cannot announce mastery gain',()=>{
 for(const row of rows.filter(r=>r[2]+r[3]===0))assert.equal(preview({...fixture(row),masteryDelta:1}),null);
});
test('completed observation does not invent physical release or material change',()=>{
 const stage=fixture(rows[0]);
 const passage=preview(stage);
 assert.equal(passage.variant_id,'contact-drill.completed_observed');
 assert.equal(passage.text,'You complete the minute of practice, sustaining changes in traction for short intervals. The changes you sustain give you something to compare across the exercise. The practice records temporary changes in traction, not a permanent alteration to the surface.');
 assert.deepEqual(passage.notices,[]);
});
