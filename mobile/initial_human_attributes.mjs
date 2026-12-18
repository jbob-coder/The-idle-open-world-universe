// Versioned, deterministic initial human reference values from the saved creation profile.
// Approved age-band ranges in docs/ATTRIBUTES.md. Not live effective stats or progression.
// Age 5 is a provisional conservative extrapolation, not an approved balance rule.
import {validatePreviewProfile} from './character_draft.mjs';
const rows=[
 ['Strength',2,4,4,7,6,10,6,11],['Agility',3,6,5,9,6,11,6,11],['Endurance',2,5,4,8,5,10,6,11],['Movement speed',3,5,4,8,6,11,6,11],['Durability',2,4,3,6,5,8,6,10],['Dexterity',2,5,4,8,5,10,6,11],['Flexibility',6,10,7,11,6,11,5,10],['Coordination',2,5,4,8,5,10,6,11],['Balance',3,6,5,8,6,10,6,11],['Recovery',5,9,6,10,7,12,7,11],
 ['Intelligence',2,5,4,7,5,10,6,11],['Perception',3,6,4,8,5,10,6,11],['Willpower',1,4,3,6,4,9,6,11],['Awareness',2,5,4,7,5,10,6,11],['Composure',1,4,3,6,4,8,5,10],['Memory',3,6,4,9,6,11,6,12],['Concentration',1,4,3,7,5,9,6,11],['Reasoning',1,4,3,7,5,10,6,11],['Creativity',4,8,5,10,6,11,6,11],['Adaptability',4,8,5,9,6,10,6,11],
 ['Charisma',2,6,3,8,4,10,5,11],['Persuasion',1,3,2,6,4,8,5,10],['Empathy',2,5,3,7,5,10,6,11],['Leadership',1,3,2,5,3,8,4,10],['Deception',1,3,2,6,4,8,5,10],['Intimidation',0,2,1,4,3,7,4,10],['Negotiation',1,3,2,5,4,8,5,10],['Social awareness',2,4,3,7,5,9,6,11]
];
export const INITIAL_ATTRIBUTE_VERSION='human-start-v1';
function stableHash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0;}
export function initialHumanAttributes(profile){
 if(!validatePreviewProfile(profile))return null;
 const band=profile.age<=9?0:profile.age<=12?1:profile.age<=17?2:3;
 const identity=JSON.stringify([INITIAL_ATTRIBUTE_VERSION,profile.name,profile.age,profile.alias,profile.background,profile.custom,profile.alignment,Object.entries(profile.allocation).sort(([a],[b])=>a<b?-1:a>b?1:0)]);
 const values=Object.fromEntries(rows.map(([label,...ranges])=>{
  const lower=Math.max(0,ranges[2*band]-(profile.age===5?1:0));
  const upper=Math.max(lower,ranges[2*band+1]-(profile.age===5?1:0));
  return [label,lower+stableHash(identity+'|'+label)%(upper-lower+1)];
 }));
 return Object.freeze({version:INITIAL_ATTRIBUTE_VERSION,age:profile.age,provisionalAgeFive:profile.age===5,values:Object.freeze(values)});
}
