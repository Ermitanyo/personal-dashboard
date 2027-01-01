// helpers.mjs — shared tools for the desktop app's tests.
//
// How the tests work:
//   1. Start the real app (Electron) with a TEMPORARY data folder, so your
//      real save file is never touched.
//   2. Connect to its window through the remote-debugging port (puppeteer-core).
//   3. Click things, read the screen and the save file, and compare with what
//      should happen. Every check prints PASS or FAIL.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const require = createRequire(import.meta.url);
const appDir = join(dirname(fileURLToPath(import.meta.url)), '..'); // the desktop/ folder
const electronPath = require('electron'); // inside Node, require('electron') gives the path to the app binary
const PORT = 9333;

export const MIN = 60000;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const iso = (msAgo) => new Date(Date.now() - msAgo).toISOString();
export const seq = (f) => f.timeline.map((p) => p.status).join(',');
export { puppeteer };

// Results of every check, for the summary and the exit code.
export const results = { pass: 0, fail: 0, failed: [] };
export function check(name, ok, detail = '') {
  if (ok) results.pass++;
  else { results.fail++; results.failed.push(name); }
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
}

// Temporary data folders, removed at the end.
const temps = [];
export function tempDir() {
  const d = mkdtempSync(join(tmpdir(), 'lifeos-test-'));
  temps.push(d);
  return d;
}
export function cleanTemps() {
  for (const d of temps.splice(0)) rmSync(d, { recursive: true, force: true });
}
export const readData = (d) => JSON.parse(readFileSync(join(d, 'lifeos-data.json'), 'utf8'));
export const writeData = (d, obj) => writeFileSync(join(d, 'lifeos-data.json'), JSON.stringify(obj));

// Start the app with data folder `userData`, run `fn`, then close the app.
// fn(ui, pick, click, page):
//   ui()      -> what the screen shows right now
//   pick(s)   -> choose status s from the status menu
//   click(q)  -> click the element matching CSS selector q
//   page      -> the puppeteer page, for anything else
export async function session(userData, fn) {
  const args = [`--remote-debugging-port=${PORT}`, `--user-data-dir=${userData}`];
  if (process.platform === 'linux') args.push('--no-sandbox'); // needed on the CI's Linux machine
  const proc = spawn(electronPath, [...args, appDir], { stdio: 'ignore' });
  try {
    for (let i = 0; i < 60; i++) {
      try { if ((await fetch(`http://127.0.0.1:${PORT}/json/version`)).ok) break; } catch {}
      await sleep(500);
    }
    const browser = await puppeteer.connect({ browserURL: `http://127.0.0.1:${PORT}`, defaultViewport: null, protocolTimeout: 30000 });
    let page;
    for (let i = 0; i < 20 && !page; i++) {
      page = (await browser.pages()).find((p) => p.url().endsWith('index.html'));
      if (!page) await sleep(250);
    }
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.waitForFunction(() => document.getElementById('clock-button').textContent !== '');
    // DOM clicks (not mouse clicks): they work even when the window is hidden or covered.
    const click = (sel) => page.evaluate((q) => document.querySelector(q).click(), sel);
    const ui = () =>
      page.evaluate(() => ({
        status: document.getElementById('status-text').textContent,
        timer: document.getElementById('timer-text').hidden ? null : document.getElementById('timer-text').textContent,
        pill: document.getElementById('status-pill-text').textContent,
        detail: document.getElementById('detail-text').textContent,
        menu: [...document.querySelectorAll('#status-menu button')].map((b) => b.dataset.status).join(','),
        checked: document.querySelector('#status-menu .check')?.parentElement.dataset.status ?? null,
        clockText: document.getElementById('clock-button').textContent,
        clockDisabled: document.getElementById('clock-button').disabled,
        bodyStatus: document.body.dataset.status,
        timerOver: document.getElementById('timer-text').classList.contains('over'),
        pillDisabled: document.getElementById('status-pill').disabled,
        undo: document.getElementById('undo-button').hidden ? null : document.getElementById('undo-button').textContent,
        wallet: document.getElementById('wallet-line').textContent,
        bLeft: (document.getElementById('wallet-line').textContent.match(/(\d+ breaks?)/) || [''])[0] + ' left',
        lLeft: (document.getElementById('wallet-line').textContent.match(/(\d+ lunch(es)?)/) || [''])[0] + ' left',
        items: [...document.querySelectorAll('#status-menu button')].map((b) => b.dataset.status + (b.disabled ? '(off:' : '(on:') + (b.querySelector('.menu-note')?.textContent ?? '') + ')').join(' '),
      }));
    const pick = async (s) => {
      await click('#status-pill');
      await sleep(1100);
      await click(`#status-menu button[data-status="${s}"]`);
      await sleep(200);
    };
    await fn(ui, pick, click, page);
    check('  no page errors', errors.length === 0, errors.join(' / '));
    browser.disconnect();
  } finally {
    proc.kill();
    await sleep(1500);
  }
}
