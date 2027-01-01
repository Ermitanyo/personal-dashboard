// main.js — the "main process".
// This file runs first when the app starts. Its job is to manage the app
// itself: open windows, close the app, and (since Step 2b) read and write
// the save file. It is NOT the screen you see; the screen is index.html.

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

// ---- Real data vs dev data -------------------------------------------------
// `npm start`   -> your REAL data (life-os-desktop folder).
// `npm run dev` -> a separate DEV data folder (life-os-desktop-dev), so trying
//                  things out never touches your real record.
// (The tests use their own temporary folders through --user-data-dir.)
const DEV = process.argv.includes('--dev');
if (DEV) app.setPath('userData', path.join(app.getPath('appData'), 'life-os-desktop-dev'));

// ---- Saving data ------------------------------------------------------------
// The save file lives in Windows' app-data folder, e.g.
// C:\Users\<you>\AppData\Roaming\life-os-desktop\lifeos-data.json
// (this folder is outside OneDrive and outside the project).
function dataFilePath() {
  return path.join(app.getPath('userData'), 'lifeos-data.json');
}

function loadState() {
  try {
    const text = fs.readFileSync(dataFilePath(), 'utf8');
    return JSON.parse(text);
  } catch {
    // No file yet (first run) or the file is unreadable: start fresh.
    return null;
  }
}

function saveState(data) {
  const file = dataFilePath();
  const temp = file + '.tmp';
  // Write to a temporary file first, then rename it over the real one.
  // If the PC crashes mid-write, the old file is still intact.
  fs.writeFileSync(temp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(temp, file);
}

// ---- Daily backup ------------------------------------------------------------
// The first time the app opens each day, copy the save file into a "backups"
// folder next to it (lifeos-data-YYYY-MM-DD.json). Keep the newest 14.
// If an update ever damages the data, yesterday's copy is still there.
const KEEP_BACKUPS = 14;
function backupOncePerDay() {
  const file = dataFilePath();
  if (!fs.existsSync(file)) return;
  const dir = path.join(app.getPath('userData'), 'backups');
  fs.mkdirSync(dir, { recursive: true });
  const d = new Date();
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const target = path.join(dir, `lifeos-data-${day}.json`);
  if (!fs.existsSync(target)) fs.copyFileSync(file, target);
  const old = fs.readdirSync(dir).filter((f) => /^lifeos-data-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().reverse().slice(KEEP_BACKUPS);
  for (const f of old) fs.rmSync(path.join(dir, f));
}

// When the window asks (through preload.js), answer here.
ipcMain.handle('state:load', () => loadState());
ipcMain.handle('state:save', (_event, data) => saveState(data));

// ---- The window -------------------------------------------------------------
function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    title: DEV ? 'LIFE OS (dev data)' : 'LIFE OS',
    backgroundColor: '#0e1014', // same dark colour as the page, so there is no white flash on open
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'), // load the bridge
      contextIsolation: true, // keep the page and the bridge separate (safety)
      nodeIntegration: false, // the page cannot use Node.js / files directly (safety)
    },
  });

  // Keep our title (with "(dev data)" in dev mode) instead of the page's <title>.
  win.on('page-title-updated', (event) => event.preventDefault());
  win.loadFile('index.html');
}

// Electron needs a moment to get ready before it can open windows.
app.whenReady().then(() => {
  try {
    backupOncePerDay();
  } catch (e) {
    console.error('Backup failed:', e); // never stop the app because of a backup problem
  }
  createWindow();
});

// On Windows, closing the last window should quit the app.
app.on('window-all-closed', () => {
  app.quit();
});
