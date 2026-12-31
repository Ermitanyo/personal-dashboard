/**
 * Centralized time helpers. Every screen formats time through these functions
 * so the clock, schedule, sessions, and attendance agree on dates.
 */
import type { Millis } from './types';

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

export function systemTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

const keyFormatters = new Map<string, Intl.DateTimeFormat>();

/** Calendar date (YYYY-MM-DD) of an instant in the given time zone. */
export function dateKey(ms: Millis, timeZone: string): string {
  let f = keyFormatters.get(timeZone);
  if (!f) {
    // en-CA formats dates as YYYY-MM-DD.
    f = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
    keyFormatters.set(timeZone, f);
  }
  return f.format(ms);
}

export function formatClock(ms: Millis, timeZone: string): string {
  return new Intl.DateTimeFormat(undefined, { timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(ms);
}

export function formatTime(ms: Millis, timeZone: string): string {
  return new Intl.DateTimeFormat(undefined, { timeZone, hour: '2-digit', minute: '2-digit' }).format(ms);
}

export function formatLongDate(ms: Millis, timeZone: string): string {
  return new Intl.DateTimeFormat(undefined, { timeZone, weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(ms);
}

export function formatDayLabel(ms: Millis, timeZone: string): string {
  return new Intl.DateTimeFormat(undefined, { timeZone, weekday: 'short', month: 'short', day: 'numeric' }).format(ms);
}

/** "1h 05m", "12m", "0m" */
export function formatDuration(ms: number): string {
  const totalMin = Math.floor(Math.max(0, ms) / MINUTE);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
}

/** Countdown display: "24:59" or "1:04:59". Rounds up so 0.4s left shows 00:01. */
export function formatTimer(ms: number): string {
  const total = Math.ceil(Math.max(0, ms) / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Instant of local midnight (start of the calendar day containing `ms`) in `timeZone`. */
export function startOfDay(ms: Millis, timeZone: string): Millis {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(ms);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  let start = ms - ((get('hour') * 60 + get('minute')) * 60 + get('second')) * 1000 - (ms % 1000);
  // Correct by one hour if a DST change happened between midnight and `ms`.
  const key = dateKey(ms, timeZone);
  if (dateKey(start, timeZone) !== key) start += HOUR;
  else if (dateKey(start - 1, timeZone) === key) start -= HOUR;
  return start;
}

/** Compare two YYYY-MM-DD keys lexicographically (valid for this format). */
export function compareDateKeys(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
