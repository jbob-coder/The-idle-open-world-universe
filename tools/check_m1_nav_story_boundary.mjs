// M1-NAV-01 acceptance gate, stacked on PR #291. Expected RED until the reviewed
// PhonePanel/index.js UI patch is admitted. Never run this as a release-green gate
// before review. No gameplay writes, no Android dependencies, no live saves.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {projectStreetHop} from '../mobile/streethop.mjs';

const phone = readFileSync(new URL('../mobile/PhonePanel.js', import.meta.url), 'utf8');
const entry = readFileSync(new URL('../mobile/index.js', import.meta.url), 'utf8');
const start = phone.indexOf('function StreetHopPanel(');
const end = phone.indexOf('export function PhonePanel(');
assert.ok(start >= 0 && end > start, 'StreetHop panel source boundary changed; review the test');
const street = phone.slice(start, end);

test('StreetHop displays prepared walking choices without a second submit control', () => {
  assert.doesNotMatch(street, /\bonMove\b|\bsetSelected\b/);
  assert.doesNotMatch(street, /movement\.choices\.map\s*\(/);
  assert.match(street, /movement\.actions\.map\s*\(/);
  assert.doesNotMatch(street, /Continue executes the same world action as the story/);
});

test('Phone returns to story without a movement command; main narrative still commits', () => {
  assert.match(street, /\bonReturn\b/);
  assert.match(phone, /onReturn=\{\(\)=>dispatch\('close'\)\}/);
  assert.doesNotMatch(phone, /\bonMove\b/);
  assert.doesNotMatch(entry, /onMove=\{id=>act\('move',id\)\}/);
  assert.match(entry, /label="Continue"[^\n]*onPress=\{\(\)=>act\('continue'\)\}/);
});

test('pending action recovery remains available from StreetHop', () => {
  assert.match(street, /pending&&<Pressable[^\n]*onPress=\{onRecover\}[^\n]*Recover pending action/);
  assert.match(phone, /onRecover=\{onRecover\}/);
  assert.match(entry, /onRecover=\{\(\)=>act\('refresh'\)\}/);
});

test('map preview remains a read-only projection of current prepared choices', () => {
  const view = Object.freeze({revision:7, location:'Apartment B2', choices:Object.freeze([
    Object.freeze({id:'TRAVEL-7',label:'Walk to landing'}),
    Object.freeze({id:'WAIT-7',label:'Wait here'})
  ])});
  const map = Object.freeze({current:'Apartment B2',remaining_mm:null,movement:Object.freeze(['Walk to landing'])});
  const before = JSON.stringify({view,map});
  const projection = projectStreetHop(view,map);
  assert.deepEqual(projection?.actions,['Walk to landing']);
  assert.deepEqual(projection?.choices,[{id:'TRAVEL-7',label:'Walk to landing'}]);
  assert.ok(Object.isFrozen(projection) && Object.isFrozen(projection.actions));
  assert.equal(JSON.stringify({view,map}),before);
  assert.equal(Object.hasOwn(projection,'submit'),false);
});

test('stale, duplicated and contradictory movement projections fail closed', () => {
  const map={current:'Apartment B2',remaining_mm:null,movement:['Walk to landing']};
  const choice={id:'TRAVEL-7',label:'Walk to landing'};
  const view={revision:7,location:'Apartment B2',choices:[choice]};
  assert.equal(projectStreetHop({...view,choices:[{...choice,id:'TRAVEL-6'}]},map),null);
  assert.equal(projectStreetHop({...view,choices:[choice,choice]},map),null);
  assert.equal(projectStreetHop(view,{...map,current:'Private apartment'}),null);
  assert.equal(projectStreetHop(view,{...map,movement:['Walk to private home']}),null);
  assert.equal(projectStreetHop({...view,location:'In transit'}, {...map,current:'In transit',remaining_mm:1000}),null);
});

test('location history uses the same validated current movement as StreetHop',()=>{
 const start=phone.indexOf("{route==='maps'?"),end=phone.indexOf(":route==='whisper'?",start);
 assert.ok(start>=0&&end>start);
 const panel=phone.slice(start,end);
 assert.doesNotMatch(panel,/\bmap\.(movement|remaining_mm)\b/);
 assert.match(panel,/movement\.actions\.map\(/);
 assert.match(panel,/movement&&movement\.remaining_mm!==null/);
 assert.match(panel,/Current movement information unavailable/);
});
test('validated empty movement differs from invalid or stale movement; transit distance is scoped',()=>{
 const empty={revision:8,location:'Apartment B2',choices:[]};
 const map={current:empty.location,movement:[],remaining_mm:null};
 assert.deepEqual(projectStreetHop(empty,map)?.actions,[]);
 assert.equal(projectStreetHop(empty,{...map,movement:['Unadmitted walk']}),null);
 const view={revision:8,location:'In transit',choices:[{id:'RESUME-8',label:'Resume walking'}]};
 const transit={current:'In transit',movement:['Resume walking'],remaining_mm:1200};
 assert.equal(projectStreetHop(view,transit)?.remaining_mm,1200);
 assert.equal(projectStreetHop({...view,revision:9},transit),null);
 assert.equal(projectStreetHop(view,{...transit,remaining_mm:-1}),null);
});
