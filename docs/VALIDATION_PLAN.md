# Validation Plan — LIFE OS

## What must be validated?
1. **Rules** — every transition in `STATUS_STATE_MODEL.md` behaves as written.
2. **Time correctness** — timers, day boundaries, time zones, interruptions.
3. **UI flows** — the owner can perform each module's core actions; status is always visible and correct.
4. **Data integrity** — no duplicate/overlapping records; data survives reloads; history is never lost.
5. **Honesty** — planned features are labelled; local attendance never presented as corporate.
6. **Usability** — owner finds it understandable (owner acceptance).

## Validation methods
| Layer | Method | Tool | When |
|---|---|---|---|
| Pure core | Unit tests with fixed timestamps | Vitest (`npm test`) | Every change to `core/` |
| Static | Type check + lint | `npm run typecheck`, `npm run lint` | Every change |
| Build | Production build | `npm run build` | Every change |
| UI flows | Browser smoke test against production build | `npm run e2e` (puppeteer-core + installed Chrome) | Every UI change; extend per feature |
| Visual | Screenshot review | `app/e2e/shots/` | UI changes |
| Acceptance | Owner uses it on a real day | Owner | End of each phase |

## Test/evaluation cases
| ID | Requirement / objective | Method | Expected evidence | Status |
|---|---|---|---|---|
| V-01 | STS/ATT/SES/BRK rules | Unit T01–T21 | All pass | PASSED (QA-02) |
| V-02 | Selectors & time helpers | Unit (7) | All pass | PASSED (QA-02) |
| V-03 | Phase 1 UI flows | Browser smoke (22 checks) | All pass, no console errors | PASSED (QA-03) |
| V-04 | Untested UI paths (settings, notes edit, deletes) | Extend browser test | Pass | NOT TESTED (QA-07) |
| V-05 | Owner acceptance Phase 1 | Owner trial | Owner sign-off | NOT TESTED (QA-06) |
| V-06 | Scheduled-break hand-off end-to-end | Browser test with work schedule | Focus→break, no Reset | Planned (Phase 4) |
| V-07 | Accessibility basics (keyboard, contrast) | Manual + axe check | No critical issues | Planned |

## Safety, ethics, privacy, and compliance considerations
Local-only data; no telemetry; no corporate system access without employer authorization.

## Acceptance / completion criteria
A phase is **COMPLETED** when its tasks are built and automated checks pass; **VERIFIED** for the owner only
after owner acceptance (V-05-style) is recorded.

## Limitations of validation
Synthetic timestamps cannot fully reproduce real DST/sleep behaviour; one browser and viewport tested so far.
