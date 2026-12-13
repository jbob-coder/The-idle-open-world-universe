import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const options=(store,enabled=true)=>({store,fixture:load('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog:load('../data/world/local_route_design.json'),npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'JOB-REVIEW',economyReview:true,employmentReapplicationReview:enabled});
async function atLobby(enabled=true,extra={},homeRests=0){
 const store=createAtomicMemoryStore(),opts={...options(store,enabled),...extra};let gateway=createM1aDemoGateway(opts),seq=0;
 let session,s;const reopen=async()=>{gateway=createM1aDemoGateway(opts);session=createM1aPlayerSession({gateway,expectedEpoch:opts.expectedEpoch,newCommandId:()=>'JOB-'+(++seq)});s=await session.refresh();assert.equal(s.recoveryRequired,false);};
 await reopen();
 const act=async row=>{const choice=s.view.choices.find(c=>c.id===row+'-'+s.view.revision);assert.ok(choice,'missing '+row);const before=store.read(),rev=s.view.revision;session.select(choice.id);assert.equal(store.read(),before);s=await session.continue();assert.equal(s.recoveryRequired,false);assert.equal(s.pending,false);assert.equal(s.view.revision,rev+1);return (await gateway.readFrame()).receipts.at(-1);};
 for(let i=0;i<homeRests;i++)await act('REST_HOME');
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await act(row);
 assert.equal(s.view.location,'Building lobby');
 return {store,opts,act,reopen,state:()=>s,gateway:()=>gateway};
}
test('actual Clock expired offer can be reapplied, accepted and worked; exact replay and reopen',async()=>{
 const x=await atLobby(),{act,store}=x;
 const initial=await act('APPLY_JOB'),old=JSON.parse(store.read()).world.economy;
 assert.ok(x.state().view.choices.some(c=>c.id.startsWith('ACCEPT_JOB-')));
 assert.ok(!x.state().view.choices.some(c=>c.id.startsWith('APPLY_JOB-')));
 for(const row of ['RETURN','RESUME','RESUME','RETURN','RESUME','REST_HOME','TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await act(row);
 assert.ok(!x.state().view.choices.some(c=>c.id.startsWith('ACCEPT_JOB-')));
 assert.ok(x.state().view.choices.some(c=>c.label==='Reapply for the maintenance job'));
 const before=store.read();await x.reopen();assert.equal(store.read(),before);
 const r=await act('APPLY_JOB'),e=JSON.parse(store.read()).world.economy;
 assert.equal(e.vacancy.version,2);assert.equal(e.employment_history.length,1);
 assert.deepEqual(e.employment_history[0].offer,old.jobOffer);
 assert.equal(e.employment_history[0].expired_offer.status,'expired');
 assert.notEqual(e.jobOffer.id,old.jobOffer.id);assert.deepEqual(e.worker,old.worker);
 assert.deepEqual(r.own_effects,initial.own_effects);
 const saved=store.read();assert.deepEqual((await x.gateway().submit({choice_id:r.source_choice_id,command_id:r.command_id})).receipt,r);assert.equal(store.read(),saved);
 await act('ACCEPT_JOB');await act('WORK_SHIFT');await act('BUY_SUPPLY');
 const end=JSON.parse(store.read()).world.economy;assert.equal(end.worker.agreement.status,'accepted_active');assert.equal(end.worker.agreement.paid_minor,30);assert.equal(end.employment_history.length,1);
 assert.equal(end.worker.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0),10);assert.equal(end.shop.inventory[0].quantity,1);
 assert.ok(!x.state().view.choices.some(c=>c.id.startsWith('APPLY_JOB-')));
 const final=store.read(),frame=await x.gateway().readFrame();await x.reopen();assert.deepEqual(await x.gateway().readFrame(),frame);assert.equal(store.read(),final);
 assert.throws(()=>createM1aDemoGateway({...x.opts,employmentReapplicationReview:false}),/employment reapplication config mismatch/);
});
test('default-off retains original history and explicit review requires economy',async()=>{
 const x=await atLobby(false);await x.act('APPLY_JOB');for(const row of ['RETURN','RESUME','RESUME','RETURN','RESUME','REST_HOME','TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await x.act(row);
 assert.ok(!x.state().view.choices.some(c=>/^(APPLY_JOB|ACCEPT_JOB)-/.test(c.id)));
 assert.ok(!Object.hasOwn(JSON.parse(x.store.read()).world,'employment_reapplication_review'));
 assert.throws(()=>createM1aDemoGateway({...x.opts,employmentReapplicationReview:true}),/employment reapplication config mismatch/);
 assert.throws(()=>createM1aDemoGateway({...x.opts,store:createAtomicMemoryStore(),economyReview:false,employmentReapplicationReview:true}));
});

test('same world: tactical outcomes and renewed employment persist together',async()=>{
 const healthReview={policy:load('../data/health/h1_synthetic_policy.review.json'),subjects:[{actor_id:'FIX-P',current_hp:10,max_hp:10,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:10,max_hp:10,initialization_id:'INIT-W'}],eligible:[{actor_id:'FIX-P',allowed:true},{actor_id:'FIX-W',allowed:true}]};
 const encounterReview=load('../data/combat/m3_tactical_fixture.review.json');
 const x=await atLobby(true,{healthReview,encounterReview,expectedEpoch:'M3-TACTICAL-B'},6),{act,store}=x;
 for(let i=0;i<360&&!x.state().view.choices.some(c=>c.id.startsWith('M3_TACTICAL_ENTER-'));i++)await act('WAIT');
 await act('M3_TACTICAL_ENTER');const strike=await act('M3_TACTICAL_STRIKE');assert.equal(strike.own_effects[0].own_hp_lost,1);
 await act('M3_TACTICAL_GUARD');const final=await act('M3_TACTICAL_STRIKE');assert.equal(final.own_effects[0].ending,'completed');
 assert.equal((await x.gateway().readView()).own_status.health.current,9);
 await act('APPLY_JOB');const old=JSON.parse(store.read()).world.economy.jobOffer;
 for(const row of ['RETURN','RESUME','RESUME','RETURN','RESUME','REST_HOME','TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await act(row);
 await act('APPLY_JOB');await act('ACCEPT_JOB');await act('WORK_SHIFT');await act('BUY_SUPPLY');
 const frame=await x.gateway().readFrame(),bytes=store.read(),world=JSON.parse(bytes).world;
 assert.equal(world.economy.employment_history[0].offer.id,old.id);
 assert.equal(world.economy.worker.agreement.paid_minor,30);
 assert.equal(world.economy.worker.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0),10);
 assert.equal(x.state().view.dailyActivity.total.encounter_ms,20000);
 assert.ok(frame.receipts.some(r=>r.receipt_id===strike.receipt_id));
 assert.ok(frame.receipts.some(r=>r.receipt_id===final.receipt_id));
 await x.reopen();assert.deepEqual(await x.gateway().readFrame(),frame);assert.equal(store.read(),bytes);
});
