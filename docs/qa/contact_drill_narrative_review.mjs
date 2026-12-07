// Editorial review only. Input is the detached result of the pinned drill
// stage, NOT an authenticated receipt or permission to publish before commit.
// Do not wire this module into the live renderer; no new receipt version.
export const DRILL_EDITORIAL_VERSION='contact-drill-editorial-v1-review';
const passages=Object.freeze({
 completed_observed:'You complete the minute of practice, sustaining changes in traction for short intervals. The changes you sustain give you something to compare across the exercise. The practice records temporary changes in traction, not a permanent alteration to the surface.',
 completed_partial:'You finish the exercise. Some of the attempts provide useful observations, though the results are incomplete. You have a record of what occurred during the practice, rather than a guarantee that you can reproduce every part of it.',
 completed_failed_observed:'You finish the exercise after attempts in which your control gives way before the change takes hold. Those attempts provide information about the limits of your control. They do not establish a successful change in grip for the attempts that failed.',
 completed_no_qualifying_evidence:'You finish the exercise. Nothing from this session qualifies toward mastery.',
 interrupted_observed:'The exercise ends before the planned minute is over. The observations made before it ends remain part of the practice record.',
 interrupted_failed_observed:'The exercise ends early. Among the attempts made before it stops are occasions when your control gives way before the change takes hold.',
 interrupted_no_qualifying_evidence:'The exercise ends before the planned minute is over. Nothing from the interrupted session qualifies toward mastery.'
});
const unlocks=Object.freeze({
 'AB-00001-N02':'Technique available: Release Bias.',
 'AB-00001-N03':'Technique upgrade available: Grip Bias, level 2.'
});
const nat=n=>Number.isSafeInteger(n)&&n>=0;
export function previewContactDrillNarrative(stage){
 if(!stage||typeof stage.outcome!=='string'||!Object.hasOwn(passages,stage.outcome)||!nat(stage.elapsedMs)||stage.elapsedMs===0||stage.elapsedMs>60000||
    ![stage.qualifyingMs,stage.qualifiedEffectMs,stage.qualifiedFailedMs,stage.masteryDelta].every(nat)||
    stage.qualifyingMs>Math.min(30000,stage.elapsedMs)||stage.qualifiedEffectMs+stage.qualifiedFailedMs!==stage.qualifyingMs||
    !Array.isArray(stage.effects)||!Array.isArray(stage.failedAttempts)||!Array.isArray(stage.newlyAvailable)||!Array.isArray(stage.mastery?.available))return null;
 // The pinned drill stage has exactly one label for a given evidence summary.
 // Reject relabelled results rather than select a different authored passage.
 const interrupted=stage.elapsedMs<60000;
 const failureOnly=stage.qualifiedEffectMs===0&&stage.qualifiedFailedMs>0;
 const expected=interrupted?(failureOnly?'interrupted_failed_observed':stage.qualifyingMs?'interrupted_observed':'interrupted_no_qualifying_evidence'):
   stage.qualifiedEffectMs===30000?'completed_observed':failureOnly?'completed_failed_observed':stage.qualifyingMs?'completed_partial':'completed_no_qualifying_evidence';
 if(stage.outcome!==expected||(stage.qualifyingMs===0&&stage.masteryDelta!==0))return null;
 if((stage.qualifiedEffectMs>0&&stage.effects.length===0)||(stage.qualifiedFailedMs>0&&!stage.failedAttempts.some(x=>x?.meaningful===true)))return null;
 if(new Set(stage.newlyAvailable).size!==stage.newlyAvailable.length||stage.newlyAvailable.some(id=>typeof id!=='string'||!Object.hasOwn(unlocks,id)||!stage.mastery.available.includes(id))||
    (stage.newlyAvailable.length&&stage.masteryDelta===0))return null;
 const notices=[];
 if(stage.masteryDelta>0)notices.push('Contact Bias mastery increased.');
 for(const id of stage.newlyAvailable)notices.push(unlocks[id]);
 return Object.freeze({version:DRILL_EDITORIAL_VERSION,variant_id:'contact-drill.'+stage.outcome,text:passages[stage.outcome],notices:Object.freeze(notices)});
}
