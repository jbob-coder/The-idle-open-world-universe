// Cross-area acceptance: passive records use the same fictional clock and
// the current artwork-free UI retains recovery and message-time authority.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JOURNAL_RECORDS,transitionGamePanel} from './game_panel_navigation.mjs';
import {projectDayframe,projectDayframeMonth} from './dayframe.mjs';
import {projectWhisperHistory} from './whisper_history.mjs';
import {toTick} from '../tools/world_calendar.mjs';
import {recordGate,selectedMessage} from './journal_record_actions.mjs';
import {actionTimeLabel} from './scoped_action_catalog.mjs';
import {projectOwnedInventory} from './owned_inventory_model.mjs';
import {selectM2AbilityPageReview} from '../tools/m2_ability_status_presentation.mjs';
test('all current Journal records return to the same story route without a phone launcher',()=>{
 assert.deepEqual(JOURNAL_RECORDS.map(([id])=>id),['maps','streethop','threadline','whisper','dayframe','pulsewire']);
 for(const [id] of JOURNAL_RECORDS){
  assert.equal(transitionGamePanel('story','journal'),'chronicle');
  assert.equal(transitionGamePanel('chronicle','record',id),id);
  assert.equal(transitionGamePanel(id,'back'),'chronicle');
  assert.equal(transitionGamePanel(id,'close'),'story');
  assert.equal(transitionGamePanel('story','record',id),'story');
 }
 assert.equal(transitionGamePanel('threadline','record','whisper'),'whisper');
 assert.equal(transitionGamePanel('whisper','record','threadline'),'whisper');
 assert.equal(transitionGamePanel('chronicle','record','unknown'),'chronicle');
 assert.equal(transitionGamePanel('story','open'),'story');
});
test('calendar and committed messages agree across midnight, leap day and month browsing',()=>{
 const view={date:'2024-03-01 00:00:02'},original=JSON.stringify(view);
 const midnight=toTick({year:2024,month:3,day:1,hour:0,minute:0,second:0,millisecond:0});
 const make=(id,at_ms)=>({id,to:'Mara',text:'Prepared message',at_ms,status:'sent_no_delivery_record'});
 const raw=[make('a',midnight-3000),make('b',midnight+2000)],before=JSON.stringify(raw);
 const h=projectWhisperHistory(raw),d=projectDayframe(view),m=projectDayframeMonth(view),prev=projectDayframeMonth(view,m.previous);
 assert.equal(h[0].timestamp,'2024-02-29 23:59:57');
 assert.equal(h[1].timestamp,d.date+' '+d.time);
 assert.equal(prev.cells.filter(Boolean).length,29);
 assert.equal(prev.cells.filter(x=>x?.current).length,0);
 assert.equal(m.cells.filter(x=>x?.current).length,1);
 assert.equal(m.cells.find(x=>x?.current).date,d.date);
 assert.equal(projectDayframeMonth(view).index,m.index);
 assert.equal(projectDayframe({date:'2023-02-29 00:00:00'}),null);
 assert.equal(projectWhisperHistory([raw[1],raw[0]]),null);
 assert.equal(projectWhisperHistory([raw[0],{...raw[1],id:'a'}]),null);
 assert.equal(projectWhisperHistory([{...raw[0],status:'delivered'}]),null);
 assert.equal(JSON.stringify(view),original);
 assert.equal(JSON.stringify(raw),before);
});
test('current successor preserves message duration and guards Character and message projections during recovery',()=>{
 const panel=readFileSync(new URL('./PhonePanel.js',import.meta.url),'utf8');
 const tag=panel.match(/<ApprovedStatusPanel [^\n]+/)[0],expr=tag.match(/pending=\{([^}]+)\}/)[1];
 const pendingGate=new Function('pending','recoveryRequired','return '+expr);
 const w={active:true,choices:[{id:'MSG_HELLO-1',label:'Hello',expected_duration_ms:5000}]};
 const v={worldId:'w',epochId:'e',actor:'p',revision:1,ownStatus:{inventory:[{item_id:'ECO-SUPPLY',quantity:2}]},abilityStatus:{version:'M2AbilityPage-review-v1',worldId:'w',epochId:'e',actor:'p',revision:1}};
 for(const busy of [false,true])for(const pending of [false,true])for(const recoveryRequired of [false,true]){
  const blocked=busy||pending||recoveryRequired,gate=recordGate({busy,pending,recoveryRequired}),options={busy,pending:pendingGate(pending,recoveryRequired)};
  assert.equal(gate.blocked,blocked);
  assert.equal(selectedMessage(w,'MSG_HELLO-1',gate)?.id??null,blocked?null:'MSG_HELLO-1');
  assert.equal(projectOwnedInventory(v,options)?.[0]?.quantity??null,blocked?null:2);
  assert.equal(selectM2AbilityPageReview(v,options),blocked?null:v.abilityStatus);
 }
 assert.equal(actionTimeLabel(selectedMessage(w,'MSG_HELLO-1',recordGate())),'Expected time: 5 s');
 assert.ok(panel.includes('actionTimeLabel(c)'));
 assert.ok(!/MapArtworkSlot|AssetSlot|scenePanelHeight/.test(panel));
});
