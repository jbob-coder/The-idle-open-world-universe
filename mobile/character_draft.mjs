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
export const spent=d=>Object.values(d.allocation).reduce((a,b)=>a+b,0);
export function validStage(d,stage){
 switch(stage){
 case 'name':return typeof d.name==='string'&&d.name.trim().length>0&&d.name.trim().length<=60;
 case 'age':return /^(?:[5-9]|1[0-8])$/.test(d.age);
 case 'alias':return typeof d.alias==='string'&&d.alias.length<=60;
 case 'background':return backgrounds.some(([id])=>id===d.background)&&(d.background!=='custom'||d.custom.trim().length>0&&d.custom.length<=2000);
 case 'mastery':return Object.entries(d.allocation).every(([k,v])=>keys.has(k)&&Number.isInteger(v)&&v>0)&&spent(d)===BUDGET;
 case 'alignment':return alignments.some(([id])=>id===d.alignment);
 case 'review':return stages.slice(0,-1).every(s=>validStage(d,s));
 default:return false;
 }
}
export function changeAllocation(d,key,delta){
 if(!keys.has(key)||![1,-1].includes(delta))return d;
 const next=(d.allocation[key]??0)+delta;
 if(next<0||spent(d)+delta>BUDGET)return d;
 const allocation={...d.allocation};if(next===0)delete allocation[key];else allocation[key]=next;
 return {...d,allocation};
}
export function draftSummary(d){
 return {name:d.name.trim(),age:Number(d.age),alias:d.alias.trim()||null,background:d.background,custom:d.background==='custom'?d.custom.trim():null,allocation:{...d.allocation},alignment:d.alignment};
}
