# LIFE OS

A personal productivity and work command center. **One life. Two modes.**
Life is always on; Clock In adds a work layer (work status, breaks, lunch, focus sessions); Clock Out removes it.

## What's in this repository

| Folder | What it is | Status |
|---|---|---|
| `desktop/` | The **desktop app** (Electron), built step by step | Step 5 done: Clock In / Out; statuses Online, Available (starts Focus 50 / Reset 10 loop), Break, Lunch, Offline (wrap up, then Clock Out); Step 6: break & lunch wallets with carry-over; Step 7a: Schedule Day view (planned vs actual); Step 8: break rules; Step 7b: week view + editing, streaks; saved |
| `app/` | The **web version**, a learning/reference version | Phase 1 built: dashboard, Clock In/Out, breaks, Focus/Reset, to-dos, goals, schedule, notes |
| `docs/` | Requirements, architecture, status rules, walkthrough | `docs/WEB_APP_WALKTHROUGH.md` is a beginner tour |
| `project-management/` | Tasks, decisions, QA evidence, risks, next steps | Kept up to date with the real state |

## Run it

```bash
# Desktop app
cd desktop
npm install
npm start

# Web version
cd app
npm install
npm run dev
```

Requires Node.js 20+.

## Where to start reading
1. `PROJECT_PROFILE.md`: what the project is and its scope
2. `docs/WEB_APP_WALKTHROUGH.md`: guided tour
3. `project-management/DECISION_LOG.md`: the decisions made so far
