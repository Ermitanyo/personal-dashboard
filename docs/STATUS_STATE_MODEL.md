# Status State Model and Transition Rules

> Status: **Implemented and unit-tested** for everything marked ✅. Rules marked 🔌 are implemented and
> tested in the engine but **not yet connected** to a real schedule (that arrives with work schedules).
> Items under "Open questions" are **AI-proposed working rules awaiting owner approval**.
>
> Code: `app/src/core/workEngine.ts` (transitions), `app/src/core/status.ts` (derivation).
> Tests: `app/src/core/workEngine.test.ts` (IDs T01–T21 below).

## 1. Core idea: store facts, derive status

LIFE OS does **not** keep a "status" field. It stores facts:

| Fact | Meaning |
|---|---|
| `Shift` | One Clock In → Clock Out period (`clockOutAt = null` while clocked in). Contains its `BreakRecord`s. |
| `BreakRecord` | A corporate break or lunch inside a shift (`endedAt = null` while in progress). |
| `ActiveSession` | The one current Focus/Reset session, if any (`runningSince = null` means paused). |
| `SessionRecord` | A finished session with its outcome — never deleted. |
| `presence` | The user's ONLINE/OFFLINE choice. |

Status is **calculated** from these on every render. Because there is only one source, the dashboard,
top bar, mini player and Focus screen can never disagree, and a crash cannot leave a stale status behind.

## 2. The three status dimensions

```
A. PRESENCE      ONLINE | OFFLINE                       (user-controlled; never affects attendance)

B. WORK          NOT_CLOCKED_IN                          no shift ended today and none open
                 CLOCKED_IN ── activity:  AVAILABLE      open shift, no open break
                                          CORPORATE_BREAK open break of kind CORPORATE_BREAK
                                          LUNCH           open break of kind LUNCH
                 CLOCKED_OUT                             no open shift; a shift ended today

C. SESSION       NO_SESSION | FOCUS | RESET | PAUSED     from ActiveSession
```

Valid combinations: sessions exist only while **not** on a break/lunch (the engine enforces this).
Each session records a **context** — `WORK` if started while clocked in, otherwise `PERSONAL`
("one life, two modes": you can run a study Focus session at home without clocking in).

## 3. Transition table

Notation: *S* = active session, *B* = open break. "End S (X)" = S is moved to history with outcome X.

| # | Event | Precondition | Effect | Rule | Test |
|---|---|---|---|---|---|
| 1 | **Clock In** | not clocked in | New shift opens → CLOCKED_IN · AVAILABLE. Running PERSONAL session keeps running (context unchanged). | — | T01 ✅ |
| 2 | Clock In | already clocked in | **Rejected** (no duplicate shift). | dup. records | T02 ✅ |
| 3 | **Clock Out** | clocked in | Close B (if any) at now; End S (ENDED_BY_CLOCK_OUT) if S is WORK; close shift → CLOCKED_OUT. | R9, R10 | T03–T05 ✅ |
| 4 | Clock Out | PERSONAL session running | Session continues. | one life | T06 ✅ |
| 5 | **Start Focus / Reset** | no S, no B | New S, running; context WORK/PERSONAL by clock-in state; uses active task. | — | T07 ✅ |
| 6 | Start session | S exists, or B open | **Rejected.** | R4 | T08, T16 ✅ |
| 7 | **Pause** | S running | S paused; elapsed time frozen. **No break record.** Work activity stays AVAILABLE. | R11 | T09 ✅ |
| 8 | **Resume** | S paused | S running again from where it stopped. | — | T09 ✅ |
| 9 | **Focus/Reset completes** (timer) | S running, planned time reached | End S (COMPLETED) at the **exact planned end**, even if noticed later. If auto-cycle: start the other kind at that instant. | R8 | T10, T12 ✅ |
| 10 | **Finish** (manual) | S exists | End S (COMPLETED if planned time reached, else ENDED_EARLY). Auto-cycle applies. | — | T11 ✅ |
| 11 | **Skip** | S is RESET | End S (SKIPPED). Auto-cycle may start Focus. Skip on Focus is rejected (use Finish). | — | T11 ✅ |
| 12 | **Corporate break start** (manual) | clocked in, no B | End S (ENDED_BY_BREAK) if any; open B → CORPORATE_BREAK. | R1, R4 | T14 ✅ |
| 13 | **Lunch start** (manual) | clocked in, no B | End S (ENDED_BY_LUNCH) if any; open B → LUNCH. | R1, R4 | T14 pattern ✅ |
| 14 | Break/lunch start | not clocked in, or B open | **Rejected** (no overlap). | R5 | T15 ✅ |
| 15 | **Break / lunch end** | B open | Close B → AVAILABLE · NO_SESSION. No session auto-starts. | R6, R7 | T16 ✅ |
| 16 | **Focus ends at scheduled break** | Focus completes, scheduled break starts within 0–60 s after | End Focus (COMPLETED); open scheduled B at the Focus end. **No Reset.** | R2, R3 | T17 🔌 |
| 17 | **Scheduled break begins mid-session** | any S, scheduled start reached | End S at the break's start (ENDED_BY_BREAK/LUNCH); open scheduled B. | R4 | T18 🔌 |
| 18 | Scheduled break seen again | already recorded (even if user ended it early) | Ignored — recorded once per scheduled start. | R5 | T19 🔌 |
| 19 | Auto-cycled Reset meets later scheduled break | Reset running at break start | Reset ends (ENDED_BY_BREAK) at break start; no overlap. | R1, R5 | T20 🔌 |
| 20 | Scheduled break started before Clock In | clock in during a break window | Break recorded from Clock In time, never before the shift. | integrity | T21 🔌 |
| 21 | **Unexpected interruption** (app closed, PC asleep, crash) | — | All state is persisted on every change. On reopen the clock TICKs immediately: an expired session is completed at its true end time and flagged `detectedLate`; **auto-cycle does not chain** sessions that would have run while closed (>60 s late). An open shift or break stays open. | R10 | T10, T13 ✅ |

## 4. Constants

| Name | Value | Purpose |
|---|---|---|
| `BREAK_ALIGN_GRACE_MS` | 60 s | A Focus ending this close before a scheduled break goes straight into it (row 16). |
| `AUTO_CYCLE_MAX_DELAY_MS` | 60 s | Auto-cycle only if the end was detected within this time (row 21). |
| `LATE_DETECTION_MS` | 5 s | Above this, a record is flagged `detectedLate`. |

## 5. Open questions — working rules that need owner confirmation

| ID | Question | Working rule implemented | Alternatives |
|---|---|---|---|
| OQ-1 | Can Focus/Reset run when **not** clocked in? | **Yes**, tagged PERSONAL. | Only allow sessions while clocked in (strict reading of the work-status tree). |
| OQ-2 | Does Clock Out end a PERSONAL session? | **No**; only WORK sessions end. | End every session on Clock Out. |
| OQ-3 | A **paused** session when a break starts? | Ended (ENDED_BY_BREAK) like a running one. | Keep it paused through the break and offer Resume afterwards. |
| OQ-4 | After a break, should auto-cycle restart Focus? | **No** — returns to Ready; user starts Focus. ("only when appropriate") | Auto-start Focus after breaks when auto-cycle is on. |
| OQ-5 | What does ONLINE/OFFLINE mean? | A manual availability signal set by the user. | Network connectivity; or idle detection. Could show both. |
| OQ-6 | Scheduled breaks: start automatically or prompt? | Engine starts them automatically (once connected). | Prompt "Your break started — begin it?" and wait. |
| OQ-7 | Should a Focus be **shortened at start** so it ends exactly when a known break begins? | Not done; the break cuts it (row 17). | Cap planned length to the next break start. |
| OQ-8 | Open shift left overnight (forgot to clock out)? | Stays open, no warning yet. | Warn after N hours; offer to set the real clock-out time (edit with audit note). |
| OQ-9 | Should the scheduled break end automatically at its scheduled end? | Not yet — user ends it. | Auto-end at scheduled end and return to Ready. |

## 6. Attendance integrity
Every shift has `source: 'LOCAL'` and the UI states: *"Attendance is recorded locally by LIFE OS. It is not
verified corporate attendance."* No screen may present local records as official corporate attendance.
