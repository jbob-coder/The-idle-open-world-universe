import {createM3GripBraceReview} from './m3_grip_brace_review.mjs';
import {createRpgHandcartReview} from './rpg_handcart_review.mjs';
// Explicit disposable fixture. No writer, live discovery authority or runtime AI.
import {projectB2VerifiedAbilityPage,validStatusPins} from './b2_verified_ability_page.mjs';
import {createMeteoriteEncounterReview} from './meteorite_encounter_review.mjs';
import {createContactDrillReview} from './contact_drill_review.mjs';
import {createPilotMasteryReview} from './pilot_mastery_review.mjs';
import {nextMasteryDaySlice} from '../docs/qa/m2_mastery_day_slice_review.mjs';
import {CALENDAR_VERSION,fromTick,toTick,MAX_TICK} from './world_calendar.mjs';
import {m2Rows,drillRow,drillRows,isDrillRow,drillTechniques,drillBlockRow} from './b2_m2_receipt_contract.mjs';
export const awakeningRows=m2Rows;
export const isAwakeningRow=row=>awakeningRows.includes(row);
export const awakeningVersion='m2-awakening-review-v1';
const ok=(x,m='invalid awakening review state')=>{if(!x)throw Error(m);};
const copy=x=>JSON.parse(JSON.stringify(x));
export function createB2AwakeningReview({definition,catalog,policy,createAcquisition,masteryReview=false,statusReviewPins=null,practiceBlockReview=false}){
 const scene=createMeteoriteEncounterReview(definition,catalog,policy);
 const d=copy(definition),f=d.initialAllocation,core=catalog.abilities.find(a=>a.id===f.coreId);
 ok(core&&typeof core.root==='string'&&typeof createAcquisition==='function');
 const acquire=createAcquisition(catalog.abilities.map(a=>({core:a.id,potentials:policy.ranks}))).stage;
 ok(typeof masteryReview==='boolean','invalid mastery review option');
 ok(typeof practiceBlockReview==='boolean'&&(!practiceBlockReview||masteryReview),'invalid block review option');
 const drill=masteryReview?createContactDrillReview(catalog,policy,(start,end)=>nextMasteryDaySlice({CALENDAR_VERSION,fromTick,toTick},start,end),{unlockedTechniques:true}):null;
 const mastery=masteryReview?createPilotMasteryReview(policy):null;
 ok(statusReviewPins===null||(masteryReview&&validStatusPins(statusReviewPins)),'status requires pinned mastery review');
 const statusPins=statusReviewPins===null?null:copy(statusReviewPins);
 const statusCatalog=statusPins?copy(catalog):null,statusPolicy=statusPins?copy(policy):null;
 const open=w=>({known:null,...(practiceBlockReview?{practiceBlockReview:true}:{}),...(masteryReview?{awakenedAtMs:null,masteryHistory:[],progression:null}:{}),acquisition:{world:w.world_id,epoch:w.epoch_id,revision:w.revision,actors:{[w.player.actor_id]:{core:null,potential:null,basicUnderstanding:false,acquisition:null}},fragments:{[f.fragmentId]:{id:f.fragmentId,core:f.coreId,potential:f.potentialRank,custodian:null,inert:false}},ops:[],evidence:[]}});
 const actor=(w,s)=>s.acquisition.actors[w.player.actor_id];
 function frame(w,s){
  ok(practiceBlockReview?s.practiceBlockReview===true:!Object.hasOwn(s,'practiceBlockReview'),'practice block config mismatch');
  ok(s.acquisition.world===w.world_id&&s.acquisition.epoch===w.epoch_id&&s.acquisition.revision===w.revision&&actor(w,s));
  return {worldId:w.world_id,epochId:w.epoch_id,actorId:w.player.actor_id,revision:w.revision,locationId:w.player.location_id,inTransit:w.player.transit!==null,clock:true,access:w.player.location_id===d.locationId&&w.player.transit===null,visible:w.player.location_id===d.locationId&&w.player.transit===null,knownFragmentId:s.known,awakened:actor(w,s).core!==null};
 }
 function fragment(w,s){
  const v=s.acquisition.fragments[f.fragmentId];
  ok(v&&v.id===f.fragmentId&&v.core===f.coreId&&v.potential===f.potentialRank);
  return {worldId:w.world_id,epochId:w.epoch_id,...f,locationId:d.locationId,custodianId:v.custodian,inert:v.inert};
 }
 function canDrill(w,s){const a=actor(w,s);return masteryReview&&a.core==='AB-00001'&&s.awakenedAtMs!==null&&w.player.location_id==='LOC-0001'&&w.player.transit===null&&w.now_ms<=MAX_TICK-60000;}
 function choices(w,s){const rows=scene.project(frame(w,s),fragment(w,s)).choices;
  if(canDrill(w,s))for(const row of drillRows){if(row===drillBlockRow&&(!practiceBlockReview||w.now_ms>MAX_TICK-300000))continue;const technique=drillTechniques[row];if(!s.progression.available.includes(technique))continue;const node=core.nodes.find(n=>n.id===technique);rows.push({choiceId:row+'-'+w.revision,rowId:row,label:'Practise '+node.name+(node.level===2?' level 2':'')+(row===drillBlockRow?' for five minutes':' for one minute'),durationMs:row===drillBlockRow?300000:60000});}return rows;}
 function advance(w,s,row,commandId,end){
  const a=frame(w,s),n=copy(s),effects=[],facts=[];
  if(row===drillBlockRow){
   ok(practiceBlockReview&&canDrill(w,s)&&s.progression.available.includes(drillTechniques[row])&&end===w.now_ms+300000,'practice block unavailable');
   // The same trusted review drill is executed in five contiguous minute stages.
   // No new effect, rate, writer or credit for elapsed time without contact.
   let total=0,qualified=0;const unlocked=new Set();
   for(let i=0;i<5;i++){
    const start=w.now_ms+i*60000,sub={...w,now_ms:start};
    // Separate internal IDs from all public command IDs (at most 40 chars).
    ok(typeof commandId==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(commandId),'invalid practice block command');
    const internal='B'+commandId.length+'-'+commandId+'-'.repeat(40-commandId.length)+'-'+i;
    const staged=advance(sub,n,drillRow,internal,start+60000);
    const e=staged.effects[0];ok(e?.kind==='contact_drill'&&e.qualifying_ms===30000);
    total+=e.mastery_delta;qualified+=e.qualifying_ms;for(const x of e.unlocked)unlocked.add(x);
    n.masteryHistory=staged.state.masteryHistory;n.progression=staged.state.progression;
   }
   effects.push({kind:'contact_drill',qualifying_ms:qualified,mastery_delta:total,unlocked:[...unlocked],coefficient_permille:700,patch_mm2:1000});
  }else if(isDrillRow(row)){
   ok(canDrill(w,s)&&s.progression.available.includes(drillTechniques[row])&&end===w.now_ms+60000,'contact drill unavailable');
   const own=actor(w,s),scope={worldId:w.world_id,epochId:w.epoch_id,actorId:w.player.actor_id,revision:w.revision};
   // Authored disposable fixture contact surface and deterministic six five-second holds.
   // No physical simulation, player-supplied observations, or production contact authority.
   const surfaceId='FIX-HOME-CONTACT',start=w.now_ms;
   const drillFrame={...scope,nowMs:start,locationId:w.player.location_id,clock:true,inTransit:false,access:true,limbUsable:true,actor:{actorId:scope.actorId,coreId:own.core,rank:own.potential,awakenedAtMs:s.awakenedAtMs}};
   const action={...scope,commandId,rowId:row,startMs:start,endMs:end,techniqueId:drillTechniques[row],surfaceId};
   const observations=Array.from({length:6},(_,slot)=>({slot,meaningful:true,contact:{actorId:scope.actorId,contactId:commandId+'-'+slot,surfaceId,directionId:'FIX-D',solid:true,controllable:true,maintained:true,normalLoadPresent:true,areaMm2:3000,baseCoefficientPermille:500,heldMs:5000,startMs:start+slot*10000,endMs:start+slot*10000+5000}}));
   const result=drill.stage(drillFrame,action,observations,s.masteryHistory);
   ok(result.outcome==='completed_observed'&&result.effects.length===6,'unexpected fixture drill outcome');
   n.masteryHistory.push(...result.addedSlices);n.progression=result.mastery;
   effects.push({kind:'contact_drill',...(row===drillRow?{}:{technique_id:drillTechniques[row]}),qualifying_ms:result.qualifyingMs,mastery_delta:result.masteryDelta,unlocked:result.newlyAvailable,coefficient_permille:result.effects[0].modifier.coefficientPermille,patch_mm2:result.effects[0].modifier.patchMm2});
  }else if(isAwakeningRow(row)){
   const intent=scene.bindPrepared(a,fragment(w,s),w.now_ms,{command_id:commandId,choice_id:row+'-'+w.revision,row_id:row,prepared_ms:w.now_ms,world_id:w.world_id,epoch_id:w.epoch_id,actor_id:w.player.actor_id,actor_visible_revision:w.revision});
   ok(intent.endMs===end,'awakening duration mismatch');
   if(intent.kind==='inspect'){
    n.known=f.fragmentId;effects.push({kind:'inspected',fragment:f.fragmentId});
    facts.push({fact_id:'M2-INSPECT-'+(w.revision+1),source_id:'FIX-PLAYER-'+(w.revision+1),as_of_ms:end,text:core.name+'; potential rank '+f.potentialRank+'.',certainty:'observed'});
   }else{
    const cmd={world:w.world_id,epoch:w.epoch_id,expected:w.revision,id:commandId,actor:w.player.actor_id,kind:intent.kind,fragment:f.fragmentId,proof:'M2-PROOF-'+(w.revision+1)};
    const proof={id:cmd.proof,actor:cmd.actor,kind:cmd.kind,fragment:cmd.fragment,world:cmd.world,epoch:cmd.epoch,expected:cmd.expected,commandId:cmd.id,eligible:true};
    const staged=acquire(s.acquisition,cmd,proof);ok(!staged.replayed,'unexpected internal replay');n.acquisition=staged.next;effects.push(staged.receipt.effect);
    if(masteryReview&&intent.kind==='activate'){n.awakenedAtMs=end;n.progression=mastery.replay(f.coreId,f.potentialRank,[],{awakenedAtMs:end,asOfMs:end});}
   }
  }
  n.acquisition.revision=w.revision+1;
  return {state:n,effects,facts};
 }
 function capabilities(w,s){const a=actor(w,s);return a.core===null?[]:(masteryReview?s.progression.available:[core.root]).map(id=>({core_id:a.core,technique_id:id,learned_level:core.nodes.find(n=>n.id===id).level}));}
 function status(w,s){if(!statusPins)return null;frame(w,s);return projectB2VerifiedAbilityPage(w,s,statusCatalog,statusPolicy,statusPins);}
 return Object.freeze({open,choices,advance,capabilities,status,createGripBrace:()=>{ok(masteryReview,'brace requires mastery review');return createM3GripBraceReview(copy(catalog),copy(policy));},createHandcart:health=>{ok(masteryReview,'handcart requires mastery review');return createRpgHandcartReview({catalog:copy(catalog),policy:copy(policy),health,review:'RPG-handcart-review-v1'});}});
}
