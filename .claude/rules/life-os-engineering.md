# LIFE OS — Engineering Rules (project specialization)

## Architecture
- Dependency direction is `ui → store → core`. `app/src/core/` must not import React, browser APIs, the store, or read the real clock.
- All attendance and session state changes go through `applyWorkCommand` in `core/workEngine.ts`. Never mutate shifts/sessions in components or the store.
- Never store a status field. Derive presence/work/session status with `core/status.ts`.
- Timers are timestamp-based (`startedAt`, `accumulatedMs`, `runningSince`). Never decrement a counter.
- The only interval in the app is `store/clock.ts`. Use `useNow()` for time in components.
- The Dashboard reads through `core/selectors.ts`; it never keeps its own copies of records.
- Persisted schema changes must bump `version` in `store/lifeStore.ts` and add a `migrate` step — never silently drop user data.

## Rules and tests
- Every new or changed transition rule: update `docs/STATUS_STATE_MODEL.md` (table row + rule) **and** add/adjust a unit test referencing the row.
- Ambiguous behaviour: implement a reasonable working rule only if needed, record it as an Open Question (OQ-n), and ask the owner.
- Run before reporting: `npm run typecheck && npm run lint && npm test && npm run build`; for UI changes also the browser smoke test (`npm run e2e`, see `app/e2e/smoke.mjs`).

## Honesty in the product
- Planned features show a `Planned` marker with the phase; no decorative fake controls.
- Local attendance always shows the "not verified corporate attendance" notice and `source: 'LOCAL'`.
- No claims about the Justin Sung approach, music services, Calabrio/NICE, or OS capabilities until researched/verified and recorded.

## UI
- Use tokens in `app/src/styles.css`. Each status colour has one meaning: personal (teal), work (indigo), focus (amber), reset (green), break (blue), lunch (orange), paused (grey).
- Desktop app (`desktop/`): offline (grey, wrap-up status; Clock Out only from Offline), off shift (dim grey, not clocked in), online (violet), available (indigo), break (blue), lunch (orange); focus/reset to follow the same meanings as above. Status is a shift timeline of pieces; only `switchTo()` adds pieces (called by `setStatus()` for menu picks and by the session timer). Session times come from `startedAt + plannedMs`, never a decrementing counter. Wallet balances are derived from `history` + the current timeline, never stored, and shown with the status (no wallet cards). Plans: `routines` (versions, from a date on) + `overrides` (single dates); schedules never show Online/Offline. Red (`--warn`) means warning only. Break/Lunch are taken whole (15 s undo, then locked; DEC-017). The schedule (`schedule.js`) never changes status: it only shows the plan, reminders, and planned vs actual (DEC-016).
- Personal vs work must always be distinguishable (layer colour + label).
- Reuse `ui/controls.tsx` for any work/session control; do not create parallel buttons with their own logic.
- Desktop-first (min width 960px); keep the Dashboard uncluttered — add a card only if it serves organizing, focus, progress, or continuity.
