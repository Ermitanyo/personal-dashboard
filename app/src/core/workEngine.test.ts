import { describe, expect, it } from 'vitest';
import { applyWorkCommand, emptyCore, openBreak, openShift, type WorkCommand } from './workEngine';
import { deriveStatus } from './status';
import type { SessionSettings, WorkCore } from './types';
import { MINUTE } from './time';

const T0 = Date.UTC(2026, 11, 31, 9, 0, 0); // 09:00 UTC
const settings: SessionSettings = { focusMinutes: 50, resetMinutes: 10, autoCycle: false };

/** Small harness: apply a sequence of [minutesAfterT0, command] steps. */
function run(steps: Array<[number, WorkCommand]>, s: SessionSettings = settings, start: WorkCore = emptyCore()) {
  let n = 0;
  const newId = () => `id${++n}`;
  let core = start;
  const errors: string[] = [];
  for (const [min, cmd] of steps) {
    const r = applyWorkCommand(core, cmd, { now: T0 + min * MINUTE, settings: s, newId });
    if (!r.ok) errors.push(r.error);
    core = r.core;
  }
  return { core, errors };
}
const status = (core: WorkCore, min: number) => deriveStatus(core, T0 + min * MINUTE, 'UTC');

describe('Clock In / Clock Out', () => {
  it('T01 clock in activates work mode', () => {
    const { core } = run([[0, { type: 'CLOCK_IN' }]]);
    expect(status(core, 0)).toMatchObject({ work: 'CLOCKED_IN', activity: 'AVAILABLE', session: 'NO_SESSION' });
    expect(core.shifts[0]?.source).toBe('LOCAL');
  });

  it('T02 duplicate clock in is rejected (no duplicate shifts)', () => {
    const { core, errors } = run([[0, { type: 'CLOCK_IN' }], [1, { type: 'CLOCK_IN' }]]);
    expect(core.shifts).toHaveLength(1);
    expect(errors).toHaveLength(1);
  });

  it('T03 clock out → CLOCKED_OUT for the rest of the day; NOT_CLOCKED_IN before any shift', () => {
    expect(status(emptyCore(), 0).work).toBe('NOT_CLOCKED_IN');
    const { core } = run([[0, { type: 'CLOCK_IN' }], [480, { type: 'CLOCK_OUT' }]]);
    expect(status(core, 481).work).toBe('CLOCKED_OUT');
    expect(status(core, 24 * 60).work).toBe('NOT_CLOCKED_IN'); // next day
  });

  it('T04 clock out ends the active WORK session (R9) and preserves history (R10)', () => {
    const { core } = run([[0, { type: 'CLOCK_IN' }], [1, { type: 'START_SESSION', kind: 'FOCUS' }], [21, { type: 'CLOCK_OUT' }]]);
    expect(core.activeSession).toBeNull();
    expect(core.sessionHistory[0]).toMatchObject({ outcome: 'ENDED_BY_CLOCK_OUT', actualMs: 20 * MINUTE, context: 'WORK' });
  });

  it('T05 clock out closes an open break', () => {
    const { core } = run([[0, { type: 'CLOCK_IN' }], [60, { type: 'START_BREAK', kind: 'LUNCH' }], [70, { type: 'CLOCK_OUT' }]]);
    expect(core.shifts[0]?.breaks[0]?.endedAt).toBe(T0 + 70 * MINUTE);
  });

  it('T06 clock out does not end a PERSONAL session (one life, two modes)', () => {
    const { core } = run([[0, { type: 'START_SESSION', kind: 'FOCUS' }], [5, { type: 'CLOCK_IN' }], [10, { type: 'CLOCK_OUT' }]]);
    expect(core.activeSession?.context).toBe('PERSONAL');
  });
});

describe('Focus / Reset sessions', () => {
  it('T07 session context is WORK when clocked in, PERSONAL otherwise', () => {
    expect(run([[0, { type: 'START_SESSION', kind: 'FOCUS' }]]).core.activeSession?.context).toBe('PERSONAL');
    expect(run([[0, { type: 'CLOCK_IN' }], [0, { type: 'START_SESSION', kind: 'FOCUS' }]]).core.activeSession?.context).toBe('WORK');
  });

  it('T08 only one active session at a time', () => {
    const { core, errors } = run([[0, { type: 'START_SESSION', kind: 'FOCUS' }], [1, { type: 'START_SESSION', kind: 'RESET' }]]);
    expect(core.activeSession?.kind).toBe('FOCUS');
    expect(errors).toHaveLength(1);
  });

  it('T09 pause/resume excludes paused time and creates no break record (R11)', () => {
    const { core } = run([
      [0, { type: 'CLOCK_IN' }],
      [0, { type: 'START_SESSION', kind: 'FOCUS' }],
      [10, { type: 'PAUSE' }],
    ]);
    expect(status(core, 15)).toMatchObject({ session: 'PAUSED', activity: 'AVAILABLE' });
    expect(openShift(core)?.breaks).toHaveLength(0);
    const r = run([[30, { type: 'RESUME' }], [70, { type: 'TICK' }]], settings, core).core;
    // 10 min before pause + 40 min after resume at 30 = done at 70
    expect(r.sessionHistory[0]).toMatchObject({ outcome: 'COMPLETED', actualMs: 50 * MINUTE, endedAt: T0 + 70 * MINUTE });
  });

  it('T10 natural completion is recorded at the exact planned end, even if noticed late', () => {
    const { core } = run([[0, { type: 'START_SESSION', kind: 'FOCUS' }], [120, { type: 'TICK' }]]);
    expect(core.sessionHistory[0]).toMatchObject({ endedAt: T0 + 50 * MINUTE, detectedLate: true, outcome: 'COMPLETED' });
  });

  it('T11 finish early → ENDED_EARLY; skip is only allowed for Reset', () => {
    const a = run([[0, { type: 'START_SESSION', kind: 'FOCUS' }], [20, { type: 'FINISH' }]]);
    expect(a.core.sessionHistory[0]?.outcome).toBe('ENDED_EARLY');
    const b = run([[0, { type: 'START_SESSION', kind: 'FOCUS' }], [20, { type: 'SKIP' }]]);
    expect(b.errors).toHaveLength(1);
    const c = run([[0, { type: 'START_SESSION', kind: 'RESET' }], [2, { type: 'SKIP' }]]);
    expect(c.core.sessionHistory[0]?.outcome).toBe('SKIPPED');
  });

  it('T12 auto-cycle: Focus → Reset → Focus (R8)', () => {
    const auto = { ...settings, autoCycle: true };
    const a = run([[0, { type: 'START_SESSION', kind: 'FOCUS' }], [50, { type: 'TICK' }]], auto);
    expect(a.core.activeSession).toMatchObject({ kind: 'RESET', startedAt: T0 + 50 * MINUTE });
    const b = run([[60, { type: 'TICK' }]], auto, a.core);
    expect(b.core.activeSession).toMatchObject({ kind: 'FOCUS', startedAt: T0 + 60 * MINUTE });
  });

  it('T13 auto-cycle does not chain sessions after the app was closed (interruption)', () => {
    const auto = { ...settings, autoCycle: true };
    const { core } = run([[0, { type: 'START_SESSION', kind: 'FOCUS' }], [300, { type: 'TICK' }]], auto);
    expect(core.activeSession).toBeNull();
    expect(core.sessionHistory).toHaveLength(1);
  });
});

describe('Corporate break / lunch coordination', () => {
  it('T14 manual break ends the active Focus (R4) and is distinct from Reset', () => {
    const { core } = run([[0, { type: 'CLOCK_IN' }], [0, { type: 'START_SESSION', kind: 'FOCUS' }], [30, { type: 'START_BREAK', kind: 'CORPORATE_BREAK' }]]);
    expect(core.sessionHistory[0]?.outcome).toBe('ENDED_BY_BREAK');
    expect(status(core, 31)).toMatchObject({ activity: 'CORPORATE_BREAK', session: 'NO_SESSION' });
  });

  it('T15 breaks require clock in; no overlapping breaks (R5)', () => {
    expect(run([[0, { type: 'START_BREAK', kind: 'LUNCH' }]]).errors).toHaveLength(1);
    const { core, errors } = run([[0, { type: 'CLOCK_IN' }], [1, { type: 'START_BREAK', kind: 'LUNCH' }], [2, { type: 'START_BREAK', kind: 'CORPORATE_BREAK' }]]);
    expect(errors).toHaveLength(1);
    expect(openShift(core)?.breaks).toHaveLength(1);
  });

  it('T16 no session can start during a break; ending a break returns to Available (R6/R7)', () => {
    const a = run([[0, { type: 'CLOCK_IN' }], [1, { type: 'START_BREAK', kind: 'LUNCH' }], [2, { type: 'START_SESSION', kind: 'FOCUS' }]]);
    expect(a.errors).toHaveLength(1);
    const b = run([[60, { type: 'END_BREAK' }]], settings, a.core);
    expect(status(b.core, 61)).toMatchObject({ activity: 'AVAILABLE', session: 'NO_SESSION' });
  });

  it('T17 Focus ending exactly at a scheduled break → straight into break, no Reset (R2/R3)', () => {
    const auto = { ...settings, autoCycle: true };
    const sb = { kind: 'CORPORATE_BREAK' as const, startsAt: T0 + 50 * MINUTE };
    const { core } = run([[0, { type: 'CLOCK_IN' }], [0, { type: 'START_SESSION', kind: 'FOCUS' }], [50, { type: 'TICK', scheduledBreak: sb }]], auto);
    expect(core.activeSession).toBeNull();
    expect(core.sessionHistory[0]?.outcome).toBe('COMPLETED');
    expect(openBreak(openShift(core))).toMatchObject({ trigger: 'SCHEDULED', startedAt: T0 + 50 * MINUTE });
  });

  it('T18 a scheduled break starting mid-Focus ends the Focus at the break start (R4)', () => {
    const sb = { kind: 'LUNCH' as const, startsAt: T0 + 30 * MINUTE };
    const { core } = run([[0, { type: 'CLOCK_IN' }], [0, { type: 'START_SESSION', kind: 'FOCUS' }], [31, { type: 'TICK', scheduledBreak: sb }]]);
    expect(core.sessionHistory[0]).toMatchObject({ outcome: 'ENDED_BY_LUNCH', endedAt: T0 + 30 * MINUTE, actualMs: 30 * MINUTE });
    expect(openBreak(openShift(core))?.kind).toBe('LUNCH');
  });

  it('T19 a scheduled break is recorded once, even after the user ends it early (R5)', () => {
    const sb = { kind: 'CORPORATE_BREAK' as const, startsAt: T0 + 30 * MINUTE };
    const { core } = run([
      [0, { type: 'CLOCK_IN' }],
      [30, { type: 'TICK', scheduledBreak: sb }],
      [31, { type: 'TICK', scheduledBreak: sb }],
      [35, { type: 'END_BREAK' }],
      [36, { type: 'TICK', scheduledBreak: sb }],
    ]);
    expect(openShift(core)?.breaks).toHaveLength(1);
    expect(status(core, 36).activity).toBe('AVAILABLE');
  });

  it('T20 auto-cycled Reset is cut by a later scheduled break (no overlap)', () => {
    const auto = { ...settings, autoCycle: true };
    const sb = { kind: 'CORPORATE_BREAK' as const, startsAt: T0 + 55 * MINUTE };
    const a = run([[0, { type: 'CLOCK_IN' }], [0, { type: 'START_SESSION', kind: 'FOCUS' }], [50, { type: 'TICK', scheduledBreak: sb }]], auto);
    expect(a.core.activeSession?.kind).toBe('RESET'); // break is 5 min away (> grace)
    const b = run([[55, { type: 'TICK', scheduledBreak: sb }]], auto, a.core);
    expect(b.core.sessionHistory[1]).toMatchObject({ kind: 'RESET', outcome: 'ENDED_BY_BREAK', endedAt: T0 + 55 * MINUTE });
    expect(openBreak(openShift(b.core))?.startedAt).toBe(T0 + 55 * MINUTE);
  });

  it('T21 a scheduled break that began before Clock In is recorded from Clock In', () => {
    const sb = { kind: 'LUNCH' as const, startsAt: T0 };
    const { core } = run([[10, { type: 'CLOCK_IN' }], [11, { type: 'TICK', scheduledBreak: sb }]]);
    expect(openBreak(openShift(core))?.startedAt).toBe(T0 + 10 * MINUTE);
  });
});
