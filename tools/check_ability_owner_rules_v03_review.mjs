// Review-data acceptance only. Does not admit a catalog or execute an ability.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
const read = name => JSON.parse(readFileSync(new URL('../data/abilities/'+name, import.meta.url),'utf8'));
const baseline = read('pilot_00001_00003.json');
const candidate = read('pilot_owner_rules_v03.review.json');
const copy = x => JSON.parse(JSON.stringify(x));
function validateDraft(p, old) {
  assert.deepEqual(Object.keys(p).sort(),['abilities','policy','source','status','version']);
  assert.deepEqual(Object.keys(p.source).sort(),['blob','commit','ownerRulesCommit']);
  assert.equal(p.version,'0.3.0-review');
  assert.equal(p.status,'inactive_review_only');
  assert.equal(p.source.commit,'41abb8abfc48965b464f8fe2272db857c850feaa');
  assert.equal(p.source.blob,'260b15f06c9794dda6dcace1408e88dcda7e1d9e');
  assert.equal(p.source.ownerRulesCommit,'456ac47212ba3ec22746af67977e8f682fc3dbd7');
  assert.deepEqual(p.policy,{
    acquisition:'eligible_authored_meteorite_activation_only',maxCoreAbilities:1,
    fragmentUses:1,spentFragment:'retain_inert_identity',potentialRank:'fixed_per_fragment_not_core',
    techniqueVisibility:'all_own_techniques_visible_after_awakening',unlock:'automatic_on_authored_mastery',
    calibration:'unreviewed; retained mastery tiers are provisional, not runtime thresholds',runtimeAdmission:false
  });
  assert.equal(p.abilities.length,old.abilities.length);
  for (const [i,a] of p.abilities.entries()) {
    const {acquisition,conditions,nodes,...mechanism}=old.abilities[i];
    const {acquisition:route,nodes:next,historicalPracticeEvidence,...unchanged}=a;
    assert.deepEqual(unchanged,mechanism);
    assert.deepEqual(route,{route:'meteorite',draftTypeReservation:acquisition.meteoriteType});
    assert.equal(next.length,nodes.length);
    for (const [j,n] of next.entries()) {
      const {conditions:removed,...previous}=nodes[j];
      const {unlock,...retained}=n;
      assert.deepEqual(retained,previous);
      assert.deepEqual(unlock,{
        mode:n.id===a.root?'on_awakening':'automatic_mastery',
        provisionalCoreMasteryTier:n.masteryTier,
        thresholdCalibration:'pending',visibleAfterAwakening:true
      });
    }
    assert.deepEqual(historicalPracticeEvidence,conditions.map(({id,event,evidence,minimum,scope,once,hint})=>({
      id,event,evidence,formerMinimum:minimum,scope,formerOnce:once,hint,status:'historical_only_not_unlock_or_passive_gate'
    })));
  }
}
test('three preserved inactive powers and nine techniques',()=>{validateDraft(candidate,baseline);assert.equal(candidate.abilities.length,3);assert.equal(candidate.abilities.flatMap(a=>a.nodes).length,9)});
test('one basic and two mastery-gated techniques per pilot',()=>{for(const a of candidate.abilities){assert.equal(a.nodes.filter(n=>n.unlock.mode==='on_awakening').length,1);assert.equal(a.nodes.filter(n=>n.unlock.mode==='automatic_mastery').length,2)}});
const mutations=[
 ['extra top-level runtime AI flag',p=>p.runtimeAI=true],
 ['extra source approval flag',p=>p.source.approved=true],
 ['extra top-level rank map',p=>p.rankMap={}],
 ['extra source reviewer',p=>p.source.reviewer='invented'],
 ['runtime admission',p=>p.policy.runtimeAdmission=true],
 ['natural awakening',p=>p.abilities[0].acquisition.natural=true],
 ['serum',p=>p.abilities[0].acquisition.route='serum'],
 ['second core',p=>p.policy.maxCoreAbilities=2],
 ['reusable fragment',p=>p.policy.fragmentUses=2],
 ['discard remnant',p=>p.policy.spentFragment='delete'],
 ['reroll rank',p=>p.policy.potentialRank='per_actor'],
 ['hide locked node',p=>p.abilities[0].nodes[1].unlock.visibleAfterAwakening=false],
 ['manual unlock',p=>p.abilities[0].nodes[1].unlock.mode='discover'],
 ['hide additional gate',p=>p.abilities[0].nodes[1].conditions=['AB-00001-H01']],
 ['root locked',p=>p.abilities[0].nodes[0].unlock.mode='automatic_mastery'],
 ['invent calibrated threshold',p=>p.abilities[0].nodes[1].unlock.thresholdCalibration='approved'],
 ['replace stable ID',p=>p.abilities[0].id='AB-00004'],
 ['change primitive value',p=>p.abilities[0].nodes[0].parameters.deltaPermille++],
 ['drop technique',p=>p.abilities[0].nodes.pop()],
 ['activate historical condition',p=>p.abilities[0].historicalPracticeEvidence[0].status='active'],
 ['introduce actor age',p=>p.abilities[0].minimumAge=18],
 ['add arbitrary stamina rule',p=>p.abilities[0].staminaCost=5],
 ['change source revision',p=>p.source.commit='other']
];
for(const [name,mutate] of mutations)test('reject '+name,()=>{const p=copy(candidate);mutate(p);assert.throws(()=>validateDraft(p,baseline))});
