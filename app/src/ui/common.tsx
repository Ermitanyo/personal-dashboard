import type { ReactNode } from 'react';
import { deriveStatus, type StatusSnapshot } from '../core/status';
import { useLife } from '../store/lifeStore';
import { useNow } from '../store/clock';
import { navigate, type Route } from '../store/router';

/** Current derived status (presence is separate: useLife(s => s.presence)). */
export function useStatus(): StatusSnapshot {
  const now = useNow();
  const core = useLife((s) => s.core);
  const tz = useLife((s) => s.settings.timeZone);
  return deriveStatus(core, now, tz);
}

export type Tone = 'neutral' | 'personal' | 'work' | 'focus' | 'reset' | 'break' | 'lunch' | 'paused' | 'online' | 'offline';

/** Maps the status dimensions to one visual tone, most specific first. */
export function toneFor(st: StatusSnapshot): Tone {
  if (st.activity === 'CORPORATE_BREAK') return 'break';
  if (st.activity === 'LUNCH') return 'lunch';
  if (st.session === 'PAUSED') return 'paused';
  if (st.session === 'FOCUS') return 'focus';
  if (st.session === 'RESET') return 'reset';
  return st.work === 'CLOCKED_IN' ? 'work' : 'personal';
}

export function Badge({ tone, children, title }: { tone: Tone; children: ReactNode; title?: string }) {
  return (
    <span className={`badge tone-${tone}`} title={title}>
      <span className="dot" aria-hidden />
      {children}
    </span>
  );
}

export function Card({
  title,
  action,
  children,
  className = '',
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`card ${className}`}>
      <header className="card-head">
        <h2>{title}</h2>
        {action}
      </header>
      <div className="card-body">{children}</div>
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}

/** Honest marker for features that belong to a later phase. */
export function Planned({ phase, children }: { phase: string; children: ReactNode }) {
  return (
    <div className="planned">
      <span className="planned-tag">{phase}</span>
      <p>{children}</p>
    </div>
  );
}

export function LinkButton({ to, children }: { to: Route; children: ReactNode }) {
  return (
    <button className="btn ghost small" onClick={() => navigate(to)}>
      {children}
    </button>
  );
}
