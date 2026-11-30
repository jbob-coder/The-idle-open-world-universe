// Node 22.16+: native SQLite regression for lossless world record storage.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { openDurableWorldStore } from './durable_world_store.mjs';

const identity = { world_id: 'fixture', seed: 'fixed-seed' };
const bytes = (revision, text, i = identity) => JSON.stringify({ format: 'world-reference-v1', ...i, revision, text });
const fixture = (fn) => {
  const dir = mkdtempSync(join(tmpdir(), 'godseed-text-'));
  try { fn(join(dir, 'world.db')); } finally { rmSync(dir, { recursive: true, force: true }); }
};
const withStore = (p, mode, i, fn) => {
  const store = openDurableWorldStore(p, { mode, identity: i });
  try { fn(store); } finally { store.close(); }
};
const rawSurrogate = (revision, char) => bytes(revision, 'MARKER').replace('MARKER', char);

test('reject raw unpaired high and low surrogates on first write, then allow valid initialization', () => fixture(p => {
  withStore(p, 'create', identity, s => {
    for (const char of ['\ud800', '\udfff']) assert.throws(() => s.compareAndSwap(null, rawSurrogate(0, char)), /Unicode/);
    assert.equal(s.read(), null);
    assert.equal(s.compareAndSwap(null, bytes(0, 'valid')), true);
  });
  withStore(p, 'open', identity, s => assert.equal(s.read(), bytes(0, 'valid')));
}));

test('reject lossy update without changing prior revision or bytes', () => fixture(p => {
  const old = bytes(0, 'original');
  withStore(p, 'create', identity, s => {
    assert.equal(s.compareAndSwap(null, old), true);
    for (const char of ['\ud800', '\udfff']) {
      assert.throws(() => s.compareAndSwap(old, rawSurrogate(1, char)), /Unicode/);
      assert.equal(s.read(), old);
    }
  });
  withStore(p, 'open', identity, s => {
    assert.equal(s.read(), old);
    assert.equal(s.compareAndSwap(old, bytes(1, 'next')), true);
  });
}));

test('multilingual and supplementary Unicode text survives exact read and reopen', () => fixture(p => {
  const i = { ...identity, seed: 'semilla-ñ-世界-🌱' };
  const first = bytes(0, 'Mañana: 日本語, café, e\u0301, 🌍, �', i);
  withStore(p, 'create', i, s => { assert.equal(s.compareAndSwap(null, first), true); assert.equal(s.read(), first); });
  withStore(p, 'open', i, s => assert.equal(s.read(), first));
}));

test('escaped JSON code units remain exact transport bytes (not a semantic text validator)', () => fixture(p => {
  const first = bytes(0, '\ud800\u0000');
  assert.equal(first.isWellFormed(), true);
  withStore(p, 'create', identity, s => { assert.equal(s.compareAndSwap(null, first), true); assert.equal(s.read(), first); });
  withStore(p, 'open', identity, s => assert.equal(s.read(), first));
}));

test('invalid seeds are rejected before creating a file', () => fixture(p => {
  for (const seed of ['a\0b', '\ud800', '\udfff']) {
    assert.throws(() => openDurableWorldStore(p, { mode: 'create', identity: { ...identity, seed } }), /identity/);
    assert.equal(existsSync(p), false);
  }
}));

test('identity fields are captured once before validation and persistence', () => fixture(p => {
  let reads = 0;
  const i = { world_id: identity.world_id, get seed() { return ++reads === 1 ? identity.seed : '\ud800'; } };
  withStore(p, 'create', i, s => assert.equal(s.compareAndSwap(null, bytes(0, 'valid')), true));
  assert.equal(reads, 1);
  withStore(p, 'open', identity, s => assert.equal(s.read(), bytes(0, 'valid')));
}));

test('stale valid writer cannot overwrite a Unicode record', () => fixture(p => {
  const first = bytes(0, 'original');
  const second = bytes(1, '🌱');
  withStore(p, 'create', identity, s => {
    assert.equal(s.compareAndSwap(null, first), true);
    assert.equal(s.compareAndSwap(first, second), true);
    assert.equal(s.compareAndSwap(first, bytes(1, 'different')), false);
    assert.equal(s.read(), second);
  });
}));
