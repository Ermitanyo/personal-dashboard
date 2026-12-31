/** Minimal hash router: #/dashboard, #/tasks, #/focus ... (no extra dependency). */
import { useSyncExternalStore } from 'react';

export const ROUTES = [
  'dashboard',
  'tasks',
  'sessions',
  'schedule',
  'progress',
  'notes',
  'workspace',
  'music',
  'settings',
  'focus',
] as const;
export type Route = (typeof ROUTES)[number];

function current(): Route {
  const h = window.location.hash.replace(/^#\/?/, '');
  return (ROUTES as readonly string[]).includes(h) ? (h as Route) : 'dashboard';
}

function subscribe(l: () => void) {
  window.addEventListener('hashchange', l);
  return () => window.removeEventListener('hashchange', l);
}

export function useRoute(): Route {
  return useSyncExternalStore(subscribe, current);
}

export function navigate(r: Route) {
  window.location.hash = `/${r}`;
}
