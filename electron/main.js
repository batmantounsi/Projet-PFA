import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pkg from 'electron-updater';
const { autoUpdater } = pkg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: "UniPlatform",
    frame: false, // Cache la barre Windows
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true, // Sécurité
      preload: path.join(__dirname, 'preload.cjs')
    },
  });

  // --- IPC Listeners ---
  ipcMain.on('window-minimize', () => mainWindow.minimize());
  ipcMain.on('window-maximize', () => {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  });
  ipcMain.on('window-close', () => mainWindow.close());
  // ---------------------

  mainWindow.setMenuBarVisibility(false);

  const isDev = !app.isPackaged;

  // --- Auto Updater Config ---
  if (!isDev) {
    autoUpdater.requestHeaders = {
      // 🚨 REMEMBER TO PASTE YOUR REAL TOKEN HERE:
      'Authorization': `Bearer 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` 
    };
    
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;

    autoUpdater.on('update-downloaded', () => {
      console.log('Update downloaded! It will install when the app closes.');
    });
  }

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();

  // Check for updates only in production
  if (app.isPackaged) {
    autoUpdater.checkForUpdatesAndNotify();
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});