// Review candidate, not active gameplay or a law/attribution authority.
// Input must come from a trusted actor/audience-scoped conduct adjudication
// service, not raw observations, player actions, private truth or UI input.
// Policy weights, initial score, decay and propagation require peer approval.
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(v);
const exact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const scopeKeys=['world_id','epoch_id','audience_id','subject_id'];
const fields=[...scopeKeys,'incident_id','revision','status','contribution','evidence_id'];
const statuses=['confirmed','alleged','contested','withdrawn'];
export function projectAlignment(scope,records){
 if(!exact(scope,scopeKeys)||!scopeKeys.every(k=>id(scope[k]))||!Array.isArray(records))throw Error('invalid alignment scope');
 const incidents=new Map();
 for(const r of records){
  if(!exact(r,fields)||!scopeKeys.every(k=>r[k]===scope[k])||!id(r.incident_id)||!id(r.evidence_id)||!Number.isSafeInteger(r.revision)||r.revision<1||!statuses.includes(r.status)||!Number.isSafeInteger(r.contribution)||Math.abs(r.contribution)>100||(r.status!=='confirmed'&&r.contribution!==0))throw Error('invalid scoped adjudication');
  let versions=incidents.get(r.incident_id);if(!versions){versions=new Map();incidents.set(r.incident_id,versions);}
  const canonical=JSON.stringify(fields.map(k=>r[k]));
  const previous=versions.get(r.revision);
  if(previous&&previous.canonical!==canonical)throw Error('divergent adjudication replay');
  if(!previous)versions.set(r.revision,{canonical,status:r.status,contribution:r.contribution});
 }
 let total=0n,confirmed=0;
 for(const versions of incidents.values()){
  // Require the whole incident revision chain, reject missing corrections.
  const latest=versions.size;
  for(let n=1;n<=latest;n++)if(!versions.has(n))throw Error('incomplete adjudication history');
  const r=versions.get(latest);
  if(r.status==='confirmed'){total+=BigInt(r.contribution);confirmed++;}
 }
 // No observation does not prove neutral public standing. Explicit confirmed
 // zero or offsetting known conduct is distinguishable from unknown.
 if(!confirmed)return null;
 return Number(total>100n?100n:total< -100n?-100n:total);
}
export function formatAlignmentScore(score){
 if(!Number.isSafeInteger(score)||score< -100||score>100)return null;
 return score===0?'0% Neutral':Math.abs(score)+'% '+(score>0?'Hero':'Villain');
}
