# Task Board

> Keep tasks small enough to understand and verify. Tailor fields to the project.

| ID | Workstream | Task | Priority | Dependencies | Status | Acceptance criteria / evidence |
|---|---|---|---|---|---|---|
| **Phase 0 — Inspection & design** |||||||
| T-001 | PM | Inspect folder, tools, owner documents | High | — | COMPLETED | Blank template found; Node 24, no Rust (CHANGELOG 2026-12-31) |
| T-002 | PM | Save owner specs as source docs | High | T-001 | COMPLETED | `docs/source/` |
| T-003 | SW | Stack decision & architecture | High | T-001 | COMPLETED | DEC-002, `docs/SYSTEM_ARCHITECTURE.md` |
| T-004 | SW | Status state model + transition table | High | — | COMPLETED | `docs/STATUS_STATE_MODEL.md` |
| T-005 | PM | Initialize profile, requirements, controls | High | T-002 | COMPLETED | This folder's records |
| **Phase 1 — Foundation** |||||||
| T-101 | SW | Scaffold app (Vite/React/TS, lint, tests) | High | T-003 | VERIFIED | QA-01, QA-04 |
| T-102 | SW | Work & session engine (pure) | High | T-004 | VERIFIED | QA-02 (T01–T21) |
| T-103 | SW | Status derivation & selectors | High | T-102 | VERIFIED | QA-02 |
| T-104 | SW | Store + persistence + central clock | High | T-102 | VERIFIED | QA-03 reload check, QA-04 |
| T-105 | UI | Shell, navigation, top bar (clock, presence, work status, Clock In/Out) | High | T-104 | VERIFIED | QA-03 |
| T-106 | UI | Dashboard cards | High | T-105 | VERIFIED | QA-03 |
| T-107 | UI | Session Center, full Focus screen, mini player | High | T-105 | VERIFIED | QA-03 |
| T-108 | UI | Basic goals & to-dos | High | T-104 | VERIFIED (create/complete path) | QA-03; edit/delete paths QA-07 NOT TESTED |
| T-109 | UI | Basic schedule (one-time events, agenda) | Medium | T-104 | VERIFIED | QA-03 |
| T-110 | UI | Notes + Settings (export backup) | Medium | T-104 | COMPLETED | QA-07 NOT TESTED |
| T-111 | UI | Design system & visual review | Medium | T-105 | COMPLETED | QA-05 (AI review) |
| T-112 | Owner | Phase 1 acceptance review | High | T-101–T-111 | NEEDS APPROVAL | QA-06 |
| **Desktop app (Electron) — built step by step with owner (DEC-006)** |||||||
| D-01 | SW | Step 1: empty Electron window (`desktop/`) | High | — | VERIFIED | QA-08 |
| D-02 | SW | Step 2: Clock In / Clock Out (Clock In required before sessions, DEC-007) | High | D-01 | VERIFIED | QA-09 |
| D-02b | SW | Step 2b: save clock-in data so it survives closing the app (preload bridge + JSON file in AppData) | High | D-02 | VERIFIED | QA-10 |
| D-03 | SW | Step 3: always-visible status selector, manual part (Available / Break / Lunch) | High | D-02 | VERIFIED | QA-11 |
| D-03b | SW | ~~Automatic status from the schedule~~: replaced by manual following (DEC-016) | — | — | CANCELLED | DEC-016 |
| D-04a | SW | Step 4: Offline / Online; shift stored as a timeline; old save files upgraded | High | D-03 | VERIFIED | QA-12 |
| D-05 | SW | Step 5: Focus and Reset in the status menu, ticking timer, adjustable durations, catch-up after app closed | High | D-04a | VERIFIED (one item owner-check pending, see QA-13) | QA-13 |
| D-05r | SW | Step 5 redone (DEC-013): Available starts fixed 50/10 Focus–Reset loop; lengths not editable; menu Online/Available/Break/Lunch | High | D-05 | VERIFIED | QA-14 |
| D-05c | SW | Offline as a wrap-up status; Clock Out only from Offline (DEC-014) | High | D-05r | VERIFIED | QA-15 |
| D-05b | SW | Pause / resume a session | Medium | D-05r | BACKLOG | |
| D-04 | SW | Break & lunch wallets (DEC-009/010/015) — Step 6 | High | D-05c | VERIFIED | QA-16 |
| D-07a | SW | Schedule: routine (Mon–Fri 06–15), Today/Schedule switch, Day view planned vs actual (DEC-016) | High | D-04 | VERIFIED | QA-17 |
| D-07b | SW | Week view + "My routine", edit a date or every weekday (routine versions), Today screen with today's schedule, wallet in status, focus tracker + streaks (DEC-018) | High | D-08 | VERIFIED | QA-19 |
| D-08 | SW | Break rules: 2 Focus to unlock; Break 15 / Lunch 60 whole, 15 s undo; over break / over lunch; wallet counts breaks (DEC-017) | High | D-07a | VERIFIED | QA-18 |
| D-11 | SW | Engineering habits: tests in repo, CI, push guard, PR template, dev data, daily backups (DEC-019) | High | D-07b | COMPLETED (CI run pending) | QA-20 |
| D-08b | SW | Reminders: about to go on break/lunch; about to go over | High | D-08 | BACKLOG | |
| D-09 | SW | Month + Year views, events (birthdays, days off, "duty day?") | Medium | D-07b | BACKLOG | |
| D-10 | SW | Music during Focus / Reset: built-in generated lo-fi (reuse owner's website Web Audio code), then YouTube/Spotify links + saved playlists after a test spike (no method claims) | Medium | D-08 | BACKLOG | |
| **Phase 2 — Productivity foundation** |||||||
| T-201 | Owner/SW | Decide organization model (areas/projects/categories/tags) | High | REC-003 | NEEDS APPROVAL | Decision logged |
| T-202 | SW | Routines + occurrence generation + history | High | T-201 | BACKLOG | Unit tests for recurrence; occurrences preserved after rule changes |
| T-203 | SW | To-do details: description editing, category/project, dependencies, recurrence | High | T-201 | BACKLOG | |
| T-204 | SW | Goal milestones & priority | Medium | T-201 | BACKLOG | |
| T-205 | SW | Note links to tasks/goals/routines/projects | Medium | T-201 | BACKLOG | |
| T-206 | SW | Persistence: repository interface + import of backup JSON | High | — | BACKLOG | Round-trip export/import test |
| T-207 | SW | Initial progress views (daily/weekly) | Medium | T-202 | BACKLOG | |
| T-208 | SW | Browser tests for QA-07 gaps | Medium | — | BACKLOG | |
| **Phase 3 — Session engine completion** |||||||
| T-301 | Investigation | Research Justin Sung–associated study/session approach; compare with Pomodoro; propose presets | High | — | BACKLOG | Findings note with primary sources |
| T-302 | SW | Session presets + statistics + project links | Medium | T-301, T-203 | BACKLOG | |
| T-303 | SW | Forgotten clock-out handling (OQ-8) | Medium | owner decision | BACKLOG | |
| T-304 | Investigation | Desktop wrapper evaluation (Tauri vs Electron), always-on-top mini window | Medium | — | BACKLOG | Prototype evidence |
| **Phase 4 — Scheduling** |||||||
| T-401 | SW | Calendar views (day/week/month/year) | High | — | BACKLOG | |
| T-402 | SW | Recurring events, reminders | High | — | BACKLOG | |
| T-403 | SW | Corporate work schedule + scheduled breaks/lunch → engine `scheduledBreak` | High | T-401 | BACKLOG | T17–T21 exercised end-to-end |
| T-404 | Investigation | Holiday data source per region | Medium | — | BACKLOG | |
| T-405 | SW | Configurable time zone with tz-aware date entry (KI-001) | Low | — | BACKLOG | |
| **Phase 5 — Advanced** |||||||
| T-501 | SW | Streak rules + analytics | Medium | T-202 | BACKLOG | |
| T-502 | Investigation | Music integration options | Low | — | BACKLOG | |
| T-503 | SW | Workspace launchers | Low | T-304 | BACKLOG | |
| T-504 | Investigation | Calabrio / NICE official API, auth, licensing, employer permission | Low | owner employer info | BACKLOG | |

## Status definitions
- BACKLOG — considered but not planned yet.
- TODO — ready to start.
- IN PROGRESS — being worked on.
- FOR REVIEW — awaiting review.
- BLOCKED — cannot proceed due to a dependency or issue.
- NEEDS APPROVAL — requires project-owner approval.
- COMPLETED — work was performed.
- VERIFIED — appropriate validation passed and evidence is recorded.

Do not mark an item VERIFIED without evidence.
