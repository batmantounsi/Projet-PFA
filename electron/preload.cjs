const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  minimize: () => ipcRenderer.send('window-minimize'),
  maximize: () => ipcRenderer.send('window-maximize'),
  close: () => ipcRenderer.send('window-close'),
  
  // 🚨 NEW: Channels for the Splash Screen Updater
  onUpdaterStatus: (callback) => ipcRenderer.on('updater-status', (_event, text) => callback(text)),
  onUpdaterProgress: (callback) => ipcRenderer.on('updater-progress', (_event, percent) => callback(percent))
});