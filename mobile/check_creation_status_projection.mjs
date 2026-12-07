import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {projectCreationStatus} from './creation_status_projection.mjs';
import {newAgeFreeDraft,ageFreeProfileFromDraft} from './age_free_creation.mjs';
import {newDraft,profileFromDraft} from './character_draft.mjs';
import {initialHumanAttributes} from './initial_human_attributes.mjs';
const fields={name:' Rowan ',alias:' R ',background:'family',alignment:'Undefined',allocation:{'0:0':6}};
const v2=()=>ageFreeProfileFromDraft({...newAgeFreeDraft(),...fields});
const v1=()=>profileFromDraft({...newDraft(),...fields,age:'12'});
test('valid age-free profile keeps identity and allocations without an age row or synthetic baseline',()=>{
 const p=v2(),before=JSON.stringify(p),s=projectCreationStatus(p);
 assert.deepEqual(s.identityRows,[['Name','Rowan'],['Alias','R'],['Background','A stable family life'],['Intended alignment','Undefined']]);
 assert.equal(s.baseline,null);assert.equal(s.canComplete,false);
 assert.deepEqual(s.profile.allocation,{'0:0':6});
 assert.match(s.note,/Creation profile saved/);
 assert.equal(JSON.stringify(p),before);
 assert.equal(Object.hasOwn(s.profile,'age'),false);
});
test('legacy v1 presentation retains existing historical baseline and identity',()=>{
 const p=v1(),s=projectCreationStatus(p);
 assert.deepEqual(s.baseline,initialHumanAttributes(p));
 assert.deepEqual(s.identityRows[1],['Starting age','12']);
 assert.equal(s.canComplete,false);
 assert.match(s.note,/Profile-derived initial values/);
});
test('missing profile is distinct from a valid v2 profile without a baseline',()=>{
 for(const p of [null,undefined]){
  const s=projectCreationStatus(p);assert.equal(s.canComplete,true);assert.equal(s.profile,null);assert.equal(s.baseline,null);assert.deepEqual(s.identityRows,[]);assert.match(s.note,/no creation profile/);
 }
 const s=projectCreationStatus(v2());assert.equal(s.canComplete,false);assert.equal(s.baseline,null);
});
test('invalid or age-bearing v2 cannot masquerade as missing or expose a profile',()=>{
 for(const p of [{},{...v2(),age:12},{...v2(),birth_civil:{}},{...v2(),allocation:null},{...v2(),version:3}]){
  const s=projectCreationStatus(p);assert.equal(s.profile,null);assert.equal(s.canComplete,false);assert.equal(s.baseline,null);assert.deepEqual(s.identityRows,[]);assert.match(s.note,/could not be validated/);
 }
});

test('saved-character menu does not expose historical or migrated age data',()=>{
 const entry=readFileSync(new URL('./index.js',import.meta.url),'utf8');
 const menu=entry.split('\n').find(l=>l.includes('PREVIEW_MODES.map(mode=>'));
 assert.ok(menu);
 assert.doesNotMatch(menu,/Starting age|\.age\b|birth_civil/);
 assert.match(menu,/savedPreviewLabel\(saves\[mode\]\)/);
 assert.match(menu,/Recover this world/);
 assert.match(menu,/openPreview\('open',false,mode\)/);
});
