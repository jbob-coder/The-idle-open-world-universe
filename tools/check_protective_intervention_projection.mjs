import test from 'node:test';
import assert from 'node:assert/strict';
import {projectB2Exploration} from './b2_chronicle.mjs';
import {projectB2DailyActivity} from './b2_daily_activity_candidate.mjs';
import {interventionVersion} from './rpg_intervention_receipt.mjs';
import {catalogRows,shortcutRows} from '../mobile/scoped_action_catalog.mjs';
import {resolveNovelPassage} from '../mobile/b2_novel.mjs';
const epoch='E-0123456789abcdef0123456789abcdef',start=86400000;
const scope={world_id:'M1A-FIX',epoch_id:epoch,actor_id:'FIX-P'};
function history(actions){
 const receipts=[{row:'TRAVEL',effect:{kind:'arrival',location_label:'Upper-floor landing'}},{row:'TRAVEL',effect:{kind:'arrival',location_label:'Building lobby'}},{row:'LOOK',hazard:true},...actions].map((a,i)=>{
  const from=start+5000*i,end=from+5000;
  return {...scope,receipt_id:'R-'+i,command_id:'C-'+i,source_row_id:a.row,source_choice_id:a.row+'-'+i,start_ms:from,end_ms:end,outcome:'completed',visible_event_ids:['FIX-PLAYER-'+(i+1)],own_effects:a.effect?[a.effect]:[],observed_facts:a.hazard?[{fact_id:'FIX-HAZARD-'+(i+1),source_id:'FIX-PLAYER-'+(i+1),as_of_ms:end,text:'A loose panel shifts above the worker.',certainty:'observed'}]:[],activity_view:null,visible_counterparty_response:null,resulting_public_head:{actor_visible_revision:i+1},content_version:a.row.startsWith('INTERVENE_')?interventionVersion:'m1a-demo-v1'};
 });
 const segments=receipts.map(r=>({key:r.receipt_id,receipt_bytes:JSON.stringify(r),text:'fallback'}));
 return {view:{...scope,actor_visible_revision:receipts.length,now_ms:start+5000*receipts.length,location:{anchor_id:'LOC-0003',label:'Building lobby'},choices:[]},segments};
}
const effect=(action,status,windows,own_hp_lost=0,subject_harmed=false)=>({row:action,effect:{kind:'protective_intervention',action,status,windows,own_hp_lost,subject_harmed,subject_incapacitated:false}});
const accepted=effect('INTERVENE_ACCEPT','accepted',0),shield=effect('INTERVENE_SHIELD','accepted',1,1),warn=effect('INTERVENE_WARN','closed',2,0,true);
test('journal and daily readers preserve partial protection and exact recorded time',()=>{
 const x=history([accepted,shield,warn]);const p=projectB2Exploration(x.view,x.segments,epoch),d=projectB2DailyActivity(x.view,x.segments,epoch);
 assert.equal(p.journal.protectiveIntervention.status,'closed');assert.ok(p.journal.protectiveIntervention.description.includes('could not prevent all harm'));assert.equal(p.journal.protectiveIntervention.deadline,null);assert.equal(d.total.encounter_ms,15000);assert.equal(d.total.recorded_ms,30000);assert.equal(d.total.work_ms,0);assert.equal(resolveNovelPassage(x.segments.at(-1)).reason,null);
 const catalog=catalogRows({revision:6,choices:[{id:'WAIT-6',label:'Wait'},{id:'INTERVENE_WARN-6',label:'Warn the worker'},{id:'INTERVENE_SHIELD-5',label:'Stale choice'}]});assert.equal(catalog.length,2);assert.equal(shortcutRows(catalog)[0].id,'INTERVENE_WARN-6');
});
test('expiry and prior harm are preserved; fabricated chronology rejected',()=>{
 const a=history([]);assert.equal(projectB2Exploration(a.view,a.segments,epoch).journal.protectiveIntervention.status,'available');
 const b=history([accepted,shield,{row:'WAIT'},{row:'WAIT'}]);assert.equal(projectB2Exploration(b.view,b.segments,epoch).journal.protectiveIntervention.status,'expired');
 const c=history([accepted,effect('INTERVENE_WARN','accepted',1,0,true),effect('INTERVENE_SHIELD','completed',2,3)]);assert.equal(projectB2Exploration(c.view,c.segments,epoch),null);
 const d=history([accepted,shield,effect('INTERVENE_ACCEPT','accepted',0)]);assert.equal(projectB2Exploration(d.view,d.segments,epoch),null);
 const e=history([accepted,shield,warn]);const r=JSON.parse(e.segments[2].receipt_bytes);r.observed_facts=[];e.segments[2].receipt_bytes=JSON.stringify(r);assert.equal(projectB2Exploration(e.view,e.segments,epoch),null);
});
