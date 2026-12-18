// The screens: today, progress, weekly review and the habit list.

import { today, addDays, label, shortDate, startOfWeek, DAY_SHORT, daysBetween, weekday } from './lib/dates.js';
import { COLOURS, SUGGESTIONS, newHabit, cleanName, cleanSchedule, showsOn, isDue, isDone, toggle, describe } from './lib/habits.js';
import { currentStreak, bestStreak, rate, weekCount, weekReview, heatmap } from './lib/streaks.js';
import { load, save, emptyState, toBackup, fromBackup } from './lib/store.js';

const $ = (id) => document.getElementById(id);
const BACK_DAYS = 7; // how far back you can tick a missed day

let state = load();
let view = 'today';
let day = today();
let lastNow = day;
let weekOffset = 0;
let editing = null; // id of the habit being edited
let form = { kind: 'daily', days: [0, 1, 2, 3, 4], times: 3, colour: COLOURS[0] };

const ws = () => state.settings.weekStart;
const active = () => state.habits.filter((h) => !h.archived);

function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k === 'colour') n.style.setProperty('--habit', v);
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null) n.append(k);
  return n;
}

const tick = () => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', 'M5 12.5l4.5 4.5L19 7.5');
  p.setAttribute('fill', 'none');
  p.setAttribute('stroke', '#fff');
  p.setAttribute('stroke-width', '3');
  p.setAttribute('stroke-linecap', 'round');
  p.setAttribute('stroke-linejoin', 'round');
  svg.append(p);
  return svg;
};

function commit() {
  try { save(state); } catch { $('day-note').textContent = 'Your browser wouldn’t let Grindstone save. Check it isn’t in private mode.'; }
  render();
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const pct = (x) => (x == null ? '–' : `${Math.round(x * 100)}%`);

// ---------- Today ----------

function renderToday() {
  const now = today();
  if (day > now) day = now;
  $('day-title').textContent = label(day, now);
  $('day-sub').textContent = day === now ? shortDate(day) + ', ' + DAY_SHORT[weekday(day)] : 'Ticking a day you missed is fine.';
  $('day-prev').disabled = daysBetween(day, now) >= BACK_DAYS;
  $('day-next').disabled = day >= now;

  const list = $('day-list');
  list.replaceChildren();
  const habits = active();
  $('day-empty').hidden = habits.length > 0;
  const shown = habits.filter((h) => showsOn(h, day));
  for (const h of shown) {
    const done = isDone(state.checks, h.id, day);
    let meta;
    if (h.schedule.kind === 'weekly') {
      const n = weekCount(h, state.checks, day, ws());
      meta = `${Math.min(n, h.schedule.times)} of ${h.schedule.times} this week${n >= h.schedule.times ? '. Done for the week' : ''}`;
    } else meta = describe(h.schedule);
    const s = currentStreak(h, state.checks, now, ws());
    const streak = s.streak ? plural(s.streak, s.unit) : '';
    list.append(el('li', {},
      el('button', { type: 'button', class: 'check', colour: h.colour, 'aria-pressed': String(done),
        'aria-label': `${h.name}. ${done ? 'Done' : 'Not done yet'}. ${meta}.`, onclick: () => {
          state = { ...state, checks: toggle(state.checks, h.id, day) };
          commit();
        } },
        el('span', { class: 'stone' }, tick()),
        el('span', {}, el('span', { class: 'check-name', text: h.name }), el('span', { class: 'check-meta', text: meta })),
        el('span', { class: 'streak' + (s.streak ? ' on' : ''), text: streak, title: s.streak ? 'Current streak' : null }))));
  }

  const note = $('day-note');
  if (!habits.length) note.textContent = '';
  else if (!shown.length) note.textContent = 'Nothing planned for this day. Enjoy the rest.';
  else {
    const due = shown.filter((h) => h.schedule.kind !== 'weekly');
    const left = due.filter((h) => !isDone(state.checks, h.id, day)).length;
    const grace = habits.some((h) => currentStreak(h, state.checks, now, ws()).grace);
    if (due.length && !left) note.textContent = day === now ? 'All done for today. Nice work.' : 'That day is all ticked off.';
    else if (grace && day === now) note.textContent = 'Missed a day? That’s fine. Tick one today and your streak carries on.';
    else note.textContent = '';
  }
}

function starterChips() {
  const box = $('starter-chips');
  box.replaceChildren(...SUGGESTIONS.slice(0, 6).map((s) => el('button', { type: 'button', class: 'chip', text: s, onclick: () => {
    state = { ...state, habits: [...state.habits, newHabit(s, { kind: 'daily' }, today(), COLOURS[state.habits.length % COLOURS.length])] };
    commit();
  } })));
}

// ---------- Progress ----------

function renderProgress() {
  const now = today();
  const box = $('progress-list');
  box.replaceChildren();
  const habits = active();
  if (!habits.length) {
    box.append(el('p', { class: 'sub', text: 'Add a habit and your progress will show up here.' }));
    return;
  }
  for (const h of habits) {
    const s = currentStreak(h, state.checks, now, ws());
    const best = bestStreak(h, state.checks, now, ws());
    const from = addDays(now, -29);
    const r = h.schedule.kind === 'weekly' ? weeklyRate(h, now) : rate(h, state.checks, from, now, ws());
    const unit = h.schedule.kind === 'weekly' ? 'week' : 'day';
    const cells = heatmap(h, state.checks, now, 12, ws()).map((c) => el('i', {
      class: [c.done && 'done', !c.done && (c.due || h.schedule.kind === 'weekly') && !c.future && !c.before && 'due', (c.future || c.before) && 'off'].filter(Boolean).join(' '),
      title: `${shortDate(c.day)}${c.done ? ': done' : ''}`,
    }));
    box.append(el('article', { class: 'card', colour: h.colour },
      el('div', { class: 'prog-head' }, el('span', { class: 'dot' }), el('h2', { text: h.name })),
      el('p', { class: 'prog-sched', text: describe(h.schedule) }),
      el('div', { class: 'stats' },
        el('div', { class: 'stat' }, el('b', { text: String(s.streak) }), el('span', { text: `${unit}s in a row now` })),
        el('div', { class: 'stat' }, el('b', { text: String(best) }), el('span', { text: `best run of ${unit}s` })),
        el('div', { class: 'stat' }, el('b', { text: pct(r.pct) }), el('span', { text: h.schedule.kind === 'weekly' ? 'last 4 weeks' : 'last 30 days' }))),
      el('div', { class: 'heat', role: 'img', 'aria-label': `Last 12 weeks: ${cellsDone(cells)} days done` }, cells),
      el('div', { class: 'heat-key' }, el('span', {}, el('i', { class: 'k-done' }), 'Done'), el('span', {}, el('i', { class: 'k-due' }), 'Planned')),
      s.grace ? el('p', { class: 'grace', text: `You missed one ${unit}. Your streak is waiting for you.` }) : null));
  }
}

const cellsDone = (cells) => cells.filter((c) => c.classList.contains('done')).length;

// Share of the last four full weeks plus this one where the target was met.
function weeklyRate(h, now) {
  let done = 0, due = 0;
  for (let i = 0; i < 4; i++) {
    const s = startOfWeek(addDays(now, -7 * (i + 1)), ws());
    if (h.created && addDays(s, 6) < h.created) continue;
    due += h.schedule.times;
    done += Math.min(weekCount(h, state.checks, s, ws()), h.schedule.times);
  }
  return { done, due, pct: due ? done / due : null };
}

// ---------- Week ----------

function renderWeek() {
  const now = today();
  const start = startOfWeek(addDays(now, -7 * weekOffset), ws());
  const end = addDays(start, 6);
  $('week-title').textContent = weekOffset === 0 ? 'This week' : weekOffset === 1 ? 'Last week' : `Week of ${shortDate(start)}`;
  $('week-sub').textContent = `${shortDate(start)} to ${shortDate(end)}`;
  $('week-next').disabled = weekOffset === 0;
  $('week-prev').disabled = weekOffset >= 52;

  const body = $('week-body');
  body.replaceChildren();
  const rev = weekReview(state.habits, state.checks, start, now, ws());
  if (!rev.rows.length) {
    body.append(el('p', { class: 'week-msg', text: rev.message }), el('p', { class: 'sub', text: active().length ? 'Nothing was planned in this week.' : 'Add a habit to see your week here.' }));
    return;
  }
  body.append(el('div', { class: 'card' },
    el('div', { class: 'week-score' }, el('b', { text: `${rev.done} of ${rev.due}` }), el('span', { class: 'sub', text: weekOffset === 0 ? 'ticked so far' : 'ticked' })),
    el('p', { class: 'week-msg', text: rev.message }),
    el('ul', { class: 'week-rows' }, rev.rows.map((r) => {
      const bar = el('span');
      bar.style.width = `${Math.round((r.done / r.due) * 100)}%`;
      return el('li', { colour: r.habit.colour },
        el('div', { class: 'week-row-top' }, el('span', { text: r.habit.name }), el('span', { text: `${r.done} of ${r.due}` })),
        el('div', { class: 'bar', role: 'img', 'aria-label': `${r.done} of ${r.due}` }, bar));
    })),
    el('div', { class: 'week-days', 'aria-label': 'Ticks each day' }, Array.from({ length: 7 }, (_, i) => {
      const d = addDays(start, i);
      const n = d > now ? null : state.habits.filter((h) => isDone(state.checks, h.id, d)).length;
      return el('div', { class: rev.best && rev.best.day === d && n ? 'best' : null }, DAY_SHORT[weekday(d)], el('b', { text: n == null ? '·' : String(n) }));
    }))));
}

// ---------- Habits ----------

function renderHabits() {
  const list = $('habit-list');
  const habits = active();
  list.replaceChildren();
  if (!habits.length) list.append(el('li', { class: 'sub', text: 'No habits yet. Add one above.' }));
  habits.forEach((h, i) => list.append(habitItem(h, i, habits.length)));

  const paused = state.habits.filter((h) => h.archived);
  $('archived-wrap').hidden = !paused.length;
  $('archived-list').replaceChildren(...paused.map((h) => el('li', { class: 'habit-item', colour: h.colour },
    el('span', { class: 'dot' }), el('div', {}, el('p', { text: h.name }), el('p', { class: 'sub', text: 'Paused. Your history is kept.' })),
    el('div', { class: 'habit-actions' },
      el('button', { type: 'button', class: 'link', text: 'Resume', onclick: () => setHabit(h.id, { archived: false }) }),
      el('button', { type: 'button', class: 'link danger', text: 'Delete', onclick: () => removeHabit(h) })))));

  $('week-start').value = String(ws());
  renderForm();
}

function habitItem(h, i, n) {
  const move = (dir) => {
    const ids = active().map((x) => x.id);
    const j = i + dir;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    const order = new Map(ids.map((id, k) => [id, k]));
    state = { ...state, habits: [...state.habits].sort((a, b) => (order.get(a.id) ?? 999) - (order.get(b.id) ?? 999)) };
    commit();
  };
  return el('li', { class: 'habit-item', colour: h.colour },
    el('span', { class: 'dot' }),
    el('div', {}, el('p', { text: h.name }), el('p', { class: 'sub', text: describe(h.schedule) })),
    el('div', { class: 'habit-actions' },
      el('button', { type: 'button', class: 'link', text: 'Up', 'aria-label': `Move ${h.name} up`, disabled: i === 0, onclick: () => move(-1) }),
      el('button', { type: 'button', class: 'link', text: 'Down', 'aria-label': `Move ${h.name} down`, disabled: i === n - 1, onclick: () => move(1) }),
      el('button', { type: 'button', class: 'link', text: 'Edit', 'aria-label': `Edit ${h.name}`, onclick: () => startEdit(h) }),
      el('button', { type: 'button', class: 'link', text: 'Pause', 'aria-label': `Pause ${h.name}`, onclick: () => setHabit(h.id, { archived: true }) })));
}

function setHabit(id, changes) {
  state = { ...state, habits: state.habits.map((h) => (h.id === id ? { ...h, ...changes } : h)) };
  commit();
}

function removeHabit(h) {
  if (!confirm(`Delete “${h.name}” and all its ticks? This can’t be undone.`)) return;
  const checks = { ...state.checks };
  delete checks[h.id];
  state = { ...state, habits: state.habits.filter((x) => x.id !== h.id), checks };
  commit();
}

function startEdit(h) {
  editing = h.id;
  const s = h.schedule;
  form = { kind: s.kind, days: s.kind === 'days' ? [...s.days] : [0, 1, 2, 3, 4], times: s.kind === 'weekly' ? s.times : 3, colour: h.colour };
  $('f-name').value = h.name;
  renderForm();
  $('habit-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('f-name').focus();
}

function resetForm() {
  editing = null;
  form = { kind: 'daily', days: [0, 1, 2, 3, 4], times: 3, colour: COLOURS[state.habits.length % COLOURS.length] };
  $('f-name').value = '';
  renderForm();
}

function renderForm() {
  $('form-title').textContent = editing ? 'Edit habit' : 'Add a habit';
  $('f-save').textContent = editing ? 'Save changes' : 'Add habit';
  $('f-cancel').hidden = !editing;
  for (const r of document.querySelectorAll('input[name=kind]')) r.checked = r.value === form.kind;
  $('f-days').hidden = form.kind !== 'days';
  $('f-times-wrap').hidden = form.kind !== 'weekly';
  $('day-picks').replaceChildren(...DAY_SHORT.map((d, i) => el('button', { type: 'button', class: 'day-pick', text: d, 'aria-pressed': String(form.days.includes(i)), onclick: () => {
    form.days = form.days.includes(i) ? form.days.filter((x) => x !== i) : [...form.days, i].sort();
    renderForm();
  } })));
  $('f-times').value = String(form.times);
  $('swatches').replaceChildren(...COLOURS.map((c, i) => el('button', { type: 'button', class: 'swatch', colour: c, 'aria-label': `Colour ${i + 1}`, 'aria-pressed': String(form.colour === c), onclick: () => { form.colour = c; renderForm(); } })));
}

function saveForm(e) {
  e.preventDefault();
  const name = cleanName($('f-name').value);
  const msg = $('settings-msg');
  if (!name) { $('f-name').focus(); return; }
  if (form.kind === 'days' && !form.days.length) { form.kind = 'daily'; }
  const schedule = cleanSchedule(form.kind === 'days' ? { kind: 'days', days: form.days } : form.kind === 'weekly' ? { kind: 'weekly', times: form.times } : { kind: 'daily' });
  if (editing) {
    setHabit(editing, { name, schedule, colour: form.colour });
  } else {
    state = { ...state, habits: [...state.habits, newHabit(name, schedule, today(), form.colour)] };
    commit();
  }
  msg.textContent = editing ? `Saved “${name}”.` : `Added “${name}”. It’s on your Today list.`;
  resetForm();
}

// ---------- Backup ----------

function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = el('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function restoreFile(file) {
  const msg = $('settings-msg');
  try {
    const next = fromBackup(await file.text());
    if (state.habits.length && !confirm(`Replace your ${plural(state.habits.length, 'habit')} with the ${plural(next.habits.length, 'habit')} in this backup?`)) return;
    state = next;
    commit();
    msg.textContent = `Restored ${plural(next.habits.length, 'habit')}.`;
  } catch (err) {
    msg.textContent = err.message;
  }
}

// ---------- Wiring ----------

function show(v) {
  view = v;
  for (const t of document.querySelectorAll('.tab')) {
    if (t.dataset.view === v) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
  }
  for (const s of document.querySelectorAll('.view')) s.hidden = s.id !== `view-${v}`;
  render();
}

function render() {
  if (view === 'today') renderToday();
  else if (view === 'progress') renderProgress();
  else if (view === 'week') renderWeek();
  else renderHabits();
}

function wire() {
  for (const t of document.querySelectorAll('.tab')) t.addEventListener('click', () => show(t.dataset.view));
  $('day-prev').addEventListener('click', () => { day = addDays(day, -1); render(); });
  $('day-next').addEventListener('click', () => { day = addDays(day, 1); render(); });
  $('week-prev').addEventListener('click', () => { weekOffset++; render(); });
  $('week-next').addEventListener('click', () => { weekOffset = Math.max(0, weekOffset - 1); render(); });
  $('go-add').addEventListener('click', () => { show('habits'); $('f-name').focus(); });
  $('suggest-chips').append(...SUGGESTIONS.map((s) => el('button', { type: 'button', class: 'chip', text: s, onclick: () => { $('f-name').value = s; $('f-name').focus(); } })));
  for (const r of document.querySelectorAll('input[name=kind]')) r.addEventListener('change', () => { form.kind = r.value; renderForm(); });
  $('f-times').append(...[1, 2, 3, 4, 5, 6, 7].map((n) => el('option', { value: String(n), text: n === 1 ? 'Once' : `${n} times` })));
  $('f-times').addEventListener('change', (e) => { form.times = Number(e.target.value); });
  $('habit-form').addEventListener('submit', saveForm);
  $('f-cancel').addEventListener('click', resetForm);
  $('week-start').addEventListener('change', (e) => { state = { ...state, settings: { ...state.settings, weekStart: Number(e.target.value) } }; commit(); });
  $('backup').addEventListener('click', () => {
    download(`grindstone-backup-${today()}.json`, toBackup(state));
    $('settings-msg').textContent = 'Backup saved to your downloads.';
  });
  $('restore').addEventListener('click', () => $('restore-file').click());
  $('restore-file').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) restoreFile(f); });
  $('wipe').addEventListener('click', () => {
    if (!confirm('Delete every habit and tick from this browser? Save a backup first if you might want them back.')) return;
    state = emptyState();
    commit();
    $('settings-msg').textContent = 'Everything is deleted.';
  });

  // Pick up a new day if the app was left open overnight.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    const now = today();
    if (day === lastNow) day = now;
    lastNow = now;
    state = load();
    render();
  });
  window.addEventListener('storage', () => { state = load(); render(); });

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  starterChips();
  resetForm();
  render();
}

wire();
