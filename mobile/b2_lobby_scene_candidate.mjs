// GS-NARR-001: reviewed-shape authored content candidate, NOT a live renderer.
// Consumes only an already validated B2 v1 segment. No calls to simulation,
// no mutations, no new choice/effect authority, no runtime model.
// Candidate preview must never replace committed v1 presentation. Activation
// requires a reviewed, durable content-version binding for future receipts.
import {resolveNovelPassage} from './b2_novel.mjs';

export const LOBBY_CANDIDATE_VERSION='b2-lobby-authored-v2-candidate';
const entry=(reply,text)=>Object.freeze({reply,text});
const scenes=Object.freeze({
 'LOOK.completed':entry(null,'You pause in the shared entrance hall on the ground floor. The lobby connects to the stairs leading back upstairs. Someone else is here. You have taken a moment to look around, but you have not spoken to the other person.'),
 'GREET.completed':entry('Hello.','You greet the person in the lobby. “Hello,” comes the reply. The greeting is returned, but you have not yet asked for a conversation.'),
 'GREET.refused':entry('Not right now, please.','You greet the person in the lobby. “Not right now, please.” The answer is brief and leaves the exchange there.'),
 'GREET.failed_actual':entry(null,'You greet the person in the lobby, but receive no reply. There is no answer for you to respond to.'),
 'GREET_AGAIN.completed':entry('Hello again.','You greet the person once more. “Hello again.” The reply acknowledges the earlier greeting.'),
 'GREET_AGAIN.refused':entry('Hello again. Not right now, please.','You greet the person again. “Hello again. Not right now, please.” The earlier encounter is acknowledged, but the answer does not invite further conversation.'),
 'GREET_AGAIN.failed_actual':entry(null,'You greet the person again. This time, no reply comes.'),
 'TALK.completed':entry('I have a moment. Good to see you.','You ask whether the person has a moment to talk. “I have a moment. Good to see you.” You share a brief conversation in the lobby.\n\nThe exchange ends without a promise of another meeting or an exchange of contact details.'),
 'TALK.refused':entry('I cannot talk right now.','You ask whether the person has a moment to talk. “I cannot talk right now.” The request is declined. You have not had the conversation you asked for.'),
 'TALK.failed_actual':entry(null,'You ask whether the person has a moment to talk. No answer follows. No conversation takes place.'),
 'ASK_NAME.completed':entry('My name is Mara.','You ask the person’s name. “My name is Mara.” You now have the name Mara has chosen to tell you. It is an introduction, not permission to contact her outside this encounter.'),
 'ASK_NAME.refused':entry('I would rather not share my name right now.','You ask the person’s name. “I would rather not share my name right now.” The question remains unanswered.'),
 'ASK_NAME.failed_actual':entry(null,'You ask the person’s name, but receive no answer. No name has been shared.'),
 'ASK_CONTACT.completed':entry('You can contact me through Whisper.','You ask whether you can exchange contact information. “You can contact me through Whisper.” Permission is given to use that channel. A later message still has no guaranteed delivery or reply.'),
 'ASK_CONTACT.refused':entry('I would rather not exchange contacts right now.','You ask whether you can exchange contact information. “I would rather not exchange contacts right now.” No contact permission is given.'),
 'ASK_CONTACT.failed_actual':entry(null,'You ask whether you can exchange contact information. No answer follows, and no permission is given.')
});
export const lobbyCandidateKeys=Object.freeze(Object.keys(scenes));
const empty=x=>Array.isArray(x)&&x.length===0;
const exact=(x,keys)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));

// Offline/editorial preview only: v1 continues to be the persisted presentation.
export function previewLobbyScene(segment){
 if(!segment||typeof segment.receipt_bytes!=='string'||typeof segment.text!=='string')return null;
 let r;try{r=JSON.parse(segment.receipt_bytes);}catch{return null;}
 if(!r||r.content_version!=='m1a-demo-v1'||r.world_id!=='M1A-FIX'||r.epoch_id!=='E1'||r.actor_id!=='FIX-P'||
    typeof r.source_row_id!=='string'||typeof r.outcome!=='string'||r.activity_view!==null||!empty(r.own_effects)||
    !Number.isSafeInteger(r.start_ms)||r.start_ms<0||!Number.isSafeInteger(r.end_ms)||r.end_ms<=r.start_ms)return null;
 const rev=r.resulting_public_head?.actor_visible_revision;
 if(!Number.isSafeInteger(rev)||rev<1||r.source_choice_id!==r.source_row_id+'-'+(rev-1))return null;
 const key=r.source_row_id+'.'+r.outcome;
 if(!Object.hasOwn(scenes,key))return null;
 const scene=scenes[key];
 if(scene.reply===null){if(r.visible_counterparty_response!==null)return null;}
 else if(!exact(r.visible_counterparty_response,['source_id','text'])||r.visible_counterparty_response.source_id!=='LOBBY-PERSON'||r.visible_counterparty_response.text!==scene.reply)return null;
 if(r.source_row_id==='LOOK'){
  const f=r.observed_facts?.[0];
  if(!Array.isArray(r.observed_facts)||r.observed_facts.length!==1||
     !exact(f,['fact_id','source_id','as_of_ms','text','certainty'])||f.fact_id!=='FIX-LOOK-'+rev||f.source_id!=='FIX-PLAYER-'+rev||
     f.as_of_ms!==r.end_ms||f.certainty!=='observed'||f.text!=='Someone else is present in the shared lobby.')return null;
 }else if(!empty(r.observed_facts))return null;
 const prior=resolveNovelPassage(segment);
 if(prior.version!=='b2-novel-v1'||prior.reason!==null)return null;
 return Object.freeze({version:LOBBY_CANDIDATE_VERSION,variant_id:'lobby.'+key.toLowerCase(),
   text:scene.text,facts:prior.facts,reply_source_id:prior.reply_source_id});
}
