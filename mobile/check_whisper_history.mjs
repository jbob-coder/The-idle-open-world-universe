import test from 'node:test';
import assert from 'node:assert/strict';
import {toTick,MAX_TICK} from '../tools/world_calendar.mjs';
import {projectWhisperHistory as project} from './whisper_history.mjs';
const row={id:'R1',to:'Mara',text:'Hello',at_ms:toTick({year:2026,month:11,day:30,hour:23,minute:59,second:55,millisecond:0}),status:'sent_no_delivery_record'};
test('committed fictional timestamps cross midnight without device time or private fields',()=>{
 const history=[{...row,private:'hidden'},{...row,id:'R2',at_ms:row.at_ms+5000}];
 const before=JSON.stringify(history),p=project(history);
 assert.deepEqual(p.map(r=>r.timestamp),['2026-11-30 23:59:55','2026-12-01 00:00:00']);
 assert.ok(p.every(r=>r.status==='sent_no_delivery_record'));
 assert.ok(Object.isFrozen(p)&&Object.isFrozen(p[0]));
 assert.equal(JSON.stringify(history),before);
 assert.ok(!JSON.stringify(p).includes('hidden'));
});
test('calendar endpoints and subsecond data are represented exactly',()=>{
 assert.equal(project([{...row,at_ms:0}])[0].timestamp,'0001-01-01 00:00:00');
 assert.equal(project([{...row,at_ms:MAX_TICK}])[0].timestamp,'9999-12-31 23:59:59.999');
});
test('malformed or contradictory records fail closed, not as an empty history',()=>{
 for(const m of [null,{...row,at_ms:-1},{...row,at_ms:MAX_TICK+1},{...row,at_ms:'1'},{...row,status:'delivered'},{...row,id:''},{...row,to:''},{...row,text:''}])assert.equal(project([m]),null);
 assert.equal(project([row,row]),null);
 assert.equal(project([row,{...row,id:'R2',at_ms:row.at_ms-1}]),null);
 assert.equal(project([row,{...row,id:'R2'}]),null);
 assert.equal(project(null),null);
 assert.deepEqual(project([]),[]);
});
