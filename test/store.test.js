import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, save, validate, toBackup, fromBackup, emptyState, KEY } from '../app/lib/store.js';
import { newHabit, toggle } from '../app/lib/habits.js';

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

test('an empty browser starts with no habits', () => {
  assert.deepEqual(load(memory()), emptyState());
});

test('save and load round trip', () => {
  const s = memory();
  const h = newHabit('Read', { kind: 'daily' }, '2026-12-01');
  const state = { ...emptyState(), habits: [h], checks: toggle({}, h.id, '2026-12-18'), settings: { weekStart: 6 } };
  save(state, s);
  assert.deepEqual(load(s), state);
});

test('broken storage falls back to a fresh start', () => {
  const s = memory();
  s.setItem(KEY, '{not json');
  assert.deepEqual(load(s), emptyState());
});

test('validate drops ticks for unknown habits and bad dates', () => {
  const h = newHabit('Read', { kind: 'daily' }, '2026-12-01');
  const out = validate({ habits: [h, h, { id: 'x' }], checks: { [h.id]: { '2026-12-18': true, nope: true, '2026-12-17': 'yes' }, ghost: { '2026-12-18': true } } });
  assert.equal(out.habits.length, 1);
  assert.deepEqual(out.checks, { [h.id]: { '2026-12-18': true } });
});

test('backups restore exactly and reject other files', () => {
  const h = newHabit('Read', { kind: 'weekly', times: 3 }, '2026-12-01');
  const state = { ...emptyState(), habits: [h], checks: toggle({}, h.id, '2026-12-18') };
  assert.deepEqual(fromBackup(toBackup(state)), state);
  assert.throws(() => fromBackup('hello'), /isn’t a Grindstone backup/);
  assert.throws(() => fromBackup('{"rows":[]}'), /isn’t a Grindstone backup/);
  assert.throws(() => fromBackup('{"version":99,"habits":[]}'), /newer Grindstone/);
});
