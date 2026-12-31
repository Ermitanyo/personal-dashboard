# Web App Walkthrough (the learning version)

This is a step-by-step tour of the web version of LIFE OS in `app/`. It's for learning: read it while the app
is open. The desktop app is being built separately, step by step.

---

## Part A — Using the app

### Step 1. Start it
1. Open a terminal in VS Code (menu **Terminal → New Terminal**).
2. Type `cd app` and press Enter. This moves into the app folder.
3. Type `npm run dev` and press Enter.
4. The terminal prints an address like `http://localhost:5173`. Ctrl+click it to open it in your browser.
5. To stop the app later, click the terminal and press **Ctrl+C**.

> **What's happening:** `npm run dev` starts a small local web server on your own PC. "localhost" means
> "this computer". Nothing goes on the internet.

### Step 2. Look at the screen layout
- **Left:** the menu (Dashboard, Goals & To-Do, Session Center, …). Items marked **P2 / P5** are planned for later.
- **Top bar:** clock and date, **Online/Offline**, your **work status**, and the **Clock In** button.
- **Middle:** the current page. You start on the Dashboard.

### Step 3. Online / Offline
Click the green **Online** pill: it switches to Offline. This is only a "do not disturb"-style signal for
yourself. It does **not** clock you in or out.

### Step 4. Clock In
Click **Clock In** (top right).
- The status changes to **Clocked in · Available**.
- The **Work mode** card now shows when you clocked in, time worked, and time on breaks.
- Small grey text says the record is local and **not** official company attendance.

### Step 5. Add a to-do and make it your active task
1. In **Today's to-do**, type something, e.g. *Learn how Clock In works*, and click **Add**.
2. Click the **★** on that row. It's now your **active task**, and your next Focus session will be about it.

### Step 6. Start a Focus session
1. In the **Session** card, click **Start Focus**. The timer counts down from 45:00.
2. Try **Pause**: the timer stops. Your status stays **Available**, because a pause is not a break.
3. Click **Resume**.
4. Click **Full screen** for the distraction-free view. Press **Esc** to come back.

### Step 7. Go to another page while focusing
Click **Schedule** in the menu. A **mini player** appears at the bottom right with the timer and Pause/Finish.
That's the "mini Focus" view: the session keeps running wherever you go.

### Step 8. Reload the page
Press **F5**. The timer is still correct. (Section B explains how.)

### Step 9. Take a break
Back on the Dashboard, click **Start break**.
- The Focus session ends and is saved in history as "ended by break".
- Status becomes **Clocked in · Corporate break**, and you can't start a session during it.
- Click **End break** to go back to **Available**.

### Step 10. Add an event
On **Schedule**, add a title, pick **Personal** or **Work**, set the times, and click **Add event**. Personal events have a
teal edge and Work events an indigo edge. The Dashboard shows the next 7 days.

### Step 11. Look at history, then Clock Out
- **Session Center → History** lists every session and how it ended.
- **Clock Out** (top right) asks for confirmation, ends the work session and closes the shift.

### Step 12. Notes and backup
- **Notes:** write, pin 📌 and delete notes.
- **Settings → Export backup** downloads your data as a file. Your data lives only in this browser.

---

## Part B — How it works inside (plain words)

### Idea 1: three layers, like a restaurant
| Layer | Folder | Restaurant comparison |
|---|---|---|
| **UI** (what you see) | `app/src/ui/` | The dining room and the waiters: shows things, takes your order. |
| **Store** (memory) | `app/src/store/` | The order desk: remembers everything and passes orders on. |
| **Core** (rules) | `app/src/core/` | The kitchen's recipe book: decides exactly what happens. |

When you click **Start break**:
1. The **button** (UI) sends the order `START_BREAK` to the store.
2. The **store** asks the **rule book** (`core/workEngine.ts`): "Here's the current situation and this order. What now?"
3. The rule book answers: "End the Focus session as *ended by break*, and open a break record."
4. The store saves the answer, and every screen updates.

**Why:** the rules live in one place only. When a rule changes, we change one file and every screen follows.

### Idea 2: save facts, not status
The app never saves "status = On break". It saves **facts**: "clocked in at 09:00", "break started at
10:30, not ended". The status is **worked out** from those facts every second
(`core/status.ts`). Facts can't contradict themselves, so the status can never get "stuck wrong".

### Idea 3: why the timer survives a reload
A cheap timer counts down 45:00, 44:59, … and loses its place if the page reloads. LIFE OS instead saves
**when the session started** and how long it was paused. Every second it calculates
*remaining = planned − (now − start − paused time)*. Reload, switch pages or close the laptop, and the
math still gives the right answer.

### Idea 4: one clock for everything
`store/clock.ts` is the only "ticking" thing in the app. Once a second it updates the clock display and
checks whether a session has finished. One clock means every screen shows the same time.

### Idea 5: tests check the rules for us
`core/workEngine.test.ts` has small automatic checks such as "if a break starts during Focus, Focus ends".
Run `npm test` in the `app` folder: you'll see **28 passed**. If someone breaks a rule later, a test fails.

---

## Glossary
- **npm:** a tool that downloads code libraries and runs project commands (`npm run dev`, `npm test`).
- **React:** a library for building screens out of reusable pieces called *components*.
- **TypeScript:** JavaScript with *types*: it checks, for example, that a status can only be one of the allowed values.
- **localStorage:** a small storage box inside your browser where the app saves your data.
- **Component:** one reusable piece of screen, e.g. the Clock In button.
