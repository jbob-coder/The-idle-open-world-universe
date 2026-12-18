// Actual fresh and existing caller with synthetic platform outcomes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {openFreshMigratedPreview,openExistingMigratedPreview} from './saved_previews.mjs';
const profile={version:2,name:'Jack',alias:null,background:'family',custom:null,allocation:{'0:0':6},alignment:'Hero'};
const absent={state:'absent',profile:null},ready={state:'ready',recovery:false,profile:null};
function fixture(){
 let phase='idle',hostStatus='ready',created=0,started=0,refreshed=0,inspected=0,profileSeen=null;
 const flags={},activeRef={current:null};
 let model={pending:false,busy:false,recoveryRequired:false,view:{revision:0}};
 const session={state(){if(flags.stateFailure)throw Error('projection failed');return model;},async refresh(){refreshed++;if(flags.refreshFailure)throw Error('refresh failed');return model;}};
 const platform={state:()=>phase,async createFreshClock(p){created++;profileSeen=p;phase='opening';if(flags.defer)await flags.defer;if(flags.createFailure){phase='quarantined';throw Error('uncertain create');}phase='open';return {status:'open'};},
 hostState(){assert.equal(activeRef.current?.mode,'clock');if(flags.hostFailure)throw Error('profile read failed');return {status:hostStatus,profile:flags.foreignProfile?{...profile,name:'Other'}:profile};},
 startGameplay(){assert.equal(activeRef.current?.initialRefreshPending,true);started++;if(flags.startFailure){hostStatus='admission-unresolved';throw Error('claim uncertain');}hostStatus='playing';return session;},
 async open(){throw Error('unexpected cold reopen');},close(){throw Error('unexpected close');}};
 const inspectAll=()=>{inspected++;if(flags.inspectFailure)throw Error('inspection failed');return flags.saves??{legacy:ready,clock:absent};};
 return {activeRef,platform,flags,counts:()=>({created,started,refreshed,inspected}),seen:()=>profileSeen,model:p=>{model={...model,...p};},fresh:(p=profile)=>openFreshMigratedPreview({platform,activeRef,profile:p,inspectAll}),resume:(retryInitialRefresh=false)=>openExistingMigratedPreview({platform,activeRef,targetMode:'clock',retryInitialRefresh})};
}
test('fresh success retains exact profile and session, no reopen',async()=>{const f=fixture();const res=await f.fresh();assert.equal(res.status,'open');assert.equal(f.activeRef.current.initialRefreshPending,false);assert.notEqual(f.seen(),profile);assert.ok(Object.isFrozen(f.seen().allocation));assert.deepEqual(f.counts(),{created:1,started:1,refreshed:1,inspected:1});assert.equal((await f.resume()).status,'resume');});
test('invalid or age-bearing profiles refused before inspection or create',async()=>{for(const p of [{...profile,age:18},{...profile,name:''},{...profile,allocation:{'0:0':5}}]){const f=fixture();await assert.rejects(f.fresh(p));assert.equal(f.counts().created,0);assert.equal(f.counts().inspected,0);}});
test('nonempty or uncertain target and other pending world refused',async()=>{for(const saves of [{clock:ready,legacy:absent},{clock:{state:'unavailable'},legacy:absent},{clock:absent,legacy:{state:'pending'}},{clock:absent,legacy:{...ready,recovery:true}}]){const f=fixture();f.flags.saves=saves;await assert.rejects(f.fresh());assert.equal(f.counts().created,0);}});
test('inspection exception does not create',async()=>{const f=fixture();f.flags.inspectFailure=true;await assert.rejects(f.fresh());assert.equal(f.counts().created,0);});
test('prior active ref not replaced',async()=>{const f=fixture();const prior={mode:'legacy'};f.activeRef.current=prior;await assert.rejects(f.fresh());assert.equal(f.activeRef.current,prior);assert.equal(f.counts().created,0);});
test('uncertain create quarantines and cannot be repeated',async()=>{const f=fixture();f.flags.createFailure=true;await assert.rejects(f.fresh());assert.equal(f.platform.state(),'quarantined');await assert.rejects(f.fresh());assert.equal(f.counts().created,1);});
test('host projection failure retains fresh admission; resume does not recreate',async()=>{const f=fixture();f.flags.hostFailure=true;await assert.rejects(f.fresh());assert.equal(f.activeRef.current.mode,'clock');assert.equal(f.activeRef.current.session,null);await assert.rejects(f.fresh());f.flags.hostFailure=false;assert.equal((await f.resume()).status,'open');assert.equal(f.counts().created,1);});
test('foreign profile remains refused on later resume',async()=>{const f=fixture();f.flags.foreignProfile=true;await assert.rejects(f.fresh());await assert.rejects(f.resume());assert.equal(f.counts().started,0);assert.equal(f.counts().created,1);});
test('failed gameplay admission retains same mode and permits same-host start',async()=>{const f=fixture();f.flags.startFailure=true;await assert.rejects(f.fresh());assert.equal(f.activeRef.current.session,null);await assert.rejects(f.fresh());f.flags.startFailure=false;assert.equal((await f.resume()).status,'open');assert.equal(f.counts().created,1);assert.equal(f.counts().started,2);});
test('failed initial refresh retains session and explicit retry only',async()=>{const f=fixture();f.flags.refreshFailure=true;await assert.rejects(f.fresh());const old=f.activeRef.current.session;assert.ok(old);await assert.rejects(f.fresh());assert.equal((await f.resume()).status,'recovery');assert.equal(f.counts().refreshed,1);f.flags.refreshFailure=false;assert.equal((await f.resume(true)).status,'resume');assert.equal(f.activeRef.current.session,old);assert.equal(f.counts().created,1);});
test('initial pending projection requires recovery without recreation',async()=>{const f=fixture();f.model({pending:true});assert.equal((await f.fresh()).status,'recovery');await assert.rejects(f.fresh());f.model({pending:false});assert.equal((await f.resume()).status,'recovery');assert.equal((await f.resume(true)).status,'resume');assert.equal(f.counts().created,1);});
test('parallel fresh call cannot allocate twice',async()=>{const f=fixture();let release;f.flags.defer=new Promise(r=>release=r);const first=f.fresh();await assert.rejects(f.fresh());release();await first;assert.equal(f.counts().created,1);});
test('caller mutation during awaited admission does not change retained expectation',async()=>{const f=fixture();let release;f.flags.defer=new Promise(r=>release=r);const p={...profile,allocation:{...profile.allocation}};const first=f.fresh(p);p.name='Other';p.allocation['0:0']=1;release();await first;assert.equal(f.activeRef.current.expectedFreshProfile.name,'Jack');assert.equal(f.activeRef.current.expectedFreshProfile.allocation['0:0'],6);});

test('unresolved narrative genesis cannot be discarded by profile-only admission',async()=>{
 const genesisIntent={family:{upbringing:'parents',current:'apart',siblingHistory:'none'},finances:{familyHistory:'wealthy',personal:'stable',obligations:'pending'},housingIntent:'rent',occupationIntent:'seek',ability:{intendedId:'AB-00001',discoveryContext:'reports'}};
 const prepared={version:2,profile,readyForWorld:false,genesisIntent};
 for(const extra of [prepared,{genesisIntent},{readyForWorld:false},{readyForWorld:true},{futureGenesisPolicy:null},{[Symbol('unadmitted')]:true}]){
  const f=fixture();let inspected=0;
  await assert.rejects(openFreshMigratedPreview({platform:f.platform,activeRef:f.activeRef,profile,inspectAll:()=>{inspected++;return {legacy:ready,clock:absent};},...extra}),/unsupported fresh genesis request/);
  assert.equal(inspected,0);
  assert.deepEqual(f.counts(),{created:0,started:0,refreshed:0,inspected:0});
  assert.equal(f.activeRef.current,null);
  assert.equal(f.platform.state(),'idle');
 }
 // No new admission token: the existing reviewed profile-only fixture still works.
 const f=fixture();assert.equal((await f.fresh()).status,'open');assert.equal(f.counts().created,1);
});
