// Review-only image-space road topology; no implied access, direction, scale, or gameplay navigation.
export function buildCandidateRoadGraph(roads,anchors,buildings,routes,junctions=[]){
 const need=(ok,msg)=>{if(!ok)throw new Error(msg)};
 const sorted=xs=>[...xs].sort((a,b)=>a.id.localeCompare(b.id));
 const index=(xs,prefix)=>{need(Array.isArray(xs),"missing inventory");const m=new Map();for(const x of xs){need(typeof x?.id==="string"&&x.id.startsWith(prefix)&&!m.has(x.id),"invalid or duplicate ID");m.set(x.id,x)}return m};
 const pvalid=p=>Array.isArray(p)&&p.length===2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[0]>=0&&p[0]<1536&&p[1]>=0&&p[1]<1024;
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const EPS=1e-7;
 const roadMap=index(roads,"ROAD-"),anchorMap=index(anchors,"LOC-"),buildingMap=index(buildings,"BLD-"),routeMap=index(routes,"RTE-");
 const junctionMap=index(junctions,"JCT-");
 for(const j of junctionMap.values())need(j.kind==="road_junction"&&j.road_ids?.length>=2,"invalid road-only junction");
 const owners=new Map();
 for(const b of buildingMap.values()){
  need(Array.isArray(b.location_ids)&&b.location_ids.length>0,"missing building locations");
  for(const id of b.location_ids){need(typeof id==="string"&&id.startsWith("LOC-")&&!owners.has(id)&&!anchorMap.has(id),"ambiguous location ownership");owners.set(id,b.id)}
 }
 const measured=new Map();
 for(const r of roadMap.values()){
  need(Array.isArray(r.line_px)&&r.line_px.length>=2&&Array.from(r.line_px).every(pvalid),"invalid road trace");
  const cumulative=[0];
  for(let i=1;i<r.line_px.length;i++){const d=distance(r.line_px[i-1],r.line_px[i]);need(d>EPS,"degenerate road segment");cumulative.push(cumulative.at(-1)+d)}
  measured.set(r.id,{road:r,cumulative,stops:[]});
 }
 const nodes=new Map();
 function putNode(id,p,kind){
  const old=nodes.get(id);need(!old||distance(old.pin_px,p)<=EPS,"conflicting node coordinate");
  if(!old)nodes.set(id,{id,pin_px:[...p],kind});
 }
 function station(m,p){
  const hits=[];
  for(let i=0;i<m.road.line_px.length-1;i++){
   const a=m.road.line_px[i],b=m.road.line_px[i+1],dx=b[0]-a[0],dy=b[1]-a[1],len=distance(a,b);
   const f=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(len*len);
   if(f>=-EPS&&f<=1+EPS&&distance(p,[a[0]+dx*f,a[1]+dy*f])<=EPS){
    const v=m.cumulative[i]+Math.max(0,Math.min(1,f))*len;
    if(!hits.some(x=>Math.abs(x-v)<=EPS))hits.push(v);
   }
  }
  need(hits.length===1,"junction off road or ambiguous station");return hits[0];
 }
 for(const a of [...anchorMap.values(),...junctionMap.values()]){
  need(pvalid(a.pin_px)&&Array.isArray(a.road_ids)&&new Set(a.road_ids).size===a.road_ids.length&&a.road_ids.every(id=>roadMap.has(id)),"invalid anchor reference");
  if(a.kind!=="road_junction")continue;
  need(a.road_ids.length>0,"junction without road");
  putNode(a.id,a.pin_px,"declared_candidate_junction");
  for(const id of a.road_ids){const m=measured.get(id);m.stops.push({id:a.id,station:station(m,a.pin_px)})}
 }
 const edges=[];
 for(const r of sorted(roads)){
  const m=measured.get(r.id),last=m.cumulative.at(-1);
  for(const [suffix,at,p] of [["start",0,r.line_px[0]],["end",last,r.line_px.at(-1)]]){
   if(!m.stops.some(x=>Math.abs(x.station-at)<=EPS)){const id=`${r.id}:${suffix}`;putNode(id,p,"unconnected_trace_endpoint");m.stops.push({id,station:at})}
  }
  m.stops.sort((a,b)=>a.station-b.station||a.id.localeCompare(b.id));
  for(let i=1;i<m.stops.length;i++){
   const a=m.stops[i-1],b=m.stops[i];need(b.station-a.station>EPS,"multiple junctions at same road station");
   edges.push({id:`${r.id}:${a.id}>${b.id}`,road_id:r.id,from:a.id,to:b.id,from_station_px:a.station,to_station_px:b.station,length_px:b.station-a.station,distance_m:null,travel_time_s:null,access:"unverified",direction:"unverified"});
  }
 }
 const adj=new Map([...nodes.keys()].map(id=>[id,[]]));
 for(const edge of edges){adj.get(edge.from).push({node:edge.to,edge});adj.get(edge.to).push({node:edge.from,edge})}
 const componentOf=new Map(),components=[];
 for(const id of [...nodes.keys()].sort()){
  if(componentOf.has(id))continue;
  const members=[],queue=[id];componentOf.set(id,id);
  for(let i=0;i<queue.length;i++){const v=queue[i];members.push(v);for(const link of adj.get(v)){if(!componentOf.has(link.node)){componentOf.set(link.node,id);queue.push(link.node)}}}
  components.push({id,node_ids:members.sort(),road_ids:[...new Set(edges.filter(e=>componentOf.get(e.from)===id).map(e=>e.road_id))].sort()});
 }
 const route_audit=sorted([...routeMap.values()]).map(r=>{
  need((owners.has(r.from)||anchorMap.has(r.from))&&(owners.has(r.to)||anchorMap.has(r.to))&&r.from!==r.to,"unknown route endpoint");
  let reason;
  if(owners.has(r.from)||owners.has(r.to))reason=owners.has(r.from)&&owners.get(r.from)===owners.get(r.to)?"interior_or_entrance_unverified":"building_access_unverified";
  else if(!nodes.has(r.from)||!nodes.has(r.to))reason="external_access_connector_unverified";
  else if(componentOf.get(r.from)!==componentOf.get(r.to))reason="disconnected_road_traces";
  else reason="candidate_trace_connected";
  return {id:r.id,from:r.from,to:r.to,assessment:reason,distance_m:null,travel_time_s:null,navigation_certified:false};
 });
 return {version:"coastal-road-graph-candidate-v1",status:"review_only_not_runtime",units:"px",navigation_certified:false,nodes:sorted([...nodes.values()]),edges,components,route_audit};
}
