import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {nextMasteryDaySlice as slice} from './m2_mastery_day_slice_review.mjs';

// This QA branch does not carry the Clock source. Point to the pinned source
// from #291; refuse a substituted calendar rather than testing a mock.
const path = process.env.GODSEED_CALENDAR_PATH;
assert(path, 'set GODSEED_CALENDAR_PATH to #291 tools/world_calendar.mjs');
const bytes = readFileSync(path);
assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'),
  '0ff8c58a413f2d6dd99de7b41a3efc9fd960e826');
const cal = await import(pathToFileURL(resolve(path)).href);
const DAY = 86400000;
const tick = (year, month, day, hour=0, minute=0, second=0, millisecond=0) =>
  cal.toTick({year, month, day, hour, minute, second, millisecond});
const one = (start, end) => slice(cal, start, end);
function all(start, end) {
  const result = [];
  let cursor = start;
  while (cursor !== null) {
    assert(result.length < 10, 'unexpected interval expansion');
    const part = one(cursor, end);
    result.push(part);
    cursor = part.next_start_ms;
  }
  return result;
}
const spans = (start,end) => all(start,end).map(p=>p.elapsed_ms);

test('same fictional day retains exact milliseconds', () => {
  const midnight=tick(2003,1,1), start=midnight+123;
  assert.deepEqual(one(start,start+5),{day_start_ms:midnight,start_ms:start,end_ms:start+5,elapsed_ms:5,next_start_ms:null});
  assert(Object.isFrozen(one(start,start+5)));
});
test('half-open end at midnight never grants a next-day slice', () => {
  const midnight=tick(2003,1,2);
  assert.deepEqual(spans(midnight-5,midnight),[5]);
  assert.equal(one(midnight-5,midnight).next_start_ms,null);
});
test('one millisecond either side of midnight belongs to separate days', () => {
  const midnight=tick(2003,1,2);
  const parts=all(midnight-1,midnight+1);
  assert.deepEqual(parts.map(p=>p.elapsed_ms),[1,1]);
  assert.deepEqual(parts.map(p=>p.day_start_ms),[midnight-DAY,midnight]);
});
test('multi-day interval has no lost or overlapping elapsed time', () => {
  const midnight=tick(2003,1,2);
  assert.deepEqual(spans(midnight-1,midnight+2*DAY+3),[1,DAY,DAY,3]);
});
test('leap day follows the actual calendar', () => {
  const parts=all(tick(2004,2,28,23,59,59,999),tick(2004,3,1,0,0,0,1));
  assert.deepEqual(parts.map(p=>p.elapsed_ms),[1,DAY,1]);
  assert.deepEqual(parts.map(p=>cal.fromTick(p.day_start_ms).day),[28,29,1]);
});
test('century non-leap day does not add February 29', () => {
  assert.deepEqual(spans(tick(2100,2,28,23,59,59,999),tick(2100,3,1,0,0,0,1)),[1,1]);
});
test('year rollover resets only the slice day key', () => {
  const parts=all(tick(2003,12,31,23,59,59,999),tick(2004,1,1,0,0,0,1));
  assert.deepEqual(parts.map(p=>cal.fromTick(p.day_start_ms).year),[2003,2004]);
  assert.deepEqual(parts.map(p=>p.elapsed_ms),[1,1]);
});
test('first and final representable calendar intervals work', () => {
  assert.equal(one(0,1).day_start_ms,0);
  assert.equal(one(cal.MAX_TICK-1,cal.MAX_TICK).elapsed_ms,1);
  assert.equal(one(cal.MAX_TICK-1,cal.MAX_TICK).next_start_ms,null);
});
test('reject zero, negative, fractional, nonfinite and out-of-range endpoints', () => {
  for (const [start,end] of [[1,1],[2,1],[-1,2],[0,0.5],[NaN,1],[0,Infinity],[0,cal.MAX_TICK+1],["0",1]]) {
    assert.throws(()=>one(start,end));
  }
});
test('reject other calendar version', () => {
  assert.throws(()=>slice({...cal,CALENDAR_VERSION:'gregorian-seconds-v1'},0,1));
  assert.throws(()=>slice(null,0,1));
});
test('large supported interval requires only one slice per invocation', () => {
  assert.deepEqual(one(0,cal.MAX_TICK),{day_start_ms:0,start_ms:0,end_ms:DAY,elapsed_ms:DAY,next_start_ms:DAY});
});
test('deterministic 1000 interval partition cases conserve elapsed milliseconds', () => {
  const midnight=tick(2003,1,1);
  for(let i=0;i<1000;i++) {
    const start=midnight+(i*123457)%DAY, end=start+1+(i*1234567)%(3*DAY);
    const parts=all(start,end);
    assert.equal(parts.reduce((n,p)=>n+p.elapsed_ms,0),end-start);
    assert.equal(parts[0].start_ms,start);
    assert.equal(parts.at(-1).end_ms,end);
    for(let j=0;j<parts.length;j++) {
      const p=parts[j];
      assert(p.elapsed_ms>0&&p.start_ms>=p.day_start_ms&&p.end_ms<=p.day_start_ms+DAY);
      if(j>0) assert.equal(parts[j-1].end_ms,p.start_ms);
    }
  }
});
