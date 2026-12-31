# Requirements — LIFE OS

> Source: `docs/source/LIFE_OS_CONCEPT.md` (§ numbers) and `docs/source/LIFE_OS_IMPLEMENTATION_DIRECTIVES.md`.
> Statuses: **VERIFIED** (automated test and/or recorded browser check — see QA ID) · **IMPLEMENTED** (built, not
> independently verified) · **PARTIAL** · **PLANNED** (phase) · **OPEN** (needs owner decision).
> Verification here is developer/automated testing. Owner acceptance testing has not happened yet.

## Requirements

| ID | Requirement | Source | Priority | Acceptance criteria | Status | Verification |
|---|---|---|---|---|---|---|
| **Foundation / architecture** |||||||
| ARC-01 | Separate presentation, business logic, persistence | §6 | Must | `core/` has no UI/storage imports | VERIFIED | QA-01 (lint/typecheck), code review |
| ARC-02 | Centralized status transitions & session rules | §6 | Must | All shift/session changes in `workEngine.ts` | VERIFIED | QA-02 |
| ARC-03 | Centralized time management | §2.10, §6 | Must | One clock; shared time helpers | IMPLEMENTED | QA-02 (time helpers) |
| ARC-04 | Dashboard reads modules, no duplicate records | §2.01 | Must | Dashboard uses selectors only | VERIFIED | QA-03, code review |
| ARC-05 | Desktop-first, packaging possible later | Directives | Must | Runs in browser; core reusable in a desktop shell | IMPLEMENTED | — |
| ARC-06 | Persistent local storage of implemented data | Directives P10 | Must | Data survives reload | VERIFIED | QA-03 (reload check) |
| **Dashboard** |||||||
| DSH-01 | Date & time | §2.01 | Must | Live clock + date in top bar | VERIFIED | QA-03 |
| DSH-02 | Presence, work status, current session, active task | §2.01 | Must | Visible on dashboard/top bar | VERIFIED | QA-03 |
| DSH-03 | Today's to-dos, goals, upcoming schedule | §2.01 | Must | Cards populated from modules | VERIFIED | QA-03 |
| DSH-04 | Focus controls, progress overview, quick notes | §2.01 | Must | Working controls; real stats | VERIFIED (notes: IMPLEMENTED) | QA-03 |
| DSH-05 | Today's routines, streaks | §2.01 | Should | — | PLANNED P2 | — |
| DSH-06 | Music controls | §2.01 | Could | — | PLANNED P5 | — |
| **Status** |||||||
| STS-01 | Presence ONLINE/OFFLINE independent of attendance | §3A | Must | Toggling presence never changes work status | VERIFIED | QA-03 · meaning OPEN (OQ-5) |
| STS-02 | Work status tree incl. break/lunch | §3B | Must | Derived states per STATUS_STATE_MODEL | VERIFIED | QA-02 T01–T05, T14–T16 |
| STS-03 | Session status separate; pause ≠ break; reset ≠ break | §3C | Must | Pause creates no break record | VERIFIED | QA-02 T09, QA-03 |
| **Attendance** |||||||
| ATT-01 | Functional Clock In / Clock Out | Directives P10 | Must | Creates/closes shift; no duplicates | VERIFIED | QA-02 T01–T03, QA-03 |
| ATT-02 | Never present local clock-in as verified corporate attendance | §2.05 | Must | `source: LOCAL` + visible disclaimer | VERIFIED | QA-03 (UI text), code |
| ATT-03 | Manual corporate break & lunch | §2.04 | Must | Start/end; no overlap | VERIFIED | QA-02 T14–T16 |
| **Sessions** |||||||
| SES-01 | Focus & Reset, configurable durations | §2.03 | Must | Durations editable (1–240 min) | IMPLEMENTED | QA-03 (start), settings untested in browser |
| SES-02 | Start, pause, resume, finish, skip (Reset) | §2.03, Directives | Must | Per transition table | VERIFIED | QA-02 T08–T11, QA-03 |
| SES-03 | Session history preserved | §2.03, §4 | Must | Append-only records with outcome | VERIFIED | QA-02, QA-03 |
| SES-04 | Associated task | §2.03 | Must | Active task linked at start | VERIFIED | QA-03 |
| SES-05 | Optional automatic cycling | §2.03 | Should | Focus↔Reset when enabled | VERIFIED (engine) | QA-02 T12–T13 |
| SES-06 | Session statistics, project association | §2.03 | Should | — | PARTIAL (today's focus stats only) / PLANNED P3 | — |
| SES-07 | Justin Sung approach researched before claims | §2.03 | Must | Research note with sources | PLANNED P3 | — |
| SES-08 | Timer never resets when switching screens; survives interruption | §5 | Must | Timestamp-based; reload keeps state | VERIFIED | QA-02 T10, T13; QA-03 |
| **Break coordination** |||||||
| BRK-01 | Breaks/lunch take precedence; no session during break | §4 R1, R4 | Must | Session ended; start rejected during break | VERIFIED | QA-02 T14, T16 |
| BRK-02 | Focus ending at scheduled break → straight to break, no Reset | §4 R2–R3 | Must | — | IMPLEMENTED in engine, VERIFIED by unit test; **not connected** to schedules | QA-02 T17 |
| BRK-03 | Focus never continues through scheduled break | §4 R4 | Must | — | as BRK-02 | QA-02 T18, T20 |
| BRK-04 | No duplicate/overlapping break records | §4 R5 | Must | — | VERIFIED | QA-02 T15, T19 |
| BRK-05 | Return to Available after break/lunch | §4 R6–R7 | Must | — | VERIFIED | QA-02 T16, QA-03 |
| BRK-06 | Clock Out ends active work session | §4 R9 | Must | — | VERIFIED | QA-02 T04 |
| **Focus interfaces** |||||||
| FOC-01 | Full distraction-free Focus screen | §5A | Must | No navigation chrome; task, timer, status, controls | VERIFIED | QA-03 |
| FOC-02 | In-app mini Focus player across screens | §5B | Must | Visible on other screens with controls | VERIFIED | QA-03 |
| FOC-03 | Native floating / always-on-top window | §5B | Could | — | PLANNED (requires desktop wrapper) | — |
| **Goals / Routines / To-do** |||||||
| TSK-01 | To-dos: create, complete, priority, due date, optional goal | §2.02 | Must | CRUD works & persists | VERIFIED (create/persist) | QA-03 |
| TSK-02 | To-dos: categories, projects, dependencies, recurrence, descriptions UI | §2.02 | Should | — | PLANNED P2 (model field exists for description) | — |
| GOL-01 | Goals with horizons, description, target date, status | §2.02 | Must | CRUD | VERIFIED (create) | QA-03 |
| GOL-02 | Goal progress, milestones, priorities | §2.02 | Should | — | PARTIAL (progress from linked to-dos) | QA-02 selectors |
| RTN-01 | Routines, occurrences with history, goal links | §2.02 | Must | — | PLANNED P2 | — |
| ORG-01 | Category/hierarchy model | §2.02 | Must | — | OPEN (REC-003) | — |
| **Schedule** |||||||
| SCH-01 | One unified calendar, personal vs work distinguishable | §2.04 | Must | One store; colour-coded layers | VERIFIED (agenda list) | QA-03 |
| SCH-02 | Day/week/month/year views, recurrence, reminders | §2.04 | Must | — | PLANNED P4 | — |
| SCH-03 | Corporate hours, scheduled breaks/lunch | §2.04 | Must | — | PLANNED P4 (engine ready) | — |
| SCH-04 | Holidays by configurable region | §2.04 | Should | — | PLANNED P4 | — |
| SCH-05 | Corporate sync never silently overwrites personal events | §2.04 | Must | — | PLANNED (design constraint) | — |
| **Other modules** |||||||
| NOT-01 | Quick notes, pin, edit, delete | §2.09 | Must | — | IMPLEMENTED | QA-03 (no explicit notes check) |
| NOT-02 | Notes linked to tasks/goals/routines/projects | §2.09 | Should | — | PLANNED P2 | — |
| CLK-01 | Clock uses user time zone | §2.10 | Must | — | PARTIAL (OS time zone only; KI-001) | QA-02 time tests |
| INT-01 | Calabrio / NICE investigation before any integration | §2.05 | Should | Documented findings | PLANNED P5 | — |
| WSP-01 | Workspace launchers | §2.06 | Could | — | PLANNED P5 | — |
| MUS-01 | Music integration evaluation | §2.07 | Could | — | PLANNED P5 | — |
| PRG-01 | Progress summaries & configurable streak rules | §2.08 | Should | — | PLANNED P2–P3 | — |

## Constraints
- Personal, single-user application; no corporate system access assumed.
- No external integrations without documented investigation and authorization.
- No fabricated data, sources, or completion states.

## Open questions
See `docs/STATUS_STATE_MODEL.md` §5 (OQ-1 … OQ-9) and `project-management/RISKS_AND_ISSUES.md`.

## Traceability notes
Test IDs T01–T21 are in `app/src/core/workEngine.test.ts`; QA IDs in `project-management/QA_AND_EVIDENCE.md`.
