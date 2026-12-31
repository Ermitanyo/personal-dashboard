/**
 * Read-only views over stored records. The Dashboard uses these instead of
 * keeping its own copies of tasks, events, or statistics.
 */
import type { Goal, Millis, ScheduleEvent, Task, WorkCore } from './types';
import { DAY, compareDateKeys, dateKey, startOfDay } from './time';
import { sessionElapsed } from './workEngine';

const PRIORITY_RANK = { HIGH: 0, MEDIUM: 1, LOW: 2 } as const;

export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort(
    (a, b) =>
      Number(a.status === 'DONE') - Number(b.status === 'DONE') ||
      PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
      (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') ||
      a.createdAt - b.createdAt,
  );
}

/** Today's to-do: open tasks due today or earlier, tasks in progress, and tasks completed today. */
export function todaysTasks(tasks: Task[], now: Millis, timeZone: string): Task[] {
  const today = dateKey(now, timeZone);
  return sortTasks(
    tasks.filter((t) => {
      if (t.status === 'DONE') return t.completedAt !== null && dateKey(t.completedAt, timeZone) === today;
      if (t.status === 'IN_PROGRESS') return true;
      return t.dueDate !== null && compareDateKeys(t.dueDate, today) <= 0;
    }),
  );
}

export function isOverdue(t: Task, now: Millis, timeZone: string): boolean {
  return t.status !== 'DONE' && t.dueDate !== null && compareDateKeys(t.dueDate, dateKey(now, timeZone)) < 0;
}

export interface GoalProgress {
  done: number;
  total: number;
}

/** Progress is based only on linked tasks — no invented percentages. */
export function goalProgress(goal: Goal, tasks: Task[]): GoalProgress {
  const linked = tasks.filter((t) => t.goalId === goal.id);
  return { done: linked.filter((t) => t.status === 'DONE').length, total: linked.length };
}

/** Events that have not ended yet and start within `days` days. */
export function upcomingEvents(events: ScheduleEvent[], now: Millis, days = 7): ScheduleEvent[] {
  const limit = now + days * DAY;
  return events.filter((e) => e.end > now && e.start < limit).sort((a, b) => a.start - b.start);
}

export interface TodayStats {
  focusMs: number;
  focusSessions: number;
  workedMs: number;
  breakMs: number;
  tasksDone: number;
}

/** Overlap of [start, end) with the local calendar day containing `now`. */
function overlapToday(start: Millis, end: Millis, now: Millis, timeZone: string): number {
  return Math.max(0, Math.min(end, now) - Math.max(start, startOfDay(now, timeZone)));
}

export function todayStats(core: WorkCore, tasks: Task[], now: Millis, timeZone: string): TodayStats {
  const today = dateKey(now, timeZone);
  let focusMs = 0;
  let focusSessions = 0;
  for (const r of core.sessionHistory) {
    if (r.kind === 'FOCUS' && dateKey(r.endedAt, timeZone) === today) {
      focusMs += r.actualMs;
      focusSessions += 1;
    }
  }
  const a = core.activeSession;
  if (a && a.kind === 'FOCUS') focusMs += sessionElapsed(a, now);

  let workedMs = 0;
  let breakMs = 0;
  for (const sh of core.shifts) {
    const shiftMs = overlapToday(sh.clockInAt, sh.clockOutAt ?? now, now, timeZone);
    if (shiftMs === 0) continue;
    let b = 0;
    for (const br of sh.breaks) b += overlapToday(br.startedAt, br.endedAt ?? now, now, timeZone);
    workedMs += shiftMs - b;
    breakMs += b;
  }

  const tasksDone = tasks.filter((t) => t.completedAt !== null && t.status === 'DONE' && dateKey(t.completedAt, timeZone) === today).length;
  return { focusMs, focusSessions, workedMs, breakMs, tasksDone };
}
