# Project Activity Log

Record significant project events, completed work, created artifacts, changes in scope, and handoffs. Link to decisions, tasks, commits, reports, or evidence where possible.

| Date | Workstream | Change / activity | Related IDs | Evidence / reference |
|---|---|---|---|---|
| 2026-12-31 | PM | Inspected folder: blank Universal AI Project Template, empty brief, not a Git repo. Tools: Node 24.14.0, npm 11.9.0, Git 2.55; no Rust. | T-001 | — |
| 2026-12-31 | PM | Saved owner's LIFE OS concept verbatim and implementation directives summary. Filled brief, profile, overview, workstreams, requirements. | T-002, T-005 | `docs/source/`, `PROJECT_PROFILE.md` |
| 2026-12-31 | SW | Chose stack; documented architecture and status/transition model. Renamed `docs/PROJECT_DESIGN.md` → `docs/SYSTEM_ARCHITECTURE.md`. | DEC-002, DEC-005, T-003, T-004 | `docs/SYSTEM_ARCHITECTURE.md`, `docs/STATUS_STATE_MODEL.md` |
| 2026-12-31 | SW | Built Phase 1 app in `app/`: pure core (engine, status, selectors, time), store + persistence + clock, shell, Dashboard, Goals & To-Do, Session Center, full Focus, mini player, Schedule, Notes, Settings. | DEC-003, T-101–T-111 | `app/src/` |
| 2026-12-31 | QA | Typecheck/lint clean; 28/28 unit tests; build OK; browser smoke 22/22 (after fixing favicon 404 and 4 visual issues). | QA-01…QA-05 | `project-management/QA_AND_EVIDENCE.md` |
| 2026-12-31 | SW | Owner decisions DEC-006..010 (Electron desktop app built step by step, Clock In required, auto+manual status, break/lunch wallets). Wrote `docs/WEB_APP_WALKTHROUGH.md`. Desktop Step 1: empty Electron window in `desktop/`. | DEC-006–010, D-01, QA-08 | `desktop/` |
| 2027-01-01 | PM | Git repository initialized and pushed to GitHub (private): github.com/Ermitanyo/personal-dashboard. Added root README and .gitignore. | REC-001 | commit 9826d64 |
| 2027-01-01 | SW | Desktop Step 2: Clock In / Clock Out (`desktop/renderer.js`), three work states, not saved between restarts. | D-02, QA-09, KI-007 | `desktop/` |
| 2027-01-01 | SW | Desktop Step 2b: saving. `desktop/preload.js` bridge, save/load in `main.js` (`%APPDATA%/life-os-desktop/lifeos-data.json`, safe write via temp file), renderer loads on start and saves on click; Clocked out resets on a new day. | D-02b, QA-10 | `desktop/` |
| 2027-01-01 | SW | Desktop Step 3: top bar with status pill + menu (Available / Break / Lunch), breaks stored as facts, Clock Out closes open break; clocked-out line now says "shift length" (includes breaks). | D-03, QA-11 | `desktop/` |
| 2027-01-01 | SW | Desktop Step 4: Offline (not clocked in) / Online (default after Clock In); status stored as a shift timeline; save file version 2 with upgrade of older files. | DEC-011, DEC-012, D-04a, QA-12 | `desktop/` |
| 2027-01-01 | SW | Desktop Step 5: Focus / Reset in the status menu; countdown; Focus → Reset → Available automatically; adjustable lengths (1–240 min, saved); catch-up after the app was closed. | D-05, QA-13 | `desktop/` |
| 2027-01-01 | SW | Desktop Step 5 redone per DEC-013: Available starts a fixed Focus 50 / Reset 10 loop; length inputs removed; menu reduced to Online, Available, Break, Lunch; late-detection rule → Online. | DEC-013, D-05r, QA-14 | `desktop/` |
| 2027-01-01 | SW | Desktop Step 5c: Offline is a wrap-up status in the menu; Clock Out only from Offline; not clocked in shows "Off shift". | DEC-014, D-05c, QA-15 | `desktop/` |
| 2027-01-01 | SW | Desktop Step 6: break and lunch wallets — cards under the status, wallet left in the menu, Break/Lunch countdown with overtime warning, shift history saved (file version 3), carry-over never reset. | DEC-015, D-04, QA-16 | `desktop/` |
| 2027-01-01 | SW | Desktop Step 7a: Schedule screen (`desktop/schedule.js`) with Today/Schedule switch, routine Mon–Fri 06:00–15:00, Day view (planned vs actual lanes + comparison list); save file v4 keeps routine and each shift's timeline. | DEC-016, D-07a, QA-17 | `desktop/` |
| 2027-01-01 | SW | Desktop Step 8: break rules — Break 15 / Lunch 60 taken whole with 15 s Undo and lock, unlock after 2 Focus sessions, 2 breaks + 1 lunch per shift (greyed when used), wallet counts breaks, over break / over lunch, "Xm over" in the Day view. | DEC-017, D-08, QA-18 | `desktop/` |
| 2027-01-01 | SW | Desktop Step 7b: week view + "My routine" with a day editor (`desktop/week.js`), date-only changes and routine versions (save file v5), Today screen with today's schedule, wallet moved into the status area, focus tracker and focus/shift streaks. Git branch workflow added to CLAUDE.md. | DEC-018, D-07b, QA-19 | `desktop/`, `CLAUDE.md` |
| 2027-01-01 | SW | Desktop 0.7.0: tests moved into the repo (`desktop/tests`, `npm test`), `npm run dev` with separate dev data, daily backups; GitHub Actions CI; PR template; local pre-push guard for `main`; engineering habits in CLAUDE.md/README. | DEC-019, D-11, QA-20 | `desktop/`, `.github/`, `.githooks/` |
