// Review-only calendar adapter. No mastery rates, receipt admission, clock writes,
// or state ownership. The designated host must supply the trusted world calendar.
const DAY_MS = 86400000;
export function nextMasteryDaySlice(calendar, startMs, endMs) {
  if (calendar?.CALENDAR_VERSION !== 'gregorian-ms-v1' ||
      typeof calendar.fromTick !== 'function' || typeof calendar.toTick !== 'function') {
    throw new TypeError('unsupported mastery calendar');
  }
  if (!Number.isSafeInteger(startMs) || !Number.isSafeInteger(endMs) || endMs <= startMs) {
    throw new RangeError('invalid positive mastery interval');
  }
  // Validate both endpoints before computing anything, including the final slice.
  const civil = calendar.fromTick(startMs);
  calendar.fromTick(endMs);
  const dayStart = calendar.toTick({...civil, hour: 0, minute: 0, second: 0, millisecond: 0});
  // The pinned fictional Gregorian calendar uses fixed 24-hour days, not DST.
  const dayEnd = dayStart + DAY_MS;
  if (!Number.isSafeInteger(dayStart) || dayStart > startMs || startMs >= dayEnd) {
    throw new RangeError('inconsistent calendar day');
  }
  const sliceEnd = Math.min(endMs, dayEnd);
  return Object.freeze({day_start_ms: dayStart, start_ms: startMs, end_ms: sliceEnd,
    elapsed_ms: sliceEnd - startMs, next_start_ms: sliceEnd < endMs ? sliceEnd : null});
}
