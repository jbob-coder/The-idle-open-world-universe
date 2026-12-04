// Review-only structural/dependency checks. No actor admission or simulation.
// Run: node docs/qa/check_mara_initialization_authoring.mjs
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const check=(v,m)=>{if(!v)throw Error(m)};
const clone=x=>JSON.parse(JSON.stringify(x));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const exact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
function validate(packet,roster){
 check(exact(packet,['schema_version','status','activation_allowed','actor_id','source','reference','rules','opening_proposal','gates','acceptance']),'packet shape');
 check(packet.schema_version==='npc-initialization-authoring-v0.1-review'&&packet.status==='review_only'&&packet.activation_allowed===false&&packet.actor_id==='NPC-0001','review-only actor scope');
 check(roster.schema_version==='0.2-age-free-review'&&roster.activation_allowed===false,'inactive reference required');
 const p=roster.profiles.find(x=>x.actor_id===packet.actor_id);
 check(p&&p.record_status==='draft'&&eq(packet.reference,p.reference),'reference mismatch');
 check(eq(packet.source,{roster_commit:'d7fad564e4701fb0a1bc15a1bb349208bf145144',roster_path:'docs/qa/age_free_roster_reference.json',roster_blob:'ccbb42bb0434a2d9d8ad81ca01fb627abe06d5e2',owner_policy_commit:'456ac47212ba3ec22746af67977e8f682fc3dbd7'}),'source pin mismatch');
 check(eq(packet.rules,{reference_is_not_runtime_state:true,proposal_is_not_committed_fact:true,unknown_is_not_absent:true,one_atomic_admission:true,no_synthetic_identity_alias:true}),'authority rules');
 const opening=packet.opening_proposal;
 check(exact(opening,['location_id','location_basis','fallback','opening_activity','worksite_id','employer_id','reference_rate_cr_per_hour','reference_window','employment_basis','goals','choice_policy','ability_basis']),'opening proposal shape');
 check(opening.location_id===p.reference.home_id&&opening.location_id!=='LOC-0001'&&opening.worksite_id===p.reference.workplace.value&&opening.employer_id===p.reference.employer.value&&opening.reference_rate_cr_per_hour===p.reference.gross_rate_cr_per_hour.value&&opening.reference_window===p.reference.reference_window&&opening.opening_activity===null,'proposal exceeds reference');
 check(Array.isArray(opening.goals)&&opening.goals.length>0&&opening.goals.every(x=>typeof x==='string'&&x.trim()),'goal proposals');
 const required=roster.required_unresolved;
 check(Array.isArray(packet.gates)&&packet.gates.length===required.length&&required.length===22,'complete gate count');
 const fields=new Set(packet.gates.map(g=>g.field));
 check(fields.size===22&&required.every(f=>fields.has(f)),'exact gate coverage');
 const byField=new Map(packet.gates.map(g=>[g.field,g]));
 for(const g of packet.gates){
  check(exact(g,['field','authority','depends_on','evidence','proposal','status','blocking'])&&g.status==='unresolved'&&g.blocking===true&&typeof g.authority==='string'&&g.authority.split('/').every(x=>['01','02','03','04'].includes(x))&&typeof g.evidence==='string'&&g.evidence.trim()&&(g.proposal===null||typeof g.proposal==='string'&&g.proposal.trim()),'invalid gate '+g.field);
  check(Array.isArray(g.depends_on)&&new Set(g.depends_on).size===g.depends_on.length&&g.depends_on.every(d=>fields.has(d)&&d!==g.field),'invalid dependency '+g.field);
 }
 const done=new Set(),visiting=new Set(),order=[];
 function visit(f){if(done.has(f))return;check(!visiting.has(f),'dependency cycle');visiting.add(f);for(const d of byField.get(f).depends_on)visit(d);visiting.delete(f);done.add(f);order.push(f);}
 for(const f of required)visit(f);
 const ancestors=new Set();function walk(f){if(ancestors.has(f))return;ancestors.add(f);for(const d of byField.get(f).depends_on)walk(d);}
 walk('history.receipts');check(ancestors.size===22,'orphaned admission requirement');
 const keys=[];function scan(x){if(x&&typeof x==='object'){for(const k of Object.keys(x)){keys.push(k);scan(x[k]);}}}scan(packet);
 check(!keys.some(k=>/^(age|age_years|birth_date|birth_civil|birthday|lifespan)$/i.test(k)),'forbidden profile fields');
 check(Array.isArray(packet.acceptance)&&packet.acceptance.length===6&&packet.acceptance.every(x=>typeof x==='string'&&x.trim()),'acceptance requirements');
 return {actor:packet.actor_id,gates:fields.size,unresolved:22,activation_allowed:false,dependency_order:order};
}
function test(packet,roster){
 const result=validate(packet,roster),cases=[
 ['activation',p=>p.activation_allowed=true],['synthetic alias',p=>p.actor_id='FIX-W'],['invented balance',p=>p.reference.opening_clean_cash_cr++],
 ['bad pin',p=>p.source.roster_blob='0'.repeat(40)],['reference as state',p=>p.rules.reference_is_not_runtime_state=false],
 ['B2 opening',p=>p.opening_proposal.location_id='LOC-0001'],['forced work',p=>p.opening_proposal.opening_activity='work'],
 ['changed wage',p=>p.opening_proposal.reference_rate_cr_per_hour=19],['missing gate',p=>p.gates.pop()],
 ['duplicate gate',p=>p.gates[1]=p.gates[0]],['false resolution',p=>p.gates[0].status='resolved'],
 ['nonblocking unknown',p=>p.gates[0].blocking=false],['unknown dependency',p=>p.gates[0].depends_on=['missing']],
 ['self dependency',p=>p.gates[0].depends_on=[p.gates[0].field]],['cycle',p=>p.gates[0].depends_on=['history.receipts']],
 ['orphan gate',p=>{p.gates.find(g=>g.field==='history.receipts').depends_on=[]}],
 ['age field',p=>p.reference.age_years=44],['unsupported actual field',p=>p.gates[0].value='invented'],
 ['no authority',p=>p.gates[0].authority='none'],['missing evidence',p=>p.gates[0].evidence='']
 ];
 for(const [name,mutate] of cases){const p=clone(packet);mutate(p);let refused=false;try{validate(p,roster)}catch{refused=true}check(refused,'accepted '+name);}
 return {positive:1,negative:cases.length,total:cases.length+1,result};
}
const rosterBytes=readFileSync(new URL('./age_free_roster_reference.json',import.meta.url));
check(createHash('sha1').update('blob '+rosterBytes.length+'\0').update(rosterBytes).digest('hex')==='ccbb42bb0434a2d9d8ad81ca01fb627abe06d5e2','roster blob mismatch');
const roster=JSON.parse(rosterBytes.toString('utf8'));
const packet=JSON.parse(readFileSync(new URL('./mara_initialization_authoring.json',import.meta.url),'utf8'));
console.log(JSON.stringify(test(packet,roster),null,2));
