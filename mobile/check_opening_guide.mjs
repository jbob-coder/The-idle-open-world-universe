import test from 'node:test';
import assert from 'node:assert/strict';
import {openingGuide,readGuideDismissed,GUIDE_KEY} from './opening_guide.mjs';
import {projectStreetHop} from './streethop.mjs';
const view=(location='Apartment B2',choices=[{id:'TRAVEL-0',label:'Walk toward Upper-floor landing'},{id:'WAIT-0',label:'Wait here'}])=>({actor:'FIX-P',revision:0,location,choices});
test('opening guide reflects actual available movement and does not alter choices',()=>{
 const v=view(),before=JSON.stringify(v),g=openingGuide(v);
 assert.equal(g.objective,'Explore the building lobby at your own pace.');
 assert.equal(g.action,v.choices[0].label);assert.equal(JSON.stringify(v),before);
});
test('paused travel uses the available resume choice, not a fabricated command',()=>{
 assert.equal(openingGuide({...view('In transit',[{id:'RESUME-1',label:'Resume toward Upper-floor landing'}]),revision:1}).action,'Resume toward Upper-floor landing');
});
test('unavailable movement is not presented as an eligible goal or choice',()=>{
 const g=openingGuide(view('Apartment B2',[{id:'WAIT-0',label:'Wait here'}]));assert.equal(g.action,null);assert.equal(g.objective,null);
});
test('lobby and unknown, foreign or absent views do not expose the opening guide',()=>{
 for(const v of [view('Building lobby'),view('Unknown'),{...view(),actor:'OTHER'},null,{...view(),revision:-1},{...view(),choices:null}])assert.equal(openingGuide(v),null);
});
test('dismissal survives preference reopen; malformed or absent data does not claim dismissal',()=>{
 assert.equal(GUIDE_KEY,'godseed-opening-guide-v1');assert.equal(readGuideDismissed('dismissed'),true);
 for(const v of [null,undefined,'true','',true,{},'dismissed '])assert.equal(readGuideDismissed(v),false);
});
test('guide is deterministic, read-only, and has no story or command effects',()=>{
 const v=Object.freeze({...view(),choices:Object.freeze(view().choices.map(Object.freeze))});
 assert.deepEqual(openingGuide(v),openingGuide(v));assert.ok(Object.isFrozen(openingGuide(v)));
 assert.match(openingGuide(v).instructions,/does not advance game time/);
});

test('completed exploration stays complete while backtracking; no journal fallback is unchanged',()=>{
 const completed=Object.freeze({objective:Object.freeze({title:'Explore the building lobby',status:'completed'})});
 for(const location of ['Apartment B2','Upper-floor landing','In transit','Building lobby'])
  assert.equal(openingGuide(view(location),completed),null);
 assert.ok(openingGuide(view(),null));
 assert.ok(openingGuide(view(),{objective:{title:'Explore the building lobby',status:'available'}}));
 assert.ok(openingGuide(view(),{objective:{title:'Different objective',status:'completed'}}));
});

test('known objective unavailability suppresses backward guidance without hiding general instructions',()=>{
 const v={...view('In transit',[{id:'RESUME-3',label:'Resume toward Apartment B2'}]),revision:3};
 const journal={objective:{title:'Explore the building lobby',status:'unavailable',instruction:null}};
 const g=openingGuide(v,journal);assert.equal(g.action,null);assert.equal(g.objective,null);
 assert.match(g.instructions,/Continue/);
});
test('known available objective must match its current choice revision and instruction',()=>{
 const journal={objective:{title:'Explore the building lobby',status:'available',instruction:'Resume toward Building lobby'}};
 const v={...view('In transit',[{id:'RESUME-3',label:'Resume toward Building lobby'}]),revision:3};
 assert.equal(openingGuide(v,journal).action,journal.objective.instruction);
 assert.equal(openingGuide({...v,revision:4},journal).action,null);
 assert.equal(openingGuide({...v,choices:[{id:'RESUME-3',label:'Resume toward Apartment B2'}]},journal).action,null);
});

test('journal-less fallback never recommends a choice from an earlier revision',()=>{
 const v={...view(),revision:1};const g=openingGuide(v,null);
 assert.equal(g.action,null);assert.equal(g.objective,null);assert.match(g.instructions,/Continue/);
});
test('movement phase must agree with current location even when objective text matches',()=>{
 const v={...view('In transit',[{id:'TRAVEL-0',label:'Walk toward lobby'}])};
 const j={objective:{title:'Explore the building lobby',status:'available',instruction:'Walk toward lobby'}};
 assert.equal(openingGuide(v,j).action,null);assert.equal(openingGuide(v).action,null);
 assert.equal(openingGuide(view('Apartment B2',[{id:'RESUME-0',label:'Resume'}])).action,null);
});
test('duplicate current movement choices are ambiguous, not a tutorial recommendation',()=>{
 const v=view('Apartment B2',[{id:'TRAVEL-0',label:'Walk toward lobby'},{id:'TRAVEL-0',label:'Walk elsewhere'}]);
 assert.equal(openingGuide(v).action,null);
 assert.equal(openingGuide(v,{objective:{title:'Explore the building lobby',status:'available',instruction:'Walk toward lobby'}}).action,null);
});
test('blank current choice cannot become a movement suggestion',()=>{
 const v=view('Apartment B2',[{id:'TRAVEL-0',label:'  '}]);assert.equal(openingGuide(v).action,null);assert.equal(openingGuide(v).objective,null);
});

for(const id of ['RETURN-6','RESUME-7','RETURN-07'])test('mixed invalid movement row '+id+' suppresses guide and StreetHop',()=>{
 const v={...view('Apartment B2',[{id:'TRAVEL-7',label:'Walk toward lobby'},{id,label:'Other movement'}]),revision:7};
 const map={current:v.location,remaining_mm:null,movement:v.choices.map(c=>c.label)};
 const j={objective:{title:'Explore the building lobby',status:'available',instruction:'Walk toward lobby'}};
 assert.equal(projectStreetHop(v,map),null);
 for(const journal of [null,j]){const g=openingGuide(v,journal);assert.equal(g.action,null);assert.equal(g.objective,null);assert.match(g.instructions,/Continue/);}
});
test('valid current return does not suppress valid forward movement',()=>{
 const v={...view('Upper-floor landing',[{id:'TRAVEL-7',label:'Walk toward lobby'},{id:'RETURN-7',label:'Return home'}]),revision:7};
 const map={current:v.location,remaining_mm:null,movement:v.choices.map(c=>c.label)};
 assert.equal(openingGuide(v).action,'Walk toward lobby');
 assert.deepEqual(projectStreetHop(v,map)?.actions,map.movement);
 assert.equal(openingGuide(v,{objective:{title:'Explore the building lobby',status:'available',instruction:'Walk toward lobby'}}).action,'Walk toward lobby');
});
test('StreetHop retains independent map agreement beyond shared choice validation',()=>{
 const v=view();
 assert.equal(projectStreetHop(v,{current:v.location,remaining_mm:null,movement:['Other route']}),null);
 assert.equal(openingGuide(v).action,v.choices[0].label);
});


test('guide names current passive Character and Journal navigation, not removed phone UI',()=>{
 const text=openingGuide(view()).instructions;assert.match(text,/Open Character/);assert.match(text,/Journal from the Menu/);assert.doesNotMatch(text,/\bphone\b/i);assert.match(text,/Continue to confirm/);assert.match(text,/does not advance game time/);
});
