// Explicit disposable fixture. No writer, live discovery authority or runtime AI.
import {createMeteoriteEncounterReview} from './meteorite_encounter_review.mjs';
export const awakeningRows=Object.freeze(['M2_INSPECT','M2_CLAIM','M2_ACTIVATE']);
export const isAwakeningRow=row=>awakeningRows.includes(row);
export const awakeningVersion='m2-awakening-review-v1';
const ok=(x,m='invalid awakening review state')=>{if(!x)throw Error(m);};
const copy=x=>JSON.parse(JSON.stringify(x));
export function createB2AwakeningReview({definition,catalog,policy,createAcquisition}){
 const scene=createMeteoriteEncounterReview(definition,catalog,policy);
 const d=copy(definition),f=d.initialAllocation,core=catalog.abilities.find(a=>a.id===f.coreId);
 ok(core&&typeof core.root==='string'&&typeof createAcquisition==='function');
 const acquire=createAcquisition(catalog.abilities.map(a=>({core:a.id,potentials:policy.ranks}))).stage;
 const open=w=>({known:null,acquisition:{world:w.world_id,epoch:w.epoch_id,revision:w.revision,actors:{[w.player.actor_id]:{core:null,potential:null,basicUnderstanding:false,acquisition:null}},fragments:{[f.fragmentId]:{id:f.fragmentId,core:f.coreId,potential:f.potentialRank,custodian:null,inert:false}},ops:[],evidence:[]}});
 const actor=(w,s)=>s.acquisition.actors[w.player.actor_id];
 function frame(w,s){
  ok(s.acquisition.world===w.world_id&&s.acquisition.epoch===w.epoch_id&&s.acquisition.revision===w.revision&&actor(w,s));
  return {worldId:w.world_id,epochId:w.epoch_id,actorId:w.player.actor_id,revision:w.revision,locationId:w.player.location_id,inTransit:w.player.transit!==null,clock:true,access:w.player.location_id===d.locationId&&w.player.transit===null,visible:w.player.location_id===d.locationId&&w.player.transit===null,knownFragmentId:s.known,awakened:actor(w,s).core!==null};
 }
 function fragment(w,s){
  const v=s.acquisition.fragments[f.fragmentId];
  ok(v&&v.id===f.fragmentId&&v.core===f.coreId&&v.potential===f.potentialRank);
  return {worldId:w.world_id,epochId:w.epoch_id,...f,locationId:d.locationId,custodianId:v.custodian,inert:v.inert};
 }
 function choices(w,s){return scene.project(frame(w,s),fragment(w,s)).choices;}
 function advance(w,s,row,commandId,end){
  const a=frame(w,s),n=copy(s),effects=[],facts=[];
  if(isAwakeningRow(row)){
   const intent=scene.bindPrepared(a,fragment(w,s),w.now_ms,{command_id:commandId,choice_id:row+'-'+w.revision,row_id:row,prepared_ms:w.now_ms,world_id:w.world_id,epoch_id:w.epoch_id,actor_id:w.player.actor_id,actor_visible_revision:w.revision});
   ok(intent.endMs===end,'awakening duration mismatch');
   if(intent.kind==='inspect'){
    n.known=f.fragmentId;effects.push({kind:'inspected',fragment:f.fragmentId});
    facts.push({fact_id:'M2-INSPECT-'+(w.revision+1),source_id:'FIX-PLAYER-'+(w.revision+1),as_of_ms:end,text:core.name+'; potential rank '+f.potentialRank+'.',certainty:'observed'});
   }else{
    const cmd={world:w.world_id,epoch:w.epoch_id,expected:w.revision,id:commandId,actor:w.player.actor_id,kind:intent.kind,fragment:f.fragmentId,proof:'M2-PROOF-'+(w.revision+1)};
    const proof={id:cmd.proof,actor:cmd.actor,kind:cmd.kind,fragment:cmd.fragment,world:cmd.world,epoch:cmd.epoch,expected:cmd.expected,commandId:cmd.id,eligible:true};
    const staged=acquire(s.acquisition,cmd,proof);ok(!staged.replayed,'unexpected internal replay');n.acquisition=staged.next;effects.push(staged.receipt.effect);
   }
  }
  n.acquisition.revision=w.revision+1;
  return {state:n,effects,facts};
 }
 function capabilities(w,s){const a=actor(w,s);return a.core===null?[]:[{core_id:a.core,technique_id:core.root,learned_level:1}];}
 return Object.freeze({open,choices,advance,capabilities});
}
