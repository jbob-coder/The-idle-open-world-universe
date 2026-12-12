import {validAttributePolicy} from '../tools/actor_attributes.mjs';
// Review-only admission options for the EXISTING Clock gateway; no save or writer authority.
// The trusted composition supplies a reviewed adapter and policy, never the UI or a saved record.
const check=(v,m)=>{if(!v)throw Error(m);};
const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const freezeJson=v=>{if(v&&typeof v==='object'){for(const x of Object.values(v))freezeJson(x);Object.freeze(v);}return v;};
const copy=v=>freezeJson(JSON.parse(JSON.stringify(v)));
const keys=['economyReview','awakeningReview','healthReview','encounterReview'];
export function normalizeClockFeatureReview(config=null){
 if(config===null)return null;
 const hasAttributes=Object.hasOwn(config,'attributeReview');
 check(exact(config,hasAttributes?[...keys,'attributeReview']:keys)&&config.economyReview===true,'invalid explicit feature review');
 let attributeReview;
 if(hasAttributes){
  const d=Object.getOwnPropertyDescriptor(config,'attributeReview');
  check(d.enumerable&&Object.hasOwn(d,'value'),'invalid explicit attribute review');
  const pair=d.value;
  check(exact(pair,['player','npc'])&&Reflect.ownKeys(pair).length===2&&
   (Object.getPrototypeOf(pair)===Object.prototype||Object.getPrototypeOf(pair)===null)&&
   ['player','npc'].every(k=>Object.hasOwn(Object.getOwnPropertyDescriptor(pair,k),'value'))&&
   validAttributePolicy(pair.player)&&validAttributePolicy(pair.npc),'invalid explicit attribute review');
  attributeReview=copy(pair);
 }
 const a=config.awakeningReview;
 check(a&&['open','choices','advance','capabilities','status'].every(k=>typeof a[k]==='function'),'missing reviewed awakening/status adapter');
 check(exact(config.healthReview,['policy','subjects','eligible'])&&config.encounterReview?.status==='review_only','missing reviewed health/encounter policy');
 const awakeningReview=Object.freeze(Object.fromEntries(['open','choices','advance','capabilities','status'].map(k=>[k,a[k]])));
 return Object.freeze({economyReview:true,awakeningReview,healthReview:copy(config.healthReview),encounterReview:copy(config.encounterReview),...(hasAttributes?{attributeReview}:{})});
}
export function selectClockFeatureReview(config,worldMode,epoch){
 // Historical/legacy scope never receives new options; no configuration is inferred from save bytes.
 if(config==null||worldMode!=='clock'||epoch==='E1')return null;
 return normalizeClockFeatureReview(config);
}
export function clockFeatureOptions({worldMode,fixture,expectedEpoch,featureReview=null}){
 if(featureReview===null)return {};
 check(worldMode==='clock'&&typeof expectedEpoch==='string'&&expectedEpoch!=='E1'&&/^[A-Za-z0-9_-]{1,40}$/.test(expectedEpoch)&&fixture?.version==='npc-m1a-synthetic-v0.3'&&fixture.status==='review_only','feature review requires explicit fresh Clock scope');
 return normalizeClockFeatureReview(featureReview);
}
