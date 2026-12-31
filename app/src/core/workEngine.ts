/**
 * WORK & SESSION ENGINE — the single place where attendance and Focus/Reset
 * state changes. UI components never mutate shifts or sessions directly; they
 * send a command here. Every rule in docs/STATUS_STATE_MODEL.md maps to code
 * in this file and is covered by workEngine.test.ts.
 *
 * The engine is a pure function: (state, command, context) -> new state.
 * It never reads the real clock; `now` is passed in. That makes every rule
 * testable with exact timestamps.
 */
import type {
  ActiveSession,
  BreakKind,
  BreakTrigger,
  Id,
  Millis,
  SessionKind,
  SessionOutcome,
  SessionSettings,
  Shift,
  WorkCore,
} from './types';
import { MINUTE } from './time';

/** A Focus ending this close to a scheduled break flows straight into the break (rule R2). */
export const BREAK_ALIGN_GRACE_MS = 60_000;
/** An end detected later than this (app was closed/asleep) does not auto-start the next session. */
export const LATE_DETECTION_MS = 5_000;
export const AUTO_CYCLE_MAX_DELAY_MS = 60_000;

export interface ScheduledBreak {
  kind: BreakKind;
  startsAt: Millis;
}

export type WorkCommand =
  | { type: 'CLOCK_IN' }
  | { type: 'CLOCK_OUT' }
  | { type: 'START_BREAK'; kind: BreakKind }
  | { type: 'END_BREAK' }
  | { type: 'START_SESSION'; kind: SessionKind; plannedMs?: number; taskId?: Id | null }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'FINISH' }
  | { type: 'SKIP' }
  /**
   * Periodic check. `scheduledBreak` is the integration point for the unified
   * schedule (Phase 3/4): the scheduler will pass the next corporate break or
   * lunch. Until then the app sends TICK without it.
   */
  | { type: 'TICK'; scheduledBreak?: ScheduledBreak | null };

export interface EngineContext {
  now: Millis;
  settings: SessionSettings;
  newId: () => Id;
}

export type EngineResult = { ok: true; core: WorkCore } | { ok: false; error: string; core: WorkCore };

export const emptyCore = (): WorkCore => ({ shifts: [], activeSession: null, sessionHistory: [] });

// ------------------------------------------------------------------ queries

export function openShift(core: WorkCore): Shift | undefined {
  return core.shifts.find((s) => s.clockOutAt === null);
}

export function openBreak(shift: Shift | undefined) {
  return shift?.breaks.find((b) => b.endedAt === null);
}

/** Running time of a session as of `at`. */
export function sessionElapsed(s: ActiveSession, at: Millis): number {
  return s.accumulatedMs + (s.runningSince !== null ? Math.max(0, at - s.runningSince) : 0);
}

export function sessionRemaining(s: ActiveSession, at: Millis): number {
  return Math.max(0, s.plannedMs - sessionElapsed(s, at));
}

// ------------------------------------------------------------------ helpers

const ok = (core: WorkCore): EngineResult => ({ ok: true, core });
const fail = (core: WorkCore, error: string): EngineResult => ({ ok: false, error, core });

function plannedFor(kind: SessionKind, settings: SessionSettings): number {
  return (kind === 'FOCUS' ? settings.focusMinutes : settings.resetMinutes) * MINUTE;
}

function closeSession(core: WorkCore, endedAt: Millis, outcome: SessionOutcome, now: Millis): WorkCore {
  const s = core.activeSession;
  if (!s) return core;
  const end = Math.max(endedAt, s.startedAt);
  return {
    ...core,
    activeSession: null,
    sessionHistory: [
      ...core.sessionHistory,
      {
        id: s.id,
        kind: s.kind,
        context: s.context,
        shiftId: s.shiftId,
        taskId: s.taskId,
        plannedMs: s.plannedMs,
        actualMs: Math.min(sessionElapsed(s, end), Math.max(0, end - s.startedAt)),
        startedAt: s.startedAt,
        endedAt: end,
        outcome,
        detectedLate: now - end > LATE_DETECTION_MS,
      },
    ],
  };
}

function startSession(
  core: WorkCore,
  kind: SessionKind,
  plannedMs: number,
  taskId: Id | null,
  at: Millis,
  newId: () => Id,
): WorkCore {
  const shift = openShift(core);
  return {
    ...core,
    activeSession: {
      id: newId(),
      kind,
      context: shift ? 'WORK' : 'PERSONAL',
      shiftId: shift?.id ?? null,
      taskId,
      plannedMs,
      startedAt: at,
      accumulatedMs: 0,
      runningSince: at,
    },
  };
}

function updateOpenShift(core: WorkCore, fn: (s: Shift) => Shift): WorkCore {
  return { ...core, shifts: core.shifts.map((s) => (s.clockOutAt === null ? fn(s) : s)) };
}

function beginBreak(
  core: WorkCore,
  kind: BreakKind,
  trigger: BreakTrigger,
  at: Millis,
  scheduledStartAt: Millis | null,
  newId: () => Id,
): WorkCore {
  return updateOpenShift(core, (s) => ({
    ...s,
    breaks: [...s.breaks, { id: newId(), kind, startedAt: at, endedAt: null, trigger, scheduledStartAt }],
  }));
}

const breakOutcome = (kind: BreakKind): SessionOutcome => (kind === 'LUNCH' ? 'ENDED_BY_LUNCH' : 'ENDED_BY_BREAK');

/** Rule R8: after a normal end, auto-cycle starts the opposite session kind. */
function maybeAutoCycle(core: WorkCore, ended: ActiveSession, endedAt: Millis, ctx: EngineContext): WorkCore {
  if (!ctx.settings.autoCycle) return core;
  if (ctx.now - endedAt > AUTO_CYCLE_MAX_DELAY_MS) return core; // don't chain sessions while app was closed
  if (openBreak(openShift(core))) return core;
  const next: SessionKind = ended.kind === 'FOCUS' ? 'RESET' : 'FOCUS';
  return startSession(core, next, plannedFor(next, ctx.settings), ended.taskId, endedAt, ctx.newId);
}

// ------------------------------------------------------------------ engine

export function applyWorkCommand(core: WorkCore, cmd: WorkCommand, ctx: EngineContext): EngineResult {
  const { now } = ctx;
  const shift = openShift(core);
  const brk = openBreak(shift);
  const session = core.activeSession;

  switch (cmd.type) {
    case 'CLOCK_IN': {
      if (shift) return fail(core, 'Already clocked in.');
      return ok({
        ...core,
        shifts: [...core.shifts, { id: ctx.newId(), clockInAt: now, clockOutAt: null, breaks: [], source: 'LOCAL' }],
      });
    }

    case 'CLOCK_OUT': {
      if (!shift) return fail(core, 'Not clocked in.');
      let next = core;
      // Close any open break so it never stays open after the shift.
      if (brk) next = updateOpenShift(next, (s) => ({ ...s, breaks: s.breaks.map((b) => (b.endedAt === null ? { ...b, endedAt: now } : b)) }));
      // Rule R9: Clock Out ends the active WORK session. Personal sessions continue.
      if (session && session.context === 'WORK') next = closeSession(next, now, 'ENDED_BY_CLOCK_OUT', now);
      next = updateOpenShift(next, (s) => ({ ...s, clockOutAt: now }));
      return ok(next);
    }

    case 'START_BREAK': {
      if (!shift) return fail(core, 'Breaks and lunch are only available while clocked in.');
      if (brk) return fail(core, 'A break is already in progress.');
      let next = core;
      // Rule R4: no session continues through a corporate break or lunch.
      if (session) next = closeSession(next, now, breakOutcome(cmd.kind), now);
      return ok(beginBreak(next, cmd.kind, 'MANUAL', now, null, ctx.newId));
    }

    case 'END_BREAK': {
      if (!brk) return fail(core, 'No break in progress.');
      // Rules R6/R7: return to Available / Ready. No session is started automatically.
      return ok(updateOpenShift(core, (s) => ({ ...s, breaks: s.breaks.map((b) => (b.endedAt === null ? { ...b, endedAt: now } : b)) })));
    }

    case 'START_SESSION': {
      if (session) return fail(core, 'A session is already active.');
      if (brk) return fail(core, 'End the corporate break or lunch before starting a session.');
      const planned = cmd.plannedMs ?? plannedFor(cmd.kind, ctx.settings);
      if (!(planned > 0)) return fail(core, 'Session duration must be greater than zero.');
      return ok(startSession(core, cmd.kind, planned, cmd.taskId ?? null, now, ctx.newId));
    }

    case 'PAUSE': {
      if (!session || session.runningSince === null) return fail(core, 'No running session to pause.');
      // Rule R11: pausing creates no break record.
      return ok({ ...core, activeSession: { ...session, accumulatedMs: sessionElapsed(session, now), runningSince: null } });
    }

    case 'RESUME': {
      if (!session || session.runningSince !== null) return fail(core, 'No paused session to resume.');
      return ok({ ...core, activeSession: { ...session, runningSince: now } });
    }

    case 'FINISH': {
      if (!session) return fail(core, 'No active session.');
      const outcome: SessionOutcome = sessionElapsed(session, now) >= session.plannedMs ? 'COMPLETED' : 'ENDED_EARLY';
      return ok(maybeAutoCycle(closeSession(core, now, outcome, now), session, now, ctx));
    }

    case 'SKIP': {
      if (!session) return fail(core, 'No active session.');
      if (session.kind !== 'RESET') return fail(core, 'Only a Reset session can be skipped. Use Finish for Focus.');
      return ok(maybeAutoCycle(closeSession(core, now, 'SKIPPED', now), session, now, ctx));
    }

    case 'TICK':
      return ok(tick(core, cmd.scheduledBreak ?? null, ctx));
  }
}

/**
 * Time-driven transitions:
 *  1. A running session whose planned time has elapsed completes at its exact
 *     planned end (not at the moment we noticed).
 *  2. If that was a Focus ending at (or within the grace window of) a scheduled
 *     break, go straight into the break — no Reset (rules R2/R3).
 *  3. A scheduled break that has begun cuts any active session (rule R4).
 *  4. A scheduled break is recorded at most once (rule R5).
 */
function tick(core: WorkCore, sb: ScheduledBreak | null, ctx: EngineContext): WorkCore {
  const { now } = ctx;
  let next = core;

  const pending = (c: WorkCore): boolean => {
    const sh = openShift(c);
    return !!sb && !!sh && !openBreak(sh) && !sh.breaks.some((b) => b.scheduledStartAt === sb.startsAt);
  };

  // Step 1–2: natural completion.
  const s = next.activeSession;
  if (s && s.runningSince !== null && sessionElapsed(s, now) >= s.plannedMs) {
    const endedAt = s.runningSince + (s.plannedMs - s.accumulatedMs);
    const breakBeganBeforeEnd = sb !== null && pending(next) && sb.startsAt < endedAt && sb.startsAt <= now;
    if (!breakBeganBeforeEnd) {
      next = closeSession(next, endedAt, 'COMPLETED', now);
      if (
        sb !== null &&
        s.kind === 'FOCUS' &&
        pending(next) &&
        sb.startsAt >= endedAt &&
        sb.startsAt - endedAt <= BREAK_ALIGN_GRACE_MS
      ) {
        next = beginBreak(next, sb.kind, 'SCHEDULED', endedAt, sb.startsAt, ctx.newId);
      } else {
        next = maybeAutoCycle(next, s, endedAt, ctx);
      }
    }
  }

  // Step 3: a scheduled break that has started takes priority over any session.
  const shiftNow = openShift(next);
  if (sb && shiftNow && sb.startsAt <= now && pending(next)) {
    // Never record a break as starting before Clock In.
    const at = Math.max(sb.startsAt, shiftNow.clockInAt);
    if (next.activeSession) next = closeSession(next, at, breakOutcome(sb.kind), now);
    next = beginBreak(next, sb.kind, 'SCHEDULED', at, sb.startsAt, ctx.newId);
  }

  return next;
}
