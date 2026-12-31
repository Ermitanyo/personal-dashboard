// renderer.js — the code that runs inside the window (the "renderer").
// Step 2:  Clock In / Clock Out.
// Step 2b: the state is saved (through preload.js -> main.js) and loaded again.
// Step 3:  status selector.
// Step 4:  Offline / Online. The shift is stored as a TIMELINE of status pieces.
// Step 5:  Focus and Reset sessions with a countdown timer.

// ---- 1. The data ("state") -------------------------------------------------
// Work status (see docs/STATUS_STATE_MODEL.md):
//   'NOT_CLOCKED_IN' | 'CLOCKED_IN' | 'CLOCKED_OUT'
let workStatus = 'NOT_CLOCKED_IN';
let clockedInAt = null; // Date, or null
let clockedOutAt = null; // Date, or null

// The shift's timeline. Each piece is a FACT:
//   { status, startedAt: Date, endedAt: Date | null, plannedMs?: number }
// The piece with endedAt === null is what you are doing right now.
// NEW (Step 5): Focus and Reset pieces also have plannedMs (their planned length).
let timeline = [];

// NEW (Step 5): your session lengths, in minutes. Starting values only;
// change them on screen. (Not presented as any particular study method.)
let settings = { focusMinutes: 45, resetMinutes: 10 };

// ---- 2. The statuses you can pick while clocked in -------------------------
// One list describes every status. "colour" matches a CSS variable in index.html.
// NEW (Step 5): FOCUS and RESET. "gapBefore" draws a divider line in the menu.
const STATUSES = [
  { value: 'ONLINE', label: 'Online', colour: 'online', hint: 'On shift, getting your tools ready' },
  { value: 'AVAILABLE', label: 'Available', colour: 'work', hint: 'Ready to take work' },
  { value: 'FOCUS', label: 'Focus', colour: 'focus', hint: 'Concentrated work session' },
  { value: 'RESET', label: 'Reset', colour: 'reset', hint: 'Short rest before the next Focus' },
  { value: 'BREAK', label: 'Break', colour: 'break', hint: 'Corporate break', gapBefore: true },
  { value: 'LUNCH', label: 'Lunch', colour: 'lunch', hint: 'Lunch' },
];
const statusInfo = (value) => STATUSES.find((s) => s.value === value);
const isSession = (status) => status === 'FOCUS' || status === 'RESET'; // NEW

// ---- 3. Find the parts of the page we will change -------------------------
const statusText = document.getElementById('status-text');
const timerText = document.getElementById('timer-text'); // NEW
const detailText = document.getElementById('detail-text');
const clockButton = document.getElementById('clock-button');
const statusPill = document.getElementById('status-pill');
const statusPillText = document.getElementById('status-pill-text');
const statusMenu = document.getElementById('status-menu');
const focusInput = document.getElementById('focus-minutes'); // NEW
const resetInput = document.getElementById('reset-minutes'); // NEW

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

// NEW (Step 5): countdown text, e.g. 44:59. Rounds UP so it never shows 00:00
// while there is still time left.
function formatCountdown(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// The piece of the timeline happening right now, or undefined.
function currentPiece() {
  return timeline.find((p) => p.endedAt === null);
}

// NEW (Step 5): when a Focus/Reset piece is planned to end.
function plannedEnd(piece) {
  return new Date(piece.startedAt.getTime() + piece.plannedMs);
}

// NEW (Step 5): planned length for a new session, from your settings.
function plannedMsFor(status) {
  return (status === 'FOCUS' ? settings.focusMinutes : settings.resetMinutes) * 60000;
}

// ---- 5. Changing status ------------------------------------------------------
// The ONLY function that adds pieces to the timeline while clocked in.
// Rules:
//   - Only while clocked in.
//   - Exactly one open piece at a time (pieces never overlap).
//   - The new piece starts at the exact moment the old one ends (no gaps).
// `at` defaults to now; the timer passes the exact planned end instead (Step 5).
function switchTo(newStatus, at = new Date()) {
  const open = currentPiece();
  if (open) open.endedAt = at;
  const piece = { status: newStatus, startedAt: at, endedAt: null };
  if (isSession(newStatus)) piece.plannedMs = plannedMsFor(newStatus); // NEW
  timeline.push(piece);
}

// What happens when you pick a status from the menu.
function setStatus(newStatus) {
  if (workStatus !== 'CLOCKED_IN') return; // rule: clock in first
  const open = currentPiece();
  if (open && open.status === newStatus) return; // nothing to change
  switchTo(newStatus);
  save();
  render();
}

// ---- 6. The timer (NEW in Step 5) ------------------------------------------
// Runs once a second (and once when the app opens). If a session's time is up:
//   Focus ends -> Reset starts at the exact moment Focus ended.
//   Reset ends -> Available.
// It loops, so if the app was closed for a while it catches up correctly:
// e.g. Focus 09:00–09:45, Reset 09:45–09:55, Available from 09:55.
function checkSessionTimers() {
  if (workStatus !== 'CLOCKED_IN') return;
  const now = new Date();
  let changed = false;
  let open = currentPiece();
  while (open && isSession(open.status) && plannedEnd(open) <= now) {
    const end = plannedEnd(open);
    switchTo(open.status === 'FOCUS' ? 'RESET' : 'AVAILABLE', end);
    changed = true;
    open = currentPiece();
  }
  if (changed) save();
}

setInterval(() => {
  checkSessionTimers();
  render();
}, 1000);

// ---- 7. Draw the screen from the state -------------------------------------
// Rule: clicks change the STATE, then render() redraws everything from it.
function render() {
  // "Clocked out" means you finished work TODAY. On a new day, start fresh.
  if (workStatus === 'CLOCKED_OUT' && !isToday(clockedOutAt)) {
    workStatus = 'NOT_CLOCKED_IN';
  }

  timerText.hidden = true; // NEW: only shown during a session

  if (workStatus === 'CLOCKED_IN') {
    const piece = currentPiece();
    const info = statusInfo(piece.status);
    statusText.textContent = info.label;
    if (isSession(piece.status)) {
      // NEW (Step 5): countdown and what comes next.
      const left = plannedEnd(piece) - new Date();
      timerText.textContent = formatCountdown(left);
      timerText.hidden = false;
      const next = piece.status === 'FOCUS' ? 'then Reset' : 'then Available';
      detailText.textContent = `Ends at ${formatTime(plannedEnd(piece))} · ${next}`;
    } else {
      detailText.textContent = `${info.hint} · since ${formatTime(piece.startedAt)} · clocked in at ${formatTime(clockedInAt)}`;
    }
    clockButton.textContent = 'Clock Out';
    document.body.dataset.status = piece.status; // colours the page (see index.html)
  } else {
    // Not clocked in = Offline.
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
  const piece = clockedIn ? currentPiece() : null;
  const current = piece ? piece.status : null;
  statusPill.disabled = !clockedIn;
  statusPill.title = clockedIn ? 'Change your status' : 'Clock In to go Online';
  let pillLabel = clockedIn ? statusInfo(current).label : 'Offline';
  if (piece && isSession(current)) pillLabel += ` · ${formatCountdown(plannedEnd(piece) - new Date())}`; // NEW
  statusPillText.textContent = pillLabel;
  if (!clockedIn) closeMenu();

  // Only rebuild the menu when it is closed. The timer redraws every second,
  // and rebuilding an open menu would swallow your click.
  if (!statusMenu.hidden) return;

  statusMenu.innerHTML = '';
  for (const s of STATUSES) {
    if (s.gapBefore) {
      const divider = document.createElement('li');
      divider.className = 'divider';
      statusMenu.append(divider);
    }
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

// ---- 8. Opening and closing the menu ---------------------------------------
function openMenu() {
  renderStatusPicker(); // make sure the ✓ is up to date before showing it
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

// ---- 9. Session length inputs (NEW in Step 5) ------------------------------
// Whole minutes between 1 and 240. Changes apply to the NEXT session;
// a running session keeps the length it started with.
function readMinutes(input, fallback) {
  const n = Math.round(Number(input.value));
  return Number.isFinite(n) && n >= 1 && n <= 240 ? n : fallback;
}
function onSettingsChange() {
  settings = {
    focusMinutes: readMinutes(focusInput, settings.focusMinutes),
    resetMinutes: readMinutes(resetInput, settings.resetMinutes),
  };
  focusInput.value = settings.focusMinutes; // show the corrected value if it was out of range
  resetInput.value = settings.resetMinutes;
  save();
}
focusInput.addEventListener('change', onSettingsChange);
resetInput.addEventListener('change', onSettingsChange);

// ---- 10. Saving and loading ------------------------------------------------
// Dates are saved as text (ISO format, in UTC) and turned back into Dates.
const toText = (date) => (date ? date.toISOString() : null);
const toDate = (text) => (text ? new Date(text) : null);

function pieceToText(p) {
  const out = { status: p.status, startedAt: toText(p.startedAt), endedAt: toText(p.endedAt) };
  if (p.plannedMs) out.plannedMs = p.plannedMs;
  return out;
}
function pieceFromText(p) {
  const out = { status: p.status, startedAt: toDate(p.startedAt), endedAt: toDate(p.endedAt) };
  if (p.plannedMs) out.plannedMs = p.plannedMs;
  return out;
}

function save() {
  window.lifeos.saveState({
    version: 2,
    workStatus,
    clockedInAt: toText(clockedInAt),
    clockedOutAt: toText(clockedOutAt),
    timeline: timeline.map(pieceToText),
    settings, // NEW (Step 5)
  });
}

async function load() {
  const saved = await window.lifeos.loadState(); // null on the very first run
  if (!saved) return;
  workStatus = saved.workStatus;
  clockedInAt = toDate(saved.clockedInAt);
  clockedOutAt = toDate(saved.clockedOutAt);
  timeline = saved.timeline ? saved.timeline.map(pieceFromText) : upgradeOldFile(saved);
  if (saved.settings) settings = { ...settings, ...saved.settings }; // NEW
}

// Files saved by Steps 2b–3 have no timeline. Rebuild one from what they do
// have, so nothing you recorded is lost.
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

// ---- 11. Clock In / Clock Out button ---------------------------------------
clockButton.addEventListener('click', () => {
  const now = new Date();
  if (workStatus === 'CLOCKED_IN') {
    // Clock Out: close whatever is open (including a running session), go Offline.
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

// ---- 12. When the app opens: load, catch up on timers, draw ----------------
load().then(() => {
  focusInput.value = settings.focusMinutes;
  resetInput.value = settings.resetMinutes;
  checkSessionTimers();
  render();
});
