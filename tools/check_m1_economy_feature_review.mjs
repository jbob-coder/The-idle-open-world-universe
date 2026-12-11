// Review-only actual ESM composition; disposable memory store, no real saves.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {createNarrativePlayerFlow} from './narrative_player_flow.mjs';
import {projectB2Exploration} from './b2_chronicle.mjs';
import {resolveNovelPassage} from '../mobile/b2_novel.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
test('actual age-free Clock economy review: apply, accept, work, buy, reopen',async()=>{
 const store=createAtomicMemoryStore(),opts={store,fixture:load('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog:load('../data/world/local_route_design.json'),npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'ECO-REVIEW',economyReview:true};
 const gw=createM1aDemoGateway(opts);let seq=0;
 const flow=createNarrativePlayerFlow({gateway:gw,newCommandId:()=>'ECO-CMD-'+(++seq)});
 const before=await gw.readView();assert.equal(before.own_status.credits.clean_minor,0);assert.ok(!before.choices.some(x=>x.row_id==='APPLY_JOB'));
 for(let i=0;i<10;i++){const v=await gw.readView();if(v.location.anchor_id==='LOC-0003')break;const c=v.choices.find(x=>x.row_id===(v.location.route_id?'RESUME':'TRAVEL'));assert.ok(c);assert.equal((await gw.submit({choice_id:c.choice_id,command_id:'ECO-TRAVEL-'+i})).status,'committed');}
 const lobby=await gw.readView();assert.equal(lobby.location.anchor_id,'LOC-0003');assert.ok(lobby.choices.some(x=>x.row_id==='APPLY_JOB'));assert.ok(!lobby.choices.some(x=>['WORK_SHIFT','BUY_SUPPLY'].includes(x.row_id)));
 const receipts=[];
 for(const row of ['APPLY_JOB','ACCEPT_JOB','WORK_SHIFT','BUY_SUPPLY']){
  const v=await gw.readView(),c=v.choices.find(x=>x.row_id===row);assert.ok(c,row);
  const bytes=store.read();await flow.refresh();flow.select(c.choice_id);assert.equal(store.read(),bytes);
  assert.equal((await flow.continueSelection()).status,'committed');receipts.push((await gw.readFrame()).receipts.at(-1));
 }
 const frame=await gw.readFrame(),w=JSON.parse(store.read()).world,e=w.economy;
 assert.equal(receipts[2].own_effects[0].paid_minor,30);assert.equal(receipts[3].own_effects[0].clean_spent_minor,20);assert.equal(frame.view.own_status.credits.clean_minor,10);
 assert.equal(e.shop.inventory[0].quantity,1);assert.equal(e.worker.accounts.employer.lots[0].amount_minor,70);assert.equal(e.shop.seller.lots[0].amount_minor,20);assert.equal(e.shop.offer.stock,2);
 assert.ok(!frame.view.choices.some(x=>['APPLY_JOB','ACCEPT_JOB','BUY_SUPPLY'].includes(x.row_id)));
 const bytes=store.read(),retry=await gw.submit({choice_id:receipts[3].source_choice_id,command_id:receipts[3].command_id});assert.equal(retry.status,'committed');assert.deepEqual(retry.receipt,receipts[3]);assert.equal(store.read(),bytes);
 const reopened=createM1aDemoGateway(opts);assert.deepEqual(await reopened.readFrame(),frame);
 assert.equal(w.npc_clock.observed_ms,frame.view.now_ms);assert.equal(receipts[3].end_ms-receipts[0].start_ms,75000);
 assert.throws(()=>createM1aDemoGateway({...opts,economyReview:false}));
 // Presentation assertions still require native execution; not part of scoped V8 gateway run.
 const segments=frame.receipts.map(r=>({receipt_bytes:JSON.stringify(r),text:'fallback'}));
 assert.equal(projectB2Exploration(frame.view,segments,'ECO-REVIEW').map.current,'Building lobby');
 assert.deepEqual(receipts.map(r=>resolveNovelPassage({receipt_bytes:JSON.stringify(r),text:'fallback'}).variant_id),['economy.offer.v1','economy.accept.v1','economy.work.v1','economy.purchase.v1']);
});
