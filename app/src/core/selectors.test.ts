import { describe, expect, it } from 'vitest';
import { goalProgress, todayStats, todaysTasks, upcomingEvents } from './selectors';
import { dateKey, formatTimer, startOfDay, HOUR, MINUTE } from './time';
import type { Goal, ScheduleEvent, Task, WorkCore } from './types';

const NOW = Date.UTC(2026, 11, 31, 15, 0, 0);
const tz = 'UTC';

const task = (p: Partial<Task>): Task => ({
  id: Math.random().toString(),
  title: 't',
  description: '',
  status: 'TODO',
  priority: 'MEDIUM',
  dueDate: null,
  goalId: null,
  createdAt: 0,
  completedAt: null,
  ...p,
});

describe('time helpers', () => {
  it('dateKey respects the time zone', () => {
    const lateUtc = Date.UTC(2026, 11, 31, 23, 30);
    expect(dateKey(lateUtc, 'UTC')).toBe('2026-12-31');
    expect(dateKey(lateUtc, 'Asia/Manila')).toBe('2027-01-01');
  });
  it('startOfDay returns local midnight', () => {
    expect(startOfDay(NOW, 'UTC')).toBe(Date.UTC(2026, 11, 31));
    expect(dateKey(startOfDay(NOW, 'America/New_York'), 'America/New_York')).toBe('2026-12-31');
  });
  it('formatTimer rounds up and handles hours', () => {
    expect(formatTimer(400)).toBe('00:01');
    expect(formatTimer(HOUR + 61_000)).toBe('1:01:01');
  });
});

describe('selectors', () => {
  it("today's tasks = due/overdue, in progress, and completed today", () => {
    const list = todaysTasks(
      [
        task({ title: 'due today', dueDate: '2026-12-31' }),
        task({ title: 'overdue', dueDate: '2026-12-01' }),
        task({ title: 'future', dueDate: '2027-02-01' }),
        task({ title: 'undated' }),
        task({ title: 'wip', status: 'IN_PROGRESS' }),
        task({ title: 'done today', status: 'DONE', completedAt: NOW - HOUR }),
        task({ title: 'done earlier', status: 'DONE', completedAt: NOW - 48 * HOUR }),
      ],
      NOW,
      tz,
    ).map((t) => t.title);
    expect(list.sort()).toEqual(['done today', 'due today', 'overdue', 'wip'].sort());
  });

  it('goal progress counts linked tasks only', () => {
    const g = { id: 'g' } as Goal;
    expect(goalProgress(g, [task({ goalId: 'g', status: 'DONE' }), task({ goalId: 'g' }), task({})])).toEqual({ done: 1, total: 2 });
  });

  it('upcoming events excludes ended and far-future events', () => {
    const ev = (title: string, start: number, end: number) => ({ title, start, end }) as ScheduleEvent;
    const out = upcomingEvents([ev('past', NOW - 2 * HOUR, NOW - HOUR), ev('now', NOW - HOUR, NOW + HOUR), ev('far', NOW + 30 * 24 * HOUR, NOW + 31 * 24 * HOUR)], NOW);
    expect(out.map((e) => e.title)).toEqual(['now']);
  });

  it('today stats: worked time excludes breaks; focus includes the active session', () => {
    const core: WorkCore = {
      shifts: [
        {
          id: 's',
          clockInAt: NOW - 6 * HOUR,
          clockOutAt: null,
          source: 'LOCAL',
          breaks: [{ id: 'b', kind: 'LUNCH', startedAt: NOW - 3 * HOUR, endedAt: NOW - 2 * HOUR, trigger: 'MANUAL', scheduledStartAt: null }],
        },
      ],
      activeSession: { id: 'a', kind: 'FOCUS', context: 'WORK', shiftId: 's', taskId: null, plannedMs: 50 * MINUTE, startedAt: NOW - 10 * MINUTE, accumulatedMs: 0, runningSince: NOW - 10 * MINUTE },
      sessionHistory: [
        { id: 'r', kind: 'FOCUS', context: 'WORK', shiftId: 's', taskId: null, plannedMs: 50 * MINUTE, actualMs: 50 * MINUTE, startedAt: NOW - 5 * HOUR, endedAt: NOW - 5 * HOUR + 50 * MINUTE, outcome: 'COMPLETED', detectedLate: false },
      ],
    };
    const s = todayStats(core, [], NOW, tz);
    expect(s.workedMs).toBe(5 * HOUR);
    expect(s.breakMs).toBe(HOUR);
    expect(s.focusMs).toBe(60 * MINUTE);
    expect(s.focusSessions).toBe(1);
  });
});
