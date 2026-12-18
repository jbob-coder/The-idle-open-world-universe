// GS-MAP-002 candidate; pure read-only marker projection. Geometry certification and visibility are trusted upstream inputs.
export function projectEventPin(map,event,now,visibleIds){
 return project(map,event,now,visibleIds,false);
}
// Review-only extension: existing callers cannot activate bridge placement.
export function projectEventPinWithBridgeCandidate(map,event,now,visibleIds){
 return project(map,event,now,visibleIds,true);
}
function project(map,event,now,visibleIds,allowBridge){
 const fail=reason=>({ok:false,reason});
 const denseEvery=(a,fn)=>Array.isArray(a)&&Array.from(a).every(fn);
 const point=p=>Array.isArray(p)&&p.length===2&&Number.isFinite(p[0])&&Number.isFinite(p[1]);
 const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const onSegment=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],cross=(p[0]-a[0])*dy-(p[1]-a[1])*dx;return Math.abs(cross)<=1e-8&&p[0]>=Math.min(a[0],b[0])-1e-8&&p[0]<=Math.max(a[0],b[0])+1e-8&&p[1]>=Math.min(a[1],b[1])-1e-8&&p[1]<=Math.max(a[1],b[1])+1e-8};
 // Accept open rings or a single explicit closing vertex. Reject malformed
 // rings before containment; the geometry certification contract still applies.
 const polygon=poly=>{
  if(!denseEvery(poly,point)||poly.length<3)return false;
  const ring=same(poly[0],poly[poly.length-1])?poly.slice(0,-1):poly;
  const n=ring.length;if(n<3)return false;
  const keys=new Set(ring.map(p=>`${p[0]},${p[1]}`));if(keys.size!==n)return false;
  let area=0;
  for(let i=0;i<n;i++){
   const a=ring[i],b=ring[(i+1)%n],c=ring[(i+2)%n];
   area+=cross(ring[0],a,b);
   const turn=cross(a,b,c),dot=(b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]);
   if(!Number.isFinite(turn)||!Number.isFinite(dot)||(turn===0&&dot<0))return false;
  }
  if(!Number.isFinite(area)||area===0)return false;
  for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){
   if(i===0&&j===n-1)continue;
   const a=ring[i],b=ring[(i+1)%n],c=ring[j],d=ring[(j+1)%n];
   const o=[cross(a,b,c),cross(a,b,d),cross(c,d,a),cross(c,d,b)];
   if(!o.every(Number.isFinite))return false;
   if(((o[0]>0&&o[1]<0)||(o[0]<0&&o[1]>0))&&((o[2]>0&&o[3]<0)||(o[2]<0&&o[3]>0)))return false;
   if(onSegment(c,a,b)||onSegment(d,a,b)||onSegment(a,c,d)||onSegment(b,c,d))return false;
  }
  return true;
 };
 const inside=(p,poly)=>{let yes=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[j],b=poly[i];if(onSegment(p,a,b))return true;if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes};
 const rules={roadblock:'road',traffic_accident:'road',building_fire:'building',maritime_incident:'water',construction:'land',crime:'land',rift:'land',mission:'land'};
 if(map?.status!=='geometry_verified'||typeof map.revision!=='string'||!map.revision||map.units!=='m')return fail('unverified_geometry');
 if(!Array.isArray(map.features)||!Array.isArray(map.land)||!Array.isArray(map.water)||!map.land.length||!map.water.length||!denseEvery(map.land,polygon)||!denseEvery(map.water,polygon))return fail('invalid_surface_data');
 if(!event||typeof event.id!=='string'||!event.id||!(visibleIds instanceof Set)||!visibleIds.has(event.id))return fail('not_visible');
 if(event.status!=='active'||!Number.isFinite(now)||!Number.isFinite(event.start)||now<event.start||(event.end!==null&&(!Number.isFinite(event.end)||event.end<=event.start||now>=event.end)))return fail('not_active');
 if(event.mapRevision!==map.revision)return fail('revision_mismatch');
 if(!Object.prototype.hasOwnProperty.call(rules,event.type))return fail('unknown_event_type');
 if(typeof event.targetId!=='string'||!event.targetId.trim())return fail('invalid_target');
 const kind=rules[event.type],matches=map.features.filter(f=>f?.id===event.targetId);
 if(matches.length!==1)return fail('invalid_target');
 const f=matches[0];
 if(f.kind!==kind||f.status!=='geometry_verified')return fail('target_type_or_geometry');
 let p;
 if(kind==='road'){
  const s=event.position, line=f.geometry;
  if(!Array.isArray(line)||line.length<2||!denseEvery(line,point)||!s||!Number.isInteger(s.segment)||s.segment<0||s.segment>=line.length-1||!Number.isFinite(s.fraction)||s.fraction<0||s.fraction>1)return fail('invalid_road_position');
  const a=line[s.segment],b=line[s.segment+1];if(a[0]===b[0]&&a[1]===b[1])return fail('degenerate_segment');
  p=[a[0]+(b[0]-a[0])*s.fraction,a[1]+(b[1]-a[1])*s.fraction];
  if(!point(p))return fail('invalid_road_position');
  if(s.point!==undefined&&(!point(s.point)||Math.hypot(s.point[0]-p[0],s.point[1]-p[1])>1e-6))return fail('off_road');
 }else{
  if(!polygon(f.geometry)||!point(event.position?.point))return fail('invalid_polygon_position');
  p=event.position.point.slice();if(!inside(p,f.geometry))return fail('outside_target');
 }
 const land=map.land.some(poly=>inside(p,poly)),water=map.water.some(poly=>inside(p,poly));
 if(allowBridge&&kind==='road'&&f.bridgeSegments!==undefined){
  const links=f.bridgeSegments;
  if(!denseEvery(links,l=>l&&Number.isInteger(l.segment)&&l.segment>=0&&l.segment<f.geometry.length-1&&typeof l.deckId==='string'&&l.deckId.trim())||new Set(links.map(l=>l.segment)).size!==links.length)return fail('invalid_bridge_links');
  const link=links.find(l=>l.segment===event.position.segment);
  if(link){
   const decks=map.features.filter(x=>x?.id===link.deckId);
   const d=decks[0];
   if(decks.length!==1||d.kind!=='bridge_deck'||d.status!=='geometry_verified'||d.roadId!==f.id||!Number.isFinite(d.heightAboveWaterM)||d.heightAboveWaterM<=0||!Number.isInteger(d.level)||d.level<=0||!polygon(d.geometry))return fail('invalid_bridge_deck');
   if(!inside(p,d.geometry))return fail('outside_bridge_deck');
   if(!land&&!water)return fail('surface_mismatch');
   return {ok:true,pin:{eventId:event.id,targetId:f.id,icon:event.type,point:p,revision:map.revision,surface:'bridge_deck',structureId:d.id,level:d.level}};
  }
 }
 if(kind==='water'?(!water||land):(!land||water))return fail('surface_mismatch');
 return {ok:true,pin:{eventId:event.id,targetId:f.id,icon:event.type,point:p,revision:map.revision}};
}
