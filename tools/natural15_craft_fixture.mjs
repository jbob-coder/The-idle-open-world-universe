// Explicit disposable Clock fixture; one finite, freely available salvage cache.
// Uses existing economy inventory. No separate persistence or award loop.
import {dexterityRecipe,inspectCraft,stageCraft} from './natural_dexterity_craft_review.mjs';
import {evaluateNaturalRequirement} from './natural_attributes_v10.mjs';
import {MAX_TICK} from './world_calendar.mjs';
export const craftVersion='natural15-craft-fixture-v1';
export const technicalCraftMode='technical-v1';
export const perceptiveCraftMode='perception-v1';
export const accessibleCraftMode='accessible-v1';
export const accessibleCraftStateVersion='natural15-craft-accessible-v1';
export const craftAccessibleVersion='natural15-craft-accessible-receipt-v1';
const accessibleRows=['CRAFT_SURVEY','CRAFT_READ_BASIC','CRAFT_ASSEMBLE_BASIC'];
export const perceptiveCraftStateVersion='natural15-craft-perception-v1';
export const craftSearchVersion='natural15-craft-search-v1';
export const technicalCraftStateVersion='natural15-craft-technical-v1';
export const craftAnalysisVersion='natural15-craft-analysis-v1';
export const craftRows=Object.freeze(['CRAFT_DISCOVER','CRAFT_GATHER','CRAFT_ASSEMBLE','CRAFT_ANALYZE','CRAFT_SEARCH',...accessibleRows]);
export const isCraftVersion=v=>v===craftVersion||v===craftAnalysisVersion||v===craftSearchVersion||v===craftAccessibleVersion;
export const craftReceiptVersion=row=>accessibleRows.includes(row)?craftAccessibleVersion:row==='CRAFT_SEARCH'?craftSearchVersion:row==='CRAFT_ANALYZE'?craftAnalysisVersion:craftVersion;
export const isCraftRow=row=>craftRows.includes(row);
export const craftDuration=row=>row==='CRAFT_ASSEMBLE'?60000:row==='CRAFT_ASSEMBLE_BASIC'||row==='CRAFT_ANALYZE'?30000:5000;
const recipe=Object.freeze({...dexterityRecipe,location_id:'LOC-0003'});
const basicRecipe=Object.freeze({...recipe,id:'REVIEW-BASIC-MARKER',minimum_dexterity:1,output:Object.freeze({item_id:'REVIEW-BASIC-MARKER',quantity:1}),duration_ms:30000});
const copy=x=>JSON.parse(JSON.stringify(x));
const exact=(x,k)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
const ok=(x,m='invalid craft fixture')=>{if(!x)throw Error(m)};
const matchesRow=(a,b)=>exact(a,['item_id','quantity'])&&a.item_id===b.item_id&&a.quantity===b.quantity;
const matchesInputs=a=>Array.isArray(a)&&a.length===recipe.inputs.length&&recipe.inputs.every((r,i)=>matchesRow(a[i],r));
export const openCraftFixture=(mode=true)=>({version:mode===accessibleCraftMode?accessibleCraftStateVersion:mode===perceptiveCraftMode?perceptiveCraftStateVersion:mode===technicalCraftMode?technicalCraftStateVersion:craftVersion,discovered:false,gathered:false,...(mode===perceptiveCraftMode?{noticed:false}:mode===accessibleCraftMode?{surveyed:false,noticed:false,basic_known:false}:{})});
function context(w,values,health){
 const e=w.economy,c=e?.craft_review;
 ok(w.world_id==='M1A-FIX'&&w.epoch_id!=='E1'&&w.player.actor_id==='FIX-P'&&e.world_id===w.world_id&&e.epoch_id===w.epoch_id&&exact(c,['version','discovered','gathered',...(c?.version===perceptiveCraftStateVersion?['noticed']:c?.version===accessibleCraftStateVersion?['surveyed','noticed','basic_known']:[])])&&[craftVersion,technicalCraftStateVersion,perceptiveCraftStateVersion,accessibleCraftStateVersion].includes(c.version)&&(c.version!==perceptiveCraftStateVersion||(typeof c.noticed==='boolean'&&(!c.discovered||c.noticed)))&&typeof c.discovered==='boolean'&&typeof c.gathered==='boolean'&&(c.version===accessibleCraftStateVersion?typeof c.surveyed==='boolean'&&typeof c.noticed==='boolean'&&typeof c.basic_known==='boolean'&&(c.surveyed||!(c.noticed||c.basic_known||c.gathered||c.discovered)):(!c.gathered||c.discovered)),'invalid craft scope');
 return {values,inventory:e.shop.inventory,known_recipe_ids:[...(c.discovered?[recipe.id]:[]),...(c.basic_known?[basicRecipe.id]:[])],location_id:w.player.location_id??'LOC-0001',in_transit:w.player.transit!==null,can_manipulate:health.health_dependent_actions&&!health.limits.includes('grip')};
}
export function craftChoices(w,values,health){
 const c=context(w,values,health),s=w.economy.craft_review;
 if(c.in_transit||c.location_id!==recipe.location_id||!health.health_dependent_actions)return [];
 const list=[];
 const add=(row,label)=>{if(w.now_ms+craftDuration(row)<=MAX_TICK)list.push({row,label,duration:craftDuration(row)});};
 if(s.version===accessibleCraftStateVersion){
  if(!s.surveyed){add('CRAFT_SURVEY','Look over the workbench and discarded parts');return list;}
  if(!s.basic_known)add('CRAFT_READ_BASIC','Read the simple marker assembly card');
  if(!s.discovered){
   if(s.noticed)add('CRAFT_DISCOVER','Read the faded signal-gadget diagram');
   if(evaluateNaturalRequirement(values,{kind:'minimum',attribute_id:'intelligence',minimum:5}))add('CRAFT_ANALYZE','Analyze the damaged signal gadget and reconstruct its design');
  }
  if(c.can_manipulate&&!s.gathered)add('CRAFT_GATHER','Collect the two metal pieces and connector left for reuse');
  if(inspectCraft(basicRecipe,c).available)add('CRAFT_ASSEMBLE_BASIC','Assemble a basic marker (uses all three available parts)');
  if(inspectCraft(recipe,c).available)add('CRAFT_ASSEMBLE','Assemble the signal gadget (uses two metal pieces and one connector)');
  return list;
 }
 if(s.version===perceptiveCraftStateVersion&&!s.noticed){add('CRAFT_SEARCH','Examine the neglected corner of the lobby');return list;}
 if([technicalCraftStateVersion,perceptiveCraftStateVersion].includes(s.version)&&!s.discovered){
  if(evaluateNaturalRequirement(values,{kind:'minimum',attribute_id:'intelligence',minimum:5}))add('CRAFT_ANALYZE','Analyze the damaged signal gadget and reconstruct its design');
  return list;
 }
 if(!c.can_manipulate)return list;
 if(!s.discovered)add('CRAFT_DISCOVER','Examine the discarded signal-gadget design');
 else if(!s.gathered)add('CRAFT_GATHER','Collect the two metal pieces and connector left for reuse');
 if(inspectCraft(recipe,c).available)add('CRAFT_ASSEMBLE','Assemble the signal gadget (uses two metal pieces and one connector)');
 return list;
}
export function stageCraftFixture(w,values,health,row,end){
 ok(craftChoices(w,values,health).some(c=>c.row===row)&&end===w.now_ms+craftDuration(row),'craft action unavailable');
 const e=copy(w.economy),s=e.craft_review;
 let effect;
 if(row==='CRAFT_SURVEY'){s.surveyed=true;s.noticed=evaluateNaturalRequirement(values,{kind:'minimum',attribute_id:'perception',minimum:5});effect={kind:'craft_survey',extra_detail:s.noticed};}
 else if(row==='CRAFT_READ_BASIC'){s.basic_known=true;effect={kind:'craft_basic_known',recipe_id:basicRecipe.id};}
 else if(row==='CRAFT_SEARCH'){const noticed=evaluateNaturalRequirement(values,{kind:'minimum',attribute_id:'perception',minimum:5});s.noticed=noticed;effect={kind:'craft_search',noticed};}
 else if(row==='CRAFT_ANALYZE'){s.discovered=true;effect={kind:'craft_analysis',recipe_id:recipe.id,finding_id:'REVIEW-SIGNAL-CIRCUIT-UNDERSTOOD'};}
 else if(row==='CRAFT_DISCOVER'){s.discovered=true;effect={kind:'craft_discovery',recipe_id:recipe.id};}
 else if(row==='CRAFT_GATHER'){
  for(const input of recipe.inputs){const existing=e.shop.inventory.find(r=>r.item_id===input.item_id);if(existing){ok(Number.isSafeInteger(existing.quantity+input.quantity),'inventory overflow');existing.quantity+=input.quantity;}else e.shop.inventory.push({...input});}
  s.gathered=true;effect={kind:'craft_gather',items:recipe.inputs.map(r=>({...r}))};
 }else{
  const staged=stageCraft(row==='CRAFT_ASSEMBLE_BASIC'?basicRecipe:recipe,context(w,values,health));ok(staged.status==='staged');e.shop.inventory=staged.inventory;effect=staged.effect;
 }
 return {state:e,effects:[effect]};
}
export function validCraftEffect(e){
 if(e?.kind==='craft_survey')return exact(e,['kind','extra_detail'])&&typeof e.extra_detail==='boolean';
 if(e?.kind==='craft_basic_known')return exact(e,['kind','recipe_id'])&&e.recipe_id===basicRecipe.id;
 if(e?.kind==='craft_search')return exact(e,['kind','noticed'])&&typeof e.noticed==='boolean';
 if(e?.kind==='craft_analysis')return exact(e,['kind','recipe_id','finding_id'])&&e.recipe_id===recipe.id&&e.finding_id==='REVIEW-SIGNAL-CIRCUIT-UNDERSTOOD';
 if(e?.kind==='craft_discovery')return exact(e,['kind','recipe_id'])&&e.recipe_id===recipe.id;
 if(e?.kind==='craft_gather')return exact(e,['kind','items'])&&matchesInputs(e.items);
 return exact(e,['kind','recipe_id','consumed','produced'])&&e.kind==='craft'&&matchesInputs(e.consumed)&&((e.recipe_id===recipe.id&&matchesRow(e.produced,recipe.output))||(e.recipe_id===basicRecipe.id&&matchesRow(e.produced,basicRecipe.output)));
}
export function validCraftReceipt(r,epoch){
 const kinds={CRAFT_DISCOVER:'craft_discovery',CRAFT_GATHER:'craft_gather',CRAFT_ASSEMBLE:'craft',CRAFT_ANALYZE:'craft_analysis',CRAFT_SEARCH:'craft_search',CRAFT_SURVEY:'craft_survey',CRAFT_READ_BASIC:'craft_basic_known',CRAFT_ASSEMBLE_BASIC:'craft'};
 return !!r&&r.world_id==='M1A-FIX'&&r.actor_id==='FIX-P'&&typeof r.epoch_id==='string'&&r.epoch_id!=='E1'&&(epoch===undefined||r.epoch_id===epoch)&&isCraftRow(r.source_row_id)&&r.content_version===craftReceiptVersion(r.source_row_id)&&r.outcome==='completed'&&Number.isSafeInteger(r.start_ms)&&Number.isSafeInteger(r.end_ms)&&r.end_ms-r.start_ms===craftDuration(r.source_row_id)&&Array.isArray(r.own_effects)&&r.own_effects.length===1&&r.own_effects[0]?.kind===kinds[r.source_row_id]&&validCraftEffect(r.own_effects[0])&&(!['CRAFT_ASSEMBLE','CRAFT_ASSEMBLE_BASIC'].includes(r.source_row_id)||r.own_effects[0].recipe_id===(r.source_row_id==='CRAFT_ASSEMBLE_BASIC'?basicRecipe.id:recipe.id))&&r.activity_view===null&&r.visible_counterparty_response===null&&Array.isArray(r.observed_facts)&&r.observed_facts.length===0;
}
export function craftNarration(r){
 if(!validCraftReceipt(r))throw Error('invalid craft narration');
 if(r.source_row_id==='CRAFT_SURVEY')return 'You see a damaged signal gadget, a simple assembly card and three reusable parts on the bench.'+(r.own_effects[0].extra_detail?' On the back of the gadget, you also notice a faded assembly diagram.':'');
 if(r.source_row_id==='CRAFT_READ_BASIC')return 'The assembly card explains how to join the three parts into a simple marker. You learn the basic design.';
 if(r.source_row_id==='CRAFT_ASSEMBLE_BASIC')return 'You fit the three parts together as the card shows. The basic marker is ready.';
 if(r.source_row_id==='CRAFT_SEARCH')return r.own_effects[0].noticed?'Behind the discarded materials, you notice a damaged signal gadget. You can examine it more closely.':'You look around the neglected corner, but nothing draws your attention.';
 if(r.source_row_id==='CRAFT_ANALYZE')return 'You examine the damaged gadget and work out the purpose of its components. You now understand its existing design, but you have not assembled a replacement.';
 return r.source_row_id==='CRAFT_DISCOVER'?'You study the discarded design and learn how its parts fit together.':r.source_row_id==='CRAFT_GATHER'?'You collect two metal pieces and a connector from the materials left for reuse.':'You fit the pieces together and secure the connector. After a minute of careful work, the signal gadget is ready.';
}
