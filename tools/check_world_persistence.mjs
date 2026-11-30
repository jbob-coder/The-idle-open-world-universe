// Run from repository root: node tools/check_world_persistence.mjs
import {canonicalWorldJson,createAtomicMemoryStore,createWorldPersistenceReference} from './world_persistence_reference.mjs';
import {createExecutionReference} from './npc_execution_reference.mjs';
import {createWorldSchedulerReference} from './world_scheduler_reference.mjs';
function runPersistenceTests(makeStore,makePersistence,createExecutor,createScheduler){
 const actor=(actor_id)=>({actor_id,revision:4,knowledge_revision:0,resources:100,life_status:"active"});
 const initial=()=>({world_id:"fixture",now:10,actors:[actor("P"),actor("A"),actor("B")]});
 const offer=(actor_id="P",now=10,revision=4,duration=10)=>({world_id:"fixture",actor_id,actor_revision:revision,knowledge_revision:0,opportunity_id:"work",action_id:"work",kind:"action",valid_until:now,feasible:true,exclusive_target:null,credit_cap:100,phases:[{kind:"execution",duration,cost:1,interruptible:true,credit_per_tick:1}]});
 const intent=(actor_id="P",now=10,revision=4)=>({world_id:"fixture",actor_id,actor_revision:revision,knowledge_revision:0,decision_tick:now,kind:"intent",opportunity_id:"work",action_id:"work",disposition:"action"});
 const review=c=>({offer:offer(c.actor_id,c.now,c.actor_revision,2),intent:intent(c.actor_id,c.now,c.actor_revision),attempt_id:c.actor_id+"_"+c.now});
 const make=(store=makeStore(),version="fixture-v1",cb=review)=>makePersistence(store,createExecutor,createScheduler,cb,version);
 const fresh=()=>{const store=makeStore(),p=make(store);p.initialize(initial(),"P","fixed-fixture-seed");return {store,p}};
 const pub=()=>({kind:"publish",offer:offer()}),sub=()=>({kind:"submit",submission:{kind:"start",submission_id:"s1",horizon:20,attempt_id:"p1",intent:intent()}}),run=(budget=100)=>({kind:"run",budget});
 const schedule=(id,tick,extra={})=>({kind:"schedule",event:{id,tick,world_id:"fixture",kind:"world",player_observed:false,requires_decision:false,...extra}});
 const commit=(p,cmd,id)=>{const r=p.recover().revision;return p.commit(id??"tx"+(r+1),r,cmd)};
 const start=p=>{commit(p,pub());commit(p,sub())};
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),assert=v=>{if(!v)throw Error("assertion failed")},throws=f=>{let c=false;try{f()}catch{c=true}assert(c)};
 const tests=[],test=(name,f)=>{try{f();tests.push({name,pass:true})}catch(e){tests.push({name,pass:false,error:String(e)})}};
 test("explicit initialization creates one world",()=>{const {p}=fresh();const a=p.recover();assert(a.world_id==="fixture"&&a.seed==="fixed-fixture-seed"&&a.revision===0&&a.checkpoint.executor.now===10)});
 test("missing storage recovery fails closed",()=>throws(()=>make().recover()));
 test("existing storage cannot reinitialize with new seed",()=>{const {p,store}=fresh(),before=store.read();throws(()=>p.initialize(initial(),"P","new"));assert(store.read()===before)});
 test("recovery does not advance time or revision",()=>{const {p,store}=fresh();start(p);const b=store.read();assert(eq(p.recover(),p.recover())&&store.read()===b)});
 test("published offer survives reconstruction",()=>{const {store,p}=fresh();commit(p,pub());const q=make(store);commit(q,sub());assert(q.recover().checkpoint.executor.active.length===1)});
 test("pending player action survives new service",()=>{const {store,p}=fresh();start(p);const q=make(store);assert(q.recover().checkpoint.scheduler.session.attempt_id==="p1");commit(q,run());assert(q.recover().checkpoint.executor.outcomes[0].credited_units===10)});
 test("standalone paired private checkpoint restores and continues without writes",()=>{const {store,p}=fresh(),original=store.read(),c=p.exportPrivateCheckpoint();if(!(c.format==="world-private-checkpoint-v2"&&c.runtime.executor.format==="execution-checkpoint-v1"&&c.runtime.scheduler.format==="scheduler-checkpoint-v1"))throw Error("formats");const r=p.verifyCheckpointContinuation(c,[pub()]);if(!(store.read()===original&&r.base_revision===0&&r.verified_commands===1))throw Error("initial");commit(p,pub());if(!(eq(r.checkpoint,p.recover().checkpoint)&&eq(r.private_state,p.exportPrivateCheckpoint().runtime)))throw Error("continuation");const q=make(store);if(!eq(q.verifyCheckpointContinuation(q.exportPrivateCheckpoint()).checkpoint,p.recover().checkpoint))throw Error("reopen")});
 test("standalone private restore rejects tampering and stale revision without writes",()=>{const {store,p}=fresh(),c=p.exportPrivateCheckpoint(),before=store.read();const altered=JSON.parse(JSON.stringify(c));altered.runtime.executor.state.now=99;throws(()=>p.verifyCheckpointContinuation(altered));assert(store.read()===before);commit(p,pub());const after=store.read();throws(()=>p.verifyCheckpointContinuation(c));assert(store.read()===after)});
 test("standalone private restore follows every pause and resume boundary",()=>{
  const {store,p}=fresh();
  const commands=[schedule("pause",14,{player_observed:true,requires_decision:true}),pub(),sub(),run(),
   {kind:"submit",submission:{kind:"resume",submission_id:"s2",horizon:20,attempt_id:"p1"}},run()];
  for(const command of commands){
   const before=store.read(),checkpoint=p.exportPrivateCheckpoint();
   const direct=p.verifyCheckpointContinuation(checkpoint,[command]);
   assert(store.read()===before);
   commit(p,command);
   assert(eq(direct.checkpoint,p.recover().checkpoint));
   assert(eq(direct.private_state,p.exportPrivateCheckpoint().runtime));
  }
  const reopened=make(store),before=store.read();
  assert(reopened.verifyCheckpointContinuation(reopened.exportPrivateCheckpoint()).checkpoint.executor.outcomes[0].credited_units===10);
  assert(store.read()===before);
 });
 test("standalone private format cannot be relabeled as integrated or unknown",()=>{
  const {store,p}=fresh(),before=store.read();
  for(const format of ["world-private-checkpoint-v1","world-private-checkpoint-v3"]){
   const c=p.exportPrivateCheckpoint();c.format=format;
   throws(()=>p.verifyCheckpointContinuation(c));assert(store.read()===before);
  }
 });
 test("committed command increments revision once",()=>{const {p}=fresh();assert(commit(p,pub()).revision===1&&p.recover().revision===1)});
 test("stale writer rejected",()=>{const {p,store}=fresh();commit(p,pub());const before=store.read();throws(()=>p.commit("stale",0,schedule("e",12)));assert(store.read()===before)});
 test("exact transaction retry idempotent after later commands",()=>{const {p,store}=fresh();start(p);const before=store.read();const r=p.commit("tx1",0,pub());assert(r.replayed&&r.transaction_revision===1&&r.revision===2&&store.read()===before)});
 test("same ID different command rejected",()=>{const {p,store}=fresh();commit(p,pub());const before=store.read();throws(()=>p.commit("tx1",0,sub()));assert(store.read()===before)});
 test("same ID wrong original revision rejected",()=>{const {p}=fresh();commit(p,pub());throws(()=>p.commit("tx1",1,pub()))});
 test("invalid action command leaves bytes unchanged",()=>{const {p,store}=fresh(),before=store.read();throws(()=>commit(p,sub()));assert(store.read()===before)});
 test("unsupported command cannot replace seed",()=>{const {p,store}=fresh(),before=store.read();throws(()=>commit(p,{kind:"reseed",seed:"other"}));assert(store.read()===before)});
 test("duplicate gameplay submission cannot be replayed under new transaction",()=>{const {p,store}=fresh();start(p);const before=store.read();throws(()=>commit(p,sub()));assert(store.read()===before)});
 test("crash before atomic commit leaves original world intact",()=>{const {p,store}=fresh();start(p);const before=store.read();const crash={read:store.read,compareAndSwap:()=>{throw Error("before write")}};throws(()=>commit(make(crash),run()));assert(store.read()===before&&make(store).recover().checkpoint.executor.now===10)});
 test("lost acknowledgment after commit recovers committed outcome",()=>{const {p,store}=fresh();start(p);const crash={read:store.read,compareAndSwap:(a,b)=>{store.compareAndSwap(a,b);throw Error("lost acknowledgment")}};throws(()=>commit(make(crash),run()));const q=make(store),r=q.recover();assert(r.revision===3&&r.checkpoint.executor.outcomes.length===1);assert(q.commit("tx3",2,run()).replayed&&q.recover().checkpoint.executor.outcomes.length===1)});
 test("compare and swap conflict preserves competing writer",()=>{const {p,store}=fresh();const winner=make(store),race={read:store.read,compareAndSwap:(a,b)=>{winner.commit("winner",0,schedule("e",12));return store.compareAndSwap(a,b)}};throws(()=>make(race).commit("loser",0,pub()));assert(p.recover().revision===1&&p.recover().checkpoint.scheduler.queue[0].id==="e")});
 test("interrupted work and spent costs persist",()=>{const {p,store}=fresh();commit(p,schedule("stop",13,{kind:"interrupt",actor_id:"P",attempt_id:"p1",outcome:"interrupted",player_observed:true,requires_decision:true}));start(p);commit(p,run());const r=make(store).recover().checkpoint;assert(r.executor.now===13&&r.executor.outcomes[0].credited_units===3&&r.executor.actors.find(a=>a.actor_id==="P").resources===99&&r.scheduler.view.status==="player_decision")});
 test("budget suspension restores queue and session",()=>{const {p,store}=fresh();commit(p,schedule("a",10));commit(p,schedule("b",10));start(p);commit(p,run(1));const q=make(store),r=q.recover().checkpoint;assert(r.scheduler.queue[0].id==="b"&&r.scheduler.session!==null&&r.executor.now===10);commit(q,run());assert(q.recover().checkpoint.executor.now===20)});
 test("paused player action resumes only by new submission",()=>{const {p,store}=fresh();commit(p,schedule("e",14,{player_observed:true,requires_decision:true}));start(p);commit(p,run());const q=make(store);commit(q,run());assert(q.recover().checkpoint.executor.now===14);commit(q,{kind:"submit",submission:{kind:"resume",submission_id:"s2",horizon:20,attempt_id:"p1"}});commit(q,run());assert(q.recover().checkpoint.executor.outcomes[0].credited_units===10)});
 test("uninterrupted and reopened command sequences equivalent",()=>{const a=fresh(),b=fresh();const cmds=[schedule("r",10,{kind:"review",actor_id:"A",interval:2}),schedule("e",13),pub(),sub(),run(3),run(100)];for(const cmd of cmds){commit(a.p,cmd);commit(make(b.store),cmd)}assert(a.store.read()===b.store.read()&&eq(a.p.recover(),make(b.store).recover()))});
 test("recurring NPC history restored without duplicate outcomes",()=>{const {p,store}=fresh();commit(p,schedule("r",10,{kind:"review",actor_id:"A",interval:2}));start(p);commit(p,run());const r=make(store).recover().checkpoint;assert(r.executor.outcomes.filter(x=>x.actor_id==="A").length===5&&new Set(r.executor.outcomes.map(x=>x.attempt_id)).size===r.executor.outcomes.length)});
 test("incompatible adapter version rejects recovery",()=>{const {store}=fresh();throws(()=>make(store,"fixture-v2").recover())});
 test("different deterministic adapter output detected",()=>{const {p,store}=fresh();commit(p,schedule("r",10,{kind:"review",actor_id:"A",interval:2}));start(p);commit(p,run());throws(()=>make(store,"fixture-v1",()=>null).recover())});
 const damaged=(store,mutate)=>{const root=JSON.parse(store.read());mutate(root);return {read:()=>canonicalWorldJson(root),compareAndSwap:()=>{throw Error("must not write")}}};
 test("checkpoint corruption detected",()=>{const {store}=fresh();throws(()=>make(damaged(store,r=>r.checkpoint.executor.now=99)).recover())});
 test("missing journal revision detected",()=>{const {p,store}=fresh();commit(p,pub());throws(()=>make(damaged(store,r=>r.journal[0].revision=2)).recover())});
 test("duplicate transaction ID corruption detected",()=>{const {p,store}=fresh();start(p);throws(()=>make(damaged(store,r=>r.journal[1].transaction_id=r.journal[0].transaction_id)).recover())});
 test("foreign world root detected",()=>{const {store}=fresh();throws(()=>make(damaged(store,r=>r.world_id="other")).recover())});
 test("invalid JSON fails closed without reinitialization",()=>{const bad={read:()=>"{broken",compareAndSwap:()=>{throw Error("must not write")}};const q=make(bad);throws(()=>q.recover());throws(()=>q.initialize(initial(),"P","new"))});
 test("noncanonical bytes rejected",()=>{const {store}=fresh();throws(()=>make({read:()=>store.read()+" ",compareAndSwap:()=>false}).recover())});
 test("returned checkpoint mutation cannot alter stored bytes",()=>{const {p,store}=fresh(),b=store.read();p.recover().checkpoint.executor.actors[0].resources=999;assert(store.read()===b&&p.recover().checkpoint.executor.actors[0].resources===100)});
 test("command property ordering does not break idempotency",()=>{const {p}=fresh();const cmd=pub();commit(p,cmd);assert(p.commit("tx1",0,{offer:cmd.offer,kind:"publish"}).replayed)});
 test("scheduler fault rolls back staged command",()=>{const store=makeStore(),p=make(store,"fixture-v1",()=>{throw Error("bad review")});p.initialize(initial(),"P","fixed-fixture-seed");commit(p,schedule("r",12,{kind:"review",actor_id:"A",interval:2}));start(p);const before=store.read();throws(()=>commit(p,run()));assert(store.read()===before&&p.recover().checkpoint.executor.now===10)});
 test("unsafe non-JSON command rejected",()=>{const {p,store}=fresh(),before=store.read();throws(()=>commit(p,{kind:"run",budget:Infinity}));assert(store.read()===before)});
 test("memory store compare-and-swap rejects stale bytes",()=>{const s=makeStore();assert(s.compareAndSwap(null,"one")&&!s.compareAndSwap(null,"two")&&s.read()==="one")});

 test("expected world and seed binding permits correct recovery",()=>{const {store}=fresh();const q=makePersistence(store,createExecutor,createScheduler,review,"fixture-v1",{world_id:"fixture",seed:"fixed-fixture-seed"});assert(q.recover().world_id==="fixture")});
 test("coherent wrong seed rejected with trusted identity binding",()=>{const {store}=fresh();const wrong=damaged(store,r=>r.seed="different");const q=makePersistence(wrong,createExecutor,createScheduler,review,"fixture-v1",{world_id:"fixture",seed:"fixed-fixture-seed"});throws(()=>q.recover())});
 test("trusted expected identity rejects inconsistent initialization",()=>{const store=makeStore(),q=makePersistence(store,createExecutor,createScheduler,review,"fixture-v1",{world_id:"fixture",seed:"fixed-fixture-seed"});throws(()=>q.initialize(initial(),"P","other"));assert(store.read()===null)});
 test("expected identity is detached from caller mutation",()=>{const {store}=fresh(),identity={world_id:"fixture",seed:"fixed-fixture-seed"},q=makePersistence(store,createExecutor,createScheduler,review,"fixture-v1",identity);identity.seed="other";assert(q.recover().seed==="fixed-fixture-seed")});
 test("truncated journal rejected when revision unchanged",()=>{const {p,store}=fresh();start(p);throws(()=>make(damaged(store,r=>r.journal.pop())).recover())});
 test("unknown journal command rejected on recovery",()=>{const {p,store}=fresh();commit(p,pub());throws(()=>make(damaged(store,r=>r.journal[0].command.kind="unknown")).recover())});
 test("unprocessed queue state mismatch rejected",()=>{const {p,store}=fresh();commit(p,schedule("e",12));throws(()=>make(damaged(store,r=>r.checkpoint.scheduler.queue=[])).recover())});
 test("outcome credit corruption rejected by replay",()=>{const {p,store}=fresh();start(p);commit(p,run());throws(()=>make(damaged(store,r=>r.checkpoint.executor.outcomes[0].credited_units=99)).recover())});
 test("initialization lost acknowledgment does not allow second world",()=>{const store=makeStore(),crash={read:store.read,compareAndSwap:(a,b)=>{store.compareAndSwap(a,b);throw Error("lost ack")}};throws(()=>make(crash).initialize(initial(),"P","fixed-fixture-seed"));const q=make(store);assert(q.recover().revision===0);throws(()=>q.initialize(initial(),"P","new"))});
 test("duplicate settled transaction retry does not duplicate resource charge",()=>{const {p,store}=fresh();start(p);commit(p,run());const q=make(store);assert(q.commit("tx3",2,run()).replayed&&q.recover().checkpoint.executor.actors.find(a=>a.actor_id==="P").resources===99)});
 test("unsafe prototype key rejected",()=>{const {p,store}=fresh(),before=store.read();throws(()=>commit(p,JSON.parse('{"kind":"run","budget":1,"__proto__":{}}')));assert(store.read()===before)});
 test("missing world cannot be recovered by implicit initialization",()=>{const store=makeStore(),q=makePersistence(store,createExecutor,createScheduler,review,"fixture-v1",{world_id:"fixture",seed:"fixed-fixture-seed"});throws(()=>q.recover());assert(store.read()===null)});
 return tests;
}
const results=runPersistenceTests(createAtomicMemoryStore,createWorldPersistenceReference,createExecutionReference,createWorldSchedulerReference);
console.log(JSON.stringify(results,null,2));
console.log(results.filter(x=>x.pass).length+'/'+results.length+' passed');
if(results.some(x=>!x.pass))process.exitCode=1;
