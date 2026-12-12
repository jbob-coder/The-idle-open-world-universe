// UI-only projection of already admitted session choices; no new authority.
const travel=new Set(['TRAVEL','RETURN','RESUME']),social=new Set(['GREET','GREET_AGAIN','TALK','ASK_NAME','ASK_CONTACT','END_CONTACT']),economy=new Set(['APPLY_JOB','ACCEPT_JOB','WORK_SHIFT','BUY_SUPPLY']);
export const ACTION_CATEGORIES=Object.freeze(['All','Travel','Social','Work and trade','Practice','Combat','Daily life','Exploration','Other']);
function category(row){
 if(travel.has(row))return 'Travel';if(social.has(row))return 'Social';if(economy.has(row))return 'Work and trade';
 if(row?.startsWith('TRAIN_')||row?.startsWith('DRILL_'))return 'Practice';
 if(row?.startsWith('M3_'))return 'Combat';if(row?.startsWith('WAIT')||row?.includes('REST'))return 'Daily life';
 if(row==='LOOK'||row?.includes('METEORITE'))return 'Exploration';return 'Other';
}
export function catalogChoices(choices){
 if(!Array.isArray(choices))return [];
 const counts=new Map();for(const c of choices)if(typeof c?.id==='string')counts.set(c.id,(counts.get(c.id)??0)+1);
 return choices.filter(c=>typeof c?.id==='string'&&counts.get(c.id)===1&&typeof c.label==='string'&&c.label.trim()).map(c=>{
  const row=c.id.match(/^([A-Z][A-Z0-9_]*)-(0|[1-9][0-9]*)$/)?.[1]??null;
  return {id:c.id,label:c.label,category:category(row),scope:travel.has(row)?'other':'current',...(typeof c.consequence==='string'?{consequence:c.consequence}:{})};
 });
}
export function actionShortcuts(choices){return catalogChoices(choices).slice(0,2);}
export function filterCatalog(choices,scope='current',kind='All',query=''){
 if(!['current','other'].includes(scope)||!ACTION_CATEGORIES.includes(kind)||typeof query!=='string')return [];
 const needle=query.trim().toLowerCase().slice(0,128);
 return catalogChoices(choices).filter(c=>c.scope===scope&&(kind==='All'||c.category===kind)&&(!needle||c.label.toLowerCase().includes(needle)));
}
export function catalogSelectionAllowed({overlay,panelOpen,historyOpen,locked,localLock,recovery,active,choices,id}){
 return overlay==='actions'&&!panelOpen&&!historyOpen&&!locked&&!localLock&&!recovery&&active===true&&catalogChoices(choices).some(c=>c.id===id);
}
