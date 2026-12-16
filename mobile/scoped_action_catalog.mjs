import {empathyResponseRow} from '../tools/natural15_empathy_response_receipt.mjs';
import {clinicTreatmentRow} from '../tools/b2_m2_receipt_contract.mjs';
// Read-only presentation of the current authorized session choices, never a command source.
import {isCraftRow} from '../tools/natural15_craft_fixture.mjs';
import {isHandcartRow} from '../tools/rpg_handcart_receipt.mjs';
export const ACTION_CATEGORIES=Object.freeze(['All','Opportunities','Movement','Conversation','Work and trade','Training and abilities','Combat','Health','Rest and wait','Other']);
const category=row=>row===clinicTreatmentRow?'Health':(isHandcartRow(row)||isCraftRow(row))?'Opportunities':['TRAVEL','RETURN','RESUME'].includes(row)?'Movement':['GREET','GREET_AGAIN','TALK','ASK_NAME','ASK_CONTACT','ASK_WORK_ROLE',empathyResponseRow,'END_CONTACT'].includes(row)?'Conversation':['APPLY_JOB','ACCEPT_JOB','WORK_SHIFT','BUY_SUPPLY','RESIGN_JOB'].includes(row)?'Work and trade':/^(TRAIN_|M2_|BALANCE|CONTROL_)/.test(row)?'Training and abilities':row.startsWith('M3_')?'Combat':/^(WAIT|REST_HOME)/.test(row)?'Rest and wait':'Other';
export function catalogRows(view){
 if(!Number.isSafeInteger(view?.revision)||view.revision<0||!Array.isArray(view.choices))return [];
 const counts=new Map();for(const c of view.choices)if(typeof c?.id==='string')counts.set(c.id,(counts.get(c.id)??0)+1);
 const suffix='-'+view.revision;
 return view.choices.flatMap(c=>{
  if(typeof c?.id!=='string'||counts.get(c.id)!==1||!c.id.endsWith(suffix)||typeof c.label!=='string'||!c.label.trim())return [];
  const row=c.id.slice(0,-suffix.length);if(!/^[A-Z0-9_]+$/.test(row))return [];
  const group=category(row),scope=group==='Movement'||row==='END_CONTACT'?'other':'current';
  return [{id:c.id,label:c.label,category:group,scope,consequence:typeof c.consequence==='string'?c.consequence:null,expected_duration_ms:Number.isSafeInteger(c.expected_duration_ms)&&c.expected_duration_ms>0?c.expected_duration_ms:null}];
 });
}
export function filterCatalog(rows,{scope='current',category='All',query=''}={}){
 if(!['current','other'].includes(scope)||!ACTION_CATEGORIES.includes(category)||typeof query!=='string')return [];
 const q=query.trim().toLowerCase();
 return rows.filter(c=>c.scope===scope&&(category==='All'||c.category===category)&&(!q||c.label.toLowerCase().includes(q)));
}
export function shortcutRows(rows){
 const opportunities=rows.filter(c=>c.category==='Opportunities'||c.category==='Health');
 // At a local incident, make all genuine alternatives visible; keep a return action
 // if one is currently available. Everything else remains in the full catalog.
 if(opportunities.length){const leave=rows.find(c=>/^RETURN-\d+$/.test(c.id));return leave?[...opportunities,leave]:opportunities;}
 return rows.slice(0,2);
}
// The catalog is needed only when the current shortcuts omit an authorized choice.
export function hasAdditionalActions(rows,shortcuts){
 const visible=new Set(shortcuts.map(c=>c.id));
 return rows.some(c=>!visible.has(c.id));
}
export function canSelectCatalogRow(view,id){return catalogRows(view).some(c=>c.id===id);}

export function actionTimeLabel(row){
 const ms=row?.expected_duration_ms;
 if(!Number.isSafeInteger(ms)||ms<=0)return 'Expected time: unavailable';
 const seconds=ms/1000,whole=ms%60000===0?String(ms/60000)+' min':String(seconds)+' s';
 return (row.category==='Movement'?'Movement step: ':'Expected time: ')+whole+(row.category==='Movement'?' (not full journey)':'');
}
