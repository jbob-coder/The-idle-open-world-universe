import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createSkeletonFeatureReview,SKELETON_REVIEW_PINS} from './skeleton_feature_review.mjs';
import {createB2AwakeningReview} from '../tools/b2_awakening_review.mjs';
import {STATUS_PINS,PLAYTEST_STATUS_PINS,validStatusPins} from '../tools/b2_verified_ability_page.mjs';
import {createCoreAcquisitionReview} from '../docs/qa/core_acquisition_review.mjs';
import {canonicalWorldJson as canon} from '../tools/world_persistence_reference.mjs';
import {encodeUtf8} from './preview_store.mjs';
import {toTick} from '../tools/world_calendar.mjs';
const paths={
 definition:['../data/abilities/meteorite_encounter_v01.review.json','097a939fe2badf8bb19f6556ddbb32cc732bfabe'],
 catalog:['../data/abilities/contact_bias_playtest_catalog_v01.review.json','898010f6161f9919b9c2faa8324cb9b98f18fd9f'],
 policy:['../data/abilities/contact_bias_playtest_mastery_v01.review.json','5d0d6249830e9a42b9fb018e65ba6e37e94debe1'],
 healthPolicy:['../data/health/h1_synthetic_policy.review.json','9f133127ec0ee2be284ef5974a82ad17598e1e7a'],
 encounterDefinition:['../data/combat/m3_sparring_fixture.review.json','e3a92cf2aa1ae1697771095eb8a261d3e78b45d9']
};
const digest=b=>createHash('sha256').update(b).digest('hex');
const inputs=()=>Object.fromEntries(Object.entries(paths).map(([k,[p]])=>[k,JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'))]));
test('raw definition Git blobs and canonical digests are exact',()=>{
 for(const [k,[p,pin]] of Object.entries(paths)){
  const raw=readFileSync(new URL(p,import.meta.url));
  assert.equal(createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex'),pin,k);
  assert.equal(digest(encodeUtf8(canon(JSON.parse(raw.toString('utf8'))))),SKELETON_REVIEW_PINS[k],k);
 }
});
test('actual portable acquisition stage and pinned configuration progress one core',()=>{
 const original=inputs(),cfg=createSkeletonFeatureReview(original,digest);
 assert.equal(cfg.economyReview,true);assert.equal(cfg.healthReview.subjects.length,2);assert.equal(cfg.encounterReview.status,'review_only');
 assert.equal(Object.isFrozen(cfg.healthReview.policy.injury_rules),true);
 original.definition.initialAllocation.coreId='FORGED';original.healthPolicy.hp_period_ms=1;
 assert.equal(cfg.healthReview.policy.hp_period_ms,60000);
 assert.throws(()=>createSkeletonFeatureReview(original,digest));
 assert.throws(()=>createSkeletonFeatureReview(inputs(),()=> '0'.repeat(64)));
 const A=cfg.awakeningReview;let w={world_id:'M1A-FIX',epoch_id:'NATIVE-REVIEW',revision:0,now_ms:toTick({year:2026,month:9,day:7,hour:8,minute:0,second:0,millisecond:0}),player:{actor_id:'FIX-P',location_id:'LOC-0002',transit:null}},s=A.open(w);
 const step=(row,ms=5000)=>{const t=A.advance(w,s,row,'NATIVE-'+w.revision,w.now_ms+ms);w={...w,revision:w.revision+1,now_ms:w.now_ms+ms};s=t.state;return t;};
 assert.equal(A.capabilities(w,s).length,0);
 step('M2_INSPECT');step('M2_CLAIM');assert.equal(A.capabilities(w,s).length,0);
 const a=step('M2_ACTIVATE');assert.equal(a.effects[0].core,'AB-00001');assert.equal(A.capabilities(w,s).length,1);
 w={...w,player:{...w.player,location_id:'LOC-0001'}};
 for(let i=0;i<20;i++)step('TRAIN_CONTACT_BIAS',60000);
 assert.equal(A.capabilities(w,s).length,2);assert(A.choices(w,s).some(c=>c.rowId==='TRAIN_RELEASE_BIAS'));
 assert.equal(step('TRAIN_RELEASE_BIAS',60000).effects[0].coefficient_permille,300);
});
test('portable acquisition command retry and altered proof rejection',()=>{
 const a=createCoreAcquisitionReview([{core:'AB-00001',potentials:['E']}]);
 const root={world:'W',epoch:'E',revision:0,actors:{P:{core:null,potential:null,basicUnderstanding:false,acquisition:null}},fragments:{F:{id:'F',core:'AB-00001',potential:'E',custodian:null,inert:false}},ops:[],evidence:[]};
 const command={actor:'P',epoch:'E',expected:0,fragment:'F',id:'C',kind:'claim',proof:'PR',world:'W'},proof={id:'PR',actor:'P',kind:'claim',fragment:'F',eligible:true,world:'W',epoch:'E',expected:0,commandId:'C'};
 const first=a.stage(root,command,proof);assert.equal(first.next.fragments.F.custodian,'P');assert.equal(root.fragments.F.custodian,null);
 assert.deepEqual(a.stage(first.next,command,proof).receipt,first.receipt);
 assert.throws(()=>a.stage(first.next,{...command,proof:'ALTERED'},proof));
 assert.throws(()=>a.stage(root,command,{...proof,eligible:false}));
 assert.throws(()=>a.stage(root,command,proof,true));assert.equal(root.ops.length,0);
});

test('first-playtest admission excludes banned and held cores; legacy pins cannot cross-pair',()=>{
 const fresh=inputs();assert.deepEqual(fresh.catalog.abilities.map(a=>a.id),['AB-00001']);assert.deepEqual(fresh.policy.abilities.map(a=>a.coreId),['AB-00001']);
 const oldCatalog=JSON.parse(readFileSync(new URL('../data/abilities/pilot_owner_rules_v03.review.json',import.meta.url),'utf8')),oldPolicy=JSON.parse(readFileSync(new URL('../data/abilities/pilot_mastery_calibration_v01.review.json',import.meta.url),'utf8'));
 assert.throws(()=>createSkeletonFeatureReview({...fresh,catalog:oldCatalog},digest));
 assert.throws(()=>createSkeletonFeatureReview({...fresh,policy:oldPolicy},digest));
 const cfg=createSkeletonFeatureReview(fresh,digest);
 const w={world_id:'M1A-FIX',epoch_id:'NATIVE-REVIEW',revision:0,now_ms:0,player:{actor_id:'FIX-P',location_id:'LOC-0002',transit:null}};
 assert.equal(cfg.awakeningReview.status(w,cfg.awakeningReview.open(w)).title,'Not awakened');
});

test('filtered definitions preserve historical Contact Bias acquisition, training and own status exactly',()=>{
 const fresh=inputs(),oldCatalog=JSON.parse(readFileSync(new URL('../data/abilities/pilot_owner_rules_v03.review.json',import.meta.url),'utf8')),oldPolicy=JSON.parse(readFileSync(new URL('../data/abilities/pilot_mastery_calibration_v01.review.json',import.meta.url),'utf8'));
 assert.equal(validStatusPins(STATUS_PINS),true);assert.equal(validStatusPins(PLAYTEST_STATUS_PINS),true);
 assert.equal(validStatusPins({...STATUS_PINS,policy_blob:PLAYTEST_STATUS_PINS.policy_blob}),false);
 assert.equal(validStatusPins({...PLAYTEST_STATUS_PINS,policy_blob:STATUS_PINS.policy_blob}),false);
 const A=createSkeletonFeatureReview(fresh,digest).awakeningReview;
 const B=createB2AwakeningReview({definition:fresh.definition,catalog:oldCatalog,policy:oldPolicy,createAcquisition:createCoreAcquisitionReview,masteryReview:true,statusReviewPins:STATUS_PINS});
 let w={world_id:'M1A-FIX',epoch_id:'NATIVE-REVIEW',revision:0,now_ms:toTick({year:2026,month:9,day:7,hour:8,minute:0,second:0,millisecond:0}),player:{actor_id:'FIX-P',location_id:'LOC-0002',transit:null}},a=A.open(w),b=B.open(w);
 assert.deepEqual(a,b);assert.deepEqual(A.status(w,a),B.status(w,b));
 const act=(row,ms=5000)=>{const aa=A.advance(w,a,row,'PARITY-'+w.revision,w.now_ms+ms),bb=B.advance(w,b,row,'PARITY-'+w.revision,w.now_ms+ms);assert.deepEqual(aa,bb);a=aa.state;b=bb.state;w={...w,revision:w.revision+1,now_ms:w.now_ms+ms};assert.deepEqual(A.status(w,a),B.status(w,b));assert.deepEqual(A.capabilities(w,a),B.capabilities(w,b));assert.deepEqual(A.choices(w,a),B.choices(w,b));return aa;};
 act('M2_INSPECT');act('M2_CLAIM');assert.equal(act('M2_ACTIVATE').effects[0].core,'AB-00001');assert.equal(a.acquisition.fragments[fresh.definition.initialAllocation.fragmentId].inert,true);
 w={...w,player:{...w.player,location_id:'LOC-0001'}};
 for(let i=0;i<20;i++)act('TRAIN_CONTACT_BIAS',60000);
 assert.equal(act('TRAIN_RELEASE_BIAS',60000).effects[0].coefficient_permille,300);assert.equal(A.status(w,a).title,'Contact Bias');assert.equal(A.capabilities(w,a).length,2);
});
