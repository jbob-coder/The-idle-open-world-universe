// Native review-only cognition integration. Tests exercise choice, not balanced NPC biology.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {createM1aDemoGateway} from './m1a_demo_gateway.mjs';
import {decideM1aNpcIntent} from './m1a_npc_intents.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const make=()=>{const store=createAtomicMemoryStore();const gateway=createM1aDemoGateway({store,fixture,routeCatalog});return {store,gateway}};
const root=store=>JSON.parse(store.read());
test('default programmed NPC chooses maintenance and later personal time from actual work history',async()=>{
 const {store,gateway}=make();let refused=false,firstRefusal=-1;
 for(let i=0;i<350;i++){
   const result=await gateway.submit({choice_id:'WAIT-'+i,command_id:'AUTO-'+i});
   assert.equal(result.status,'committed');
   const n=root(store).world.npc;
   if(n.decisions.length){refused=true;firstRefusal=i;assert.equal(n.decisions[0].outcome,'refused');break}
 }
 assert.ok(refused,'competing goal never selected');
 assert.ok(firstRefusal>=260&&firstRefusal<350);
 const saved=store.read(),n=root(store).world.npc;
 assert.equal(n.allocations.length,firstRefusal);
 assert.equal(n.agreement.earned_minor,Math.floor(firstRefusal*2.5));
 assert.equal(n.agreement.paid_minor,0);
 assert.equal(n.accounts.worker.lots.length,0);
 assert.ok(!JSON.stringify(await gateway.readFrame()).includes('FIX-REST'));
 assert.equal((await gateway.submit({choice_id:'WAIT-'+firstRefusal,command_id:'AUTO-'+firstRefusal})).status,'committed');
 assert.equal(store.read(),saved);
});
test('actor history, not player action count, determines decision and personal-time preference can subside',()=>{
 const {store}=make(),n=root(store).world.npc,t=n.opening_ms;
 assert.equal(decideM1aNpcIntent(n,{start_ms:t,end_ms:t+5000}),'work');
 n.allocations=[{start_ms:t,end_ms:t+1_800_000}];
 assert.equal(decideM1aNpcIntent(n,{start_ms:t+1_800_000,end_ms:t+1_805_000}),'refuse');
 assert.equal(decideM1aNpcIntent(n,{start_ms:t+5_400_000,end_ms:t+5_405_000}),'work');
 // Same elapsed work partitioned differently has the same decision.
 const split=structuredClone(n);split.allocations=[{start_ms:t,end_ms:t+900_000},{start_ms:t+900_000,end_ms:t+1_800_000}];
 assert.equal(decideM1aNpcIntent(split,{start_ms:t+1_800_000,end_ms:t+1_805_000}),'refuse');
});
test('unknown agreement, foreign memory or inactive NPC cannot fabricate work or refusal',()=>{
 const {store}=make(),n=root(store).world.npc,t=n.opening_ms,interval={start_ms:t,end_ms:t+5000};
 for(const patch of [
   {knowledge:[]},
   {knowledge:n.knowledge.map(k=>({...k,recipient_id:'OTHER'}))},
   {history:n.history.filter(h=>h.id!=='FIX-H-AGREE')},
   {condition:{...n.condition,life_status:'deceased'}}
 ])assert.equal(decideM1aNpcIntent({...n,...patch},interval),'idle');
 const invalid={...n,condition:{...n.condition,basic_maintenance_eligible:false}};
 assert.equal(decideM1aNpcIntent(invalid,interval),'idle');
});
test('own cognition cannot see player actions or employer cash; it does not mutate its input',()=>{
 const {store}=make(),n=root(store).world.npc,t=n.opening_ms,interval={start_ms:t,end_ms:t+5000};
 const before=JSON.stringify(n),original=decideM1aNpcIntent(n,interval);
 assert.equal(JSON.stringify(n),before);
 const changed=structuredClone(n);changed.accounts.employer.lots[0].amount_minor=0;
 assert.equal(decideM1aNpcIntent(changed,interval),original);
});
test('an idle NPC advances no wage or refusal while the player waits',async()=>{
 const store=createAtomicMemoryStore();
 const gateway=createM1aDemoGateway({store,fixture,routeCatalog,npcPolicy:()=> 'idle'});
 const before=root(store).world.now_ms;
 assert.equal((await gateway.submit({choice_id:'WAIT-0',command_id:'IDLE-1'})).status,'committed');
 const w=root(store).world;assert.equal(w.now_ms,before+5000);
 assert.equal(w.npc.agreement.earned_minor,0);assert.equal(w.npc.decisions.length,0);
 assert.equal(w.npc.allocations.length,0);
});
