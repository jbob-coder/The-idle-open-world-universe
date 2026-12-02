// Read-only creation-profile presentation. V2 does not derive age or attributes.
import {backgrounds,validatePreviewProfile} from './character_draft.mjs';
import {validateAgeFreeProfile} from './age_free_profile_candidate.mjs';
import {initialHumanAttributes} from './initial_human_attributes.mjs';
export function projectCreationStatus(profile){
 const missing=profile===null||profile===undefined;
 const v2=!missing&&validateAgeFreeProfile(profile);
 const v1=!missing&&!v2&&validatePreviewProfile(profile);
 if(!v1&&!v2)return {profile:null,identityRows:[],baseline:null,canComplete:missing,note:missing?
  'This developer save has no creation profile. No initial attributes can be derived. Existing saves are preserved.':
  'The saved creation profile could not be validated. No initial attributes or replacement profile are assumed. Existing data is preserved.'};
 // Only the existing legacy route can read its historical v1 age-dependent baseline.
 // The future V2 host never invokes this legacy generator.
 const baseline=v1?initialHumanAttributes(profile):null;
 const identityRows=[['Name',profile.name],...(v1?[['Starting age',String(profile.age)]]:[]),
  ['Alias',profile.alias??'None'],['Background',backgrounds.find(([id])=>id===profile.background)?.[1]],
  ['Intended alignment',profile.alignment]];
 return {profile,identityRows,baseline,canComplete:false,note:v2?
  'Creation profile saved. Age-independent starting attributes are not connected; no initial or live values are assumed.':
  'Profile-derived initial values on the 0–20 human scale. Live training, injuries and modifiers are not connected.'+(baseline?.provisionalAgeFive?' Age-five balance is provisional.':'')};
}
