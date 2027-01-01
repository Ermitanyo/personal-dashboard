// Focus / Reset loop: Available starts Focus 50 → Reset 10 → Focus ... (DEC-013).
import { session, check, sleep, MIN, iso, seq, tempDir, readData, writeData } from './helpers.mjs';

const shift = (d, pieces) =>
  writeData(d, { version: 5, workStatus: 'CLOCKED_IN', clockedInAt: pieces[0].startedAt, clockedOutAt: null, timeline: pieces, history: [] });

// A. Clock In → Online; Available → Focus 50:00; Available again doesn't restart
const a = tempDir();
await session(a, async (ui, pick, click) => {
  await click('#clock-button'); await sleep(200);
  let s = await ui();
  check('A Clock In → Online', s.status === 'Online');
  await pick('AVAILABLE');
  s = await ui();
  check('A Available → Focus 50:00', s.status === 'Focus' && /^(50:00|49:5\d)$/.test(s.timer), `${s.status} ${s.timer}`);
  check('A detail says "then Reset 10 min"', s.detail.includes('then Reset 10 min'), s.detail);
  await pick('AVAILABLE');
  check('A picking Available again does not restart Focus', readData(a).timeline.length === 2);
});

// B. Focus ends while the app is open → Reset starts at that exact moment
const b = tempDir();
shift(b, [
  { status: 'ONLINE', startedAt: iso(60 * MIN), endedAt: iso(50 * MIN - 3000) },
  { status: 'FOCUS', startedAt: iso(50 * MIN - 3000), endedAt: null, plannedMs: 50 * MIN },
]);
await session(b, async (ui) => {
  await sleep(5000);
  const s = await ui();
  check('B Focus ends → Reset ~10:00', s.status === 'Reset' && /^(10:00|09:5\d)$/.test(s.timer), `${s.status} ${s.timer}`);
});
const fb = readData(b);
check('B Focus lasted exactly 50 min; Reset starts at that moment', new Date(fb.timeline[1].endedAt) - new Date(fb.timeline[1].startedAt) === 50 * MIN && fb.timeline[2].startedAt === fb.timeline[1].endedAt);

// C. Reset ends → next Focus
const c = tempDir();
shift(c, [
  { status: 'ONLINE', startedAt: iso(70 * MIN), endedAt: iso(60 * MIN - 3000) },
  { status: 'FOCUS', startedAt: iso(60 * MIN - 3000), endedAt: iso(10 * MIN - 3000), plannedMs: 50 * MIN },
  { status: 'RESET', startedAt: iso(10 * MIN - 3000), endedAt: null, plannedMs: 10 * MIN },
]);
await session(c, async (ui) => {
  await sleep(5000);
  const s = await ui();
  check('C Reset ends → next Focus ~50:00', s.status === 'Focus' && /^(50:00|49:5\d)$/.test(s.timer), `${s.status} ${s.timer}`);
});
check('C timeline = ONLINE,FOCUS,RESET,FOCUS', seq(readData(c)) === 'ONLINE,FOCUS,RESET,FOCUS', seq(readData(c)));

// D. App closed 2 h during Focus → Focus recorded to its planned end, then Online
const d = tempDir();
shift(d, [
  { status: 'ONLINE', startedAt: iso(130 * MIN), endedAt: iso(120 * MIN) },
  { status: 'FOCUS', startedAt: iso(120 * MIN), endedAt: null, plannedMs: 50 * MIN },
]);
await session(d, async (ui) => {
  check('D reopen after 2 h → Online, no timer', (await ui()).status === 'Online');
});
const fd = readData(d);
check('D timeline = ONLINE,FOCUS,ONLINE (no invented sessions)', seq(fd) === 'ONLINE,FOCUS,ONLINE', seq(fd));
check('D Focus closed at exactly 50 min', new Date(fd.timeline[1].endedAt) - new Date(fd.timeline[1].startedAt) === 50 * MIN);
