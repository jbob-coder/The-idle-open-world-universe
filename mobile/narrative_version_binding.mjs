// GS-NARR-001: prospective receipt version contract, NOT wired to gameplay.
// This module is a pure policy/renderer. The gateway must still audit causality,
// own the atomic checkpoint CAS, and exclude pending journals and stale writers.
import {validateM1aScopedReceipt} from '../tools/narrative_player_flow.mjs';
import {resolveNovelPassage} from './b2_novel.mjs';
import {previewLobbyScene} from './b2_lobby_scene_candidate.mjs';

export const LEGACY_RECEIPT_VERSION='m1a-demo-v1';
export const NEXT_RECEIPT_VERSION='m1a-demo-v2';
export const LEGACY_ROOT_FORMAT='m1a-demo-gateway-v1';
export const NEXT_ROOT_FORMAT='m1a-demo-gateway-v2-narrative';
const uint=n=>Number.isSafeInteger(n)&&n>=0;
const fail=m=>{throw Error(m);};
const scope=r=>r?.world_id==='M1A-FIX'&&r.epoch_id==='E1'&&r.actor_id==='FIX-P';
const exact=(o,fields)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===fields.length&&fields.every(k=>Object.hasOwn(o,k));
const rootKeys=['format','world_id','seed','revision','world','receipts'];

// Receipt i (zero-based) belongs to v2 iff it was committed after activation.
// A single boundary is immutable for a world epoch; no per-launch preference.
export function receiptVersionAt(activationRevision,index){
 if(!uint(index)||!(activationRevision===null||uint(activationRevision)))fail('invalid narrative revision');
 return activationRevision!==null&&index>=activationRevision?NEXT_RECEIPT_VERSION:LEGACY_RECEIPT_VERSION;
}
function validateShape(r,index,priorEnd){
 if(!scope(r)||r.source_choice_id!==r.source_row_id+'-'+index||
    r.resulting_public_head?.actor_visible_revision!==index+1||
    (priorEnd!==null&&r.start_ms!==priorEnd))fail('invalid narrative receipt scope or order');
 // Both formats retain identical v1 action semantics. Normalize a COPY solely
 // to reuse the existing strict binding validator, not to rewrite saved history.
 return validateM1aScopedReceipt({...r,content_version:LEGACY_RECEIPT_VERSION},{
  command_id:r.command_id,choice_id:r.source_choice_id,row_id:r.source_row_id,
  world_id:r.world_id,epoch_id:r.epoch_id,actor_id:r.actor_id,
  actor_visible_revision:index,prepared_ms:priorEnd??r.start_ms
 });
}
export function validateNarrativeCheckpoint(root){
 const v2=root?.format===NEXT_ROOT_FORMAT;
 if(!exact(root,v2?[...rootKeys,'narrative_activation_revision']:rootKeys)||
    (!v2&&root.format!==LEGACY_ROOT_FORMAT)||root.world_id!=='M1A-FIX'||
    root.world?.world_id!==root.world_id||root.world?.epoch_id!=='E1'||
    root.world?.player?.actor_id!=='FIX-P'||!uint(root.revision)||
    root.revision!==root.world?.revision||!Array.isArray(root.receipts)||root.receipts.length!==root.revision)
  fail('invalid narrative checkpoint');
 const activation=v2?root.narrative_activation_revision:null;
 if(v2&&(!uint(activation)||activation>root.revision))fail('invalid narrative activation boundary');
 const commands=new Set();let end=null;
 for(const [index,item] of root.receipts.entries()){
  const r=item?.receipt;
  if(!exact(item,['command_id','choice_id','receipt'])||item.command_id!==r?.command_id||
     item.choice_id!==r?.source_choice_id||r?.receipt_id!=='RCPT-'+item.command_id||
     commands.has(item.command_id)||r?.content_version!==receiptVersionAt(activation,index))
    fail('invalid narrative version chain');
  validateShape(r,index,end);commands.add(item.command_id);end=r.end_ms;
 }
 if(end!==null&&end!==root.world.now_ms)fail('invalid narrative head time');
 return Object.freeze({activation_revision:activation,next_version:receiptVersionAt(activation,root.revision)});
}

// Pure proposed transition, not an authorization to persist it. Caller MUST
// have exclusive migration admission, audit the v1 root and recover the journal
// under that same lock. No receipt, world state, or fictional time is changed.
export function planNarrativeActivation(auditedRoot,pendingJournal){
 if(pendingJournal!==null)fail('recover pending action before narrative activation');
 const policy=validateNarrativeCheckpoint(auditedRoot);
 if(policy.activation_revision!==null)fail('narrative activation already established');
 const next={...JSON.parse(JSON.stringify(auditedRoot)),format:NEXT_ROOT_FORMAT,narrative_activation_revision:auditedRoot.revision};
 validateNarrativeCheckpoint(next);
 return next;
}

// Use only on a causally audited committed segment. This dispatcher never
// chooses content using the application version or the current world state.
export function resolveBoundNarrative(segment){
 if(!segment||typeof segment.text!=='string'||typeof segment.receipt_bytes!=='string')fail('invalid narrative segment');
 let r;try{r=JSON.parse(segment.receipt_bytes);}catch{fail('invalid narrative receipt bytes');}
 if(!scope(r)||![LEGACY_RECEIPT_VERSION,NEXT_RECEIPT_VERSION].includes(r.content_version)||
    (segment.content_version!==undefined&&segment.content_version!==r.content_version))
  fail('unsupported or divergent narrative version');
 const index=r.resulting_public_head?.actor_visible_revision-1;
 if(!uint(index))fail('invalid narrative receipt revision');
 const normalized=validateShape(r,index,null);
 if(r.content_version===LEGACY_RECEIPT_VERSION)return resolveNovelPassage(segment);
 // Immutable v2 rendering table: authored lobby scenes plus frozen legacy
 // presentation for all other outcomes. Unknown evidence retains canonical text.
 const legacyInput={...segment,content_version:LEGACY_RECEIPT_VERSION,receipt_bytes:JSON.stringify(normalized)};
 const scene=previewLobbyScene(legacyInput);
 if(scene)return Object.freeze({...scene,version:'b2-novel-v2'});
 const legacy=resolveNovelPassage(legacyInput);
 return Object.freeze({...legacy,version:legacy.version===null?null:'b2-novel-v2',
  variant_id:legacy.variant_id===null?null:'legacy.'+legacy.variant_id});
}

import {previewStationaryScene,previewCommunicationScene,previewMovementScene} from './b2_stationary_scene_candidate.mjs';

// M1-NARR-05: one consolidated editorial preview, not an activated receipt
// version. Only causally audited v1 segments may enter. Keep resolveBoundNarrative
// and its v1/v2 root policy unchanged; never persist these preview selections.
export const CONSOLIDATED_PREVIEW_VERSION='b2-consolidated-editorial-candidate';
export function previewConsolidatedNarrative(segment){
 if(!segment||typeof segment.text!=='string'||typeof segment.receipt_bytes!=='string')return null;
 try{
  const r=JSON.parse(segment.receipt_bytes);
  if(!scope(r)||r.content_version!==LEGACY_RECEIPT_VERSION||
    (segment.content_version!==undefined&&segment.content_version!==r.content_version))return null;
  const index=r.resulting_public_head?.actor_visible_revision-1;
  if(!uint(index)||r.receipt_id!=='RCPT-'+r.command_id)return null;
  const checked=validateShape(r,index,null),evidence='FIX-PLAYER-'+(index+1);
  if(checked.visible_event_ids.length!==1||checked.visible_event_ids[0]!==evidence)return null;
  if(segment.evidence_ids!==undefined&&(!Array.isArray(segment.evidence_ids)||segment.evidence_ids.length!==1||segment.evidence_ids[0]!==evidence))return null;
  const options=[previewLobbyScene(segment),previewStationaryScene(segment),previewCommunicationScene(segment),previewMovementScene(segment)].filter(Boolean);
  if(options.length!==1)return null; // No ambiguous match or fabricated fallback.
  const scene=options[0];
  return Object.freeze({version:CONSOLIDATED_PREVIEW_VERSION,catalog_version:scene.version,variant_id:scene.variant_id,text:scene.text,
   source_receipt_id:checked.receipt_id,evidence_ids:Object.freeze([evidence]),facts:scene.facts??Object.freeze([]),reply_source_id:scene.reply_source_id??null});
 }catch{return null;}
}

// M1-NARR-07: proposed immutable v3 presentation, for review only. This
// does not admit v3 checkpoints or authorize a writer. The existing v1/v2
// dispatcher remains frozen. Do not use this export on a live save until
// the coordinator approves and persists an immutable version boundary.
export const PROPOSED_RECEIPT_VERSION='m1a-demo-v3';
export const PROPOSED_PROSE_VERSION='b2-novel-v3';
export function resolveProspectiveNarrative(segment){
 if(!segment||typeof segment.text!=='string'||typeof segment.receipt_bytes!=='string')fail('invalid narrative segment');
 let r;try{r=JSON.parse(segment.receipt_bytes);}catch{fail('invalid narrative receipt bytes');}
 if(r?.content_version!==PROPOSED_RECEIPT_VERSION)return resolveBoundNarrative(segment);
 if(!scope(r)||(segment.content_version!==undefined&&segment.content_version!==r.content_version))fail('unsupported or divergent narrative version');
 const index=r.resulting_public_head?.actor_visible_revision-1;
 if(!uint(index)||r.receipt_id!=='RCPT-'+r.command_id)fail('invalid proposed narrative identity');
 const checked=validateShape(r,index,null),evidence='FIX-PLAYER-'+(index+1);
 if(checked.visible_event_ids.length!==1||checked.visible_event_ids[0]!==evidence||
    (segment.evidence_ids!==undefined&&(!Array.isArray(segment.evidence_ids)||segment.evidence_ids.length!==1||segment.evidence_ids[0]!==evidence)))fail('invalid proposed narrative evidence');
 const input={...segment,content_version:LEGACY_RECEIPT_VERSION,receipt_bytes:JSON.stringify(checked)};
 const scene=previewConsolidatedNarrative(input);
 if(scene)return Object.freeze({text:scene.text,version:PROPOSED_PROSE_VERSION,variant_id:scene.variant_id,
  facts:scene.facts,reply_source_id:scene.reply_source_id,reason:null});
 // The unpublished v3 catalog covers the supported fixture rows. A failed
 // catalog match must never be upgraded to an authored identity by the
 // more permissive historical renderer. Retain the validated controller's
 // canonical passage only. v1/v2 dispatch above remains unchanged.
 return Object.freeze({text:segment.text,version:null,variant_id:null,reason:'unsupported_catalog_evidence'});
}
