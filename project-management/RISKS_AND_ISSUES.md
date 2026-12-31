# Risks and Issues

| ID | Type (Risk/Issue) | Description | Likelihood | Impact / severity | Mitigation or resolution | Owner | Status |
|---|---|---|---|---|---|---|---|
| R-01 | Risk | Data loss: localStorage cleared by browser cleanup or a different browser profile | Medium | High | JSON export in Settings (REC-005); persistence upgrade + import (T-206) | AI/Owner | Open |
| R-02 | Risk | Corporate integrations (Calabrio/NICE) unavailable: APIs are typically employer/tenant-licensed and need admin authorization | High | Medium | App designed to work fully without integrations; manual schedule / calendar import fallback; investigation T-504 before any build | Owner | Open |
| R-03 | Risk | Scope growth across 10 modules slows delivery | Medium | Medium | Phased roadmap; each phase must be usable; features must serve a stated purpose (§7) | AI | Open |
| R-04 | Risk | Session-method claims made without research | Low | Medium | Neutral defaults labelled "not a claimed method"; T-301 research first | AI | Mitigated |
| R-05 | Risk | Browser limits (no always-on-top, no app launching) misunderstood as features | Low | Medium | Capabilities table in SYSTEM_ARCHITECTURE §5; UI marks planned modules | AI | Mitigated |
| R-06 | Risk | Privacy: work schedules/attendance are sensitive | Low | Medium | Local-only storage, no network calls; revisit before any sync/integration | AI | Open |
| KI-001 | Issue | Time zone is the OS time zone; not separately configurable | — | Low | T-405 | AI | Open |
| KI-002 | Issue | Data lives in one browser profile on one PC | — | Medium | T-206 / desktop wrapper | AI | Open |
| KI-003 | Issue | Backup export exists but no import | — | Medium | T-206 | AI | Open |
| KI-004 | Issue | Scheduled-break rules not yet driven by a real schedule (manual breaks only) | — | Medium | T-403 | AI | Open (by design until Phase 4) |
| KI-005 | Issue | A shift left open overnight shows as still clocked in, with no warning | — | Low | OQ-8 / T-303 | Owner decision | Open |
| KI-006 | Issue | Only one session can be "active task"-linked; task title shown as "(deleted task)" if the task is removed | — | Low | Accept for now; snapshot title in history later if needed | AI | Open |
| KI-007 | Issue | Desktop check: one automated run read "Clocked in" at startup before any click; not reproduced in 2 later runs; cause unknown | — | Low | Watch for it; if the owner ever sees the app start as Clocked in, report it | AI | Open |

## Open questions
OQ-1 … OQ-9 in `docs/STATUS_STATE_MODEL.md` §5; REC-003 organization model.

## External dependencies
- npm packages (React, Zustand, Vite, Vitest, ESLint, puppeteer-core for tests).
- Installed Chrome for the browser smoke test.
- Future: Rust toolchain (if Tauri), holiday data source, music service APIs, employer approval for corporate data.

## Safety, privacy, ethics, and compliance concerns
- Never present local attendance as corporate attendance (enforced in UI copy and `source: 'LOCAL'`).
- Accessing employer systems requires employer authorization; do not scrape or bypass.
- Streaks/gamification must not encourage unhealthy patterns (REC-006).
