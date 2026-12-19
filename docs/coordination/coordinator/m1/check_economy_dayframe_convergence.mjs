// Read-only convergence checks: actual economy stages, actual session/projections; synthetic non-economy receipts and frame gateway.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const pins={
  "tools/b2_daily_activity_candidate.mjs": "608fa93a95925a11b6e2d3bc0864d8b9e502e286",
  "tools/b2_chronicle.mjs": "0d87ececc09a931ef9b315bf03c85d35f9482bfa",
  "tools/b2_practice_history.mjs": "774da70b68d7b802f7a2f4f92744a6a5236f9b71",
  "tools/b2_training.mjs": "7672c57c9a519a27e34857667fa6f16998fe1b90",
  "tools/b2_wait.mjs": "7caae00ac847ed8d62325219e7e2a5f0bfd8a90d",
  "tools/b2_whisper.mjs": "ad9580d7993f0e9ccdd40c2b40a58b0cef5f7ea2",
  "tools/world_calendar.mjs": "0ff8c58a413f2d6dd99de7b41a3efc9fd960e826",
  "tools/b2_economy_review.mjs": "f2b43cfb22efa106f36732523dda9fb971b16f08",
  "tools/m1a_player_agreement_admission_candidate.mjs": "c0c5a2f6cfc1e20aa8922f977ca69a25b2ac28b4",
  "tools/m1a_purchase_stage_candidate.mjs": "844a966d094a334f993f4f99849517261005ef36",
  "tools/npc_life_m1a.mjs": "d3e99bcdd39cccf37be2c74fef10f4f484876e76",
  "mobile/b2_novel.mjs": "7d703de6b6c8e15590a2beac1a3082c9c3962bd7",
  "tools/narrative_player_flow.mjs": "d03cf1314949572aa5186a295fdd1c01347ab319",
  "tools/m1a_player_session.mjs": "38d706f489809d51b062adcada1b17ebffdba645",
  "tools/b2_contacts.mjs": "84c68aff19bf0d387a042e06f070ade6211412b2",
  "tools/b2_observation_objective.mjs": "bc40e87342a33c2428de0b9e54dc36a860836aa2",
  "tools/quest_lifecycle_reference.mjs": "ea8825cd9108805682389546f9ef6b1986c354e5"
};
async function run(s){
const cache={};function mod(p){if(cache[p])return cache[p];let src=s[p];if(!src)throw Error("missing "+p);const ports={};src=src.replace(/^import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"];\s*$/gm,(_,names,dep)=>{const path=dep.startsWith("../tools/")?dep.slice(3):p.slice(0,p.lastIndexOf("/")+1)+dep.slice(2);const ex=mod(path);for(const n of names.split(",")){const k=n.trim();if(!Object.hasOwn(ex,k))throw Error("missing export "+k);ports[k]=ex[k]}return ""});const names=[];src=src.replace(/^export\s+((?:async\s+)?function|const|class|let)\s+([A-Za-z_$][\w$]*)/gm,(_,k,n)=>{names.push(n);return k+" "+n});return cache[p]=new Function(...Object.keys(ports),src+"\nreturn {"+names.join(",")+"};")(...Object.values(ports))}
const e=mod("tools/b2_economy_review.mjs"),cal=mod("tools/world_calendar.mjs"),project=mod("tools/b2_daily_activity_candidate.mjs").projectB2DailyActivity,novel=mod("mobile/b2_novel.mjs").resolveNovelPassage,session=mod("tools/m1a_player_session.mjs").createM1aPlayerSession;
const opening=cal.toTick({year:2024,month:2,day:29,hour:23,minute:53,second:0,millisecond:0}),scope={world_id:"M1A-FIX",epoch_id:"ECO-DAY-REVIEW",actor_id:"FIX-P"},player={actor_id:scope.actor_id,location_id:"LOC-0003",transit:null};
let estate=e.openB2EconomyReview({...scope,version:"m1a-clock-review-v1",now_ms:opening,player}),t=opening;
const rows=["REST_HOME","WAIT_MINUTE","TRAIN_BALANCE","TRAVEL","RESUME","TRAVEL","RESUME","RESUME","APPLY_JOB","ACCEPT_JOB","WORK_SHIFT","BUY_SUPPLY"],durations=[300000,60000,60000,3000,3000,3000,3000,3000,5000,5000,60000,5000],effects=[[],[],[],[{kind:"travel_progress",traversed_mm:3000,remaining_mm:3000}],[{kind:"arrival",location_label:"Upper-floor landing"}],[{kind:"travel_progress",traversed_mm:3000,remaining_mm:6000}],[{kind:"travel_progress",traversed_mm:3000,remaining_mm:3000}],[{kind:"arrival",location_label:"Building lobby"}]];
const receipts=rows.map((row,i)=>{const start=t;t+=durations[i];let ef=effects[i];if(e.isEconomyRow(row)){const staged=e.stageB2EconomyReview(estate,player,row,start,t,i+1);estate=staged.state;ef=staged.effects}
return {...scope,receipt_id:"RCPT-DAY-"+i,command_id:"DAY-"+i,source_choice_id:row+"-"+i,source_row_id:row,content_version:"m1a-demo-v1",start_ms:start,end_ms:t,outcome:ef[0]?.kind==="travel_progress"?"interrupted":"completed",visible_event_ids:["FIX-PLAYER-"+(i+1)],observed_facts:[],own_effects:ef,activity_view:ef[0]?.kind==="travel_progress"?{remaining_mm:ef[0].remaining_mm}:null,visible_counterparty_response:null,resulting_public_head:{actor_visible_revision:i+1}}});
const segments=receipts.map(r=>({receipt_bytes:JSON.stringify(r),text:"fallback"}));
const view={...scope,version:"ActorViewM1A-v1",calendar_version:"gregorian-ms-v1",display_date:"2024-03-01 00:01:30",now_ms:t,actor_visible_revision:receipts.length,location:{anchor_id:"LOC-0003",label:"Building lobby"},own_status:{credits:e.economyBalance(estate)},visible_facts:[],known_capabilities:[],active_activity:null,choices:[]};
const results=[],check=(label,v)=>{if(!v)throw Error(label);results.push({label,pass:true})};
const report=project(view,segments,scope.epoch_id);check("mixed committed categories available",!!report);
const expected={rest_ms:300000,wait_ms:60000,practice_ms:60000,movement_ms:15000,employment_ms:10000,work_ms:60000,purchase_ms:5000,recorded_ms:510000};
for(const [k,v] of Object.entries(expected))check(k,report.total[k]===v);
check("midnight split exact",report.recent_days.at(-2).recorded_ms===420000&&report.today.recorded_ms===90000);
check("actual funded work and purchase",receipts[10].own_effects[0].paid_minor===30&&receipts[11].own_effects[0].clean_spent_minor===20&&view.own_status.credits.clean_minor===10&&estate.shop.inventory[0].quantity===1);
check("authored economy passages",JSON.stringify(segments.slice(-4).map(novel).map(x=>x.variant_id))===JSON.stringify(["economy.offer.v1","economy.accept.v1","economy.work.v1","economy.purchase.v1"]));
check("foreign epoch refused",project(view,segments,"E1")===null);
const bad=JSON.parse(JSON.stringify(segments));const r=JSON.parse(bad.at(-1).receipt_bytes);r.own_effects[0].kind="arrival";bad.at(-1).receipt_bytes=JSON.stringify(r);check("incorrect receipt effect refused",project(view,bad,scope.epoch_id)===null);
const gw={readFrame:async()=>({view,receipts}),readView:async()=>view,submit:async()=>{throw Error("no mutation")},reconcile:async()=>{throw Error("no mutation")}};
const open=()=>session({gateway:gw,newCommandId:()=>"UNUSED",expectedEpoch:scope.epoch_id,renderPassage:x=>novel(x).text});
const state=await open().refresh();check("actual session exposes combined report",JSON.stringify(state.view.dailyActivity)===JSON.stringify(report)&&!state.recoveryRequired&&state.passages.length===12);
check("reconstructed session preserves report and narrative",JSON.stringify(await open().refresh())===JSON.stringify(state));
return {results,total:report.total,prior:report.recent_days.at(-2),today:report.today,wallet:view.own_status.credits,inventory:estate.shop.inventory};
}
const s=Object.fromEntries(Object.entries(pins).map(([p,h])=>{const b=readFileSync(join(process.argv[2]??'.',p));if(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==h)throw Error('source drift '+p);return [p,b.toString('utf8')]}));
console.log(JSON.stringify(await run(s),null,2));
