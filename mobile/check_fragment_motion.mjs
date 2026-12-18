import test from 'node:test';
import assert from 'node:assert/strict';
import {FRAGMENT_COUNT,GROUP_COUNT,fragmentSpec,motionSpec,initialPhase,motionEnabled} from './fragment_motion.mjs';
test('approved 85 irregular multilingual positions and colors are preserved',()=>{
  const rows=Array.from({length:FRAGMENT_COUNT},(_,i)=>fragmentSpec(i,340,580));
  assert.equal(rows.length,85);assert.equal(new Set(rows.map(r=>r.x+','+r.y)).size,85);
  assert.deepEqual([...new Set(rows.map(r=>r.group))],[0,1,2,3,4]);
  assert.equal(rows[0].x,2);assert.equal(rows[0].y,12);
  assert.equal(rows[0].size,29);
  for(const r of rows){assert.ok(r.opacity>0&&r.opacity<=1);assert.ok(r.word<18&&r.color<5);}
});
test('motion is upward, nonuniform and wraps invisibly rather than bouncing',()=>{
  const specs=Array.from({length:GROUP_COUNT},(_,i)=>motionSpec(i,340,580));
  assert.equal(new Set(specs.map(s=>s.duration)).size,GROUP_COUNT);
  for(const s of specs){assert.ok(s.dy<0);assert.equal(s.alpha[0],0);assert.equal(s.alpha.at(-1),0);assert.ok(s.alpha[1]>s.alpha[2]);}
  assert.ok(specs.some(s=>s.dx<0)&&specs.some(s=>s.dx>0));
});
test('responsive layout scales coordinates, keeps text bounded and dims menu',()=>{
  const a=fragmentSpec(8,340,580),b=fragmentSpec(8,680,1160,true);
  assert.equal(b.x,a.x*2);assert.equal(b.y,a.y*2);assert.equal(b.size,a.size*1.25);assert.ok(b.opacity<a.opacity);
});

test('startup begins with all groups already visible and at different phases',()=>{
 const phases=Array.from({length:GROUP_COUNT},(_,i)=>initialPhase(i));
 assert.equal(new Set(phases).size,GROUP_COUNT);
 for(const p of phases)assert.ok(p>=.18&&p<=.68);
});
test('cold launch can animate with unknown initial AppState but honors reduced motion and background',()=>{
 const state={preference:true,reduced:false,appState:null,width:340,height:580};
 assert.equal(motionEnabled(state),true);
 assert.equal(motionEnabled({...state,appState:'active'}),true);
 for(const patch of [{reduced:true},{reduced:null},{appState:'background'},{appState:'inactive'},{preference:false},{width:0},{height:0}])
  assert.equal(motionEnabled({...state,...patch}),false);
});
