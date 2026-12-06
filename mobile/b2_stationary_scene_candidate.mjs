// M1-NARR-02: offline editorial preview for existing B2 stationary actions.
// Never replace committed v1/v2 prose. A future content version needs the
// reviewed durable version binding; this module does not activate it.
// Caller supplies a causally audited, actor-scoped committed receipt segment.
import {validateM1aScopedReceipt} from '../tools/narrative_player_flow.mjs';
import {validTrainingReceipt} from '../tools/b2_training.mjs';
import {validMinuteWaitReceipt} from '../tools/b2_wait.mjs';
import {isB2Message,b2MessageText} from '../tools/b2_whisper.mjs';

export const STATIONARY_CANDIDATE_VERSION='b2-stationary-prose-v3-candidate';
const rows=Object.freeze({
 TRAIN_BALANCE:Object.freeze([
  'You begin with both feet on the floor, then shift your weight toward one leg without lifting the other. The movement is small. You return to the middle and repeat it on the opposite side, keeping the pace slow enough to follow each change of position. There is no equipment involved, only the space available in the apartment and the movement itself. You continue the exercise until the minute is over.',
  'You spend the next minute on the basic balance drill. Instead of making large movements, you work through short shifts from one side to the other, returning to a neutral stance between them. Each repetition follows the same pattern. You finish the allotted practice without turning it into a different exercise or extending the session.',
  'You take up a standing position and begin a set of balance exercises. The movement goes from the middle to one side, back through the middle, and then to the other side. You keep the repetitions measured rather than trying to see how quickly you can get through them. A minute passes before you bring this set to an end.'
 ]),
 TRAIN_CONTROL:Object.freeze([
  'You work through a more deliberate sequence of weight shifts. From the starting position, you move a little to one side and hold that position before coming back to the middle. You repeat the movement on the other side, leaving a brief pause between each repetition. Unlike a continuous drill, this exercise gives each position its own part of the sequence. You complete the minute and end the practice there.',
  'You arrange the exercise around the transitions between positions. You move from a neutral stance into a controlled shift, pause, and return before starting the next repetition. You use the same measured sequence on both sides. The exercise continues for the allotted minute; when the interval ends, you stop rather than adding another set.',
  'You begin the controlled practice with a small movement and a pause. The next movement returns you to your starting position, and the sequence begins again on the opposite side. You give the change in position and the pause equal attention throughout the drill. After a minute of these deliberate repetitions, the exercise comes to an end.'
 ]),
 WAIT_MINUTE:Object.freeze([
  'You stay in the apartment. A minute passes without another activity being started.',
  'For the next minute, you remain where you are in the apartment. Then the wait ends.',
  'You let a minute pass in the apartment before choosing what to do next.'
 ])
});
export const stationaryCandidateRows=Object.freeze(Object.keys(rows));
const uint=n=>Number.isSafeInteger(n)&&n>=0;

function checkedSceneReceipt(segment){
 if(!segment||typeof segment.receipt_bytes!=='string'||typeof segment.text!=='string')return null;
 try{
  const r=JSON.parse(segment.receipt_bytes);
  if(!r||r.content_version!=='m1a-demo-v1'||r.world_id!=='M1A-FIX'||r.epoch_id!=='E1'||r.actor_id!=='FIX-P'||
     (segment.content_version!==undefined&&segment.content_version!==r.content_version)||
     typeof r.source_row_id!=='string')return null;
  const rev=r.resulting_public_head?.actor_visible_revision;
  if(!uint(rev)||rev<1||r.receipt_id!=='RCPT-'+r.command_id)return null;
  const checked=validateM1aScopedReceipt(r,{command_id:r.command_id,choice_id:r.source_choice_id,row_id:r.source_row_id,
   world_id:r.world_id,epoch_id:r.epoch_id,actor_id:r.actor_id,actor_visible_revision:rev-1,prepared_ms:r.start_ms});
  const evidence='FIX-PLAYER-'+rev;
  if(checked.visible_event_ids.length!==1||checked.visible_event_ids[0]!==evidence)return null;
  if(segment.evidence_ids!==undefined&&(!Array.isArray(segment.evidence_ids)||segment.evidence_ids.length!==1||segment.evidence_ids[0]!==evidence))return null;
  return checked;
 }catch{return null;}
}

function sceneResult(r,version,prefix,options){
 const rev=r.resulting_public_head.actor_visible_revision,slot=(rev-1)%options.length;
 return Object.freeze({version,variant_id:prefix+'.'+r.source_row_id.toLowerCase()+'.'+slot,
  text:options[slot],source_receipt_id:r.receipt_id,evidence_ids:Object.freeze([...r.visible_event_ids])});
}
export function previewStationaryScene(segment){
 const r=checkedSceneReceipt(segment);
 if(!r||!Object.hasOwn(rows,r.source_row_id)||(!validTrainingReceipt(r)&&!validMinuteWaitReceipt(r)))return null;
 return sceneResult(r,STATIONARY_CANDIDATE_VERSION,'stationary',rows[r.source_row_id]);
}

// Communication remains authored, outgoing-only and independent of the
// recipient's private state. Use the existing message catalog verbatim.
export const COMMUNICATION_CANDIDATE_VERSION='b2-communication-prose-v3-candidate';
const sentOptions=Object.freeze([
 text=>'You send Mara a message through Whisper: “'+text+'” No delivery or reply has been recorded.',
 text=>'You send the following message to Mara: “'+text+'” The outgoing message is recorded. There is no delivery or reply record.',
 text=>'Through Whisper, you send Mara the message: “'+text+'” For now, the record confirms only your own send.'
]);
const withdrawOptions=Object.freeze([
 'You withdraw your permission to use the contact. You can no longer send messages through that contact without a new exchange of permission.',
 'You end the contact permission. Any outgoing messages remain in the record. No response from the other person is established by the withdrawal.',
 'You withdraw the contact. A new exchange of permission is required before you can use it again.'
]);
export function previewCommunicationScene(segment){
 const r=checkedSceneReceipt(segment);
 if(!r||r.outcome!=='completed'||r.end_ms-r.start_ms!==5000||r.activity_view!==null||
  r.own_effects.length!==0||r.observed_facts.length!==0||r.visible_counterparty_response!==null)return null;
 if(r.source_row_id==='END_CONTACT')return sceneResult(r,COMMUNICATION_CANDIDATE_VERSION,'communication',withdrawOptions);
 if(!isB2Message(r.source_row_id))return null;
 return sceneResult(r,COMMUNICATION_CANDIDATE_VERSION,'communication',sentOptions.map(make=>make(b2MessageText(r.source_row_id))));
}
