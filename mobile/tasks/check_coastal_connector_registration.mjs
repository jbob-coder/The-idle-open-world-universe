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
const data=JSON.parse(readFileSync(new URL('./coastal_connector_registration_v1.json',import.meta.url)));
function runNewChecks(data,roads,anchors,buildings,routes,surfaces,build){
 const all=[...roads,...data.roads],a=anchors.map(x=>x.id==="LOC-0012"?{...x,road_ids:[...x.road_ids,...data.anchor_road_additions[0].add_road_ids]}:x);
 const g=build(all,a,buildings,routes,data.junctions);
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const on=(p,a,b)=>Math.abs(cross(a,b,p))<1e-7&&p[0]>=Math.min(a[0],b[0])-1e-7&&p[0]<=Math.max(a[0],b[0])+1e-7&&p[1]>=Math.min(a[1],b[1])-1e-7&&p[1]<=Math.max(a[1],b[1])+1e-7;
 const inside=(p,poly)=>{let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[j],b=poly[i];if(on(p,a,b))return true;if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit}return hit};
 const intersects=(a,b,c,d)=>(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)||on(a,c,d)||on(b,c,d)||on(c,a,b)||on(d,a,b);
 const avoids=(line,poly)=>line.slice(1).every((p,i)=>!inside(p,poly)&&!inside(line[i],poly)&&poly.every((c,j)=>!intersects(line[i],p,c,poly[(j+1)%poly.length])));
 const reject=(j,rr=routes)=>{try{build(all,a,buildings,rr,j);return false}catch{return true}};
 const component=id=>g.components.find(c=>c.node_ids.includes(id));
 return [
 ["ten road traces",new Set(g.edges.map(x=>x.road_id)).size===10],
 ["sixteen nodes fourteen edges",g.nodes.length===16&&g.edges.length===14],
 ["two connected groups",g.components.length===2],
 ["residential-to-town candidate path",component("LOC-0005")===component("LOC-0006")&&g.route_audit.find(x=>x.id==="RTE-0005").assessment==="candidate_trace_connected"],
 ["original coastal route stays connected",g.route_audit.find(x=>x.id==="RTE-0011").assessment==="candidate_trace_connected"],
 ["bridge remains separate",g.components.some(c=>c.road_ids.join(",")==="ROAD-0004")],
 ["only two candidate-connected routes",g.route_audit.filter(x=>x.assessment==="candidate_trace_connected").length===2],
 ["all twenty-five routes retained",g.route_audit.length===25&&g.route_audit.every(x=>x.navigation_certified===false&&x.distance_m===null)],
 ["road-only junction IDs separate",data.junctions.every(j=>j.id.startsWith("JCT-")&&g.nodes.some(n=>n.id===j.id)&&!anchors.some(a=>a.id===j.id))],
 ["no roof crossings by new traces",data.roads.every(r=>buildings.every(b=>avoids(r.line_px,b.roof_outline_px)))],
 ["no sampled water crossings",data.roads.every(r=>surfaces.filter(s=>s.kind==="water").every(s=>avoids(r.line_px,s.polygon)))],
 ["no unsupported highway turn",data.holds.length===1&&data.roads.every(r=>r.line_px.every(p=>p[1]>=491))],
 ["external anchor amendment matches base",JSON.stringify(anchors.find(a=>a.id==="LOC-0012").road_ids)===JSON.stringify(data.anchor_road_additions[0].expected_road_ids)],
 ["reject duplicate road-only junction",reject([...data.junctions,data.junctions[0]])],
 ["reject off-road junction",reject(data.junctions.map((j,i)=>i===0?{...j,pin_px:[400,500]}:j))],
 ["reject gameplay route to road-only junction",reject(data.junctions,[...routes,{id:"RTE-9999",from:"LOC-0005",to:"JCT-0001"}])],
 ["no implicit metric/access certification",!g.navigation_certified&&g.edges.every(x=>x.distance_m===null&&x.travel_time_s===null&&x.access==="unverified")],
 ["deterministic output",JSON.stringify(g)===JSON.stringify(build(all,a,buildings,routes,data.junctions))]
 ];
}
for(const [name,passed] of runNewChecks(data,[...t.roads,b.road,...n.roads,...e.roads],e.external_anchors,[...t.buildings,...n.buildings,...s.buildings],w.routes,[...t.surface_patches.filter(s=>s.id!=='SURF-0003'),...e.surface_patches],buildCandidateRoadGraph))test(name,()=>assert.equal(passed,true));
