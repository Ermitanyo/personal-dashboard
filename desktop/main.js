// main.js — the "main process".
// This file runs first when the app starts. Its job is to manage the app
// itself: open windows, close the app, and (since Step 2b) read and write
// the save file. It is NOT the screen you see; the screen is index.html.

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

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
    title: 'LIFE OS',
    backgroundColor: '#0e1014', // same dark colour as the page, so there is no white flash on open
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'), // load the bridge
      contextIsolation: true, // keep the page and the bridge separate (safety)
      nodeIntegration: false, // the page cannot use Node.js / files directly (safety)
    },
  });

  win.loadFile('index.html');
}

// Electron needs a moment to get ready before it can open windows.
app.whenReady().then(createWindow);

// On Windows, closing the last window should quit the app.
app.on('window-all-closed', () => {
  app.quit();
});
