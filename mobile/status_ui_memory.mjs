// Session-local presentation memory. Never serialized into a world or used as gameplay authority.
const groups=Object.freeze(['Physical','Mental','Social']);
const pages=new Set(['home','character','abilities','inventory','development','field-mastery','public-standing','finances']);
export function createStatusUiMemory(){return {group:'Physical',offsets:Object.create(null)};}
export function statusScrollKey(page,group){
 if(page==='attributes')return groups.includes(group)?'attributes:'+group:null;
 return pages.has(page)?page:null;
}
function validKey(key){return typeof key==='string'&&(pages.has(key)||groups.some(g=>key==='attributes:'+g));}
export function rememberStatusGroup(memory,group){if(groups.includes(group)){memory.group=group;return true;}return false;}
export function readStatusGroup(memory){return groups.includes(memory.group)?memory.group:'Physical';}
export function rememberStatusOffset(memory,key,offset){
 if(!validKey(key)||typeof offset!=='number'||!Number.isFinite(offset))return false;
 memory.offsets[key]=Math.max(0,offset);return true;
}
export function readStatusOffset(memory,key){
 const n=validKey(key)?memory.offsets[key]:null;
 return typeof n==='number'&&Number.isFinite(n)&&n>=0?n:0;
}
export function restoredStatusOffset(offset,contentHeight,viewportHeight){
 if(![offset,contentHeight,viewportHeight].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0)||viewportHeight===0)return null;
 return Math.min(offset,Math.max(0,contentHeight-viewportHeight));
}
