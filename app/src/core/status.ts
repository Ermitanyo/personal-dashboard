/**
 * Status DERIVATION. The three status dimensions are calculated from recorded
 * facts and are never stored. See docs/STATUS_STATE_MODEL.md.
 *
 *   A. Presence  — stored separately (user choice), independent of work.
 *   B. Work      — NOT_CLOCKED_IN | CLOCKED_IN (AVAILABLE | CORPORATE_BREAK | LUNCH) | CLOCKED_OUT
 *   C. Session   — NO_SESSION | FOCUS | RESET | PAUSED
 */
import type { Millis, SessionKind, WorkCore } from './types';
import { dateKey } from './time';
import { openBreak, openShift } from './workEngine';

export type WorkStatus = 'NOT_CLOCKED_IN' | 'CLOCKED_IN' | 'CLOCKED_OUT';
export type WorkActivity = 'AVAILABLE' | 'CORPORATE_BREAK' | 'LUNCH';
export type SessionStatus = 'NO_SESSION' | 'FOCUS' | 'RESET' | 'PAUSED';

export interface StatusSnapshot {
  work: WorkStatus;
  /** Only defined while CLOCKED_IN. */
  activity: WorkActivity | null;
  session: SessionStatus;
  /** The paused session's kind, or the running kind. */
  sessionKind: SessionKind | null;
}

export function deriveStatus(core: WorkCore, now: Millis, timeZone: string): StatusSnapshot {
  const shift = openShift(core);
  const s = core.activeSession;
  const session: SessionStatus = !s ? 'NO_SESSION' : s.runningSince === null ? 'PAUSED' : s.kind;

  if (shift) {
    const brk = openBreak(shift);
    return { work: 'CLOCKED_IN', activity: brk ? brk.kind : 'AVAILABLE', session, sessionKind: s?.kind ?? null };
  }

  // CLOCKED_OUT = a shift ended today. NOT_CLOCKED_IN = no completed shift today.
  const today = dateKey(now, timeZone);
  const endedToday = core.shifts.some((sh) => sh.clockOutAt !== null && dateKey(sh.clockOutAt, timeZone) === today);
  return { work: endedToday ? 'CLOCKED_OUT' : 'NOT_CLOCKED_IN', activity: null, session, sessionKind: s?.kind ?? null };
}

export const WORK_LABEL: Record<WorkStatus, string> = {
  NOT_CLOCKED_IN: 'Not clocked in',
  CLOCKED_IN: 'Clocked in',
  CLOCKED_OUT: 'Clocked out',
};

export const ACTIVITY_LABEL: Record<WorkActivity, string> = {
  AVAILABLE: 'Available',
  CORPORATE_BREAK: 'Corporate break',
  LUNCH: 'Lunch',
};

export const SESSION_LABEL: Record<SessionStatus, string> = {
  NO_SESSION: 'No session',
  FOCUS: 'Focus',
  RESET: 'Reset',
  PAUSED: 'Paused',
};
