// Review-only scoped reducer/projector test, not gateway execution.
// Run: node check_entrance_route.mjs <exact-candidate-checkout>
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const hashes={"tools/local_route_design.mjs":"714194b72e0156e99510f2722ce0d8805f01737c","data/world/local_route_design.json":"1213d7db3dbbbfef43ed3ed77cc376dcbd0b7e83","tools/local_travel_interval.mjs":"032545f641d29ac4446a9ea0e102cf1afa9dfbbc","tools/b2_chronicle.mjs":"729ea2ae9b8b700248b49224913432b846f38d1b","tools/b2_training.mjs":"7672c57c9a519a27e34857667fa6f16998fe1b90","tools/b2_wait.mjs":"7ea512735fa3c4c2df43b34550028958d63b1d37","tools/b2_whisper.mjs":"ad9580d7993f0e9ccdd40c2b40a58b0cef5f7ea2","tools/world_calendar.mjs":"0ff8c58a413f2d6dd99de7b41a3efc9fd960e826","mobile/chronicle_actions.mjs":"5c80b33b6de2210462d2be36fae4739dd290a348","tools/m1a_demo_gateway.mjs":"feae698adf3af03339e649a43c539c45206cddd2"};
const sources=Object.fromEntries(Object.entries(hashes).map(([p,h])=>{const s=readFileSync(join(process.argv[2]??".",p),"utf8");assert.equal(createHash("sha1").update("blob "+Buffer.byteLength(s)+"\0").update(s).digest("hex"),h);return [p,s]}));
const compile=(s,n,ports={})=>new Function(...Object.keys(ports),s.replace(/^import .*;\n/gm,"").replace(/^export /gm,"")+"\nreturn "+n)(...Object.values(ports));
const graph=compile(sources["tools/local_route_design.mjs"],"compileLocalRouteDesign")(JSON.parse(sources["data/world/local_route_design.json"]));
const travel=compile(sources["tools/local_travel_interval.mjs"],"{stageLocalTravelInterval,localTravelRemainingMs}");
const ports={...compile(sources["tools/b2_training.mjs"],"{validTrainingReceipt,isBalancePractice,FOUNDATION_REQUIRED,trainingRows,isTrainingPractice,advanceFoundation,controlSpacingRemaining}"),...compile(sources["tools/b2_wait.mjs"],"{MINUTE_WAIT_ROW,isMinuteWait,validMinuteWaitReceipt}"),...compile(sources["tools/b2_whisper.mjs"],"{messageRows,isB2Message}"),...compile(sources["tools/world_calendar.mjs"],"{fromTick,MAX_TICK}")};
const orig=sources["tools/b2_chronicle.mjs"];
const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,"source drift: "+a);return s.replace(a,b)};
let proposed=replace(orig,"['Apartment B2','Upper-floor landing','Building lobby']","['Apartment B2','Upper-floor landing','Building lobby','Building entrance']");
proposed=replace(proposed,"['LOC-0001','LOC-0002','LOC-0003'],routes=['RTE-0001','RTE-0002']","['LOC-0001','LOC-0002','LOC-0003','LOC-0004'],routes=['RTE-0001','RTE-0002','RTE-0003']");
proposed=replace(proposed,"const completed=entries.length===2;","const completed=visited.has(2);");
const project0=compile(orig,"projectB2Exploration",ports),project1=compile(proposed,"projectB2Exploration",ports);
const ca=sources["mobile/chronicle_actions.mjs"];let ca1=replace(ca," 'Upper-floor landing':{row:'TRAVEL',labels:['Walk toward Building lobby']},"," 'Upper-floor landing':{row:'TRAVEL',labels:['Walk toward Building lobby']},\n 'Building entrance':{row:'RETURN',labels:['Return toward Building lobby']},");
const act0=compile(ca,"chronicleAction"),act1=compile(ca1,"chronicleAction");
const version="gregorian-ms-v1",scope={world_id:"M1A-FIX",actor_id:"FIX-P",epoch_id:"E-M1"},names=["Apartment B2","Upper-floor landing","Building lobby","Building entrance"],ids=names.map((_,i)=>"LOC-000"+(i+1));
let clock=0,segments=[],position=0,transit=null;const snapshots={};
function begin(to){const route_id="RTE-000"+(Math.min(position,to)+1);transit={calendar_version:version,route_id,from:ids[position],to:ids[to],mode:"walk",started_ms:clock,last_ms:clock,progress_mm:0,carry:0,paused:false};}
function advance(row,duration){const old=transit,result=travel.stageLocalTravelInterval(graph,old,{calendar_version:version,start_ms:clock,end_ms:clock+duration,rate_mm_per_s:1000,can_traverse:true,resume:old.paused,interrupt_at_end:true});const effect=result.transit?{kind:"travel_progress",traversed_mm:result.advanced_mm,remaining_mm:graph.route(old.route_id).distance_m*1000-result.transit.progress_mm}:{kind:"arrival",location_label:names[ids.indexOf(result.location_id)]};const receipt={...scope,content_version:"m1a-demo-v1",receipt_id:"RCPT-"+segments.length,source_row_id:row,source_choice_id:row+"-"+segments.length,start_ms:clock,end_ms:clock+duration,resulting_public_head:{actor_visible_revision:segments.length+1},own_effects:[effect],outcome:result.transit?"interrupted":"completed"};clock+=duration;segments.push({receipt_bytes:JSON.stringify(receipt)});transit=result.transit;if(!transit)position=ids.indexOf(result.location_id);return result;}
function snapshot(key){const view={...scope,now_ms:clock,actor_visible_revision:segments.length,choices:[],location:transit?{route_id:transit.route_id,traversed_mm:transit.progress_mm,remaining_mm:graph.route(transit.route_id).distance_m*1000-transit.progress_mm}:{anchor_id:ids[position],label:names[position]}};snapshots[key]={view,segments:[...segments]};}
function leg(to,steps,row="TRAVEL"){begin(to);steps.forEach((ms,i)=>advance(i?"RESUME":row,ms));}
leg(1,[3000,3000]);leg(2,[3000,3000,3000]);snapshot("lobby");begin(3);advance("TRAVEL",3000);snapshot("partial");advance("RESUME",3000);
let overshoot=false;try{advance("RESUME",3000)}catch(e){overshoot=e instanceof RangeError;}
const exact=travel.localTravelRemainingMs(graph,{...transit,paused:false},1000);advance("RESUME",exact);snapshot("entrance");leg(2,[3000,3000,2000],"RETURN");snapshot("return");
const results=[];const check=(name,ok)=>{results.push({name,ok:!!ok});assert.ok(ok,name)};
const p=(fn,key)=>fn(snapshots[key].view,snapshots[key].segments,"E-M1");
check("existing lobby completion preserved",JSON.stringify(p(project0,"lobby"))===JSON.stringify(p(project1,"lobby"))&&p(project0,"lobby").journal.objective.status==="completed");
check("fixed 3-second last interval rejected by actual reducer",overshoot);
check("remaining duration exactly 2000 ms",exact===2000);
check("baseline rejects newly authorized partial route",p(project0,"partial")===null);
check("baseline rejects arrival at entrance",p(project0,"entrance")===null);
check("proposed partial route scoped 5000 mm",p(project1,"partial")?.map.remaining_mm===5000);
check("entrance arrival and objective preserved",p(project1,"entrance")?.map.current==="Building entrance"&&p(project1,"entrance")?.journal.objective.status==="completed");
check("return to lobby retains historical entrance",p(project1,"return")?.map.current==="Building lobby"&&p(project1,"return")?.map.locations.some(x=>x.id==="LOC-0004"));
check("round trip exact distance 31000 mm",p(project1,"return")?.activity.walked_mm===31000);
const bad={...snapshots.entrance.view,location:{anchor_id:"LOC-0008",label:"Grocery store"}};check("unreached grocery rejected",project1(bad,snapshots.entrance.segments,"E-M1")===null);
const s={view:{location:"Building entrance",revision:8,choices:[{id:"RETURN-8",label:"Return toward Building lobby"}]},journal:{observationObjective:{status:"available",instruction:"Return to the lobby when you are ready."}}};
check("existing observation return shortcut absent",act0(s,"observation")===null);
check("proposed shortcut only uses admitted return",act1(s,"observation")?.id==="RETURN-8");
check("stale shortcut denied",act1({...s,view:{...s.view,revision:9}},"observation")===null);
const gateway=sources["tools/m1a_demo_gateway.mjs"];check("gateway stage and audit both fix movement duration",gateway.includes("start+(move?3000:")&&gateway.includes("start+(isMove?3000:"));
console.log(JSON.stringify({results,clock,exact,entrance:p(project1,"entrance").map,returned:p(project1,"return").activity},null,2));
console.log("14/14 expected scoped findings confirmed. No gateway commits, SQLite, or Android.");
