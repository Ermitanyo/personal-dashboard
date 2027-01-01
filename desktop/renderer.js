// renderer.js — the code that runs inside the window (the "renderer").
// Step 2:  Clock In / Clock Out.
// Step 2b: the state is saved (through preload.js -> main.js) and loaded again.
// Step 3:  status selector.
// Step 4:  Offline / Online. The shift is stored as a TIMELINE of status pieces.
// Step 5 (redone, DEC-013): choosing Available starts a fixed Focus -> Reset
//          loop: Focus 50 min, Reset 10 min, repeat. No editable lengths.
// Step 5c (DEC-014): Offline is a wrap-up status you pick while clocked in
//          (closing tabs, tidying the desk). Clock Out only works from Offline.
// Step 6 (DEC-010, DEC-015): break and lunch WALLETS. Every shift adds 30 min
//          (2 x 15) to the break wallet and 60 min to the lunch wallet. What you
//          don't use carries over to later shifts and is never reset.
// Step 7a (DEC-016): a Schedule screen (schedule.js). History now also keeps
//          each shift's timeline, so the Day view can show what you did.
// Step 8 (DEC-017): Break = 15 min, Lunch = 60 min, taken WHOLE (locked after a
//          15-second undo window). 2 breaks + 1 lunch per shift, unlocked after
//          2 Focus sessions. No automatic return: extra time is "over break".
//          The wallet now counts breaks and lunches instead of minutes.
// Step 7b (DEC-018): week view + editing (week.js), today's schedule and
//          focus / shift streaks on the Today screen (schedule.js). The wallet
//          moved into the status area (under the status and in the menu).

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

// Finished shifts (Step 6). Each one is a FACT about a past shift:
//   { clockedInAt: Date, clockedOutAt: Date, breakUsedMs, lunchUsedMs,
//     timeline: [pieces] }   (timeline: from Step 7a on; older entries have none)
// The wallet balance is NOT stored: it is worked out from this list.
let history = [];

// ---- 2. Fixed session lengths (DEC-013) ------------------------------------
const FOCUS_MS = 50 * 60 * 1000; // 50 minutes
const RESET_MS = 10 * 60 * 1000; // 10 minutes  -> one cycle = 1 hour

// If the app notices a session ended more than this long ago (app was closed
// or the PC was asleep), it does NOT keep looping on paper. See checkSessionTimers().
const LATE_LIMIT_MS = 60 * 1000;

// Breaks and lunch (DEC-009, DEC-017).
const BREAK_MS = 15 * 60 * 1000; // one break = 15 minutes, taken whole
const LUNCH_MS = 60 * 60 * 1000; // one lunch = 60 minutes, taken whole
const BREAKS_PER_SHIFT = 2; // every Clock In adds 2 breaks to the wallet
const LUNCHES_PER_SHIFT = 1; // ... and 1 lunch
const FOCUS_TO_UNLOCK = 2; // Focus sessions to finish after Clock In before Break/Lunch unlock
const UNDO_MS = 15 * 1000; // a Break/Lunch clicked by mistake can be undone within 15 s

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
const isRest = (status) => status === 'BREAK' || status === 'LUNCH';

// ---- 4. Find the parts of the page we will change -------------------------
const statusText = document.getElementById('status-text');
const timerText = document.getElementById('timer-text');
const detailText = document.getElementById('detail-text');
const clockButton = document.getElementById('clock-button');
const statusPill = document.getElementById('status-pill');
const statusPillText = document.getElementById('status-pill-text');
const statusMenu = document.getElementById('status-menu');
const undoButton = document.getElementById('undo-button');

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

// When a Focus / Reset / Break / Lunch piece is planned to end.
// (Break and Lunch pieces saved before Step 8 have no plannedMs: use 15 / 60.)
function plannedEnd(piece) {
  const fallback = piece.status === 'LUNCH' ? LUNCH_MS : BREAK_MS;
  return new Date(piece.startedAt.getTime() + (piece.plannedMs ?? fallback));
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
  if (newStatus === 'BREAK') piece.plannedMs = BREAK_MS;
  if (newStatus === 'LUNCH') piece.plannedMs = LUNCH_MS;
  timeline.push(piece);
}

// What happens when you pick a status from the menu.
function setStatus(choice) {
  if (workStatus !== 'CLOCKED_IN') return; // rule: clock in first
  const open = currentPiece();
  // Rule (DEC-017): a Break / Lunch is taken whole. While it runs, nothing
  // else can be picked (only Undo, in its first 15 seconds).
  if (open && restIsLocked(open)) return;
  // Break / Lunch must be unlocked and still left in the wallet.
  if (isRest(choice) && restBlockedReason(choice)) return;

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

// ---- 7b. Breaks, lunch and the wallet (Steps 6 + 8) ------------------------
// The wallet counts WHOLE breaks and lunches (DEC-017). Every Clock In adds
// 2 breaks + 1 lunch. What you don't take carries over and never resets.

// Minutes spent in a status (kept in history for the record).
function usedMs(pieces, status, now = new Date()) {
  return pieces.filter((p) => p.status === status).reduce((sum, p) => sum + ((p.endedAt ?? now) - p.startedAt), 0);
}

// How many Breaks (or Lunches) a list of pieces contains.
const countOf = (pieces, status) => pieces.filter((p) => p.status === status).length;

// How many a finished shift took. Shifts saved before Step 7a have no
// timeline: count their minutes in whole 15 / 60 min blocks instead.
function takenInShift(shift, status) {
  if (shift.timeline) return countOf(shift.timeline, status);
  const ms = status === 'BREAK' ? shift.breakUsedMs : shift.lunchUsedMs;
  return Math.ceil((ms ?? 0) / (status === 'BREAK' ? BREAK_MS : LUNCH_MS));
}

// Saved from past shifts, going through them in order. Never below 0.
function savedFromPastShifts() {
  let breaks = 0;
  let lunches = 0;
  for (const shift of history) {
    breaks = Math.max(0, breaks + BREAKS_PER_SHIFT - takenInShift(shift, 'BREAK'));
    lunches = Math.max(0, lunches + LUNCHES_PER_SHIFT - takenInShift(shift, 'LUNCH'));
  }
  return { BREAK: breaks, LUNCH: lunches };
}

// The wallet right now: { saved, thisShift, taken, left } for BREAK and LUNCH.
function wallets() {
  const saved = savedFromPastShifts();
  const onShift = workStatus === 'CLOCKED_IN';
  const make = (status, perShift) => {
    const thisShift = onShift ? perShift : 0;
    const taken = onShift ? countOf(timeline, status) : 0;
    return { saved: saved[status], thisShift, taken, left: saved[status] + thisShift - taken };
  };
  return { BREAK: make('BREAK', BREAKS_PER_SHIFT), LUNCH: make('LUNCH', LUNCHES_PER_SHIFT) };
}

// Focus sessions finished WHOLE this shift (a Focus you left early doesn't count).
function finishedFocusCount() {
  return timeline.filter((p) => p.status === 'FOCUS' && p.endedAt && p.endedAt - p.startedAt >= FOCUS_MS).length;
}

// Why Break / Lunch can't be picked right now, or null if it can.
// Rule (DEC-017): only after 2 whole Focus sessions since Clock In, and only
// if one is left in the wallet.
function restBlockedReason(status) {
  const done = finishedFocusCount();
  if (done < FOCUS_TO_UNLOCK) return `After ${FOCUS_TO_UNLOCK} Focus sessions (${done}/${FOCUS_TO_UNLOCK})`;
  if (wallets()[status].left <= 0) return status === 'BREAK' ? 'No breaks left' : 'No lunch left';
  return null;
}

// In the first 15 seconds of a Break / Lunch you can undo it (clicked by mistake).
function inUndoWindow(piece, now = new Date()) {
  return isRest(piece.status) && now - piece.startedAt < UNDO_MS;
}
// After that it is locked until its 15 / 60 minutes are done.
function restIsLocked(piece, now = new Date()) {
  return isRest(piece.status) && now < plannedEnd(piece);
}

// Undo: the Break / Lunch is removed as if never clicked, and what you were
// doing before continues (a Focus keeps its original start and end).
function undoRest() {
  const open = currentPiece();
  if (!open || !inUndoWindow(open)) return;
  timeline.pop();
  const previous = timeline[timeline.length - 1];
  if (previous) previous.endedAt = null;
  checkSessionTimers(); // in case that Focus/Reset ended during those seconds
  save();
  render();
}
undoButton.addEventListener('click', undoRest);

// The wallet is shown with your status (DEC-018): a line under the status
// on the Today screen, and at the top of the status menu.
function walletText() {
  const w = wallets();
  const part = (x, one, many) => `${x.left} ${x.left === 1 ? one : many}`;
  const saved = w.BREAK.saved + w.LUNCH.saved > 0 ? ` (incl. ${w.BREAK.saved} + ${w.LUNCH.saved} saved)` : '';
  return `${part(w.BREAK, 'break', 'breaks')} · ${part(w.LUNCH, 'lunch', 'lunches')} left${saved}`;
}
function renderWallet() {
  document.getElementById('wallet-line').textContent = `Wallet: ${walletText()}`;
}

// ---- 8. Draw the screen from the state -------------------------------------
// Rule: clicks change the STATE, then render() redraws everything from it.
function render() {
  // "Clocked out" means you finished work TODAY. On a new day, start fresh.
  if (workStatus === 'CLOCKED_OUT' && !isToday(clockedOutAt)) {
    workStatus = 'NOT_CLOCKED_IN';
  }

  timerText.hidden = true; // only shown during Focus / Reset / Break / Lunch
  timerText.classList.remove('over');
  detailText.classList.remove('over');

  if (workStatus === 'CLOCKED_IN') {
    const piece = currentPiece();
    const info = statusInfo(piece.status);
    statusText.textContent = info.label;
    if (isSession(piece.status)) {
      timerText.textContent = formatCountdown(plannedEnd(piece) - new Date());
      timerText.hidden = false;
      const next = piece.status === 'FOCUS' ? 'then Reset 10 min' : 'then Focus 50 min';
      detailText.textContent = `Ends at ${formatTime(plannedEnd(piece))} · ${next}`;
    } else if (isRest(piece.status)) {
      // Count down the 15 / 60 minutes. After that: over break / over lunch.
      const name = piece.status === 'BREAK' ? 'break' : 'lunch';
      const left = plannedEnd(piece) - new Date();
      timerText.hidden = false;
      if (left > 0) {
        timerText.textContent = formatCountdown(left);
        const which = piece.status === 'BREAK' ? `Break ${countOf(timeline, 'BREAK')} · ` : '';
        detailText.textContent = `${which}ends at ${formatTime(plannedEnd(piece))} · taken whole: status locked until then`;
      } else {
        timerText.textContent = `+${formatCountdown(-left)}`;
        timerText.classList.add('over');
        detailText.textContent = `Over ${name}. Pick Online or Available when you're back.`;
        detailText.classList.add('over');
      }
    } else {
      detailText.textContent = `${info.hint} · since ${formatTime(piece.startedAt)} · clocked in at ${formatTime(clockedInAt)}`;
    }
    if (piece.status === 'OFFLINE') detailText.textContent += ' · Clock Out when your desk is clean';
    // Undo button: only in the first 15 seconds of a Break / Lunch.
    undoButton.hidden = !inUndoWindow(piece);
    if (!undoButton.hidden) {
      const secs = Math.ceil((UNDO_MS - (new Date() - piece.startedAt)) / 1000);
      undoButton.textContent = `Undo, clicked by mistake (${secs}s)`;
    }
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
    undoButton.hidden = true;
    clockButton.disabled = false;
    clockButton.title = 'Start your shift';
    document.body.dataset.status = 'OFF_SHIFT';
  }

  renderStatusPicker();
  renderWallet();
  if (currentScreen === 'TODAY') {
    renderTodayPlan(); // schedule.js
    renderStats(); // schedule.js
  } else {
    renderWeekIfStale(); // week.js
  }
}

// The week view is redrawn at most every 30 s by the timer (and right away
// after anything you do), so a click on a day is never lost in a redraw.
let weekDrawnAt = 0;
function renderWeekIfStale() {
  if (Date.now() - weekDrawnAt < 30000) return;
  weekDrawnAt = Date.now();
  renderWeek();
}

// Draw the pill and its menu.
function renderStatusPicker() {
  const clockedIn = workStatus === 'CLOCKED_IN';
  const piece = clockedIn ? currentPiece() : null;
  const current = piece ? piece.status : null;
  const locked = piece ? restIsLocked(piece) : false;
  statusPill.disabled = !clockedIn || locked;
  statusPill.title = !clockedIn ? 'Clock In to go Online' : locked ? 'Break / Lunch is taken whole: locked until it ends' : 'Change your status';
  let pillLabel = clockedIn ? statusInfo(current).label : 'Off shift';
  if (piece && (isSession(current) || isRest(current))) {
    const left = plannedEnd(piece) - new Date();
    pillLabel += left > 0 ? ` · ${formatCountdown(left)}` : ` · +${formatCountdown(-left)} over`;
  }
  if (locked) pillLabel = `🔒 ${pillLabel}`;
  statusPillText.textContent = pillLabel;
  if (!clockedIn || locked) closeMenu();

  // Only rebuild the menu when it is closed. The timer redraws every second,
  // and rebuilding an open menu would swallow your click.
  if (!statusMenu.hidden) return;

  // During Focus/Reset, the ✓ sits on Available (you are in the cycle).
  const checked = isSession(current) ? 'AVAILABLE' : current;

  statusMenu.innerHTML = '';
  if (clockedIn) {
    const head = document.createElement('li');
    head.className = 'menu-head';
    head.textContent = `Wallet: ${walletText()}`;
    statusMenu.append(head);
  }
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
    // Break / Lunch: show how many are left, or why they are greyed out.
    if (isRest(s.value)) {
      const reason = current === s.value ? null : restBlockedReason(s.value);
      const note = document.createElement('span');
      note.className = 'menu-note';
      note.textContent = reason ?? `${wallets()[s.value].left} left`;
      btn.append(note);
      btn.disabled = reason !== null;
    }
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
    version: 5,
    workStatus,
    clockedInAt: toText(clockedInAt),
    clockedOutAt: toText(clockedOutAt),
    timeline: timeline.map(pieceToText),
    history: history.map((h) => ({
      clockedInAt: toText(h.clockedInAt),
      clockedOutAt: toText(h.clockedOutAt),
      breakUsedMs: h.breakUsedMs,
      lunchUsedMs: h.lunchUsedMs,
      timeline: h.timeline ? h.timeline.map(pieceToText) : undefined,
    })),
    routines, // your routine versions (schedule.js)
    overrides, // single-date changes (schedule.js)
  });
}

async function load() {
  const saved = await window.lifeos.loadState(); // null on the very first run
  if (!saved) return;
  workStatus = saved.workStatus;
  clockedInAt = toDate(saved.clockedInAt);
  clockedOutAt = toDate(saved.clockedOutAt);
  timeline = saved.timeline ? saved.timeline.map(pieceFromText) : upgradeOldFile(saved);
  // Version 3 (Step 6) adds the shift history. Older files have none: shifts
  // finished before Step 6 are not counted in the wallet (DEC-015), because
  // their breaks were not all tracked. A shift still running is counted
  // normally when you clock out.
  history = (saved.history ?? []).map((h) => ({
    clockedInAt: toDate(h.clockedInAt),
    clockedOutAt: toDate(h.clockedOutAt),
    breakUsedMs: h.breakUsedMs,
    lunchUsedMs: h.lunchUsedMs,
    timeline: h.timeline ? h.timeline.map(pieceFromText) : null,
  }));
  // Version 4 (Step 7a) added a routine; version 5 (Step 7b) has routine
  // versions + single-date changes. loadPlans (schedule.js) handles both.
  loadPlans(saved);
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
    // Step 6: remember this shift, so its unused minutes go into the wallet.
    history.push({
      clockedInAt,
      clockedOutAt,
      breakUsedMs: usedMs(timeline, 'BREAK'),
      lunchUsedMs: usedMs(timeline, 'LUNCH'),
      timeline: timeline.map((p) => ({ ...p })), // a copy, for the Day view
    });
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
