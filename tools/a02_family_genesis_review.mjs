// Review-only validation of family links in a proposed genesis registry.
 // No NPC generation, ownership, economy, save or clock writes. The caller must
 // supply the actual trusted actor/household registry proposed for atomic admission.
import {validateAgeFreeProfile} from '../mobile/age_free_profile_candidate.mjs';
const ok=(v,m)=>{if(!v)throw Error(m)};
const exact=(o,ks)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(v)&&!['__proto__','constructor','prototype'].includes(v);
const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v)}return v};
const oneOf=(v,values)=>values.includes(v);
export function resolveFamilyGenesisReview(setup,registry,scope){
 ok(exact(scope,['world_id','epoch_id','player_id'])&&Object.values(scope).every(id)&&scope.epoch_id!=='E1','invalid fresh family scope');
 ok(setup?.version===2&&setup.readyForWorld===false&&validateAgeFreeProfile(setup.profile),'invalid setup');
 const f=setup.genesisIntent?.family,h=setup.genesisIntent?.housingIntent;
 ok(exact(f,['upbringing','current','siblingHistory'])&&oneOf(f.upbringing,['parents','caregiver','relatives','chosen','unstable'])&&oneOf(f.current,['together','apart','estranged','one','deceased','unsettled'])&&oneOf(f.siblingHistory,['siblings','close','none'])&&oneOf(h,['family','rent','shared','temporary']),'invalid family intent');
 ok((f.upbringing==='unstable')===(f.current==='unsettled')&&(f.current!=='one'||f.upbringing==='parents'),'incompatible family history');
 ok(exact(registry,['world_id','epoch_id','actors','households','links'])&&registry.world_id===scope.world_id&&registry.epoch_id===scope.epoch_id&&[registry.actors,registry.households,registry.links].every(Array.isArray),'foreign registry');
 const actors=new Map(),homes=new Map(),links=new Map();
 for(const a of registry.actors){
  ok(exact(a,['id','life','household_id'])&&id(a.id)&&!actors.has(a.id)&&oneOf(a.life,['living','deceased','unknown'])&&(a.household_id===null||id(a.household_id))&&(a.life==='living'||a.household_id===null),'invalid actor reference');
  actors.set(a.id,a);
 }
 for(const home of registry.households){
  ok(exact(home,['id','arrangement','location_id'])&&id(home.id)&&!homes.has(home.id)&&oneOf(home.arrangement,['rent','shared','temporary','other'])&&id(home.location_id),'invalid household reference');
  homes.set(home.id,home);
 }
 for(const a of actors.values())ok(a.household_id===null||homes.has(a.household_id),'missing household reference');
 const p=actors.get(scope.player_id);
 ok(p?.life==='living'&&p.household_id!==null,'missing player residence');
 for(const l of registry.links){
  ok(exact(l,['actor_id','role','shared_upbringing','contact'])&&l.actor_id!==p.id&&actors.has(l.actor_id)&&!links.has(l.actor_id)&&oneOf(l.role,['parent','caregiver','relative','chosen_family','sibling','chosen_sibling'])&&typeof l.shared_upbringing==='boolean'&&oneOf(l.contact,['contact','estranged','none','unknown']),'invalid family link');
  const a=actors.get(l.actor_id);
  ok(a.life!=='deceased'||l.contact==='none','deceased contact contradiction');
  ok(l.contact!=='contact'||a.life==='living','contact requires living actor');
  ok(a.household_id!==p.household_id||l.contact==='contact','shared household requires current contact');
  links.set(l.actor_id,l);
 }
 const rows=[...links.values()].map(l=>({...l,life:actors.get(l.actor_id).life,household_id:actors.get(l.actor_id).household_id}));
 const caregivers=rows.filter(l=>l.shared_upbringing&&oneOf(l.role,['parent','caregiver','relative','chosen_family']));
 const siblings=rows.filter(l=>l.shared_upbringing&&oneOf(l.role,['sibling','chosen_sibling']));
 const co=l=>l.life==='living'&&l.household_id===p.household_id;
 const contact=l=>l.contact==='contact';
 const requiredRole={parents:'parent',caregiver:'caregiver',relatives:'relative',chosen:'chosen_family'}[f.upbringing];
 if(requiredRole)ok(caregivers.filter(l=>l.role===requiredRole).length>=(f.upbringing==='parents'?2:1),'missing upbringing references');
 if(f.current==='together')ok(caregivers.some(co),'missing shared family residence');
 if(f.current==='apart')ok(caregivers.some(contact)&&!caregivers.some(co),'invalid apart family');
 if(f.current==='estranged')ok(caregivers.some(l=>l.life!=='deceased'&&l.contact==='estranged')&&!caregivers.some(contact),'invalid estrangement');
 if(f.current==='one')ok(caregivers.filter(l=>l.role==='parent'&&contact(l)).length===1,'invalid single parent contact');
 if(f.current==='deceased')ok(caregivers.length>0&&caregivers.every(l=>l.life==='deceased'),'invalid bereavement');
 if(f.current==='unsettled')ok(!caregivers.some(co),'invalid unsettled history');
 if(f.siblingHistory==='siblings')ok(siblings.some(l=>l.role==='sibling'),'missing sibling history');
 if(f.siblingHistory==='close')ok(siblings.some(l=>l.role==='chosen_sibling'),'missing chosen sibling history');
 if(f.siblingHistory==='none')ok(siblings.length===0,'contradictory shared sibling history');
 if(h==='family')ok(rows.some(co),'missing family housing');
 else ok(homes.get(p.household_id).arrangement===h,'housing intent mismatch');
 // Deterministic order; retain links to authoritative records, not duplicated
 // money or mutable NPC life state. No claim that the world is initialized.
 return freeze({version:1,...scope,household_id:p.household_id,location_id:homes.get(p.household_id).location_id,
  links:[...links.values()].sort((a,b)=>a.actor_id<b.actor_id?-1:a.actor_id>b.actor_id?1:0).map(l=>({...l}))});
}
