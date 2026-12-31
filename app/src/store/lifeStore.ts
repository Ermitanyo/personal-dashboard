/**
 * Application store. A thin layer between the UI and the pure core:
 *  - work/session changes go through applyWorkCommand (no rules live here);
 *  - CRUD for tasks, goals, events, notes;
 *  - persistence to localStorage (see PERSISTENCE below).
 *
 * Components read with `useLife(selector)` and call actions. They never edit
 * records directly.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { applyWorkCommand, emptyCore, type WorkCommand } from '../core/workEngine';
import type {
  Goal,
  Id,
  Note,
  Presence,
  ScheduleEvent,
  SessionSettings,
  Task,
  TaskStatus,
  WorkCore,
} from '../core/types';
import { systemTimeZone } from '../core/time';

export interface Settings extends SessionSettings {
  /** Phase 1: read from the operating system (see KNOWN LIMITATION in docs). */
  timeZone: string;
}

interface Data {
  core: WorkCore;
  presence: Presence;
  tasks: Task[];
  goals: Goal[];
  events: ScheduleEvent[];
  notes: Note[];
  activeTaskId: Id | null;
  settings: Settings;
}

interface Actions {
  dispatch: (cmd: WorkCommand) => boolean;
  clearError: () => void;
  setPresence: (p: Presence) => void;
  setActiveTask: (id: Id | null) => void;
  addTask: (t: Pick<Task, 'title'> & Partial<Pick<Task, 'description' | 'priority' | 'dueDate' | 'goalId'>>) => void;
  updateTask: (id: Id, patch: Partial<Omit<Task, 'id' | 'createdAt'>>) => void;
  setTaskStatus: (id: Id, status: TaskStatus) => void;
  deleteTask: (id: Id) => void;
  addGoal: (g: Pick<Goal, 'title' | 'horizon'> & Partial<Pick<Goal, 'description' | 'targetDate'>>) => void;
  updateGoal: (id: Id, patch: Partial<Omit<Goal, 'id' | 'createdAt'>>) => void;
  deleteGoal: (id: Id) => void;
  addEvent: (e: Omit<ScheduleEvent, 'id' | 'source'>) => void;
  deleteEvent: (id: Id) => void;
  addNote: (body: string) => void;
  updateNote: (id: Id, patch: Partial<Pick<Note, 'body' | 'pinned'>>) => void;
  deleteNote: (id: Id) => void;
  updateSettings: (patch: Partial<SessionSettings>) => void;
}

export type LifeState = Data & Actions & { lastError: string | null };

const newId = () => crypto.randomUUID();

const initialData = (): Data => ({
  core: emptyCore(),
  presence: 'ONLINE',
  tasks: [],
  goals: [],
  events: [],
  notes: [],
  activeTaskId: null,
  settings: { focusMinutes: 45, resetMinutes: 10, autoCycle: false, timeZone: systemTimeZone() },
});

export const useLife = create<LifeState>()(
  persist(
    (set, get) => ({
      ...initialData(),
      lastError: null,

      dispatch: (cmd) => {
        const { core, settings } = get();
        const r = applyWorkCommand(core, cmd, { now: Date.now(), settings, newId });
        if (!r.ok) {
          set({ lastError: r.error });
          return false;
        }
        if (r.core !== core) set({ core: r.core, lastError: null });
        return true;
      },
      clearError: () => set({ lastError: null }),

      setPresence: (presence) => set({ presence }),
      setActiveTask: (activeTaskId) => set({ activeTaskId }),

      addTask: (t) =>
        set((s) => ({
          tasks: [
            ...s.tasks,
            {
              id: newId(),
              title: t.title.trim(),
              description: t.description ?? '',
              status: 'TODO',
              priority: t.priority ?? 'MEDIUM',
              dueDate: t.dueDate ?? null,
              goalId: t.goalId ?? null,
              createdAt: Date.now(),
              completedAt: null,
            },
          ],
        })),
      updateTask: (id, patch) => set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
      setTaskStatus: (id, status) =>
        set((s) => ({
          tasks: s.tasks.map((t) =>
            t.id === id ? { ...t, status, completedAt: status === 'DONE' ? (t.completedAt ?? Date.now()) : null } : t,
          ),
          activeTaskId: status === 'DONE' && s.activeTaskId === id ? null : s.activeTaskId,
        })),
      deleteTask: (id) =>
        set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id), activeTaskId: s.activeTaskId === id ? null : s.activeTaskId })),

      addGoal: (g) =>
        set((s) => ({
          goals: [
            ...s.goals,
            {
              id: newId(),
              title: g.title.trim(),
              description: g.description ?? '',
              horizon: g.horizon,
              targetDate: g.targetDate ?? null,
              status: 'ACTIVE',
              createdAt: Date.now(),
            },
          ],
        })),
      updateGoal: (id, patch) => set((s) => ({ goals: s.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)) })),
      // Deleting a goal keeps its tasks (tasks may exist independently) and just unlinks them.
      deleteGoal: (id) =>
        set((s) => ({
          goals: s.goals.filter((g) => g.id !== id),
          tasks: s.tasks.map((t) => (t.goalId === id ? { ...t, goalId: null } : t)),
        })),

      addEvent: (e) => set((s) => ({ events: [...s.events, { ...e, id: newId(), source: 'LOCAL' }] })),
      deleteEvent: (id) => set((s) => ({ events: s.events.filter((e) => e.id !== id) })),

      addNote: (body) =>
        set((s) => ({ notes: [{ id: newId(), body, pinned: false, createdAt: Date.now(), updatedAt: Date.now() }, ...s.notes] })),
      updateNote: (id, patch) =>
        set((s) => ({ notes: s.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n)) })),
      deleteNote: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),

      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
    }),
    {
      // PERSISTENCE: one versioned JSON document in localStorage. `version` +
      // `migrate` let future schema changes upgrade old data instead of losing it.
      name: 'lifeos.data',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s): Data => ({
        core: s.core,
        presence: s.presence,
        tasks: s.tasks,
        goals: s.goals,
        events: s.events,
        notes: s.notes,
        activeTaskId: s.activeTaskId,
        settings: s.settings,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<Data>;
        // Time zone is always re-read from the OS in Phase 1.
        return { ...current, ...p, settings: { ...current.settings, ...p.settings, timeZone: systemTimeZone() } };
      },
    },
  ),
);
