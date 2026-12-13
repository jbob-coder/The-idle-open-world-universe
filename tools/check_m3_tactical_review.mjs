import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createH1HealthReview} from './h1_health_review.mjs';
import {createM3EncounterReview,validTacticalReceipt,validTacticalEffect,tacticalVersion} from './m3_encounter_review.mjs';
import {validateM1aScopedReceipt} from './narrative_player_flow.mjs';
import {clockContentVersion} from './b2_m2_receipt_contract.mjs';
import {resolveNovelPassage} from '../mobile/b2_novel.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const H=createH1HealthReview(read('../data/health/h1_synthetic_policy.review.json')),definition=read('../data/combat/m3_tactical_fixture.review.json');
const subjects=[{actor_id:'FIX-P',current_hp:10,max_hp:10,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:10,max_hp:10,initialization_id:'INIT-W'}],eligible=subjects.map(s=>({actor_id:s.actor_id,allowed:true}));
const copy=x=>JSON.parse(JSON.stringify(x));
const ENTER='M3_TACTICAL_ENTER',STRIKE='M3_TACTICAL_STRIKE',GUARD='M3_TACTICAL_GUARD',WITHDRAW='M3_TACTICAL_WITHDRAW';
function run(threats=definition.threats,epoch='M3-TACTICAL-A',people=subjects){
 const M=createM3EncounterReview({...definition,threats},H),world={world_id:'M1A-FIX',epoch_id:epoch,revision:0,now_ms:86400000,player:{actor_id:'FIX-P',location_id:'LOC-0003',transit:null}};
 let x={world,encounter:M.open(world),health:H.open(world,people)};
 const availability=(overrides={})=>({world_id:x.world.world_id,epoch_id:x.world.epoch_id,revision:x.world.revision,actor_id:'FIX-P',partner_id:'FIX-W',location_id:'LOC-0003',present:true,consented:true,contact_available:true,...overrides});
 const choices=overrides=>M.choices(x.world,x.encounter,x.health,availability(overrides));
 function act(row,overrides={},ms=5000){const w=x.world,before=JSON.stringify(x),end=w.now_ms+ms,out=M.advance(w,x.encounter,x.health,{row_id:row,end_ms:end,availability:availability(overrides),eligible});
  assert.equal(JSON.stringify(x),before);x={world:{...w,revision:w.revision+1,now_ms:end},...out};
  if(!out.outcome)return {out};
  const receipt={receipt_id:'R-'+w.revision,command_id:'C-'+w.revision,world_id:w.world_id,epoch_id:w.epoch_id,actor_id:'FIX-P',source_choice_id:row+'-'+w.revision,source_row_id:row,start_ms:w.now_ms,end_ms:end,outcome:'completed',visible_event_ids:['EV-'+w.revision],observed_facts:[],own_effects:[out.outcome],visible_counterparty_response:null,activity_view:null,resulting_public_head:{actor_visible_revision:w.revision+1},content_version:clockContentVersion(row)};
  const binding={command_id:receipt.command_id,choice_id:receipt.source_choice_id,row_id:row,world_id:w.world_id,epoch_id:w.epoch_id,actor_id:'FIX-P',actor_visible_revision:w.revision,prepared_ms:w.now_ms};
  assert.equal(validTacticalReceipt(receipt),true);assert.deepEqual(validateM1aScopedReceipt(receipt,binding),receipt);
  const prose=resolveNovelPassage({receipt_bytes:JSON.stringify(receipt),text:'fallback'});assert.ok(prose.variant_id);assert.equal(prose.reason,null);
  return {out,receipt,binding,prose};
 }
 return {act,choices,state:()=>x};
}
test('observable threat order changes actual H1 outcome',()=>{
 const a=run(),b=run(['heavy','light','opening'],'M3-TACTICAL-B');
 assert.deepEqual(a.choices().map(c=>c.row_id),[ENTER]);
 assert.deepEqual(a.choices({consented:false}),[]);assert.deepEqual(a.choices({contact_available:false}),[]);
 assert.match(a.act(ENTER).prose.text,/quick strike/);assert.match(b.act(ENTER).prose.text,/stronger strike/);
 assert.ok(a.choices().find(c=>c.row_id===STRIKE).label.includes('quick'));assert.ok(b.choices().find(c=>c.row_id===STRIKE).label.includes('stronger'));
 const light=a.act(STRIKE),heavy=b.act(STRIKE);
 assert.equal(light.out.ownHealth.health.current,9);assert.equal(heavy.out.ownHealth.health.current,7);
 assert.equal(light.out.outcome.own_injury_added,false);assert.equal(heavy.out.outcome.own_injury_added,true);assert.match(heavy.prose.text,/minor leg injury/);
 assert.match(a.act(GUARD).prose.text,/lowers their guard/);assert.match(b.act(GUARD).prose.text,/lowers their guard/);
 const aa=a.act(STRIKE),bb=b.act(STRIKE);
 assert.equal(aa.out.outcome.own_hp_lost,0);assert.equal(aa.out.outcome.landed_strike,true);assert.equal(aa.out.outcome.ending,'completed');
 assert.equal(aa.out.ownHealth.health.current,9);assert.equal(bb.out.ownHealth.health.current,7);
 assert.equal(aa.out.health.actors[1].current_hp,8);assert.equal(bb.out.health.actors[1].current_hp,8);
 assert.deepEqual(a.choices(),[]);assert.throws(()=>a.act(ENTER));
});
test('scope, consent, duration, nonfatal admission, withdrawal and recovery',()=>{
 assert.throws(()=>run(definition.threats,'OTHER'));assert.throws(()=>run(['light','light','opening']));
 const a=run();assert.throws(()=>a.act(STRIKE));assert.throws(()=>a.act(ENTER,{consented:false}));assert.throws(()=>a.act(ENTER,{},6000));
 a.act(ENTER);assert.throws(()=>a.act('M3_EXCHANGE'));assert.throws(()=>a.act('WAIT'));assert.throws(()=>a.act(STRIKE,{revision:99}));
 assert.deepEqual(a.choices({present:false}).map(c=>c.row_id),[WITHDRAW]);assert.throws(()=>a.act(STRIKE,{contact_available:false}));
 const ended=a.act(WITHDRAW,{present:false});assert.equal(ended.out.outcome.ending,'withdrawn');assert.equal(ended.out.ownHealth.health.current,10);
 const low=run(['heavy','light','opening'],'M3-TACTICAL-B',[{...subjects[0],current_hp:3},subjects[1]]);
 low.act(ENTER);assert.ok(!low.choices().some(c=>c.row_id===STRIKE));low.act(GUARD);assert.ok(low.choices().some(c=>c.row_id===STRIKE));
 const recover=run(['heavy','light','opening'],'M3-TACTICAL-B');recover.act(ENTER);recover.act(STRIKE);recover.act(WITHDRAW);
 const restored=recover.act('WAIT',{},180000);assert.equal(restored.out.ownHealth.health.current,10);assert.deepEqual(restored.out.ownHealth.limits,[]);
});
test('receipt tampering and legacy version confusion rejected',()=>{
 const a=run();a.act(ENTER);const {receipt,binding}=a.act(STRIKE);
 const edits=[r=>r.epoch_id='OTHER',r=>r.content_version='m3-sparring-review-v1',r=>r.own_effects[0].next_threat='opening',r=>r.own_effects[0].own_hp_lost=0,r=>r.own_effects[0].own_injury_added=true,r=>r.own_effects[0].landed_strike=false,r=>r.own_effects[0].secret='FIX-W',r=>r.end_ms+=1,r=>r.own_effects[0].ending='completed'];
 for(const edit of edits){const r=copy(receipt);edit(r);assert.equal(validTacticalReceipt(r),false);assert.throws(()=>validateM1aScopedReceipt(r,{...binding,epoch_id:r.epoch_id}));assert.equal(resolveNovelPassage({receipt_bytes:JSON.stringify(r),text:'fallback'}).variant_id,null);}
 assert.equal(clockContentVersion('M3_EXCHANGE'),'m3-sparring-review-v1');assert.equal(clockContentVersion(STRIKE),tacticalVersion);
 assert.equal(validTacticalEffect({...receipt.own_effects[0],action:'M3_EXCHANGE'}),false);
});
