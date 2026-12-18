import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {recordGate,recordActions,messageChoices,selectedMessage} from './journal_record_actions.mjs';
const view={revision:7,location:'Building lobby',choices:[{id:'LOOK-7',label:'Look around',expected_duration_ms:5000,consequence:'Observe the lobby'},{id:'ASK_CONTACT-7',label:'Ask for contact',expected_duration_ms:10000}]};
const state={view,contacts:[],journal:{objective:{status:'completed'},observationObjective:{status:'available',instruction:'Look around'}}};
test('record actions reuse current authoritative choices and time',()=>{
 const a=recordActions(state);
 assert.equal(a.exploration,null);assert.equal(a.observation.id,'LOOK-7');assert.equal(a.observation.timeLabel,'Expected time: 5 s');assert.equal(a.observation.consequence,'Observe the lobby');assert.equal(a.contact.id,'ASK_CONTACT-7');assert.equal(a.contact.timeLabel,'Expected time: 10 s');
 const legacy={...state,view:{...view,choices:view.choices.map(({expected_duration_ms,...row})=>row)}};
 assert.equal(recordActions(legacy).observation.timeLabel,'Expected time: unavailable');
 assert.equal(recordActions({...state,view:{...view,revision:8}}).observation,null);
 assert.equal(recordActions({...state,view:{...view,choices:[...view.choices,view.choices[0]]}}).observation,null);
 const travel={...state,view:{revision:7,location:'Apartment B2',choices:[{id:'TRAVEL-7',label:'Walk toward Upper-floor landing',expected_duration_ms:60000}]},journal:{objective:{status:'available',instruction:'Walk toward Upper-floor landing'}}};
 assert.equal(recordActions(travel).exploration.timeLabel,'Movement step: 1 min (not full journey)');
 for(const key of ['busy','pending','recoveryRequired','actionBlocked'])assert.deepEqual(recordActions({...state,[key]:true}),{exploration:null,observation:null,contact:null});
 assert.deepEqual(recordActions(null),{exploration:null,observation:null,contact:null});
});
test('record recovery and message selection are gated, no fabricated messages',()=>{
 assert.deepEqual(recordGate(),{blocked:false,recover:false,recoverDisabled:false});
 assert.deepEqual(recordGate({pending:{}}),{blocked:true,recover:true,recoverDisabled:false});
 assert.deepEqual(recordGate({recoveryRequired:true,busy:true}),{blocked:true,recover:true,recoverDisabled:true});
 assert.deepEqual(recordGate({actionBlocked:true}),{blocked:true,recover:false,recoverDisabled:false});
 const w={active:true,choices:[{id:'m1',label:'Say hello'},{id:'m2',label:'Ask'},{id:'m2',label:'Duplicate'},{id:'m3',label:''}]};
 const before=JSON.stringify(w);
 assert.deepEqual(messageChoices(w),[{id:'m1',label:'Say hello'}]);assert.equal(selectedMessage(w,'m1',recordGate()).id,'m1');
 assert.equal(selectedMessage(w,'m2',recordGate()),null);assert.equal(selectedMessage(w,'stale',recordGate()),null);
 for(const key of ['busy','pending','recoveryRequired','actionBlocked'])assert.equal(selectedMessage(w,'m1',recordGate({[key]:true})),null);
 assert.deepEqual(messageChoices({...w,active:false}),[]);assert.deepEqual(messageChoices(null),[]);assert.equal(JSON.stringify(w),before);
});
test('actual modal binding, shared action authority and one record recovery control',()=>{
 const app=readFileSync(new URL('./index.js',import.meta.url),'utf8'),p=readFileSync(new URL('./PhonePanel.js',import.meta.url),'utf8');
 for(const token of ['recoveryRequired={!!(model?.recoveryRequired||actionRecoveryRequired)} actionBlocked={!!locked}','onSend={id=>act(\'send\',id)}','onRecover={()=>act(\'refresh\')}','onChooseObjective={chooseObjective}','onChooseContact={chooseContact}'])assert.ok(app.includes(token),token);
 for(const token of ['recordActions(actionState)','permissionAction.timeLabel','explorationAction.timeLabel','observationAction.timeLabel','selectedMessage(whisper,selected,gate)','JOURNAL_RECORDS.map','disabled={gate.recoverDisabled}'])assert.ok(p.includes(token),token);
 assert.equal((p.match(/label="Recover session"/g)||[]).length,1);assert.ok(!p.includes('Recover pending action'));assert.ok(!p.includes("route==='home'?"));
});
