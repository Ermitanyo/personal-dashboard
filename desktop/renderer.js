// renderer.js — the code that runs inside the window (the "renderer").
// Step 2:  Clock In / Clock Out.
// Step 2b: the state is saved (through preload.js -> main.js) and loaded again.
// Step 3:  status selector.
// Step 4:  Offline / Online. The shift is stored as a TIMELINE of status pieces.

// ---- 1. The data ("state") -------------------------------------------------
// Work status (see docs/STATUS_STATE_MODEL.md):
//   'NOT_CLOCKED_IN' | 'CLOCKED_IN' | 'CLOCKED_OUT'
let workStatus = 'NOT_CLOCKED_IN';
let clockedInAt = null; // Date, or null
let clockedOutAt = null; // Date, or null

// NEW (Step 4): the shift's timeline. Each piece is a FACT:
//   { status: 'ONLINE' | 'AVAILABLE' | 'BREAK' | 'LUNCH', startedAt: Date, endedAt: Date | null }
// The piece with endedAt === null is what you are doing right now.
// Example: Online 09:00–09:20, Available 09:20–10:30, Break 10:30–(now)
let timeline = [];

// ---- 2. The statuses you can pick while clocked in -------------------------
// NEW (Step 4): one list describes every status: its label and colour name.
// The colour names match the CSS variables in index.html (--online, --work...).
const STATUSES = [
  { value: 'ONLINE', label: 'Online', colour: 'online', hint: 'On shift, getting your tools ready' },
  { value: 'AVAILABLE', label: 'Available', colour: 'work', hint: 'Ready to take work' },
  { value: 'BREAK', label: 'Break', colour: 'break', hint: 'Corporate break' },
  { value: 'LUNCH', label: 'Lunch', colour: 'lunch', hint: 'Lunch' },
];
const statusInfo = (value) => STATUSES.find((s) => s.value === value);

// ---- 3. Find the parts of the page we will change -------------------------
const statusText = document.getElementById('status-text');
const detailText = document.getElementById('detail-text');
const clockButton = document.getElementById('clock-button');
const statusPill = document.getElementById('status-pill');
const statusPillText = document.getElementById('status-pill-text');
const statusMenu = document.getElementById('status-menu');

// ---- 4. Small helpers ------------------------------------------------------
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

// The piece of the timeline happening right now, or undefined.
function currentPiece() {
  return timeline.find((p) => p.endedAt === null);
}

// ---- 5. Changing status ------------------------------------------------------
// The ONLY function that changes the timeline while clocked in.
// Rules:
//   - Only while clocked in.
//   - Exactly one open piece at a time (pieces never overlap).
//   - The new piece starts at the exact moment the old one ends (no gaps).
function setStatus(newStatus) {
  if (workStatus !== 'CLOCKED_IN') return; // rule: clock in first
  const open = currentPiece();
  if (open && open.status === newStatus) return; // nothing to change

  const now = new Date();
  if (open) open.endedAt = now;
  timeline.push({ status: newStatus, startedAt: now, endedAt: null });

  save();
  render();
}

// ---- 6. Draw the screen from the state -------------------------------------
// Rule: clicks change the STATE, then render() redraws everything from it.
function render() {
  // "Clocked out" means you finished work TODAY. On a new day, start fresh.
  if (workStatus === 'CLOCKED_OUT' && !isToday(clockedOutAt)) {
    workStatus = 'NOT_CLOCKED_IN';
  }

  if (workStatus === 'CLOCKED_IN') {
    const piece = currentPiece();
    const info = statusInfo(piece.status);
    statusText.textContent = info.label;
    detailText.textContent = `${info.hint} · since ${formatTime(piece.startedAt)} · clocked in at ${formatTime(clockedInAt)}`;
    clockButton.textContent = 'Clock Out';
    document.body.dataset.status = piece.status; // colours the page (see index.html)
  } else {
    // NEW (Step 4): not clocked in = Offline.
    statusText.textContent = 'Offline';
    if (workStatus === 'CLOCKED_OUT') {
      const length = clockedOutAt - clockedInAt;
      detailText.textContent = `Clocked out · ${formatTime(clockedInAt)} – ${formatTime(clockedOutAt)} · shift length ${formatDuration(length)}`;
    } else {
      detailText.textContent = 'Not clocked in. Clock In to go Online.';
    }
    clockButton.textContent = 'Clock In';
    document.body.dataset.status = 'OFFLINE';
  }

  renderStatusPicker();
}

// Draw the pill and its menu.
function renderStatusPicker() {
  const clockedIn = workStatus === 'CLOCKED_IN';
  const current = clockedIn ? currentPiece().status : null;
  statusPill.disabled = !clockedIn;
  statusPill.title = clockedIn ? 'Change your status' : 'Clock In to go Online';
  statusPillText.textContent = clockedIn ? statusInfo(current).label : 'Offline';
  if (!clockedIn) closeMenu();

  // Rebuild the menu: each option has its colour dot, and ✓ marks the current one.
  statusMenu.innerHTML = '';
  for (const s of STATUSES) {
    const item = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.status = s.value;
    btn.title = s.hint;
    const dot = document.createElement('span');
    dot.className = 'dot';
    dot.style.background = `var(--${s.colour})`;
    const text = document.createElement('span');
    text.textContent = s.label;
    btn.append(dot, text);
    if (s.value === current) {
      const check = document.createElement('span');
      check.className = 'check';
      check.textContent = '✓';
      btn.append(check);
    }
    btn.addEventListener('click', () => {
      closeMenu();
      setStatus(s.value);
    });
    item.append(btn);
    statusMenu.append(item);
  }
}

// ---- 7. Opening and closing the menu ---------------------------------------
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

// ---- 8. Saving and loading -------------------------------------------------
// Dates are saved as text (ISO format, in UTC) and turned back into Dates.
const toText = (date) => (date ? date.toISOString() : null);
const toDate = (text) => (text ? new Date(text) : null);

function save() {
  window.lifeos.saveState({
    version: 2, // NEW (Step 4): lets future versions know which format this file uses
    workStatus,
    clockedInAt: toText(clockedInAt),
    clockedOutAt: toText(clockedOutAt),
    timeline: timeline.map((p) => ({ status: p.status, startedAt: toText(p.startedAt), endedAt: toText(p.endedAt) })),
  });
}

async function load() {
  const saved = await window.lifeos.loadState(); // null on the very first run
  if (!saved) return;
  workStatus = saved.workStatus;
  clockedInAt = toDate(saved.clockedInAt);
  clockedOutAt = toDate(saved.clockedOutAt);

  if (saved.timeline) {
    timeline = saved.timeline.map((p) => ({ status: p.status, startedAt: toDate(p.startedAt), endedAt: toDate(p.endedAt) }));
  } else {
    timeline = upgradeOldFile(saved);
  }
}

// NEW (Step 4): files saved by Steps 2b–3 have no timeline. Rebuild one from
// what they do have, so nothing you recorded is lost.
//   Step 2b files: only clock-in/out times  -> one Online piece.
//   Step 3 files:  a list of breaks          -> Available between the breaks.
function upgradeOldFile(saved) {
  if (!clockedInAt) return [];
  const end = clockedOutAt; // null while still clocked in
  const breaks = (saved.breaks ?? [])
    .map((b) => ({ status: b.kind, startedAt: toDate(b.startedAt), endedAt: toDate(b.endedAt) }))
    .sort((a, b) => a.startedAt - b.startedAt);
  if (breaks.length === 0) return [{ status: 'ONLINE', startedAt: clockedInAt, endedAt: end }];

  const pieces = [];
  let cursor = clockedInAt;
  for (const b of breaks) {
    if (b.startedAt > cursor) pieces.push({ status: 'AVAILABLE', startedAt: cursor, endedAt: b.startedAt });
    pieces.push(b);
    cursor = b.endedAt;
    if (cursor === null) break; // break still open
  }
  if (cursor !== null && (end === null || cursor < end)) pieces.push({ status: 'AVAILABLE', startedAt: cursor, endedAt: end });
  return pieces;
}

// ---- 9. Clock In / Clock Out button ----------------------------------------
clockButton.addEventListener('click', () => {
  const now = new Date();
  if (workStatus === 'CLOCKED_IN') {
    // Clock Out: close whatever is open, go Offline.
    const open = currentPiece();
    if (open) open.endedAt = now;
    clockedOutAt = now;
    workStatus = 'CLOCKED_OUT';
  } else {
    // Clock In: a new shift starts as Online (getting your tools ready).
    clockedInAt = now;
    clockedOutAt = null;
    timeline = [{ status: 'ONLINE', startedAt: now, endedAt: null }];
    workStatus = 'CLOCKED_IN';
  }
  save();
  render();
});

// ---- 10. When the app opens: load saved data, then draw the screen ---------
load().then(render);
