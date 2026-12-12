// Explicit alternate disposable Clock review. Not native admission or canonical world content.
import {createB2AwakeningReview} from './b2_awakening_review.mjs';
import {createB2EchoPracticeReview} from './b2_echo_practice_review.mjs';
import {createEchoAcousticSceneReview} from './echo_acoustic_scene_review.mjs';
import {createCoreAcquisitionReview} from '../docs/qa/core_acquisition_review.mjs';
import {STATUS_PINS} from './b2_verified_ability_page.mjs';
import {canonicalWorldJson} from './world_persistence_reference.mjs';
import {echoFragmentMap,fragmentRows} from './b2_m2_receipt_contract.mjs';
const copy=x=>JSON.parse(JSON.stringify(x));
const check=(x,m='invalid Echo Clock review configuration')=>{if(!x)throw Error(m);};
const same=(a,b)=>canonicalWorldJson(a)===canonicalWorldJson(b);
const reverse=Object.fromEntries(Object.entries(echoFragmentMap).map(([k,v])=>[v,k]));
export const ECHO_CLOCK_EPOCH='ECHO-REVIEW';
export function createB2EchoClockReview({definition,scene,catalog,policy}){
 // Caller supplies pinned reviewed definitions; persist exact config and compare on replay.
 const config=copy({definition,scene,catalog,policy}),d=config.definition,s=config.scene;
 check(same(d.initialAllocation,s.allocation)&&s.allocation.fragmentId==='ECHO-REVIEW-FRAGMENT'&&s.allocation.coreId==='AB-00002'&&s.allocation.potentialRank==='E');
 const base=createB2AwakeningReview({definition:d,catalog:config.catalog,policy:config.policy,createAcquisition:createCoreAcquisitionReview,masteryReview:true,statusReviewPins:STATUS_PINS});
 // Static immutable scene for the disposable review only. No dynamic reflector authority.
 const source=createEchoAcousticSceneReview(s,f=>({worldId:f.worldId,epochId:f.epochId,actorId:f.actorId,revision:f.revision,sceneId:s.sceneId,locationId:s.locationId,access:true,canEmit:true,reflectors:copy(s.initialReflectorStates)}));
 const stage=createB2EchoPracticeReview({base,catalog:config.catalog,policy:config.policy,...source});
 const scope=w=>check(w.world_id==='M1A-FIX'&&w.epoch_id===ECHO_CLOCK_EPOCH&&w.player.actor_id==='FIX-P','Echo requires isolated review scope');
 const verify=(w,state)=>{scope(w);check(same(state.echo_review_config,config),'Echo config replay mismatch');};
 function open(w){scope(w);return {...stage.open(w),echo_review_config:copy(config)};}
 function choices(w,state){verify(w,state);return stage.choices(w,state).map(c=>{const row=reverse[c.rowId];return row?{...c,rowId:row,choiceId:row+'-'+w.revision}:c;});}
 function advance(w,state,row,command,end){verify(w,state);check(!fragmentRows.includes(row),'legacy awakening row denied in Echo review');return stage.advance(w,state,echoFragmentMap[row]??row,command,end);}
 function capabilities(w,state){verify(w,state);return stage.capabilities(w,state);}
 function status(w,state){verify(w,state);return stage.status(w,state);}
 return Object.freeze({open,choices,advance,capabilities,status});
}
