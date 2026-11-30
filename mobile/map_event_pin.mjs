// GS-MAP-002 candidate; pure read-only marker projection. Geometry certification and visibility are trusted upstream inputs.
export function projectEventPin(map,event,now,visibleIds){
 const fail=reason=>({ok:false,reason});
 const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
 const polygon=p=>Array.isArray(p)&&p.length>=3&&p.every(point);
 const onSegment=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],cross=(p[0]-a[0])*dy-(p[1]-a[1])*dx;return Math.abs(cross)<=1e-8&&p[0]>=Math.min(a[0],b[0])-1e-8&&p[0]<=Math.max(a[0],b[0])+1e-8&&p[1]>=Math.min(a[1],b[1])-1e-8&&p[1]<=Math.max(a[1],b[1])+1e-8};
 const inside=(p,poly)=>{let yes=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[j],b=poly[i];if(onSegment(p,a,b))return true;if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes};
 const rules={roadblock:'road',traffic_accident:'road',building_fire:'building',maritime_incident:'water',construction:'land',crime:'land',rift:'land',mission:'land'};
 if(map?.status!=='geometry_verified'||typeof map.revision!=='string'||!map.revision||map.units!=='m')return fail('unverified_geometry');
 if(!Array.isArray(map.features)||!Array.isArray(map.land)||!Array.isArray(map.water)||!map.land.length||!map.water.length||!map.land.every(polygon)||!map.water.every(polygon))return fail('invalid_surface_data');
 if(!event||typeof event.id!=='string'||!event.id||!(visibleIds instanceof Set)||!visibleIds.has(event.id))return fail('not_visible');
 if(event.status!=='active'||!Number.isFinite(now)||!Number.isFinite(event.start)||now<event.start||(event.end!==null&&(!Number.isFinite(event.end)||event.end<=event.start||now>=event.end)))return fail('not_active');
 if(event.mapRevision!==map.revision)return fail('revision_mismatch');
 if(!Object.prototype.hasOwnProperty.call(rules,event.type))return fail('unknown_event_type');
 const kind=rules[event.type],matches=map.features.filter(f=>f?.id===event.targetId);
 if(matches.length!==1)return fail('invalid_target');
 const f=matches[0];
 if(f.kind!==kind||f.status!=='geometry_verified')return fail('target_type_or_geometry');
 let p;
 if(kind==='road'){
  const s=event.position, line=f.geometry;
  if(!Array.isArray(line)||line.length<2||!line.every(point)||!s||!Number.isInteger(s.segment)||s.segment<0||s.segment>=line.length-1||!Number.isFinite(s.fraction)||s.fraction<0||s.fraction>1)return fail('invalid_road_position');
  const a=line[s.segment],b=line[s.segment+1];if(a[0]===b[0]&&a[1]===b[1])return fail('degenerate_segment');
  p=[a[0]+(b[0]-a[0])*s.fraction,a[1]+(b[1]-a[1])*s.fraction];
  if(s.point!==undefined&&(!point(s.point)||Math.hypot(s.point[0]-p[0],s.point[1]-p[1])>1e-6))return fail('off_road');
 }else{
  if(!polygon(f.geometry)||!point(event.position?.point))return fail('invalid_polygon_position');
  p=event.position.point.slice();if(!inside(p,f.geometry))return fail('outside_target');
 }
 const land=map.land.some(poly=>inside(p,poly)),water=map.water.some(poly=>inside(p,poly));
 if(kind==='water'?(!water||land):(!land||water))return fail('surface_mismatch');
 return {ok:true,pin:{eventId:event.id,targetId:f.id,icon:event.type,point:p,revision:map.revision}};
}
