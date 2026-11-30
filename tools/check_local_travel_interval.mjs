import {readFileSync} from 'node:fs';
import {compileLocalRouteDesign} from './local_route_design.mjs';
import {localTravelRemainingMs,stageLocalTravelInterval} from './local_travel_interval.mjs';
const graph=compileLocalRouteDesign(JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8')));
const T=63924365100000,version="gregorian-ms-v1";
const leg=(patch={})=>({calendar_version:version,route_id:"RTE-0002",from:"LOC-0002",to:"LOC-0003",mode:"walk",started_ms:T,last_ms:T,progress_mm:0,carry:0,paused:false,...patch});
const interval=(s,a,b,patch={})=>stageLocalTravelInterval(graph,s,{calendar_version:version,start_ms:T+a,end_ms:T+b,rate_mm_per_s:1000,can_traverse:true,resume:s.paused,interrupt_at_end:false,...patch});
const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error("not equal: "+JSON.stringify([a,b]))};
const ok=x=>{if(!x)throw Error("assertion failed")};
const rejects=f=>{let caught=false;try{f()}catch(e){if(!(e instanceof RangeError))throw e;caught=true}ok(caught)};
const tests=[
["real 9m stair leg arrives at first sufficient millisecond",()=>{const s=leg();eq(localTravelRemainingMs(graph,s,1000),9000);const x=interval(s,0,9000);eq(x,{status:"arrived",elapsed_ms:9000,advanced_mm:9000,location_id:"LOC-0003",transit:null});}],
["partial travel and interruption never place actor at destination",()=>{const x=interval(leg(),0,3000,{interrupt_at_end:true});eq([x.status,x.location_id,x.transit.progress_mm,x.transit.paused],["interrupted",null,3000,true]);eq(localTravelRemainingMs(graph,x.transit,1000),null);}],
["explicit resume after unrelated activity gives no distance for gap",()=>{const p=interval(leg(),0,3000,{interrupt_at_end:true}).transit;rejects(()=>interval(p,8000,9000,{resume:false}));const x=interval(p,8000,14000);eq([x.status,x.advanced_mm,x.elapsed_ms,x.location_id],["arrived",6000,6000,"LOC-0003"]);}],
["active intervals contiguous; closed route and impossible resume reject",()=>{const s=leg();for(const f of [()=>interval(s,1,2),()=>interval(s,0,100,{can_traverse:false}),()=>interval(s,0,100,{resume:true}),()=>interval(s,0,9001)])rejects(f);}],
["fractional progress is partition invariant and rate may change",()=>{const s=leg();const whole=interval(s,0,1234,{rate_mm_per_s:1234}).transit;let p=s;for(const [a,b] of [[0,1],[1,17],[17,999],[999,1234]])p=interval(p,a,b,{rate_mm_per_s:1234}).transit;eq(p,whole);eq([p.progress_mm,p.carry],[1522,756]);const z=interval(p,1234,1235,{rate_mm_per_s:244}).transit;eq([z.progress_mm,z.carry],[1523,0]);}],
["fractional endpoint and simultaneous interruption resolve arrival",()=>{const s=leg(),n=localTravelRemainingMs(graph,s,1234);const p=interval(s,0,n-1,{rate_mm_per_s:1234}).transit;eq(localTravelRemainingMs(graph,p,1234),1);eq(interval(p,n-1,n,{rate_mm_per_s:1234,interrupt_at_end:true}).status,"arrived");}],
["reverse authored leg valid but unsupported modes and false endpoints reject",()=>{const s=leg({from:"LOC-0003",to:"LOC-0002"});eq(interval(s,0,9000).location_id,"LOC-0002");for(const patch of [{mode:"road_vehicle"},{to:"LOC-0001"},{route_id:"RTE-9999"}])rejects(()=>interval(leg(patch),0,1));}],
["no implicit access or motion at zero rate",()=>{eq(localTravelRemainingMs(graph,leg(),0),null);rejects(()=>interval(leg(),0,1,{rate_mm_per_s:0}));rejects(()=>interval(leg(),0,1,{can_traverse:undefined}));}],
["invalid carry, time, version and overshoot reject",()=>{for(const patch of [{carry:1000},{progress_mm:9000},{started_ms:T+1},{calendar_version:"legacy"},{last_ms:315537897600000}])rejects(()=>localTravelRemainingMs(graph,leg(patch),1000));rejects(()=>localTravelRemainingMs(graph,leg({started_ms:315537897599998,last_ms:315537897599998}),1000));}],
["exact large intermediate arithmetic clamps safely to endpoint",()=>{eq(localTravelRemainingMs(graph,leg(),Number.MAX_SAFE_INTEGER),1);eq(interval(leg(),0,1,{rate_mm_per_s:Number.MAX_SAFE_INTEGER}).advanced_mm,9000);}],
["staged result immutable and rejected stage leaves source intact",()=>{const s=leg(),before=JSON.stringify(s);const x=interval(s,0,1);ok(Object.isFrozen(x)&&Object.isFrozen(x.transit));rejects(()=>interval(s,0,10000));eq(JSON.stringify(s),before);}],
["data-only fields reject accessor and unknown property",()=>{const s=leg();let reads=0;Object.defineProperty(s,"progress_mm",{enumerable:true,get(){reads++;return 0}});rejects(()=>localTravelRemainingMs(graph,s,1000));eq(reads,0);rejects(()=>localTravelRemainingMs(graph,{...leg(),secret:true},1000));}]
];
for(const [name,fn] of tests){fn();console.log("PASS "+name)}
console.log(tests.length+"/"+tests.length+" passed");
