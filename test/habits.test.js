import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newHabit, cleanName, cleanSchedule, isDue, showsOn, isDone, toggle, describe, validHabit, COLOURS } from '../app/lib/habits.js';

test('names are tidied', () => {
  assert.equal(cleanName('  Walk   the dog '), 'Walk the dog');
  assert.equal(cleanName('x'.repeat(200)).length, 80);
});

test('schedules are cleaned', () => {
  assert.deepEqual(cleanSchedule({ kind: 'days', days: [4, 0, 4, 9, '2'] }), { kind: 'days', days: [0, 2, 4] });
  assert.deepEqual(cleanSchedule({ kind: 'days', days: [] }), { kind: 'daily' });
  assert.deepEqual(cleanSchedule({ kind: 'weekly', times: 12 }), { kind: 'weekly', times: 7 });
  assert.deepEqual(cleanSchedule({ kind: 'weekly', times: 0 }), { kind: 'weekly', times: 1 });
  assert.deepEqual(cleanSchedule(undefined), { kind: 'daily' });
});

test('isDue follows the schedule and the start date', () => {
  const gym = newHabit('Gym', { kind: 'days', days: [0, 2, 4] }, '2026-12-01');
  assert.ok(isDue(gym, '2026-12-14'));   // Monday
  assert.ok(!isDue(gym, '2026-12-15'));  // Tuesday
  assert.ok(!isDue(gym, '2026-11-30'));  // before it began
  const run = newHabit('Run', { kind: 'weekly', times: 3 }, '2026-12-01');
  assert.ok(!isDue(run, '2026-12-15'));
  assert.ok(showsOn(run, '2026-12-15'));
  assert.ok(!showsOn({ ...gym, archived: true }, '2026-12-14'));
});

test('toggle ticks and unticks without changing the original', () => {
  const before = {};
  const once = toggle(before, 'a', '2026-12-18');
  assert.ok(isDone(once, 'a', '2026-12-18'));
  assert.deepEqual(before, {});
  assert.ok(!isDone(toggle(once, 'a', '2026-12-18'), 'a', '2026-12-18'));
});

test('describe says schedules in plain words', () => {
  assert.equal(describe({ kind: 'daily' }), 'Every day');
  assert.equal(describe({ kind: 'days', days: [0, 1, 2, 3, 4] }), 'Weekdays');
  assert.equal(describe({ kind: 'days', days: [5, 6] }), 'Weekends');
  assert.equal(describe({ kind: 'days', days: [0, 2] }), 'Mon, Wed');
  assert.equal(describe({ kind: 'weekly', times: 1 }), 'Once a week');
  assert.equal(describe({ kind: 'weekly', times: 3 }), '3 times a week');
});

test('validHabit rejects broken entries and fixes odd fields', () => {
  assert.equal(validHabit(null), null);
  assert.equal(validHabit({ id: 'a', name: '   ' }), null);
  const h = validHabit({ id: 'a', name: 'Read', colour: 'red', created: 'soon', schedule: { kind: 'weird' } });
  assert.deepEqual(h, { id: 'a', name: 'Read', schedule: { kind: 'daily' }, colour: COLOURS[0], created: null, archived: false });
});
