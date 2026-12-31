/**
 * Core domain types for LIFE OS.
 *
 * Design rule: we store FACTS (shifts, breaks, sessions, tasks...) and DERIVE
 * statuses from them (see status.ts). Storing a separate "status" field next to
 * the facts would allow the two to disagree; deriving makes that impossible.
 */

export type Id = string;
/** Milliseconds since the Unix epoch (UTC). All persisted timestamps use this. */
export type Millis = number;

// ---------------------------------------------------------------- Presence
export type Presence = 'ONLINE' | 'OFFLINE';

// ---------------------------------------------------------------- Attendance
export type BreakKind = 'CORPORATE_BREAK' | 'LUNCH';
export type BreakTrigger = 'MANUAL' | 'SCHEDULED';

export interface BreakRecord {
  id: Id;
  kind: BreakKind;
  startedAt: Millis;
  endedAt: Millis | null; // null = break in progress
  trigger: BreakTrigger;
  /** For scheduled breaks: the schedule's start time. Used to prevent duplicate records. */
  scheduledStartAt: Millis | null;
}

/** One Clock In → Clock Out period. Recorded locally; NOT verified corporate attendance. */
export interface Shift {
  id: Id;
  clockInAt: Millis;
  clockOutAt: Millis | null; // null = currently clocked in
  breaks: BreakRecord[];
  source: 'LOCAL';
}

// ---------------------------------------------------------------- Sessions
export type SessionKind = 'FOCUS' | 'RESET';
/** WORK if the session started while clocked in, otherwise PERSONAL. */
export type SessionContext = 'WORK' | 'PERSONAL';

export interface ActiveSession {
  id: Id;
  kind: SessionKind;
  context: SessionContext;
  shiftId: Id | null;
  taskId: Id | null;
  plannedMs: number;
  startedAt: Millis;
  /** Running time accumulated before the most recent pause. */
  accumulatedMs: number;
  /** When the current running stretch began; null means PAUSED. */
  runningSince: Millis | null;
}

export type SessionOutcome =
  | 'COMPLETED' // ran for its full planned duration
  | 'ENDED_EARLY' // user finished before the planned duration
  | 'SKIPPED' // reset skipped by the user
  | 'ENDED_BY_BREAK' // a corporate break began
  | 'ENDED_BY_LUNCH' // lunch began
  | 'ENDED_BY_CLOCK_OUT';

export interface SessionRecord {
  id: Id;
  kind: SessionKind;
  context: SessionContext;
  shiftId: Id | null;
  taskId: Id | null;
  plannedMs: number;
  actualMs: number;
  startedAt: Millis;
  endedAt: Millis;
  outcome: SessionOutcome;
  /** True when the end was detected well after it happened (e.g. app was closed). */
  detectedLate: boolean;
}

/** Everything the work/session engine owns. */
export interface WorkCore {
  shifts: Shift[];
  activeSession: ActiveSession | null;
  sessionHistory: SessionRecord[];
}

export interface SessionSettings {
  focusMinutes: number;
  resetMinutes: number;
  /** After a normal end, automatically start the next Focus/Reset. */
  autoCycle: boolean;
}

// ---------------------------------------------------------------- Productivity
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';

export interface Task {
  id: Id;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  /** Local calendar date, YYYY-MM-DD. */
  dueDate: string | null;
  goalId: Id | null;
  createdAt: Millis;
  completedAt: Millis | null;
}

export type GoalHorizon = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'YEARLY' | 'LONG_TERM';
export type GoalStatus = 'ACTIVE' | 'ACHIEVED' | 'ARCHIVED';

export interface Goal {
  id: Id;
  title: string;
  description: string;
  horizon: GoalHorizon;
  targetDate: string | null;
  status: GoalStatus;
  createdAt: Millis;
}

// ---------------------------------------------------------------- Schedule
export type ScheduleLayer = 'PERSONAL' | 'WORK';
export type EventCategory =
  | 'APPOINTMENT'
  | 'EVENT'
  | 'BIRTHDAY'
  | 'ANNIVERSARY'
  | 'CELEBRATION'
  | 'REMINDER'
  | 'MEETING'
  | 'WORK_EVENT';

export interface ScheduleEvent {
  id: Id;
  title: string;
  description: string;
  layer: ScheduleLayer;
  category: EventCategory;
  start: Millis;
  end: Millis;
  source: 'LOCAL';
}

// ---------------------------------------------------------------- Notes
export interface Note {
  id: Id;
  body: string;
  pinned: boolean;
  createdAt: Millis;
  updatedAt: Millis;
}
