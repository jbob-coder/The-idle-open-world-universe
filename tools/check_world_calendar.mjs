// Run from repository root: node --test tools/check_world_calendar.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {CALENDAR_VERSION, MAX_TICK, toTick, fromTick, fromTickSeconds,
  weekday, anniversary, ageAt, addMilliseconds,
  legacySecondsToMilliseconds} from './world_calendar.mjs';

const civil = (year, month, day, hour = 0, minute = 0, second = 0, millisecond = 0) =>
  ({year, month, day, hour, minute, second, millisecond});

test('reviewed millisecond vectors round-trip with weekday', () => {
  assert.equal(CALENDAR_VERSION, 'gregorian-ms-v1');
  const vectors = [
    [civil(1, 1, 1), 0, 1],
    [civil(1, 1, 2), 86400000, 2],
    [civil(1900, 3, 1), 59931705600000, 4],
    [civil(2000, 2, 29), 63087379200000, 2],
    [civil(2000, 3, 1), 63087465600000, 3],
    [civil(2005, 6, 15, 8), 63254419200000, 3],
    [civil(2017, 6, 15, 8), 63633110400000, 4],
    [civil(2018, 6, 15, 8), 63664646400000, 5],
    [civil(2022, 6, 15, 8), 63790876800000, 3],
    [civil(2023, 6, 15, 8), 63822412800000, 4],
    [civil(9999, 12, 31, 23, 59, 59, 999), MAX_TICK, 5],
  ];
  for (const [date, tick, day] of vectors) {
    assert.equal(toTick(date), tick);
    assert.deepEqual(fromTick(tick), date);
    assert.equal(weekday(tick), day);
  }
});

test('millisecond boundaries remain ordered and six-field display is lossless', () => {
  const base = 63822412800000;
  assert.equal(toTick(civil(2023, 6, 15, 8, 0, 0, 250)), base + 250);
  assert.equal(toTick(civil(2023, 6, 15, 8, 0, 0, 350)), base + 350);
  assert.deepEqual(fromTick(base + 250), civil(2023, 6, 15, 8, 0, 0, 250));
  assert.throws(() => fromTickSeconds(base + 250), /subsecond/);
  assert.deepEqual(fromTickSeconds(base), {year: 2023, month: 6, day: 15,
    hour: 8, minute: 0, second: 0});
  assert.equal(addMilliseconds(base + 250, 100), base + 350);
});

test('original leap birthday determines anniversaries and exact ages', () => {
  const birth = civil(2004, 2, 29, 8, 0, 0, 125);
  assert.deepEqual(anniversary(birth, 17), civil(2021, 2, 28, 8, 0, 0, 125));
  assert.deepEqual(anniversary(birth, 18), civil(2022, 2, 28, 8, 0, 0, 125));
  assert.deepEqual(anniversary(birth, 20), civil(2024, 2, 29, 8, 0, 0, 125));
  const eighteenth = toTick(anniversary(birth, 18));
  assert.equal(ageAt(birth, eighteenth - 1), 17);
  assert.equal(ageAt(birth, eighteenth), 18);
  assert.equal(ageAt(birth, eighteenth + 1), 18);
  assert.deepEqual(birth, civil(2004, 2, 29, 8, 0, 0, 125));
});

test('synthetic first-character 17/18 opening boundaries are exact', () => {
  const birth = civil(2005, 6, 15, 8);
  const seventeenth = toTick(anniversary(birth, 17));
  const eighteenth = toTick(anniversary(birth, 18));
  assert.equal(ageAt(birth, 63412185600000), 5);
  assert.equal(ageAt(birth, seventeenth - 1), 16);
  assert.equal(ageAt(birth, seventeenth), 17);
  assert.equal(ageAt(birth, eighteenth - 1), 17);
  assert.equal(ageAt(birth, eighteenth), 18);
  assert.equal(ageAt(birth, 63854035200000), 19);
  assert.throws(() => ageAt(birth, toTick(birth) - 1), /precedes birth/);
});

test('strict civil shape, arithmetic range and invalid dates reject', () => {
  const valid = civil(2024, 2, 29);
  const invalid = [
    {...valid, year: 0}, {...valid, year: 10000},
    civil(1900, 2, 29), civil(2024, 4, 31),
    {...valid, month: 13}, {...valid, hour: 24},
    {...valid, minute: 60}, {...valid, second: 60},
    {...valid, millisecond: 1000}, {...valid, millisecond: .5},
    {...valid, extra: true},
  ];
  const missing = {...valid};
  delete missing.millisecond;
  invalid.push(missing, null, new Date());
  for (const item of invalid) assert.throws(() => toTick(item));
  for (const tick of [-1, MAX_TICK + 1, 1.5, NaN, Infinity, '0']) {
    assert.throws(() => fromTick(tick));
    assert.throws(() => weekday(tick));
  }
  assert.equal(addMilliseconds(MAX_TICK - 1, 1), MAX_TICK);
  assert.throws(() => addMilliseconds(MAX_TICK, 1), /overflow/);
  assert.throws(() => addMilliseconds(0, -1));
  assert.throws(() => anniversary(civil(9999, 1, 1), 1));
});

test('legacy conversion requires explicit draft seconds provenance', () => {
  assert.equal(legacySecondsToMilliseconds({calendar_version: 'gregorian-seconds-v1', tick: 0}), 0);
  assert.equal(legacySecondsToMilliseconds({calendar_version: 'gregorian-seconds-v1', tick: 315537897599}), 315537897599000);
  for (const value of [
    {tick: 1}, {calendar_version: 'world-reference-v1', tick: 1},
    {calendar_version: CALENDAR_VERSION, tick: 1},
    {calendar_version: 'gregorian-seconds-v1', tick: -1},
    {calendar_version: 'gregorian-seconds-v1', tick: 315537897600},
    {calendar_version: 'gregorian-seconds-v1', tick: 1.5},
    {calendar_version: 'gregorian-seconds-v1', tick: 1, extra: true},
  ]) assert.throws(() => legacySecondsToMilliseconds(value));
});

test('civil and legacy records reject accessors and hidden extra keys without reading getters', () => {
  let reads = 0;
  const date = civil(2023, 6, 15, 8);
  Object.defineProperty(date, 'millisecond', {enumerable: true,
    get() { return reads++ === 0 ? 0 : 1000; }});
  assert.throws(() => toTick(date), /invalid civil date/);
  assert.throws(() => anniversary(date, 1), /invalid civil date/);
  assert.throws(() => ageAt(date, 63822412800000), /invalid civil date/);
  const legacy = {calendar_version: 'gregorian-seconds-v1',
    get tick() { return ++reads; }};
  assert.throws(() => legacySecondsToMilliseconds(legacy), /invalid legacy second tick/);
  assert.equal(reads, 0);
  const symbolExtra = {...civil(2023, 6, 15), [Symbol('extra')]: true};
  const hiddenExtra = Object.defineProperty(civil(2023, 6, 15), 'extra', {value: true});
  const hiddenField = Object.defineProperty(civil(2023, 6, 15), 'day', {enumerable: false});
  for (const item of [symbolExtra, hiddenExtra, hiddenField]) {
    assert.throws(() => toTick(item), /invalid civil date/);
  }
  assert.throws(() => legacySecondsToMilliseconds(
    {calendar_version: 'gregorian-seconds-v1', tick: 1, [Symbol('extra')]: true}),
    /invalid legacy second tick/);
  const plain = Object.assign(Object.create(null), civil(2023, 6, 15, 8));
  assert.equal(toTick(plain), 63822412800000);
  assert.deepEqual(anniversary(plain, 1), civil(2024, 6, 15, 8));
});
