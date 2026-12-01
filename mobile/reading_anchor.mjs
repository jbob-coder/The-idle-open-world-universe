// Presentation only: identify an actual append, never a replace/rewind or selection.
export function firstAppendedPassage(before, after) {
  if (!Array.isArray(before) || !Array.isArray(after) || after.length <= before.length) return null;
  const seen = new Set();
  for (let i = 0; i < after.length; i++) {
    const row = after[i];
    if (typeof row?.key !== 'string' || !row.key || typeof row.text !== 'string' || seen.has(row.key)) return null;
    seen.add(row.key);
    if (i < before.length && (row.key !== before[i]?.key || row.text !== before[i]?.text)) return null;
  }
  return {index:before.length,key:after[before.length].key};
}
// The native list may not yet have measured a virtualized cell. Approximate
// its neighborhood; the next layout/viewability callback retries the exact anchor.
export function recoveryOffset(index, averageItemLength, headerHeight) {
  if (!Number.isSafeInteger(index) || index < 0 ||
      !Number.isFinite(averageItemLength) || averageItemLength <= 0 ||
      !Number.isFinite(headerHeight) || headerHeight < 0) return null;
  const offset = headerHeight + index * averageItemLength;
  return Number.isFinite(offset) ? offset : null;
}
export const MAX_ANCHOR_ATTEMPTS = 3;
