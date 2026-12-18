// Habits, their schedules, and the days they were done.
//
// A habit's schedule is one of:
//   { kind: 'daily' }                    every day
//   { kind: 'days', days: [0, 2, 4] }    chosen weekdays (0 is Monday)
//   { kind: 'weekly', times: 3 }         so many times a week, any days
//
// Check-ins are kept as state.checks[habitId][dayKey] = true.

import { weekday, isDayKey, DAY_SHORT } from './dates.js';

export const COLOURS = ['#6D45D9', '#2F7D6D', '#C2410C', '#B4235F', '#1D6FB8', '#8A6D0B'];

export const SUGGESTIONS = [
  'Drink a glass of water', 'Walk for 20 minutes', 'Read 10 pages', 'Stretch',
  'Write three lines', 'No phone in bed', 'Meditate for 5 minutes', 'Practise an instrument',
];

const id = () => (globalThis.crypto?.randomUUID?.() ?? `h${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`);

export function newHabit(name, schedule = { kind: 'daily' }, created, colour = COLOURS[0]) {
  return { id: id(), name: cleanName(name), schedule: cleanSchedule(schedule), colour, created, archived: false };
}

export const cleanName = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);

export function cleanSchedule(s) {
  if (s?.kind === 'days') {
    const days = [...new Set((s.days || []).map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort();
    return days.length ? { kind: 'days', days } : { kind: 'daily' };
  }
  if (s?.kind === 'weekly') return { kind: 'weekly', times: Math.min(7, Math.max(1, Math.round(Number(s.times)) || 1)) };
  return { kind: 'daily' };
}

// Whether the habit is planned for a given day. Weekly habits are never due on
// a particular day; they count up across the week instead.
export function isDue(habit, day) {
  if (habit.created && day < habit.created) return false;
  const s = habit.schedule;
  if (s.kind === 'days') return s.days.includes(weekday(day));
  if (s.kind === 'weekly') return false;
  return true;
}

// Whether to show the habit on a day's list.
export const showsOn = (habit, day) => !habit.archived && (!habit.created || day >= habit.created) && (habit.schedule.kind === 'weekly' || isDue(habit, day));

export const isDone = (checks, habitId, day) => !!checks[habitId]?.[day];

export function toggle(checks, habitId, day) {
  const mine = { ...(checks[habitId] || {}) };
  if (mine[day]) delete mine[day]; else mine[day] = true;
  return { ...checks, [habitId]: mine };
}

// "Every day", "Mon, Wed, Fri", "3 times a week".
export function describe(schedule) {
  if (schedule.kind === 'days') {
    if (schedule.days.length === 5 && schedule.days.every((d) => d < 5)) return 'Weekdays';
    if (schedule.days.length === 2 && schedule.days[0] === 5) return 'Weekends';
    return schedule.days.map((d) => DAY_SHORT[d]).join(', ');
  }
  if (schedule.kind === 'weekly') return schedule.times === 1 ? 'Once a week' : `${schedule.times} times a week`;
  return 'Every day';
}

// Checks a habit read from storage or a backup file.
export function validHabit(h) {
  if (!h || typeof h !== 'object' || typeof h.id !== 'string' || !cleanName(h.name)) return null;
  return {
    id: h.id.slice(0, 80), name: cleanName(h.name), schedule: cleanSchedule(h.schedule),
    colour: COLOURS.includes(h.colour) ? h.colour : COLOURS[0],
    created: isDayKey(h.created) ? h.created : null, archived: !!h.archived,
  };
}
