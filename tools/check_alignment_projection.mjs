import test from 'node:test';
import assert from 'node:assert/strict';
import {projectAlignment,formatAlignmentScore} from './alignment_projection.mjs';
const scope={world_id:'W',epoch_id:'E',audience_id:'PUBLIC',subject_id:'P'};
const rec=(incident_id,contribution=10,extra={})=>({...scope,incident_id,revision:1,status:'confirmed',contribution,evidence_id:'EV-'+incident_id,...extra});
test('no attributed evidence is unknown; allegations and contested claims do not change score',()=>{
 assert.equal(projectAlignment(scope,[]),null);
 assert.equal(projectAlignment(scope,[rec('a',0,{status:'alleged'}),rec('b',0,{status:'contested'})]),null);
 assert.equal(projectAlignment(scope,[rec('a',10),rec('b',0,{status:'alleged'})]),10);
});
test('independent audience scopes cannot receive another witness evidence',()=>{
 const privateScope={...scope,audience_id:'NPC-A'};
 const witnessed={...rec('a',-20),audience_id:'NPC-A'};
 assert.equal(projectAlignment(privateScope,[witnessed]),-20);
 assert.throws(()=>projectAlignment(scope,[witnessed]));
 assert.equal(projectAlignment(scope,[]),null);
});
test('different perceptions coexist without global propagation',()=>{
 const a={...scope,audience_id:'NPC-A'},b={...scope,audience_id:'NPC-B'};
 assert.equal(projectAlignment(a,[{...rec('a',20),audience_id:'NPC-A'}]),20);
 assert.equal(projectAlignment(b,[{...rec('b',-10),audience_id:'NPC-B'}]),-10);
});
test('exact retry and correction replace contribution, not accumulate it',()=>{
 const a=rec('a',-40),b=rec('a',0,{revision:2,status:'withdrawn',evidence_id:'CORRECTION'});
 assert.equal(projectAlignment(scope,[a,a]),-40);
 assert.equal(projectAlignment(scope,[b,a,b]),null);
 const c=rec('a',20,{revision:3,evidence_id:'CORRECTED'});
 assert.equal(projectAlignment(scope,[c,b,a,a]),20);
 assert.throws(()=>projectAlignment(scope,[a,rec('a',20)]));
 assert.throws(()=>projectAlignment(scope,[c,a]));
});
test('bounded aggregation is order independent and does not lose offsetting conduct',()=>{
 const a=[rec('a',100),rec('b',100),rec('c',-100)];
 assert.equal(projectAlignment(scope,a),100);assert.equal(projectAlignment(scope,[...a].reverse()),100);
 assert.equal(projectAlignment(scope,[rec('a',-100),rec('b',-80)]),-100);
 assert.equal(projectAlignment(scope,[rec('a',100),rec('b',-100)]),0);
});
test('invalid, foreign or private data fails closed',()=>{
 for(const r of [rec('a',101),rec('a',-10,{status:'alleged'}),rec('a',1,{world_id:'X'}),rec('a',1,{epoch_id:'X'}),rec('a',1,{subject_id:'X'}),rec('a',1,{private_motive:'secret'}),rec('a',1,{revision:0})])assert.throws(()=>projectAlignment(scope,[r]));
});
test('presentation distinguishes real neutral from unknown, preserves bounds',()=>{
 assert.equal(formatAlignmentScore(0),'0% Neutral');assert.equal(formatAlignmentScore(100),'100% Hero');assert.equal(formatAlignmentScore(-100),'100% Villain');
 for(const v of [undefined,null,'0',NaN,Infinity,-101,101,0.1])assert.equal(formatAlignmentScore(v),null);
});
