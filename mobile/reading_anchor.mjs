// Presentation-only anchor for the existing virtualized story list.
// No world effects, timers, or automatic scrolling on ordinary content changes.
export function appendedPassageAnchor(before, after) {
  if (!Array.isArray(before) || !Array.isArray(after) || after.length <= before.length) return null;
  const seen = new Set();
  for (let i = 0; i < after.length; i++) {
    const key = after[i]?.key;
    if (typeof key !== 'string' || !key || seen.has(key) ||
        typeof after[i]?.text !== 'string' || (i < before.length && (before[i]?.key !== key || before[i]?.text !== after[i].text))) return null;
    seen.add(key);
  }
  return {key: after[before.length].key, index: before.length};
}

export function createReadingAnchor() {
  let generation = 0, target = null, headerHeight = 0;
  const setHeaderHeight = n => { if (Number.isFinite(n) && n >= 0) headerHeight=n; };
  const cancel = () => { generation++; target = null; };
  function queue(token, before, after) {
    if (token !== generation) return false;
    const next = appendedPassageAnchor(before, after);
    if (!next) return false;
    target = {...next, attempts: 0, failed: false};
    return true;
  }
  function attempt(list, key = null) {
    if (!target || !list || (key !== null && key !== target.key)) return false;
    const current = target;
    if (current.attempts >= 3) { target = null; return false; }
    current.attempts++; current.failed = false;
    list.scrollToIndex({index: current.index, viewPosition: 0, animated: false});
    // FlatList reports an unmeasured index synchronously through its failure callback.
    if (target === current && !current.failed) target = null;
    return true;
  }
  function failed(info, list) {
    if (!target || info?.index !== target.index || !target.attempts) return false;
    target.failed = true;
    if (target.attempts >= 3) { target = null; return false; }
    // Approach the unmeasured cell once; later layout events can retry exact alignment.
    if (target.attempts === 1 && Number.isFinite(info.averageItemLength) && info.averageItemLength > 0) {
      list?.scrollToOffset({offset: Math.max(0, headerHeight + info.averageItemLength * target.index), animated: false});
    }
    return true;
  }
  return Object.freeze({token: () => generation, queue, cancel, attempt, failed, setHeaderHeight});
}
