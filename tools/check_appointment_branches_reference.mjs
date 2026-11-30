import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createAppointmentDraftReference} from './appointment_branches_reference.mjs';
function runAppointmentChecks(create,g,assert){
  const hour=3600000;
  const life=(id,a,b)=>({event_id:id,start_ms:a,end_ms:b,kind:"life",contact_ms:null,contact_result:null,objective_fulfilled:false});
  const meet=(id,a,b,result,fulfilled=false,t=b)=>({event_id:id,start_ms:a,end_ms:b,kind:"encounter",contact_ms:t,contact_result:result,objective_fulfilled:fulfilled});
  const tests=[
    ()=>{const w=create(g);const a=w.read();assert(a.now_ms===g.opening_ms&&a.appointment_phase==="early"&&!a.objective_completed);assert(JSON.stringify(a)===JSON.stringify(w.read()));},
    ()=>{const w=create(g);w.consume(life("train",g.opening_ms,g.opening_ms+hour));w.consume(life("explore",g.opening_ms+hour,g.opening_ms+3*hour));assert(w.read().now_ms===g.opening_ms+3*hour&&!w.read().objective_completed);},
    ()=>{const w=create(g);const a=w.consume(meet("early",g.opening_ms,g.opening_ms+hour,"met"));assert(a.branch==="early:met"&&!a.newly_completed&&!w.read().objective_completed);},
    ()=>{const w=create(g);const a=w.consume(meet("early",g.opening_ms,g.opening_ms+hour,"met",true));assert(a.newly_completed&&w.read().completed_by==="early"&&a.paragraphs.length===2);w.consume(life("later",w.read().now_ms,w.read().now_ms+hour));assert(w.read().objective_completed);},
    ()=>{const w=create(g);for(const o of ["unavailable","refused"]){const t=w.read().now_ms;const a=w.consume(meet(o,t,t+hour,o));assert(a.branch==="early:"+o&&!a.newly_completed);}assert(!w.read().objective_completed);},
    ()=>{const w=create(g);w.consume(life("life",g.opening_ms,g.start_ms));const a=w.consume(meet("ontime",g.start_ms,g.start_ms,"met",true));assert(a.branch==="scheduled:met"&&a.newly_completed);},
    ()=>{const w=create(g);w.consume(life("life",g.opening_ms,g.end_ms));assert(w.read().appointment_phase==="late"&&!w.read().objective_completed);const a=w.consume(meet("late",g.end_ms,g.end_ms,"met",true));assert(a.branch==="late:met"&&a.newly_completed);},
    ()=>{const w=create(g);const e=meet("first",g.opening_ms,g.opening_ms+hour,"met",true);w.consume(e);const t=w.read().now_ms;const b=w.consume(meet("second",t,t+hour,"met",true));assert(!b.newly_completed&&b.paragraphs.length===1);const before=JSON.stringify(w.exportLog());assert(w.consume(e).replayed&&JSON.stringify(w.exportLog())===before);assert.throws(()=>w.consume({...e,objective_fulfilled:false}));},
    ()=>{const w=create(g);w.consume(life("explore",g.opening_ms,g.start_ms));w.consume(meet("meet",g.start_ms,g.start_ms+1,"met",true));const recovered=create(g,JSON.parse(JSON.stringify(w.exportCheckpoint())));assert(JSON.stringify(recovered.read())===JSON.stringify(w.read()));assert(recovered.consume(w.exportLog()[1]).replayed);},
    ()=>{const w=create(g);const before=JSON.stringify(w.read());for(const e of [life("gap",g.opening_ms+1,g.opening_ms+2),{...life("bad",g.opening_ms,g.opening_ms+1),objective_fulfilled:true},meet("false",g.opening_ms,g.opening_ms+1,"refused",true),{...meet("private",g.opening_ms,g.opening_ms+1,"refused"),private_reason:"secret"},meet("outside",g.opening_ms,g.opening_ms+1,"met",false,g.opening_ms+2)])assert.throws(()=>w.consume(e));assert(JSON.stringify(w.read())===before&&w.exportLog().length===0);},
    ()=>{const bad=JSON.parse(JSON.stringify(g));delete bad.branches["late:refused"];assert.throws(()=>create(bad));bad.status="active";assert.throws(()=>create(bad));},
    ()=>{const w=create(g);w.consume(life("before",g.opening_ms,g.end_ms-1));const a=w.consume(meet("edge",g.end_ms-1,g.end_ms,"met",false,g.end_ms-1));assert(a.branch==="scheduled:met"&&w.read().appointment_phase==="late");}
    ,()=>{const w=create(g);const e=meet("pin",g.opening_ms,g.opening_ms+1,"met",true);const original=w.consume(e);const checkpoint=JSON.parse(JSON.stringify(w.exportCheckpoint()));assert.deepEqual(create(g,checkpoint).consume(e).paragraphs,original.paragraphs);const changed=structuredClone(g);changed.branches.objective="Changed objective text.";assert.throws(()=>create(changed,checkpoint));changed.branches.objective=g.branches.objective;changed.start_ms++;assert.throws(()=>create(changed,checkpoint));assert.throws(()=>create({...g,appointment_id:"OTHER"},checkpoint));assert.throws(()=>create(g,w.exportLog()));},
    ()=>{const w=create(g);w.consume(life("walk",g.opening_ms,g.opening_ms+1));const c=w.exportCheckpoint();let reads=0;Object.defineProperty(c.events,"0",{enumerable:true,get(){reads++;return w.exportLog()[0];}});assert.throws(()=>create(g,c));assert.equal(reads,0);const d=w.exportCheckpoint();d.events.push(d.events[0]);assert.throws(()=>create(g,d));const extra=w.exportCheckpoint();extra.events.extra=true;assert.throws(()=>create(g,extra));const detached=w.exportCheckpoint();detached.events[0].end_ms++;assert.equal(w.read().now_ms,g.opening_ms+1);}
  ];
  tests.forEach(f=>f());return tests.length;
}
const graph=JSON.parse(readFileSync(new URL('../data/narrative/appointment_branches_draft.json',import.meta.url),'utf8'));
console.log(`${runAppointmentChecks(createAppointmentDraftReference,graph,assert)} appointment checks passed`);
