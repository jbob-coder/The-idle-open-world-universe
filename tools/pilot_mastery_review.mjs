// Importable review-only mastery calculator. Not admitted gameplay.
// No Node APIs, dynamic evaluation, clock, persistence, or receipt authentication.
// The designated host must pin and authenticate the exact definition bytes and
// provide trusted acquired core/rank, time bounds and qualified day slices.
export const MAX_REVIEW_TICK=315537897599999;
export function createPilotMasteryReview(admittedPolicy) {
  const assert=(ok)=>{if(!ok)throw Error('invalid pilot mastery review input');};
  assert(admittedPolicy?.version==='pilot-mastery-calibration-v0.1-review'&&
    admittedPolicy.status==='inactive_review_only'&&admittedPolicy.runtimeAdmission===false);
  const policy=JSON.parse(JSON.stringify(admittedPolicy));
  const coreFor=id=>{
    const matches=policy.abilities.filter(a=>a.coreId===id);
    assert(matches.length===1);return matches[0];
  };
  const MIN=60000, UNIT=4*MIN;
  function credits(priorMs,elapsedMs){
    assert(Number.isSafeInteger(priorMs)&&priorMs>=0&&priorMs<=86400000);
    assert(Number.isSafeInteger(elapsedMs)&&elapsedMs>=0&&priorMs+elapsedMs<=86400000);
    let total=0, lower=0;
    for(const band of policy.dailyBands){
      const upper=band.throughMinutes*MIN;
      total+=Math.max(0,Math.min(upper,priorMs+elapsedMs)-Math.max(lower,priorMs))*band.creditsPerMs;
      lower=upper;
    }
    return total;
  }
  function tier(value){
    assert(Number.isSafeInteger(value)&&value>=0);
    return policy.tiersFullCreditMinutes.filter(m=>value>=m*UNIT).length;
  }
  function available(a,rank,coreCredit,techCredit){
    const r=policy.ranks.indexOf(rank);
    assert(r>=0&&Number.isSafeInteger(coreCredit)&&coreCredit>=0);
    for(const [key,value] of Object.entries(techCredit)){
      assert(a.techniques.some(n=>n.id===key)&&Number.isSafeInteger(value)&&value>=0&&value<=coreCredit);
    }
    assert(Object.values(techCredit).reduce((x,y)=>x+y,0)===coreCredit);
    const unlocked=new Set();
    for(let k=0;k<a.techniques.length;k++)for(const n of a.techniques){
      if(r>=policy.ranks.indexOf(n.minimumPotentialRank)&&coreCredit>=n.coreFullCreditMinutes*UNIT&&
         n.requires.every(id=>unlocked.has(id))&&Object.entries(n.priorTechniqueFullCreditMinutes).every(([id,m])=>(techCredit[id]??0)>=m*UNIT))unlocked.add(n.id);
    }
    for(const [id,value] of Object.entries(techCredit))if(value>0)assert(unlocked.has(id));
    return a.techniques.filter(n=>unlocked.has(n.id)).map(n=>n.id);
  }

  // Aggregate validation cannot establish historical legality. Replay only the
  // already-authorized, day-sliced evidence supplied by the designated host.
  // This is a review oracle, not a receipt verifier or authoritative state writer.
  function replayReview(a,rank,slices,bounds){
    assert(bounds&&Object.keys(bounds).length===2&&Object.hasOwn(bounds,'awakenedAtMs')&&Object.hasOwn(bounds,'asOfMs'));
    const {awakenedAtMs,asOfMs}=bounds;
    assert(Number.isSafeInteger(awakenedAtMs)&&Number.isSafeInteger(asOfMs)&&awakenedAtMs>=0&&awakenedAtMs<=asOfMs&&asOfMs<=MAX_REVIEW_TICK&&Array.isArray(slices));
    const totals={},usedDays=new Map(),seen=new Set();
    let core=0,lastEnd=-1;
    for(const s of slices){
      assert(s&&typeof s==='object'&&!Array.isArray(s)&&Object.keys(s).length===5&&['id','technique','dayStart','start','end'].every(k=>Object.hasOwn(s,k)));
      assert(s.start>=awakenedAtMs&&s.end<=asOfMs);
      assert(typeof s.id==='string'&&s.id.length>0&&!seen.has(s.id));
      assert(Number.isSafeInteger(s.dayStart)&&s.dayStart>=0&&s.dayStart%86400000===0);
      assert(Number.isSafeInteger(s.start)&&Number.isSafeInteger(s.end)&&s.start>=s.dayStart&&s.start>=lastEnd&&s.end>s.start&&s.end<=s.dayStart+86400000);
      assert(available(a,rank,core,totals).includes(s.technique));
      const prior=usedDays.get(s.dayStart)??0,elapsed=s.end-s.start;
      const delta=credits(prior,elapsed);
      assert(Number.isSafeInteger(core+delta));
      core+=delta;totals[s.technique]=(totals[s.technique]??0)+delta;
      usedDays.set(s.dayStart,prior+elapsed);seen.add(s.id);lastEnd=s.end;
    }
    return {core,totals,available:available(a,rank,core,totals)};
  }
  return Object.freeze({
    credits,tier,
    // Aggregate eligibility alone is not proof of valid earned history.
    available:(coreId,rank,coreCredit,techCredit)=>available(coreFor(coreId),rank,coreCredit,techCredit),
    replay:(coreId,rank,slices,bounds)=>replayReview(coreFor(coreId),rank,slices,bounds)
  });
}
