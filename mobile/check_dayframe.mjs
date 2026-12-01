import test from 'node:test';
import assert from 'node:assert/strict';
import {projectDayframe,projectDayframeMonth} from './dayframe.mjs';
test('fictional date and week are derived from the shared calendar',()=>{
 const v=Object.freeze({date:'2026-11-30 23:59:55',private:'hidden'});

test('month grid uses Monday-first calendar and actual current date only',()=>{
 const v=Object.freeze({date:'2026-12-01 00:00:00',secret:'hidden'}),p=projectDayframeMonth(v);
 assert.equal(p.year,2026);assert.equal(p.month,12);assert.equal(p.cells[0],null);
 assert.equal(p.cells[1].date,'2026-12-01');assert.equal(p.cells[1].current,true);
 assert.equal(p.cells.filter(Boolean).length,31);assert.equal(p.cells.length%7,0);
 assert.equal(p.cells.filter(c=>c?.current).length,1);
 assert.equal(projectDayframeMonth(v,p.previous).cells.filter(c=>c?.current).length,0);
 assert.equal(projectDayframeMonth(v,p.next).year,2027);
 assert.equal(projectDayframeMonth(v,p.next).month,1);
 assert.ok(Object.isFrozen(p.cells)&&Object.isFrozen(p.cells[1]));
 assert.ok(!JSON.stringify(p).includes('hidden'));assert.equal(v.date,'2026-12-01 00:00:00');
});
test('month lengths, century leap rules and both calendar ends',()=>{
 for(const [year,count] of [[1900,28],[2000,29],[2024,29],[2026,28]]){
  assert.equal(projectDayframeMonth({date:year+'-02-01 00:00:00'}).cells.filter(Boolean).length,count);
 }
 const first=projectDayframeMonth({date:'1-01-01 00:00:00'});
 assert.equal(first.previous,null);assert.equal(first.index,0);assert.equal(first.cells[0].date,'0001-01-01');
 const last=projectDayframeMonth({date:'9999-12-31 23:59:59'});
 assert.equal(last.next,null);assert.equal(last.cells.filter(Boolean).at(-1).date,'9999-12-31');
 assert.equal(last.cells.filter(c=>c?.current).length,1);
});
test('invalid selection fails closed and Today follows refreshed world date',()=>{
 const v={date:'2026-12-31 23:59:55'},p=projectDayframeMonth(v),next={date:'2027-01-01 00:00:00'};
 for(const bad of [-1,119988,1.5,'1',NaN,Infinity,{}])assert.equal(projectDayframeMonth(v,bad),null);
 assert.equal(projectDayframeMonth(null,p.index),null);
 assert.equal(projectDayframeMonth(next,p.index).cells.filter(c=>c?.current).length,0);
 assert.equal(projectDayframeMonth(next).index,p.next);
 assert.equal(projectDayframeMonth(next).cells.filter(c=>c?.current).length,1);
});
 const p=projectDayframe(v);assert.equal(p.weekday,'Monday');assert.equal(p.time,'23:59:55');
 assert.equal(p.week.length,7);assert.equal(p.week[0].date,'2026-11-30');assert.equal(p.week[6].date,'2026-12-06');
 assert.equal(p.week.filter(x=>x.current).length,1);assert.equal(p.appointments,'not_connected');
 assert.ok(!JSON.stringify(p).includes('hidden'));assert.deepEqual(projectDayframe(v),p);
});
test('midnight rollover follows the supplied fictional clock',()=>{
 const a=projectDayframe({date:'2026-11-30 23:59:55'}),b=projectDayframe({date:'2026-12-01 00:00:00'});
 assert.equal(b.weekday,'Tuesday');assert.equal(b.week.find(x=>x.current).date,'2026-12-01');
 assert.deepEqual(a.week.map(x=>x.date),b.week.map(x=>x.date));
});
test('leap dates and calendar bounds',()=>{
 assert.equal(projectDayframe({date:'2024-02-29 00:00:00'}).weekday,'Thursday');
 assert.equal(projectDayframe({date:'1-01-01 00:00:00'}).week[0].date,'0001-01-01');
 const p=projectDayframe({date:'9999-12-31 23:59:59'});assert.equal(p.week.at(-1).date,'9999-12-31');
 assert.equal(p.week.filter(x=>x.current).length,1);
});
test('invalid date and missing public view fail closed',()=>{
 for(const date of ['2026-02-29 00:00:00','2026-11-31 00:00:00','2026-01-01 24:00:00','0-01-01 00:00:00','2026-01-01','2026-01-01T00:00:00Z','2026-01-01 00:00:00\n',null,3])assert.equal(projectDayframe({date}),null);
 assert.equal(projectDayframe(null),null);
});
