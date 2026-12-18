import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayKey, isDayKey, addDays, daysBetween, weekday, startOfWeek, range, label } from '../app/lib/dates.js';

test('dayKey uses the local calendar day', () => {
  assert.equal(dayKey(new Date(2026, 11, 18, 23, 30)), '2026-12-18');
  assert.equal(dayKey(new Date(2026, 0, 1, 0, 5)), '2026-01-01');
});

test('isDayKey accepts real dates only', () => {
  assert.ok(isDayKey('2024-02-29'));
  assert.ok(!isDayKey('2023-02-29'));
  assert.ok(!isDayKey('2026-13-01'));
  assert.ok(!isDayKey('yesterday'));
  assert.ok(!isDayKey(null));
});

test('addDays crosses months, years and clock changes', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(addDays('2026-03-28', 2), '2026-03-30'); // Europe clocks go forward on the 29th
  assert.equal(addDays('2026-11-01', 1), '2026-11-02'); // US clocks go back
  assert.equal(daysBetween('2026-12-01', '2026-12-18'), 17);
});

test('weekday and startOfWeek', () => {
  assert.equal(weekday('2026-12-14'), 0); // Monday
  assert.equal(weekday('2026-12-20'), 6); // Sunday
  assert.equal(startOfWeek('2026-12-18'), '2026-12-14');
  assert.equal(startOfWeek('2026-12-18', 6), '2026-12-13');
  assert.equal(startOfWeek('2026-12-13', 6), '2026-12-13');
});

test('range and label', () => {
  assert.deepEqual(range('2026-12-30', '2027-01-02'), ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
  assert.equal(label('2026-12-18', '2026-12-18'), 'Today');
  assert.equal(label('2026-12-17', '2026-12-18'), 'Yesterday');
});
