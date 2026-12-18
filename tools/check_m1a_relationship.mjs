import test from 'node:test';
import assert from 'node:assert/strict';
import {openB2Relationship,advanceB2Relationship,b2RelationshipPreview,projectB2RelationshipFeedback} from './m1a_relationship.mjs';
const npc={world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-W',opening_ms:0};
const receipt=(id,row,start,outcome='completed',patch={})=>({receipt_id:'RCPT-'+id,world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P',source_row_id:row,start_ms:start,end_ms:start+5000,outcome,visible_counterparty_response:outcome==='failed_actual'?null:{source_id:'LOBBY-PERSON',text:'Reply'},...patch});
test('familiarity is recognition, not rapport; no response grants nothing',()=>{
 const first=openB2Relationship(npc),failed=advanceB2Relationship(first,receipt('A','GREET',0,'failed_actual'));
 assert.equal(failed.familiarity,0);assert.equal(first.last_receipt_id,null);
 const recognized=advanceB2Relationship(failed,receipt('B','GREET_AGAIN',5000,'refused'));
 assert.equal(recognized.familiarity,1);assert.equal(recognized.rapport,0);assert.equal(recognized.familiarity_evidence,'RCPT-B');
 const repeated=advanceB2Relationship(recognized,receipt('C','GREET_AGAIN',10000));
 assert.equal(repeated.familiarity,1);assert.equal(repeated.familiarity_evidence,'RCPT-B');
});
test('accepted conversation only once per civil completion day; refusals neutral',()=>{
 let x=openB2Relationship(npc);
 x=advanceB2Relationship(x,receipt('D','GREET',0));
 x=advanceB2Relationship(x,receipt('E','TALK',5000,'refused'));assert.equal(x.rapport,0);
 x=advanceB2Relationship(x,receipt('F','TALK',10000));assert.equal(x.rapport,1);
 x=advanceB2Relationship(x,receipt('G','TALK',15000));assert.equal(x.rapport,1);assert.equal(x.last_rapport_evidence,'RCPT-F');assert.equal(x.last_rapport_ms,15000);
 x=advanceB2Relationship(x,receipt('H','TALK',86400000-5000));assert.equal(x.rapport,2);assert.equal(x.last_rapport_evidence,'RCPT-H');
 x=advanceB2Relationship(x,receipt('I','TALK',86400000,'refused'));assert.equal(x.rapport,2);
});
test('foreign scope, repeated evidence, chronology and false response shape fail closed',()=>{
 const r=receipt('A','GREET',0),x=advanceB2Relationship(openB2Relationship(npc),r);
 for(const patch of [{world_id:'OTHER'},{epoch_id:'E2'},{actor_id:'OTHER'},{start_ms:0},{visible_counterparty_response:{source_id:'OTHER',text:'Hi'}},{visible_counterparty_response:null},{receipt_id:'RCPT-A'},{source_row_id:'WAIT'}])
  assert.throws(()=>advanceB2Relationship(x,receipt('B','TALK',5000,'completed',patch)),/invalid relationship evidence/);
 assert.throws(()=>openB2Relationship({...npc,actor_id:'OTHER'}));
});
test('previews report conditional deltas, never totals; day rollover matches commit rule',()=>{
 let x=openB2Relationship(npc);
 assert.match(b2RelationshipPreview(x,'GREET',5000),/Familiarity \+1 if/);
 x=advanceB2Relationship(x,receipt('A','GREET',0,'refused'));
 assert.match(b2RelationshipPreview(x,'GREET_AGAIN',10000),/Familiarity \+0/);
 assert.match(b2RelationshipPreview(x,'TALK',10000),/Rapport \+1 if/);
 x=advanceB2Relationship(x,receipt('B','TALK',5000));
 assert.match(b2RelationshipPreview(x,'TALK',15000),/Rapport \+0/);
 assert.match(b2RelationshipPreview(x,'TALK',86400000),/Rapport \+1 if/);
 assert.equal(b2RelationshipPreview(x,'WAIT',15000),null);
});

test('committed visible feedback uses the existing reducer without exposing totals or changing history',()=>{
 const rs=[receipt('A','GREET',0,'failed_actual'),receipt('B','GREET_AGAIN',5000,'refused'),receipt('C','TALK',10000,'completed'),receipt('D','TALK',15000,'completed'),receipt('E','TALK',20000,'refused'),receipt('F','WAIT',25000,'completed')];
 rs[5].visible_counterparty_response=null;rs[5].end_ms=86400000-5000;
 rs.push(receipt('G','TALK',86400000-5000));
 const segments=rs.map((r,i)=>({key:'K'+i,receipt_bytes:JSON.stringify({...r,source_choice_id:r.source_row_id+'-'+i,content_version:'m1a-demo-v1',resulting_public_head:{actor_visible_revision:i+1}})}));
 const v={world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P',now_ms:86400000,actor_visible_revision:segments.length};
 const bytes=JSON.stringify(segments),feedback=projectB2RelationshipFeedback(v,segments);
 assert.deepEqual([...feedback],[['K0','Familiarity +0.'],['K1','Familiarity +1 (recognition, not friendship).'],['K2','Rapport +1.'],['K3','Rapport +0.'],['K4','Rapport +0.'],['K6','Rapport +1.']]);
 assert.equal(JSON.stringify(segments),bytes);assert.equal(feedback.has('K5'),false);assert.deepEqual([...projectB2RelationshipFeedback(v,segments)],[...feedback]);
 assert.equal(projectB2RelationshipFeedback({...v,epoch_id:'OTHER'},segments),null);assert.equal(projectB2RelationshipFeedback({...v,now_ms:v.now_ms+1},segments),null);assert.equal(projectB2RelationshipFeedback(v,segments.slice(1)),null);
 for(const change of [r=>r.epoch_id='OTHER',r=>r.source_choice_id='TALK-99',r=>r.content_version='unknown',r=>r.receipt_id='RCPT-B',r=>r.start_ms++,r=>r.visible_counterparty_response={source_id:'OTHER',text:'Reply'}]){
  const bad=JSON.parse(bytes),r=JSON.parse(bad[2].receipt_bytes);change(r);bad[2].receipt_bytes=JSON.stringify(r);assert.equal(projectB2RelationshipFeedback(v,bad),null);
 }
 assert.equal(projectB2RelationshipFeedback(v,[...segments.slice(0,2),{...segments[2],key:'K1'},...segments.slice(3)]),null);
});
