// Keeps habits in this browser, with backup and restore.

import { validHabit } from './habits.js';
import { isDayKey } from './dates.js';

export const VERSION = 1;
export const KEY = 'grindstone';

export const emptyState = () => ({ version: VERSION, habits: [], checks: {}, settings: { weekStart: 0 } });

export function validate(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.habits)) throw new Error('This isn’t a Grindstone backup.');
  if (data.version > VERSION) throw new Error('This backup is from a newer Grindstone. Update and try again.');
  const habits = [];
  const ids = new Set();
  for (const h of data.habits.slice(0, 200)) {
    const v = validHabit(h);
    if (v && !ids.has(v.id)) { habits.push(v); ids.add(v.id); }
  }
  const checks = {};
  for (const [hid, days] of Object.entries(data.checks || {})) {
    if (!ids.has(hid) || !days || typeof days !== 'object') continue;
    checks[hid] = {};
    for (const [d, v] of Object.entries(days)) if (v === true && isDayKey(d)) checks[hid][d] = true;
  }
  const ws = Number(data.settings?.weekStart);
  return { version: VERSION, habits, checks, settings: { weekStart: ws === 6 ? 6 : 0 } };
}

export function load(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(KEY);
    return raw ? validate(JSON.parse(raw)) : emptyState();
  } catch { return emptyState(); }
}

export function save(state, storage = globalThis.localStorage) {
  storage?.setItem(KEY, JSON.stringify(state));
}

export const toBackup = (state) => JSON.stringify({ app: 'grindstone', ...state }, null, 1);

export function fromBackup(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('This isn’t a Grindstone backup.'); }
  return validate(data);
}
