import test from 'node:test';
import assert from 'node:assert/strict';
import {openB2Relationship,advanceB2Relationship,b2RelationshipPreview} from './m1a_relationship.mjs';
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
