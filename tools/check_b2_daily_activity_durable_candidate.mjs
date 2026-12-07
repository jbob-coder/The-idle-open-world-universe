// Review acceptance on actual controller + Clock gateway + disposable SQLite.
// No new home action, production wiring or save migration.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openDurableWorldStore} from './durable_world_store.mjs';
import {openSegmentedWorldStore} from './world_journal_segments.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createNarrativePlayerFlow} from './narrative_player_flow.mjs';
import {projectB2DailyActivity} from './b2_daily_activity_candidate.mjs';
import {stageB2RestClockCandidate} from './b2_rest_clock_candidate.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const identity={world_id:'M1A-FIX',seed:NPC_CLOCK_FIXTURE_SEED};
const opts={identity,recordFormat:'m1a-demo-gateway-v1',segmentSize:2};
for(const [name,open] of [['durable',openDurableWorldStore],['segmented',openSegmentedWorldStore]])test(name+' actual daily actions, detached rest and lost-ack reopen',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'godseed-daily-life-')),path=join(dir,'world.sqlite');
 let store,gateway,flow,n=0,lose=false,command=null;
 function bind(saved=null){
  gateway=createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:identity.seed});
  flow=createNarrativePlayerFlow({gateway:{...gateway,submit:async c=>{
   command={...c};const r=await gateway.submit(c);
   if(lose){lose=false;throw Error('simulated lost acknowledgement');}return r;
  }},newCommandId:()=> 'DAY-'+(++n),saved});
 }
 function projection(){
  const s=flow.state(),before=store.read(),p=projectB2DailyActivity(s.view,s.segments);
  assert.ok(p);assert.equal(store.read(),before);return p;
 }
 async function act(row){
  const before=store.read(),s=flow.state(),c=s.view.choices.find(x=>x.row_id===row);assert.ok(c,row);
  flow.select(c.choice_id);assert.equal(store.read(),before);
  assert.equal((await flow.continueSelection()).status,'committed');await flow.refresh();return projection();
 }
 async function reopen(saved=null){
  const before=store.read();store.close();store=open(path,opts);bind(saved);await flow.refresh();assert.equal(store.read(),before);return projection();
 }
 try{
  store=open(path,{...opts,mode:'create'});bind();await flow.refresh();
  assert.equal(projection().total.recorded_ms,0);
  const initial=store.read(),w=JSON.parse(initial).world;
  const rest=stageB2RestClockCandidate(w,{world_id:w.world_id,epoch_id:w.epoch_id,actor_id:w.player.actor_id,expected_revision:w.revision,
   start_ms:w.now_ms,planned_end_ms:w.now_ms+60000,resolved_end_ms:w.now_ms+60000});
  assert.equal(store.read(),initial);
  const first=await act('WAIT_MINUTE'),after=JSON.parse(store.read()).world;
  assert.deepEqual(rest.npc,after.npc);assert.deepEqual(rest.npc_clock,after.npc_clock);
  assert.equal(first.total.wait_ms,60000);assert.equal(Object.hasOwn(first.total,'rest_ms'),false);
  assert.equal((await act('TRAIN_BALANCE')).total.practice_ms,60000);
  const choice=flow.state().view.choices.find(c=>c.row_id==='WAIT_MINUTE');
  assert.ok(choice);flow.select(choice.choice_id);lose=true;
  assert.equal((await flow.continueSelection()).status,'uncertain');
  const pending=flow.snapshot();assert.ok(pending.pending);const original=command;
  const committed=store.read();assert.equal(JSON.parse(committed).revision,3);
  const recovered=await reopen(pending);assert.equal(flow.state().pending,null);
  assert.equal(recovered.total.wait_ms,120000);assert.equal(recovered.total.practice_ms,60000);
  assert.equal((await gateway.submit(original)).status,'committed');assert.equal(store.read(),committed);
  assert.deepEqual(projection(),recovered);
  for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK','GREET','WAIT'])await act(row);
  const end=projection(),bytes=store.read();
  assert.deepEqual(end.total,{movement_ms:15000,wait_ms:125000,practice_ms:60000,social_ms:5000,observation_ms:5000,recorded_ms:210000});
  assert.equal(end.today.recorded_ms,210000);assert.equal(end.recent_days.reduce((s,d)=>s+d.recorded_ms,0),210000);
  assert.equal(flow.state().segments.length,11);assert.equal(flow.state().view.location.anchor_id,'LOC-0003');
  assert.doesNotMatch(JSON.stringify(end),/FIX-W|earned_minor|npc_clock|receipt_bytes/);
  assert.deepEqual(await reopen(),end);assert.equal(store.read(),bytes);
  assert.equal((await gateway.submit({choice_id:'WAIT-0',command_id:'STALE-DAY'})).status,'rejected');
  assert.equal(store.read(),bytes);assert.deepEqual(projection(),end);
 }finally{store?.close();rmSync(dir,{recursive:true,force:true});}
});
