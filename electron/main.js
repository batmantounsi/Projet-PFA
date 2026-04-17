import { app, BrowserWindow, ipcMain, dialog } from 'electron'; // <-- Added 'dialog'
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
    frame: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs')
    },
  });

  ipcMain.on('window-minimize', () => mainWindow.minimize());
  ipcMain.on('window-maximize', () => {
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
  });
  ipcMain.on('window-close', () => mainWindow.close());

  mainWindow.setMenuBarVisibility(false);

  const isDev = !app.isPackaged;

  if (!isDev) {
    // 🚨 LA CORRECTION EST ICI : Définir la variable d'environnement officielle
    process.env.GH_TOKEN = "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";
    
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;

    // --- LOUD DEBUGGERS ---
    autoUpdater.on('checking-for-update', () => {
      console.log('Checking for updates...');
    });

    autoUpdater.on('update-available', (info) => {
      dialog.showMessageBox({ title: 'Updater', message: `Update found! Version: ${info.version}. Downloading in background...` });
    });

    autoUpdater.on('update-not-available', (info) => {
      dialog.showMessageBox({ title: 'Updater', message: `No update found. You are currently on the latest version.` });
    });

    autoUpdater.on('error', (err) => {
      dialog.showErrorBox('Auto-Updater Error', err == null ? "unknown" : (err.stack || err).toString());
    });

    autoUpdater.on('update-downloaded', () => {
      dialog.showMessageBox({ title: 'Updater', message: 'Update downloaded! Close the app to install.' });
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