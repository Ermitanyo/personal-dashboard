// renderer.js — the code that runs inside the window (the "renderer").
// Step 2:  Clock In / Clock Out.
// Step 2b: the state is saved (through preload.js -> main.js) and loaded again.
// Step 3:  status selector.
// Step 4:  Offline / Online. The shift is stored as a TIMELINE of status pieces.
// Step 5 (redone, DEC-013): choosing Available starts a fixed Focus -> Reset
//          loop: Focus 50 min, Reset 10 min, repeat. No editable lengths.
// Step 5c (DEC-014): Offline is a wrap-up status you pick while clocked in
//          (closing tabs, tidying the desk). Clock Out only works from Offline.

// ---- 1. The data ("state") -------------------------------------------------
// Work status (see docs/STATUS_STATE_MODEL.md):
//   'NOT_CLOCKED_IN' | 'CLOCKED_IN' | 'CLOCKED_OUT'
let workStatus = 'NOT_CLOCKED_IN';
let clockedInAt = null; // Date, or null
let clockedOutAt = null; // Date, or null

// The shift's timeline. Each piece is a FACT:
//   { status, startedAt: Date, endedAt: Date | null, plannedMs?: number }
// The piece with endedAt === null is what you are doing right now.
// Focus and Reset pieces also have plannedMs (their planned length).
let timeline = [];

// ---- 2. Fixed session lengths (DEC-013) ------------------------------------
const FOCUS_MS = 50 * 60 * 1000; // 50 minutes
const RESET_MS = 10 * 60 * 1000; // 10 minutes  -> one cycle = 1 hour

// If the app notices a session ended more than this long ago (app was closed
// or the PC was asleep), it does NOT keep looping on paper. See checkSessionTimers().
const LATE_LIMIT_MS = 60 * 1000;

// ---- 3. The statuses -------------------------------------------------------
// "inMenu": can you pick it from the menu? Focus and Reset are not picked
// directly: choosing Available starts them.
// "colour" matches a CSS variable in index.html.
const STATUSES = [
  { value: 'ONLINE', label: 'Online', colour: 'online', hint: 'On shift, getting your tools ready', inMenu: true },
  { value: 'AVAILABLE', label: 'Available', colour: 'work', hint: 'Start the Focus / Reset cycle', inMenu: true },
  { value: 'FOCUS', label: 'Focus', colour: 'focus', hint: 'Focus · 50 min', inMenu: false },
  { value: 'RESET', label: 'Reset', colour: 'reset', hint: 'Reset · 10 min', inMenu: false },
  { value: 'BREAK', label: 'Break', colour: 'break', hint: 'Corporate break', inMenu: true, gapBefore: true },
  { value: 'LUNCH', label: 'Lunch', colour: 'lunch', hint: 'Lunch', inMenu: true },
  { value: 'OFFLINE', label: 'Offline', colour: 'offline', hint: 'Wrapping up: closing tabs, tidying the desk', inMenu: true, gapBefore: true },
];
const statusInfo = (value) => STATUSES.find((s) => s.value === value);
const isSession = (status) => status === 'FOCUS' || status === 'RESET';

// ---- 4. Find the parts of the page we will change -------------------------
const statusText = document.getElementById('status-text');
const timerText = document.getElementById('timer-text');
const detailText = document.getElementById('detail-text');
const clockButton = document.getElementById('clock-button');
const statusPill = document.getElementById('status-pill');
const statusPillText = document.getElementById('status-pill-text');
const statusMenu = document.getElementById('status-menu');

// ---- 5. Small helpers ------------------------------------------------------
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

// Countdown text, e.g. 49:59. Rounds UP so it never shows 00:00 while time is left.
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

// When a Focus/Reset piece is planned to end.
function plannedEnd(piece) {
  return new Date(piece.startedAt.getTime() + piece.plannedMs);
}

// ---- 6. Changing status ------------------------------------------------------
// The ONLY function that adds pieces to the timeline while clocked in.
// Rules: one open piece at a time; the new piece starts exactly when the old
// one ends (no gaps, no overlaps). `at` defaults to now; the timer passes the
// exact planned end instead.
function switchTo(newStatus, at = new Date()) {
  const open = currentPiece();
  if (open) open.endedAt = at;
  const piece = { status: newStatus, startedAt: at, endedAt: null };
  if (newStatus === 'FOCUS') piece.plannedMs = FOCUS_MS;
  if (newStatus === 'RESET') piece.plannedMs = RESET_MS;
  timeline.push(piece);
}

// What happens when you pick a status from the menu.
function setStatus(choice) {
  if (workStatus !== 'CLOCKED_IN') return; // rule: clock in first
  const open = currentPiece();

  if (choice === 'AVAILABLE') {
    // Available = the Focus / Reset cycle. If it's already running, do nothing;
    // otherwise start with Focus.
    if (open && isSession(open.status)) return;
    switchTo('FOCUS');
  } else {
    if (open && open.status === choice) return; // nothing to change
    switchTo(choice); // Online / Break / Lunch / Offline: stops the cycle
  }
  save();
  render();
}

// ---- 7. The timer ----------------------------------------------------------
// Runs once a second (and once when the app opens).
//   Focus ends -> Reset starts at that exact moment.
//   Reset ends -> the next Focus starts at that exact moment.
// If the end is noticed LATE (app was closed / PC asleep), the session is
// recorded up to its planned end and you become Online from then. We don't
// invent Focus sessions you may not have done (DEC-013 working rule).
function checkSessionTimers() {
  if (workStatus !== 'CLOCKED_IN') return;
  const now = new Date();
  const open = currentPiece();
  if (!open || !isSession(open.status)) return;
  const end = plannedEnd(open);
  if (end > now) return; // still running

  if (now - end > LATE_LIMIT_MS) {
    switchTo('ONLINE', end);
  } else {
    switchTo(open.status === 'FOCUS' ? 'RESET' : 'FOCUS', end);
  }
  save();
}

setInterval(() => {
  checkSessionTimers();
  render();
}, 1000);

// ---- 8. Draw the screen from the state -------------------------------------
// Rule: clicks change the STATE, then render() redraws everything from it.
function render() {
  // "Clocked out" means you finished work TODAY. On a new day, start fresh.
  if (workStatus === 'CLOCKED_OUT' && !isToday(clockedOutAt)) {
    workStatus = 'NOT_CLOCKED_IN';
  }

  timerText.hidden = true; // only shown during Focus / Reset

  if (workStatus === 'CLOCKED_IN') {
    const piece = currentPiece();
    const info = statusInfo(piece.status);
    statusText.textContent = info.label;
    if (isSession(piece.status)) {
      timerText.textContent = formatCountdown(plannedEnd(piece) - new Date());
      timerText.hidden = false;
      const next = piece.status === 'FOCUS' ? 'then Reset 10 min' : 'then Focus 50 min';
      detailText.textContent = `Ends at ${formatTime(plannedEnd(piece))} · ${next}`;
    } else {
      detailText.textContent = `${info.hint} · since ${formatTime(piece.startedAt)} · clocked in at ${formatTime(clockedInAt)}`;
    }
    if (piece.status === 'OFFLINE') detailText.textContent += ' · Clock Out when your desk is clean';
    clockButton.textContent = 'Clock Out';
    // Rule (DEC-014): wrap up first. Clock Out is only possible from Offline.
    clockButton.disabled = piece.status !== 'OFFLINE';
    clockButton.title = clockButton.disabled ? 'Go Offline first to wrap up, then Clock Out' : 'End your shift';
    document.body.dataset.status = piece.status; // colours the page (see index.html)
  } else {
    // Not clocked in: off shift (no status).
    statusText.textContent = workStatus === 'CLOCKED_OUT' ? 'Clocked out' : 'Not clocked in';
    if (workStatus === 'CLOCKED_OUT') {
      const length = clockedOutAt - clockedInAt;
      detailText.textContent = `Clocked out · ${formatTime(clockedInAt)} – ${formatTime(clockedOutAt)} · shift length ${formatDuration(length)}`;
    } else {
      detailText.textContent = 'Clock In to start your shift as Online.';
    }
    clockButton.textContent = 'Clock In';
    clockButton.disabled = false;
    clockButton.title = 'Start your shift';
    document.body.dataset.status = 'OFF_SHIFT';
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
  let pillLabel = clockedIn ? statusInfo(current).label : 'Off shift';
  if (piece && isSession(current)) pillLabel += ` · ${formatCountdown(plannedEnd(piece) - new Date())}`;
  statusPillText.textContent = pillLabel;
  if (!clockedIn) closeMenu();

  // Only rebuild the menu when it is closed. The timer redraws every second,
  // and rebuilding an open menu would swallow your click.
  if (!statusMenu.hidden) return;

  // During Focus/Reset, the ✓ sits on Available (you are in the cycle).
  const checked = isSession(current) ? 'AVAILABLE' : current;

  statusMenu.innerHTML = '';
  for (const s of STATUSES.filter((x) => x.inMenu)) {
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
    if (s.value === checked) {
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

// ---- 9. Opening and closing the menu ---------------------------------------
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
  });
}

async function load() {
  const saved = await window.lifeos.loadState(); // null on the very first run
  if (!saved) return;
  workStatus = saved.workStatus;
  clockedInAt = toDate(saved.clockedInAt);
  clockedOutAt = toDate(saved.clockedOutAt);
  timeline = saved.timeline ? saved.timeline.map(pieceFromText) : upgradeOldFile(saved);
  // Older files may contain "settings" (editable lengths from the first Step 5).
  // They are ignored now: lengths are fixed at 50 / 10.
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

// Files from Step 4 can have an open "Available" piece (Available used to mean
// "ready, no timer"). Available now always means the cycle, so such a piece is
// continued as Online from now on. Its past time is kept as it was.
function upgradeOpenAvailable() {
  const open = currentPiece();
  if (workStatus === 'CLOCKED_IN' && open && open.status === 'AVAILABLE') {
    switchTo('ONLINE');
    save();
  }
}

// ---- 11. Clock In / Clock Out button ---------------------------------------
clockButton.addEventListener('click', () => {
  const now = new Date();
  if (workStatus === 'CLOCKED_IN') {
    // Clock Out: only from Offline (the button is disabled otherwise).
    const open = currentPiece();
    if (!open || open.status !== 'OFFLINE') return;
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

// ---- 12. When the app opens: load, tidy up, catch up on timers, draw -------
load().then(() => {
  upgradeOpenAvailable();
  checkSessionTimers();
  render();
});
