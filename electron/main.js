import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { autoUpdater } from 'electron-updater';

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
    frame: false, // 🚨 LA MAGIE OPÈRE ICI : Cache la barre Windows par défaut !
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true, // Obligatoire pour la sécurité
      preload: path.join(__dirname, 'preload.cjs') // Charge notre pont
    },
  });

  // --- Écouteurs d'événements venant de React ---
  ipcMain.on('window-minimize', () => mainWindow.minimize());
  ipcMain.on('window-maximize', () => {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  });
  ipcMain.on('window-close', () => mainWindow.close());
  // ----------------------------------------------

  mainWindow.setMenuBarVisibility(false);

  const isDev = !app.isPackaged;
  if (!isDev) {
    // Inject the Read-Only token so the app can access your private repo
    autoUpdater.requestHeaders = {
      'Authorization': `Bearer github_pat_PASTE_YOUR_TOKEN_HERE`
    };
    
    // Automatically download the update when found
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;

    // Log update events (Optional: useful for debugging)
    autoUpdater.on('update-downloaded', () => {
      console.log('Update downloaded! It will install when the app closes.');
      // You can also send an IPC message to React here to show a "Restart to Update" button!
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

  if (!app.isPackaged === false) {
    autoUpdater.checkForUpdatesAndNotify();
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});