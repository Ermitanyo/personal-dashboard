// Break rules: whole breaks, 15 s undo, unlock after 2 Focus, wallet counts (DEC-017).
import { session, check, sleep, MIN, iso, seq, tempDir, readData, writeData } from './helpers.mjs';

// Build a timeline from [status, minutesLong] ending `endAgo` minutes ago, with an open last piece started `openAgo` min ago.
function shiftFile(closed, open, openAgoMin, extra = {}) {
  let t = Date.now() - openAgoMin * MIN - closed.reduce((s, [, m]) => s + m, 0) * MIN;
  const pieces = closed.map(([status, m]) => { const p = { status, startedAt: new Date(t).toISOString(), endedAt: new Date(t + m * MIN).toISOString() }; if (status === 'FOCUS') p.plannedMs = 50 * MIN; if (status === 'RESET') p.plannedMs = 10 * MIN; t += m * MIN; return p; });
  const o = { status: open, startedAt: new Date(t).toISOString(), endedAt: null };
  if (open === 'FOCUS') o.plannedMs = 50 * MIN;
  if (open === 'BREAK') o.plannedMs = 15 * MIN;
  pieces.push(o);
  return { version: 4, workStatus: 'CLOCKED_IN', clockedInAt: pieces[0].startedAt, clockedOutAt: null, timeline: pieces, history: [], ...extra };
}
const TWO_FOCUS = [['ONLINE', 10], ['FOCUS', 50], ['RESET', 10], ['FOCUS', 50], ['RESET', 10]];
const openMenu = async (click) => { await click('#status-pill'); await sleep(200); };
const dirs = [];
const fresh = () => { const d = tempDir(); dirs.push(d); return d; };

// A. Locked until 2 Focus sessions
const a = fresh();
await session(a, async (ui, pick, click, page) => {
  await click('#clock-button'); await sleep(200);
  await openMenu(click);
  const s = await ui();
  check('A wallet on Clock In: 2 breaks, 1 lunch', s.bLeft === '2 breaks left' && s.lLeft === '1 lunch left', `${s.bLeft} ${s.lLeft}`);
  check('A Break + Lunch greyed: "After 2 Focus sessions (0/2)"', s.items.includes('BREAK(off:After 2 Focus sessions (0/2))') && s.items.includes('LUNCH(off:After 2 Focus sessions (0/2))'), s.items);
  await click('#status-menu button[data-status="BREAK"]'); await sleep(200);
  check('A clicking greyed Break does nothing', (await ui()).status === 'Online');
});

// B. After 2 Focus: break, undo, lock
const b = fresh();
writeData(b, shiftFile(TWO_FOCUS, 'ONLINE', 2));
await session(b, async (ui, pick, click, page) => {
  await openMenu(click);
  let s = await ui();
  check('B after 2 whole Focus sessions Break/Lunch unlocked', s.items.includes('BREAK(on:2 left)') && s.items.includes('LUNCH(on:1 left)'), s.items);
  await click('#status-pill');
  await pick('BREAK');
  s = await ui();
  check('B Break: 15:00 countdown, pill locked, Undo shown', /^(15:00|14:5\d)$/.test(s.timer) && s.pillDisabled && s.pill.startsWith('🔒') && s.undo?.startsWith('Undo'), `${s.timer} ${s.pill} ${s.undo}`);
  check('B wallet shows 1 break left', s.bLeft === '1 break left', s.bLeft);
  await click('#undo-button'); await sleep(200);
  s = await ui();
  let f = readData(b);
  check('B Undo: back to Online, break removed from record', s.status === 'Online' && f.timeline.length === 6 && f.timeline[5].endedAt === null && s.bLeft === '2 breaks left', `${seq(f)} ${s.bLeft}`);
  await pick('BREAK');
  await sleep(16000);
  s = await ui();
  check('B after 15 s: Undo gone, still locked', s.undo === null && s.pillDisabled && s.status === 'Break', `${s.undo} ${s.pillDisabled}`);
  await click('#status-pill'); await sleep(200);
  s = await ui();
  f = readData(b);
  check('B locked pill does not open the menu / change status', s.menu === '' || s.status === 'Break');
  check('B break recorded with 15 min planned', f.timeline.at(-1).status === 'BREAK' && f.timeline.at(-1).plannedMs === 15 * MIN);
});

// C. Over break: break started 20 min ago
const c = fresh();
writeData(c, shiftFile(TWO_FOCUS, 'BREAK', 20));
await session(c, async (ui, pick, click, page) => {
  let s = await ui();
  check('C 20 min into a 15 min break: "+05:00" red, over text', /^\+0(5:0\d|4:5\d)$/.test(s.timer) && s.timerOver && s.detail.startsWith('Over break'), `${s.timer} ${s.detail}`);
  check('C menu unlocked after the 15 min', !s.pillDisabled && s.pill.includes('over'), s.pill);
  await pick('ONLINE');
  s = await ui();
  check('C picking Online ends the break; 1 break left', s.status === 'Online' && s.bLeft === '1 break left', s.bLeft);
  const rows = await page.evaluate(() => [...document.querySelectorAll('#day-compare li')].map((li) => li.innerText));
  check('C today\'s schedule marks that break "5m over"', rows.some((r) => r.includes('5m over')), JSON.stringify(rows));
});

// D. Both breaks and lunch taken → greyed out
const d = fresh();
writeData(d, shiftFile([...TWO_FOCUS, ['BREAK', 15], ['ONLINE', 30], ['LUNCH', 60], ['ONLINE', 30], ['BREAK', 15]], 'ONLINE', 1));
await session(d, async (ui, pick, click, page) => {
  await openMenu(click);
  const s = await ui();
  check('D all taken: "No breaks left", "No lunch left", wallet 0/0', s.items.includes('BREAK(off:No breaks left)') && s.items.includes('LUNCH(off:No lunch left)') && s.bLeft === '0 breaks left' && s.lLeft === '0 lunches left', `${s.items} | ${s.bLeft} ${s.lLeft}`);
});

// E. Saved breaks from a past shift can still be used
const e = fresh();
const past = { clockedInAt: new Date(Date.now() - 48 * 60 * MIN).toISOString(), clockedOutAt: new Date(Date.now() - 40 * 60 * MIN).toISOString(), breakUsedMs: 0, lunchUsedMs: 0, timeline: [] };
writeData(e, shiftFile([...TWO_FOCUS, ['BREAK', 15], ['ONLINE', 30], ['BREAK', 15]], 'ONLINE', 1, { history: [past] }));
await session(e, async (ui, pick, click, page) => {
  await openMenu(click);
  const s = await ui();
  check('E 2 saved + 2 this shift − 2 taken → Break still on: 2 left', s.items.includes('BREAK(on:2 left)') && s.lLeft === '2 lunches left', `${s.items} | ${s.lLeft}`);
});

// F. A Focus left early does not count
const f6 = fresh();
writeData(f6, shiftFile([['ONLINE', 10], ['FOCUS', 30], ['ONLINE', 5], ['FOCUS', 50], ['RESET', 10]], 'ONLINE', 1));
await session(f6, async (ui, pick, click, page) => {
  await openMenu(click);
  const s = await ui();
  check('F one Focus left early → (1/2), still greyed', s.items.includes('BREAK(off:After 2 Focus sessions (1/2))'), s.items);
});

// G. Undo during Focus resumes the same Focus
const g = fresh();
writeData(g, shiftFile(TWO_FOCUS, 'FOCUS', 10));
await session(g, async (ui, pick, click, page) => {
  const before = readData(g).timeline.at(-1).startedAt;
  await pick('BREAK');
  await click('#undo-button'); await sleep(200);
  const s = await ui();
  const last = readData(g).timeline.at(-1);
  check('G Undo resumes the same Focus (same start, ~40 min left)', s.status === 'Focus' && last.startedAt === before && last.endedAt === null && /^(40:00|39:5\d)$/.test(s.timer), `${s.status} ${s.timer}`);
});
