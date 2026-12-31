// renderer.js — the code that runs inside the window (the "renderer").
// Step 2: Clock In / Clock Out.
// Step 2b: the state is saved (through preload.js -> main.js) and loaded again
// when the app opens, so closing the app no longer forgets your clock-in.

// ---- 1. The data ("state") -------------------------------------------------
// Work status can be one of three values (see docs/STATUS_STATE_MODEL.md):
//   'NOT_CLOCKED_IN'  -> haven't started work yet
//   'CLOCKED_IN'      -> working
//   'CLOCKED_OUT'     -> finished work for now
let workStatus = 'NOT_CLOCKED_IN';
let clockedInAt = null; // the moment you clocked in (a Date), or null
let clockedOutAt = null; // the moment you clocked out (a Date), or null

// ---- 2. Find the parts of the page we will change -------------------------
const statusText = document.getElementById('status-text');
const detailText = document.getElementById('detail-text');
const clockButton = document.getElementById('clock-button');

// ---- 3. Small helpers ------------------------------------------------------
function formatTime(date) {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function isToday(date) {
  return date.toDateString() === new Date().toDateString();
}

function formatDuration(ms) {
  const totalMinutes = Math.floor(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

// ---- 4. Draw the screen from the state -------------------------------------
// Rule: we never change the text directly when a button is clicked. We change
// the STATE, then call render(), which redraws everything from the state.
// That way the screen can never disagree with the data.
function render() {
  // "Clocked out" means you finished work TODAY. On a new day, start fresh.
  if (workStatus === 'CLOCKED_OUT' && !isToday(clockedOutAt)) {
    workStatus = 'NOT_CLOCKED_IN';
  }

  if (workStatus === 'NOT_CLOCKED_IN') {
    statusText.textContent = 'Not clocked in';
    detailText.textContent = 'Clock In to start your work day.';
    clockButton.textContent = 'Clock In';
  } else if (workStatus === 'CLOCKED_IN') {
    statusText.textContent = 'Clocked in';
    detailText.textContent = `Since ${formatTime(clockedInAt)}`;
    clockButton.textContent = 'Clock Out';
  } else if (workStatus === 'CLOCKED_OUT') {
    statusText.textContent = 'Clocked out';
    const worked = clockedOutAt - clockedInAt; // subtracting Dates gives milliseconds
    detailText.textContent = `${formatTime(clockedInAt)} – ${formatTime(clockedOutAt)} · worked ${formatDuration(worked)}`;
    clockButton.textContent = 'Clock In';
  }
  // A data attribute lets the CSS colour the status (see index.html <style>).
  document.body.dataset.status = workStatus;
}

// ---- 5. Saving and loading -------------------------------------------------
// A Date can't be stored in a file directly, so we save it as text in the
// standard ISO format ("2027-01-01T09:12:00.000Z") and turn it back into a
// Date when loading.
function save() {
  window.lifeos.saveState({
    workStatus,
    clockedInAt: clockedInAt ? clockedInAt.toISOString() : null,
    clockedOutAt: clockedOutAt ? clockedOutAt.toISOString() : null,
  });
}

async function load() {
  const saved = await window.lifeos.loadState(); // null on the very first run
  if (saved) {
    workStatus = saved.workStatus;
    clockedInAt = saved.clockedInAt ? new Date(saved.clockedInAt) : null;
    clockedOutAt = saved.clockedOutAt ? new Date(saved.clockedOutAt) : null;
  }
}

// ---- 6. What happens when the button is clicked ----------------------------
clockButton.addEventListener('click', () => {
  if (workStatus === 'CLOCKED_IN') {
    clockedOutAt = new Date();
    workStatus = 'CLOCKED_OUT';
  } else {
    // From NOT_CLOCKED_IN or CLOCKED_OUT, the button starts a new work period.
    clockedInAt = new Date();
    clockedOutAt = null;
    workStatus = 'CLOCKED_IN';
  }
  save(); // remember the change
  render();
});

// ---- 7. When the app opens: load saved data, then draw the screen ----------
load().then(render);
