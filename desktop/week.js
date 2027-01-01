// week.js — the Schedule screen: week view + editor (Step 7b, DEC-018).
//
// Two views, switched at the top:
//   "This week"  : real dates. Each day shows the plan (top bar) and what you
//                  actually did (thin bar under it), plus your Focus total.
//   "My routine" : your usual week, without dates. Editing it changes every
//                  such weekday FROM TODAY ON (past days keep their plan).
// Click a day to edit it in the panel on the right.
//
// Uses the plan data and helpers from schedule.js.

let weekMode = 'WEEK'; // 'WEEK' | 'ROUTINE'
let weekStart = mondayOf(new Date()); // the Monday of the week on screen
let selected = null; // WEEK: a Date. ROUTINE: a weekday number (0 = Sunday).
let currentScreen = 'TODAY'; // 'TODAY' | 'SCHEDULE'

// The week grid shows at least 04:00–18:00, wider if something planned or
// done that week falls outside it (worked out in renderWeek).
let FROM_HOUR = 4;
let TO_HOUR = 18;

// ---- 1. Drawing the week ---------------------------------------------------
// Position of a time inside the day row, as a percentage of its width.
function pct(date, day) {
  const mins = (date - atTime(day, '00:00')) / 60000;
  return Math.min(100, Math.max(0, ((mins - FROM_HOUR * 60) / ((TO_HOUR - FROM_HOUR) * 60)) * 100));
}
function bar(parent, day, start, end, cls, colour, text, title) {
  const b = document.createElement('div');
  b.className = `wbar ${cls}`;
  b.style.left = `${pct(start, day)}%`;
  b.style.width = `${Math.max(0.3, pct(end, day) - pct(start, day))}%`;
  if (colour) b.style.background = `var(--${colour})`;
  if (text) b.textContent = text;
  b.title = title;
  parent.append(b);
  return b;
}

// The plan of a row: in WEEK mode a real date; in ROUTINE mode the routine
// version that applies from today (shown on this week's dates for times).
function rowPlan(day, weekday) {
  if (weekMode === 'WEEK') return planFor(day);
  const spec = routineOn(new Date()).week[weekday];
  if (!spec) return null;
  const counts = {};
  const items = [...spec.planned].sort((a, b) => a.at.localeCompare(b.at)).map((p) => {
    counts[p.kind] = (counts[p.kind] ?? 0) + 1;
    const start = atTime(day, p.at);
    return { kind: p.kind, n: counts[p.kind], start, end: new Date(start.getTime() + p.minutes * 60000) };
  });
  return { shiftStart: atTime(day, spec.shiftStart), shiftEnd: atTime(day, spec.shiftEnd), items, edited: false, spec };
}

function renderWeek() {
  const now = new Date();
  document.getElementById('mode-week').classList.toggle('active', weekMode === 'WEEK');
  document.getElementById('mode-routine').classList.toggle('active', weekMode === 'ROUTINE');
  document.getElementById('week-nav').hidden = weekMode !== 'WEEK';
  const end = addDays(weekStart, 6);
  const fmt = (d) => d.toLocaleDateString([], { day: 'numeric', month: 'short' });
  document.getElementById('week-title').textContent =
    weekMode === 'WEEK' ? `${fmt(weekStart)} – ${fmt(end)} ${end.getFullYear()}` : 'My routine · every week, from today on';
  document.getElementById('week-today').disabled = sameDay(weekStart, mondayOf(now));

  const table = document.getElementById('week-table');
  table.innerHTML = '';

  // Which hours to show this week.
  FROM_HOUR = 4;
  TO_HOUR = 18;
  for (let i = 0; i < 7; i++) {
    const day = addDays(weekStart, i);
    const plan = rowPlan(day, day.getDay());
    const times = plan ? [plan.shiftStart, plan.shiftEnd] : [];
    if (weekMode === 'WEEK') for (const p of actualFor(day, now).filter((x) => SHOWN_IN_SCHEDULE(x.status))) times.push(p.start, p.end);
    for (const t of times) {
      FROM_HOUR = Math.min(FROM_HOUR, t.getHours());
      TO_HOUR = Math.max(TO_HOUR, Math.min(24, t.getHours() + (t.getMinutes() > 0 ? 1 : 0)));
    }
  }
  if ((TO_HOUR - FROM_HOUR) % 2) TO_HOUR = Math.min(24, TO_HOUR + 1); // keep 2-hour ticks even

  // Hour ruler
  const ruler = document.createElement('div');
  ruler.className = 'wrow ruler';
  ruler.append(document.createElement('span'));
  const ticks = document.createElement('div');
  ticks.className = 'wtrack';
  for (let h = FROM_HOUR; h <= TO_HOUR; h += 2) {
    const t = document.createElement('span');
    t.className = 'tick';
    t.style.left = `${((h - FROM_HOUR) / (TO_HOUR - FROM_HOUR)) * 100}%`;
    t.textContent = `${String(h).padStart(2, '0')}:00`;
    ticks.append(t);
  }
  const rightHead = document.createElement('span');
  rightHead.className = 'wright muted';
  rightHead.textContent = weekMode === 'WEEK' ? 'Focus' : 'Hours';
  ruler.append(ticks, rightHead);
  table.append(ruler);

  for (let i = 0; i < 7; i++) {
    const day = addDays(weekStart, i);
    const weekday = day.getDay();
    const plan = rowPlan(day, weekday);
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'wrow day';
    row.dataset.weekday = String(weekday);
    row.dataset.date = ymd(day);
    const isSelected = weekMode === 'WEEK' ? selected instanceof Date && sameDay(selected, day) : selected === weekday;
    if (isSelected) row.classList.add('selected');
    if (weekMode === 'WEEK' && sameDay(day, now)) row.classList.add('today');

    // Left: the day's name (and date, and an "edited" tag)
    const label = document.createElement('span');
    label.className = 'wlabel';
    label.innerHTML = '';
    const name = document.createElement('b');
    name.textContent = weekMode === 'WEEK' ? `${SHORT_DAYS[weekday]} ${day.getDate()}` : DAY_NAMES[weekday];
    label.append(name);
    if (plan && plan.edited) {
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = 'edited';
      label.append(tag);
    }

    // Middle: the time track
    const track = document.createElement('div');
    track.className = 'wtrack';
    const planLine = document.createElement('div');
    planLine.className = 'wplan';
    if (plan) {
      bar(planLine, day, plan.shiftStart, plan.shiftEnd, 'shift', null, `${plan.spec.shiftStart}–${plan.spec.shiftEnd}`, 'Planned shift');
      for (const it of plan.items) {
        const n = it.kind === 'BREAK' ? `Break ${it.n}` : 'Lunch';
        bar(planLine, day, it.start, it.end, 'item', it.kind === 'BREAK' ? 'break' : 'lunch', '', `${n} ${formatTime(it.start)}`);
      }
    } else {
      const off = document.createElement('span');
      off.className = 'dayoff';
      off.textContent = 'Day off';
      planLine.append(off);
    }
    track.append(planLine);
    if (weekMode === 'WEEK') {
      const actLine = document.createElement('div');
      actLine.className = 'wactual';
      for (const p of actualFor(day, now).filter((x) => SHOWN_IN_SCHEDULE(x.status))) {
        const lbl = STATUSES.find((s) => s.value === p.status)?.label ?? p.status;
        const len = p.status === 'FOCUS' ? ` · ${formatDuration(p.end - p.start)}` : '';
        bar(actLine, day, p.start, p.end, 'act', colourOf(p.status), '', `${lbl} ${formatTime(p.start)}–${p.open ? 'now' : formatTime(p.end)}${len}`);
      }
      track.append(actLine);
      if (sameDay(day, now)) {
        const nowMark = document.createElement('div');
        nowMark.className = 'wnow';
        nowMark.style.left = `${pct(now, day)}%`;
        track.append(nowMark);
      }
    }

    // Right: Focus total (week) or planned hours (routine)
    const right = document.createElement('span');
    right.className = 'wright';
    if (weekMode === 'WEEK') {
      const f = focusOn(day, now);
      right.textContent = f.ms > 0 ? `${formatDuration(f.ms)} · ${f.sessions}` : '—';
      right.title = `${formatDuration(f.ms)} of Focus, ${f.sessions} whole session(s)`;
    } else {
      right.textContent = plan ? formatDuration(plan.shiftEnd - plan.shiftStart) : '—';
    }

    row.append(label, track, right);
    row.addEventListener('click', () => {
      selected = weekMode === 'WEEK' ? day : weekday;
      renderWeek();
      openEditor();
    });
    table.append(row);
  }
}

// ---- 2. The editor ---------------------------------------------------------
// Built only when you pick a day (never redrawn by the 1-second timer, so it
// doesn't wipe what you are typing).
const editor = () => document.getElementById('week-editor');

function timeInput(id, value) {
  const input = document.createElement('input');
  input.type = 'time';
  input.id = id;
  input.value = value ?? '';
  return input;
}
function field(labelText, input) {
  const wrap = document.createElement('label');
  wrap.className = 'field';
  const span = document.createElement('span');
  span.textContent = labelText;
  wrap.append(span, input);
  return wrap;
}

function openEditor() {
  const box = editor();
  box.innerHTML = '';
  if (selected === null) {
    box.innerHTML = '<p class="muted">Click a day to edit it.</p>';
    return;
  }
  const weekday = weekMode === 'WEEK' ? selected.getDay() : selected;
  const spec = weekMode === 'WEEK' ? daySpec(selected).spec : routineOn(new Date()).week[weekday];
  const edited = weekMode === 'WEEK' && daySpec(selected).edited;
  const breaks = spec ? spec.planned.filter((p) => p.kind === 'BREAK').map((p) => p.at).sort() : [];
  const lunch = spec ? spec.planned.find((p) => p.kind === 'LUNCH')?.at : null;

  const title = document.createElement('h2');
  title.textContent = weekMode === 'WEEK'
    ? selected.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : `Every ${DAY_NAMES[weekday]}`;
  box.append(title);
  if (edited) {
    const note = document.createElement('p');
    note.className = 'muted small';
    note.textContent = 'This date has its own schedule (not your routine).';
    box.append(note);
  }

  const work = document.createElement('input');
  work.type = 'checkbox';
  work.id = 'ed-work';
  work.checked = !!spec;
  const workLabel = document.createElement('label');
  workLabel.className = 'field check-field';
  workLabel.append(work, document.createTextNode(' Work day'));
  box.append(workLabel);

  const times = document.createElement('div');
  times.id = 'ed-times';
  times.append(
    field('Shift start', timeInput('ed-start', spec?.shiftStart ?? '06:00')),
    field('Shift end', timeInput('ed-end', spec?.shiftEnd ?? '15:00')),
    field('Break 1 (15 min)', timeInput('ed-b1', breaks[0] ?? '08:30')),
    field('Lunch (60 min)', timeInput('ed-lunch', lunch ?? '11:00')),
    field('Break 2 (15 min)', timeInput('ed-b2', breaks[1] ?? '13:30')),
  );
  box.append(times);
  const syncTimes = () => { times.hidden = !work.checked; };
  work.addEventListener('change', syncTimes);
  syncTimes();

  const message = document.createElement('p');
  message.id = 'ed-message';
  message.className = 'small';
  box.append(message);

  const buttons = document.createElement('div');
  buttons.className = 'ed-buttons';
  const addButton = (id, text, onClick) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.id = id;
    b.textContent = text;
    b.addEventListener('click', onClick);
    buttons.append(b);
  };
  if (weekMode === 'WEEK') addButton('ed-save-date', 'Save for this date only', () => saveEdit('DATE'));
  addButton('ed-save-routine', `Save for every ${DAY_NAMES[weekday]}`, () => saveEdit('ROUTINE'));
  if (edited) addButton('ed-reset-date', 'Use my routine again', () => {
    delete overrides[ymd(selected)];
    afterSave('This date follows your routine again.');
  });
  box.append(buttons);
}

// Read the form. Returns { spec } or { error }.
function readEditor() {
  const v = (id) => document.getElementById(id).value;
  if (!document.getElementById('ed-work').checked) return { spec: null };
  const start = v('ed-start');
  const end = v('ed-end');
  const items = [
    { kind: 'BREAK', at: v('ed-b1'), minutes: 15 },
    { kind: 'LUNCH', at: v('ed-lunch'), minutes: 60 },
    { kind: 'BREAK', at: v('ed-b2'), minutes: 15 },
  ];
  if (!start || !end || items.some((i) => !i.at)) return { error: 'Please fill in every time.' };
  if (end <= start) return { error: 'The shift must end after it starts.' };
  const mins = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
  for (const i of items) {
    if (mins(i.at) < mins(start) || mins(i.at) + i.minutes > mins(end)) {
      return { error: `${i.kind === 'BREAK' ? 'Each break' : 'Lunch'} must fit inside the shift.` };
    }
  }
  const sorted = [...items].sort((a, b) => a.at.localeCompare(b.at));
  for (let k = 1; k < sorted.length; k++) {
    if (mins(sorted[k].at) < mins(sorted[k - 1].at) + sorted[k - 1].minutes) return { error: 'Breaks and lunch must not overlap.' };
  }
  return { spec: { shiftStart: start, shiftEnd: end, planned: items } };
}

function saveEdit(where) {
  const { spec, error } = readEditor();
  const message = document.getElementById('ed-message');
  if (error) {
    message.textContent = error;
    message.className = 'small warn';
    return;
  }
  if (where === 'DATE') {
    overrides[ymd(selected)] = spec;
    afterSave('Saved for this date only.');
    return;
  }
  // Routine: a new version starting today (or update today's version).
  const weekday = weekMode === 'WEEK' ? selected.getDay() : selected;
  const today = ymd(new Date());
  const latest = routines[routines.length - 1];
  if (latest.from !== today) routines.push({ from: today, week: latest.week.map((d) => (d ? structuredClone(d) : null)) });
  routines[routines.length - 1].week[weekday] = spec;
  afterSave(`Saved for every ${DAY_NAMES[weekday]}, from today on.`);
}

function afterSave(text) {
  save(); // renderer.js
  renderWeek();
  openEditor();
  const message = document.getElementById('ed-message');
  message.textContent = `✓ ${text}`;
  message.className = 'small ok';
  render();
}

// ---- 3. Buttons ------------------------------------------------------------
function showScreen(which) {
  currentScreen = which;
  document.getElementById('today').hidden = which !== 'TODAY';
  document.getElementById('schedule').hidden = which !== 'SCHEDULE';
  document.getElementById('screen-today').classList.toggle('active', which === 'TODAY');
  document.getElementById('screen-schedule').classList.toggle('active', which === 'SCHEDULE');
  render();
  if (which === 'SCHEDULE') openEditor();
}
document.getElementById('screen-today').addEventListener('click', () => showScreen('TODAY'));
document.getElementById('screen-schedule').addEventListener('click', () => showScreen('SCHEDULE'));
document.getElementById('mode-week').addEventListener('click', () => { weekMode = 'WEEK'; selected = null; renderWeek(); openEditor(); });
document.getElementById('mode-routine').addEventListener('click', () => { weekMode = 'ROUTINE'; selected = null; renderWeek(); openEditor(); });
document.getElementById('week-prev').addEventListener('click', () => { weekStart = addDays(weekStart, -7); renderWeek(); });
document.getElementById('week-next').addEventListener('click', () => { weekStart = addDays(weekStart, 7); renderWeek(); });
document.getElementById('week-today').addEventListener('click', () => { weekStart = mondayOf(new Date()); renderWeek(); });
