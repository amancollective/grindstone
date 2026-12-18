// Streaks, completion rates and the weekly review.
//
// Streaks forgive: miss one planned day (or one week, for weekly habits) and
// the streak waits for you. Miss two in a row and it starts again. Today
// never counts as missed, because the day isn't over.

import { addDays, startOfWeek, range, daysBetween } from './dates.js';
import { isDue, isDone } from './habits.js';

// Planned days for a habit, newest first, from `day` back to when it began.
function* dueDays(habit, day) {
  const stop = habit.created || addDays(day, -3660);
  for (let k = day; k >= stop; k = addDays(k, -1)) if (isDue(habit, k)) yield k;
}

function weeksDone(habit, checks, weekStart, today) {
  // Newest week first: { start, done, target, current }.
  const out = [];
  const first = startOfWeek(habit.created || addDays(today, -3660), weekStart);
  for (let s = startOfWeek(today, weekStart); s >= first; s = addDays(s, -7)) {
    const days = range(s, addDays(s, 6));
    out.push({ start: s, done: days.filter((d) => isDone(checks, habit.id, d)).length, target: habit.schedule.times, current: s === startOfWeek(today, weekStart) });
  }
  return out;
}

// Walks a newest-first list of true/false results. Returns the streak and
// whether it is leaning on its one free miss right now.
function count(results) {
  let streak = 0, misses = 0, grace = false;
  for (const ok of results) {
    if (ok) { streak++; misses = 0; continue; }
    misses++;
    if (misses >= 2) break;
    if (streak === 0) grace = true;
  }
  return { streak, grace: grace && streak > 0 };
}

export function currentStreak(habit, checks, today, weekStart = 0) {
  if (habit.schedule.kind === 'weekly') {
    const weeks = weeksDone(habit, checks, weekStart, today);
    // This week only counts once it's met; until then it isn't a miss.
    const results = weeks.filter((w) => !(w.current && w.done < w.target)).map((w) => w.done >= w.target);
    return { ...count(results), unit: 'week' };
  }
  const results = [];
  for (const d of dueDays(habit, today)) {
    const done = isDone(checks, habit.id, d);
    if (d === today && !done) continue;
    results.push(done);
  }
  return { ...count(results), unit: 'day' };
}

export function bestStreak(habit, checks, today, weekStart = 0) {
  let results;
  if (habit.schedule.kind === 'weekly') {
    results = weeksDone(habit, checks, weekStart, today).filter((w) => !(w.current && w.done < w.target)).map((w) => w.done >= w.target);
  } else {
    results = [...dueDays(habit, today)].filter((d) => d !== today || isDone(checks, habit.id, d)).map((d) => isDone(checks, habit.id, d));
  }
  // Same forgiving rule, measured over the whole history.
  let best = 0, streak = 0, misses = 0;
  for (const ok of results) {
    if (ok) { streak++; misses = 0; best = Math.max(best, streak); continue; }
    misses++;
    if (misses >= 2) { streak = 0; misses = 0; }
  }
  return best;
}

// Done and planned, from `from` to `to`. Weekly habits count each week's
// target, capped so extra days don't push past 100%.
export function rate(habit, checks, from, to, weekStart = 0) {
  if (habit.created && from < habit.created) from = habit.created;
  if (from > to) return { done: 0, due: 0, pct: null };
  if (habit.schedule.kind === 'weekly') {
    let done = 0, due = 0;
    for (let s = startOfWeek(from, weekStart); s <= to; s = addDays(s, 7)) {
      const days = range(s > from ? s : from, addDays(s, 6) < to ? addDays(s, 6) : to);
      const share = Math.round(habit.schedule.times * days.length / 7) || 0;
      due += share;
      done += Math.min(share, days.filter((d) => isDone(checks, habit.id, d)).length);
    }
    return { done, due, pct: due ? done / due : null };
  }
  const days = range(from, to).filter((d) => isDue(habit, d));
  const done = days.filter((d) => isDone(checks, habit.id, d)).length;
  return { done, due: days.length, pct: days.length ? done / days.length : null };
}

// How many times a weekly habit has been done in the week holding `day`.
export function weekCount(habit, checks, day, weekStart = 0) {
  const s = startOfWeek(day, weekStart);
  return range(s, addDays(s, 6)).filter((d) => isDone(checks, habit.id, d)).length;
}

// The review of one week. `upTo` stops at today for the week in progress.
export function weekReview(habits, checks, weekStartKey, upTo, weekStart = 0) {
  const end = addDays(weekStartKey, 6) < upTo ? addDays(weekStartKey, 6) : upTo;
  const rows = habits.filter((h) => !h.archived && (!h.created || h.created <= end)).map((h) => {
    if (h.schedule.kind === 'weekly') {
      const done = range(weekStartKey, end).filter((d) => isDone(checks, h.id, d)).length;
      return { habit: h, done: Math.min(done, h.schedule.times), due: h.schedule.times };
    }
    const r = rate(h, checks, weekStartKey, end, weekStart);
    return { habit: h, done: r.done, due: r.due };
  }).filter((r) => r.due > 0);
  const done = rows.reduce((a, r) => a + r.done, 0), due = rows.reduce((a, r) => a + r.due, 0);
  const days = range(weekStartKey, end).map((d) => ({ day: d, done: habits.filter((h) => isDone(checks, h.id, d)).length }));
  const best = days.reduce((a, d) => (d.done > (a?.done ?? 0) ? d : a), null);
  return { start: weekStartKey, end, rows, done, due, pct: due ? done / due : null, best, message: message(done, due, daysBetween(weekStartKey, end) < 6) };
}

// Kind words for a week. Never scolds.
export function message(done, due, inProgress = false) {
  if (!due) return 'Nothing planned this week. Rest counts too.';
  const pct = done / due;
  if (inProgress) {
    if (pct >= 0.8) return 'A strong start to the week.';
    if (pct >= 0.4) return 'The week is still going. There\'s time.';
    return 'Plenty of week left. One small tick is a good start.';
  }
  if (pct >= 1) return 'Every one. That\'s a great week.';
  if (pct >= 0.7) return 'That\'s a good week.';
  if (pct >= 0.4) return 'A steady week. That still adds up.';
  if (pct > 0) return 'A quieter week. Next week is a fresh start.';
  return 'A week off. Pick one habit and begin again.';
}

// The last `weeks` weeks for a heat map: one entry per day, oldest first.
export function heatmap(habit, checks, today, weeks = 12, weekStart = 0) {
  const start = addDays(startOfWeek(today, weekStart), -7 * (weeks - 1));
  return range(start, addDays(startOfWeek(today, weekStart), 6)).map((d) => ({
    day: d, done: isDone(checks, habit.id, d), due: isDue(habit, d), future: d > today,
    before: !!habit.created && d < habit.created,
  }));
}
