# Workstream Map — LIFE OS

| Workstream | Active? | Responsibility | Key outputs | Quality standard |
|---|---|---|---|---|
| Software / systems development | **Active** | Build the application | `app/` code, tests | Strict TS, lint clean, unit tests for core rules, build passes, browser smoke test |
| UI / UX design | **Active** (inside software) | Layout, hierarchy, visual language | `app/src/styles.css` tokens, screens | Status tones consistent; personal vs work always distinguishable; no clutter |
| Technical investigation | **Active, scheduled** | Evidence before claims: Justin Sung session method (P3), desktop packaging (P3/P5), Calabrio/NICE (P5), music APIs (P5), holiday data (P4) | Short findings notes with cited sources in `docs/investigations/` (create when started) | Official/primary sources; findings vs assumptions separated |
| Integration | Not yet | Corporate systems, calendar sync | — | Activate only after investigation + authorization |
| Project management | **Active** | Tasks, decisions, risks, QA, next steps | `project-management/*` | Records match actual code and evidence |
| Research (academic) | Not activated | — | — | — |
| Hardware / physical | Not activated | — | — | — |
| Data / AI / analytics | Not activated | Progress analytics are ordinary software features | — | — |

## Dependencies and handoffs
- Investigation (Justin Sung) → Session presets/defaults (Phase 3).
- Phase 4 work schedules → engine `scheduledBreak` input (rules already built).
- Desktop packaging decision → Workspace launchers and always-on-top mini window.
- Organization model approval (REC-003) → Phase 2 data model.

## Cross-workstream traceability
Requirement IDs (`docs/REQUIREMENTS.md`) → tasks (`TASK_BOARD.md`) → tests / QA IDs (`QA_AND_EVIDENCE.md`).

## Workstreams deliberately not activated
Hardware, academic research, data/AI — nothing in the owner's material requires them.
