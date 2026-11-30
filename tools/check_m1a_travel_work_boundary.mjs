// Private stage acceptance with actual existing memory CAS; not a persisted world format.
// node tools/check_m1a_travel_work_boundary.mjs CALENDAR.mjs NPC.mjs NPC_FIXTURE.json
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileLocalRouteDesign} from './local_route_design.mjs';
import {stageLocalTravelInterval} from './local_travel_interval.mjs';
import {stageM1aTravelWorkBoundary} from './m1a_travel_work_boundary.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
const args=process.argv.slice(2);
if(args.length!==3)throw Error("expected three pinned peer source paths");
function pinned(path,sha){
 const b=readFileSync(path);
 if(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")!==sha)throw Error("peer source differs");
 return b;
}
const moduleFrom=b=>import("data:text/javascript;base64,"+b.toString("base64"));
const {CALENDAR_VERSION,toTick}=await moduleFrom(pinned(args[0],"0ff8c58a413f2d6dd99de7b41a3efc9fd960e826"));
const {openM1aNpc,stageM1aWork}=await moduleFrom(pinned(args[1],"1b225967bce2df891346216ea2b7a98a76f8a7c7"));
const fixture=JSON.parse(pinned(args[2],"b26c80dc296bbb6821b511a49d97a2e076ad08e5").toString("utf8"));
const catalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const graph=compileLocalRouteDesign(catalog),T=toTick(fixture.opening_civil);
const admission={world_id:"M1A-FIX",epoch_id:"E1",region_id:"FIX-REGION",reservation_id:"FIX-RESERVATION",generation_version:"g1",opening_key:"FIX-W-OPEN-1",opening_ms:T,opening_event_id:"FIX-OPEN-ENDOW"};
const initial=()=>({version:"m1a-boundary-review-v1",calendar_version:CALENDAR_VERSION,world_id:admission.world_id,epoch_id:admission.epoch_id,revision:0,now_ms:T,player:{actor_id:"FIX-P",location_id:null,transit:{calendar_version:CALENDAR_VERSION,route_id:"RTE-0002",from:"LOC-0002",to:"LOC-0003",mode:"walk",started_ms:T,last_ms:T,progress_mm:0,carry:0,paused:false}},npc:openM1aNpc(fixture,admission)});
const deps={travel:(t,i)=>stageLocalTravelInterval(graph,t,i),work:stageM1aWork};
const make=(s,end,event,move=true,interrupt=false)=>({world_id:s.world_id,epoch_id:s.epoch_id,expected_revision:s.revision,start_ms:s.now_ms,end_ms:T+end,travel:move?{calendar_version:CALENDAR_VERSION,start_ms:s.now_ms,end_ms:T+end,rate_mm_per_s:1000,can_traverse:true,resume:s.player.transit.paused,interrupt_at_end:interrupt}:null,work:{world_id:s.world_id,epoch_id:s.epoch_id,causal_event_id:event,activity_id:"ACT-WORK-1",actor_id:s.npc.actor_id,agreement_id:s.npc.agreement.id,agreement_version:s.npc.agreement.version,employer_entity_id:s.npc.agreement.employer_entity_id,employer_account_id:s.npc.agreement.employer_account_id,worksite_id:s.npc.agreement.worksite_id,start_ms:s.now_ms,end_ms:T+end,eligible_elapsed_ms:T+end-s.now_ms,authorization_evidence_id:"FIX-H-AGREE",task_evidence_id:"FIX-TASK-MAINTENANCE",expected_subject_revision:s.npc.revision}});
const eq=(a,b)=>{if(canonicalWorldJson(a)!==canonicalWorldJson(b))throw Error("not equal")};
const ok=x=>{if(!x)throw Error("assertion failed")};
const rejects=(fn,pattern)=>{let err;try{fn()}catch(e){err=e}ok(err&&pattern.test(err.message))};
const clone=x=>JSON.parse(JSON.stringify(x));
const stage=(s,b)=>stageM1aTravelWorkBoundary(s,b,deps);
const fresh=()=>{const store=createAtomicMemoryStore();ok(store.compareAndSwap(null,canonicalWorldJson(initial())));return store};
const read=store=>JSON.parse(store.read());
// Test driver only. The production coordinator must supply command journal and receipt.
const commit=(store,b)=>{const prior=store.read(),next=stage(JSON.parse(prior),b);ok(store.compareAndSwap(prior,canonicalWorldJson(next.state)));return next};
const tests=[
["one shared interval stages travel and earned wage without touching source",()=>{const s=initial(),before=clone(s);const x=stage(s,make(s,3000,"W1",true,true));eq(s,before);eq([x.state.now_ms,x.state.revision,x.state.player.transit.progress_mm,x.state.npc.agreement.earned_minor,x.state.npc.agreement.carry_numerator],[T+3000,1,3000,1,1800000]);}],
["actual CAS commits both domains and one shared revision",()=>{const store=fresh();commit(store,make(read(store),3000,"W1",true,true));const x=read(store);eq([x.revision,x.now_ms,x.player.transit.progress_mm,x.npc.agreement.earned_minor],[1,T+3000,3000,1]);}],
["failed work after travel computation leaves both domains and clock intact",()=>{const store=fresh(),before=store.read(),s=read(store),b=make(s,3000,"W1");b.work.task_evidence_id="INVALID";let travelRan=false;rejects(()=>stageM1aTravelWorkBoundary(s,b,{...deps,travel:(...a)=>{travelRan=true;return deps.travel(...a)}}),/authority/);ok(travelRan);eq(store.read(),before);eq(s,JSON.parse(before));}],
["stale CAS discards already computed movement and wages",()=>{const store=fresh(),prior=store.read(),s=JSON.parse(prior),a=stage(s,make(s,3000,"W1")),b=stage(s,make(s,1000,"W2"));ok(store.compareAndSwap(prior,canonicalWorldJson(b.state)));ok(!store.compareAndSwap(prior,canonicalWorldJson(a.state)));eq(read(store),b.state);}],
["paused player and independent work share clock; resumed arrival earns no wait distance",()=>{const store=fresh();commit(store,make(read(store),3000,"W1",true,true));commit(store,make(read(store),8000,"W2",false));const mid=read(store);eq(mid.player.transit.progress_mm,3000);commit(store,make(mid,14000,"W3"));const s=read(store);eq([s.revision,s.now_ms,s.player.location_id,s.player.transit,s.npc.agreement.earned_minor,s.npc.agreement.paid_minor],[3,T+14000,"LOC-0003",null,7,0]);eq(s.npc.accounts.employer.lots[0].amount_minor,100);}],
["old command and reused causal event cannot credit a second time",()=>{const store=fresh(),b=make(read(store),3000,"W1");commit(store,b);const prior=store.read();rejects(()=>commit(store,b),/stale/);const next=make(read(store),4000,"W1");rejects(()=>commit(store,next),/divergent/);eq(store.read(),prior);}],
["foreign actor, epoch, revision or mismatched elapsed rejected",()=>{const s=initial();for(const mutate of [b=>b.epoch_id="E2",b=>b.expected_revision=2,b=>b.work.actor_id="FIX-P",b=>b.work.end_ms++,b=>b.travel.end_ms++,b=>b.work.eligible_elapsed_ms--]){const b=make(s,3000,"W1");mutate(b);rejects(()=>stage(s,b),/mismatch|foreign/);}}],
["active travel cannot disappear while work advances",()=>{const s=initial();rejects(()=>stage(s,make(s,1000,"W1",false)),/cannot be skipped/);}],
["same actor cannot travel and work simultaneously",()=>{const s=initial();s.player.actor_id=s.npc.actor_id;rejects(()=>stage(s,make(s,3000,"W1")),/participant/);}],
["movement overrun or closed route does not stage work",()=>{const s=initial();let calls=0;const d={...deps,work:(...a)=>{calls++;return deps.work(...a)}};for(const b of [make(s,10000,"W1"),make(s,1000,"W1")]){if(b.end_ms===T+1000)b.travel.can_traverse=false;rejects(()=>stageM1aTravelWorkBoundary(s,b,d),/travel interval/);}eq(calls,0);}],
["private effects not a public receipt; output detached",()=>{const s=initial(),x=stage(s,make(s,1000,"W1"));x.state.npc.agreement.earned_minor=99;eq(s.npc.agreement.earned_minor,0);eq(Object.keys(x).sort(),["private_effects","state"]);}],
["no empty interval or fabricated time",()=>{const s=initial(),b=make(s,1000,"W1");b.travel=null;b.work=null;rejects(()=>stage(s,b),/empty/);const c=make(s,0,"W1");rejects(()=>stage(s,c),/shared interval/);}]
];
for(const [name,fn] of tests){fn();console.log("PASS "+name)}
console.log(tests.length+"/"+tests.length+" passed (private stages and actual memory CAS)");
