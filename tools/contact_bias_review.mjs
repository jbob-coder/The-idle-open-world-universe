// Inactive Contact Bias effect component. No contact/receipt authentication,
// world or clock writes, persistence, force application or gameplay admission.
// Coordinator must authenticate exact definition bytes, actor acquisition,
// historical slices, real contact and committed action scope before calling.
import {createPilotMasteryReview,MAX_REVIEW_TICK} from './pilot_mastery_review.mjs';

export function createContactBiasReview(admittedCatalog,admittedCalibration){
  const assert=ok=>{if(!ok)throw Error('invalid Contact Bias review input');};
  assert(admittedCatalog?.version==='0.3.0-review'&&admittedCatalog.status==='inactive_review_only'&&admittedCatalog.policy?.runtimeAdmission===false);
  const catalog=JSON.parse(JSON.stringify(admittedCatalog));
  const calibration=JSON.parse(JSON.stringify(admittedCalibration));
  const cores=catalog.abilities.filter(a=>a.id==='AB-00001');
  assert(cores.length===1);
  const core=cores[0],mastery=createPilotMasteryReview(calibration);
  const keys=(o,k)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===[...k].sort().join('|');
  const nat=n=>Number.isSafeInteger(n)&&n>=0;
  const id=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$/.test(s);
  // Proposed per resolved action boundary, not a finalized gameplay duration.
  const MAX_HELD_MS=5000;
  function reference(actor,techniqueId,contact,history){
    assert(keys(actor,['actorId','coreId','rank','awakenedAtMs']));
    assert(id(actor.actorId)&&actor.coreId===core.id&&calibration.ranks.includes(actor.rank));
    const n=core.nodes.find(n=>n.id===techniqueId);
    assert(n);
    // These are prevalidated coordinator facts for this calculation ONLY. A true flag
    // here is not proof of real contact. Never accept this object from the player.
    assert(keys(contact,['actorId','contactId','surfaceId','directionId','solid','controllable','maintained','normalLoadPresent','areaMm2','baseCoefficientPermille','heldMs','startMs','endMs']));
    assert(contact.actorId===actor.actorId&&['contactId','surfaceId','directionId'].every(k=>id(contact[k])));
    assert(contact.solid===true&&contact.controllable===true&&contact.maintained===true&&contact.normalLoadPresent===true);
    assert(nat(contact.areaMm2)&&contact.areaMm2>0&&nat(contact.baseCoefficientPermille)&&nat(contact.heldMs)&&contact.heldMs>0&&contact.heldMs<=MAX_HELD_MS);
    assert(nat(contact.startMs)&&nat(contact.endMs)&&contact.endMs<=MAX_REVIEW_TICK&&contact.endMs-contact.startMs===contact.heldMs);
    // Only evidence before this contact starts may authorize the technique.
    const prior=mastery.replay(core.id,actor.rank,history,{awakenedAtMs:actor.awakenedAtMs,asOfMs:contact.startMs});
    assert(prior.available.includes(techniqueId));
    const p=n.parameters;
    assert(p.kind==='traction_bias'&&Number.isSafeInteger(p.deltaPermille)&&nat(p.patchMm2)&&p.patchMm2>0);
    const sum=contact.baseCoefficientPermille+p.deltaPermille;
    assert(Number.isSafeInteger(sum));
    // Explicit saturation at zero; never negative friction. An altered coefficient
    // is not an applied force, momentum, movement, damage or permanent material edit.
    const coefficient=Math.max(0,sum);
    return {kind:'directional_contact_modifier_review',contactId:contact.contactId,surfaceId:contact.surfaceId,directionId:contact.directionId,
      patchMm2:Math.min(contact.areaMm2,p.patchMm2),coefficientPermille:coefficient,
      actualDeltaPermille:coefficient-contact.baseCoefficientPermille,heldMs:contact.heldMs};
  }
  return Object.freeze({reference});
}
