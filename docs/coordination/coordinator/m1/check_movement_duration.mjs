// Review-only, no route authority changes. Actual gateway stage/audit/available with detached NPC idle fixture.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const hashes={"tools/m1a_demo_gateway.mjs":"feae698adf3af03339e649a43c539c45206cddd2","tools/local_route_design.mjs":"714194b72e0156e99510f2722ce0d8805f01737c","data/world/local_route_design.json":"1213d7db3dbbbfef43ed3ed77cc376dcbd0b7e83","tools/local_travel_interval.mjs":"032545f641d29ac4446a9ea0e102cf1afa9dfbbc","tools/m1a_travel_work_boundary.mjs":"d7a0eb6f1aec37ebfafd006d62964b9b2ed3bc00","tools/b2_training.mjs":"7672c57c9a519a27e34857667fa6f16998fe1b90","tools/b2_wait.mjs":"7ea512735fa3c4c2df43b34550028958d63b1d37","tools/b2_whisper.mjs":"ad9580d7993f0e9ccdd40c2b40a58b0cef5f7ea2","tools/world_calendar.mjs":"0ff8c58a413f2d6dd99de7b41a3efc9fd960e826"};
function run(s){
const compile=(src,name,ports={})=>new Function(...Object.keys(ports),src.replace(/^import .*;\n/gm,"").replace(/^export /gm,"")+"\nreturn "+name)(...Object.values(ports));
const get=(p,n)=>compile(s["tools/"+p+".mjs"],n);
const graph=get("local_route_design","compileLocalRouteDesign")(JSON.parse(s["data/world/local_route_design.json"])),{MAX_TICK,CALENDAR_VERSION}=get("world_calendar","{MAX_TICK,CALENDAR_VERSION}");
const source=s["tools/m1a_demo_gateway.mjs"];const replace=(v,a,b)=>{if(v.split(a).length!==2)throw Error("drift "+a);return v.replace(a,b)};
let corrected=replace(source," const moving=row=>",` // Fixed fixture speed is 1000 mm/s; one remaining mm requires one ms.
 const movementDuration=(p,row)=>{
   const t=p.transit,leg=t===null?nextLeg(p.location_id,row):null;
   const r=graph.route(t?.route_id??leg?.[0]);
   ok(r&&(t===null||row==='RESUME'&&t.paused),'invalid movement duration route');
   const remaining=r.distance_m*1000-(t?.progress_mm??0);
   ok(int(remaining)&&remaining>0,'invalid remaining distance');
   return Math.min(3000,remaining);
 };
 const moving=row=>`);
corrected=replace(corrected,"move?3000:","move?movementDuration(player,r.source_row_id):");
corrected=replace(corrected,"isMove?3000:","isMove?movementDuration(s.player,choice.row_id):");
corrected=replace(corrected,"at_ms:world.now_ms})===true)\n       choices.push(makeChoice(world,'RESUME',`Resume toward ${graph.location(t.to).name}`,3000));","at_ms:world.now_ms})===true&&world.now_ms+movementDuration(p,'RESUME')<=MAX_TICK)\n       choices.push(makeChoice(world,'RESUME',`Resume toward ${graph.location(t.to).name}`,movementDuration(p,'RESUME')));");
corrected=replace(corrected,"at_ms:world.now_ms})===true)\n         choices.push(makeChoice(world,row,`${row==='RETURN'?'Return toward':'Walk toward'} ${graph.location(next[1]).name}`,3000));","at_ms:world.now_ms})===true&&world.now_ms+movementDuration(p,row)<=MAX_TICK)\n         choices.push(makeChoice(world,row,`${row==='RETURN'?'Return toward':'Walk toward'} ${graph.location(next[1]).name}`,movementDuration(p,row)));");
function setup(src,extension=false){
let leg=src.slice(src.indexOf(" const nextLeg="),src.indexOf(" // Clock-mode review fixture only"));
if(extension){leg=replace(leg,"(location==='LOC-0003'?","(location==='LOC-0004'?['RTE-0003','LOC-0003']:location==='LOC-0003'?");leg=replace(leg,"row==='TRAVEL'?(location==='LOC-0001'?","row==='TRAVEL'?(location==='LOC-0003'?['RTE-0003','LOC-0004']:location==='LOC-0001'?")}
const sections=[leg,src.slice(src.indexOf(" const canObserve="),src.indexOf(" const initialRoot=")),src.slice(src.indexOf(" const routeAllowed="),src.indexOf(" function view(")),src.slice(src.indexOf(" const buildWork="),src.indexOf(" function submit("))].join("\n");
let allowed=true;const npc={actor_id:"FIX-W",world_id:"M1A-FIX",epoch_id:"E1",revision:0};const ports={graph,MAX_TICK,CALENDAR_VERSION,playerId:"FIX-P",initial:{npc},npcClock:false,npcPolicy:()=> "idle",canTraverse:({route_id})=>allowed&&(extension||route_id!=="RTE-0003"),copy:x=>JSON.parse(JSON.stringify(x)),ok:(v,m)=>{if(!v)throw Error(m)},int:x=>Number.isSafeInteger(x)&&x>=0,equal:(a,b)=>JSON.stringify(a)===JSON.stringify(b),makeChoice:(_w,row,label,durationMs)=>({row_id:row,label,durationMs}),stageLocalTravelInterval:get("local_travel_interval","stageLocalTravelInterval"),stageM1aTravelWorkBoundary:get("m1a_travel_work_boundary","stageM1aTravelWorkBoundary"),stageM1aWork:()=>{throw Error("unexpected NPC work")},...get("b2_training","{isTrainingPractice,canPracticeTraining,canPracticeBalance,BALANCE_PRACTICE_MS,BALANCE_PRACTICE_ROW,CONTROL_PRACTICE_ROW,controlSpacingRemaining}"),...get("b2_wait","{isMinuteWait,canWaitMinute,MINUTE_WAIT_MS,MINUTE_WAIT_ROW}"),...get("b2_whisper","{isB2Message,messageRows,b2MessageText}")};
const api=new Function(...Object.keys(ports),sections+"\nreturn {stage,auditPlayerReceipt,available};")(...Object.values(ports));
const world=(location_id="LOC-0001",now_ms=0)=>({version:"m1a-boundary-review-v1",calendar_version:CALENDAR_VERSION,world_id:"M1A-FIX",epoch_id:"E1",revision:0,now_ms,player:{actor_id:"FIX-P",location_id,transit:null},npc});
function step(w,row){const ch=api.available(w).find(c=>c.row_id===row);if(!ch)throw Error("missing "+row);const x=api.stage(w,ch);if(!x)throw Error("denied");const receipt={...x.receipt,source_row_id:row,visible_event_ids:["FIX-PLAYER-"+x.state.revision],observed_facts:[],visible_counterparty_response:null};const replay=api.auditPlayerReceipt(w.player,receipt,x.state.revision);if(JSON.stringify(replay)!==JSON.stringify(x.state.player))throw Error("replay mismatch");return {state:x.state,receipt,choice:ch}}
return {...api,world,step,setAllowed:v=>allowed=v};
}
const old=setup(source),base=setup(source,true),fixed=setup(corrected,true),unchanged=setup(corrected);
const checks=[];const check=(name,v)=>{checks.push({name,pass:!!v});if(!v)throw Error(name)};const throws=f=>{try{f();return false}catch{return true}};
let w=old.world(),v=unchanged.world();for(const row of ["TRAVEL","RESUME","TRAVEL","RESUME","RESUME","RETURN","RESUME","RESUME","RETURN","RESUME","WAIT"]){let a=old.step(w,row),b=unchanged.step(v,row);check("legacy identical "+row+" "+w.revision,JSON.stringify(a)===JSON.stringify(b));w=a.state;v=b.state}
check("no new entrance choice without test extension",!unchanged.available(unchanged.world("LOC-0003")).some(c=>c.row_id==="TRAVEL"));
let b=base.step(base.world("LOC-0003"),"TRAVEL").state;b=base.step(b,"RESUME").state;check("original fails final 2m",throws(()=>base.step(b,"RESUME")));
let a=fixed.step(fixed.world("LOC-0003"),"TRAVEL");check("first 3s",a.state.now_ms===3000&&a.receipt.activity_view.remaining_mm===5000);a=fixed.step(a.state,"RESUME");check("second 3s",a.state.now_ms===6000&&a.receipt.activity_view.remaining_mm===2000);const partial=a.state;
a=fixed.step(partial,"RESUME");check("exact final 2s + replay",a.choice.durationMs===2000&&a.state.now_ms===8000&&a.state.player.location_id==="LOC-0004");check("tampered old 3s receipt denied",throws(()=>fixed.auditPlayerReceipt(partial.player,{...a.receipt,end_ms:9000},a.state.revision)));
let paused=fixed.step(partial,"WAIT").state;check("pause gap no distance",paused.now_ms===11000&&paused.player.transit.progress_mm===6000);let resumed=fixed.step(paused,"RESUME");check("resume after gap exact",resumed.state.now_ms===13000&&resumed.state.player.location_id==="LOC-0004");
let ret=a.state;for(const row of ["RETURN","RESUME","RESUME"])ret=fixed.step(ret,row).state;check("return exact",ret.now_ms===16000&&ret.player.location_id==="LOC-0003");
let ch=fixed.available(partial).find(c=>c.row_id==="RESUME");fixed.setAllowed(false);check("revoked access hidden",!fixed.available(partial).some(c=>c.row_id==="RESUME"));check("revoked prepared access denied",fixed.stage(partial,ch)===null);fixed.setAllowed(true);
check("exact last calendar tick allowed",fixed.available({...partial,now_ms:MAX_TICK-2000}).find(c=>c.row_id==="RESUME")?.durationMs===2000);
check("calendar overflow hidden",!fixed.available({...partial,now_ms:MAX_TICK-1999}).some(c=>c.row_id==="RESUME"));
return {checks,corrected};
}
const sources=Object.fromEntries(Object.entries(hashes).map(([p,h])=>{const raw=readFileSync(join(process.argv[2]??'.',p));if(createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex')!==h)throw Error('source drift '+p);return [p,raw.toString('utf8')]}));
const result=run(sources);console.log(JSON.stringify(result.checks,null,2));console.log(result.checks.length+' scoped checks passed; no CAS/Android');
if(process.argv[3]==='--emit-proposed-source')console.log(result.corrected);
