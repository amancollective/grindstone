import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newHabit, toggle } from '../app/lib/habits.js';
import { currentStreak, bestStreak, rate, weekCount, weekReview, message, heatmap } from '../app/lib/streaks.js';

const tickAll = (h, days) => days.reduce((c, d) => toggle(c, h.id, d), {});
const dec = (n) => `2026-12-${String(n).padStart(2, '0')}`;

test('a daily streak counts back from yesterday when today is not done yet', () => {
  const h = newHabit('Walk', { kind: 'daily' }, dec(1));
  const c = tickAll(h, [dec(15), dec(16), dec(17)]);
  assert.deepEqual(currentStreak(h, c, dec(18)), { streak: 3, grace: false, unit: 'day' });
  assert.equal(currentStreak(h, toggle(c, h.id, dec(18)), dec(18)).streak, 4);
});

test('one missed day is forgiven, two in a row start again', () => {
  const h = newHabit('Walk', { kind: 'daily' }, dec(1));
  const oneGap = tickAll(h, [dec(13), dec(14), dec(16), dec(17)]);
  assert.equal(currentStreak(h, oneGap, dec(18)).streak, 4);
  const twoGap = tickAll(h, [dec(12), dec(13), dec(16), dec(17)]);
  assert.equal(currentStreak(h, twoGap, dec(18)).streak, 2);
});

test('missing yesterday leaves the streak waiting, with grace', () => {
  const h = newHabit('Walk', { kind: 'daily' }, dec(1));
  const c = tickAll(h, [dec(14), dec(15), dec(16)]);
  assert.deepEqual(currentStreak(h, c, dec(18)), { streak: 3, grace: true, unit: 'day' });
});

test('days off the schedule never break a streak', () => {
  const h = newHabit('Gym', { kind: 'days', days: [0, 2, 4] }, dec(1)); // Mon, Wed, Fri
  const c = tickAll(h, [dec(7), dec(9), dec(11), dec(14), dec(16)]);
  assert.equal(currentStreak(h, c, dec(18)).streak, 5); // Friday the 18th is today and not done yet
});

test('weekly habits count whole weeks', () => {
  const h = newHabit('Run', { kind: 'weekly', times: 2 }, dec(1));
  const c = tickAll(h, [dec(2), dec(4), dec(8), dec(10), dec(15)]);
  // Weeks of 1st and 8th met; this week (14th) has 1 of 2, which isn't a miss yet.
  assert.deepEqual(currentStreak(h, c, dec(18)), { streak: 2, grace: false, unit: 'week' });
  assert.equal(weekCount(h, c, dec(18)), 1);
  assert.equal(currentStreak(h, toggle(c, h.id, dec(18)), dec(18)).streak, 3);
});

test('best streak uses the same forgiving rule', () => {
  const h = newHabit('Read', { kind: 'daily' }, dec(1));
  const c = tickAll(h, [dec(1), dec(2), dec(3), dec(5), dec(6), dec(10)]);
  assert.equal(bestStreak(h, c, dec(18)), 5);
});

test('rate counts done against planned days', () => {
  const h = newHabit('Gym', { kind: 'days', days: [0, 2, 4] }, dec(1));
  const c = tickAll(h, [dec(14), dec(16)]);
  assert.deepEqual(rate(h, c, dec(14), dec(20)), { done: 2, due: 3, pct: 2 / 3 });
  const nothing = newHabit('Later', { kind: 'daily' }, dec(30));
  assert.equal(rate(nothing, {}, dec(14), dec(20)).pct, null);
});

test('weekly review adds up the week kindly', () => {
  const walk = newHabit('Walk', { kind: 'daily' }, dec(1));
  const run = newHabit('Run', { kind: 'weekly', times: 3 }, dec(1));
  let c = tickAll(walk, [dec(7), dec(8), dec(9), dec(10), dec(11)]);
  c = { ...c, ...tickAll(run, [dec(8), dec(10), dec(12), dec(13)]) };
  const r = weekReview([walk, run], c, dec(7), dec(18));
  assert.equal(r.done, 8);  // 5 walks + 3 runs (the 4th run doesn't count extra)
  assert.equal(r.due, 10);  // 7 walks + 3 runs
  assert.equal(r.message, 'That\'s a good week.');
  assert.equal(r.best.day, dec(8));
});

test('messages never scold', () => {
  for (const [d, n, live] of [[0, 7], [1, 7], [3, 7], [5, 7], [7, 7], [0, 7, true], [6, 7, true], [0, 0]]) {
    const m = message(d, n, live);
    assert.ok(m.length > 10);
    assert.doesNotMatch(m, /fail|bad|lazy|should|broke/i);
  }
});

test('heatmap covers whole weeks and marks the future', () => {
  const h = newHabit('Walk', { kind: 'daily' }, dec(1));
  const cells = heatmap(h, tickAll(h, [dec(17)]), dec(18), 12);
  assert.equal(cells.length, 84);
  assert.equal(cells.at(-1).day, dec(20));
  assert.ok(cells.at(-1).future);
  assert.ok(cells.find((x) => x.day === dec(17)).done);
  assert.ok(cells[0].before);
});
