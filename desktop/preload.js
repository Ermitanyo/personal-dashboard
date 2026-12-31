// preload.js — the "bridge" between the window and the main process.
//
// The window (renderer.js) is not allowed to touch files on your PC. That's a
// safety rule: if anything bad ever got into the page, it couldn't harm your
// computer. This file runs just before the page loads and hands the page
// exactly two abilities, nothing more:
//
//   window.lifeos.loadState()       -> asks main.js for the saved data
//   window.lifeos.saveState(data)   -> asks main.js to save the data

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('lifeos', {
  // "invoke" sends a message to main.js and waits for the answer.
  loadState: () => ipcRenderer.invoke('state:load'),
  saveState: (data) => ipcRenderer.invoke('state:save', data),
});
