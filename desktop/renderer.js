// renderer.js — the code that runs inside the window (the "renderer").
// Step 2:  Clock In / Clock Out.
// Step 2b: the state is saved (through preload.js -> main.js) and loaded again.
// Step 3:  status selector — Available / Break / Lunch while clocked in.

// ---- 1. The data ("state") -------------------------------------------------
// Work status (see docs/STATUS_STATE_MODEL.md):
//   'NOT_CLOCKED_IN' | 'CLOCKED_IN' | 'CLOCKED_OUT'
let workStatus = 'NOT_CLOCKED_IN';
let clockedInAt = null; // Date, or null
let clockedOutAt = null; // Date, or null

// NEW (Step 3): breaks taken during the current shift, stored as FACTS:
//   { kind: 'BREAK' | 'LUNCH', startedAt: Date, endedAt: Date | null }
// endedAt === null means "this break is happening right now".
// We never store "status = Break". The status is worked out from these facts.
let breaks = [];

// ---- 2. Find the parts of the page we will change -------------------------
const statusText = document.getElementById('status-text');
const detailText = document.getElementById('detail-text');
const clockButton = document.getElementById('clock-button');
const statusPill = document.getElementById('status-pill'); // NEW
const statusPillText = document.getElementById('status-pill-text'); // NEW
const statusMenu = document.getElementById('status-menu'); // NEW

// ---- 3. Small helpers ------------------------------------------------------
function formatTime(date) {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function isToday(date) {
  return date.toDateString() === new Date().toDateString();
}

function formatDuration(ms) {
  const totalMinutes = Math.floor(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

// NEW (Step 3): the break happening right now, or undefined.
function currentBreak() {
  return breaks.find((b) => b.endedAt === null);
}

// NEW (Step 3): work out the activity from the facts.
// Only meaningful while clocked in.
//   'AVAILABLE' | 'BREAK' | 'LUNCH'
function currentActivity() {
  const b = currentBreak();
  return b ? b.kind : 'AVAILABLE';
}

// NEW (Step 3): the choices in the status menu.
const ACTIVITIES = [
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'BREAK', label: 'Break' },
  { value: 'LUNCH', label: 'Lunch' },
];
const labelOf = (value) => ACTIVITIES.find((a) => a.value === value).label;

// ---- 4. Changing the activity (NEW in Step 3) -------------------------------
// This is the ONLY function that starts or ends breaks, so the rules live in
// one place:
//   - Only while clocked in.
//   - At most one break open at a time (never overlapping).
//   - Switching Break -> Lunch ends the break and starts lunch at the same moment.
function setActivity(newActivity) {
  if (workStatus !== 'CLOCKED_IN') return; // rule: clock in first
  if (newActivity === currentActivity()) return; // nothing to change

  const now = new Date();
  const open = currentBreak();
  if (open) open.endedAt = now; // end whatever break is running

  if (newActivity === 'BREAK' || newActivity === 'LUNCH') {
    breaks.push({ kind: newActivity, startedAt: now, endedAt: null });
  }
  // newActivity === 'AVAILABLE': ending the break (above) is all we need.

  save();
  render();
}

// ---- 5. Draw the screen from the state -------------------------------------
// Rule: clicks change the STATE, then render() redraws everything from it.
function render() {
  // "Clocked out" means you finished work TODAY. On a new day, start fresh.
  if (workStatus === 'CLOCKED_OUT' && !isToday(clockedOutAt)) {
    workStatus = 'NOT_CLOCKED_IN';
  }

  if (workStatus === 'NOT_CLOCKED_IN') {
    statusText.textContent = 'Not clocked in';
    detailText.textContent = 'Clock In to start your work day.';
    clockButton.textContent = 'Clock In';
    document.body.dataset.status = 'PERSONAL';
  } else if (workStatus === 'CLOCKED_IN') {
    const activity = currentActivity();
    const b = currentBreak();
    statusText.textContent = labelOf(activity);
    detailText.textContent = b
      ? `Since ${formatTime(b.startedAt)} · clocked in at ${formatTime(clockedInAt)}`
      : `Clocked in since ${formatTime(clockedInAt)}`;
    clockButton.textContent = 'Clock Out';
    document.body.dataset.status = activity; // colours the page (see index.html)
  } else if (workStatus === 'CLOCKED_OUT') {
    statusText.textContent = 'Clocked out';
    const worked = clockedOutAt - clockedInAt;
    detailText.textContent = `${formatTime(clockedInAt)} – ${formatTime(clockedOutAt)} · shift length ${formatDuration(worked)}`;
    clockButton.textContent = 'Clock In';
    document.body.dataset.status = 'PERSONAL';
  }

  renderStatusPicker(); // NEW
}

// NEW (Step 3): draw the pill and its menu.
function renderStatusPicker() {
  const clockedIn = workStatus === 'CLOCKED_IN';
  statusPill.disabled = !clockedIn;
  statusPill.title = clockedIn ? 'Change your status' : 'Clock In first';
  statusPillText.textContent = clockedIn ? labelOf(currentActivity()) : 'Not clocked in';
  if (!clockedIn) closeMenu();

  // Rebuild the menu's options. Each option shows its own colour dot,
  // and a ✓ next to the current status.
  statusMenu.innerHTML = '';
  for (const a of ACTIVITIES) {
    const item = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.activity = a.value;
    const dot = document.createElement('span');
    dot.className = 'dot';
    dot.style.background = `var(--${a.value === 'AVAILABLE' ? 'work' : a.value.toLowerCase()})`;
    const text = document.createElement('span');
    text.textContent = a.label;
    btn.append(dot, text);
    if (clockedIn && a.value === currentActivity()) {
      const check = document.createElement('span');
      check.className = 'check';
      check.textContent = '✓';
      btn.append(check);
    }
    btn.addEventListener('click', () => {
      closeMenu();
      setActivity(a.value);
    });
    item.append(btn);
    statusMenu.append(item);
  }
}

// ---- 6. Opening and closing the menu (NEW in Step 3) ------------------------
function openMenu() {
  statusMenu.hidden = false;
  statusPill.setAttribute('aria-expanded', 'true');
}
function closeMenu() {
  statusMenu.hidden = true;
  statusPill.setAttribute('aria-expanded', 'false');
}
statusPill.addEventListener('click', (event) => {
  event.stopPropagation(); // don't let the "click anywhere closes it" rule below fire
  if (statusMenu.hidden) openMenu();
  else closeMenu();
});
document.addEventListener('click', closeMenu); // click anywhere else closes it
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeMenu();
});

// ---- 7. Saving and loading -------------------------------------------------
// Dates are saved as text (ISO format, in UTC) and turned back into Dates
// when loading.
const toText = (date) => (date ? date.toISOString() : null);
const toDate = (text) => (text ? new Date(text) : null);

function save() {
  window.lifeos.saveState({
    workStatus,
    clockedInAt: toText(clockedInAt),
    clockedOutAt: toText(clockedOutAt),
    breaks: breaks.map((b) => ({ kind: b.kind, startedAt: toText(b.startedAt), endedAt: toText(b.endedAt) })), // NEW
  });
}

async function load() {
  const saved = await window.lifeos.loadState(); // null on the very first run
  if (saved) {
    workStatus = saved.workStatus;
    clockedInAt = toDate(saved.clockedInAt);
    clockedOutAt = toDate(saved.clockedOutAt);
    // NEW: files saved before Step 3 have no "breaks", so default to [].
    breaks = (saved.breaks ?? []).map((b) => ({ kind: b.kind, startedAt: toDate(b.startedAt), endedAt: toDate(b.endedAt) }));
  }
}

// ---- 8. Clock In / Clock Out button ----------------------------------------
clockButton.addEventListener('click', () => {
  if (workStatus === 'CLOCKED_IN') {
    clockedOutAt = new Date();
    const open = currentBreak();
    if (open) open.endedAt = clockedOutAt; // NEW: never leave a break open after Clock Out
    workStatus = 'CLOCKED_OUT';
  } else {
    // A new shift starts: fresh clock-in time and an empty break list.
    clockedInAt = new Date();
    clockedOutAt = null;
    breaks = []; // NEW
    workStatus = 'CLOCKED_IN';
  }
  save();
  render();
});

// ---- 9. When the app opens: load saved data, then draw the screen ----------
load().then(render);
