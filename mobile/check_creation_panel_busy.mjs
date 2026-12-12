import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const src=readFileSync(new URL('./CharacterPanels.js',import.meta.url),'utf8');
const panel=src.split('export function CharacterCreation(')[1].split('export function AgeFreeCharacterCreation(')[0];
for(const label of ['Name','Age','Alias','Your background'])test('draft input disabled during submission: '+label,()=>assert.ok(panel.includes('accessibilityLabel="'+label+'" editable={!busy}')));
test('draft mutations and navigation use the actual busy guard',()=>{
 const block=panel.slice(panel.indexOf(' const idle='),panel.indexOf(' if(!stage)'));
 for(const busy of [true,false]){
  let draft={alias:'A'},step=1,expanded='x',backs=0;
  const callbacks=new Function('busy','setDraft','setStep','setExpanded','onBack','validStage','draft','stage','step','stages',block+'\nreturn {set,advance,back,idle};')(busy,fn=>{draft=fn(draft)},x=>{step=x},x=>{expanded=x},()=>backs++,()=>true,draft,'alias',1,['name','alias','review']);
  callbacks.set('alias','B'); assert.equal(draft.alias,busy?'A':'B');
  callbacks.advance(); assert.equal(step,busy?1:2); assert.equal(expanded,busy?'x':null);
  callbacks.back();assert.equal(step,busy?1:0); assert.equal(backs,0);
  let calls=0; callbacks.idle(()=>calls++)();assert.equal(calls,busy?0:1);
 }
});
test('all creation actions and allocation controls are disabled while busy',()=>{
 const actions=[...panel.matchAll(/<Action\b[^]*?\/>/g)].map(x=>x[0]);
 assert.ok(actions.length>=10);for(const a of actions)assert.match(a,/disabled=\{busy(?:\|\|[^}]+)?\}/,a);
 assert.match(panel,/disabled=\{busy\|\|!n\} onPress=\{idle/);
 assert.match(panel,/disabled=\{busy\|\|spent\(draft\)>=BUDGET\} onPress=\{idle/);
});
test('invalid stage fails closed and V2 callback respects busy',()=>{
 assert.ok(panel.includes('if(!stage)return'));assert.ok(src.includes("if(!props.busy&&validAgeFreeStage(props.draft,'review'))onProfile"));
 assert.ok(src.includes('ageFree allowProfileSkip={false}'));
});

test('random preset is fresh age-free draft only; selected custom narrative is reviewable',()=>{
 assert.ok(panel.includes('ageFree&&!completing&&<Action label="Randomize background preset" disabled={busy} onPress={idle'));
 assert.ok(panel.includes('const sample=Math.random();setDraft(d=>randomizeAgeFreeBackground(d,sample));'));
 assert.ok(panel.includes('Randomization selects an existing preset only. Full history generation and background bonuses are not active.'));
 assert.ok(panel.includes("ageFree&&draft.background==='custom'&&<Row label=\"Your background\" value={draft.custom.trim()}/>"));
});
