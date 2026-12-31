// Browser smoke test. Usage: npm run build && npx vite preview --port 4317 --strictPort, then: npm run e2e
// Uses an installed Chrome (CHROME_PATH to override). Fresh browser profile each run; screenshots go to e2e/shots/.
import puppeteer from 'puppeteer-core';

const URL = process.env.LIFEOS_URL ?? 'http://localhost:4317/';
const OUT = process.argv[2] ?? 'e2e/shots';
import { mkdirSync } from 'node:fs';
mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, cond, detail = '') => results.push(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  defaultViewport: { width: 1440, height: 1000 },
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('dialog', (d) => d.accept());

const text = () => page.evaluate(() => document.body.innerText);
async function click(label, scope = 'button') {
  const ok = await page.evaluate((label, scope) => {
    const el = [...document.querySelectorAll(scope)].find((b) => b.textContent.trim() === label);
    if (el) el.click();
    return !!el;
  }, label, scope);
  if (!ok) throw new Error(`No ${scope} "${label}"`);
  await sleep(150);
}
const timer = (sel = '.session-card .timer-digits') => page.$eval(sel, (e) => e.textContent);

await page.goto(URL, { waitUntil: 'networkidle0' });
await page.screenshot({ path: `${OUT}/01-dashboard-empty.png` });
check('Dashboard renders with clock', /LIFE OS/.test(await text()) && (await page.$('.clock-time')) !== null);
check('Initial work status = Not clocked in', (await text()).includes('Not clocked in'));

// Presence is independent
await page.click('.badge-btn');
await sleep(100);
check('Presence toggles to Offline without changing work status', (await text()).includes('Offline') && (await text()).includes('Not clocked in'));
await page.click('.badge-btn');

// Clock in
await click('Clock In');
check('Clock In → Clocked in · Available', (await text()).includes('Clocked in · Available'));

// Add to-do, set active
await page.type('input[aria-label="New to-do title"]', 'Draft status model doc');
await click('Add');
check('To-do added to Today', (await text()).includes('Draft status model doc'));
await page.click('.task-row .icon-btn[title^="Set as active"]');
await sleep(100);

// Goal
await page.goto(URL + '#/tasks');
await page.type('input[aria-label="Goal title"]', 'Understand database fundamentals');
await click('Add goal');
check('Goal created', (await text()).includes('Understand database fundamentals'));
await page.goto(URL + '#/dashboard');
await sleep(150);

// Focus
await click('Start Focus');
await sleep(2200);
const t1 = await timer();
check('Focus timer counts down', t1 < '45:00' && t1 > '44:00', t1);
check('Active task shown in session card', (await page.$eval('.session-card', (e) => e.textContent)).includes('Draft status model doc'));
await page.screenshot({ path: `${OUT}/02-dashboard-focus.png` });

// Navigate: mini player keeps state
await page.goto(URL + '#/schedule');
await sleep(300);
check('Mini focus player visible on other screen', (await page.$('.mini-focus')) !== null);
await page.type('input[aria-label="Event title"]', 'Team stand-up');
await page.select('select[aria-label="Layer"]', 'WORK');
await click('Add event');
check('Work event added to agenda', (await text()).includes('Team stand-up'));
await page.screenshot({ path: `${OUT}/03-schedule-mini.png` });

// Pause survives reload
await page.goto(URL + '#/dashboard');
await sleep(200);
await click('Pause');
const p1 = await timer();
await sleep(2100);
check('Paused timer does not move', (await timer()) === p1, p1);
check('Pause creates no break: still Available', (await text()).includes('Clocked in · Available'));
await page.reload({ waitUntil: 'networkidle0' });
await sleep(300);
check('Paused session persists across reload', (await timer()) === p1 && (await text()).includes('Focus · paused'));
check('Upcoming schedule shows the event', (await page.$eval('.dash-grid', (e) => e.textContent)).includes('Team stand-up'));

// Corporate break ends focus
await click('Resume');
await click('Start break');
check('Break → Clocked in · Corporate break', (await text()).includes('Clocked in · Corporate break'));
check('Session ended by break (no session)', (await page.$('.mini-focus')) === null);
await page.screenshot({ path: `${OUT}/04-dashboard-break.png` });
await click('End break');
check('End break → Available', (await text()).includes('Clocked in · Available'));

// Full focus screen
await click('Start Focus');
await click('Full screen');
await sleep(300);
check('Full Focus screen has no sidebar', (await page.$('.sidebar')) === null && (await page.$('.timer-xl')) !== null);
await page.screenshot({ path: `${OUT}/05-focus-full.png` });
await page.keyboard.press('Escape');
await sleep(300);
check('Esc returns to dashboard with session intact', (await page.$('.sidebar')) !== null && (await page.$('.session-card .timer-digits')) !== null && (await text()).includes('Pause'));

// Clock out
await click('Clock Out');
check('Clock Out → Clocked out', (await text()).includes('Clocked out'));
await page.goto(URL + '#/sessions');
await sleep(300);
const hist = await page.$eval('.table', (e) => e.innerText);
check('History: ended by break + ended by clock out', hist.includes('ended by break') && hist.includes('ended by clock out'));
await page.screenshot({ path: `${OUT}/06-sessions-history.png` });

check('No runtime console errors', errors.length === 0, errors.join(' | '));
console.log(results.join('\n'));
await browser.close();
