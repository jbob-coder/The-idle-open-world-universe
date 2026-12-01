import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildCandidateRoadGraph} from './coastal_road_graph_candidate.mjs';
const sources=[
  [
    "./coastal_visual_trace_v1.json",
    "7a47241973ad04f77c9218238c75d0953c30124b"
  ],
  [
    "./coastal_bridge_visual_trace_v1.json",
    "49b0c8b47b423ed61f6dbc3e3e1db84f535f1884"
  ],
  [
    "./coastal_b2_registration_v1.json",
    "50607b0ad15cb84cfb4139a8c50f12f5516d995a"
  ],
  [
    "./coastal_services_registration_v1.json",
    "42179614cb78e3b4c379861ad91394016eea7c88"
  ],
  [
    "./coastal_external_registration_v1.json",
    "3e50a77fae989918a7b5df455e9c17a1fab60ab3"
  ],
  [
    "../../data/world/local_route_design.json",
    "1213d7db3dbbbfef43ed3ed77cc376dcbd0b7e83"
  ]
];
const [t,b,n,s,e,w]=sources.map(([path,sha])=>{const bytes=readFileSync(new URL(path,import.meta.url));assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),sha);return JSON.parse(bytes)});
function runChecks(roads,anchors,buildings,routes,build){
 const clone=x=>JSON.parse(JSON.stringify(x)),args=[roads,anchors,buildings,routes],before=JSON.stringify(args),g=build(...args);
 const reject=mut=>{const d=clone(args);mut(d);try{build(...d);return false}catch{return true}};
 const get=id=>g.route_audit.find(r=>r.id===id);
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const comp=id=>g.components.find(c=>c.node_ids.includes(id));
 const disconnected=build([{id:"ROAD-X",line_px:[[0,0],[10,10]]},{id:"ROAD-Y",line_px:[[10,10],[20,0]]}],[],[],[]);
 const crossing=build([{id:"ROAD-X",line_px:[[0,0],[10,10]]},{id:"ROAD-Y",line_px:[[0,10],[10,0]]}],[],[],[]);
 return [
 ["all seven roads represented",new Set(g.edges.map(e=>e.road_id)).size===7],
 ["14 nodes and nine edges",g.nodes.length===14&&g.edges.length===9],
 ["five disconnected components",g.components.length===5],
 ["explicit residential junction connects only declared roads",same(comp("LOC-0005").road_ids,["ROAD-0003","ROAD-0005"])],
 ["coastal junction connects town and waterfront",same(comp("LOC-0012").road_ids,["ROAD-0006","ROAD-0007"])&&comp("LOC-0006")===comp("LOC-0012")],
 ["bridge stays isolated",g.components.some(c=>same(c.road_ids,["ROAD-0004"]))],
 ["all 25 route IDs retained",same(g.route_audit.map(r=>r.id),routes.map(r=>r.id).sort())],
 ["B2 internal link not certified",get("RTE-0001").assessment==="interior_or_entrance_unverified"],
 ["B2 entrance access unresolved",get("RTE-0004").assessment==="building_access_unverified"],
 ["residential-to-town gap detected",get("RTE-0005").assessment==="disconnected_road_traces"],
 ["bus stop not silently snapped",get("RTE-0006").assessment==="external_access_connector_unverified"],
 ["town-to-coastal candidate trace connected",get("RTE-0011").assessment==="candidate_trace_connected"],
 ["harbor access not silently snapped",get("RTE-0012").assessment==="external_access_connector_unverified"],
 ["only one legacy route has trace connectivity",g.route_audit.filter(r=>r.assessment==="candidate_trace_connected").length===1],
 ["edge lengths conserve trace length",roads.every(r=>Math.abs(g.edges.filter(e=>e.road_id===r.id).reduce((s,e)=>s+e.length_px,0)-r.line_px.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-r.line_px[i][0],p[1]-r.line_px[i][1]),0))<1e-7)],
 ["no implicit shared-endpoint connection",disconnected.components.length===2],
 ["no implicit crossing connection",crossing.components.length===2],
 ["off-road junction rejected",reject(d=>d[1].find(a=>a.id==="LOC-0005").pin_px=[420,530])],
 ["unknown road rejected",reject(d=>d[1][0].road_ids.push("ROAD-9999"))],
 ["duplicate junction ID rejected",reject(d=>d[1].push(d[1][0]))],
 ["duplicate building location rejected",reject(d=>d[2][1].location_ids.push(d[2][0].location_ids[0]))],
 ["duplicate road station rejected",reject(d=>d[1].push({...d[1][0],id:"LOC-9999"}))],
 ["degenerate road rejected",reject(d=>d[0][0].line_px[1]=d[0][0].line_px[0])],
 ["unknown route endpoint rejected",reject(d=>d[3][0].to="LOC-9999")],
 ["deterministic under reordered input",same(g,build([...roads].reverse(),[...anchors].reverse(),[...buildings].reverse(),[...routes].reverse()))],
 ["no mutation or metric claims",before===JSON.stringify(args)&&!g.navigation_certified&&g.edges.every(e=>e.distance_m===null&&e.travel_time_s===null)&&g.route_audit.every(r=>!r.navigation_certified&&r.distance_m===null)]
 ];
}
for(const [name,passed] of runChecks([...t.roads,b.road,...n.roads,...e.roads],e.external_anchors,[...t.buildings,...n.buildings,...s.buildings],w.routes,buildCandidateRoadGraph))test(name,()=>assert.equal(passed,true));
