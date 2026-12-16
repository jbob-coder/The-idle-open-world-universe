// Candidate schema only. Historical Clock policies and receipts remain authoritative.
const freeze=Object.freeze;
export const NATURAL_GROUPS=freeze({physical:freeze(['strength','agility','endurance','durability','dexterity','balance','recovery']),mental:freeze(['intelligence','perception','creativity']),social:freeze(['charisma','empathy','leadership','deception','intimidation'])});
export const NATURAL_IDS=freeze(Object.values(NATURAL_GROUPS).flat());
export const RETIRED_IDS=freeze(['movement_speed','coordination','flexibility','reasoning','awareness','composure','willpower','memory','concentration','adaptability','persuasion','negotiation','social_awareness']);
export const NATURAL_SCHEMA=10;
const exact=(x,ids)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Reflect.ownKeys(x).length===ids.length&&ids.every(id=>Object.hasOwn(x,id));
const valid=(v,min)=>Number.isSafeInteger(v)&&v>=min&&v<=20;
export function validNaturalValues(values){return exact(values,NATURAL_IDS)&&NATURAL_IDS.every(id=>valid(values[id],1));}
export function freshNaturalValues(){return freeze(Object.fromEntries(NATURAL_IDS.map(id=>[id,1])));}
export function naturalMaxHp(endurance){if(!valid(endurance,1))throw new RangeError('invalid natural endurance');return 24+4*(endurance-1);}
// Pure preflight, not a save conversion. Preserve source and refuse ambiguous investments.
export function stageLegacyNaturalValues(values){
 const all=[...NATURAL_IDS,...RETIRED_IDS];
 if(!exact(values,all)||!all.every(id=>valid(values[id],0)))throw new TypeError('invalid legacy natural values');
 const legacy=freeze({...values});
 const retainedOutOfRange=freeze(NATURAL_IDS.filter(id=>legacy[id]<1));
 const retiredNonBaseline=freeze(RETIRED_IDS.filter(id=>legacy[id]!==1));
 if(retainedOutOfRange.length||retiredNonBaseline.length)return freeze({ready:false,legacy,retainedOutOfRange,retiredNonBaseline});
 const active=freeze(Object.fromEntries(NATURAL_IDS.map(id=>[id,legacy[id]])));
 return freeze({ready:true,schema:NATURAL_SCHEMA,active,legacy});
}
