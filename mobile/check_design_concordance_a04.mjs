import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {projectB2Whisper,b2MessageText,messageRows} from '../tools/b2_whisper.mjs';
import {messageChoices,selectedMessage,recordGate} from './journal_record_actions.mjs';
import {catalogRows,filterCatalog,actionTimeLabel,shortcutRows} from './scoped_action_catalog.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=read('./index.js'),panel=read('./PhonePanel.js'),gateway=read('../tools/m1a_demo_gateway.mjs'),session=read('../tools/m1a_player_session.mjs');
const rowsByCategory={'Movement':['TRAVEL','RETURN','RESUME'],'Conversation':['GREET','GREET_AGAIN','TALK','ASK_NAME','ASK_CONTACT','END_CONTACT'],'Work and trade':['APPLY_JOB','ACCEPT_JOB','WORK_SHIFT','BUY_SUPPLY'],'Training and abilities':['TRAIN_BALANCE','TRAIN_CONTROL','M2_INSPECT','M2_CLAIM','M2_ACTIVATE','TRAIN_CONTACT_BIAS','TRAIN_RELEASE_BIAS','TRAIN_GRIP_BIAS_2'],'Combat':['M3_ENTER','M3_EXCHANGE','M3_GUARD','M3_WITHDRAW'],'Rest and wait':['WAIT','WAIT_MINUTE','REST_HOME'],'Other':['LOOK']};
test('all current reviewed row families remain reachable, scopes are not fabricated',()=>{
 const input=Object.values(rowsByCategory).flat().map(row=>({id:row+'-7',label:row,expected_duration_ms:5000}));
 const rows=catalogRows({revision:7,choices:input});
 assert.equal(rows.length,input.length);
 assert.equal(new Set(rows.map(r=>r.id)).size,input.length);
 assert.equal(shortcutRows(rows).length,2);
 for(const [group,ids] of Object.entries(rowsByCategory))for(const id of ids){
  const r=rows.find(x=>x.id===id+'-7');assert.equal(r.category,group);
  const scope=group==='Movement'||id==='END_CONTACT'?'other':'current';
  assert.equal(r.scope,scope);assert.equal(filterCatalog(rows,{scope,category:group,query:id}).some(x=>x.id===r.id),true);
  assert.equal(filterCatalog(rows,{scope:scope==='other'?'current':'other'}).some(x=>x.id===r.id),false);
  assert.ok(actionTimeLabel(r).includes('5 s'));
 }
 assert.equal(filterCatalog(rows,{scope:'current'}).length+filterCatalog(rows,{scope:'other'}).length,rows.length);
 assert.ok(session.includes('v.choices.filter(c=>!isB2Message(c.row_id))'));
 assert.ok(session.includes('projectB2Whisper('));
 assert.ok(gateway.includes('expected_duration_ms:durationMs'));
 assert.ok(gateway.includes('makeChoice(world,row,b2MessageText(row),5000)'));
 assert.ok(app.includes("onPress={()=>act('continue')}"));
 assert.ok(app.includes("onSend={id=>act('send',id)}"));
 assert.ok(app.includes('shortcuts.map(c=>'));
 assert.ok(app.includes("label=\"Other actions\" story"));
 assert.ok(app.includes("onChoose={id=>select(id,true)}"));
 assert.ok(app.includes('actionTimeLabel(selectedAction)'));
 assert.ok(app.includes('minHeight:52'));assert.ok(app.includes('minHeight:56'));
});
function projected(duration){
 const identity={world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P'};
 const view={...identity,actor_visible_revision:1,choices:messageRows.map(row=>({row_id:row,choice_id:row+'-1',label:b2MessageText(row),preview:duration===undefined?{}:{expected_duration_ms:duration}}))};
 const segments=[{receipt_bytes:JSON.stringify({...identity,source_row_id:'ASK_CONTACT',outcome:'completed',receipt_id:'grant-1'})}];
 return projectB2Whisper(view,segments,[{id:'contact'}]);
}
test('prepared message time survives existing own-scope projection and passive selection',()=>{
 const w=projected(5000);assert.ok(w?.active);assert.equal(w.history.length,0);assert.equal(w.choices.length,messageRows.length);
 const copy=JSON.stringify(w);
 for(const c of messageChoices(w)){assert.equal(c.expected_duration_ms,5000);assert.equal(actionTimeLabel(c),'Expected time: 5 s');assert.deepEqual(selectedMessage(w,c.id,recordGate()),c);assert.equal(selectedMessage(w,c.id,recordGate({pending:true})),null);}
 assert.equal(JSON.stringify(w),copy);
 for(const value of [undefined,0,-1,0.5,'5000',null,Infinity])for(const c of messageChoices(projected(value))){assert.ok(!Object.hasOwn(c,'expected_duration_ms'));assert.equal(actionTimeLabel(c),'Expected time: unavailable');}
 const duplicated={...w,choices:[...w.choices,w.choices[0]]};assert.equal(messageChoices(duplicated).some(c=>c.id===w.choices[0].id),false);
 assert.equal(selectedMessage(w,'stale',recordGate()),null);
 assert.ok(panel.includes('<Text style={s.name}>{c.label}</Text><Text style={s.small}>{actionTimeLabel(c)}</Text>'));
 assert.ok(panel.includes('selectedMessage(whisper,selected,gate)'));
 assert.ok(panel.includes('onSend(current.id)'));
});
