/**
 * DASHBOARD — reads from the underlying modules through selectors. It keeps
 * no records of its own.
 */
import { useState } from 'react';
import { todayStats, todaysTasks, upcomingEvents } from '../../core/selectors';
import { dateKey, formatDayLabel, formatDuration, formatTime } from '../../core/time';
import { openShift } from '../../core/workEngine';
import { useLife } from '../../store/lifeStore';
import { useNow } from '../../store/clock';
import { navigate } from '../../store/router';
import { Card, Empty, LinkButton, Planned, useStatus } from '../common';
import { BreakControls, SessionControls, SessionStatusBadge, SessionTimer, WorkStatusBadge, useCurrentTaskTitle } from '../controls';
import { GoalRow, QuickAddTask, TaskRow } from './taskParts';

function WorkCard() {
  const now = useNow();
  const st = useStatus();
  const core = useLife((s) => s.core);
  const tasks = useLife((s) => s.tasks);
  const tz = useLife((s) => s.settings.timeZone);
  const shift = openShift(core);
  const stats = todayStats(core, tasks, now, tz);
  return (
    <Card title="Work mode" action={<WorkStatusBadge />} className="span-2">
      {st.work === 'CLOCKED_IN' && shift ? (
        <div className="stack gap-m">
          <div className="kv-row">
            <div><span className="kv-k">Clocked in at</span><span className="kv-v">{formatTime(shift.clockInAt, tz)}</span></div>
            <div><span className="kv-k">Worked today</span><span className="kv-v">{formatDuration(stats.workedMs)}</span></div>
            <div><span className="kv-k">Breaks today</span><span className="kv-v">{formatDuration(stats.breakMs)}</span></div>
          </div>
          <BreakControls />
        </div>
      ) : (
        <p className="muted">
          {st.work === 'CLOCKED_OUT'
            ? `You clocked out today. Worked ${formatDuration(stats.workedMs)}. Personal life continues — routines, goals and schedule stay available.`
            : 'Not clocked in. Clock In (top right) to activate the work layer.'}
        </p>
      )}
      <p className="fine-print">Attendance is recorded locally by LIFE OS. It is not verified corporate attendance.</p>
    </Card>
  );
}

function SessionCard() {
  const task = useCurrentTaskTitle();
  const s = useLife((x) => x.core.activeSession);
  const settings = useLife((x) => x.settings);
  return (
    <Card title="Session" action={<SessionStatusBadge />} className="span-2">
      <div className="session-card">
        <SessionTimer size="md" />
        <div className="stack gap-s">
          <div>
            <span className="kv-k">Active task</span>
            <span className="kv-v">{task ?? <span className="muted">None — star a to-do to set one</span>}</span>
          </div>
          {!s && <span className="muted small-text">Focus {settings.focusMinutes}m · Reset {settings.resetMinutes}m{settings.autoCycle ? ' · auto-cycle on' : ''}</span>}
          <div className="row gap-s">
            <SessionControls />
            {s && <button className="btn ghost" onClick={() => navigate('focus')}>Full screen</button>}
          </div>
        </div>
      </div>
    </Card>
  );
}

function TodayTodoCard() {
  const now = useNow();
  const tz = useLife((s) => s.settings.timeZone);
  const tasks = useLife((s) => s.tasks);
  const list = todaysTasks(tasks, now, tz);
  const shown = list.slice(0, 8);
  const otherOpen = tasks.filter((t) => t.status !== 'DONE').length - list.filter((t) => t.status !== 'DONE').length;
  return (
    <Card title="Today's to-do" action={<LinkButton to="tasks">All</LinkButton>} className="span-2">
      <QuickAddTask defaultDue={dateKey(now, tz)} />
      {shown.length === 0 ? (
        <Empty>Nothing due today. New to-dos added here are due today.</Empty>
      ) : (
        <ul className="list">{shown.map((t) => <TaskRow key={t.id} task={t} />)}</ul>
      )}
      {(list.length > shown.length || otherOpen > 0) && (
        <p className="muted small-text">
          {list.length > shown.length ? `+${list.length - shown.length} more today. ` : ''}
          {otherOpen > 0 ? `${otherOpen} other open to-do${otherOpen === 1 ? '' : 's'} not scheduled for today.` : ''}
        </p>
      )}
    </Card>
  );
}

function GoalsCard() {
  const goals = useLife((s) => s.goals);
  const active = goals.filter((g) => g.status === 'ACTIVE');
  const order = ['DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY', 'LONG_TERM'];
  const sorted = [...active].sort((a, b) => order.indexOf(a.horizon) - order.indexOf(b.horizon)).slice(0, 4);
  return (
    <Card title="Goals" action={<LinkButton to="tasks">Manage</LinkButton>}>
      {sorted.length === 0 ? <Empty>No active goals. Goals describe outcomes you want to reach.</Empty> : <ul className="list">{sorted.map((g) => <GoalRow key={g.id} goal={g} />)}</ul>}
    </Card>
  );
}

function ScheduleCard() {
  const now = useNow();
  const tz = useLife((s) => s.settings.timeZone);
  const events = upcomingEvents(useLife((s) => s.events), now, 7).slice(0, 6);
  return (
    <Card title="Upcoming · 7 days" action={<LinkButton to="schedule">Schedule</LinkButton>}>
      {events.length === 0 ? (
        <Empty>No upcoming events.</Empty>
      ) : (
        <ul className="list">
          {events.map((e) => (
            <li key={e.id} className={`event-row layer-${e.layer.toLowerCase()}`}>
              <span className="event-when">
                {dateKey(e.start, tz) === dateKey(now, tz) ? 'Today' : formatDayLabel(e.start, tz)} · {formatTime(e.start, tz)}
              </span>
              <span className="event-title">{e.title}</span>
              {e.start <= now && <span className="chip">now</span>}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function ProgressCard() {
  const now = useNow();
  const core = useLife((s) => s.core);
  const tasks = useLife((s) => s.tasks);
  const tz = useLife((s) => s.settings.timeZone);
  const s = todayStats(core, tasks, now, tz);
  return (
    <Card title="Today's progress">
      <div className="stat-grid">
        <div className="stat"><span className="stat-v">{formatDuration(s.focusMs)}</span><span className="stat-k">focus time</span></div>
        <div className="stat"><span className="stat-v">{s.focusSessions}</span><span className="stat-k">focus sessions ended</span></div>
        <div className="stat"><span className="stat-v">{s.tasksDone}</span><span className="stat-k">to-dos done</span></div>
        <div className="stat"><span className="stat-v">{formatDuration(s.workedMs)}</span><span className="stat-k">worked</span></div>
      </div>
    </Card>
  );
}

function QuickNotesCard() {
  const notes = useLife((s) => s.notes);
  const addNote = useLife((s) => s.addNote);
  const [draft, setDraft] = useState('');
  const recent = [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt).slice(0, 3);
  return (
    <Card title="Quick notes" action={<LinkButton to="notes">All</LinkButton>}>
      <form
        className="stack gap-s"
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.trim()) addNote(draft.trim());
          setDraft('');
        }}
      >
        <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={2} placeholder="Capture a thought…" aria-label="Quick note"
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) e.currentTarget.form?.requestSubmit(); }} />
        <div className="row"><span className="muted small-text">Ctrl+Enter to save</span><span className="spacer" /><button className="btn small primary" type="submit">Save</button></div>
      </form>
      <ul className="list notes-mini">{recent.map((n) => <li key={n.id}>{n.pinned ? '📌 ' : ''}{n.body}</li>)}</ul>
    </Card>
  );
}

export function Dashboard() {
  return (
    <div className="dash-grid">
      <WorkCard />
      <SessionCard />
      <TodayTodoCard />
      <GoalsCard />
      <ScheduleCard />
      <ProgressCard />
      <QuickNotesCard />
      <Card title="Routines & streaks">
        <Planned phase="Phase 2">Routines with recurring occurrences and configurable streak rules (rest days, pauses, skips) are next on the roadmap.</Planned>
      </Card>
      <Card title="Music">
        <Planned phase="Phase 5">No music service is connected. Integration options and their limits will be evaluated before anything is built.</Planned>
      </Card>
    </div>
  );
}
