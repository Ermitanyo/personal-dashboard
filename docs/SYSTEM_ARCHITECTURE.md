# System Architecture

> Replaces the template's generic `PROJECT_DESIGN.md`. Describes what **exists** in `app/` as of 2026-12-31
> (Phase 0–1), plus clearly marked planned evolution. Data model details live here until a separate
> `DATABASE_SCHEMA.md` is justified (when a real database is introduced).

## 1. Technology stack (DEC-002)

| Concern | Choice | Why |
|---|---|---|
| Language | **TypeScript** (strict) | Type safety for a state-heavy app; catches invalid status/record shapes at compile time. |
| UI | **React 19** | Component model fits reusable cards/controls; largest ecosystem; works inside Tauri/Electron later. |
| Build/dev | **Vite 8** | Fast dev server and build; zero-config TS/React. |
| State | **Zustand 5** | Small, explicit store; components subscribe to slices; easy to call from non-React code (the clock). |
| Persistence | **localStorage** via Zustand `persist` (versioned JSON) | Zero setup, works offline, enough for Phase 1 volume. Isolated so it can be replaced. |
| Tests | **Vitest 5** | Same config as Vite; fast unit tests for the pure core. |
| Lint | ESLint 10 + typescript-eslint + react-hooks | Catches hook misuse and unsafe code. |

**Alternatives considered**

| Option | Verdict |
|---|---|
| Tauri (Rust shell + web UI) now | Best long-term desktop target (small, native always-on-top window, can launch apps). **Deferred**: Rust toolchain is not installed and Phase 1 needs none of its capabilities. The web UI built now runs inside Tauri unchanged. |
| Electron now | Works with JS only, but heavy (~150 MB) and adds main/renderer process complexity before it is needed. Keep as fallback to Tauri. |
| Next.js / server backend | Unnecessary: single user, local-first data, no server needed yet. Adds hosting and security surface. |
| IndexedDB/SQLite now | More scalable; premature for current data volume. Planned with the desktop wrapper (SQLite) — see §6. |

## 2. Layered structure

```
app/src/
├─ core/            PURE BUSINESS LOGIC — no React, no browser APIs, no real clock
│  ├─ types.ts         domain records (Shift, BreakRecord, ActiveSession, SessionRecord, Task, Goal, ScheduleEvent, Note)
│  ├─ workEngine.ts    the ONLY place attendance & session state changes (command → new state)
│  ├─ status.ts        derives Presence / Work / Session status from facts
│  ├─ selectors.ts     read models for the Dashboard (today's tasks, upcoming events, stats, goal progress)
│  ├─ time.ts          centralized time/date helpers (time-zone aware date keys, formatting)
│  └─ *.test.ts        unit tests (28)
├─ store/           APPLICATION LAYER — glue between core and UI
│  ├─ lifeStore.ts     Zustand store: dispatch(work command) + CRUD + persistence
│  ├─ clock.ts         the single app clock (1 s, second-aligned) → UI refresh + engine TICK
│  └─ router.ts        tiny hash router (#/dashboard …)
├─ ui/              PRESENTATION — reads via selectors, writes via store actions
│  ├─ common.tsx       Card, Badge, Planned, status→tone mapping
│  ├─ controls.tsx     Clock In/Out, break, session controls & timer (reused everywhere)
│  ├─ Shell.tsx        sidebar, top bar, mini Focus player, error toast
│  └─ screens/         Dashboard, Goals & To-Do, Session Center + Focus, Schedule, Notes/Settings/Planned
├─ App.tsx, main.tsx, styles.css (design tokens + components)
```

**Dependency direction:** `ui → store → core`. `core` imports nothing from the other layers.
This is what makes the rules testable and lets a future desktop shell or sync service reuse them.

## 3. Key mechanisms

- **Command pattern for work state.** UI sends `{type: 'START_BREAK', kind: 'LUNCH'}` etc. to
  `applyWorkCommand(core, cmd, {now, settings, newId})`, which returns a new state or an error. The store
  shows errors in a toast. No component edits shifts or sessions directly.
- **Derived status.** `deriveStatus(core, now, tz)` — see `docs/STATUS_STATE_MODEL.md`.
- **Timestamp-based timers.** A session stores `startedAt`, `accumulatedMs` and `runningSince`, never a
  counting-down number. Remaining time = planned − elapsed, computed from the clock. So navigating, reloading
  or closing the app cannot reset or drift the timer.
- **Single clock.** `store/clock.ts` owns the only interval. Each second it sends `TICK` to the engine
  (handles natural completion) then notifies subscribers (`useNow()`). Also fires on window focus/wake.
- **Integration point for schedules.** `TICK` accepts `scheduledBreak` (the next corporate break/lunch).
  The rules are implemented and tested; Phase 4 work schedules will supply the value.
- **Dashboard has no data of its own.** Every card calls selectors over store data.

## 4. Data model (current, persisted)

Stored as one JSON document under localStorage key `lifeos.data`, schema `version: 1`.

| Record | Fields (summary) | Notes |
|---|---|---|
| `Shift` | id, clockInAt, clockOutAt\|null, breaks[], source:'LOCAL' | One open shift max. |
| `BreakRecord` | id, kind (CORPORATE_BREAK\|LUNCH), startedAt, endedAt\|null, trigger (MANUAL\|SCHEDULED), scheduledStartAt\|null | One open break max; scheduled ones de-duplicated by `scheduledStartAt`. |
| `ActiveSession` | id, kind (FOCUS\|RESET), context (WORK\|PERSONAL), shiftId, taskId, plannedMs, startedAt, accumulatedMs, runningSince\|null | At most one. |
| `SessionRecord` | …ActiveSession fields, actualMs, endedAt, outcome, detectedLate | Append-only history. |
| `Task` | id, title, description, status (TODO\|IN_PROGRESS\|DONE), priority (LOW\|MEDIUM\|HIGH), dueDate (YYYY-MM-DD)\|null, goalId\|null, createdAt, completedAt\|null | Goal link optional. |
| `Goal` | id, title, description, horizon (DAILY…LONG_TERM), targetDate\|null, status (ACTIVE\|ACHIEVED\|ARCHIVED), createdAt | Progress derived from linked tasks. |
| `ScheduleEvent` | id, title, description, layer (PERSONAL\|WORK), category, start, end, source:'LOCAL' | One-time only in Phase 1. |
| `Note` | id, body, pinned, createdAt, updatedAt | Links to entities planned (Phase 2). |
| settings | focusMinutes, resetMinutes, autoCycle, timeZone (read from OS) | |
| presence, activeTaskId | | |

All timestamps are epoch milliseconds (UTC). Calendar dates (due/target) are local `YYYY-MM-DD` strings,
because "due Tuesday" is a calendar concept, not an instant.

**Planned (Phase 2, needs approval of the organization model — REC-003):** `Routine`, `RoutineOccurrence`,
`Area`/`Project`, task `dependsOn[]`, `Milestone`, note links.

## 5. Mini Focus interface — platform capabilities

| Capability | Browser (now) | Desktop wrapper (planned) |
|---|---|---|
| In-app compact player persisting across screens | ✅ implemented | ✅ |
| Timer survives navigation/reload | ✅ implemented (timestamp-based) | ✅ |
| Separate floating window | ⚠️ Possible only via Document Picture-in-Picture API (Chromium-only, not evaluated) | ✅ Tauri/Electron secondary window |
| Always-on-top | ❌ not available to web pages | ✅ Tauri `alwaysOnTop` / Electron `setAlwaysOnTop` (to be verified) |
| Launch desktop apps (Workspace) | ❌ | ✅ via shell APIs (to be verified) |

Nothing in the ❌/⚠️ rows is claimed or implemented.

## 6. Planned evolution
1. **Desktop wrapper (Tauri)** when Workspace launchers or always-on-top become the next priority (DEC needed).
2. **Persistence upgrade**: introduce a repository interface and move to SQLite (desktop) or IndexedDB, with a
   migration from `lifeos.data` v1. Required before data volume or relational queries (routines/streaks) grow.
3. **Schedule → engine connection**: a scheduler computes the next corporate break/lunch from work schedules
   and passes it in `TICK`.

## 7. Known limitations (current)
- Time zone comes from the OS; a configurable display time zone needs time-zone-aware date entry (KI-001).
- localStorage only: data lives in one browser profile; clearing site data deletes it. Manual JSON export exists (KI-002).
- No automatic import of the JSON backup yet (KI-003).
