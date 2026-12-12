import test from 'node:test';
import assert from 'node:assert/strict';
import {chronicleAction,stageChronicleAction} from './chronicle_actions.mjs';
const instruction='Return to the lobby when you are ready.';
const c=(row,label,revision=7)=>({id:row+'-'+revision,label});
const state=(location,choices,overrides={})=>({view:{location,revision:7,choices},journal:{observationObjective:{status:'available',instruction}},...overrides});
test('stationary objective guidance offers only the actual forward travel leg',()=>{
 for(const [location,label] of [['Apartment B2','Walk toward Upper-floor landing'],['Upper-floor landing','Walk toward Building lobby']]){
  const forward=c('TRAVEL',label),s=state(location,[forward,c('RETURN','Return toward Apartment B2'),c('WAIT','Wait here')]);
  assert.deepEqual(chronicleAction(s,'observation'),forward);
 }
});
test('paused travel must resume its actual committed direction, even when returning from lobby',()=>{
 for(const destination of ['Apartment B2','Upper-floor landing','Building lobby','Building entrance']){
  const resume=c('RESUME','Resume toward '+destination);
  assert.deepEqual(chronicleAction(state('In transit',[resume]),'observation'),resume);
 }
});
test('no fabricated route, stale or ambiguous ID, wrong direction, or blocked movement',()=>{
 const forward=c('TRAVEL','Walk toward Building lobby');
 for(const s of [state('Unknown',[forward]),state('Apartment B2',[forward]),state('Upper-floor landing',[]),state('Upper-floor landing',[c('TRAVEL',forward.label,6)]),state('Upper-floor landing',[forward,{...forward,label:'bad'}]),state('Upper-floor landing',[c('RETURN',forward.label)]),state('In transit',[c('RESUME','Resume toward unknown')]),state('Upper-floor landing',[forward],{busy:true}),state('Upper-floor landing',[forward],{pending:true}),state('__proto__',[forward])])assert.equal(chronicleAction(s,'observation'),null);
});
test('completed or missing objective never offers movement; lobby still uses exact LOOK instruction',()=>{
 const look=c('LOOK','Look around the lobby'),s=state('Building lobby',[look]);
 s.journal.observationObjective.instruction=look.label;
 assert.deepEqual(chronicleAction(s,'observation'),look);
 s.journal.observationObjective.status='completed';assert.equal(chronicleAction(s,'observation'),null);
 s.journal=null;assert.equal(chronicleAction(s,'observation'),null);
});
test('stage only selects current action, never commits or advances clock',()=>{
 const action=c('TRAVEL','Walk toward Building lobby');let s=state('Upper-floor landing',[action]),calls=0;
 const session={state:()=>s,select:id=>{calls++;return s={...s,selected:id}},continue:()=>assert.fail('must not commit')};
 assert.equal(stageChronicleAction(session,'observation','TRAVEL-6'),null);assert.equal(calls,0);
 const before=s.view;assert.equal(stageChronicleAction(session,'observation',action.id).selected,action.id);assert.equal(calls,1);assert.equal(s.view,before);
 s={...s,pending:true};assert.equal(stageChronicleAction(session,'observation',action.id),null);assert.equal(calls,1);
});
test('existing exploration behavior preserved and no return row is staged',()=>{
 const action=c('TRAVEL','Walk toward Building lobby'),s=state('Upper-floor landing',[action]);s.journal.objective={status:'available',instruction:action.label};
 assert.deepEqual(chronicleAction(s,'exploration'),action);
 s.view.choices=[c('RETURN',action.label)];assert.equal(chronicleAction(s,'exploration'),null);
});

test('entrance expansion preserves actual route guidance and selection is read-only',()=>{
 const out=c('RESUME','Resume toward Building entrance'),back=c('RETURN','Return toward Building lobby'),resume=c('RESUME','Resume toward Building lobby');
 let s=state('In transit',[out]),selected=0;const session={state:()=>s,select:id=>{selected++;return {...s,selected:id}},continue:()=>assert.fail('must not commit')};
 for(const [location,choice] of [['In transit',out],['Building entrance',back],['In transit',resume]]){
  s=state(location,[choice]);const before=JSON.stringify(s);
  assert.deepEqual(chronicleAction(s,'observation'),choice);
  assert.equal(stageChronicleAction(session,'observation',choice.id).selected,choice.id);assert.equal(JSON.stringify(s),before);
 }
 assert.equal(selected,3);
 for(const invalid of [state('In transit',[c('RESUME',out.label,6)]),state('In transit',[out,out]),state('In transit',[c('TRAVEL',out.label)]),state('In transit',[out],{pending:true}),state('Building entrance',[c('TRAVEL','Walk toward Building lobby')])])assert.equal(chronicleAction(invalid,'observation'),null);
});
