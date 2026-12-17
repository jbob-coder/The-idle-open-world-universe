import assert from 'node:assert/strict';
import {toTick,fromTick,weekday,ageAt,anniversary,MAX_TICK,addMilliseconds,legacySecondsToMilliseconds,fromTickSeconds} from './world_calendar.mjs';
const epoch=Date.parse('0001-01-01T00:00:00.000Z');
const DAY=86400000;
const civil=d=>({year:d.getUTCFullYear(),month:d.getUTCMonth()+1,day:d.getUTCDate(),hour:d.getUTCHours(),minute:d.getUTCMinutes(),second:d.getUTCSeconds(),millisecond:d.getUTCMilliseconds()});
let samples=0;
function check(t){const d=new Date(epoch+t),v=civil(d); assert.deepEqual(fromTick(t),v);assert.equal(toTick(v),t);assert.equal(weekday(t),((d.getUTCDay()+6)%7)+1);samples++;}
const start=Date.parse('1600-01-01T00:00:00Z')-epoch;
for(let i=0;i<146097;i++){check(start+i*DAY);check(start+(i+1)*DAY-1);}
for(let y=1;y<=9999;y++){let d=new Date(0);d.setUTCFullYear(y,0,1);d.setUTCHours(0,0,0,0);const t=d.getTime()-epoch;check(t);check(t+12345);if(t>0)check(t-1);}
check(0);check(MAX_TICK);
const open={year:2026,month:9,day:7,hour:8,minute:5,second:0,millisecond:0};
const birth={year:1982,month:2,day:14,hour:12,minute:0,second:0,millisecond:0};
const actual=toTick(open); const claimed=63924365100000;
assert.equal(actual,Date.parse('2026-09-07T08:05:00.000Z')-epoch);
const leap={year:2004,month:2,day:29,hour:8,minute:0,second:0,millisecond:125};
for(let y=1;y<=100;y++){const a=toTick(anniversary(leap,y));assert.equal(ageAt(leap,a-1),y-1);assert.equal(ageAt(leap,a),y);}
assert.equal(addMilliseconds(MAX_TICK-1,1),MAX_TICK);assert.throws(()=>addMilliseconds(MAX_TICK,1));assert.throws(()=>fromTickSeconds(125));assert.throws(()=>legacySecondsToMilliseconds({calendar_version:'world-reference-v1',tick:1}));
console.log(JSON.stringify({node:process.version,tz:process.env.TZ??null,calendar_samples:samples,checks_per_sample:3,anniversary_checks:200,range_legacy_controls:4,opening_civil:open,computed_ms:actual,fixture_test_ms:claimed,fixture_test_date:fromTick(claimed),difference_ms:claimed-actual,age_at_opening:ageAt(birth,actual),weekday_at_opening:weekday(actual),result:'PASS calendar oracle; inspect fixture equality separately'},null,2));
