// Exact-source cross-branch composition; no actual world action, save or UI.
// Run with GODSEED_ABILITIES_DIR pointing to a checkout of #307 c9ebc3cd
// and GODSEED_CALENDAR_PATH pointing to #291 15335418 tools/world_calendar.mjs.
// node --test docs/qa/check_m2_ability_composition_review.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {nextMasteryDaySlice as day} from './m2_mastery_day_slice_review.mjs';
import {projectReplayBoundOwnAbilityStatusReview as project} from './m2_ability_status_review.mjs';

const sourceDir=process.env.GODSEED_ABILITIES_DIR, calendarPath=process.env.GODSEED_CALENDAR_PATH;
assert(sourceDir&&calendarPath,'set both pinned dependency paths');
function pinned(path,sha) {
  const b=readFileSync(path);
  assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha);
  return b.toString('utf8');
}
pinned(fileURLToPath(new URL('./m2_mastery_day_slice_review.mjs',import.meta.url)),'cec836239c7d74a2ee75a119387a02b94551511b');
pinned(fileURLToPath(new URL('./m2_ability_status_review.mjs',import.meta.url)),'e89122b33b38a632084c286b072f32b5d8113f90');
pinned(calendarPath,'0ff8c58a413f2d6dd99de7b41a3efc9fd960e826');
const cal=await import(pathToFileURL(resolve(calendarPath)).href);
const catalog=JSON.parse(pinned(resolve(sourceDir,'data/abilities/pilot_owner_rules_v03.review.json'),'3b21da26985707e284441ca394f5f8b7b0904dfd'));
const policy=JSON.parse(pinned(resolve(sourceDir,'data/abilities/pilot_mastery_calibration_v01.review.json'),'ff99ff77703f577031f61bd735cb1f78329ce9e9'));
const masteryPath=resolve(sourceDir,'tools/pilot_mastery_review.mjs');
pinned(masteryPath,'9bead56529966cb69ad395e9e72156207c345d11');
const {createPilotMasteryReview}=await import(pathToFileURL(masteryPath).href);
const mastery=createPilotMasteryReview(policy);

function registerCompositionTests({cal,day,project,mastery,catalog,policy,test,assert}) {
  const MIN=60000, UNIT=4*MIN, DAY=86400000;
  const core=catalog.abilities[0], gates=policy.abilities.find(x=>x.coreId===core.id);
  const [root,branch,upgrade]=core.nodes.map(x=>x.id);
  const tick=(year,month,day)=>cal.toTick({year,month,day,hour:0,minute:0,second:0,millisecond:0});
  const start=tick(2004,2,28);
  const scope={world_id:'FIX-W',epoch_id:'FIX-E',actor_id:'FIX-A',actor_visible_revision:0};
  // Test inputs are already qualified, not actual game receipts. Action
  // grouping and authority are NOT established by this helper.
  function slices(intervals) {
    const result=[];
    for(const interval of intervals) {
      let cursor=interval.start, i=0;
      while(cursor!==null) {
        assert(i<4,'unexpected fixture duration');
        const p=day(cal,cursor,interval.end);
        result.push({id:interval.id+'-'+i++,technique:interval.technique,dayStart:p.day_start_ms,start:p.start_ms,end:p.end_ms});
        cursor=p.next_start_ms;
      }
    }
    return result;
  }
  function drill(block,origin=start) {
    return Array.from({length:6},(_,i)=>({id:'drill-'+block+'-'+i,technique:root,start:origin+block*MIN+i*10000,end:origin+block*MIN+i*10000+5000}));
  }
  const pulses=Array.from({length:60},(_,i)=>drill(i)).flat();
  const bounds={awakenedAtMs:start,asOfMs:start+2*DAY};
  const run=(rank,intervals,window=bounds)=>mastery.replay(core.id,rank,slices(intervals),window);
  function panel(rank,result,revision=0,mutate=()=>{},selectedCore=core) {
    const selectedGates=policy.abilities.find(g=>g.coreId===selectedCore.id);
    const binding={...scope,actor_visible_revision:revision};
    const view={version:'ActorViewM1A-v1',...binding,choices:[],known_capabilities:[]};
    const own={...binding,catalog_version:catalog.version,acquisition_state:'awakened',core_id:selectedCore.id,
      potential_rank:rank,core_mastery_credit:result.core,techniques:selectedGates.techniques.map(g=>({
        technique_id:g.id,mastery_credit:result.totals[g.id]??0,
        state:result.available.includes(g.id)?'available':
          policy.ranks.indexOf(rank)<policy.ranks.indexOf(g.minimumPotentialRank)?'locked_potential':'locked_mastery'
      }))};
    const frame={...binding,version:'M2VerifiedAbilityReplay-review-v1',
      catalog_blob:'3b21da26985707e284441ca394f5f8b7b0904dfd',
      policy_blob:'ff99ff77703f577031f61bd735cb1f78329ce9e9',
      acquisition_state:'awakened',core_id:selectedCore.id,potential_rank:rank,progression:result};
    mutate(own,frame);
    return project(view,own,catalog,policy,'status',frame);
  }
  const states=p=>p.techniques.map(x=>x.state);
  test('awakening-only initial status has basic technique and no mastery',()=>{
    const result=run('E',[]), p=panel('E',result);
    assert.equal(result.core,0);assert.deepEqual(states(p),['available','locked_mastery','locked_mastery']);
    assert.deepEqual(p.techniques.map(x=>x.learned_level),[1,null,null]);
  });
  test('branch changes at exact 120th qualifying pulse, not 119th',()=>{
    const before=run('E',pulses.slice(0,119)), after=run('E',pulses.slice(0,120));
    assert.equal(before.core,595000*4);assert.equal(after.core,10*UNIT);
    assert.deepEqual(states(panel('E',before,20)),['available','locked_mastery','locked_mastery']);
    assert.deepEqual(states(panel('E',after,20)),['available','available','locked_mastery']);
  });
  test('upgrade exact 360th pulse retains prior levels',()=>{
    const before=run('E',pulses.slice(0,359)), after=run('E',pulses);
    assert.equal(before.core,30*UNIT-20000);assert.equal(after.core,30*UNIT);
    assert.deepEqual(states(panel('E',before,60)),['available','available','locked_mastery']);
    assert.deepEqual(panel('E',after,60).techniques.map(x=>x.learned_level),[1,1,2]);
  });
  test('F potential remains locked even at the identical earned mastery',()=>{
    const f=run('F',pulses), e=run('E',pulses);
    assert.equal(f.core,e.core);
    assert.deepEqual(states(panel('F',f,60)),['available','available','locked_potential']);
    assert.deepEqual(states(panel('E',e,60)),['available','available','available']);
  });
  test('sixty elapsed drill minutes award thirty qualifying minutes, not reset credit',()=>{
    assert.equal(pulses.length,360);
    assert.equal(pulses.reduce((sum,p)=>sum+p.end-p.start,0),30*MIN);
    assert.equal(run('E',pulses).core,30*UNIT);
  });
  test('actual leap-day midnight splits a pulse and resets only the daily budget',()=>{
    const midnight=tick(2004,2,29);
    const intervals=[{id:'prior',technique:root,start:midnight-180*MIN-2500,end:midnight-2500},
      {id:'cross',technique:root,start:midnight-2500,end:midnight+2500}];
    const ss=slices(intervals);
    assert.deepEqual(ss.map(s=>s.dayStart),[midnight-DAY,midnight-DAY,midnight]);
    assert.deepEqual(ss.map(s=>s.end-s.start),[180*MIN,2500,2500]);
    const result=mastery.replay(core.id,'E',ss,bounds);
    assert.equal(result.core,82.5*UNIT+10000);
    assert.equal(panel('E',result).ability.core_mastery_credit,result.core);
  });
  test('split at actual midnight preserves the same earned result as independent slices',()=>{
    const midnight=tick(2004,2,29);
    const combined=run('E',[{id:'cross',technique:root,start:midnight-2500,end:midnight+2500}]);
    const divided=run('E',[{id:'a',technique:root,start:midnight-2500,end:midnight},{id:'b',technique:root,start:midnight,end:midnight+2500}]);
    assert.deepEqual(combined,divided);
  });
  test('premature branch and rank-forbidden upgrade fail before status projection',()=>{
    assert.throws(()=>run('E',[{id:'premature',technique:branch,start,end:start+5000}]));
    assert.throws(()=>run('F',[...pulses,{id:'forbidden',technique:upgrade,start:start+60*MIN,end:start+60*MIN+5000}]));
  });
  test('duplicate and overlapping evidence do not earn additional mastery',()=>{
    const first=pulses[0], second={...first,id:'overlap',start:first.start+1,end:first.end+1};
    assert.throws(()=>run('E',[first,first]));assert.throws(()=>run('E',[first,second]));
  });
  test('actual replay rejects falsely available or falsely locked presentation facts',()=>{
    const initial=run('E',[]), trained=run('E',pulses);
    assert.throws(()=>panel('E',initial,0,o=>{o.techniques[1].state='available';}));
    assert.throws(()=>panel('E',trained,60,o=>{o.techniques[1].state='locked_mastery';}));
    assert.throws(()=>panel('E',trained,60,(o,f)=>{f.policy_blob='substitute';}));
  });
  test('acquisition and current-time bounds reject even partly out-of-range practice',()=>{
    const first=pulses[0], exact={awakenedAtMs:first.start,asOfMs:first.end};
    assert.equal(run('E',[first],exact).core,20000);
    assert.throws(()=>run('E',[first],{...exact,awakenedAtMs:first.start+1}));
    assert.throws(()=>run('E',[first],{...exact,asOfMs:first.end-1}));
    assert.throws(()=>run('E',[],{awakenedAtMs:first.end,asOfMs:first.start}));
  });
  test('midnight slicing cannot hide an interval before awakening or after current time',()=>{
    const midnight=tick(2004,2,29);
    const cross={id:'boundary',technique:root,start:midnight-2500,end:midnight+2500};
    assert.equal(run('E',[cross],{awakenedAtMs:cross.start,asOfMs:cross.end}).core,20000);
    assert.throws(()=>run('E',[cross],{awakenedAtMs:midnight,asOfMs:cross.end}));
    assert.throws(()=>run('E',[cross],{awakenedAtMs:cross.start,asOfMs:midnight}));
  });
  test('all three registered cores and seven potential ranks agree through replay and projection',()=>{
    for(const c of catalog.abilities)for(const rank of policy.ranks){
      const [basic,next,advanced]=c.nodes.map(n=>n.id);
      const initial=mastery.replay(c.id,rank,[],bounds);
      assert.deepEqual(initial.available,[basic]);
      assert.deepEqual(states(panel(rank,initial,0,()=>{},c)),['available','locked_mastery',rank==='F'?'locked_potential':'locked_mastery']);
      const evidence=pulses.map(p=>({...p,technique:basic}));
      const trained=mastery.replay(c.id,rank,slices(evidence),bounds);
      assert.equal(trained.core,30*UNIT);
      assert.deepEqual(trained.available,rank==='F'?[basic,next]:[basic,next,advanced]);
      assert.deepEqual(states(panel(rank,trained,60,()=>{},c)),['available','available',rank==='F'?'locked_potential':'available']);
    }
    assert.throws(()=>mastery.replay('FOREIGN','E',[],bounds));
  });
  test('replay and read projection are deterministic and leave evidence unchanged',()=>{
    const inputs=pulses.slice(0,120), before=JSON.stringify(inputs);
    const a=panel('E',run('E',inputs),20), b=panel('E',run('E',inputs),20);
    assert.deepEqual(a,b);assert.equal(JSON.stringify(inputs),before);
    assert.equal(a.actor_visible_revision,20);
    assert(!JSON.stringify(a).includes('drill-'));
  });
}

registerCompositionTests({cal,day,project,mastery,catalog,policy,test,assert});
