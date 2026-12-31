# Project Profile — LIFE OS

> Status: **INITIALIZED** 2026-12-31. Phase 0 complete; Phase 1 COMPLETED (developer-verified, owner review pending).
> Legend: **[Owner]** = confirmed by owner documents · **[AI]** = AI proposal/assumption awaiting confirmation.

## Identity
- Project name: LIFE OS [Owner]
- Purpose: Personal productivity and work command center — organize activities, projects, routines, skills, schedule, and focused work sessions. [Owner]
- Philosophy: **One life. Two modes.** Life is the continuous foundation; Clock In activates a Work layer; Clock Out deactivates it. [Owner]
- Problem/opportunity: One connected place to know what to do now, focus on it, coordinate personal and corporate time, and see meaningful progress. [Owner]
- Intended outcome: A desktop-first personal application. [Owner] Initially a browser app, packaged as a desktop app later. [AI — DEC-002]
- Current stage: Phase 1 foundation built; next is Phase 2 (productivity foundation).

## Classification
- Primary project type: Software development — single-user, local-first desktop-oriented application.
- Additional disciplines: UI/UX design; small **technical investigations** (session method research, corporate integration feasibility, music APIs, desktop packaging).
- Technical domains: frontend (React/TypeScript), state machines & time handling, local persistence; later desktop shell (Tauri), calendar data, third-party APIs.
- Applicable workstreams: Software development; Technical investigation; Project management. (See `docs/WORKSTREAM_MAP.md`.)
- Not applicable: hardware, academic research as a deliverable, data/AI modelling.

## Scope
- In scope: modules in `docs/source/LIFE_OS_CONCEPT.md` §2 (Dashboard, Goals/Routines/To-do, Session Center, unified Schedule, Workspace launcher, Music, Progress/Streaks, Notes, Clock), status architecture §3, break coordination §4, Focus interfaces §5. [Owner]
- Out of scope: full life-administration platform; replacement for corporate workforce-management systems; re-creating editors/creative apps inside LIFE OS. [Owner] Multi-user accounts and cloud sync (not requested). [AI]
- Constraints: no assumed corporate API access; never present local attendance as verified corporate attendance; no fabricated data/claims. [Owner]

## Assumptions and unknowns
- Working assumptions [AI]: single user on one Windows PC; data stays local; English UI; OS time zone acceptable for Phase 1; sessions allowed outside work (OQ-1).
- Unknowns: owner's employer policies on Calabrio/NICE data; preferred music service; desired category/project hierarchy; streak rules; holiday region.
- Decisions requiring owner approval: see `project-management/NEXT_STEPS.md` → "Waiting on approval".

## Active instructions and specializations
- Root instructions: `CLAUDE.md`
- Active `.claude/rules/` files: `project-records.md`, `scope-and-approval.md`, **`life-os-engineering.md`** (project-specific)
- Specialist references used: `templates/specializations/software-development.md`, `templates/specializations/technical-investigation.md` (guidance only)
- Source requirements: `docs/source/LIFE_OS_CONCEPT.md`, `docs/source/LIFE_OS_IMPLEMENTATION_DIRECTIVES.md`

## Documentation map (owner's requested names → where it lives)
The owner's documents list file names that partly overlap with this template's existing records. To avoid duplicate sources of truth, they are mapped (DEC-004):

| Owner-requested | Lives in | Status |
|---|---|---|
| PROJECT_BLUEPRINT.md | `docs/PROJECT_OVERVIEW.md` | exists |
| PRODUCT_REQUIREMENTS.md / FEATURE_SPECIFICATIONS.md | `docs/REQUIREMENTS.md` | exists |
| SYSTEM_ARCHITECTURE.md / DATABASE_SCHEMA.md | `docs/SYSTEM_ARCHITECTURE.md` (§4 data model) | exists; split out schema when a DB is introduced |
| STATUS_STATE_MODEL.md / BUSINESS_RULES.md | `docs/STATUS_STATE_MODEL.md` | exists |
| SCHEDULING_RULES.md | — | create in Phase 4 |
| UI_UX_GUIDELINES.md | `.claude/rules/life-os-engineering.md` §UI + `app/src/styles.css` tokens | create when the design grows |
| INTEGRATION_SPECIFICATIONS.md | — | create in Phase 5 investigation |
| MASTER_TASK_LIST.md | `project-management/TASK_BOARD.md` | exists |
| MASTER_PROJECT_TRACKER.md | `project-management/MASTER_TRACKER.md` | exists |
| QA_TRACKER.md | `project-management/QA_AND_EVIDENCE.md` | exists |
| KNOWN_ISSUES.md | `project-management/RISKS_AND_ISSUES.md` | exists |
| DEVELOPMENT_LOG.md | `project-management/CHANGELOG.md` | exists |
| RECOMMENDATIONS / DECISION_LOG / NEXT_STEPS | same names | exist |

## Quality and evidence
- Required standards: strict TypeScript, ESLint clean, unit tests for every rule in `core/`, production build passes, browser smoke test for UI flows, honest status labels in UI.
- Validation methods: see `docs/VALIDATION_PLAN.md`.
- Evidence for completion: recorded command output in `project-management/QA_AND_EVIDENCE.md`; owner acceptance for VERIFIED-by-owner.

## Initial priorities
1. Owner review of Phase 1 and the open questions (OQ-1…OQ-9, REC-003).
2. Phase 2: routines + occurrences, organization model, to-do details.
3. Session-method research (Justin Sung) before changing session defaults.

## Last reviewed
- Date: 2026-12-31
- Reviewed against: owner concept + implementation directives; actual `app/` code and test output.
