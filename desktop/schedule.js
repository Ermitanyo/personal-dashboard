// schedule.js — your schedule: the PLAN (Steps 7a + 7b, DEC-016, DEC-018).
//
// The schedule is a plan. It never changes your status by itself: you follow
// it by hand. This file holds:
//   1. the plan data (your weekly routine + changes for single dates)
//   2. "what is planned on day X" and "what did I actually do on day X"
//   3. planned vs actual, focus totals and streaks
//   4. the "Today's schedule" panel on the Today screen
// The week view and the editor are in week.js.
//
// Loaded before renderer.js; both share global names (timeline, history,
// workStatus, STATUSES, formatTime, save, render ...). Functions here only
// run after everything has loaded.

// ---- 1. The plan data -------------------------------------------------------
// A DAY PLAN is either null (day off) or:
//   { shiftStart: 'HH:MM', shiftEnd: 'HH:MM', planned: [{ kind, at: 'HH:MM', minutes }] }
// A ROUTINE is 7 day plans, one per weekday: week[0] = Sunday ... week[6] = Saturday.
//
// Routine VERSIONS: when you change your routine, the new version starts TODAY.
// Past days keep the routine they really had, so "planned vs actual" for last
// week doesn't change afterwards. routines = [{ from: 'YYYY-MM-DD', week }].
//
// OVERRIDES: a different plan for one date only, e.g. a working Saturday or a
// day off on a Wednesday: overrides['2027-01-02'] = day plan or null.

function workDay(start = '06:00', end = '15:00') {
  return {
    shiftStart: start,
    shiftEnd: end,
    planned: [
      { kind: 'BREAK', at: '08:30', minutes: 15 },
      { kind: 'LUNCH', at: '11:00', minutes: 60 },
      { kind: 'BREAK', at: '13:30', minutes: 15 },
    ],
  };
}
// Owner's routine: Mon–Fri 06:00–15:00, weekends off (DEC-016).
function defaultWeek() {
  return [null, workDay(), workDay(), workDay(), workDay(), workDay(), null];
}

let routines = [{ from: '2000-01-01', week: defaultWeek() }];
let overrides = {};

// Read the plan data from a save file. Files from Step 7a had a single
// routine { days, shiftStart, shiftEnd, planned }: turn it into a week.
function loadPlans(saved) {
  if (saved.routines) routines = saved.routines;
  else if (saved.routine && saved.routine.days) {
    const r = saved.routine;
    const week = [0, 1, 2, 3, 4, 5, 6].map((d) =>
      r.days.includes(d) ? { shiftStart: r.shiftStart, shiftEnd: r.shiftEnd, planned: r.planned } : null,
    );
    routines = [{ from: '2000-01-01', week }];
  }
  overrides = saved.overrides ?? {};
}

// ---- 2. Time helpers -------------------------------------------------------
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ON_TIME_MS = 5 * 60 * 1000; // within 5 min of the plan counts as on time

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
function atTime(day, hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(day);
  d.setHours(h, m, 0, 0);
  return d;
}
const sameDay = (a, b) => startOfDay(a).getTime() === startOfDay(b).getTime();
// A date as 'YYYY-MM-DD' in YOUR time zone (not UTC).
function ymd(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function mondayOf(date) {
  const d = startOfDay(date);
  return addDays(d, -((d.getDay() + 6) % 7));
}

// ---- 3. What is planned on a day -------------------------------------------
// The routine version that applies on a date.
function routineOn(day) {
  const key = ymd(day);
  let found = routines[0];
  for (const r of routines) if (r.from <= key) found = r;
  return found;
}
// The day plan spec (null = day off) and whether it was edited for that date.
function daySpec(day) {
  const key = ymd(day);
  if (key in overrides) return { spec: overrides[key], edited: true };
  return { spec: routineOn(day).week[day.getDay()], edited: false };
}
// The plan with real times: { shiftStart, shiftEnd, items, edited, spec } or null.
function planFor(day) {
  const { spec, edited } = daySpec(day);
  if (!spec) return null;
  const counts = {};
  const items = [...spec.planned]
    .sort((a, b) => a.at.localeCompare(b.at))
    .map((p) => {
      counts[p.kind] = (counts[p.kind] ?? 0) + 1;
      const start = atTime(day, p.at);
      return { kind: p.kind, n: counts[p.kind], start, end: new Date(start.getTime() + p.minutes * 60000) };
    });
  return { shiftStart: atTime(day, spec.shiftStart), shiftEnd: atTime(day, spec.shiftEnd), items, edited, spec };
}

// ---- 4. What actually happened on a day ------------------------------------
// Every status piece of that day (finished shifts + the current one), cut to
// the day. An open piece runs until now.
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
        full: p.plannedMs ? end - p.startedAt >= p.plannedMs : false, // a whole session?
      });
    }
  }
  return pieces.sort((a, b) => a.start - b.start);
}

// The schedule shows your work, not your presence: Online / Offline are left
// out of it (DEC-018).
const SHOWN_IN_SCHEDULE = (status) => status !== 'ONLINE' && status !== 'OFFLINE';

// Focus on a day: total time and whole sessions.
function focusOn(day, now = new Date()) {
  const focus = actualFor(day, now).filter((p) => p.status === 'FOCUS');
  return { ms: focus.reduce((sum, p) => sum + (p.end - p.start), 0), sessions: focus.filter((p) => p.full).length };
}

// Days you clocked in on, as 'YYYY-MM-DD'.
function clockInDays() {
  const days = new Set(history.map((h) => ymd(h.clockedInAt)));
  if (clockedInAt && workStatus !== 'NOT_CLOCKED_IN') days.add(ymd(clockedInAt));
  return days;
}

// ---- 5. Planned vs actual --------------------------------------------------
// The 1st planned Break is matched with the 1st Break actually taken that
// day, the 2nd with the 2nd; same for Lunch (DEC-016).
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
    const firstIn = [...history.map((h) => h.clockedInAt), workStatus !== 'NOT_CLOCKED_IN' ? clockedInAt : null]
      .filter((t) => t && sameDay(t, day))
      .sort((a, b) => a - b)[0];
    let result;
    let missed = false;
    if (firstIn) result = `Clocked in ${formatTime(firstIn)} · ${differenceText(plan.shiftStart, firstIn)}`;
    else if (plan.shiftStart > now) result = 'Upcoming';
    else { result = 'Not clocked in'; missed = true; }
    rows.push({ colour: 'online', what: `Shift ${plan.spec.shiftStart}–${plan.spec.shiftEnd}`, result, missed, start: plan.shiftStart });
  }

  for (const kind of ['BREAK', 'LUNCH']) {
    const planned = plan ? plan.items.filter((i) => i.kind === kind) : [];
    const taken = actual.filter((p) => p.status === kind);
    const name = kind === 'BREAK' ? 'Break' : 'Lunch';
    for (let i = 0; i < Math.max(planned.length, taken.length); i++) {
      const p = planned[i];
      const t = taken[i];
      const label = p ? `${name}${kind === 'BREAK' ? ' ' + p.n : ''} · planned ${formatTime(p.start)}` : `Extra ${name.toLowerCase()} (from your wallet)`;
      let result;
      let missed = false;
      if (t) {
        const when = t.open ? `from ${formatTime(t.start)} · in progress` : `${formatTime(t.start)}–${formatTime(t.end)}`;
        result = p ? `Taken ${when} · ${differenceText(p.start, t.start)}` : `Taken ${when}`;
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
  return rows.sort((a, b) => a.start - b.start);
}

// ---- 6. Focus tracker and streaks (DEC-018) --------------------------------
// Walks back day by day from today. A planned work day counts if `did(day)`
// is true and breaks the streak if not. A day off is skipped, but counts if
// you did it anyway. Today only counts once done (not doing it YET doesn't
// break the streak).
function streak(did, stopAt) {
  const today = startOfDay(new Date());
  let count = 0;
  for (let d = today, i = 0; d >= stopAt && i < 400; d = addDays(d, -1), i++) {
    const done = did(d);
    if (sameDay(d, today)) { if (done) count++; continue; }
    if (planFor(d)) { if (done) count++; else break; }
    else if (done) count++;
  }
  return count;
}

function stats() {
  const now = new Date();
  const year = now.getFullYear();
  const clockIns = clockInDays();
  const today = focusOn(now, now);
  let weekMs = 0;
  for (let i = 0, d = mondayOf(now); i < 7; i++, d = addDays(d, 1)) weekMs += focusOn(d, now).ms;
  return {
    focusTodayMs: today.ms,
    focusTodaySessions: today.sessions,
    focusWeekMs: weekMs,
    // Focus streak: work days in a row with at least one whole Focus session.
    focusStreak: streak((d) => focusOn(d, now).sessions > 0, addDays(startOfDay(now), -366)),
    // Shift streak: work days in a row you clocked in. Starts again every 1 January.
    shiftStreak: streak((d) => clockIns.has(ymd(d)), new Date(year, 0, 1)),
    shiftDaysThisYear: [...clockIns].filter((k) => k.startsWith(`${year}-`)).length,
    year,
  };
}

function renderStats() {
  const s = stats();
  const tile = (id, big, small) => {
    const el = document.getElementById(id);
    el.querySelector('.big').textContent = big;
    el.querySelector('.small').textContent = small;
  };
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  tile('stat-focus-today', formatDuration(s.focusTodayMs), `Focus today · ${plural(s.focusTodaySessions, 'whole session')}`);
  tile('stat-focus-week', formatDuration(s.focusWeekMs), 'Focus this week (Mon–Sun)');
  tile('stat-focus-streak', plural(s.focusStreak, 'day'), 'Focus streak');
  tile('stat-shift-streak', plural(s.shiftStreak, 'day'), `Shift streak · ${plural(s.shiftDaysThisYear, 'shift day')} in ${s.year}`);
}

// ---- 7. "Today's schedule" panel on the Today screen -----------------------
const PX_PER_MIN = 0.9; // height of one minute in the day timeline
let scrolledOnce = false;

function colourOf(status) {
  const info = STATUSES.find((s) => s.value === status);
  return info ? info.colour : 'offline';
}

function renderTodayPlan() {
  const now = new Date();
  const day = startOfDay(now);
  const plan = planFor(day);
  const actual = actualFor(day, now).filter((p) => SHOWN_IN_SCHEDULE(p.status));

  document.getElementById('plan-shift').textContent = plan
    ? `${DAY_NAMES[day.getDay()]} · Shift ${plan.spec.shiftStart}–${plan.spec.shiftEnd}${plan.edited ? ' · edited for today' : ''}`
    : `${DAY_NAMES[day.getDay()]} · Day off`;

  // Planned vs actual list
  const list = document.getElementById('day-compare');
  list.innerHTML = '';
  const rows = compareDay(day, now);
  if (rows.length === 0) rows.push({ colour: 'border', what: 'Nothing planned today', result: 'Day off', missed: false });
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

  // The timeline: plan on the left, what you did on the right.
  let fromHour = 5;
  let toHour = 16;
  for (const p of actual) {
    fromHour = Math.min(fromHour, p.start.getHours());
    toHour = Math.max(toHour, p.end.getHours() + 1);
  }
  toHour = Math.min(toHour, 24);
  const top = atTime(day, `${String(fromHour).padStart(2, '0')}:00`);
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
  const lane = (n) => (n === 0 ? 'left: 52px; width: calc(50% - 30px);' : 'left: calc(50% + 26px); width: calc(50% - 30px);');
  const addBlock = (laneNo, start, end, cls, colour, text, title) => {
    const b = document.createElement('div');
    b.className = `block ${cls}`;
    b.setAttribute('style', lane(laneNo));
    b.style.top = `${y(start)}px`;
    const height = Math.max(3, y(end) - y(start));
    b.style.height = `${height}px`;
    if (height < 20) { b.style.fontSize = '0.65rem'; b.style.lineHeight = `${Math.max(3, height - 2)}px`; b.style.paddingTop = '0'; }
    if (colour) b.style.background = `var(--${colour})`;
    b.textContent = text;
    b.title = title;
    grid.append(b);
  };
  if (plan) {
    addBlock(0, plan.shiftStart, plan.shiftEnd, 'shift', null, `Shift ${plan.spec.shiftStart}–${plan.spec.shiftEnd}`, 'Planned shift');
    for (const i of plan.items) {
      const name = i.kind === 'BREAK' ? `Break ${i.n}` : 'Lunch';
      addBlock(0, i.start, i.end, 'planned', i.kind === 'BREAK' ? 'break' : 'lunch', `${name} ${formatTime(i.start)}`, `Planned ${name}`);
    }
  }
  for (const p of actual) {
    const label = STATUSES.find((s) => s.value === p.status)?.label ?? p.status;
    // Focus blocks show how long they were (DEC-018).
    const length = p.status === 'FOCUS' ? ` · ${formatDuration(p.end - p.start)}` : '';
    addBlock(1, p.start, p.end, 'actual', colourOf(p.status), `${label}${length}`, `${label} ${formatTime(p.start)}–${p.open ? 'now' : formatTime(p.end)}${length}`);
  }
  const nowLine = document.createElement('div');
  nowLine.className = 'now-line';
  nowLine.style.top = `${y(now)}px`;
  grid.append(nowLine);

  if (!scrolledOnce) {
    scrolledOnce = true;
    document.getElementById('day-grid-wrap').scrollTop = Math.max(0, y(now) - 120);
  }
}
