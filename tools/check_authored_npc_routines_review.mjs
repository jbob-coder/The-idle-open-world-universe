import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileLocalRouteDesign} from './local_route_design.mjs';
import {compileAuthoredNpcRoutines} from './authored_npc_routines_review.mjs';
import {toTick,MAX_TICK} from './world_calendar.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const graph=compileLocalRouteDesign(read('../data/world/local_route_design.json'));
const catalog=read('../data/npcs/authored_routines_v01.review.json');
const engine=compileAuthoredNpcRoutines(graph,catalog);
const seed='GODSEED-REVIEW',day=86400000,hour=3600000;
const date=toTick({year:2026,month:12,day:13,hour:0,minute:0,second:0,millisecond:0});
const ids=catalog.characters.map(c=>c.id);
const tests=[
 ['12 distinct established characters, age-free biographies',()=>{assert.equal(engine.count,12);assert.equal(new Set(ids).size,12);for(const c of catalog.characters){assert.equal(engine.profile(c.id).name,c.name);assert.ok(c.background.length>30&&c.personality&&c.voice);assert.ok(!Object.hasOwn(c,'age'));}}],
 ['every actor uses each authored variant once per three-day cycle',()=>{const start=Math.floor(date/day/3)*3*day;for(const id of ids){const variants=Array.from({length:3},(_,i)=>engine.routine(seed,id,start+i*day+8*hour).variant);assert.equal(new Set(variants).size,3);}}],
 ['daily actions mix without repeating within day',()=>{for(const id of ids){const values=[8,13,18].map(h=>engine.routine(seed,id,date+h*hour));assert.equal(new Set(values.map(v=>v.activity.id)).size,3);assert.equal(new Set(values.map(v=>v.variant)).size,1);assert.ok(values.every(v=>graph.location(v.activity.location_id).kind==='anchor'));}}],
 ['different days select different activity sets',()=>{const start=Math.floor(date/day/3)*3*day;for(const id of ids){const sets=Array.from({length:3},(_,i)=>[8,13,18].map(h=>engine.routine(seed,id,start+i*day+h*hour).activity.id).sort().join('/'));assert.equal(new Set(sets).size,3);}}],
 ['boundary times and overnight offstage',()=>{const id=ids[0];for(const [h,slot,next] of [[0,-1,6],[5,-1,6],[6,0,12],[12,1,17],[17,2,21],[21,-1,24],[23,-1,24]]){const v=engine.routine(seed,id,date+h*hour);assert.equal(v.slot,slot);assert.equal(v.next_ms,date+next*hour);assert.equal(v.activity===null,slot===-1);}}],
 ['seeded variation and stable query order',()=>{const a=engine.routine(seed,ids[0],date+8*hour);for(const id of [...ids].reverse())engine.routine(seed,id,date+2*day);assert.deepEqual(engine.routine(seed,ids[0],date+8*hour),a);assert.ok(Array.from({length:20},(_,i)=>engine.routine('seed-'+i,ids[0],date+8*hour).variant).some(v=>v!==a.variant));}],
 ['reload exact and immutable output',()=>{const a=engine.routine(seed,ids[0],date+8*hour),b=compileAuthoredNpcRoutines(graph,JSON.parse(JSON.stringify(catalog)));assert.deepEqual(b.routine(seed,ids[0],date+8*hour),a);assert.ok(Object.isFrozen(a)&&Object.isFrozen(a.activity)&&Object.isFrozen(engine.profile(ids[0])));}],
 ['invalid profile, private dwelling and duplicate pattern rejected',()=>{for(const change of [c=>c.characters.push(c.characters[0]),c=>c.characters[0].activities[0].location_id='LOC-0015',c=>c.characters[0].patterns.push(c.characters[0].patterns[0]),c=>c.characters[0].patterns[0]=['A1','A1','A3'],c=>c.characters[0].age=18]){const c=JSON.parse(JSON.stringify(catalog));change(c);assert.throws(()=>compileAuthoredNpcRoutines(graph,c));}}],
 ['invalid query and maximum calendar handled',()=>{for(const args of [['',ids[0],date],[seed,'NPC-9999',date],[seed,ids[0],-1],[seed,ids[0],MAX_TICK+1]])assert.throws(()=>engine.routine(...args));assert.equal(engine.routine(seed,ids[0],MAX_TICK).next_ms,MAX_TICK+1);assert.equal(engine.profile('NPC-9999'),null);}],
 ['compiled data isolated from later catalog edits',()=>{const copy=JSON.parse(JSON.stringify(catalog)),e=compileAuthoredNpcRoutines(graph,copy),before=e.routine(seed,ids[0],date+8*hour);copy.characters[0].activities[0].label='changed';copy.characters[0].patterns.reverse();copy.version='changed';assert.deepEqual(e.routine(seed,ids[0],date+8*hour),before);}]
];
for(const [name,fn] of tests){fn();console.log('PASS '+name);}
console.log(tests.length+'/'+tests.length+' passed');
