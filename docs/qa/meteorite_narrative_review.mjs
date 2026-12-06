// Inactive editorial preview of #308 lifecycle fixture. No authority or writer.
// Only publish after the existing host authenticates and replays the committed outcome.
const F='M2-REVIEW-FRAGMENT-01';
const rows=Object.freeze({M2_INSPECT:'inspect',M2_CLAIM:'claim',M2_ACTIVATE:'activate'});
const exact=(o,k)=>{if(!o||![Object.prototype,null].includes(Object.getPrototypeOf(o)))return false;const d=Object.getOwnPropertyDescriptors(o);return Reflect.ownKeys(d).length===k.length&&k.every(x=>Object.hasOwn(d,x)&&d[x].enumerable&&Object.hasOwn(d[x],'value'));};
const id=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(s);
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const passages=Object.freeze({
 inspect:Object.freeze({variantId:'M2-METEORITE-INSPECT-01',text:'You examine the dark stone on the landing. The fragment is associated with an ability called Contact Bias, with an E-rank potential. Knowing that tells you what the stone contains, not what you can do with it. Examining it has not awakened an ability. There is a difference between recognizing the fragment, taking possession of it, and deliberately activating it.'}),
 claim:Object.freeze({variantId:'M2-METEORITE-CLAIM-01',text:'You pick up the dark stone. You have taken possession of it, but nothing about your abilities has changed. Picking it up and activating it are separate acts. For the moment, you have acquired an object rather than a power.'}),
 activate:Object.freeze({variantId:'M2-METEORITE-ACTIVATE-01',text:'You deliberately activate the fragment. The change is not a matter of possessing or recognizing the stone. Contact Bias is now your ability, and with its awakening comes a basic understanding of what it can do. You can alter traction along a direction while maintaining contact with a solid surface. The contact itself matters: the ability cannot produce force without existing contact, and it acts only on the local contact patch. What you understand is the beginning of the technique, not mastery of it. Your potential is E rank. The fragment remains in your possession, but the power it contained has been spent. You have a way to begin practicing; you have not yet proved what you can achieve with it.'})
});
// Existing fixture receipt {request,result}, and exact bindPrepared intent.
// Shape/evidence consistency is not proof of actual commitment or scope authority.
export function previewMeteoriteNarrative(receipt,intent){
 if(!exact(receipt,['request','result'])||!exact(intent,['binding','sceneId','eventId','fragmentId','kind','locationId','startMs','endMs']))return null;
 const {request:r,result:e}=receipt,b=intent.binding;
 if(!exact(r,['id','row','revision','choiceId','preparedMs'])||!exact(b,['command_id','choice_id','row_id','prepared_ms','world_id','epoch_id','actor_id','actor_visible_revision']))return null;
 if(typeof r.row!=='string'||!Object.hasOwn(rows,r.row)||!id(r.id)||['__proto__','prototype','constructor'].includes(r.id)||!nat(r.revision)||!nat(r.preparedMs)||r.preparedMs>315537897599999-5000||r.revision>=Number.MAX_SAFE_INTEGER)return null;
 const kind=rows[r.row];
 if(r.choiceId!==r.row+'-'+r.revision||!['world_id','epoch_id','actor_id'].every(k=>id(b[k]))||b.command_id!==r.id||b.choice_id!==r.choiceId||b.row_id!==r.row||b.prepared_ms!==r.preparedMs||b.actor_visible_revision!==r.revision||intent.kind!==kind||intent.sceneId!=='M2-REVIEW-LANDING'||intent.eventId!=='M2-REVIEW-INITIAL-FALL'||intent.fragmentId!==F||intent.locationId!=='LOC-0002'||intent.startMs!==r.preparedMs||intent.endMs!==r.preparedMs+5000)return null;
 if(kind==='activate'){
  if(!exact(e,['kind','fragment','core','potential','basicUnderstanding'])||e.kind!=='awakened'||e.fragment!==F||e.core!=='AB-00001'||e.potential!=='E'||e.basicUnderstanding!==true)return null;
 }else if(!exact(e,['kind','fragment'])||e.kind!==(kind==='inspect'?'inspected':'claim')||e.fragment!==F)return null;
 return passages[kind];
}
