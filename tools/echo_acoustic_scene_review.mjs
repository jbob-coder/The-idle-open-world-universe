// Inactive authored acoustic review. No production geometry, world writer or player input.
// Trusted host must pin definition bytes and supply the same authenticated snapshot on replay.
import {ECHO_ROWS} from './echo_census_review.mjs';
import {MAX_TICK} from './world_calendar.mjs';
const check=(v,m='invalid acoustic scene evidence')=>{if(!v)throw Error(m);};
const nat=v=>Number.isSafeInteger(v)&&v>=0;
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(v);
const exact=(o,ks)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const copy=x=>JSON.parse(JSON.stringify(x));
const scope=['worldId','epochId','actorId','revision'];
const states=['reflective','absorbing','blocked'];
export function createEchoAcousticSceneReview(definition,readSnapshot){
 check(exact(definition,['version','status','runtimeAdmission','sceneId','locationId','mediumSpeedMmPerSecond','reflectors','allocation','initialReflectorStates'])&&definition.version==='echo-acoustic-scene-v1-review'&&definition.status==='inactive_review_only'&&definition.runtimeAdmission===false&&typeof readSnapshot==='function');
 const d=copy(definition),speed=d.mediumSpeedMmPerSecond;
 check(id(d.sceneId)&&d.locationId==='LOC-0001'&&nat(speed)&&speed>0&&speed<=1000000&&Array.isArray(d.reflectors)&&d.reflectors.length>0&&d.reflectors.length<=32);
 check(d.reflectors.every(x=>exact(x,['id','oneWayMm'])&&id(x.id)&&nat(x.oneWayMm)&&x.oneWayMm>0&&x.oneWayMm<=1000000)&&new Set(d.reflectors.map(x=>x.id)).size===d.reflectors.length);
 check(exact(d.allocation,['eventId','fragmentId','coreId','potentialRank'])&&id(d.allocation.eventId)&&id(d.allocation.fragmentId)&&d.allocation.coreId==='AB-00002'&&typeof d.allocation.potentialRank==='string');
 function validateStates(rows){
  check(Array.isArray(rows)&&rows.length===d.reflectors.length&&rows.every((x,i)=>exact(x,['id','state'])&&x.id===d.reflectors[i].id&&states.includes(x.state)));
 }
 validateStates(d.initialReflectorStates);
 function evidence(frame){
  if(!frame||!scope.slice(0,3).every(k=>id(frame[k]))||!nat(frame.revision)||!nat(frame.nowMs)||frame.nowMs>MAX_TICK-60000||frame.locationId!==d.locationId||frame.clock!==true||frame.inTransit!==false||frame.access!==true||frame.actor?.actorId!==frame.actorId||frame.actor?.coreId!=='AB-00002')return null;
  const snap=readSnapshot(copy(frame));
  if(snap===null||snap===undefined)return null;
  check(exact(snap,[...scope,'sceneId','locationId','access','canEmit','reflectors'])&&scope.every(k=>snap[k]===frame[k])&&snap.sceneId===d.sceneId&&snap.locationId===d.locationId&&typeof snap.access==='boolean'&&typeof snap.canEmit==='boolean');
  validateStates(snap.reflectors);
  return snap.access&&snap.canEmit?copy(snap):null;
 }
 function available(frame){return evidence(frame)!==null;}
 function observe(frame,action){
  const snap=evidence(frame);check(snap,'acoustic evidence unavailable');
  check(exact(action,[...scope,'commandId','rowId','startMs','endMs','techniqueId'])&&scope.every(k=>action[k]===frame[k])&&id(action.commandId)&&action.commandId.length<=60&&Object.hasOwn(ECHO_ROWS,action.rowId)&&action.techniqueId===ECHO_ROWS[action.rowId]&&action.startMs===frame.nowMs&&action.endMs===frame.nowMs+60000);
  // Integer microseconds: round(2 * path mm * 1e6 / speed mm/s).
  // Equal quantized times are one unresolved return; never infer target identities.
  const times=[...new Set(d.reflectors.filter((_,i)=>snap.reflectors[i].state==='reflective').map(x=>Math.round(x.oneWayMm*2000000/speed)))].filter(x=>x>0&&x<=5000000).sort((a,b)=>a-b);
  return Array.from({length:6},(_,slot)=>({slot,meaningful:true,sample:{actorId:frame.actorId,emissionId:action.commandId+'-'+slot,startMs:action.startMs+slot*10000,endMs:action.startMs+slot*10000+5000,speedMmPerSecond:speed,roundTripUs:[...times]}}));
 }
 return Object.freeze({available,observe});
}
