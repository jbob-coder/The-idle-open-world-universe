import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileLocalRouteDesign} from './local_route_design.mjs';
import {createPublicRouteChoiceReview} from './public_route_choice_review.mjs';
import {stageLocalTravelInterval} from './local_travel_interval.mjs';
const catalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const graph=compileLocalRouteDesign(catalog);
const view={world_id:'M1A-FIX',epoch_id:'TEST-A05',actor_id:'FIX-P',revision:7,now_ms:1000,location_id:'LOC-0005',transit:null};
const granted=new Set(['RTE-0004','RTE-0005','RTE-0013']);
const adapter=createPublicRouteChoiceReview(graph,t=>granted.has(t.route_id));
const tests=[
 ['distinct public destinations',()=>{const rows=adapter.choices(view,1000);assert.deepEqual(rows.map(x=>x.token.to),['LOC-0004','LOC-0006','LOC-0014']);assert.equal(new Set(rows.map(x=>x.token.route_id)).size,3);}],
 ['default-denied and undisclosed routes',()=>{const seen=[];const a=createPublicRouteChoiceReview(graph,t=>{seen.push(t);return false});assert.deepEqual(a.choices(view,1000),[]);assert.ok(seen.every(t=>graph.location(t.to).kind==='anchor'));}],
 ['private dwellings excluded even with broad policy',()=>{const a=createPublicRouteChoiceReview(graph,()=>true);assert.ok(a.choices(view,1000).every(x=>graph.location(x.token.to).kind==='anchor'));}],
 ['accurate durations and original graph',()=>{const c=adapter.choices(view,1000).find(x=>x.token.route_id==='RTE-0013');assert.equal(c.distance_m,160);assert.equal(c.duration_ms,160000);assert.equal(c.first_interval_ms,3000);assert.equal(graph.route('RTE-0013').access,'unresolved');}],
 ['actual interval reducer, different rates',()=>{for(const rate of [700,1000,1400,3000]){const c=adapter.choices(view,rate).find(x=>x.token.to==='LOC-0014');const result=stageLocalTravelInterval(graph,c.transit,{calendar_version:'gregorian-ms-v1',start_ms:view.now_ms,end_ms:view.now_ms+c.duration_ms,rate_mm_per_s:rate,can_traverse:true,resume:false,interrupt_at_end:false});assert.equal(result.status,'arrived');assert.equal(result.location_id,'LOC-0014');assert.equal(result.advanced_mm,160000);}}],
 ['reverse route is explicit',()=>{const c=adapter.choices({...view,location_id:'LOC-0014'},1000);assert.equal(c.length,1);assert.equal(c[0].token.to,'LOC-0005');assert.equal(c[0].duration_ms,160000);}],
 ['scope and time mismatch rejected',()=>{const t=adapter.choices(view,1000)[0].token;for(const patch of [{epoch_id:'OTHER'},{actor_id:'OTHER'},{world_id:'OTHER'},{revision:8},{now_ms:1001},{location_id:'LOC-0006'}])assert.throws(()=>adapter.resolve({...view,...patch},1000,t));}],
 ['changed rate invalidates prepared selection',()=>{const t=adapter.choices(view,1000)[0].token;assert.throws(()=>adapter.resolve(view,1400,t));}],
 ['tampered target and extra field rejected',()=>{const t=adapter.choices(view,1000)[0].token;assert.throws(()=>adapter.resolve(view,1000,{...t,to:'LOC-0014'}));assert.throws(()=>adapter.resolve(view,1000,{...t,admin:true}));}],
 ['access revocation before selection',()=>{let allow=true;const a=createPublicRouteChoiceReview(graph,t=>allow&&t.route_id==='RTE-0013');const t=a.choices(view,1000)[0].token;allow=false;assert.throws(()=>a.resolve(view,1000,t));}],
 ['nonboolean or throwing authority fails closed',()=>{for(const policy of [()=>1,()=>null,()=>{throw Error('unavailable')}])assert.throws(()=>createPublicRouteChoiceReview(graph,policy).choices(view,1000));}],
 ['no extra choice during transit or zero mobility',()=>{assert.deepEqual(adapter.choices({...view,transit:{}},1000),[]);assert.deepEqual(adapter.choices(view,0),[]);}],
 ['calendar limit and invalid rate',()=>{assert.deepEqual(adapter.choices({...view,now_ms:315537897599999},1000),[]);assert.throws(()=>adapter.choices(view,-1));assert.throws(()=>adapter.choices(view,3001));}],
 ['prepare and resolve are immutable and side-effect free',()=>{const before=JSON.stringify(view);const rows=adapter.choices(view,1000);const c=adapter.resolve(view,1000,rows[0].token);assert.deepEqual(c,rows[0]);assert.equal(JSON.stringify(view),before);assert.ok(Object.isFrozen(rows)&&Object.isFrozen(c)&&Object.isFrozen(c.token)&&Object.isFrozen(c.transit));}]
];
for(const [name,fn] of tests){fn();console.log('PASS '+name);}
console.log(tests.length+'/'+tests.length+' passed');
