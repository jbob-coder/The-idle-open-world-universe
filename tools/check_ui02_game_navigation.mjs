import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {transitionGamePanel as t,titleReturnAllowed,JOURNAL_RECORDS} from '../mobile/game_panel_navigation.mjs';
const read=p=>readFileSync(new URL('../mobile/'+p,import.meta.url),'utf8');
test('direct character/journal routes preserve all records; no phone launcher',()=>{
 assert.equal(t('story','direct-status'),'direct-status');
 assert.equal(t('story','journal'),'chronicle');
 assert.equal(t('story','open'),'story');
 assert.equal(t('direct-status','status-detail','abilities'),'direct-status/abilities');
 assert.equal(t('direct-status/abilities','back'),'direct-status');
 assert.equal(t('direct-status','back'),'story');
 assert.equal(t('direct-status','status-phone'),'direct-status');
 assert.equal(t('chronicle','back'),'story');
 for(const [id] of JOURNAL_RECORDS){assert.equal(t('chronicle','record',id),id);assert.equal(t(id,'back'),'chronicle');assert.equal(t(id,'close'),'story');}
 assert.equal(t('threadline','record','whisper'),'whisper');
 assert.equal(t('chronicle','record','unknown'),'chronicle');
 assert.throws(()=>t('home','close'));
 assert.equal(titleReturnAllowed({locked:false,localLock:false,recovery:false,blocked:false}),true);
 for(const key of ['locked','localLock','recovery','blocked'])assert.equal(titleReturnAllowed({[key]:true}),false);
});
test('source wiring, not React layout acceptance',()=>{
 const i=read('index.js'),p=read('PhonePanel.js'),s=read('ApprovedStatusPanel.js');
 for(const x of ['label="☰ Menu"','label="Character" story','label="Confirm return to title"','label="Resume game"','label="Journal"','label="Action history"','label="Settings"','data={latest?[latest]:[]}','data={passages}','key={\'current:\'+String(latest?.key??\'opening\')}','setModel(next);setHistoryOpen(false);dispatchPhone(\'close\')','onMenu={null}','transitionGamePanel(old,action,appId)','titleReturnAllowed({locked,localLock:lock.current'])assert.ok(i.includes(x),x);
 assert.ok(!i.includes('label="Phone" story'));assert.ok(!i.includes('label="Status" story'));
 assert.ok(!p.includes("route==='home'?"));assert.ok(p.includes('JOURNAL_RECORDS.map'));assert.ok(p.includes('Back to journal'));assert.ok(!s.includes("['Phone',1"));
});
