// Offline wrap-up status; Clock Out only from Offline (DEC-014).
import { session, check, sleep, MIN, iso, seq, tempDir, readData, writeData } from './helpers.mjs';

const a = tempDir();
await session(a, async (ui, pick, click, page) => {
  let s = await ui();
  check('A before Clock In: "Not clocked in", pill "Off shift"', s.status === 'Not clocked in' && s.pill === 'Off shift', `${s.status} | ${s.pill}`);
  await click('#clock-button'); await sleep(200);
  s = await ui();
  check('A Clock In → Online', s.status === 'Online');
  check('A menu = Online, Available, Break, Lunch, Offline', s.menu === 'ONLINE,AVAILABLE,BREAK,LUNCH,OFFLINE', s.menu);
  check('A Clock Out disabled while Online', s.clockText === 'Clock Out' && s.clockDisabled);
  await pick('AVAILABLE');
  s = await ui();
  check('A Clock Out disabled during Focus', s.clockDisabled);
  await click('#clock-button'); await sleep(200);
  check('A clicking disabled Clock Out does nothing', readData(a).workStatus === 'CLOCKED_IN');
  await pick('OFFLINE');
  s = await ui();
  check('A Offline while clocked in: status Offline, grey, wrap-up hint', s.status === 'Offline' && s.bodyStatus === 'OFFLINE' && s.detail.includes('Wrapping up') && s.detail.includes('Clock Out when'), s.detail);
  check('A Offline stops the Focus cycle (no timer)', s.timer === null);
  check('A Clock Out enabled while Offline', !s.clockDisabled);
  await pick('ONLINE');
  s = await ui();
  check('A can go back Online from Offline (Clock Out disabled again)', s.status === 'Online' && s.clockDisabled);
  await pick('OFFLINE');
  await click('#clock-button'); await sleep(200);
  s = await ui();
  const f = readData(a);
  check('A Clock Out from Offline → "Clocked out", pill Off shift', s.status === 'Clocked out' && s.pill === 'Off shift' && s.bodyStatus === 'OFF_SHIFT', `${s.status} ${s.pill}`);
  check('A timeline ONLINE,FOCUS,OFFLINE,ONLINE,OFFLINE all closed', seq(f) === 'ONLINE,FOCUS,OFFLINE,ONLINE,OFFLINE' && f.timeline.every((p) => p.endedAt), seq(f));
  check('A Clock In available again after Clock Out', !s.clockDisabled && s.clockText === 'Clock In');
});
// B. Reopen while Offline stays Offline
await session(a, async (ui, pick, click, page) => {
  await click('#clock-button'); await sleep(200);
  await pick('OFFLINE');
});
await session(a, async (ui) => {
  const s = await ui();
  check('B reopened app keeps Offline and Clock Out enabled', s.status === 'Offline' && !s.clockDisabled, `${s.status} ${s.clockDisabled}`);
});
