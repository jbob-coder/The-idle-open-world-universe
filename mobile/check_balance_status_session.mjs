import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aPlayerSession} from '../tools/m1a_player_session.mjs';
import {createM1aDemoGateway} from '../tools/m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from '../tools/world_persistence_reference.mjs';
import {projectApprovedStatus} from './approved_status_model.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
test('actual Clock gameplay: receipt-backed Balance evidence and nonmutating Status inspection',async()=>{
 const store=createAtomicMemoryStore(),gateway=createM1aDemoGateway({store,fixture,routeCatalog,seed:'M1A-FIXTURE-clock-v1',npcClock:true});
 let n=0;const make=()=>createM1aPlayerSession({gateway,newCommandId:()=> 'STATUS-BAL-'+(++n),clockObjectives:true});
 let session=make(),s=await session.refresh();
 const inspect=()=>{const before=store.read(),d=projectApprovedStatus(s.view,null,{busy:s.busy,pending:s.pending});assert.equal(store.read(),before);assert.equal(d.attributes.find(a=>a.id==='balance').value,null);assert.equal(d.attributes.find(a=>a.id==='balance').training,null);assert.equal(d.availablePoints,null);return d.balanceEvidence;};
 assert.equal(inspect().sessions,0);
 for(let i=1;i<=3;i++){
  const choice=s.view.choices.find(c=>c.id.startsWith('TRAIN_BALANCE-'));assert.ok(choice);
  const before=store.read();s=session.select(choice.id);assert.equal(store.read(),before);
  assert.equal(inspect().sessions,i-1);
  s=await session.continue();assert.equal(s.pending,false);assert.equal(inspect().sessions,i);
 }
 const choice=s.view.choices.find(c=>c.id.startsWith('TRAIN_CONTROL-'));assert.ok(choice);
 session.select(choice.id);s=await session.continue();assert.equal(inspect().sessions,4);assert.equal(inspect().controlSessions,1);assert.equal(inspect().totalMs,240000);
 const before=store.read();session=make();s=await session.refresh();assert.equal(inspect().sessions,4);assert.equal(store.read(),before);
});
test('actual Clock gameplay: lost acknowledgement hides uncertain history until recovery',async()=>{
 const store=createAtomicMemoryStore(),real=createM1aDemoGateway({store,fixture,routeCatalog,seed:'M1A-FIXTURE-clock-v1',npcClock:true});
 const gateway={...real,submit:async c=>{await real.submit(c);throw Error('lost acknowledgement');}};
 const session=createM1aPlayerSession({gateway,newCommandId:()=> 'STATUS-BAL-ACK',clockObjectives:true});
 let s=await session.refresh();session.select(s.view.choices.find(c=>c.id.startsWith('TRAIN_BALANCE-')).id);
 s=await session.continue();assert.equal(s.pending,true);
 assert.equal(projectApprovedStatus(s.view,null,{pending:s.pending}).balanceEvidence,null);
 s=await session.refresh();assert.equal(s.pending,false);assert.equal(projectApprovedStatus(s.view,null).balanceEvidence.sessions,1);
});
