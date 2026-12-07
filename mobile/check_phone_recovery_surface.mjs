// Review-only source contract. No React Native mount or storage authority.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const phone=readFileSync(new URL('./PhonePanel.js',import.meta.url),'utf8');
const entry=readFileSync(new URL('./index.js',import.meta.url),'utf8');
const shared=phone.slice(phone.indexOf('function PhoneRecovery('),phone.indexOf('export function PhonePanel('));
const start=phone.indexOf(' if(route===\'status\'||route===\'direct-status\')');
const status=phone.slice(start,phone.indexOf(' return <View style={s.overlay}',start+10));
test('other phone routes get shared recovery without duplicating Whisper or StreetHop',()=>{
 const declaration=phone.match(/const usesSharedRecovery=route=>[^;]+;/);
 assert.ok(declaration);
 const policy=new Function(declaration[0]+'return usesSharedRecovery;')();
 for(const route of ['home','maps','threadline','chronicle','dayframe','pulsewire','status','direct-status','unknown'])assert.equal(policy(route),true);
 for(const route of ['whisper','streethop'])assert.equal(policy(route),false);
 assert.equal((phone.match(/usesSharedRecovery\(route\)&&<PhoneRecovery/g)||[]).length,1);
});
test('direct and phone status both expose recovery and gate profile completion',()=>{
 assert.ok(start>=0);
 assert.match(status,/<PhoneRecovery pending=\{pending\} busy=\{busy\} notice=\{notice\} onRecover=\{onRecover\}\/>/);
 assert.match(status,/onCompleteProfile=\{busy\|\|pending\?null:onCompleteProfile\}/);
});
test('shared recovery does not offer new gameplay actions',()=>{
 assert.match(shared,/if\(!pending&&!notice\)return null/);
 assert.match(shared,/const disabled=!!busy\|\|typeof onRecover!==\x27function\x27/);
 assert.match(shared,/pending&&<Pressable[^\n]+disabled=\{disabled\}[^\n]+onPress=\{onRecover\}/);
 assert.match(shared,/notice&&<Text accessibilityRole="alert"/);
 assert.doesNotMatch(shared,/onSend|onMove|onChooseObjective|onChooseContact|onCompleteProfile/);
});
test('existing specialized recovery routes and centralized app action fence are retained',()=>{
 const whisper=phone.slice(phone.indexOf('function WhisperPanel('),phone.indexOf('function StreetHopPanel('));
 const street=phone.slice(phone.indexOf('function StreetHopPanel('),phone.indexOf('const usesSharedRecovery='));
 for(const part of [whisper,street])assert.equal((part.match(/Recover pending action/g)||[]).length,1);
 assert.match(entry,/pending=\{actionUnresolved\}/);
 assert.match(entry,/onRecover=\{\(\)=>act\(\x27refresh\x27\)\}/);
 assert.match(entry,/recoveryRef\.current&&method!==\x27refresh\x27/);
});
