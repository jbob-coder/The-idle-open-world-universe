// Optional clock-fixture objective, reconstructed from validated public receipts.
// No new commands, rewards, NPC agreements, or separate save authority.
import {projectQuestLifecycle} from './quest_lifecycle_reference.mjs';
export function projectB2ObservationObjective(view,segments,exploration,enabled=false){
 if(!enabled||!view||!exploration||!Array.isArray(segments))return null;
 // The exploration projector has already checked scope, chronology and arrival.
 const receipts=segments.map(s=>JSON.parse(s.receipt_bytes));
 const arrival=receipts.find(r=>r.outcome==='completed'&&r.own_effects.some(e=>e.kind==='arrival'&&e.location_label==='Building lobby'));
 if(!arrival)return null;
 const scope={world_id:view.world_id,epoch_id:view.epoch_id,actor_id:view.actor_id,instance_id:'B2-OBSERVE-1'};
 const offer={...scope,definition_id:'B2-OBSERVE',offer_event_id:'B2-OBSERVE-OFFER',offered_ms:arrival.end_ms,accept_by_ms:null,prior_instance_id:null};
 const look=receipts.find(r=>r.source_row_id==='LOOK'&&r.start_ms>=arrival.end_ms&&r.outcome==='completed'&&r.observed_facts.some(f=>f.certainty==='observed'&&f.as_of_ms===r.end_ms));
 const facts=look?[{...scope,event_id:'B2-OBSERVE-ACCEPT',kind:'accept',at_ms:look.start_ms,evidence_id:look.receipt_id,complete_by_ms:null},
 {...scope,event_id:'B2-OBSERVE-DONE',kind:'resolve',at_ms:look.end_ms,evidence_id:look.receipt_id,outcome:'completed'}]:[];
 const result=projectQuestLifecycle(offer,facts,view.now_ms);
 const choice=view.choices.find(c=>c.row_id==='LOOK'&&c.actor_visible_revision===view.actor_visible_revision);
 return {id:result.instance_id,title:'Observe the shared lobby',status:result.status,deadline:null,
  instruction:result.status==='completed'?null:choice?choice.label:'Return to the lobby when you are ready.',
  evidence_id:result.terminal_evidence_id};
}
