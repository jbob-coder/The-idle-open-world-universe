import test from 'node:test';
import assert from 'node:assert/strict';
import {projectDayframe} from './dayframe.mjs';
test('fictional date and week are derived from the shared calendar',()=>{
 const v=Object.freeze({date:'2026-11-30 23:59:55',private:'hidden'});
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
