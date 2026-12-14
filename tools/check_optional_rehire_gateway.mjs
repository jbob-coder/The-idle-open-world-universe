import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
import {REHIRE_JOB_ROW} from './b2_employment_exit.mjs';
import {projectB2FinanceHistory} from './b2_finance_history.mjs';
import {projectB2DailyActivity} from './b2_daily_activity_candidate.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const fixture=load('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=load('../data/world/local_route_design.json');
test('actual Clock: voluntary repeat job, old debt, atomic rollback and reopening',async()=>{
 const memory=createAtomicMemoryStore();let reject=false,n=0;const store={read:()=>memory.read(),compareAndSwap:(a,b)=>reject?false:memory.compareAndSwap(a,b)};
 const options={fixture,routeCatalog,store,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'REHIRE-GATEWAY',economyReview:true,employmentExitReview:true,employmentReapplicationReview:true,employmentRehireReview:true};
 let g=createM1aDemoGateway(options);
 async function act(row,fault=false){const c=(await g.readView()).choices.find(x=>x.row_id===row);assert.ok(c,row);const cmd={choice_id:c.choice_id,command_id:'REHIRE-'+(++n)},prior=memory.read();if(fault){reject=true;assert.equal((await g.submit(cmd)).status,'pending');assert.equal(memory.read(),prior);reject=false;}const result=await g.submit(cmd);assert.equal(result.status,'committed');const bytes=memory.read();assert.deepEqual((await g.submit(cmd)).receipt,result.receipt);assert.equal(memory.read(),bytes);return result.receipt;}
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','APPLY_JOB','ACCEPT_JOB',...Array(4).fill('WORK_SHIFT'),'RESIGN_JOB'])await act(row);
 const old=JSON.parse(memory.read()).world.economy.worker.agreement;assert.equal(old.payable_minor,20);
 const receipt=await act(REHIRE_JOB_ROW,true);assert.equal(receipt.own_effects[0].prior_payable_minor,20);assert.equal((await g.readView()).choices.some(c=>c.row_id==='WORK_SHIFT'),false);
 await act('ACCEPT_JOB');await act('WORK_SHIFT');const before=memory.read(),e=JSON.parse(before).world.economy;assert.deepEqual(e.ended_employment_history[0].agreement,old);assert.notEqual(e.worker.agreement.id,old.id);assert.equal(e.worker.agreement.payable_minor,30);
 const frame=await g.readFrame(),segments=frame.receipts.map(r=>({receipt_bytes:JSON.stringify(r)}));assert.equal(projectB2FinanceHistory(frame.view,segments,options.expectedEpoch).last_reported_payable_minor,50);assert.equal(projectB2DailyActivity(frame.view,segments,options.expectedEpoch).total.employment_ms,25000);
 g=createM1aDemoGateway(options);assert.deepEqual(await g.readFrame(),frame);assert.equal(memory.read(),before);
 assert.throws(()=>createM1aDemoGateway({...options,employmentRehireReview:false}));const bad=JSON.parse(before);bad.world.economy.ended_employment_history[0].agreement.payable_minor=0;assert.throws(()=>createM1aDemoGateway({...options,store:{read:()=>canonicalWorldJson(bad),compareAndSwap:()=>{throw Error('must not write');}}}));
});
