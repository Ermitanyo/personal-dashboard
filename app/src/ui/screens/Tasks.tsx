import { useState } from 'react';
import { sortTasks } from '../../core/selectors';
import { useLife } from '../../store/lifeStore';
import { Card, Empty, Planned } from '../common';
import { AddGoalForm, GoalRow, QuickAddTask, TaskRow } from './taskParts';

type Filter = 'OPEN' | 'DONE' | 'ALL';

export function TasksScreen() {
  const tasks = useLife((s) => s.tasks);
  const goals = useLife((s) => s.goals);
  const [filter, setFilter] = useState<Filter>('OPEN');
  const [showInactiveGoals, setShowInactiveGoals] = useState(false);
  const shown = sortTasks(tasks.filter((t) => (filter === 'ALL' ? true : filter === 'DONE' ? t.status === 'DONE' : t.status !== 'DONE')));
  const visibleGoals = goals.filter((g) => showInactiveGoals || g.status === 'ACTIVE');

  return (
    <div className="page">
      <h1>Goals & To-Do</h1>
      <p className="lede">
        <strong>Goals</strong> are outcomes. <strong>Routines</strong> are recurring practices. <strong>To-dos</strong> are actions.
        A to-do can link to a goal, but doesn't have to.
      </p>
      <div className="two-col">
        <Card title="Goals" action={
          <label className="toggle small-text"><input type="checkbox" checked={showInactiveGoals} onChange={(e) => setShowInactiveGoals(e.target.checked)} /> show achieved</label>
        }>
          <AddGoalForm />
          {visibleGoals.length === 0 ? <Empty>No goals yet.</Empty> : <ul className="list">{visibleGoals.map((g) => <GoalRow key={g.id} goal={g} />)}</ul>}
        </Card>
        <Card title="To-do" action={
          <div className="seg" role="tablist">
            {(['OPEN', 'DONE', 'ALL'] as Filter[]).map((f) => (
              <button key={f} role="tab" aria-selected={filter === f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f.toLowerCase()}</button>
            ))}
          </div>
        }>
          <QuickAddTask withDetails />
          {shown.length === 0 ? <Empty>No to-dos in this view.</Empty> : <ul className="list">{shown.map((t) => <TaskRow key={t.id} task={t} showGoal />)}</ul>}
        </Card>
      </div>
      <Card title="Routines">
        <Planned phase="Phase 2">Routines (daily / weekly / monthly / custom recurrence), generated occurrences with preserved history, and goal links. Categories / projects / dependencies for to-dos are also scheduled for Phase 2 after the organization model is approved.</Planned>
      </Card>
    </div>
  );
}
