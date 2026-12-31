# Recommendations

| ID | Recommendation | Problem / context | Benefits | Trade-offs / alternatives | Priority | Status |
|---|---|---|---|---|---|---|
| REC-001 | Put the project under Git (local repo; optional private remote) | Folder is not version-controlled; OneDrive sync is not version history | Reviewable history, safe rollback, clear "what changed" per phase | Small learning curve; avoid committing `node_modules` (already in `.gitignore`) | High | IMPLEMENTED (2027-01-01) |
| REC-002 | Move `app/node_modules` out of OneDrive sync (or move the project to a non-synced folder such as `C:\dev\`) | Dependency install took >6 min, likely OneDrive syncing thousands of files | Faster installs, less sync churn | Must exclude folder in OneDrive settings or relocate project | Medium | PROPOSED |
| REC-003 | Organization model: **Area → Project → To-do**, plus free **tags**; Goals and Routines link to an Area or Project optionally | §2.02 asks for clear hierarchy without unnecessary layers | Two fixed levels are easy to navigate; tags cover cross-cutting categories | Alternative A: Projects only + tags (simpler). Alternative B: Categories only (flat). | High | PROPOSED — owner decision needed (T-201) |
| REC-004 | Adopt Tauri as the desktop wrapper when Workspace launchers or always-on-top become the priority | Browser cannot launch apps or float on top | Small native app, real always-on-top window, SQLite | Requires Rust toolchain install; Electron is the JS-only fallback | Medium | PROPOSED (evaluate in T-304) |
| REC-005 | Export a JSON backup weekly until persistence is upgraded | localStorage can be wiped by clearing browser data | Prevents data loss | Manual step | High | PROPOSED |
| REC-006 | Streak rule proposal for Phase 2: streak counts **scheduled** occurrences only; rest days and paused routines are neutral; a "skip" with reason is neutral up to N per period; only a missed scheduled occurrence breaks it | §2.08 humane streaks | Understandable and configurable; doesn't punish rest | Needs owner confirmation of N and of "skip" semantics | Medium | PROPOSED |

Statuses: PROPOSED, ACCEPTED, REJECTED, DEFERRED, IMPLEMENTED, VERIFIED.
A recommendation is not approved merely because it is recorded here.
