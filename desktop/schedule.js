// schedule.js — the Schedule screen (Step 7a, DEC-016).
//
// The SCHEDULE is your plan: which days you work, your shift hours, and when
// your breaks and lunch are planned. It never changes your status by itself
// (you follow it by hand). The Day view puts the plan next to what you
// ACTUALLY did (your status timeline), so a late or missed break is visible.
//
// This file is loaded before renderer.js. Both share the same global names
// (timeline, history, workStatus, STATUSES, save, render ...). The functions
// here only run after everything has loaded.

// ---- 1. Your routine (the plan) --------------------------------------------
// days: 0 = Sunday, 1 = Monday ... 6 = Saturday. Times are "HH:MM", local time.
// Owner's routine: Mon–Fri 06:00–15:00. The break / lunch times are the AI's
// starting suggestion (DEC-016): each is after at least 2 Focus sessions.
function defaultRoutine() {
  return {
    days: [1, 2, 3, 4, 5],
    shiftStart: '06:00',
    shiftEnd: '15:00',
    planned: [
      { kind: 'BREAK', at: '08:30', minutes: 15 },
      { kind: 'LUNCH', at: '11:00', minutes: 60 },
      { kind: 'BREAK', at: '13:30', minutes: 15 },
    ],
  };
}
let routine = defaultRoutine(); // replaced by the saved one in renderer.js load()

// ---- 2. Which screen is showing --------------------------------------------
let currentScreen = 'TODAY'; // 'TODAY' | 'SCHEDULE'
let viewDay = startOfDay(new Date()); // the day the Day view shows
let scrolledOnce = false;

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const PX_PER_MIN = 1.3; // how tall one minute is in the Day view
const ON_TIME_MS = 5 * 60 * 1000; // within 5 min of the plan counts as on time

// ---- 3. Time helpers -------------------------------------------------------
function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}
function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}
// "08:30" on a given day -> a Date
function atTime(day, hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(day);
  d.setHours(h, m, 0, 0);
  return d;
}
const sameDay = (a, b) => startOfDay(a).getTime() === startOfDay(b).getTime();

// ---- 4. The plan for one day -----------------------------------------------
// Returns null on a day off. Otherwise the shift and the planned items, with
// real start / end times and a number ("Break 1", "Break 2").
function planFor(day) {
  if (!routine.days.includes(day.getDay())) return null;
  const counts = {};
  const items = [...routine.planned]
    .sort((a, b) => a.at.localeCompare(b.at))
    .map((p) => {
      counts[p.kind] = (counts[p.kind] ?? 0) + 1;
      const start = atTime(day, p.at);
      return { kind: p.kind, n: counts[p.kind], start, end: new Date(start.getTime() + p.minutes * 60000) };
    });
  return { shiftStart: atTime(day, routine.shiftStart), shiftEnd: atTime(day, routine.shiftEnd), items };
}

// ---- 5. What actually happened on one day ----------------------------------
// All status pieces from finished shifts (history) and the current shift,
// cut to this day. An open piece runs until now.
function actualFor(day, now = new Date()) {
  const dayStart = startOfDay(day);
  const dayEnd = addDays(dayStart, 1);
  const shifts = history.filter((h) => h.timeline).map((h) => h.timeline);
  if (workStatus === 'CLOCKED_IN') shifts.push(timeline);
  const pieces = [];
  for (const t of shifts) {
    for (const p of t) {
      const end = p.endedAt ?? now;
      if (end <= dayStart || p.startedAt >= dayEnd) continue;
      pieces.push({
        status: p.status,
        start: p.startedAt < dayStart ? dayStart : p.startedAt,
        end: end > dayEnd ? dayEnd : end,
        open: p.endedAt === null,
      });
    }
  }
  return pieces.sort((a, b) => a.start - b.start);
}

// When you first clocked in that day (null if you didn't).
function firstClockInOn(day) {
  const times = history.map((h) => h.clockedInAt);
  if (clockedInAt && workStatus !== 'NOT_CLOCKED_IN') times.push(clockedInAt);
  return times.filter((t) => t && sameDay(t, day)).sort((a, b) => a - b)[0] ?? null;
}

// ---- 6. Planned vs actual --------------------------------------------------
// Rule (DEC-016): the 1st planned Break is matched with the 1st Break you
// actually took that day, the 2nd with the 2nd, and the same for Lunch. So if
// your 08:30 break happened at 09:00, it shows as "taken 09:00, 30 min late".
function differenceText(plannedStart, actualStart) {
  const diff = actualStart - plannedStart;
  if (Math.abs(diff) < ON_TIME_MS) return 'on time';
  return diff > 0 ? `${formatDuration(diff)} late` : `${formatDuration(-diff)} early`;
}

function compareDay(day, now = new Date()) {
  const plan = planFor(day);
  const actual = actualFor(day, now);
  const rows = [];

  if (plan) {
    const clockIn = firstClockInOn(day);
    let result;
    let missed = false;
    if (clockIn) result = `Clocked in ${formatTime(clockIn)} · ${differenceText(plan.shiftStart, clockIn)}`;
    else if (plan.shiftStart > now) result = 'Upcoming';
    else { result = 'Not clocked in'; missed = true; }
    rows.push({ colour: 'online', what: `Shift ${routine.shiftStart}–${routine.shiftEnd}`, result, missed });
  }

  for (const kind of ['BREAK', 'LUNCH']) {
    const planned = plan ? plan.items.filter((i) => i.kind === kind) : [];
    const taken = actual.filter((p) => p.status === kind);
    const name = kind === 'BREAK' ? 'Break' : 'Lunch';
    const max = Math.max(planned.length, taken.length);
    for (let i = 0; i < max; i++) {
      const p = planned[i];
      const t = taken[i];
      const label = p ? `${name}${kind === 'BREAK' ? ' ' + p.n : ''} · planned ${formatTime(p.start)}` : `Extra ${name.toLowerCase()} (from your wallet)`;
      let result;
      let missed = false;
      if (t) {
        const when = t.open ? `from ${formatTime(t.start)} · in progress` : `${formatTime(t.start)}–${formatTime(t.end)}`;
        result = p ? `Taken ${when} · ${differenceText(p.start, t.start)}` : `Taken ${when}`;
        // Over break / over lunch (DEC-017): longer than 15 / 60 minutes.
        const over = t.end - t.start - (kind === 'BREAK' ? BREAK_MS : LUNCH_MS);
        if (!t.open && over >= 60000) result += ` · ${formatDuration(over)} over`;
      } else if (p.start > now) {
        result = 'Upcoming';
      } else if (sameDay(day, now) && workStatus === 'CLOCKED_IN') {
        result = 'Not taken yet · still in your wallet';
        missed = true;
      } else {
        result = 'Missed';
        missed = true;
      }
      rows.push({ colour: kind === 'BREAK' ? 'break' : 'lunch', what: label, result, missed, start: p ? p.start : t.start });
    }
  }
  // Shift first, then by time.
  const [first, ...rest] = rows;
  if (plan) return [first, ...rest.sort((a, b) => a.start - b.start)];
  return rows.sort((a, b) => a.start - b.start);
}

// ---- 7. Drawing the Day view -----------------------------------------------
function colourOf(status) {
  const info = STATUSES.find((s) => s.value === status);
  return info ? info.colour : 'offline';
}

function renderSchedule() {
  const now = new Date();
  const plan = planFor(viewDay);
  const actual = actualFor(viewDay, now);

  document.getElementById('day-title').textContent =
    `${DAY_NAMES[viewDay.getDay()]}, ${viewDay.toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })}`;
  document.getElementById('day-shift').textContent = plan ? `Shift ${routine.shiftStart}–${routine.shiftEnd}` : 'Day off (not in your routine)';
  document.getElementById('day-today').disabled = sameDay(viewDay, now);
  document.getElementById('routine-text').textContent =
    `${routine.days.map((d) => SHORT_DAYS[d]).join(', ')} · ${routine.shiftStart}–${routine.shiftEnd} · ` +
    routine.planned.map((p) => `${p.kind === 'BREAK' ? 'Break' : 'Lunch'} ${p.at}`).join(', ');

  // Which hours to draw: 05:00–16:00 at least, wider if you worked outside it.
  let fromHour = 5;
  let toHour = 16;
  for (const p of actual) {
    fromHour = Math.min(fromHour, p.start.getHours());
    toHour = Math.max(toHour, p.end.getHours() + 1);
  }
  toHour = Math.min(toHour, 24);
  const top = atTime(viewDay, `${String(fromHour).padStart(2, '0')}:00`);
  const y = (date) => ((date - top) / 60000) * PX_PER_MIN;

  const grid = document.getElementById('day-grid');
  grid.innerHTML = '';
  grid.style.height = `${(toHour - fromHour) * 60 * PX_PER_MIN + 10}px`;

  for (let h = fromHour; h <= toHour; h++) {
    const line = document.createElement('div');
    line.className = 'hour-line';
    line.style.top = `${(h - fromHour) * 60 * PX_PER_MIN}px`;
    const label = document.createElement('span');
    label.className = 'hour-label';
    label.textContent = `${String(h).padStart(2, '0')}:00`;
    label.style.top = line.style.top;
    grid.append(line, label);
  }

  // Lanes: hour labels take 56px, then Planned and Actual share the rest.
  const lane = (which) => (which === 0 ? 'left: 64px; width: calc(50% - 36px);' : 'left: calc(50% + 32px); width: calc(50% - 36px);');
  const addBlock = (laneNo, start, end, cls, colour, text, title) => {
    const b = document.createElement('div');
    b.className = `block ${cls}`;
    b.setAttribute('style', lane(laneNo));
    b.style.top = `${y(start)}px`;
    const height = Math.max(3, y(end) - y(start));
    b.style.height = `${height}px`;
    if (height < 20) { // short blocks (e.g. a 10-min Reset): smaller text on one line
      b.style.fontSize = '0.65rem';
      b.style.lineHeight = `${Math.max(3, height - 2)}px`;
      b.style.paddingTop = '0';
    }
    if (colour) b.style.background = `var(--${colour})`;
    b.textContent = text;
    b.title = title;
    b.dataset.kind = cls.split(' ')[0];
    grid.append(b);
  };

  if (plan) {
    addBlock(0, plan.shiftStart, plan.shiftEnd, 'shift', null, `Shift ${routine.shiftStart}–${routine.shiftEnd}`, 'Planned shift');
    for (const i of plan.items) {
      const name = i.kind === 'BREAK' ? `Break ${i.n}` : 'Lunch';
      addBlock(0, i.start, i.end, 'planned', i.kind === 'BREAK' ? 'break' : 'lunch', `${name} ${formatTime(i.start)}`, `Planned ${name}`);
    }
  }
  for (const p of actual) {
    const label = STATUSES.find((s) => s.value === p.status)?.label ?? p.status;
    addBlock(1, p.start, p.end, 'actual', colourOf(p.status), `${label} ${formatTime(p.start)}`, `${label} ${formatTime(p.start)}–${p.open ? 'now' : formatTime(p.end)}`);
  }
  if (sameDay(viewDay, now)) {
    const nowLine = document.createElement('div');
    nowLine.className = 'now-line';
    nowLine.style.top = `${y(now)}px`;
    grid.append(nowLine);
  }

  // The comparison list on the right.
  const list = document.getElementById('day-compare');
  list.innerHTML = '';
  const rows = compareDay(viewDay, now);
  if (rows.length === 0) {
    const li = document.createElement('li');
    li.style.setProperty('--item-colour', 'var(--border)');
    li.textContent = 'Nothing planned or recorded on this day.';
    list.append(li);
  }
  for (const r of rows) {
    const li = document.createElement('li');
    li.style.setProperty('--item-colour', `var(--${r.colour})`);
    const what = document.createElement('div');
    what.className = 'what';
    what.textContent = r.what;
    const result = document.createElement('div');
    result.className = `result${r.missed ? ' missed' : ''}`;
    result.textContent = r.result;
    li.append(what, result);
    list.append(li);
  }

  // The first time you open it, scroll to just before the shift.
  if (!scrolledOnce) {
    scrolledOnce = true;
    const wrap = document.getElementById('day-grid-wrap');
    const anchor = plan ? plan.shiftStart : (actual[0]?.start ?? atTime(viewDay, '06:00'));
    wrap.scrollTop = Math.max(0, y(anchor) - 40);
  }
}

// ---- 8. Buttons ------------------------------------------------------------
function showScreen(which) {
  currentScreen = which;
  document.getElementById('today').hidden = which !== 'TODAY';
  document.getElementById('wallet').hidden = which !== 'TODAY';
  document.getElementById('schedule').hidden = which !== 'SCHEDULE';
  document.getElementById('screen-today').classList.toggle('active', which === 'TODAY');
  document.getElementById('screen-schedule').classList.toggle('active', which === 'SCHEDULE');
  if (which === 'SCHEDULE') renderSchedule();
}
document.getElementById('screen-today').addEventListener('click', () => showScreen('TODAY'));
document.getElementById('screen-schedule').addEventListener('click', () => showScreen('SCHEDULE'));
document.getElementById('day-prev').addEventListener('click', () => { viewDay = addDays(viewDay, -1); renderSchedule(); });
document.getElementById('day-next').addEventListener('click', () => { viewDay = addDays(viewDay, 1); renderSchedule(); });
document.getElementById('day-today').addEventListener('click', () => { viewDay = startOfDay(new Date()); renderSchedule(); });
