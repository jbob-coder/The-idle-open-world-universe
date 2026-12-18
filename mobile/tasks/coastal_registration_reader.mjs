// GS-MAP-001/002: review-only consolidation; never pass this image-space data to the metric event projector.
export function compileCoastalRegistration(documents){
 const need=(ok,reason)=>{if(!ok)throw new Error(reason)};
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const copy=x=>JSON.parse(JSON.stringify(x));
 need(Array.isArray(documents)&&documents.length===7,"invalid bundle");
 const [legacy,trace,bridge,b2,services,external,world]=copy(documents);
 const versions=["coastal-image-registration-v2-candidate","coastal-visual-trace-v1","coastal-bridge-visual-trace-v1","coastal-b2-registration-v1","coastal-services-registration-v1","coastal-external-registration-v1"];
 const {width,height}=legacy.reference;
 const image=trace.source.image_sha256;
 need(width===1536&&height===1024&&legacy.reference.meters_per_pixel===null,"invalid legacy frame");
 need(/^[a-f0-9]{64}$/.test(image),"invalid image fingerprint");
 for(let i=0;i<6;i++)need(documents[i].version===versions[i]&&documents[i].status==="review_only_not_runtime","invalid source version/status");
 for(const d of [trace,bridge,b2,services,external])need(d.source.width===width&&d.source.height===height&&d.source.image_sha256===image&&d.source.units==="px"&&d.source.origin==="top_left","incompatible image frame");
 const point=p=>Array.isArray(p)&&p.length===2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[0]>=0&&p[0]<width&&p[1]>=0&&p[1]<height;
 const index=(items,prefix)=>{need(Array.isArray(items),"missing inventory");const m=new Map();for(const item of items){need(typeof item?.id==="string"&&new RegExp("^"+prefix+"-[0-9]{4}$").test(item.id)&&!m.has(item.id),"invalid or duplicate "+prefix+" ID");m.set(item.id,item)}return m};
 const old=index(legacy.locations,"LOC"),actual=index(world.locations,"LOC"),routes=index(legacy.routes,"RTE"),actualRoutes=index(world.routes,"RTE");
 need(old.size===actual.size&&routes.size===actualRoutes.size,"legacy inventory mismatch");
 for(const a of old.values()){const w=actual.get(a.id);need(w&&a.name===w.name&&a.kind===w.kind&&point(a.pin_px),"legacy location mismatch")}
 for(const r of routes.values()){const w=actualRoutes.get(r.id);need(w&&r.from===w.from&&r.to===w.to&&r.legacy_distance_m===w.distance_m&&same(r.modes,w.modes)&&r.direction===w.direction&&r.access===w.access&&old.has(r.from)&&old.has(r.to)&&r.new_distance_m===null&&r.path_px===null,"legacy route mismatch")}
 const areas=index(trace.areas,"AREA"),buildings=index([...trace.buildings,...b2.buildings,...services.buildings],"BLD"),roads=index([...trace.roads,bridge.road,...b2.roads,...external.roads],"ROAD"),surfaces=index([...trace.surface_patches,...external.surface_patches],"SURF"),decks=index([bridge.structure],"DECK");
 for(const a of areas.values())need(point(a.pin_px),"invalid area pin");
 for(const a of legacy.areas)need(areas.has(a.id)&&areas.get(a.id).name===a.name,"lost legacy area");
 const associations=new Map();
 for(const b of buildings.values()){
  need(point(b.pin_px)&&b.footprint===null&&Array.isArray(b.roof_outline_px)&&b.roof_outline_px.length>=3&&b.roof_outline_px.every(point)&&Array.isArray(b.location_ids)&&b.location_ids.length>0,"invalid building candidate");
  for(const id of b.location_ids){const l=old.get(id);need(l&&!associations.has(id)&&(!l.building_id||l.building_id===b.id)&&areas.has(l.area_id)&&(!b.area_id||b.area_id===l.area_id),"invalid or duplicate building association");associations.set(id,b)}
 }
 for(const l of old.values())if(l.building_id)need(associations.get(l.id)?.id===l.building_id,"lost legacy building association");
 for(const r of roads.values()){need(Array.isArray(r.line_px)&&r.line_px.length>=2&&r.line_px.every(point),"invalid road trace");const areaIds=r.area_ids??r.candidate_area_endpoints??[r.area_id];need(areaIds.every(id=>areas.has(id)),"unknown road area")}
 for(const d of decks.values())need(roads.has(d.road_id)&&d.heightAboveWaterM===null&&d.level===null&&Array.isArray(d.visual_outline_px)&&d.visual_outline_px.every(point),"invalid bridge candidate");
 for(const s of surfaces.values())need(areas.has(s.area_id)&&["land","water"].includes(s.kind)&&Array.isArray(s.polygon)&&s.polygon.length>=3&&s.polygon.every(point),"invalid surface sample");
 const retired=new Set();
 for(const h of services.surface_holds){need(surfaces.has(h.id)&&!retired.has(h.id)&&h.status==="unsafe_do_not_certify","invalid surface hold");retired.add(h.id)}
 const disposition=external.surface_disposition;
 need(retired.has(disposition.id)&&disposition.status==="retired_candidate_do_not_certify"&&disposition.uncovered_surface==="unknown"&&disposition.replacement_sample_ids.every(id=>surfaces.has(id)&&!retired.has(id)),"invalid surface retirement");
 for(const f of [...buildings.values(),...roads.values()])if(f.surface_patch_id!=null)need(surfaces.has(f.surface_patch_id)&&!retired.has(f.surface_patch_id),"feature references unavailable surface");
 const adjustments=new Map();
 for(const a of [...trace.location_adjustments,...b2.location_adjustments,...services.location_adjustments]){const l=old.get(a.id);need(l&&!adjustments.has(a.id)&&same(a.old_pin_px,l.pin_px)&&point(a.new_pin_px)&&(!a.building_id||associations.get(a.id)?.id===a.building_id),"invalid or duplicate adjustment");adjustments.set(a.id,a)}
 const externals=index(external.external_anchors,"LOC");
 for(const a of externals.values()){
  const l=old.get(a.id),prior=adjustments.get(a.id);
  need(l&&!associations.has(a.id)&&a.area_id===l.area_id&&a.name===l.name&&same(a.old_pin_px,l.pin_px)&&point(a.pin_px)&&Array.isArray(a.road_ids)&&a.road_ids.every(id=>roads.has(id)),"invalid external anchor");
  need(prior?same(a.supersedes_previous_candidate_pin_px,prior.new_pin_px):a.supersedes_previous_candidate_pin_px===undefined,"unacknowledged or stale supersession");
 }
 const locations=[];
 for(const l of old.values()){
  const b=associations.get(l.id),a=adjustments.get(l.id),e=externals.get(l.id);
  need(Boolean(b)!==Boolean(e),"missing or ambiguous location registration");
  need(areas.has(l.area_id),"unknown location area");
  if(b&&a)need(same(a.new_pin_px,b.pin_px),"adjusted building pin mismatch");
  if(b&&!a)need(l.id==="LOC-0004"&&l.building_id===b.id,"unadjusted building anchor");
  const pin=e?e.pin_px:a?a.new_pin_px:l.pin_px;
  locations.push({...l,pin_px:pin,legacy_pin_px:l.pin_px,building_id:b?.id??null,road_ids:e?.road_ids??[],pin_basis:e?"external_visual_candidate":a?"shared_or_individual_roof_reference":"unverified_legacy_entrance",world_xyz_m:null,registration:"review_only_not_runtime"});
 }
 const ordered=m=>[...m.values()].sort((a,b)=>a.id.localeCompare(b.id));
 return {version:"coastal-effective-candidate-v1",status:"review_only_not_runtime",reference:{image_sha256:image,width,height,units:"px",origin:"top_left",meters_per_pixel:null},locations:locations.sort((a,b)=>a.id.localeCompare(b.id)),areas:ordered(areas),buildings:ordered(buildings),roads:ordered(roads),decks:ordered(decks),surface_patches:ordered(surfaces).filter(s=>!retired.has(s.id)),retired_surface_ids:[...retired].sort(),legacy_routes:ordered(routes),navigation_certified:false};
}
export function sampleSurface(registration,p){
 const {width,height}=registration.reference;
 if(!Array.isArray(p)||p.length!==2||!Number.isFinite(p[0])||!Number.isFinite(p[1])||p[0]<0||p[0]>=width||p[1]<0||p[1]>=height)return "unknown";
 const inside=(poly)=>{let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[j],b=poly[i];const c=(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);if(Math.abs(c)<=1e-8&&p[0]>=Math.min(a[0],b[0])&&p[0]<=Math.max(a[0],b[0])&&p[1]>=Math.min(a[1],b[1])&&p[1]<=Math.max(a[1],b[1]))return true;if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit}return hit};
 const kinds=new Set(registration.surface_patches.filter(s=>!registration.retired_surface_ids.includes(s.id)&&inside(s.polygon)).map(s=>s.kind));
 return kinds.size===1?[...kinds][0]:"unknown";
}
