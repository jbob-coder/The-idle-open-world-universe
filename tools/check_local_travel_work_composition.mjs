// Cross-branch acceptance: pass exact peer source paths, never copy their runtime into this branch.
// node tools/check_local_travel_work_composition.mjs CALENDAR.mjs NPC.mjs NPC_FIXTURE.json
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileLocalRouteDesign} from './local_route_design.mjs';
import {stageLocalTravelInterval} from './local_travel_interval.mjs';
const args=process.argv.slice(2);
if(args.length!==3)throw Error("expected three pinned peer source paths");
function pinned(path,sha){
 const b=readFileSync(path);
 const actual=createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
 if(actual!==sha)throw Error("peer source differs from verified blob: "+path);
 return b;
}
const moduleFrom=b=>import("data:text/javascript;base64,"+b.toString("base64"));
const {CALENDAR_VERSION,toTick,fromTick,addMilliseconds}=await moduleFrom(pinned(args[0],"0ff8c58a413f2d6dd99de7b41a3efc9fd960e826"));
const {openM1aNpc,stageM1aWork}=await moduleFrom(pinned(args[1],"1b225967bce2df891346216ea2b7a98a76f8a7c7"));
const fixture=JSON.parse(pinned(args[2],"b26c80dc296bbb6821b511a49d97a2e076ad08e5").toString("utf8"));
const catalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const graph=compileLocalRouteDesign(catalog),T=toTick(fixture.opening_civil);
const admission={world_id:"M1A-FIX",epoch_id:"E1",region_id:"FIX-REGION",reservation_id:"FIX-RESERVATION",generation_version:"g1",opening_key:"FIX-W-OPEN-1",opening_ms:T,opening_event_id:"FIX-OPEN-ENDOW"};
const initial=()=>openM1aNpc(fixture,admission);
const leg={calendar_version:CALENDAR_VERSION,route_id:"RTE-0002",from:"LOC-0002",to:"LOC-0003",mode:"walk",started_ms:T,last_ms:T,progress_mm:0,carry:0,paused:false};
const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error("not equal "+JSON.stringify([a,b]))};
const work=(state,event,start,end)=>stageM1aWork(state,{world_id:state.world_id,epoch_id:state.epoch_id,causal_event_id:event,activity_id:"ACT-WORK-1",actor_id:state.actor_id,agreement_id:state.agreement.id,agreement_version:state.agreement.version,employer_entity_id:state.agreement.employer_entity_id,employer_account_id:state.agreement.employer_account_id,worksite_id:state.agreement.worksite_id,start_ms:start,end_ms:end,eligible_elapsed_ms:end-start,authorization_evidence_id:"FIX-H-AGREE",task_evidence_id:"FIX-TASK-MAINTENANCE",expected_subject_revision:state.revision}).state;
const travel=(s,start,end,interrupt=false)=>stageLocalTravelInterval(graph,s,{calendar_version:CALENDAR_VERSION,start_ms:start,end_ms:end,rate_mm_per_s:1000,can_traverse:true,resume:s.paused,interrupt_at_end:interrupt});
const t3=addMilliseconds(T,3000),t8=addMilliseconds(T,8000),t14=addMilliseconds(T,14000);
const n=initial(),before=JSON.stringify(n);
const first=travel(leg,T,t3,true),n1=work(n,"WORK-1",T,t3);
eq(first.transit.progress_mm,3000);eq(n1.agreement.earned_minor,1);eq(n1.agreement.carry_numerator,1800000);
const n2=work(n1,"WORK-2",t3,t8);
const last=travel(first.transit,t8,t14),n3=work(n2,"WORK-3",t8,t14);
eq(last.location_id,"LOC-0003");eq(last.advanced_mm,6000);eq(last.elapsed_ms,6000);
eq(n3.agreement.earned_minor,7);eq(n3.agreement.payable_minor,7);eq(n3.agreement.carry_numerator,0);eq(n3.accounts.worker.lots,[]);eq(n3.accounts.employer.lots[0].amount_minor,100);
eq(JSON.stringify(n),before);eq(toTick(fromTick(t14)),t14);
const uninterrupted=work(initial(),"WORK-ONE",T,t14);
eq(uninterrupted.agreement.earned_minor,n3.agreement.earned_minor);eq(uninterrupted.agreement.carry_numerator,n3.agreement.carry_numerator);
console.log(JSON.stringify({opening:T,ending:t14,player_distance_mm:first.advanced_mm+last.advanced_mm,player_travel_ms:first.elapsed_ms+last.elapsed_ms,paused_ms:t8-t3,npc_work_ms:t14-T,earned_minor:n3.agreement.earned_minor,paid_minor:n3.agreement.paid_minor,source_unchanged:true}));
console.log("1/1 cross-domain composition passed (staged fixture only)");
