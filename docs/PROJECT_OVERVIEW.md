# Project Overview — LIFE OS (blueprint)

## Purpose
A personal productivity and work command center: know what to do, focus on it, keep routines, coordinate
personal and corporate schedules, and see meaningful progress — in one connected environment.

## Core philosophy — One life. Two modes.
Life is always on. **Clock In** adds the work layer (work status, breaks, lunch, work sessions);
**Clock Out** removes it. Personal goals, routines, schedule and notes never disappear when the mode changes.

## Problem or opportunity
Work and personal organization usually live in disconnected tools. Timer apps ignore corporate breaks;
calendars ignore focus; to-do apps ignore routines and progress. LIFE OS connects them under explicit rules.

## Objectives
1. A calm, recognizable desktop interface centered on "what matters now".
2. A trustworthy status model (presence / work / session) with explicit, tested transition rules.
3. Goals → Routines → To-dos as distinct, optionally linked concepts.
4. One calendar for personal and corporate time.
5. Honest progress tracking and humane streaks.

## Expected deliverables
- Desktop-first application (`app/`), initially browser-based, later packaged (Tauri proposed).
- Project documentation in `docs/` and controls in `project-management/`.

## Intended users
The project owner (single user).

## Modules
| # | Module | Phase | State |
|---|---|---|---|
| 01 | Dashboard | 1 | Built |
| 02 | Goals / Routines / To-do | 1 (basic goals & to-dos) → 2 | Partially built |
| 03 | Session Center (Focus / Reset) + Full & Mini Focus | 1 (core) → 3 | Core built |
| 04 | Unified Schedule | 1 (agenda) → 4 | Basic built |
| 05 | Corporate integrations (Calabrio, NICE) | 5 | Investigation pending |
| 06 | Workspace launcher | 5 | Planned |
| 07 | Music | 5 | Planned |
| 08 | Progress & Streaks | 1 (today stats) → 2–3 | Minimal |
| 09 | Notes | 1 → 2 (links) | Basic built |
| 10 | Clock | 1 | Built (OS time zone) |

## Roadmap (adjusted for dependencies — DEC-003)
- **Phase 0** ✅ Inspection, stack, architecture, state model, records.
- **Phase 1** ✅ Shell, navigation, Dashboard, design system, clock, presence, work status, Clock In/Out,
  breaks/lunch, session engine core (Focus/Reset/pause/finish/skip/auto-cycle, history), mini & full Focus,
  basic goals/to-dos/events/notes, local persistence.
  *Pulled forward from later phases because the work-status model depends on session state and the
  owner's Phase 1 target (items 7–9) requires them.*
- **Phase 2** Productivity foundation: organization model, routines + occurrences, to-do details
  (descriptions, categories/projects, dependencies, recurrence), notes links, initial progress views.
- **Phase 3** Session engine completion: Justin Sung research → session presets, statistics, project links,
  overnight/forgotten clock-out handling, evaluate desktop always-on-top mini window.
- **Phase 4** Scheduling: calendar views, recurrence, reminders, corporate hours with scheduled breaks/lunch
  (connects to the engine's `scheduledBreak`), holidays, birthdays/celebrations; persistence upgrade.
- **Phase 5** Advanced: streak analytics, music, workspace launchers (needs desktop wrapper), corporate
  integration investigation, reports, automation.

## Scope and exclusions
See `PROJECT_PROFILE.md` → Scope.

## Constraints
Local-first single-user; no assumed corporate API access; no fabricated data or claims.

## Current stage
Phase 1 complete and developer-verified (automated tests + browser smoke test). Awaiting owner review.

## Success criteria
- Owner can run the day from the Dashboard: clock in, focus on a task, take breaks/lunch, clock out, and see
  accurate history.
- Rules in `STATUS_STATE_MODEL.md` all have passing tests.
- Owner confirms the interface is understandable without explanation.

## Key risks
See `project-management/RISKS_AND_ISSUES.md` (data loss with localStorage, integration access, scope growth).

## Related documentation
`docs/REQUIREMENTS.md` · `docs/SYSTEM_ARCHITECTURE.md` · `docs/STATUS_STATE_MODEL.md` · `docs/VALIDATION_PLAN.md` ·
`docs/WORKSTREAM_MAP.md` · `docs/source/`
