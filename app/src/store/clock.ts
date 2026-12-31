/**
 * The single app clock. One interval, aligned to the second boundary, drives
 * every visible clock and timer and the engine's TICK. Components subscribe
 * with useNow(); nothing else creates timers.
 */
import { useSyncExternalStore } from 'react';
import { useLife } from './lifeStore';

let now = Date.now();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | null = null;

function emit() {
  now = Date.now();
  // Engine first, so the UI renders the post-transition state.
  useLife.getState().dispatch({ type: 'TICK' });
  listeners.forEach((l) => l());
}

function schedule() {
  timer = setTimeout(() => {
    emit();
    schedule();
  }, 1000 - (Date.now() % 1000) + 5);
}

export function startClock() {
  if (timer) return;
  emit();
  schedule();
  // Catch up immediately when the window regains focus or the PC wakes.
  document.addEventListener('visibilitychange', emit);
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useNow(): number {
  return useSyncExternalStore(subscribe, () => now);
}
