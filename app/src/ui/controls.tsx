/**
 * Work and session controls. These are the ONLY components that send work
 * commands; the Dashboard, Session Center, Focus screen, and mini player all
 * reuse them, so behaviour is identical everywhere.
 */
import { ACTIVITY_LABEL, SESSION_LABEL, WORK_LABEL } from '../core/status';
import { sessionElapsed, sessionRemaining } from '../core/workEngine';
import { formatTimer } from '../core/time';
import { useLife } from '../store/lifeStore';
import { useNow } from '../store/clock';
import { Badge, toneFor, useStatus } from './common';

export function WorkStatusBadge() {
  const st = useStatus();
  const label =
    st.work === 'CLOCKED_IN' && st.activity ? `${WORK_LABEL.CLOCKED_IN} · ${ACTIVITY_LABEL[st.activity]}` : WORK_LABEL[st.work];
  return (
    <Badge tone={st.work === 'CLOCKED_IN' ? (st.activity === 'AVAILABLE' ? 'work' : toneFor(st)) : 'personal'}>{label}</Badge>
  );
}

export function ClockInOutButton() {
  const st = useStatus();
  const dispatch = useLife((s) => s.dispatch);
  const active = useLife((s) => s.core.activeSession);
  if (st.work === 'CLOCKED_IN') {
    return (
      <button
        className="btn danger"
        onClick={() => {
          const msg =
            active?.context === 'WORK' ? 'Clock out? This will also end the current work session.' : 'Clock out now?';
          if (window.confirm(msg)) dispatch({ type: 'CLOCK_OUT' });
        }}
      >
        Clock Out
      </button>
    );
  }
  return (
    <button className="btn work" onClick={() => dispatch({ type: 'CLOCK_IN' })}>
      Clock In
    </button>
  );
}

export function BreakControls() {
  const st = useStatus();
  const dispatch = useLife((s) => s.dispatch);
  if (st.work !== 'CLOCKED_IN') return null;
  if (st.activity !== 'AVAILABLE') {
    return (
      <button className="btn" onClick={() => dispatch({ type: 'END_BREAK' })}>
        End {st.activity === 'LUNCH' ? 'lunch' : 'break'}
      </button>
    );
  }
  return (
    <div className="row gap-s">
      <button className="btn tone-btn-break" onClick={() => dispatch({ type: 'START_BREAK', kind: 'CORPORATE_BREAK' })}>
        Start break
      </button>
      <button className="btn tone-btn-lunch" onClick={() => dispatch({ type: 'START_BREAK', kind: 'LUNCH' })}>
        Start lunch
      </button>
    </div>
  );
}

export function SessionTimer({ size = 'md' }: { size?: 'sm' | 'md' | 'xl' }) {
  const now = useNow();
  const s = useLife((x) => x.core.activeSession);
  const settings = useLife((x) => x.settings);
  const st = useStatus();
  const remaining = s ? sessionRemaining(s, now) : settings.focusMinutes * 60_000;
  const progress = s ? Math.min(1, sessionElapsed(s, now) / s.plannedMs) : 0;
  return (
    <div className={`timer timer-${size} tone-${s ? toneFor(st) : 'neutral'}`}>
      <div className="timer-digits" aria-live="off">
        {formatTimer(remaining)}
      </div>
      <div className="timer-bar" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
        <div style={{ width: `${progress * 100}%` }} />
      </div>
    </div>
  );
}

export function SessionStatusBadge() {
  const st = useStatus();
  const s = useLife((x) => x.core.activeSession);
  const label = st.session === 'PAUSED' && st.sessionKind ? `${SESSION_LABEL[st.sessionKind]} · paused` : SESSION_LABEL[st.session];
  return (
    <Badge tone={toneFor({ ...st, activity: null })} title={s ? `${s.context === 'WORK' ? 'Work' : 'Personal'} session` : undefined}>
      {label}
      {s ? <span className="muted"> · {s.context === 'WORK' ? 'work' : 'personal'}</span> : null}
    </Badge>
  );
}

export function SessionControls({ compact = false }: { compact?: boolean }) {
  const st = useStatus();
  const s = useLife((x) => x.core.activeSession);
  const dispatch = useLife((x) => x.dispatch);
  const activeTaskId = useLife((x) => x.activeTaskId);
  const onBreak = st.activity === 'CORPORATE_BREAK' || st.activity === 'LUNCH';
  const cls = compact ? 'btn small' : 'btn';

  if (!s) {
    if (onBreak) return <p className="muted small-text">Sessions resume after the {st.activity === 'LUNCH' ? 'lunch' : 'break'}.</p>;
    return (
      <div className="row gap-s">
        <button className={`${cls} focus`} onClick={() => dispatch({ type: 'START_SESSION', kind: 'FOCUS', taskId: activeTaskId })}>
          Start Focus
        </button>
        {!compact && (
          <button className={`${cls} reset`} onClick={() => dispatch({ type: 'START_SESSION', kind: 'RESET', taskId: activeTaskId })}>
            Start Reset
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="row gap-s">
      {s.runningSince === null ? (
        <button className={`${cls} primary`} onClick={() => dispatch({ type: 'RESUME' })}>
          Resume
        </button>
      ) : (
        <button className={cls} onClick={() => dispatch({ type: 'PAUSE' })}>
          Pause
        </button>
      )}
      {s.kind === 'RESET' ? (
        <button className={cls} onClick={() => dispatch({ type: 'SKIP' })}>
          Skip
        </button>
      ) : (
        <button className={cls} onClick={() => dispatch({ type: 'FINISH' })}>
          Finish
        </button>
      )}
    </div>
  );
}

/** Title of the task linked to the active session, else the pinned active task. */
export function useCurrentTaskTitle(): string | null {
  const s = useLife((x) => x.core.activeSession);
  const activeTaskId = useLife((x) => x.activeTaskId);
  const tasks = useLife((x) => x.tasks);
  const id = s ? s.taskId : activeTaskId;
  if (!id) return null;
  return tasks.find((t) => t.id === id)?.title ?? '(deleted task)';
}
