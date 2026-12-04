// REVIEW ONLY: deterministic age-free draft projection. No activation or save migration.
// Run from repo root with both pinned commits available locally:
// node docs/qa/check_age_free_roster_reference.mjs
// --emit prints the exact proposed pack instead of reading it.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const OLD='8d65ea0f73941557353243036145afce42f8e78b', POLICY='456ac47212ba3ec22746af67977e8f682fc3dbd7';
const PINS=[
 [OLD,'data/npcs/b2_draft_profiles.json','602b7e31e8a0e40b7234c4dcdfeb36c6536401cd'],
 [POLICY,'docs/POPULATION_AND_EMPLOYMENT.md','319fb86f930b2daa23d0794dd6f293b5eb3cdacb'],
 [POLICY,'docs/LOCAL_LIFE.md','dd53a8762380708d9e8a209249bb1f90a1f3a101'],
 [POLICY,'docs/WORLD.md','90ce087e1d4ddff2694518f0d360f6f10090c95f']
];
const check=(v,m)=>{if(!v)throw Error(m)};
const clone=x=>JSON.parse(JSON.stringify(x));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const rows=(s,re)=>s.split('\n').filter(l=>re.test(l)).map(l=>l.split('|').slice(1,-1).map(v=>v.trim()));
const reasons={
 'biography.education':'Verified education, training and qualifications; no biological-age eligibility',
 'capabilities.attributes':'03 reviewed natural attribute baseline, actual practice and condition',
 'capabilities.ability':'03 reviewed actual acquisition history and eligible unused meteorite activation'
};
function derive(inputs){
 const [prior,pop,life,world]=[JSON.parse(inputs[0]),...inputs.slice(1)];
 check(prior.status==='draft_reference_only'&&prior.activation_allowed===false&&prior.profiles.length===12,'historical draft scope');
 const roster=rows(pop,/^\| NPC-\d+ \|/), households=rows(life,/^\| HH-\d+ \|/), shifts=rows(life,/^\| NPC-\d+ \|/), orgs=rows(pop,/^\| ORG-\d+ \|/), locs=rows(world,/^\| LOC-\d+ \|/);
 for(const [list,count] of [[roster,12],[households,12],[shifts,12],[orgs,6],[locs,26]])check(list.length===count&&new Set(list.map(x=>x[0])).size===count,'reference row count or duplicate');
 const required=prior.required_unresolved.filter(k=>k!=='identity.birth_date');
 check(required.length===22&&new Set(required).size===22,'blocker manifest');
 let cash=0,rent=0,pay=0,workers=0;const ids=new Set(),homes=new Set(),houseIds=new Set();
 const profiles=prior.profiles.map(p=>{
   const n=roster.find(r=>r[0]===p.actor_id), h=households.find(r=>r[1].startsWith(p.actor_id+' ')), s=shifts.find(r=>r[0]===p.actor_id);
   check(n&&n.length===7&&h&&s&&!ids.has(p.actor_id),'missing/duplicate roster join '+p.actor_id);
   ids.add(p.actor_id);
   const ref=clone(p.reference);delete ref.age_years;
   check(ref.name===n[1]&&ref.occupation===n[3]&&ref.reference_goal===n[5]&&ref.reference_consideration===n[6],'identity/role/motive mismatch');
   check(ref.household_id===h[0]&&ref.home_id===h[2].split(' ')[0]&&ref.home_id!=='LOC-0001'&&locs.some(l=>l[0]===ref.home_id)&&!homes.has(ref.home_id)&&!houseIds.has(ref.household_id),'household mismatch');
   homes.add(ref.home_id);houseIds.add(ref.household_id);
   check(ref.monthly_rent_cr===Number(h[3])&&ref.opening_clean_cash_cr===Number(h[4])&&ref.opening_dirty_cash_cr===0,'financial mismatch');
   check(ref.reference_window===s[2]&&ref.unpaid_break_hours===Number(s[3])&&ref.weekly_hours===Number(s[4])&&ref.weekly_gross_cr===Number(s[5]),'shift mismatch');
   if(n[2]==='—'){check(ref.employer.state==='absent'&&ref.workplace.state==='not_applicable'&&ref.gross_rate_cr_per_hour.state==='not_applicable'&&ref.weekly_gross_cr===0,'job seeker mismatch');}
   else{check(ref.employer.value===n[2]&&ref.workplace.value===s[1]&&ref.gross_rate_cr_per_hour.value===Number(n[4])&&orgs.some(o=>o[0]===n[2]&&o[2]===s[1])&&locs.some(l=>l[0]===s[1])&&ref.weekly_gross_cr===ref.weekly_hours*ref.gross_rate_cr_per_hour.value,'work/funding reference mismatch');workers++;}
   check(p.record_status==='draft'&&p.control==='npc_autonomous','inactive draft required');
   const unresolved=p.unresolved.filter(u=>u.field!=='identity.birth_date').map(u=>({...u,reason:reasons[u.field]??u.reason}));
   check(unresolved.length===22&&new Set(unresolved.map(u=>u.field)).size===22&&required.every(k=>unresolved.some(u=>u.field===k))&&unresolved.every(u=>u.state==='unknown'&&u.blocking===true&&!Object.hasOwn(u,'value')),'unknown must remain unresolved');
   const history_requirements=p.actor_id==='NPC-0012'?'Verify actual education, qualifications and previous employment status; do not infer completed schooling.':p.history_requirements;
   cash+=ref.opening_clean_cash_cr;rent+=ref.monthly_rent_cr;pay+=ref.weekly_gross_cr;
   return {actor_id:p.actor_id,record_status:'draft',control:p.control,reference:ref,history_requirements,unresolved};
 });
 check(ids.size===12&&workers===11&&cash===38900&&rent===7940&&pay===9655,'aggregate reference mismatch');
 return {schema_version:'0.2-age-free-review',status:'draft_reference_only',activation_allowed:false,source_commit:POLICY,historical_reference_commit:OLD,sources:PINS.map(([commit,path,blob_sha])=>({commit,path,blob_sha})),required_unresolved:required,profiles};
}
function validate(candidate,inputs){
 const expected=derive(inputs);
 check(eq(candidate,expected),'candidate differs from pinned projection; new data requires review');
 return {profiles:candidate.profiles.length,workers:11,unresolved_fields_per_profile:22,blocking_field_instances:candidate.profiles.reduce((n,p)=>n+p.unresolved.length,0),reference_cash_cr:38900,reference_rent_cr_month:7940,reference_payroll_cr_week:9655,activation_allowed:false};
}
function test(inputs){
 const p=derive(inputs),summary=validate(p,inputs),negatives=[
 ['activation',q=>q.activation_allowed=true],['active profile',q=>q.profiles[0].record_status='active'],
 ['removed profile',q=>q.profiles.pop()],['duplicate actor',q=>q.profiles[1].actor_id=q.profiles[0].actor_id],
 ['age reintroduced',q=>q.profiles[0].reference.age_years=44],['birth field reintroduced',q=>q.profiles[0].unresolved.push({field:'identity.birth_date',state:'unknown',blocking:true,reason:'old'})],
 ['invented family',q=>q.profiles[0].unresolved.find(u=>u.field==='social.family').value=[]],
 ['invented origin',q=>q.profiles[0].unresolved.find(u=>u.field==='identity.origin').state='known'],
 ['removed blocker',q=>q.profiles[0].unresolved.pop()],['nonblocking unknown',q=>q.profiles[0].unresolved[0].blocking=false],
 ['universal B2 home',q=>q.profiles[0].reference.home_id='LOC-0001'],['invented pay',q=>q.profiles[0].reference.weekly_gross_cr++],
 ['invented cash',q=>q.profiles[0].reference.opening_clean_cash_cr++],['invented employer',q=>q.profiles[11].reference.employer={state:'known',value:'ORG-0001',source:'population'}],
 ['changed provenance',q=>q.sources[0].blob_sha='0'.repeat(40)],['changed policy pin',q=>q.source_commit='0'.repeat(40)],
 ['age-based education',q=>q.profiles[0].unresolved.find(u=>u.field==='biography.education').reason='Age-appropriate school'],
 ['history invention',q=>q.profiles[11].history_requirements='Completed school and worked for years']
 ];
 for(const [name,mutate] of negatives){const q=clone(p);mutate(q);let refused=false;try{validate(q,inputs)}catch{refused=true}check(refused,'accepted '+name);}
 return {positive:1,negative:negatives.length,total:1+negatives.length,summary};
}
const inputs=PINS.map(([ref,path,sha])=>{
 const b=execFileSync('git',['show',ref+':'+path],{maxBuffer:4*1024*1024});
 const actual=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 check(actual===sha,'source hash mismatch: '+path);
 return b.toString('utf8');
});
const result=test(inputs);
if(process.argv.includes('--emit'))console.log(JSON.stringify(derive(inputs),null,2));
else{
 const candidate=JSON.parse(readFileSync(new URL('./age_free_roster_reference.json',import.meta.url),'utf8'));
 validate(candidate,inputs);
 console.log(JSON.stringify(result,null,2));
}
