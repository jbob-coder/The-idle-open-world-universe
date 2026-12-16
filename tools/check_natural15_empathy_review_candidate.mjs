import test from 'node:test';
import assert from 'node:assert/strict';
import {stageEmpathyObservation,validEmpathyObservationReceipt} from './natural15_empathy_observation.mjs';
import {conversationWindow} from './m1a_conversation.mjs';
import {freshNaturalValues} from './natural_attributes_v10.mjs';
import {createPerceptionReference} from './npc_perception_reference.mjs';
import {reviewEmpathy,resolveEmpathy,replayEmpathy,empathyRow} from './natural15_empathy_review_candidate.mjs';
test('Empathy reads current observed cues, not private thoughts, and preserves NPC consent',()=>{
 let checks=0,cases=0;const check=(v,m)=>{if(!v)throw Error(m);checks++;};const throws=(f,m)=>{let denied=false;try{f()}catch{denied=true}check(denied,m)};
 const ctx={world_id:'M1A-FIX',epoch_id:'E-EMPATHY',encounter_id:'LOBBY-1',actor_id:'FIX-P',subject_id:'FIX-W',revision:1,now:10000,location_id:'LOC-0003',present:true,can_communicate:true};
 const npc={world_id:ctx.world_id,epoch_id:ctx.epoch_id,actor_id:'FIX-W',location_id:ctx.location_id,opening_ms:0,condition:{life_status:'living'},goals:[],allocations:[]};
 const prior={world_id:ctx.world_id,epoch_id:ctx.epoch_id,recipient_id:'FIX-W',visitor:'LOBBY-VISITOR',heard_action:'greeting',acquired_ms:5000};
 const key='cue:E-EMPATHY:LOBBY-1:FIX-W',claim={key,value:'steps-back-and-pauses'};
 function observed(channel,gate,tick=ctx.now,claims=[claim]){
  const p=createPerceptionReference(ctx.world_id);
  const event={id:'E-CUE',world_id:ctx.world_id,tick,committed:true,channel,observable_claims:claims,subject_id:'FIX-W',perceived_claims:claims,sender_id:'FIX-W',completed:true,deliveries:[{recipient_id:'FIX-P',completed:true,delivered_claims:claims}],grants:[{actor_id:'FIX-P',authorized:true,completed:true,projected_claims:claims}]};
  p.ingest({world_id:ctx.world_id,tick,event,actors:[{world_id:ctx.world_id,actor_id:'FIX-P',can_acquire:true,present:true,in_range:true,detected:gate,path_clear:true}]});
  return p.bindActor('FIX-P').forNarrative();
 }
 for(let empathy=1;empathy<=20;empathy++)for(const channel of ['direct','internal','report','record'])for(const gate of [true,false])for(const privacy of [true,false])for(const busy of [true,false]){
  const n={...npc,goals:privacy?['preserve_privacy']:[],allocations:busy?[{start_ms:10000,end_ms:15000}]:[]};
  const k=observed(channel,gate),v={...freshNaturalValues(),empathy},before=JSON.stringify([n,k,v,ctx]);
  const x=reviewEmpathy(v,n,k,ctx),visible=channel==='direct'&&gate;
  check(!!x===visible,'only directly observed cue');
  if(visible){check(x.observation==='They step back and pause.','same observation at all levels');check((x.choice===empathyRow)===(empathy>=5),'distinct interpretation');check(x.interpretation===(empathy>=5?'They may want a little space.':null),'uncertain inference');}
  const other=Object.fromEntries(Object.keys(v).map(id=>[id,id==='empathy'?empathy:20]));check(JSON.stringify(reviewEmpathy(other,n,k,ctx))===JSON.stringify(x),'independent stat');
  if(visible&&empathy>=5){
   const z=resolveEmpathy(v,n,k,ctx,prior,busy,15000);
   check(z.outcome===(busy?'refused':'completed'),'consent');
   check(z.response.text===(busy?'I cannot talk right now.':privacy?'A moment, please.':'No, we can talk.'),'authored response');
   check((z.occupied===null)===busy,'occupancy only on conversation');
   check(JSON.stringify(z)===JSON.stringify(replayEmpathy(v,n,k,ctx,prior,15000)),'replay');
  }else throws(()=>resolveEmpathy(v,n,k,ctx,prior,busy,15000),'unavailable response denied');
  check(JSON.stringify([n,k,v,ctx])===before,'immutable');cases++;
 }
 const v={...freshNaturalValues(),empathy:20},k=observed('direct',true);
 for(const c of [{...ctx,present:false},{...ctx,can_communicate:false},{...ctx,location_id:'LOC-0002'}])check(reviewEmpathy(v,npc,k,c)===null,'context restrictions');
 throws(()=>reviewEmpathy(v,npc,k,{...ctx,epoch_id:'OTHER'}),'epoch');
 throws(()=>reviewEmpathy(v,npc,{...k,actor_id:'FIX-W'},ctx),'private projection');
 throws(()=>reviewEmpathy(v,npc,observed('direct',true,9999),ctx),'stale projection');
 const contradictory={...k,observations:[...k.observations,{id:'conflict',acquired_tick:ctx.now,channel:'direct',claims:[{key,value:'approaches'}]}]};
 check(reviewEmpathy(v,npc,contradictory,ctx)===null,'contradictory cue');
 throws(()=>resolveEmpathy(v,npc,k,ctx,{...prior,epoch_id:'OTHER'},false,15000),'foreign greeting');
 console.log({cases,checks});
});

import {projectEmpathyCueFromReceipt,empathyObservationVersion} from './natural15_empathy_review_candidate.mjs';

test('Empathy requires the latest exact versioned public cue, not historical LOOK or invented observations',()=>{
 const make=(revision,now)=>{const event='FIX-PLAYER-'+revision,encounter='FIX-LOOK-'+revision;
 const ctx={world_id:'M1A-FIX',epoch_id:'E-EMPATHY',actor_id:'FIX-P',subject_id:'FIX-W',encounter_id:encounter,revision,now,location_id:'LOC-0003',present:true,can_communicate:true};
 const receipt={world_id:ctx.world_id,epoch_id:ctx.epoch_id,actor_id:ctx.actor_id,source_row_id:'LOOK',source_choice_id:'LOOK-'+(revision-1),content_version:empathyObservationVersion,outcome:'completed',start_ms:now-5000,end_ms:now,resulting_public_head:{actor_visible_revision:revision},visible_event_ids:[event],own_effects:[],activity_view:null,visible_counterparty_response:null,observed_facts:[{fact_id:encounter,source_id:event,as_of_ms:now,text:'Someone else is present in the shared lobby.',certainty:'observed'},{fact_id:encounter+'-CUE',source_id:event,as_of_ms:now,text:'They step back and pause.',certainty:'observed'}]};return {ctx,receipt};};
 for(const revision of [1,7,1024])for(const now of [5000,86400000,315537897599999]){
 const {ctx,receipt}=make(revision,now),original=JSON.stringify(receipt),k=projectEmpathyCueFromReceipt(receipt,ctx);
 assert.ok(k);assert.equal(k.observations[0].claims[0].value,'steps-back-and-pauses');assert.equal(k.observations[0].acquired_tick,now);assert.equal(JSON.stringify(receipt),original);
 assert.deepEqual(projectEmpathyCueFromReceipt(JSON.parse(original),ctx),k);
 for(const patch of [{content_version:'m1a-demo-v1'},{source_row_id:'WAIT'},{source_choice_id:'LOOK-0-foreign'},{epoch_id:'OTHER'},{world_id:'OTHER'},{actor_id:'FIX-W'},{end_ms:now-1},{start_ms:now-5001},{resulting_public_head:{actor_visible_revision:revision+1}},{visible_event_ids:['OTHER']},{own_effects:[{kind:'reward'}]},{outcome:'refused'},{observed_facts:[receipt.observed_facts[0]]},{observed_facts:[receipt.observed_facts[0],{...receipt.observed_facts[1],text:'They are afraid.'}]},{observed_facts:[receipt.observed_facts[0],{...receipt.observed_facts[1],certainty:'reported'}]},{observed_facts:[receipt.observed_facts[0],{...receipt.observed_facts[1],as_of_ms:now-1}]},{observed_facts:[receipt.observed_facts[0],{...receipt.observed_facts[1],source_id:'OTHER'}]}])assert.equal(projectEmpathyCueFromReceipt({...receipt,...patch},ctx),null);
 for(const patch of [{now:now+1},{revision:revision+1},{encounter_id:'OTHER'},{epoch_id:'OTHER'},{present:false},{can_communicate:false},{location_id:'LOC-0001'},{subject_id:'OTHER'}])assert.equal(projectEmpathyCueFromReceipt(receipt,{...ctx,...patch}),null);
 const npc={world_id:ctx.world_id,epoch_id:ctx.epoch_id,actor_id:'FIX-W',location_id:ctx.location_id,opening_ms:0,condition:{life_status:'living'}};
 for(const empathy of [1,4,5,20]){const out=reviewEmpathy({...freshNaturalValues(),empathy},npc,k,ctx);assert.equal(out.observation,'They step back and pause.');assert.equal(out.choice,empathy>=5?empathyRow:null);}
 }
});

test('authored observation and Empathy adapter agree at actual scene boundary',()=>{
 for(const epoch_id of ['E-QA','A'.repeat(32),'B'.repeat(40)])for(const offset of [0,1,4999])for(const greeting of [false,true])for(const personal of [false,true])for(const free of [false,true]){
 const start=10000+offset,end=start+5000,revision=7,boundary=15000;
 const player={actor_id:'FIX-P',location_id:'LOC-0003',transit:null};
 const npc={world_id:'M1A-FIX',epoch_id,actor_id:'FIX-W',location_id:player.location_id,condition:{life_status:'living'},opening_ms:0,goals:['preserve_privacy'],allocations:free?[]:[{start_ms:10000,end_ms:15000}],decisions:personal?[{at_ms:boundary,causal_event_id:'FIX-CLOCK-3',opportunity_id:'FIX-WORK-OP',decision_id:'FIX-REST',outcome:'refused'}]:[]};
 const prior={world_id:npc.world_id,epoch_id,recipient_id:npc.actor_id,visitor:'LOBBY-VISITOR',heard_action:'greeting',outcome:greeting?'completed':'refused',acquired_ms:10000};
 const facts=stageEmpathyObservation(player,npc,prior,start,end,revision);
 const ctx={world_id:npc.world_id,epoch_id,encounter_id:'FIX-LOOK-7',actor_id:'FIX-P',subject_id:'FIX-W',revision,now:end,location_id:player.location_id,present:true,can_communicate:true};
 const receipt={world_id:npc.world_id,epoch_id,actor_id:'FIX-P',source_row_id:'LOOK',source_choice_id:'LOOK-6',content_version:empathyObservationVersion,outcome:'completed',start_ms:start,end_ms:end,resulting_public_head:{actor_visible_revision:revision},visible_event_ids:['FIX-PLAYER-7'],observed_facts:facts,own_effects:[],activity_view:null,visible_counterparty_response:null};
 assert.ok(validEmpathyObservationReceipt(receipt,epoch_id));
 const k=projectEmpathyCueFromReceipt(receipt,ctx),eligible=greeting&&personal&&free;
 assert.equal(!!k,eligible);assert.equal(facts.length,eligible?2:1);
 assert.equal(projectEmpathyCueFromReceipt(receipt,{...ctx,now:end+1}),null);
 if(k)for(const empathy of [1,4,5,20]){
 const result=reviewEmpathy({...freshNaturalValues(),empathy},npc,k,ctx);
 assert.equal(result.choice,empathy>=5?empathyRow:null);
 if(empathy>=5){const response=resolveEmpathy({...freshNaturalValues(),empathy},npc,k,ctx,prior,false,conversationWindow(0,end).end);assert.equal(response.response.text,'A moment, please.');}
 }
 }
});
