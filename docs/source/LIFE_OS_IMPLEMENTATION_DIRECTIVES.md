# SOURCE SUMMARY — "LIFE OS — Master Implementation Prompt" (owner-authored)

> Provenance: supplied by the project owner in chat on 2026-12-31. It restates `LIFE_OS_CONCEPT.md` almost
> entirely; this file records only what it **adds or changes**, in close paraphrase. Where the two
> differ, this later document is treated as the owner's most recent instruction (see DEC-001).

## Role and mandate
- The AI acts as lead architect, engineer, UI/UX designer, QA engineer and technical mentor.
- "Do not stop after producing a project assessment or architecture proposal." Perform inspection and
  assessment, then **proceed with Phase 0 and Phase 1**. (Overrides concept §10 "wait for review before
  major implementation" for Phase 0–1 only.)
- If the repository is empty, select a practical starting stack, document the reasoning, and proceed.
  Explain alternatives before a genuinely blocking platform/architecture decision.
- Prioritize a **desktop-first** experience; keep future desktop packaging / other platforms possible.

## Additions to module requirements
- Session Center: add **Skip when appropriate**. Research the Justin Sung approach and document findings
  before making claims; build a configurable session system rather than hardcoding one method.
- Mini Focus: **implement an in-app compact view first**; evaluate native floating / always-on-top separately.
- Music: do not implement fictional music functionality or claim integrations work without verification.

## Critical scheduling and session rules (numbered in this document)
1. Corporate breaks and lunch take precedence over personal Pomodoro breaks.
2. If a Focus session ends at the beginning of a corporate break, transition directly to that break.
3. Do not start an additional Reset session when an official break already begins.
4. Focus sessions must not continue through scheduled corporate breaks or lunch.
5. Do not create duplicate or overlapping break records.
6. When a corporate break ends, return to Available / Ready.
7. When lunch ends, return to Available / Ready.
8. Automatic Focus cycling may begin another Focus session when configured and appropriate.
9. Clock Out ends the active work session.
10. Preserve session and attendance history.
11. Pausing a session must not create an official break record.

Transition table must cover: Clock In, Clock Out, Focus start/completion, Reset start/completion, Pause,
Resume, corporate break start/end, lunch start/end, overlapping scheduled events, unexpected application
interruption.

## Revised roadmap (supersedes the concept's planning reference; adjustable for dependencies)
- **Phase 0** — inspection and design: repo, requirements, stack, architecture, data model, risks, docs, roadmap.
- **Phase 1** — foundation: structure, layout, navigation, Dashboard, design system, clock/date, presence,
  work status, Clock In/Out, initial persistent storage. Must be runnable with real interactions.
- **Phase 2** — task and productivity foundation: goals, routines, to-do, categories/relationships, task
  status, routine occurrences, initial progress tracking.
- **Phase 3** — session engine: Focus/Reset, timer controls, history, corporate break and lunch coordination,
  status transitions, mini Focus interface.
- **Phase 4** — scheduling: unified calendar, personal/corporate schedules, recurrence, holidays, birthdays,
  celebrations, reminders.
- **Phase 5** — advanced: streaks, analytics, music, workspace launchers, corporate integrations, Focus screen
  improvements, automation.

## Initial implementation target (Part 10)
1. Application shell and navigation. 2. Dashboard layout. 3. Clock and date. 4. Online/offline presence.
5. Work status. 6. Functional Clock In / Clock Out. 7. Initial task and goal overview. 8. Upcoming schedule
overview. 9. Focus session overview and controls where the session engine is ready. 10. Persistent storage
for implemented data. 11. Coherent visual design.
Real behavior, not decorative controls; clearly identified integration points for later modules; no
speculative external integrations; no fabricated data or completion states.

## QA expectations (Part 9)
Unit tests, integration tests, type checking, linting, build verification, manual interface inspection.
Report actual results; distinguish implemented, tested and verified.

## Deliverables (Part 11)
Implementation summary, application structure, functionality, technical decisions, files modified, QA results,
remaining work, next implementation phase; update documentation and trackers.
