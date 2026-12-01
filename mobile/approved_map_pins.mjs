// Pixel-only registration recovered from the prior B2 roof-candidate review.
// Source image: APPROVED_MAP.sha256, 1536 x 1024; crop [370,475,465,595], 7x.
// Roof markers are not ground footprints, measured coordinates or route authority.
import {APPROVED_MAP} from './approved_map_reference.mjs';
const registrations=[
 ['BLD-0001',425,527,['LOC-0001','LOC-0002','LOC-0003','LOC-0015']],
 ['BLD-0002',444,520,['LOC-0016']],
 ['BLD-0003',423,559,['LOC-0017']],
 ['BLD-0004',441,565,['LOC-0018']],
 ['BLD-0005',403,525,['LOC-0019']],
 ['BLD-0006',393,534,['LOC-0026']]
];
export const MAP_REGISTRATION=Object.freeze(registrations.map(([id,x,y,locations])=>Object.freeze({id,x,y,locations:Object.freeze(locations)})));
export function projectMapPins(map){
 if(!map||!Array.isArray(map.locations))return [];
 const seen=new Set();
 for(const p of map.locations){
  if(!p||typeof p.id!=='string'||seen.has(p.id)||typeof p.label!=='string'||typeof p.current!=='boolean')return [];
  seen.add(p.id);
 }
 if(map.locations.filter(p=>p.current).length>1)return [];
 return MAP_REGISTRATION.flatMap(building=>{
  const known=map.locations.filter(p=>building.locations.includes(p.id));
  return known.length?[{id:building.id,x:building.x/APPROVED_MAP.width,y:building.y/APPROVED_MAP.height,current:known.some(p=>p.current),labels:known.map(p=>p.label),currentLabel:known.find(p=>p.current)?.label??null}]:[];
 });
}

// Selection is a presentation concern, never a location or navigation command.
export function projectMapSelection(map,selectedId){
 const pins=projectMapPins(map);
 return {pins,currentPin:pins.find(p=>p.current)??null,selectedPin:pins.find(p=>p.id===selectedId)??null};
}
