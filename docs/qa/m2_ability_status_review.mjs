// Review-only own-status projection. Inputs must be detached, authenticated and
// replay-validated by the single host. This does not admit a catalog, authorize
// a technique, award mastery, advance time, or write storage.
const scopeKeys = ['world_id','epoch_id','actor_id','actor_visible_revision'];
const id = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v);
const nat = v => Number.isSafeInteger(v) && v >= 0;
const text = v => typeof v === 'string' && v.length > 0 && v.length <= 1024 && !/[\x00-\x1f\x7f]/.test(v);
const record = (v, keys) => v && typeof v === 'object' && !Array.isArray(v) &&
  Object.keys(v).length === keys.length && keys.every(k=>Object.hasOwn(v,k));
const need = (ok, message) => { if (!ok) throw Error(message); };
const statusKeys = [...scopeKeys,'catalog_version','acquisition_state','core_id','potential_rank','core_mastery_credit','techniques'];
const gateStates = ['available','locked_mastery','locked_potential'];

export function projectOwnAbilityStatusReview(view, own, catalog, policy, context) {
  // Suppress the numeric ability panel in combat; no change to combat choices.
  if (context === 'combat') return null;
  need(context === 'status','invalid presentation context');
  need(view?.version === 'ActorViewM1A-v1' && scopeKeys.slice(0,3).every(k=>id(view[k])) && nat(view.actor_visible_revision),'invalid actor view');
  need(record(own,statusKeys) && scopeKeys.every(k=>own[k]===view[k]),'foreign or stale ability status');
  need(catalog?.status==='inactive_review_only' && catalog.policy?.runtimeAdmission===false &&
    policy?.status==='inactive_review_only' && policy.runtimeAdmission===false &&
    own.catalog_version===catalog.version && catalog.version==='0.3.0-review' &&
    policy.version==='pilot-mastery-calibration-v0.1-review','unsupported review definitions');
  need(Array.isArray(own.techniques),'invalid technique facts');
  const scope=Object.fromEntries(scopeKeys.map(k=>[k,view[k]]));
  const result={version:'OwnAbilityStatusM2-review-v1',review_only:true,...scope,
    catalog_version:catalog.version,acquisition_state:own.acquisition_state,ability:null,techniques:[]};
  if (own.acquisition_state==='unknown' || own.acquisition_state==='unawakened') {
    need(own.core_id===null && own.potential_rank===null && own.core_mastery_credit===null && own.techniques.length===0,'unexpected unowned ability facts');
    return result;
  }
  need(own.acquisition_state==='awakened' && id(own.core_id) && nat(own.core_mastery_credit),'invalid acquired ability facts');
  const rank=policy.ranks.indexOf(own.potential_rank);
  need(rank>=0,'unknown potential rank');
  const cores=catalog.abilities.filter(a=>a.id===own.core_id), gates=policy.abilities.filter(a=>a.coreId===own.core_id);
  need(cores.length===1 && gates.length===1,'unregistered core');
  const core=cores[0], defs=gates[0].techniques;
  need(text(core.name) && core.nodes.length===defs.length && core.nodes.length===own.techniques.length,'incomplete technique projection');
  const rows=new Map();
  for (const fact of own.techniques) {
    need(record(fact,['technique_id','state','mastery_credit']) && id(fact.technique_id) &&
      gateStates.includes(fact.state) && nat(fact.mastery_credit) && !rows.has(fact.technique_id),'invalid technique fact');
    need(fact.state==='available' || fact.mastery_credit===0,'locked technique has earned credit');
    rows.set(fact.technique_id,fact);
  }
  let sum=0;
  const projected=core.nodes.map(n=>{
    const matches=defs.filter(d=>d.id===n.id), fact=rows.get(n.id);
    need(matches.length===1 && fact && text(n.name) && text(n.effect) && nat(n.level) && n.level>0,'missing authored technique');
    const d=matches[0], minRank=policy.ranks.indexOf(d.minimumPotentialRank);
    need(minRank>=0 && (rank<minRank)===(fact.state==='locked_potential'),'contradictory potential status');
    need(JSON.stringify(d.requires)===JSON.stringify(n.requires),'inconsistent technique prerequisites');
    if(fact.state==='available') need(d.requires.every(k=>rows.get(k)?.state==='available'),'missing available prerequisite');
    need(n.id!==core.root || fact.state==='available','basic technique must be available after awakening');
    sum+=fact.mastery_credit;
    need(nat(sum),'mastery credit overflow');
    // Only authored public requirements; do not project hidden evidence, passive
    // gates, definition parameters, acquisition provenance or other actors.
    need(nat(d.coreFullCreditMinutes),'invalid public core threshold');
    const prior=Object.entries(d.priorTechniqueFullCreditMinutes).map(([technique_id,minutes])=>{
      need(d.requires.includes(technique_id) && nat(minutes),'invalid public prior threshold');
      return {technique_id,full_credit_minutes:minutes};
    });
    return {technique_id:n.id,name:n.name,level:n.level,effect:n.effect,state:fact.state,
      learned_level:fact.state==='available'?n.level:null,mastery_credit:fact.mastery_credit,
      requirements:{minimum_potential_rank:d.minimumPotentialRank,core_full_credit_minutes:d.coreFullCreditMinutes,prior_techniques:prior}};
  });
  need(new Set(projected.map(n=>n.technique_id)).size===rows.size && sum===own.core_mastery_credit,'inconsistent pilot credit allocation');
  result.ability={core_id:core.id,name:core.name,potential_rank:own.potential_rank,
    core_mastery_credit:own.core_mastery_credit,mastery_unit:'quarter_ms_credit'};
  result.techniques=projected;
  return result;
}

// Integration-facing review adapter. The coordinator must authenticate the
// replay frame and load exact immutable definition bytes before calling.
// The blob identifiers below bind that trusted admission, not a hash check
// of the supplied objects. No eligibility formula is duplicated here.
export function projectReplayBoundOwnAbilityStatusReview(view, own, catalog, policy, context, frame) {
  const panel=projectOwnAbilityStatusReview(view,own,catalog,policy,context);
  if(panel===null)return null;
  need(record(frame,[...scopeKeys,'version','catalog_blob','policy_blob','acquisition_state','core_id','potential_rank','progression']) &&
    frame.version==='M2VerifiedAbilityReplay-review-v1' && scopeKeys.every(k=>frame[k]===own[k]) &&
    ((frame.catalog_blob==='3b21da26985707e284441ca394f5f8b7b0904dfd' && frame.policy_blob==='ff99ff77703f577031f61bd735cb1f78329ce9e9') ||
     (frame.catalog_blob==='898010f6161f9919b9c2faa8324cb9b98f18fd9f' && frame.policy_blob==='5d0d6249830e9a42b9fb018e65ba6e37e94debe1' && catalog.abilities.length===1 && catalog.abilities[0].id==='AB-00001' && policy.abilities.length===1 && policy.abilities[0].coreId==='AB-00001')) &&
    frame.acquisition_state===own.acquisition_state && frame.core_id===own.core_id &&
    frame.potential_rank===own.potential_rank,'inconsistent replay identity');
  if(panel.ability===null){need(frame.progression===null,'unexpected unowned replay progression');return panel;}
  const p=frame.progression;
  need(record(p,['core','totals','available']) && p.core===own.core_mastery_credit &&
    p.totals && typeof p.totals==='object' && !Array.isArray(p.totals) &&
    Array.isArray(p.available) && new Set(p.available).size===p.available.length,'invalid replay progression');
  const rows=new Map(panel.techniques.map(n=>[n.technique_id,n]));
  need(Object.entries(p.totals).every(([k,v])=>rows.has(k)&&nat(v)) &&
    Array.from(p.available).every(k=>rows.has(k)),'foreign replay technique');
  const available=new Set(p.available);
  for(const row of rows.values()){
    need(row.mastery_credit===(Object.hasOwn(p.totals,row.technique_id)?p.totals[row.technique_id]:0) &&
      (row.state==='available')===available.has(row.technique_id),'status disagrees with replay');
  }
  return panel;
}
