import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as d from '../mobile/character_draft.mjs';
import * as m from '../mobile/age_free_creation.mjs';
import {validateAgeFreeProfile} from '../mobile/age_free_profile_candidate.mjs';
test('age-free draft and direct background choices preserve validation',()=>{
 let x=m.newAgeFreeDraft();
 assert.ok(!Object.hasOwn(x,'age'));assert.ok(!m.validAgeFreeStage(x,'name'));
 x={...x,name:'Test'};
 assert.ok(m.validAgeFreeStage(x,'name'));assert.ok(m.validAgeFreeStage(x,'alias'));
 for(const [id] of d.backgrounds){const y={...x,background:id};assert.equal(m.validAgeFreeStage(y,'background'),id!=='custom');if(id==='custom')assert.ok(m.validAgeFreeStage({...y,custom:'A fictional history'},'background'));}
 x={...x,background:'family',alignment:'Undefined'};assert.ok(!m.validAgeFreeStage(x,'review'));
 for(let i=0;i<d.BUDGET;i++)x=d.changeAllocation(x,'0:0',1);
 assert.equal(d.spent(x),6);assert.equal(d.changeAllocation(x,'0:1',1),x);assert.ok(m.validAgeFreeStage(x,'review'));
 const p=m.ageFreeProfileFromDraft(x);assert.ok(validateAgeFreeProfile(p));assert.ok(!Object.hasOwn(p,'age'));assert.ok(p.background==='family'&&p.alias===null);
 x=d.changeAllocation(x,'0:0',-1);assert.ok(!m.validAgeFreeStage(x,'review'));
});
test('character creation source contract, not a rendered UI test',()=>{
 const s=readFileSync(new URL('../mobile/CharacterPanels.js',import.meta.url),'utf8'),c=s.slice(s.indexOf('export function CharacterCreation'),s.indexOf('const activityDuration'));
 for(const label of ['Name','Age','Alias','Your background'])assert.ok(c.includes('accessibilityLabel="'+label+'" editable={!busy}'));
 assert.ok(c.includes('Step {step+1} of {stages.length}'));assert.ok(!c.includes('Choose this background'));assert.ok(c.includes("disabled={busy} onPress={()=>set('background',id)}"));
 assert.ok(c.includes('disabled={busy||!n}')&&c.includes('disabled={busy||spent(draft)>=BUDGET}'));assert.ok(c.includes('>Remove</Text>')&&c.includes('>Add</Text>'));assert.ok(s.includes('minWidth:64,minHeight:48'));assert.ok(s.includes("flexWrap:'wrap'"));assert.ok(c.includes('ageFree allowProfileSkip={false}'));assert.ok(c.includes("disabled={busy||!validStage(draft,'review')}"));assert.ok(!/\b(Image|Animated|require\()\b/.test(c));assert.equal((c.match(/<ScrollView\b/g)||[]).length,1);
});
