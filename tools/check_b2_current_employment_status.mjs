import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {projectB2EmploymentStatus,validB2EmploymentStatus,b2OccupationLabel} from './b2_employment_status.mjs';
import {openB2EconomyReview,stageB2EconomyReview} from './b2_economy_review.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {projectApprovedStatus} from '../mobile/approved_status_model.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const none={status:'none',role_id:null,rate_minor_per_hour:null},active={status:'active',role_id:'ECO-MAINTENANCE',rate_minor_per_hour:1800};
const copy=x=>JSON.parse(JSON.stringify(x));
test('actual economy agreement supplies status, not application or offer history',()=>{
 const w={version:'m1a-clock-review-v1',world_id:'M1A-FIX',epoch_id:'JOB-STATUS',revision:0,now_ms:86400000,player:{actor_id:'FIX-P',location_id:'LOC-0003',transit:null}};
 w.economy=openB2EconomyReview(w);assert.deepEqual(projectB2EmploymentStatus(w),none);
 function act(row,ms){const start=w.now_ms;w.economy=stageB2EconomyReview(w.economy,w.player,row,start,start+ms,w.revision+1).state;w.now_ms+=ms;w.revision++;}
 act('APPLY_JOB',5000);assert.deepEqual(projectB2EmploymentStatus(w),none);
 act('ACCEPT_JOB',5000);assert.deepEqual(projectB2EmploymentStatus(w),active);
 act('WORK_SHIFT',60000);assert.deepEqual(projectB2EmploymentStatus(w),active);
 const before=JSON.stringify(w);assert.equal(b2OccupationLabel(projectB2EmploymentStatus(w)),'Maintenance worker');assert.equal(JSON.stringify(w),before);
 for(const mutate of [x=>x.epoch_id='FOREIGN',x=>x.economy.worker.epoch_id='FOREIGN',x=>x.economy.worker.agreement.worker_id='FIX-W',x=>x.economy.worker.agreement.status='accepted_pending',x=>x.economy.worker.agreement.effective_from_ms=x.now_ms+1,x=>x.economy.worker.agreement.effective_until_ms=x.now_ms,x=>x.economy.worker.agreement.role_id='OTHER',x=>x.economy.worker.agreement.worker_account_id='OTHER']){
  const bad=copy(w);mutate(bad);assert.equal(projectB2EmploymentStatus(bad),null);
 }
 for(const bad of [null,{...active,extra:true},{...active,rate_minor_per_hour:-1},{...none,role_id:'ECO-MAINTENANCE'}])assert.equal(validB2EmploymentStatus(bad),false);
 assert.equal(validB2EmploymentStatus(active),true);assert.equal(validB2EmploymentStatus(none),true);
});
test('actual gateway and session expose committed status and preserve it across reopen',async()=>{
 const store=createAtomicMemoryStore(),expectedEpoch='EMPLOYMENT-STATUS',opts={store,fixture:load('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog:load('../data/world/local_route_design.json'),npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch,economyReview:true,employmentReapplicationReview:true};
 let gateway,session,s,seq=0;
 async function open(){gateway=createM1aDemoGateway(opts);session=createM1aPlayerSession({gateway,expectedEpoch,newCommandId:()=>'EMP-STATUS-'+(++seq)});s=await session.refresh();assert.equal(s.recoveryRequired,false);}
 async function act(row){const c=s.view.choices.find(x=>x.id===row+'-'+s.view.revision);assert.ok(c,row);const before=store.read();session.select(c.id);assert.equal(store.read(),before);s=await session.continue();assert.equal(s.recoveryRequired,false);}
 const status=()=>projectApprovedStatus(s.view,null);
 await open();assert.deepEqual((await gateway.readView()).own_status.employment,none);assert.equal(status().occupation,'Not employed');
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','APPLY_JOB'])await act(row);
 assert.equal(status().occupation,'Not employed');
 await act('ACCEPT_JOB');assert.deepEqual(s.view.employmentStatus,active);assert.equal(status().occupation,'Maintenance worker');
 for(const flags of [{busy:true},{pending:true}])assert.equal(projectApprovedStatus(s.view,null,flags).occupation,null);
 await act('WORK_SHIFT');assert.equal(status().occupation,'Maintenance worker');
 const before=store.read(),frame=await gateway.readFrame();await open();assert.equal(store.read(),before);assert.deepEqual(await gateway.readFrame(),frame);assert.equal(status().occupation,'Maintenance worker');
 const disabled=createM1aDemoGateway({...opts,store:createAtomicMemoryStore(),economyReview:false,employmentReapplicationReview:false});
 assert.equal(Object.hasOwn((await disabled.readView()).own_status,'employment'),false);
});
test('no unauthenticated or unresolved display claim',()=>{
 const view={actor:'FIX-P',worldId:'M1A-FIX',epochId:'JOB-STATUS',employmentStatus:active};
 assert.equal(projectApprovedStatus(view,null).occupation,'Maintenance worker');
 for(const v of [{...view,actor:'FIX-W'},{...view,epochId:'E1'},{...view,employmentStatus:{...active,private:true}},{...view,employmentStatus:null},{...view,employmentStatus:undefined,ownStatus:{employment:active}}])assert.equal(projectApprovedStatus(v,null).occupation,null);
});
