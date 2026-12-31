import { useEffect, type ReactNode } from 'react';
import { formatClock, formatLongDate } from '../core/time';
import { useLife } from '../store/lifeStore';
import { useNow } from '../store/clock';
import { navigate, useRoute, type Route } from '../store/router';
import { Badge } from './common';
import {
  ClockInOutButton,
  SessionControls,
  SessionStatusBadge,
  SessionTimer,
  WorkStatusBadge,
  useCurrentTaskTitle,
} from './controls';

const NAV: Array<{ route: Route; label: string; phase?: string }> = [
  { route: 'dashboard', label: 'Dashboard' },
  { route: 'tasks', label: 'Goals & To-Do' },
  { route: 'sessions', label: 'Session Center' },
  { route: 'schedule', label: 'Schedule' },
  { route: 'notes', label: 'Notes' },
  { route: 'progress', label: 'Progress', phase: 'P2' },
  { route: 'workspace', label: 'Workspace', phase: 'P5' },
  { route: 'music', label: 'Music', phase: 'P5' },
  { route: 'settings', label: 'Settings' },
];

function Sidebar() {
  const route = useRoute();
  return (
    <nav className="sidebar" aria-label="Main">
      <div className="brand">
        <span className="brand-mark">◐</span>
        <div>
          <strong>LIFE OS</strong>
          <small>One life. Two modes.</small>
        </div>
      </div>
      <ul>
        {NAV.map((n) => (
          <li key={n.route}>
            <a href={`#/${n.route}`} className={route === n.route ? 'active' : ''} aria-current={route === n.route ? 'page' : undefined}>
              {n.label}
              {n.phase && <span className="nav-phase" title="Planned for a later phase">{n.phase}</span>}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function PresenceToggle() {
  const presence = useLife((s) => s.presence);
  const setPresence = useLife((s) => s.setPresence);
  return (
    <button
      className="badge-btn"
      onClick={() => setPresence(presence === 'ONLINE' ? 'OFFLINE' : 'ONLINE')}
      title="Presence is your own availability signal. It does not clock you in or out."
    >
      <Badge tone={presence === 'ONLINE' ? 'online' : 'offline'}>{presence === 'ONLINE' ? 'Online' : 'Offline'}</Badge>
    </button>
  );
}

function TopBar() {
  const now = useNow();
  const tz = useLife((s) => s.settings.timeZone);
  return (
    <header className="topbar">
      <div className="clock">
        <span className="clock-time">{formatClock(now, tz)}</span>
        <span className="clock-date">{formatLongDate(now, tz)}</span>
      </div>
      <div className="row gap-m">
        <PresenceToggle />
        <WorkStatusBadge />
        <ClockInOutButton />
      </div>
    </header>
  );
}

/** Mini Focus player: shown while a session exists, on screens that don't already show full session controls. */
function MiniFocus() {
  const session = useLife((s) => s.core.activeSession);
  const route = useRoute();
  const task = useCurrentTaskTitle();
  if (!session || route === 'focus' || route === 'dashboard' || route === 'sessions') return null;
  return (
    <aside className="mini-focus" aria-label="Current session">
      <div className="mini-info">
        <SessionStatusBadge />
        <span className="mini-task" title={task ?? undefined}>{task ?? 'No task linked'}</span>
      </div>
      <SessionTimer size="sm" />
      <SessionControls compact />
      <button className="btn ghost small" onClick={() => navigate('focus')} title="Open full Focus screen">
        ⤢
      </button>
    </aside>
  );
}

function ErrorToast() {
  const err = useLife((s) => s.lastError);
  const clear = useLife((s) => s.clearError);
  useEffect(() => {
    if (!err) return;
    const t = setTimeout(clear, 4000);
    return () => clearTimeout(t);
  }, [err, clear]);
  if (!err) return null;
  return (
    <div className="toast" role="alert" onClick={clear}>
      {err}
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="shell">
      <Sidebar />
      <div className="main">
        <TopBar />
        <main className="content">{children}</main>
      </div>
      <MiniFocus />
      <ErrorToast />
    </div>
  );
}

export function Bare({ children }: { children: ReactNode }) {
  return (
    <div className="bare">
      {children}
      <ErrorToast />
    </div>
  );
}
