// Independent M1 scope characterization: execute extracted gateway admission functions
// and real structural route/training/wait/layout modules, not committed simulation.
// Run node check_local_life_scope.mjs <exact-candidate-checkout>
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const paths=["tools/m1a_demo_gateway.mjs","tools/local_route_design.mjs","data/world/local_route_design.json","tools/b2_training.mjs","tools/b2_wait.mjs","mobile/story_reference_layout.mjs"];
const hashes=["feae698adf3af03339e649a43c539c45206cddd2","714194b72e0156e99510f2722ce0d8805f01737c","1213d7db3dbbbfef43ed3ed77cc376dcbd0b7e83","7672c57c9a519a27e34857667fa6f16998fe1b90","7ea512735fa3c4c2df43b34550028958d63b1d37","ea41ea2957a67039f0f6f9117f20187b06d7164f"];
const [gateway,route,data,training,wait,layout]=paths.map((p,i)=>{const s=readFileSync(join(process.argv[2]??".",p),"utf8");assert.equal(createHash("sha1").update("blob "+Buffer.byteLength(s)+"\0").update(s).digest("hex"),hashes[i]);return s});
const load=(s,n)=>new Function(s.replace(/^export /gm,"")+"\nreturn "+n)();
const graph=load(route,"compileLocalRouteDesign")(JSON.parse(data)),train=load(training,"{BALANCE_PRACTICE_ROW,BALANCE_PRACTICE_MS,canPracticeBalance,CONTROL_PRACTICE_ROW,canPracticeTraining,controlSpacingRemaining,advanceFoundation}"),w=load(wait,"{MINUTE_WAIT_ROW,MINUTE_WAIT_MS,canWaitMinute}"),story=load(layout,"storyActionRows");
const legSource=gateway.slice(gateway.indexOf(" const nextLeg="),gateway.indexOf(" // Clock-mode review fixture only"));
const availability=gateway.slice(gateway.indexOf(" function available("),gateway.indexOf(" function view("));
const accessSource=gateway.match(/^const accessible=.*$/m)[0];
const deps={graph,...train,...w,npcClock:true,MAX_TICK:Number.MAX_SAFE_INTEGER,playerId:"FIX-P",makeChoice:(world,row,label,ms)=>({id:row+"-"+world.revision,label,ms}),canObserve:()=>false,conversationWindow:()=>{throw Error("unexpected conversation")},opening:0,messageRows:[]};
const f=new Function(...Object.keys(deps),accessSource+"\n"+legSource+"\nconst routeAllowed=({route_id})=>accessible.has(route_id);\n"+availability+"\nreturn {nextLeg,available};")(...Object.values(deps));
const catalog=JSON.parse(data);let reachable=new Set(["LOC-0001"]),queue=["LOC-0001"];while(queue.length){let here=queue.shift();for(const row of ["TRAVEL","RETURN"]){let next=f.nextLeg(here,row);if(next&&!reachable.has(next[1])){reachable.add(next[1]);queue.push(next[1])}}}
const view=(location,foundation=0,lastControlEnd=null,transit=null,now_ms=120000)=>{const world={player:{location_id:location,transit},revision:0,now_ms};return f.available(world,false,null,null,null,null,new Set(),foundation,lastControlEnd)};
const rows=xs=>xs.map(c=>c.id.split("-")[0]);const checks=[];const check=(name,ok)=>{checks.push({name,ok:!!ok});assert.ok(ok,name)};
check("structural graph 26 locations/25 routes",graph.location_count===26&&graph.route_count===25);
check("all structural access unresolved",catalog.routes.every(r=>r.access==="unresolved"));
check("fixture exactly three reachable anchors",reachable.size===3&&reachable.has("LOC-0003"));
check("lobby has no onward travel",!rows(view("LOC-0003")).includes("TRAVEL"));
check("lobby return allowed",rows(view("LOC-0003")).includes("RETURN"));
check("apartment practice and minute wait",["TRAIN_BALANCE","WAIT_MINUTE"].every(x=>rows(view("LOC-0001")).includes(x)));
check("control starts unavailable",!rows(view("LOC-0001")).includes("TRAIN_CONTROL"));
let foundation=0;for(let i=0;i<3;i++)foundation=train.advanceFoundation(foundation,"TRAIN_BALANCE");check("three balance drills unlock control",rows(view("LOC-0001",foundation)).includes("TRAIN_CONTROL"));
check("control spacing 59,999 ms denies",!rows(view("LOC-0001",foundation,60001)).includes("TRAIN_CONTROL"));
check("control spacing 60,000 ms allows",rows(view("LOC-0001",foundation,60000)).includes("TRAIN_CONTROL"));
check("lobby no home practice/minute wait",!rows(view("LOC-0003",foundation)).some(x=>["TRAIN_BALANCE","TRAIN_CONTROL","WAIT_MINUTE"].includes(x)));
const home=view("LOC-0001",foundation),s=story({location:"Apartment B2",revision:0,choices:home});check("UI work and ability not falsely available",s.reference.filter(x=>["work","ability"].includes(x.key)).every(x=>x.kind==="unavailable"));check("physical training presented separately",s.additional.some(x=>x.id==="TRAIN_BALANCE-0")&&s.additional.some(x=>x.id==="TRAIN_CONTROL-0"));check("no player work/purchase action in reviewed home/lobby",![...home,...view("LOC-0003")].some(x=>/^(WORK|BUY|REST)-/.test(x.id)));
console.log(JSON.stringify({checks,reachable:[...reachable],unreachable:catalog.locations.filter(x=>!reachable.has(x.id)).map(x=>x.name),home:rows(home),lobby:rows(view("LOC-0003"))},null,2));
console.log("14/14 scoped checks passed; not committed simulation or Android.");
