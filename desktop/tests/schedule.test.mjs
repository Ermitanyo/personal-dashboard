// Schedule: week view, editing, routine versions, Today panel, streaks (DEC-018).
import { session, check, sleep, MIN, iso, seq, tempDir, readData, writeData } from './helpers.mjs';

const today0 = new Date(); today0.setHours(0, 0, 0, 0);
const dayAt = (d, h, m = 0) => { const x = new Date(d); x.setHours(h, m, 0, 0); return x; };
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const monday = addD(today0, -((today0.getDay() + 6) % 7));
// a worked shift on a day: clock in 06:00, 2 whole Focus, out 09:00
function shiftOn(d) {
  const P = (s, h1, m1, h2, m2, planned) => ({ status: s, startedAt: dayAt(d, h1, m1).toISOString(), endedAt: dayAt(d, h2, m2).toISOString(), ...(planned ? { plannedMs: planned * MIN } : {}) });
  const tl = [P('ONLINE', 6, 0, 6, 10), P('FOCUS', 6, 10, 7, 0, 50), P('RESET', 7, 0, 7, 10, 10), P('FOCUS', 7, 10, 8, 0, 50), P('RESET', 8, 0, 8, 10, 10), P('OFFLINE', 8, 10, 9, 0)];
  return { clockedInAt: tl[0].startedAt, clockedOutAt: tl.at(-1).endedAt, breakUsedMs: 0, lunchUsedMs: 0, timeline: tl };
}
// last 3 Mon–Fri days before today
const worked = [];
for (let d = addD(today0, -1); worked.length < 3; d = addD(d, -1)) if (d.getDay() >= 1 && d.getDay() <= 5) worked.push(d);
const inYear = worked.filter((d) => d.getFullYear() === today0.getFullYear()).length;

const a = tempDir();
writeData(a, { version: 4, workStatus: 'CLOCKED_OUT', clockedInAt: worked[0] && shiftOn(worked[0]).clockedInAt, clockedOutAt: shiftOn(worked[0]).clockedOutAt, timeline: [], history: worked.slice().reverse().map(shiftOn),
  routine: { days: [1, 2, 3, 4, 5], shiftStart: '06:00', shiftEnd: '15:00', planned: [{ kind: 'BREAK', at: '08:30', minutes: 15 }, { kind: 'LUNCH', at: '11:00', minutes: 60 }, { kind: 'BREAK', at: '13:30', minutes: 15 }] } });
await session(a, async (ui, pick, click, page) => {
  const T = () => page.evaluate(() => ({
    wallet: document.getElementById('wallet-line').textContent,
    stats: [...document.querySelectorAll('.stat')].map((s) => s.innerText.replace(/\n/g, ' | ')),
    planShift: document.getElementById('plan-shift').textContent,
    compare: [...document.querySelectorAll('#day-compare li')].map((li) => li.innerText.replace(/\n/g, ' | ')),
    actualBlocks: [...document.querySelectorAll('#day-grid .block.actual')].map((b) => b.textContent),
    walletCards: document.querySelectorAll('.wallet-card').length,
    menuHead: document.querySelector('#status-menu .menu-head')?.textContent ?? null,
  }));
  const W = () => page.evaluate(() => ({
    title: document.getElementById('week-title').textContent,
    rows: [...document.querySelectorAll('.wrow.day')].map((r) => ({ date: r.dataset.date, wd: r.dataset.weekday, text: r.innerText.replace(/\n/g, ' | '), today: r.classList.contains('today'), act: r.querySelectorAll('.wbar.act').length, items: r.querySelectorAll('.wbar.item').length })),
    editorTitle: document.querySelector('#week-editor h2')?.textContent ?? null,
    msg: document.getElementById('ed-message')?.textContent ?? null,
  }));
  const setVal = (id, v) => page.evaluate((i, val) => { const el = document.getElementById(i); el.value = val; el.dispatchEvent(new Event('input')); }, id, v);
  const setCheck = (id, v) => page.evaluate((i, val) => { const el = document.getElementById(i); el.checked = val; el.dispatchEvent(new Event('change')); }, id, v);
  const rowClick = (date) => page.evaluate((d) => document.querySelector(`.wrow.day[data-date="${d}"]`).click(), date);
  const rowClickWd = (wd) => page.evaluate((w) => document.querySelector(`.wrow.day[data-weekday="${w}"]`).click(), wd);

  let t = await T();
  console.log('   stats:', JSON.stringify(t.stats));
  check('T wallet cards removed; wallet line under status', t.walletCards === 0 && t.wallet.startsWith('Wallet: '), t.wallet);
  check(`T focus streak = 3 days (3 past work days with whole Focus)`, t.stats[2].startsWith('3 days'), t.stats[2]);
  check(`T shift streak resets each year: ${inYear} day(s) counted in ${today0.getFullYear()}`, t.stats[3].startsWith(`${inYear} day`) && t.stats[3].includes(`${inYear} shift day`), t.stats[3]);
  check('T Today panel shows today\'s plan header', t.planShift.length > 0, t.planShift);
  // Clock in + Available: today's panel shows Focus but not Online
  await click('#clock-button'); await sleep(200);
  await pick('AVAILABLE'); await sleep(1200);
  t = await T();
  check('T today timeline hides Online, shows Focus with its length', t.actualBlocks.length === 1 && t.actualBlocks[0].startsWith('Focus ·'), JSON.stringify(t.actualBlocks));
  check(`T shift streak now ${inYear + 1} (clocked in today)`, t.stats[3].startsWith(`${inYear + 1} day`), t.stats[3]);
  await click('#status-pill'); await sleep(200);
  t = await T();
  check('T status menu starts with the same wallet (6 saved + 2 today)', t.menuHead === t.wallet && t.menuHead.startsWith('Wallet: 8 breaks · 4 lunches left (incl. 6 + 3 saved)'), t.menuHead);
  await click('#status-pill');

  // Week view
  await click('#screen-schedule'); await sleep(400);
  let w = await W();
  console.log('   week rows:', JSON.stringify(w.rows.map((r) => r.text)));
  check('W 7 rows Mon–Sun, today highlighted', w.rows.length === 7 && w.rows[0].wd === '1' && w.rows[6].wd === '0' && w.rows.some((r) => r.today && r.date === ymd(today0)));
  check('W weekdays show 06:00–15:00 with 3 items; Sat/Sun Day off', w.rows.slice(0, 5).every((r) => r.text.includes('06:00–15:00') && r.items === 3) && w.rows.slice(5).every((r) => r.text.includes('Day off')));
  // Saturday of this week → work this date only
  const sat = ymd(addD(monday, 5));
  await rowClick(sat); await sleep(200);
  w = await W();
  check('W clicking Saturday opens its editor', w.editorTitle?.startsWith('Saturday'), w.editorTitle);
  await setCheck('ed-work', true);
  await setVal('ed-start', '08:00'); await setVal('ed-end', '12:00'); await setVal('ed-b1', '09:00'); await setVal('ed-lunch', '10:00'); await setVal('ed-b2', '11:30');
  await click('#ed-save-date'); await sleep(200);
  w = await W();
  let f = readData(a);
  const satRow = w.rows.find((r) => r.date === sat);
  check('W Saturday saved for this date: 08:00–12:00, "edited"', satRow.text.includes('08:00–12:00') && satRow.text.includes('edited') && f.overrides[sat]?.shiftStart === '08:00', satRow.text);
  // Validation
  await setVal('ed-end', '07:00'); await click('#ed-save-date'); await sleep(100);
  w = await W();
  check('W invalid times show an error and do not save', w.msg === 'The shift must end after it starts.' && readData(a).overrides[sat].shiftEnd === '12:00', w.msg);
  // Use routine again
  await rowClick(sat); await sleep(100);
  await click('#ed-reset-date'); await sleep(200);
  f = readData(a);
  check('W "Use my routine again" removes the date change', !(sat in f.overrides));
  // Wednesday day off this date
  const wed = ymd(addD(monday, 2));
  await rowClick(wed); await sleep(100);
  await setCheck('ed-work', false);
  await click('#ed-save-date'); await sleep(200);
  w = await W();
  check('W Wednesday turned into a day off (this date only)', w.rows.find((r) => r.date === wed).text.includes('Day off') && readData(a).overrides[wed] === null);

  // Routine: every Monday 07:00–16:00, from today on
  await click('#mode-routine'); await sleep(200);
  w = await W();
  check('R routine view title + weekday names', w.title.startsWith('My routine') && w.rows[0].text.startsWith('Monday'), w.title);
  await rowClickWd(1); await sleep(100);
  await setVal('ed-start', '07:00'); await setVal('ed-end', '16:00'); await setVal('ed-b1', '09:30'); await setVal('ed-lunch', '12:00'); await setVal('ed-b2', '14:30');
  await click('#ed-save-routine'); await sleep(200);
  f = readData(a);
  check('R new routine version from today; file v5', f.version === 5 && f.routines.length === 2 && f.routines[1].from === ymd(today0) && f.routines[1].week[1].shiftStart === '07:00' && f.routines[0].week[1].shiftStart === '06:00', JSON.stringify(f.routines.map((r) => r.from)));
  await click('#mode-week'); await sleep(200);
  await click('#week-next'); await sleep(200);
  w = await W();
  check('R next week: Monday 07:00–16:00, Saturday day off', w.rows[0].text.includes('07:00–16:00') && w.rows[5].text.includes('Day off'), w.rows[0].text);
  await click('#week-prev'); await click('#week-prev'); await sleep(200);
  w = await W();
  check('R last week keeps its old plan: Monday 06:00–15:00', w.rows[0].text.includes('06:00–15:00'), w.rows[0].text);
  await click('#week-next'); await sleep(300);
  w = await W();
  const workedRows = w.rows.filter((r) => worked.some((d) => ymd(d) === r.date));
  check('R worked days show actual bars + Focus "1h 40m · 2"', workedRows.length > 0 && workedRows.every((r) => r.act === 4 && /1h 40m · 2/.test(r.text)), JSON.stringify(workedRows.map((r) => r.text + ' act=' + r.act)));
});
