// Pure fictional civil calendar. No device clock, timezone, locale, or storage access.
export const CALENDAR_VERSION = 'gregorian-ms-v1';
export const MAX_TICK = 315537897599999;
const DAY_MS = 86400000;
const CIVIL_KEYS = ['year', 'month', 'day', 'hour', 'minute', 'second', 'millisecond'];
const SECOND_KEYS = CIVIL_KEYS.slice(0, -1);
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function requireInteger(value, minimum, maximum, label) {
  if (!Number.isSafeInteger(value) || value < minimum || value > maximum) {
    throw new RangeError(`invalid ${label}`);
  }
}

function requireExactRecord(value, keys, label) {
  if (value === null || typeof value !== 'object' || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    throw new TypeError(`invalid ${label}`);
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(descriptors).length !== keys.length ||
      !keys.every(key => Object.hasOwn(descriptors, key) &&
        Object.hasOwn(descriptors[key], 'value') && descriptors[key].enumerable)) {
    throw new TypeError(`invalid ${label}`);
  }
  return Object.fromEntries(keys.map(key => [key, descriptors[key].value]));
}

function leapYear(year) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function daysBeforeYear(year) {
  const previous = year - 1;
  return 365 * previous + Math.floor(previous / 4) -
    Math.floor(previous / 100) + Math.floor(previous / 400);
}

function daysInMonth(year, month) {
  return month === 2 && leapYear(year) ? 29 : MONTH_DAYS[month - 1];
}

function validateCivil(civil) {
  civil = requireExactRecord(civil, CIVIL_KEYS, 'civil date');
  requireInteger(civil.year, 1, 9999, 'year');
  requireInteger(civil.month, 1, 12, 'month');
  requireInteger(civil.day, 1, daysInMonth(civil.year, civil.month), 'day');
  requireInteger(civil.hour, 0, 23, 'hour');
  requireInteger(civil.minute, 0, 59, 'minute');
  requireInteger(civil.second, 0, 59, 'second');
  requireInteger(civil.millisecond, 0, 999, 'millisecond');
  return civil;
}

function validateTick(tick) {
  requireInteger(tick, 0, MAX_TICK, 'calendar tick');
}

export function toTick(civil) {
  civil = validateCivil(civil);
  let day = daysBeforeYear(civil.year) + civil.day - 1;
  for (let month = 1; month < civil.month; month++) day += daysInMonth(civil.year, month);
  const tick = day * DAY_MS + civil.hour * 3600000 + civil.minute * 60000 +
    civil.second * 1000 + civil.millisecond;
  validateTick(tick);
  return tick;
}

export function fromTick(tick) {
  validateTick(tick);
  let day = Math.floor(tick / DAY_MS);
  let low = 1, high = 10000;
  while (low + 1 < high) {
    const middle = Math.floor((low + high) / 2);
    if (daysBeforeYear(middle) <= day) low = middle;
    else high = middle;
  }
  day -= daysBeforeYear(low);
  let month = 1;
  while (day >= daysInMonth(low, month)) day -= daysInMonth(low, month++);
  let remainder = tick % DAY_MS;
  const hour = Math.floor(remainder / 3600000);
  remainder %= 3600000;
  const minute = Math.floor(remainder / 60000);
  remainder %= 60000;
  const second = Math.floor(remainder / 1000);
  return {year: low, month, day: day + 1, hour, minute, second,
    millisecond: remainder % 1000};
}

export function fromTickSeconds(tick) {
  validateTick(tick);
  if (tick % 1000 !== 0) throw new RangeError('subsecond tick cannot be represented in six fields');
  const civil = fromTick(tick);
  return Object.fromEntries(SECOND_KEYS.map(key => [key, civil[key]]));
}

export function weekday(tick) {
  validateTick(tick);
  return Math.floor(tick / DAY_MS) % 7 + 1;
}

export function anniversary(birthCivil, years) {
  birthCivil = validateCivil(birthCivil);
  requireInteger(years, 0, 9998, 'anniversary years');
  const year = birthCivil.year + years;
  requireInteger(year, 1, 9999, 'anniversary year');
  return {...birthCivil, year, day: Math.min(birthCivil.day,
    daysInMonth(year, birthCivil.month))};
}

export function ageAt(birthCivil, tick) {
  birthCivil = validateCivil(birthCivil);
  const birthTick = toTick(birthCivil);
  validateTick(tick);
  if (tick < birthTick) throw new RangeError('tick precedes birth');
  const years = fromTick(tick).year - birthCivil.year;
  return tick < toTick(anniversary(birthCivil, years)) ? years - 1 : years;
}

export function addMilliseconds(tick, duration) {
  validateTick(tick);
  requireInteger(duration, 0, MAX_TICK, 'duration');
  if (duration > MAX_TICK - tick) throw new RangeError('calendar overflow');
  return tick + duration;
}

// Only the unimplemented, explicitly tagged calendar draft had seconds as a proven unit.
// Generic V1 reference ticks have unknown physical units and are not accepted here.
export function legacySecondsToMilliseconds(value) {
  value = requireExactRecord(value, ['calendar_version', 'tick'], 'legacy second tick');
  if (value.calendar_version !== 'gregorian-seconds-v1') {
    throw new RangeError('unsupported legacy calendar version');
  }
  requireInteger(value.tick, 0, 315537897599, 'legacy second tick');
  return value.tick * 1000;
}
