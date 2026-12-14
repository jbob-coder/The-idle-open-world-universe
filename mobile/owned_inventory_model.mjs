import {FIELD_DRESSING_ID,FIELD_DRESSING_ROW} from '../tools/b2_field_dressing_review.mjs';
import {catalogRows} from './scoped_action_catalog.mjs';
// Read-only presentation of the existing authenticated own inventory contract.
// Missing or unresolved data is not an empty inventory. No receipt reconstruction.
export function projectOwnedInventory(view,{busy=false,pending=false}={}){
 if(busy||pending)return null;
 const rows=view?.ownStatus?.inventory;
 if(!Array.isArray(rows)||rows.length>256)return null;
 const seen=new Set(),items=[];
 for(const row of rows){
  if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).length!==2||
   !Object.hasOwn(row,'item_id')||!Object.hasOwn(row,'quantity')||
   typeof row.item_id!=='string'||!/^[A-Za-z0-9_-]{1,64}$/.test(row.item_id)||
   !Number.isSafeInteger(row.quantity)||row.quantity<=0||seen.has(row.item_id))return null;
  seen.add(row.item_id);
  items.push({item_id:row.item_id,label:row.item_id===FIELD_DRESSING_ID?'Field dressing':row.item_id==='ECO-SUPPLY'?'Supply item':row.item_id==='METEORITE-FRAGMENT'?'Meteorite fragment':row.item_id==='METEORITE-INERT'?'Inert stone':row.item_id,quantity:row.quantity});
 }
 return items;
}

// Read-only guidance, not command or activation authority.
export function projectOwnedItemUse(view,options={}){
 const items=projectOwnedInventory(view,options);
 if(items===null||!items.some(i=>i.item_id==='METEORITE-FRAGMENT'))return null;
 const row=catalogRows(view).find(c=>c.id==='M2_ACTIVATE-'+view.revision&&c.scope==='current'&&c.category==='Training and abilities');
 return row?{label:row.label}:null;
}

export function projectFieldDressingUse(view,options={}){
 const items=projectOwnedInventory(view,options);
 if(items===null||!items.some(i=>i.item_id===FIELD_DRESSING_ID))return null;
 const row=catalogRows(view).find(c=>c.id===FIELD_DRESSING_ROW+'-'+view.revision&&c.scope==='current'&&c.category==='Health');
 return row?{label:row.label}:null;
}
