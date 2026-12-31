// main.js — the "main process".
// This file runs first when the app starts. Its job is to manage the app
// itself: open windows, close the app. It is NOT the screen you see; the
// screen is index.html, which this file loads into a window.

const { app, BrowserWindow } = require('electron');

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    title: 'LIFE OS',
    backgroundColor: '#0e1014', // same dark colour as the page, so there is no white flash on open
  });

  win.loadFile('index.html');
}

// Electron needs a moment to get ready before it can open windows.
app.whenReady().then(createWindow);

// On Windows, closing the last window should quit the app.
app.on('window-all-closed', () => {
  app.quit();
});
