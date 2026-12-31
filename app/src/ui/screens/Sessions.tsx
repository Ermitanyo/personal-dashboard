import { useEffect } from 'react';
import type { SessionOutcome } from '../../core/types';
import { formatDayLabel, formatDuration, formatTime } from '../../core/time';
import { SESSION_LABEL, ACTIVITY_LABEL } from '../../core/status';
import { useLife } from '../../store/lifeStore';
import { navigate } from '../../store/router';
import { Card, Empty, Planned, useStatus } from '../common';
import { SessionControls, SessionStatusBadge, SessionTimer, WorkStatusBadge, useCurrentTaskTitle } from '../controls';

const OUTCOME_LABEL: Record<SessionOutcome, string> = {
  COMPLETED: 'completed',
  ENDED_EARLY: 'ended early',
  SKIPPED: 'skipped',
  ENDED_BY_BREAK: 'ended by break',
  ENDED_BY_LUNCH: 'ended by lunch',
  ENDED_BY_CLOCK_OUT: 'ended by clock out',
};

function DurationSettings() {
  const settings = useLife((s) => s.settings);
  const update = useLife((s) => s.updateSettings);
  const active = useLife((s) => s.core.activeSession);
  const clamp = (v: number) => Math.min(240, Math.max(1, Math.round(v) || 1));
  return (
    <div className="stack gap-s">
      <div className="row gap-m">
        <label className="field">Focus (min)
          <input type="number" min={1} max={240} value={settings.focusMinutes} onChange={(e) => update({ focusMinutes: clamp(Number(e.target.value)) })} />
        </label>
        <label className="field">Reset (min)
          <input type="number" min={1} max={240} value={settings.resetMinutes} onChange={(e) => update({ resetMinutes: clamp(Number(e.target.value)) })} />
        </label>
        <label className="toggle"><input type="checkbox" checked={settings.autoCycle} onChange={(e) => update({ autoCycle: e.target.checked })} /> Auto-cycle Focus ↔ Reset</label>
      </div>
      {active && <p className="muted small-text">Changes apply to the next session; the current one keeps its planned length.</p>}
      <p className="fine-print">
        Defaults (45 / 10) are a neutral starting point, not a claimed method. The Justin Sung–associated approach has not been
        researched yet and is not implemented — see the Phase 3 research task.
      </p>
    </div>
  );
}

export function SessionsScreen() {
  const history = useLife((s) => s.core.sessionHistory);
  const tasks = useLife((s) => s.tasks);
  const tz = useLife((s) => s.settings.timeZone);
  const task = useCurrentTaskTitle();
  const recent = [...history].reverse().slice(0, 30);
  return (
    <div className="page">
      <h1>Session Center</h1>
      <p className="lede"><strong>Focus</strong> is concentrated work. <strong>Reset</strong> is a short recovery before the next Focus. Neither is a corporate break.</p>
      <div className="two-col">
        <Card title="Current session" action={<SessionStatusBadge />}>
          <SessionTimer size="md" />
          <p><span className="kv-k">Task</span> <span className="kv-v">{task ?? <span className="muted">none</span>}</span></p>
          <div className="row gap-s"><SessionControls /><button className="btn ghost" onClick={() => navigate('focus')}>Full screen</button></div>
        </Card>
        <Card title="Durations">
          <DurationSettings />
        </Card>
      </div>
      <Card title="History">
        {recent.length === 0 ? <Empty>No sessions yet.</Empty> : (
          <table className="table">
            <thead><tr><th>Day</th><th>Start</th><th>Type</th><th>Context</th><th>Length</th><th>Outcome</th><th>Task</th></tr></thead>
            <tbody>
              {recent.map((r) => (
                <tr key={r.id}>
                  <td>{formatDayLabel(r.startedAt, tz)}</td>
                  <td>{formatTime(r.startedAt, tz)}</td>
                  <td><span className={`chip tone-${r.kind.toLowerCase()}`}>{SESSION_LABEL[r.kind]}</span></td>
                  <td>{r.context.toLowerCase()}</td>
                  <td>{formatDuration(r.actualMs)} / {formatDuration(r.plannedMs)}</td>
                  <td>{OUTCOME_LABEL[r.outcome]}{r.detectedLate ? ' (detected later)' : ''}</td>
                  <td className="muted">{r.taskId ? tasks.find((t) => t.id === r.taskId)?.title ?? '(deleted)' : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      <Card title="Not yet available">
        <Planned phase="Phase 3">Automatic hand-off from scheduled corporate breaks/lunch (the rule engine is built and tested; it will be connected once work schedules exist), session statistics, project links, and a native always-on-top mini window.</Planned>
      </Card>
    </div>
  );
}

/** Full, distraction-free Focus screen. No sidebar; Esc returns. */
export function FocusScreen() {
  const st = useStatus();
  const task = useCurrentTaskTitle();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && navigate('dashboard');
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <div className="focus-screen">
      <button className="btn ghost focus-exit" onClick={() => navigate('dashboard')} title="Back to Dashboard (Esc)">← Back</button>
      <div className="focus-center">
        <div className="row gap-s center"><SessionStatusBadge />{st.work === 'CLOCKED_IN' && <WorkStatusBadge />}</div>
        <h1 className="focus-task">{task ?? 'No task selected'}</h1>
        <SessionTimer size="xl" />
        <SessionControls />
        {st.activity && st.activity !== 'AVAILABLE' && <p className="muted">On {ACTIVITY_LABEL[st.activity].toLowerCase()} — take the time off.</p>}
      </div>
    </div>
  );
}
