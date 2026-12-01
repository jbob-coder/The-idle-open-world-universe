// Native Node test; real B2 gateway and actor data, no mobile APIs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {createM1aDemoGateway} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
function setup(wrap=g=>g){
  const store=createAtomicMemoryStore(),gateway=createM1aDemoGateway({store,fixture,routeCatalog});
  let n=0;
  const make=()=>createM1aPlayerSession({gateway:wrap(gateway),newCommandId:()=> 'UI-'+(++n)});
  return {store,gateway,make,session:make()};
}
test('read, select and cancel are nonmutating; Continue uses actual world',async()=>{
  const {store,session}=setup(),before=store.read();
  const initial=await session.refresh();assert.equal(initial.view.location,'Apartment B2');
  session.select(initial.view.choices[0].id);session.cancel();assert.equal(store.read(),before);
  session.select(initial.view.choices[0].id);
  const r=await session.continue();assert.equal(r.view.revision,1);assert.equal(r.passages.length,1);
  assert.match(r.passages[0].text,/3000 millimeters/);
  assert.ok(!JSON.stringify(r).includes('earned_minor'));
});
test('rapid double Continue does not duplicate effects',async()=>{
  const {session,store}=setup();const s=await session.refresh();session.select(s.view.choices[0].id);
  await Promise.all([session.continue(),session.continue()]);
  assert.equal(JSON.parse(store.read()).revision,1);
  assert.equal(session.state().passages.length,1);
});
test('lost acknowledgement recovers the exact pending receipt before refresh',async()=>{
  let submits=0;const {session,store}=setup(g=>({...g,submit:async c=>{submits++;await g.submit(c);throw Error('lost ack');}}));
  const s=await session.refresh();session.select(s.view.choices[0].id);
  const pending=await session.continue();assert.equal(pending.pending,true);
  await session.continue();assert.equal(submits,1);
  const r=await session.refresh();assert.equal(r.pending,false);assert.equal(r.passages.length,1);
  assert.equal(JSON.parse(store.read()).revision,1);
});
test('new presentation session restores committed history without new action',async()=>{
  const {session,make,store}=setup();let s=await session.refresh();
  session.select(s.view.choices.find(c=>c.id.startsWith('WAIT')).id);s=await session.continue();
  const before=store.read(),r=await make().refresh();assert.deepEqual(r.passages,s.passages);
  assert.equal(store.read(),before);
});
test('failed postcommit refresh never re-enables stale choice',async()=>{
  let reads=0;const {session,store}=setup(g=>({...g,readFrame:async()=>{if(++reads===2)throw Error('read failure');return g.readFrame();}}));
  const s=await session.refresh();session.select(s.view.choices[0].id);
  const r=await session.continue();assert.equal(r.view,null);assert.equal(r.passages.length,1);
  await session.continue();assert.equal(JSON.parse(store.read()).revision,1);
  const restored=await session.refresh();assert.equal(restored.view.revision,1);
});

test('player can switch options without predicted duration or advancing time until Continue',async()=>{
  const {session,store}=setup(),before=store.read();
  const s=await session.refresh(),wait=s.view.choices.find(c=>c.id.startsWith('WAIT'));
  const travel=s.view.choices.find(c=>c.id.startsWith('TRAVEL'));
  assert.equal(wait.label,'Wait here');
  assert.ok(!s.view.choices.some(c=>/seconds|minutes|hours/i.test(c.label)));
  session.select(travel.id);const selected=session.select(wait.id);
  assert.equal(selected.selected,wait.id);assert.equal(store.read(),before);
  const r=await session.continue();const prior=JSON.parse(before),after=JSON.parse(store.read());
  assert.equal(r.view.revision,1);assert.equal(after.world.now_ms-prior.world.now_ms,5000);
  assert.equal(r.selected,null);assert.equal(r.passages.length,1);
});

test('session forwards validated player-owned status and rejects unapproved fields',async()=>{
 const own={display_name:'Ada',health:{current:0,max:100},credits:{clean_minor:125,dirty_minor:0},alignment:'Undefined',background:'family'};
 const {session,store}=setup(g=>({...g,readFrame:async()=>{const f=await g.readFrame();return {...f,view:{...f.view,own_status:own}}}}));
 const before=store.read(),s=await session.refresh();assert.deepEqual(s.view.ownStatus,own);assert.equal(store.read(),before);
 s.view.ownStatus.health.current=99;assert.equal(session.state().view.ownStatus.health.current,0);
 const bad=setup(g=>({...g,readFrame:async()=>{const f=await g.readFrame();return {...f,view:{...f.view,own_status:{...own,private_npc_balance:100}}}}}));
 const r=await bad.session.refresh();assert.equal(r.view,null);assert.ok(r.notice);
});

test('explicit recovery retries a failed CAS once with the same command and no duplicate effects',async()=>{
  const memory=createAtomicMemoryStore();let fail=false,attempts=[];
  const store={read:()=>memory.read(),compareAndSwap:(old,next)=>{if(fail){fail=false;return false}return memory.compareAndSwap(old,next)}};
  const gateway=createM1aDemoGateway({store,fixture,routeCatalog});
  const session=createM1aPlayerSession({gateway:{...gateway,submit:async c=>{attempts.push({...c});return gateway.submit(c)}},newCommandId:()=> 'REC-'+(attempts.length+1)});
  const s=await session.refresh(),before=store.read();session.select(s.view.choices[0].id);
  fail=true;assert.equal((await session.continue()).pending,true);assert.equal(store.read(),before);
  const recovered=await session.refresh();assert.equal(recovered.pending,false);
  assert.equal(recovered.passages.length,1);assert.equal(JSON.parse(store.read()).revision,1);
  assert.deepEqual(attempts,[attempts[0],attempts[0]]);
  const committed=store.read();await session.refresh();assert.equal(store.read(),committed);assert.equal(attempts.length,2);
});
test('explicit recovery does not resend into a changed actor epoch',async()=>{
  let submissions=0,epoch='E1';
  const {session,store}=setup(g=>({...g,submit:async()=>{submissions++;return {status:'pending'}},
    reconcile:async()=>({status:'pending'}),readFrame:async()=>{const f=await g.readFrame();return {...f,view:{...f.view,epoch_id:epoch,choices:f.view.choices.map(c=>({...c,epoch_id:epoch}))}}}}));
  const s=await session.refresh(),before=store.read();session.select(s.view.choices[0].id);await session.continue();
  epoch='E2';const r=await session.refresh();assert.equal(r.pending,false);assert.equal(submissions,1);assert.equal(store.read(),before);
});
test('persistent CAS failure requires another explicit recovery, never a retry loop',async()=>{
  const memory=createAtomicMemoryStore();let fail=false,attempts=0;
  const store={read:()=>memory.read(),compareAndSwap:(old,next)=>fail?false:memory.compareAndSwap(old,next)};
  const gateway=createM1aDemoGateway({store,fixture,routeCatalog});
  const session=createM1aPlayerSession({gateway:{...gateway,submit:async c=>{attempts++;return gateway.submit(c)}},newCommandId:()=> 'ONLY-ONE'});
  const s=await session.refresh(),before=store.read();session.select(s.view.choices[0].id);fail=true;
  await session.continue();assert.equal((await session.refresh()).pending,true);assert.equal(attempts,2);assert.equal(store.read(),before);
  fail=false;assert.equal((await session.refresh()).pending,false);assert.equal(attempts,3);assert.equal(JSON.parse(store.read()).revision,1);
});
