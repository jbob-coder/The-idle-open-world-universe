import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileCoastalRegistration,sampleSurface} from './coastal_registration_reader.mjs';
const sources=[
  [
    "./coastal_image_registration_v2.json",
    "8c33669e4d7af451d2859d7886e8d2207e4e0363"
  ],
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
const bundle=sources.map(([path,sha])=>{const bytes=readFileSync(new URL(path,import.meta.url));const actual=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');assert.equal(actual,sha,'source blob drift '+path);return JSON.parse(bytes);});
function runChecks(bundle,compile,sample){
 const clone=()=>JSON.parse(JSON.stringify(bundle));
 const before=JSON.stringify(bundle),r=compile(bundle),find=id=>r.locations.find(l=>l.id===id);
 const reject=mut=>{const d=clone();mut(d);try{compile(d);return false}catch{return true}};
 return [
 ["complete inventory",r.locations.length===26&&r.areas.length===13&&r.buildings.length===16&&r.roads.length===7&&r.decks.length===1&&r.legacy_routes.length===25],
 ["stable IDs and deterministic output",JSON.stringify(r)===JSON.stringify(compile(bundle))&&r.locations.map(x=>x.id).join(",")===bundle[0].locations.map(x=>x.id).sort().join(",")],
 ["preserved inputs",before===JSON.stringify(bundle)],
 ["B1/B2 common building",find("LOC-0001").building_id==="BLD-0001"&&find("LOC-0015").building_id==="BLD-0001"&&JSON.stringify(find("LOC-0001").pin_px)===JSON.stringify(find("LOC-0015").pin_px)],
 ["entrance not silently moved to roof",find("LOC-0004").pin_basis==="unverified_legacy_entrance"&&JSON.stringify(find("LOC-0004").pin_px)==="[432,515]"],
 ["explicit supersession wins",JSON.stringify(find("LOC-0005").pin_px)===JSON.stringify(bundle[5].external_anchors[0].pin_px)],
 ["retired surface excluded",r.surface_patches.length===7&&!r.surface_patches.some(s=>s.id==="SURF-0003")&&r.retired_surface_ids.includes("SURF-0003")],
 ["water sample recognized",sample(r,[604,583])==="water"],
 ["park sample recognized",sample(r,[548,546])==="land"],
 ["untraced surface stays unknown",sample(r,[580,565])==="unknown"],
 ["invalid position stays unknown",sample(r,[-1,0])==="unknown"&&sample(r,[NaN,0])==="unknown"],
 ["no runtime activation or metric distances",r.status==="review_only_not_runtime"&&!r.navigation_certified&&r.reference.meters_per_pixel===null&&r.legacy_routes.every(x=>x.new_distance_m===null)],
 ["duplicate location rejected",reject(d=>d[0].locations.push(d[0].locations[0]))],
 ["duplicate building association rejected",reject(d=>d[3].buildings[0].location_ids.push("LOC-0001"))],
 ["missing external anchor rejected",reject(d=>d[5].external_anchors.pop())],
 ["stale supersession rejected",reject(d=>d[5].external_anchors[0].supersedes_previous_candidate_pin_px=[0,0])],
 ["duplicate adjustment rejected",reject(d=>d[4].location_adjustments.push(d[3].location_adjustments[0]))],
 ["wrong image revision rejected",reject(d=>d[4].source.image_sha256="0".repeat(64))],
 ["route endpoint drift rejected",reject(d=>d[0].routes[0].to="LOC-0003")],
 ["route distance drift rejected",reject(d=>d[6].routes[0].distance_m+=1)],
 ["retired patch reference rejected",reject(d=>d[3].buildings[0].surface_patch_id="SURF-0003")],
 ["incomplete retirement rejected",reject(d=>d[5].surface_disposition.replacement_sample_ids.push("SURF-0003"))],
 ["unknown external road rejected",reject(d=>d[5].external_anchors[0].road_ids.push("ROAD-9999"))],
 ["out of bounds pin rejected",reject(d=>d[5].external_anchors[1].pin_px=[1536,0])],
 ["candidate promotion rejected",reject(d=>d[1].status="geometry_verified")],
 ["legacy route graph connected",(()=>{const seen=new Set(["LOC-0001"]);let changed=true;while(changed){const n=seen.size;for(const e of r.legacy_routes){if(seen.has(e.from))seen.add(e.to);if(seen.has(e.to))seen.add(e.from)}changed=seen.size!==n}return seen.size===26})()]
 ];
}
for(const [name,passed] of runChecks(bundle,compileCoastalRegistration,sampleSurface))test(name,()=>assert.equal(passed,true));
