import { useRoute } from './store/router';
import { Bare, Shell } from './ui/Shell';
import { Dashboard } from './ui/screens/Dashboard';
import { TasksScreen } from './ui/screens/Tasks';
import { FocusScreen, SessionsScreen } from './ui/screens/Sessions';
import { ScheduleScreen } from './ui/screens/Schedule';
import { NotesScreen, PlannedScreen, SettingsScreen } from './ui/screens/Misc';

export function App() {
  const route = useRoute();
  if (route === 'focus') {
    return (
      <Bare>
        <FocusScreen />
      </Bare>
    );
  }
  return (
    <Shell>
      {route === 'dashboard' && <Dashboard />}
      {route === 'tasks' && <TasksScreen />}
      {route === 'sessions' && <SessionsScreen />}
      {route === 'schedule' && <ScheduleScreen />}
      {route === 'notes' && <NotesScreen />}
      {route === 'settings' && <SettingsScreen />}
      {(route === 'progress' || route === 'workspace' || route === 'music') && <PlannedScreen id={route} />}
    </Shell>
  );
}
