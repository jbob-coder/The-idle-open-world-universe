// Projection replay of actual captured gateway output, reconstructed from logged frame fields.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const pins={
  "tools/b2_chronicle.mjs": "86fed52fabddcc9b13ff9091bca1aca2c98e355f",
  "mobile/chronicle_actions.mjs": "8b341d9a297a0a6ab9b27843c4329379a163896c",
  "tools/b2_training.mjs": "7672c57c9a519a27e34857667fa6f16998fe1b90",
  "tools/b2_wait.mjs": "7ea512735fa3c4c2df43b34550028958d63b1d37",
  "tools/b2_whisper.mjs": "ad9580d7993f0e9ccdd40c2b40a58b0cef5f7ea2",
  "tools/world_calendar.mjs": "0ff8c58a413f2d6dd99de7b41a3efc9fd960e826",
  "tools/b2_observation_objective.mjs": "bc40e87342a33c2428de0b9e54dc36a860836aa2",
  "tools/quest_lifecycle_reference.mjs": "ea8825cd9108805682389546f9ef6b1986c354e5"
};
function run(s){
const load=(p,n,ports={})=>new Function(...Object.keys(ports),s[p].replace(/^import .*;\n/gm,"").replace(/^export /gm,"")+"\nreturn "+n)(...Object.values(ports));
const cal=load("tools/world_calendar.mjs","{fromTick,MAX_TICK}");
const deps={...cal,...load("tools/b2_training.mjs","{validTrainingReceipt,isBalancePractice,FOUNDATION_REQUIRED,trainingRows,isTrainingPractice,advanceFoundation,controlSpacingRemaining}"),...load("tools/b2_wait.mjs","{MINUTE_WAIT_ROW,isMinuteWait,validMinuteWaitReceipt}"),...load("tools/b2_whisper.mjs","{messageRows,isB2Message}")};
const project=load("tools/b2_chronicle.mjs","projectB2Exploration",deps),shortcut=load("mobile/chronicle_actions.mjs","chronicleAction"),quest=load("tools/quest_lifecycle_reference.mjs","projectQuestLifecycle",cal),observe=load("tools/b2_observation_objective.mjs","projectB2ObservationObjective",{projectQuestLifecycle:quest});
// Replay public receipt data observed in the executed committed gateway gate, 0db14577. Reconstructed from its emitted frames, not a new gateway invocation.
const start=63924365100000,scope={world_id:"M1A-FIX",epoch_id:"E1",actor_id:"FIX-P"};
const rows=["TRAVEL","RESUME","TRAVEL","RESUME","RESUME","TRAVEL","RESUME","RESUME","RETURN","RESUME","RESUME"],duration=[3000,3000,3000,3000,3000,3000,3000,2000,3000,3000,2000],effect=[3000,"Upper-floor landing",6000,3000,"Building lobby",5000,2000,"Building entrance",5000,2000,"Building lobby"];
let t=start;const receipts=rows.map((row,i)=>{const a=t;t+=duration[i];const x=effect[i],done=typeof x==="string",cmd=i<7?"EXT-"+i:i===7?"FINAL":"BACK-"+(i-8);return {...scope,receipt_id:"RCPT-"+cmd,command_id:cmd,content_version:"m1a-demo-v1",source_choice_id:row+"-"+i,source_row_id:row,start_ms:a,end_ms:t,outcome:done?"completed":"interrupted",own_effects:[done?{kind:"arrival",location_label:x}:{kind:"travel_progress",remaining_mm:x,traversed_mm:3000}],activity_view:done?null:{remaining_mm:x},resulting_public_head:{actor_visible_revision:i+1},observed_facts:[],visible_counterparty_response:null,visible_event_ids:["FIX-PLAYER-"+(i+1)]}});
const choices=(n,rs)=>rs.map(([row,label])=>({choice_id:row+"-"+n,row_id:row,actor_visible_revision:n,label}));
function frame(n,location,rs){return {view:{...scope,actor_visible_revision:n,now_ms:receipts[n-1].end_ms,location,choices:choices(n,rs)},segments:receipts.slice(0,n).map(r=>({receipt_bytes:JSON.stringify(r)}))}}
const e=frame(8,{anchor_id:"LOC-0004",label:"Building entrance"},[["RETURN","Return toward Building lobby"],["WAIT","Wait here for five seconds"]]);
const b=frame(11,{anchor_id:"LOC-0003",label:"Building lobby"},[["TRAVEL","Walk toward Building entrance"],["RETURN","Return toward Upper-floor landing"],["LOOK","Look around the lobby"],["WAIT","Wait here for five seconds"]]);
const m=frame(6,{route_id:"RTE-0003",traversed_mm:3000,remaining_mm:5000},[["RESUME","Resume toward Building entrance"]]);
const result=[];const check=(label,v)=>{if(!v)throw Error(label);result.push({label,pass:true})};
const pe=project(e.view,e.segments),pb=project(b.view,b.segments),pm=project(m.view,m.segments);
check("entrance shown on Chronicle map",pe?.map.current==="Building entrance"&&pe.map.locations.some(x=>x.id==="LOC-0004"));
check("old lobby objective remains complete",pe.journal.objective.status==="completed");
check("third route exposed only after arrival",pe.map.routes.some(x=>x.id==="RTE-0003")&&!pm.map.routes.some(x=>x.id==="RTE-0003"));
check("partial progress projected",pm?.map.remaining_mm===5000&&pm.map.current==="In transit");
check("round trip actual receipt distance",pb?.activity.walked_mm===31000&&pb.activity.movement_ms===31000&&pb.activity.actions===11);
check("return retains discovered entrance",pb.map.current==="Building lobby"&&pb.map.locations.some(x=>x.id==="LOC-0004"));
const obj=observe(e.view,e.segments,pe,true),state={view:{location:e.view.location.label,revision:8,choices:e.view.choices.map(c=>({id:c.choice_id,label:c.label}))},journal:{...pe.journal,observationObjective:obj}};
check("return shortcut selects admitted movement",shortcut(state,"observation")?.id==="RETURN-8");
check("stale return choice refused",shortcut({...state,view:{...state.view,revision:9}},"observation")===null);
return {result,entranceMap:pe.map,returnActivity:pb.activity};
}
const s=Object.fromEntries(Object.entries(pins).map(([p,h])=>{const b=readFileSync(join(process.argv[2]??'.',p));if(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==h)throw Error('source drift '+p);return [p,b.toString('utf8')]}));
console.log(JSON.stringify(run(s),null,2));
