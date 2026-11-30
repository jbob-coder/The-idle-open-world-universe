import {readFileSync} from 'node:fs';
import {compileLocalRouteDesign} from './local_route_design.mjs';
const load=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const catalog=JSON.parse(load('../data/world/local_route_design.json'));
const source=load('../docs/WORLD.md');
const equal=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error("values differ: "+JSON.stringify([a,b]))};
const ok=x=>{if(!x)throw Error("assertion failed")};
const clone=x=>JSON.parse(JSON.stringify(x));
const rejects=f=>{let failed=false;try{f()}catch(e){if(!(e instanceof TypeError))throw e;failed=true}ok(failed)};
const graph=compileLocalRouteDesign(catalog);
const tests=[
["exact source topology and names",()=>{
 const locations=[],routes=[];
 for(const line of source.split("\n")){
  const p=line.split("|").slice(1,-1).map(x=>x.trim());
  if(/^LOC-\d{4}$/.test(p[0]??"")){
   if(p.length===7)locations.push([p[0],p[1],p[5],p[0]==="LOC-0001"?"dwelling":"anchor"]);
   else if(p.length===8){locations.push([p[0],p[1],null,"dwelling"]);routes.push([p[6],p[5],p[0],Number(p[7]),["walk"]]);}
  }else if(/^RTE-\d{4}$/.test(p[0]??""))routes.push([p[0],p[1],p[2],Number(p[3]),p[4].split("/").map(x=>x==="road vehicle"?"road_vehicle":x)]);
 }
 equal(catalog.locations.map(l=>[l.id,l.name,l.area,l.kind]),locations);
 equal(catalog.routes.map(r=>[r.id,r.from,r.to,r.distance_m,r.modes]),routes.sort((a,b)=>a[0].localeCompare(b[0])));
 equal([graph.location_count,graph.route_count],[26,25]);
}],
["all seven B2 distances and reverse",()=>{
 for(const [id,d] of [[8,353],[9,403],[10,383],[11,453],[12,533],[13,753],[14,283]]){
  const dest="LOC-"+String(id).padStart(4,"0");
  equal(graph.designDistance("LOC-0001",dest),d);equal(graph.designDistance(dest,"LOC-0001"),d);
 }
}],
["50 directed design legs, access unresolved",()=>{
 const legs=catalog.locations.flatMap(l=>graph.designLegsFrom(l.id));equal(legs.length,50);
 ok(legs.every(l=>l.access==="unresolved"));
 for(const r of catalog.routes){equal(legs.filter(l=>l.route_id===r.id).length,2);}
}],
["stairs and vehicles do not invent connectivity",()=>{
 equal(graph.designLegsFrom("LOC-0002").find(x=>x.route_id==="RTE-0002").requires_stairs,true);
 equal(graph.designDistance("LOC-0001","LOC-0003","road_vehicle"),null);
 equal(graph.designDistance("LOC-0005","LOC-0013","road_vehicle"),630);
 equal(graph.designDistance("LOC-0005","LOC-0008","road_vehicle"),null);
}],
["residence paths do not imply access",()=>{
 equal(graph.location("LOC-0015").kind,"dwelling");
 equal(graph.designDistance("LOC-0015","LOC-0001"),20);
 equal(graph.designLegsFrom("LOC-0015")[0].access,"unresolved");
 equal(graph.designLegsFrom("LOC-0015").length,1);
}],
["no implicit routes, unknown IDs and self distance",()=>{
 equal(graph.designLegsFrom("LOC-9999"),[]);equal(graph.route("RTE-9999"),null);
 equal(graph.designDistance("LOC-9999","LOC-0001"),null);
 equal(graph.designDistance("LOC-0001","LOC-0001"),0);
 equal(graph.designDistance("LOC-0001","LOC-0002","teleport"),null);
 ok(!graph.designLegsFrom("LOC-0001").some(l=>l.to==="LOC-0003"));
}],
["duplicate IDs, pairs, invalid endpoints and disconnected graph rejected",()=>{
 for(const change of [c=>c.locations.push(c.locations[0]),c=>c.routes.push(c.routes[0]),c=>c.routes.push({...c.routes[0],id:"RTE-9999",from:c.routes[0].to,to:c.routes[0].from}),c=>c.routes[0].to="LOC-9999",c=>c.routes.pop()]){
  const c=clone(catalog);change(c);rejects(()=>compileLocalRouteDesign(c));
 }
}],
["invalid distances, modes, direction and automatic access rejected",()=>{
 for(const patch of [{distance_m:0},{distance_m:1.5},{modes:["walk","walk"]},{modes:["teleport"]},{direction:"one_way"},{access:"allowed"}]){
  const c=clone(catalog);Object.assign(c.routes[0],patch);rejects(()=>compileLocalRouteDesign(c));
 }
}],
["unknown fields and accessor inputs rejected",()=>{
 const a=clone(catalog);a.routes[0].private=true;rejects(()=>compileLocalRouteDesign(a));
 const b=clone(catalog);let reads=0;Object.defineProperty(b.routes[0],"distance_m",{enumerable:true,get(){reads++;return 6}});rejects(()=>compileLocalRouteDesign(b));equal(reads,0);
 const c=clone(catalog);delete c.routes[0];rejects(()=>compileLocalRouteDesign(c));
}],
["compiled graph snapshots and returned records immutable",()=>{
 const c=clone(catalog),g=compileLocalRouteDesign(c);c.routes[0].distance_m=99;c.routes[0].modes.push("road_vehicle");
 equal(g.route("RTE-0001").distance_m,6);equal(g.route("RTE-0001").modes,["walk"]);
 ok(Object.isFrozen(g)&&Object.isFrozen(g.route("RTE-0001"))&&Object.isFrozen(g.route("RTE-0001").modes)&&Object.isFrozen(g.designLegsFrom("LOC-0001"))&&Object.isFrozen(g.designLegsFrom("LOC-0001")[0]));
}]
];
for(const [name,fn] of tests){fn();console.log("PASS "+name)}
console.log(tests.length+"/"+tests.length+" passed");
