// Release-input guard for owner decision #108 comment 7658945358.
// Static imported JSON scope only; not a bundle, save migration, or gameplay test.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

function inspectReleaseInputs(source,readJson){
 const names=['definition','catalog','policy'];
 const inputs={};
 for(const name of names){
  const matches=[...source.matchAll(new RegExp("^import\\s+"+name+"\\s+from\\s+['\"](\\.\\./data/abilities/[A-Za-z0-9_.-]+\\.json)['\"];?\\s*$","gm"))];
  if(matches.length!==1)throw Error("expected one direct ability JSON import for "+name+"; review this check if composition changes");
  inputs[name]=readJson(matches[0][1]);
 }
 const denied=id=>typeof id==='string'&&(id==='AB-00002'||id.startsWith('AB-00002-'));
 const {definition,catalog,policy}=inputs;
 if(!Array.isArray(catalog?.abilities)||!Array.isArray(policy?.abilities)||typeof definition?.initialAllocation?.coreId!=='string')throw Error('unexpected review input shape');
 return {
  catalog:catalog.abilities.filter(x=>denied(x.id)).map(x=>x.id),
  policy:policy.abilities.flatMap(x=>[x.coreId,...(Array.isArray(x.techniques)?x.techniques.map(y=>y.id):[])].filter(denied)),
  scene:denied(definition.initialAllocation.coreId)?[definition.initialAllocation.coreId]:[],
  configuredScene:definition.initialAllocation.coreId,
  catalogIds:catalog.abilities.map(x=>x.id),
  policyIds:policy.abilities.map(x=>x.coreId)
 };
}

const source=readFileSync(new URL('../mobile/native_platform_composition_candidate.js',import.meta.url),'utf8');
const result=inspectReleaseInputs(source,path=>JSON.parse(readFileSync(new URL(path, new URL('../mobile/native_platform_composition_candidate.js',import.meta.url)),'utf8')));
for(const scope of ['catalog','policy','scene'])test('owner-excluded AB-00002 absent from imported '+scope,()=>assert.deepEqual(result[scope],[]));
// No other candidate is implicitly approved by passing this test. Verify mechanical value,
// approved admission, acquisition/replay, bundle and exact APK independently.
