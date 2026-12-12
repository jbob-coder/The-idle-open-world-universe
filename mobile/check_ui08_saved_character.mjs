import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createP02UiController} from './p02_ui_controller.mjs';
const empty={state:'absent',profile:null},ready={state:'ready',profile:null,name:'Verified Character',recovery:false};
function setup(saves,phase='idle',after=null){let calls=0,writes=0;const platform={state:()=>phase,inspectAll:()=>{calls++;if(after)phase=after;return saves;},open:()=>{writes++;throw Error('unexpected open');},createFreshClock:()=>{writes++;throw Error('unexpected creation');}};return {controller:createP02UiController(platform),counts:()=>({calls,writes})};}
test('existing controller returns only verified save name and admission state',()=>{
 const source={legacy:empty,clock:{...ready,private:'not a display field'}},before=JSON.stringify(source),a=setup(source);
 assert.deepEqual(a.controller.menuSummary(),{state:'present',name:'Verified Character'});
 assert.deepEqual(a.counts(),{calls:1,writes:0});assert.equal(a.controller.availability(),'present');assert.equal(JSON.stringify(source),before);
 const b=setup({legacy:empty,clock:empty});assert.deepEqual(b.controller.menuSummary(),{state:'missing',name:null});assert.deepEqual(b.counts(),{calls:1,writes:0});
 for(const name of [null,'','   ',42,'x'.repeat(129)])assert.deepEqual(setup({legacy:empty,clock:{...ready,name}}).controller.menuSummary(),{state:'present',name:null});
});
test('unavailable, pending, occupied, profile-required and authority loss do not publish identity',()=>{
 for(const state of ['pending','occupied','profile-required','unavailable','checking'])assert.deepEqual(setup({legacy:empty,clock:{...ready,state}}).controller.menuSummary(),{state:'unavailable',name:null});
 assert.deepEqual(setup({legacy:{state:'unavailable'},clock:ready}).controller.menuSummary(),{state:'unavailable',name:null});
 assert.deepEqual(setup({legacy:empty,clock:{...ready,recovery:true}}).controller.menuSummary(),{state:'unavailable',name:null});
 for(const [phase,state] of [['open','active'],['quarantined','blocked']]){const a=setup({legacy:empty,clock:ready},phase);assert.deepEqual(a.controller.menuSummary(),{state,name:null});assert.deepEqual(a.counts(),{calls:0,writes:0});}
 const lost=setup({legacy:empty,clock:ready},'idle','quarantined');assert.deepEqual(lost.controller.menuSummary(),{state:'blocked',name:null});assert.deepEqual(lost.counts(),{calls:1,writes:0});
});
test('actual saved screen refreshes once, uses name only in present state and rechecks admission before open',()=>{
 const s=readFileSync(new URL('./index.js',import.meta.url),'utf8');
 const start=s.indexOf(' const refreshSaves='),end=s.indexOf('\n function startCreation',start);
 assert.ok(start>=0&&end>start);let reads=0,shown=null,availability=null;
 const refresh=new Function('lock','reviewRef','setSavedName','setReviewState',s.slice(start,end)+'\nreturn refreshSaves;')({current:false},{current:{menuSummary:()=>{reads++;return {state:'present',name:'Verified Character'};}}},n=>{shown=n;},v=>{availability=v;});
 refresh();assert.equal(reads,1);assert.equal(shown,'Verified Character');assert.equal(availability,'present');
 assert.ok(s.includes("onSavedCharacters={()=>{if(!lock.current){refreshSaves();setScreen('saves');}}}"));
 assert.ok(s.includes("reviewState==='present'?(savedName??'Saved character — name unavailable')"));
 assert.ok(s.includes("if(reviewRef.current.availability()!==required)throw Error('review admission changed')"));
 assert.ok(s.includes('label="Open saved character" primary disabled={!canResume}'));
 assert.ok(s.includes('One review file, not the final three-slot save system.'));
 assert.ok(s.includes('lock.current=true;setBusy(true);setError(null);setSavedName(null);'));
});
