// Presentation-only routing. No save mutation or implicit world conversion.
import {previewIdentity} from './preview_store.mjs';
export function previewGatewayOptions(worldMode){
 const identity=previewIdentity(worldMode);
 return {seed:identity.seed,npcClock:worldMode==='clock'};
}
export function previewOpenDecision({activeMode=null,pending=false,targetMode,operation,exists}){
 previewIdentity(targetMode);if(activeMode!==null)previewIdentity(activeMode);
 if(!['open','create'].includes(operation))throw Error('invalid preview operation');
 if(activeMode===targetMode)return operation==='open'?'resume':'deny';
 if(pending)return 'deny';
 if(operation==='open')return exists===true?'open':'deny';
 return exists===false?'create':'deny';
}
