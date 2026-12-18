// Native Node test; real B2 gateway and actor data, no mobile APIs.
import test from 'node:test';
import {createPendingActionJournal} from '../mobile/pending_action_journal.mjs';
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

test('durable intent survives session recreation after a failed CAS; initial reopen never submits',async()=>{
 const memory=createAtomicMemoryStore();let fail=false,submits=[],saved=null,ids=0;
 const store={read:()=>memory.read(),compareAndSwap:(a,b)=>{if(fail){fail=false;return false}return memory.compareAndSwap(a,b)}};
 const gateway=createM1aDemoGateway({store,fixture,routeCatalog});
 const pendingStore={read:()=>saved===null?null:JSON.parse(saved),write:s=>{saved=s===null?null:JSON.stringify(s)}};
 const make=()=>createM1aPlayerSession({gateway:{...gateway,submit:async c=>{submits.push({...c});return gateway.submit(c)}},newCommandId:()=> 'DUR-'+(++ids),pendingStore});
 let p=make(),s=await p.refresh();p.select(s.view.choices[0].id);const before=store.read();fail=true;
 assert.equal((await p.continue()).pending,true);assert.equal(store.read(),before);assert.ok(saved);
 p=make();s=await p.refresh();assert.equal(s.pending,true);assert.equal(submits.length,1);assert.equal(store.read(),before);
 s=await p.refresh();assert.equal(s.pending,false);assert.equal(s.view.revision,1);assert.equal(saved,null);assert.equal(ids,1);assert.deepEqual(submits,[submits[0],submits[0]]);
});
test('durable intent recovers committed lost ack on reopen without resend',async()=>{
 let saved=null,submits=0;const {gateway,store}=setup();
 const pendingStore={read:()=>saved===null?null:JSON.parse(saved),write:s=>{saved=s===null?null:JSON.stringify(s)}};
 const make=()=>createM1aPlayerSession({gateway:{...gateway,submit:async c=>{submits++;await gateway.submit(c);throw Error('lost ack')}},newCommandId:()=> 'ACK-DUR',pendingStore});
 let p=make(),s=await p.refresh();p.select(s.view.choices[0].id);assert.equal((await p.continue()).pending,true);assert.ok(saved);
 const committed=store.read();p=make();s=await p.refresh();assert.equal(s.pending,false);assert.equal(s.passages.length,1);assert.equal(saved,null);assert.equal(submits,1);assert.equal(store.read(),committed);
});
test('journal write failure cannot submit a world action',async()=>{
 let fail=true,saved=null,submits=0;const {gateway,store}=setup();
 const pendingStore={read:()=>saved,write:s=>{if(fail)throw Error('disk failure');saved=s}};
 const p=createM1aPlayerSession({gateway:{...gateway,submit:async c=>{submits++;return gateway.submit(c)}},newCommandId:()=> 'DISK-1',pendingStore});
 const s=await p.refresh(),before=store.read();p.select(s.view.choices[0].id);assert.equal((await p.continue()).pending,true);assert.equal(submits,0);assert.equal(store.read(),before);
 fail=false;assert.equal((await p.refresh()).pending,false);assert.equal(submits,1);assert.equal(saved,null);
});
test('journal cleanup failure blocks new actions until explicit recovery clears it',async()=>{
 let failClear=true,saved=null;const {gateway,store}=setup();
 const pendingStore={read:()=>saved,write:s=>{if(s===null&&failClear)throw Error('disk failure');saved=s}};
 const p=createM1aPlayerSession({gateway,newCommandId:()=> 'CLEAN-1',pendingStore});
 let s=await p.refresh();p.select(s.view.choices[0].id);s=await p.continue();assert.equal(s.pending,true);assert.ok(saved);
 const bytes=store.read();p.select(s.view.choices[0].id);await p.continue();assert.equal(store.read(),bytes);
 failClear=false;s=await p.refresh();assert.equal(s.pending,false);assert.equal(saved,null);assert.equal(store.read(),bytes);
});

for(const worldMode of ['legacy','clock'])test('scoped journal + actual gateway: '+worldMode,async()=>{
 const kv=new Map(),storage={getItemSync:k=>kv.get(k)??null,setItemSync:(k,v)=>kv.set(k,v),removeItemSync:k=>kv.delete(k)};
 const identity=worldMode==='legacy'?{name:'godseed-b2-preview-v1.db',appId:0x47535031,seed:'M1A-FIXTURE-v1'}:{name:'godseed-b2-clock-preview-v1.db',appId:0x47535032,seed:'M1A-FIXTURE-clock-v1'};
 const pendingStore=createPendingActionJournal(storage,{worldMode,identity});
 const memory=createAtomicMemoryStore();let fail=false,ids=0,submits=[];
 const store={read:()=>memory.read(),compareAndSwap:(a,b)=>{if(fail){fail=false;return false}return memory.compareAndSwap(a,b)}};
 const gateway=createM1aDemoGateway({store,fixture,routeCatalog,seed:identity.seed,npcClock:worldMode==='clock'});
 const make=()=>createM1aPlayerSession({gateway:{...gateway,submit:async c=>{submits.push({...c});return gateway.submit(c)}},newCommandId:()=> 'J-'+(++ids),pendingStore});
 let p=make(),s=await p.refresh();p.select(s.view.choices.find(c=>c.id.startsWith('WAIT')).id);const initial=store.read();
 fail=true;assert.equal((await p.continue()).pending,true);assert.equal(store.read(),initial);assert.equal(kv.size,1);
 p=make();s=await p.refresh();assert.equal(s.pending,true);assert.equal(submits.length,1);
 s=await p.refresh();assert.equal(s.pending,false);assert.equal(s.view.revision,1);assert.equal(s.passages.length,1);assert.equal(kv.size,0);assert.equal(ids,1);assert.deepEqual(submits,[submits[0],submits[0]]);
});

test('StreetHop executes only current admitted walking choices through the shared world action',async()=>{
 const {session,store}=setup();const initial=await session.refresh(),before=store.read();
 const travel=initial.view.choices.find(c=>c.id.startsWith('TRAVEL-')),wait=initial.view.choices.find(c=>c.id.startsWith('WAIT-'));
 session.select(wait.id);assert.equal(store.read(),before);
 let s=await session.move(wait.id);assert.equal(s.selected,wait.id);assert.equal(store.read(),before);
 s=await session.move('TRAVEL-99');assert.equal(s.selected,wait.id);assert.equal(store.read(),before);
 await Promise.all([session.move(travel.id),session.move(travel.id)]);
 s=session.state();assert.equal(s.view.revision,1);assert.equal(s.map.current,'In transit');assert.equal(s.passages.length,1);assert.equal(s.selected,null);
 const bytes=store.read();await session.move(travel.id);assert.equal(store.read(),bytes);
 s=await session.move(s.view.choices.find(c=>c.id.startsWith('RESUME-')).id);assert.equal(s.view.location,'Upper-floor landing');assert.equal(s.map.current,s.view.location);
 s=await session.move(s.view.choices.find(c=>c.id.startsWith('RETURN-')).id);assert.equal(s.view.location,'In transit');assert.equal(s.view.revision,3);
 s=await session.move(s.view.choices.find(c=>c.id.startsWith('RESUME-')).id);assert.equal(s.view.location,'Apartment B2');assert.equal(s.passages.length,4);
});
test('StreetHop failed CAS retains the same pending command and recovers without duplicate movement',async()=>{
 const memory=createAtomicMemoryStore();let fail=false,attempts=[];
 const store={read:()=>memory.read(),compareAndSwap:(old,next)=>{if(fail){fail=false;return false;}return memory.compareAndSwap(old,next)}};
 const gateway=createM1aDemoGateway({store,fixture,routeCatalog}),session=createM1aPlayerSession({gateway:{...gateway,submit:async c=>{attempts.push({...c});return gateway.submit(c)}},newCommandId:()=> 'SH-'+(attempts.length+1)});
 const initial=await session.refresh(),choice=initial.view.choices.find(c=>c.id.startsWith('TRAVEL-')),before=store.read();
 fail=true;assert.equal((await session.move(choice.id)).pending,true);assert.equal(store.read(),before);
 assert.equal((await session.move(choice.id)).pending,true);assert.equal(attempts.length,1);
 const restored=await session.refresh();assert.equal(restored.pending,false);assert.equal(restored.view.revision,1);assert.equal(restored.passages.length,1);assert.deepEqual(attempts,[attempts[0],attempts[0]]);
 const bytes=store.read();await session.move(choice.id);assert.equal(store.read(),bytes);
});


test('invalid explicit choice clears the previously staged action without a commit',async()=>{
 const {session,store}=setup();const initial=await session.refresh(),before=store.read();
 const wait=initial.view.choices.find(c=>c.id.startsWith('WAIT-'));
 assert.equal(session.select(wait.id).selected,wait.id);
 const invalid=session.select('TRAVEL-999');
 assert.equal(invalid.selected,null);assert.match(invalid.notice,/no longer available/);
 assert.equal(store.read(),before);
 await session.continue();assert.equal(store.read(),before);
 assert.equal(session.state().passages.length,0);
});

test('rejected stale Continue explains invalidation and preserves only actual committed history',async()=>{
 const {session,store,gateway}=setup();const initial=await session.refresh();
 const travel=initial.view.choices.find(c=>c.id.startsWith('TRAVEL-'));
 const wait=initial.view.choices.find(c=>c.id.startsWith('WAIT-'));
 session.select(travel.id);
 const external=await gateway.submit({choice_id:wait.id,command_id:'OTHER-COMMAND'});
 assert.equal(external.status,'committed');const before=store.read();
 const result=await session.continue();
 assert.equal(result.selected,null);assert.match(result.notice,/no longer available/);
 assert.equal(result.view.revision,1);assert.equal(result.view.location,'Apartment B2');
 assert.equal(result.passages.length,1);assert.equal(store.read(),before);
 assert.ok(!result.view.choices.some(c=>c.id===travel.id));
 const next=result.view.choices.find(c=>c.id.startsWith('TRAVEL-'));
 assert.equal(session.select(next.id).selected,next.id);assert.equal(store.read(),before);
 const committed=await session.continue();
 assert.equal(committed.view.revision,2);assert.equal(committed.view.location,'In transit');
 assert.equal(committed.passages.length,2);assert.equal(committed.notice,null);
});


test('refresh preserves a valid staged action and explains invalidation after another commit',async()=>{
 const {session,store,gateway}=setup();const initial=await session.refresh(),before=store.read();
 const travel=initial.view.choices.find(c=>c.id.startsWith('TRAVEL-')),wait=initial.view.choices.find(c=>c.id.startsWith('WAIT-'));
 session.select(travel.id);let s=await session.refresh();
 assert.equal(s.selected,travel.id);assert.equal(s.notice,null);assert.equal(store.read(),before);
 assert.equal((await gateway.submit({choice_id:wait.id,command_id:'EXTERNAL-REFRESH'})).status,'committed');
 const committed=store.read();s=await session.refresh();assert.equal(s.selected,null);
 assert.match(s.notice,/no longer available/);assert.equal(s.view.revision,1);assert.equal(s.passages.length,1);assert.equal(store.read(),committed);
 await session.continue();assert.equal(store.read(),committed);
});
test('StreetHop explains a stale walking choice rejected by the real gateway',async()=>{
 const {session,store,gateway}=setup();const initial=await session.refresh();
 const travel=initial.view.choices.find(c=>c.id.startsWith('TRAVEL-')),wait=initial.view.choices.find(c=>c.id.startsWith('WAIT-'));
 assert.equal((await gateway.submit({choice_id:wait.id,command_id:'EXTERNAL-MOVE'})).status,'committed');
 const committed=store.read();let s=await session.move(travel.id);
 assert.match(s.notice,/walking option is no longer available/);assert.equal(s.selected,null);assert.equal(s.pending,false);
 assert.equal(s.view.revision,1);assert.equal(s.view.location,'Apartment B2');assert.equal(s.passages.length,1);assert.equal(store.read(),committed);
 s=await session.move(s.view.choices.find(c=>c.id.startsWith('TRAVEL-')).id);
 assert.equal(s.view.revision,2);assert.equal(s.view.location,'In transit');assert.equal(s.notice,null);
});
