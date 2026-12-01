import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {resolveNovelPassage,novelPassage} from '../mobile/b2_novel.mjs';
import {MINUTE_WAIT_ROW,MINUTE_WAIT_MS,canWaitMinute,validMinuteWaitReceipt} from './b2_wait.mjs';
import {projectB2Exploration} from './b2_chronicle.mjs';
const scope={world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P'};
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const setup=(store=createAtomicMemoryStore(),clock=true)=>({store,gateway:createM1aDemoGateway({store,fixture,routeCatalog,...(clock?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{})})});
const state=store=>JSON.parse(store.read()).world;
async function act(g,row,id){const v=await g.readView(),choice=v.choices.find(c=>c.row_id===row);assert.ok(choice);const r=await g.submit({choice_id:choice.choice_id,command_id:id});assert.equal(r.status,'committed');return r;}
test('minute wait is admitted only while stationary in B2 in NPC-clock mode',()=>{
 assert.equal(canWaitMinute({location_id:'LOC-0001',transit:null},true),true);
 for(const p of [null,{location_id:'LOC-0002',transit:null},{location_id:'LOC-0001',transit:{}},{location_id:'LOC-0001'}])assert.equal(canWaitMinute(p,true),false);
 assert.equal(canWaitMinute({location_id:'LOC-0001',transit:null},false),false);
});
test('minute wait projection is wait time, not movement or practice, and prose is deterministic',()=>{
 const r={...scope,content_version:'m1a-demo-v1',source_row_id:MINUTE_WAIT_ROW,source_choice_id:MINUTE_WAIT_ROW+'-0',receipt_id:'R-1',start_ms:0,end_ms:MINUTE_WAIT_MS,outcome:'completed',own_effects:[],activity_view:null,visible_counterparty_response:null,observed_facts:[],resulting_public_head:{actor_visible_revision:1}};
 const segment={receipt_bytes:JSON.stringify(r),text:'fallback'},view={...scope,actor_visible_revision:1,now_ms:MINUTE_WAIT_MS,location:{anchor_id:'LOC-0001',label:'Apartment B2'},choices:[]};
 const p=projectB2Exploration(view,[segment]);assert.equal(p.activity.wait_ms,60000);assert.equal(p.activity.elapsed_ms,60000);assert.equal(p.activity.balance_sessions,0);assert.equal(p.activity.walked_mm,0);assert.equal(p.activity.other_ms,0);
 assert.equal(resolveNovelPassage(segment).variant_id,'wait.minute.v1');
 for(const patch of [{end_ms:59999},{outcome:'refused'},{activity_view:{}},{own_effects:[{kind:'reward'}]},{visible_counterparty_response:{text:'invented'}}]){
  const bad={...r,...patch};assert.equal(validMinuteWaitReceipt(bad),false);
  assert.equal(projectB2Exploration(view,[{receipt_bytes:JSON.stringify(bad)}]),null);
  assert.equal(resolveNovelPassage({...segment,receipt_bytes:JSON.stringify(bad)}).variant_id,null);
 }
});
test('actual minute wait advances same NPC timeline as twelve waits; select and reopen are read only',async()=>{
 const a=setup(),b=setup(),p=createM1aPlayerSession({gateway:a.gateway,newCommandId:()=> 'MINUTE',renderPassage:novelPassage});
 let s=await p.refresh();const before=a.store.read(),start=state(a.store).now_ms;
 const id=s.view.choices.find(c=>c.id===MINUTE_WAIT_ROW+'-0').id;
 p.select(id);assert.equal(a.store.read(),before);assert.equal(p.state().view.activity.wait_ms,0);
 s=await p.continue();assert.equal(s.view.activity.wait_ms,60000);assert.equal(s.view.activity.balance_sessions,0);assert.match(s.passages.at(-1).text,/full minute/);
 for(let i=0;i<12;i++)await act(b.gateway,'WAIT','SHORT-'+i);
 const x=state(a.store),y=state(b.store);assert.equal(x.now_ms,start+60000);assert.equal(x.now_ms,y.now_ms);assert.deepEqual(x.npc,y.npc);assert.deepEqual(x.npc_clock,y.npc_clock);assert.deepEqual(x.player,y.player);
 const bytes=a.store.read(),again=setup(a.store).gateway;
 assert.equal((await again.submit({choice_id:id,command_id:'MINUTE'})).status,'committed');assert.equal(a.store.read(),bytes);
 const reopened=await createM1aPlayerSession({gateway:again,newCommandId:()=> 'REOPEN',renderPassage:novelPassage}).refresh();assert.deepEqual(reopened.view.activity,s.view.activity);assert.deepEqual(reopened.passages,s.passages);assert.equal(a.store.read(),bytes);
 const forged=JSON.parse(bytes);forged.receipts[0].receipt.start_ms+=1;
 assert.throws(()=>setup({read:()=>canonicalWorldJson(forged),compareAndSwap:()=>assert.fail('must not write')}));
});
test('actual legacy, transit and landing reject minute wait without changing saved bytes',async()=>{
 const legacy=setup(undefined,false),a=setup();
 for(const g of [legacy.gateway]){const v=await g.readView();assert.ok(!v.choices.some(c=>c.row_id===MINUTE_WAIT_ROW));const before=legacy.store.read();assert.deepEqual(await g.submit({choice_id:MINUTE_WAIT_ROW+'-0',command_id:'LEGACY'}),{status:'rejected'});assert.equal(legacy.store.read(),before);}
 for(const [i,row] of ['TRAVEL','RESUME'].entries()){
  await act(a.gateway,row,'MOVE-'+i);const v=await a.gateway.readView(),before=a.store.read();assert.ok(!v.choices.some(c=>c.row_id===MINUTE_WAIT_ROW));assert.deepEqual(await a.gateway.submit({choice_id:MINUTE_WAIT_ROW+'-'+v.actor_visible_revision,command_id:'BAD-'+i}),{status:'rejected'});assert.equal(a.store.read(),before);
 }
});
