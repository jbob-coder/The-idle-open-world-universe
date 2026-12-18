// Presentation-only character creation. Does not initialize or grant world state.
export const backgrounds=Object.freeze([
 ['machinery','Raised around machinery','You grew up around tools and equipment.'],
 ['hardship','Growing up in hardship','You learned to adapt to uncertainty and limited resources.'],
 ['family','A stable family life','You grew up with familiar people and everyday responsibilities.'],
 ['healthcare','Surrounded by healthcare','Medical facilities and conversations about health were familiar.'],
 ['moving','A life on the move','You became accustomed to unfamiliar neighborhoods and environments.'],
 ['custom','Write your own story','Your own description, subject to world validation.']
]);
export const disciplines=Object.freeze([
 ['Science and research',['Scientific knowledge','Research','Experimentation','Data analysis']],
 ['Engineering and technology',['Technical knowledge','Diagnostics','Design','Repair','Fabrication']],
 ['Medicine and healthcare',['Anatomy','First aid','Diagnosis','Treatment','Pharmacology']],
 ['Combat and martial arts',['Unarmed combat','Weapon proficiency','Defensive techniques','Combat tactics']],
 ['Investigation',['Deduction','Evidence analysis','Observation','Interviewing']],
 ['Business and economics',['Finance','Negotiation','Trade','Management']],
 ['Technology and computing',['Programming','Networking','Cybersecurity','Systems analysis']],
 ['Survival and exploration',['Navigation','Tracking','Resource management','Environmental knowledge']]
]);
export const alignments=Object.freeze([['Hero','Stable circumstances and legitimate opportunities.'],['Villain','Underground contacts, greater legal and personal risks.'],['Undefined','Shallow acquaintances on both sides; no privileged access.']]);
export const BUDGET=6;
export const stages=['name','age','alias','background','mastery','alignment','review'];
export function newDraft(){return {name:'',age:'',alias:'',background:'',custom:'',allocation:{},alignment:''};}
const keys=new Set(disciplines.flatMap(([_,attrs],i)=>attrs.map((__,j)=>i+':'+j)));
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const allocationOK=a=>record(a)&&Object.entries(a).every(([k,v])=>keys.has(k)&&Number.isInteger(v)&&v>0&&v<=BUDGET);
const customOK=v=>typeof v==='string'&&v.length<=2000&&v.trim().length>0&&v===v.trim()&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v)&&[...v].every(c=>{const n=c.codePointAt(0);return n<0xd800||n>0xdfff;});
export const spent=d=>Object.values(d.allocation).reduce((a,b)=>a+b,0);
export function validStage(d,stage){
 if(!record(d))return false;
 switch(stage){
 case 'name':return typeof d.name==='string'&&d.name.trim().length>0&&textOK(d.name.trim(),60);
 case 'age':return typeof d.age==='string'&&/^(?:[5-9]|1[0-8])$/.test(d.age);
 case 'alias':return typeof d.alias==='string'&&d.alias.length<=60&&textOK(d.alias.trim(),60);
 case 'background':return backgrounds.some(([id])=>id===d.background)&&(d.background!=='custom'||typeof d.custom==='string'&&d.custom.length<=2000&&customOK(d.custom.trim()));
 case 'mastery':return allocationOK(d.allocation)&&spent(d)===BUDGET;
 case 'alignment':return alignments.some(([id])=>id===d.alignment);
 case 'review':return stages.slice(0,-1).every(s=>validStage(d,s))&&validatePreviewProfile({version:1,...draftSummary(d)});
 default:return false;
 }
}
export function changeAllocation(d,key,delta){
 if(!record(d)||!allocationOK(d.allocation)||spent(d)>BUDGET||!keys.has(key)||![1,-1].includes(delta))return d;
 const next=(d.allocation[key]??0)+delta;
 if(next<0||spent(d)+delta>BUDGET)return d;
 const allocation={...d.allocation};if(next===0)delete allocation[key];else allocation[key]=next;
 return {...d,allocation};
}
export function draftSummary(d){
 return {name:d.name.trim(),age:Number(d.age),alias:d.alias.trim()||null,background:d.background,custom:d.background==='custom'?d.custom.trim():null,allocation:{...d.allocation},alignment:d.alignment};
}

// Selected creation profile, not earned stats, biography validation or a generated world.
const textOK=(v,max)=>typeof v==='string'&&v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v)&&[...v].every(c=>{const n=c.codePointAt(0);return n<0xd800||n>0xdfff;});
export function validatePreviewProfile(p){
 if(!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).length!==8||!['version','name','age','alias','background','custom','allocation','alignment'].every(k=>Object.hasOwn(p,k)))return false;
 if(p.version!==1||!textOK(p.name,60)||p.name!==p.name.trim()||!p.name||!Number.isInteger(p.age)||p.age<5||p.age>18||!(p.alias===null||textOK(p.alias,60)&&p.alias.length>0&&p.alias===p.alias.trim())||!backgrounds.some(([id])=>id===p.background)||!alignments.some(([id])=>id===p.alignment))return false;
 if(p.background==='custom'?!customOK(p.custom):p.custom!==null)return false;
 return allocationOK(p.allocation)&&spent(p)===BUDGET;
}
export function profileFromDraft(d){
 if(!validStage(d,'review'))throw Error('Incomplete creation profile');
 const p={version:1,...draftSummary(d)};
 if(!validatePreviewProfile(p))throw Error('Invalid creation profile');
 return p;
}

// Primary New Game requires a validated creation profile. The explicit legacy
// developer fixture may remain profile-less; existing saves are not migrated.
export function canSkipCreationProfile(mode,completing=false){return mode==='legacy'&&completing===false;}
export function profileForNewPreview(mode,useDraft,draft){
 if(!['legacy','clock'].includes(mode)||typeof useDraft!=='boolean')throw Error('Invalid creation mode');
 if(useDraft)return profileFromDraft(draft);
 if(canSkipCreationProfile(mode))return null;
 throw Error('Complete the character profile before starting the NPC-enabled world');
}
