// Review-only actual-source integration for #90, test-only anchored substitutions.
// Distinct adapter versions; no production edit. Run: node docs/qa/check_observed_admission_feedback.mjs
import {canonicalWorldJson as canonical,createAtomicMemoryStore as store,createWorldPersistenceReference as persistence} from "../../tools/world_persistence_reference.mjs";
import {createExecutionReference as executor} from "../../tools/npc_execution_reference.mjs";
import {createWorldSchedulerReference as scheduler} from "../../tools/world_scheduler_reference.mjs";
import {createPerceptionReference as perception} from "../../tools/npc_perception_reference.mjs";
import {createPlanningReference as planner} from "../../tools/npc_planning_reference.mjs";
import {generateNpcOpportunities as generate} from "../../tools/npc_opportunity_reference.mjs";
import {decideNpcReference as decide} from "../../tools/npc_cognition_reference.mjs";
import {createWorldTransactionReference as create} from "../../tools/world_transaction_reference.mjs";
import {observedDenialFrame,recentlyDenied} from "./observed_admission_feedback.mjs";
import {readFileSync} from "node:fs";

function runFeedbackChecks({canonical,store,persistence,executor,scheduler,perception,planner,generate,decide,create,patchedScheduler,patchedCreate,observedDenialFrame,recentlyDenied}){
 const checks=[],ck=(name,pass)=>checks.push({name,pass:!!pass}),same=(a,b)=>canonical(a)===canonical(b);
 const dims=(rest=0,growth=0)=>({safety:0,resources:0,growth,connection:0,duty:0,rest});
 function scenario(mode,budget=100,growth=4){
  const db=store(),candidate=mode!=="legacy",faults=[];
  const deps={canonical,persistence,executor,scheduler:candidate?patchedScheduler:scheduler,perception,planner,decide,
   generate:(p,k,s)=>{const rows=generate(p,k,s);if(!candidate)return rows;const deny=recentlyDenied(p,k,3);return rows.filter(o=>!deny.has(o.id));}};
  const offer=(a,t,r,k,act,opp,duration)=>({world_id:"W",actor_id:a,actor_revision:r,knowledge_revision:k,action_id:act,opportunity_id:opp,kind:"action",valid_until:t,feasible:a==="P"||act!=="rest"||mode==="resource",exclusive_target:null,credit_cap:10,phases:[{kind:"execution",duration,cost:a==="P"?0:mode==="resource"&&act==="rest"?101:1,interruptible:true,credit_per_tick:1}]});
  const adapters={resolveOffer:(c,d)=>offer(c.actor_id,c.now,c.actor_revision,c.knowledge_revision,d.action_id,d.opportunity_id,1),projectOutcome:()=>null,authorizeObservedDenial:()=>{if(mode==="projectionFault")throw Error("fixture authority fault");return mode==="visible";}};
  const open=()=>(candidate?patchedCreate:create)(db,deps,adapters,candidate?"denial-v2-review":"denial-v1-review");
  const q=open();
  q.initialize({world_id:"W",now:0,actors:["P","A"].map(actor_id=>({actor_id,revision:0,knowledge_revision:0,resources:100,life_status:"active"})),npc_configs:[{actor_id:"A",capabilities:["rest","practice"],motivation:{risk_aversion:0,stress:0,needs:dims(10,growth),values:dims(),goals:[]},plan:null}]},"P","fixture-seed");
  const commit=cmd=>{const rev=q.recover().revision;return q.commit("tx"+rev,rev,cmd)};
  commit({kind:"schedule",event:{id:"r",world_id:"W",tick:0,kind:"review",actor_id:"A",interval:2}});
  commit({kind:"publish",offer:offer("P",0,0,0,"work","work",5)});
  commit({kind:"submit",submission:{kind:"start",submission_id:"s",horizon:5,attempt_id:"p1",intent:{kind:"intent",world_id:"W",actor_id:"P",actor_revision:0,knowledge_revision:0,decision_tick:0,opportunity_id:"work",action_id:"work",disposition:"action"}}});
  const before=db.read();let last=null;
  for(let i=0;i<50&&q.recover().checkpoint.scheduler.view.submission_active;i++){try{last=q.recover().revision;commit({kind:"run",budget})}catch(e){faults.push(String(e));break}}
  const c=q.recover().checkpoint,stored=db.read(),a=q.bindActor("A").forCognition(),player=q.bindActor("P").forCognition();
  const retry=faults.length===0&&open().commit("tx"+last,last,{kind:"run",budget}).replayed&&db.read()===stored;
  return {c,a,player,faults,unchanged:before===stored,retry,reopen:same(open().recover().checkpoint,c),outcomes:c.executor.outcomes.filter(o=>o.actor_id==="A"),reviews:c.scheduler.journal.filter(e=>e.actor_id==="A").map(e=>[e.tick,e.result])};
 }
 const old=scenario("legacy"),visible=scenario("visible"),hidden=scenario("hidden"),resource=scenario("resource"),fault=scenario("projectionFault"),small=scenario("visible",1),wait=scenario("visible",100,1);
 ck("legacy repeats unavailable rest",old.outcomes.length===0&&old.reviews.filter(x=>x[1]==="rejected").length===3);
 ck("observed denial permits independently chosen positive alternative",visible.reviews[0][1]==="rejected"&&visible.reviews[1][0]===2&&visible.reviews[1][1]==="admitted"&&visible.outcomes.length===1&&visible.outcomes[0].outcome==="completed");
 ck("negative alternative remains voluntary wait",wait.reviews[1][1]==="wait"&&wait.outcomes.length===0);
 ck("temporary filter expires and rest can be reconsidered",visible.reviews[2][0]===4&&visible.reviews[2][1]==="rejected");
 ck("only generic own unavailable observation retained",visible.a.observations.length===2&&visible.a.observations.every(o=>o.channel==="internal"&&o.claims.length===1&&o.claims[0].key==="admission_denial:rest"&&o.claims[0].value==="observed_unavailable"));
 ck("no private worker denial in player knowledge",visible.player.observations.length===0);
 ck("hidden denial does not teach NPC or force alternative",hidden.a.observations.length===0&&hidden.outcomes.length===0&&same(old.reviews,hidden.reviews));
 ck("unclassified resource rejection does not become denial evidence",resource.a.observations.length===0&&resource.outcomes.length===0);
 ck("projection fault discards whole transaction",fault.faults.length===1&&fault.unchanged&&fault.c.executor.now===0&&fault.a.observations.length===0);
 ck("successful alternative spends only actual cost",visible.c.executor.actors.find(a=>a.actor_id==="A").resources===99);
 ck("same final checkpoint under budget partition",same(visible.c,small.c));
 ck("successful runs recover and retry exactly",[old,visible,hidden,resource,small,wait].every(x=>x.reopen&&x.retry));
 const profile={world_id:"W",actor_id:"A",now:5};
 const k={world_id:"W",actor_id:"A",as_of_tick:5,observations:[{acquired_tick:4,channel:"report",claims:[{key:"admission_denial:rest",value:"observed_unavailable"}]},{acquired_tick:4,channel:"internal",claims:[{key:"admission_denial:practice",value:"observed_unavailable"}]}]};
 ck("only internal actor-scoped claim filters exact option",recentlyDenied(profile,k,3).has("practice")&&!recentlyDenied(profile,k,3).has("rest"));
 ck("expiry retains complete history",recentlyDenied({...profile,now:7},k,3).size===0&&k.observations.length===2);
 return {checks,observed:{legacy:old.reviews,visible:visible.reviews,wait:wait.reviews,hidden:hidden.reviews,resource:resource.reviews,failed:fault.faults,visibleKnowledge:visible.a.observations.length}};
}
function patch(s,a,b){if(s.split(a).length!==2)throw Error("reference anchor mismatch");return s.replace(a,b)}
const source=name=>readFileSync(new URL("../../tools/"+name+"_reference.mjs",import.meta.url),"utf8");
const patchedScheduler=new Function(patch(source("world_scheduler"),"    log.result=\"rejected\";log.reason=String(err);","    log.result=\"rejected\";log.reason=String(err);\n    if(published&&proposal.offer.feasible===false&&String(err)===\"Error: unavailable offer\"&&executor.observeAdmissionDenial)executor.observeAdmissionDenial(proposal,clock());").replace(/^export /gm,"")+"\nreturn createWorldSchedulerReference;")();
const patchedCreate=new Function("denialFrame",patch(source("world_transaction"),"const facade=Object.freeze({state:x.state,","const facade=Object.freeze({observeAdmissionDenial:(proposal,now)=>{\n   const visible=adapters.authorizeObservedDenial?.(copy(proposal.intent))===true;\n   const frame=denialFrame(proposal,now,visible);\n   if(frame!==null)observe(frame);\n  },state:x.state,").replace(/^export /gm,"")+"\nreturn createWorldTransactionReference;")(observedDenialFrame);
const result=runFeedbackChecks({canonical,store,persistence,executor,scheduler,perception,planner,generate,decide,create,patchedScheduler,patchedCreate,observedDenialFrame,recentlyDenied});
for(const c of result.checks)console.log(c.pass?"PASS":"FAIL",c.name);
console.log(JSON.stringify(result.observed));
if(result.checks.some(c=>!c.pass))process.exitCode=1;
