import { useState, type FormEvent } from 'react';
import type { Goal, GoalHorizon, Priority, Task } from '../../core/types';
import { goalProgress, isOverdue } from '../../core/selectors';
import { useLife } from '../../store/lifeStore';
import { useNow } from '../../store/clock';

export const HORIZON_LABEL: Record<GoalHorizon, string> = {
  DAILY: 'Daily',
  WEEKLY: 'Weekly',
  MONTHLY: 'Monthly',
  QUARTERLY: 'Quarterly',
  YEARLY: 'Yearly',
  LONG_TERM: 'Long-term',
};
export const HORIZONS = Object.keys(HORIZON_LABEL) as GoalHorizon[];

export function TaskRow({ task, showGoal = false }: { task: Task; showGoal?: boolean }) {
  const now = useNow();
  const tz = useLife((s) => s.settings.timeZone);
  const goals = useLife((s) => s.goals);
  const activeTaskId = useLife((s) => s.activeTaskId);
  const { setTaskStatus, setActiveTask, deleteTask } = useLife.getState();
  const done = task.status === 'DONE';
  const overdue = isOverdue(task, now, tz);
  const goal = showGoal && task.goalId ? goals.find((g) => g.id === task.goalId) : undefined;
  const isActive = activeTaskId === task.id;

  return (
    <li className={`task-row ${done ? 'done' : ''} ${isActive ? 'is-active' : ''}`}>
      <input
        type="checkbox"
        checked={done}
        onChange={() => setTaskStatus(task.id, done ? 'TODO' : 'DONE')}
        aria-label={done ? `Mark "${task.title}" not done` : `Mark "${task.title}" done`}
      />
      <span className="task-title">{task.title}</span>
      <span className={`prio prio-${task.priority.toLowerCase()}`} title="Priority">
        {task.priority.toLowerCase()}
      </span>
      {task.status === 'IN_PROGRESS' && <span className="chip">in progress</span>}
      {task.dueDate && <span className={`chip ${overdue ? 'overdue' : ''}`}>{overdue ? 'overdue · ' : ''}{task.dueDate}</span>}
      {goal && <span className="chip goal-chip" title="Linked goal">◎ {goal.title}</span>}
      {!done && (
        <button
          className={`icon-btn ${isActive ? 'on' : ''}`}
          onClick={() => setActiveTask(isActive ? null : task.id)}
          title={isActive ? 'Unset active task' : 'Set as active task (used by the next Focus session)'}
          aria-pressed={isActive}
        >
          ★
        </button>
      )}
      <button className="icon-btn" onClick={() => window.confirm(`Delete "${task.title}"?`) && deleteTask(task.id)} title="Delete task">
        ✕
      </button>
    </li>
  );
}

export function QuickAddTask({ defaultDue, withDetails = false }: { defaultDue?: string; withDetails?: boolean }) {
  const goals = useLife((s) => s.goals);
  const addTask = useLife((s) => s.addTask);
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('MEDIUM');
  const [due, setDue] = useState(defaultDue ?? '');
  const [goalId, setGoalId] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTask({ title, priority, dueDate: due || null, goalId: goalId || null });
    setTitle('');
  };

  return (
    <form className="quick-add" onSubmit={submit}>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a to-do…" aria-label="New to-do title" />
      {withDetails && (
        <>
          <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)} aria-label="Priority">
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due date" />
          <select value={goalId} onChange={(e) => setGoalId(e.target.value)} aria-label="Linked goal">
            <option value="">No goal</option>
            {goals.filter((g) => g.status === 'ACTIVE').map((g) => (
              <option key={g.id} value={g.id}>{g.title}</option>
            ))}
          </select>
        </>
      )}
      <button className="btn small primary" type="submit">Add</button>
    </form>
  );
}

export function GoalRow({ goal }: { goal: Goal }) {
  const tasks = useLife((s) => s.tasks);
  const { updateGoal, deleteGoal } = useLife.getState();
  const p = goalProgress(goal, tasks);
  return (
    <li className={`goal-row ${goal.status !== 'ACTIVE' ? 'done' : ''}`}>
      <div className="goal-main">
        <span className="chip">{HORIZON_LABEL[goal.horizon]}</span>
        <span className="goal-title">{goal.title}</span>
        {goal.targetDate && <span className="chip">target {goal.targetDate}</span>}
      </div>
      {goal.description && <p className="goal-desc">{goal.description}</p>}
      <div className="goal-foot">
        <span className="muted small-text">{p.total === 0 ? 'No linked to-dos yet' : `${p.done} of ${p.total} linked to-dos done`}</span>
        {p.total > 0 && (
          <div className="mini-bar"><div style={{ width: `${(p.done / p.total) * 100}%` }} /></div>
        )}
        <span className="spacer" />
        {goal.status === 'ACTIVE' ? (
          <button className="btn ghost small" onClick={() => updateGoal(goal.id, { status: 'ACHIEVED' })}>Mark achieved</button>
        ) : (
          <button className="btn ghost small" onClick={() => updateGoal(goal.id, { status: 'ACTIVE' })}>Reactivate</button>
        )}
        <button className="icon-btn" title="Delete goal (linked to-dos are kept)" onClick={() => window.confirm(`Delete goal "${goal.title}"? Linked to-dos are kept.`) && deleteGoal(goal.id)}>✕</button>
      </div>
    </li>
  );
}

export function AddGoalForm() {
  const addGoal = useLife((s) => s.addGoal);
  const [title, setTitle] = useState('');
  const [horizon, setHorizon] = useState<GoalHorizon>('WEEKLY');
  const [targetDate, setTargetDate] = useState('');
  const [description, setDescription] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addGoal({ title, horizon, targetDate: targetDate || null, description: description.trim() });
    setTitle('');
    setDescription('');
  };
  return (
    <form className="stack gap-s" onSubmit={submit}>
      <div className="quick-add">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Describe an outcome, e.g. Understand database fundamentals" aria-label="Goal title" />
        <select value={horizon} onChange={(e) => setHorizon(e.target.value as GoalHorizon)} aria-label="Horizon">
          {HORIZONS.map((h) => <option key={h} value={h}>{HORIZON_LABEL[h]}</option>)}
        </select>
        <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} aria-label="Target date" />
        <button className="btn small primary" type="submit">Add goal</button>
      </div>
      <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Why it matters / what done looks like (optional)" rows={2} aria-label="Goal description" />
    </form>
  );
}
