import {currentMovementChoices} from './streethop.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {storyActionRows,scenePanelHeight} from './story_reference_layout.mjs';
import {readFileSync} from 'node:fs';
const apartment={location:'Apartment B2',revision:7,choices:[{id:'TRAVEL-7',label:'Walk toward Upper-floor landing'},{id:'WAIT-7',label:'Wait here'},{id:'BALANCE-7',label:'Practice balance'}]};
test('four reference labels in owner-approved order; only exact travel is mapped',()=>{const p=storyActionRows(apartment);assert.deepEqual(p.reference.map(x=>x.label),['Prepare for work','Check your phone','Practice an ability','Leave the apartment']);assert.deepEqual(p.reference.map(x=>x.kind),['unavailable','phone','unavailable','choice']);assert.equal(p.reference[3].choiceId,'TRAVEL-7');assert.deepEqual(p.additional,apartment.choices.slice(1));});
test('stale, duplicate and missing travel stay unavailable; no choices discarded',()=>{for(const choices of [[{id:'TRAVEL-6'}],[{id:'TRAVEL-7'},{id:'TRAVEL-7'}],[],[{id:'RETURN-7'}]]){const p=storyActionRows({...apartment,choices});assert.equal(p.reference[3].kind,'unavailable');assert.deepEqual(p.additional,choices);assert.equal(p.reference[3].choiceId,undefined);}});
test('different location keeps real actions without apartment labels',()=>{for(const location of ['In transit','Building lobby',null]){const p=storyActionRows({...apartment,location});assert.deepEqual(p.reference,[]);assert.deepEqual(p.additional,apartment.choices);}assert.deepEqual(storyActionRows(null),{reference:[],additional:[]});});
test('scene height independent of location and decreases for small or large-text viewports',()=>{for(const [w,h,f] of [[360,800,1],[320,480,1],[412,915,2],[840,384,1]]){const a=scenePanelHeight(w,h,f);assert.ok(a>=0&&a<=136&&a<=h*.17);assert.equal(a,scenePanelHeight(w,h,f));}assert.ok(scenePanelHeight(412,915,2)<scenePanelHeight(412,915,1));assert.throws(()=>scenePanelHeight(0,1));});
test('scene stays outside history; placeholders cannot select or commit',()=>{const s=readFileSync(new URL('./index.js',import.meta.url),'utf8');const i=s.indexOf("model?.view?.location==='Apartment B2'?<Image"),l=s.indexOf('<FlatList');assert.ok(i>0&&i<l);assert.ok(s.includes('height:sceneHeight'));assert.ok(s.includes("if(a.kind==='unavailable'){Alert.alert(a.label,a.message);return;}select(a.choiceId);"));assert.ok(s.includes("if(a.kind==='phone'){dispatchPhone('open');return;}"));assert.ok(s.includes("onPress={()=>act('continue')}"));assert.ok(s.includes("keyExtractor={item=>item.key}"));assert.doesNotMatch(s,/scrollTo(?:Index|End|Offset)/);});

test('apartment shortcut rejects mixed invalid movement rows, matching shared validator',()=>{
 for(const row of [{id:'RETURN-6',label:'Old return'},{id:'RESUME-7',label:'Wrong phase'},{id:'RETURN-07',label:'Noncanonical'},{id:'RETURN-7',label:' '}]) {
  const choices=[...apartment.choices,row],v={...apartment,choices},p=storyActionRows(v);
  assert.equal(currentMovementChoices(v),null);assert.equal(p.reference[3].kind,'unavailable');assert.equal(p.reference[3].choiceId,undefined);assert.deepEqual(p.additional,choices);
 }
});
test('blank travel label never authorizes the apartment shortcut',()=>{
 const choices=[{id:'TRAVEL-7',label:' '},apartment.choices[1]],p=storyActionRows({...apartment,choices});
 assert.equal(p.reference[3].kind,'unavailable');assert.deepEqual(p.additional,choices);
});
test('valid current return preserves forward shortcut and additional actions',()=>{
 const choices=[...apartment.choices,{id:'RETURN-7',label:'Return home'}],p=storyActionRows({...apartment,choices});
 assert.equal(p.reference[3].choiceId,'TRAVEL-7');assert.deepEqual(p.additional,choices.slice(1));
});
