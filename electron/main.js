import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pkg from 'electron-updater';
const { autoUpdater } = pkg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow;
let splashWindow; // We now control TWO windows!

const isDev = !app.isPackaged;

// 1. THE TINY DISCORD-STYLE UPDATER WINDOW
function createSplashWindow() {
  splashWindow = new BrowserWindow({
    width: 300,
    height: 350,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    resizable: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs') // 🚨 ATTACHED PRELOAD HERE!
    }
  });

  const splashPath = isDev
    ? path.join(__dirname, '../public/splash.html')
    : path.join(__dirname, '../dist/splash.html');

  splashWindow.loadFile(splashPath);
}

// 2. THE MAIN REACT APP
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: "UniPlatform",
    frame: false,
    show: false, // 🚨 Secret trick: load it invisibly in the background!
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

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  // Once React is fully loaded, close the splash screen and show the app!
  mainWindow.once('ready-to-show', () => {
    if (splashWindow && !splashWindow.isDestroyed()) {
      splashWindow.close();
    }
    mainWindow.show();
  });
}

// 3. AUTO UPDATER LOGIC
if (!isDev) {
  process.env.GH_TOKEN = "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";
  
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  // Send text updates to the splash screen
  autoUpdater.on('checking-for-update', () => {
    if (splashWindow) splashWindow.webContents.send('updater-status', 'Recherche de mises à jour...');
  });

  autoUpdater.on('update-available', (info) => {
    if (splashWindow) splashWindow.webContents.send('updater-status', `Mise à jour v${info.version} trouvée !`);
  });

  // Scenario A: No update found. Launch the app!
  autoUpdater.on('update-not-available', () => {
    if (splashWindow) splashWindow.webContents.send('updater-status', 'Lancement de UniPlatform...');
    setTimeout(() => createMainWindow(), 1000); 
  });

  // 🚨 THE LIVE PROGRESS BAR MAGIC
  autoUpdater.on('download-progress', (progressObj) => {
    if (splashWindow) {
      const percent = Math.round(progressObj.percent);
      splashWindow.webContents.send('updater-status', `Téléchargement... ${percent}%`);
      splashWindow.webContents.send('updater-progress', percent);
    }
  });

  // Scenario B: No internet / Error. Fallback to launching the app!
  autoUpdater.on('error', (err) => {
    console.log("Updater Error: ", err);
    if (splashWindow) splashWindow.webContents.send('updater-status', 'Hors ligne. Lancement...');
    setTimeout(() => createMainWindow(), 1500);
  });

  // Scenario C: Update downloaded! Install and restart silently.
  autoUpdater.on('update-downloaded', () => {
    if (splashWindow) {
      splashWindow.webContents.send('updater-status', 'Installation en cours...');
      splashWindow.webContents.send('updater-progress', 100);
    }
    setTimeout(() => {
      autoUpdater.quitAndInstall(false, true); // (isSilent, isForceRunAfter)
    }, 2000);
  });
}

// 4. THE LAUNCH SEQUENCE
app.whenReady().then(() => {
  if (!isDev) {
    createSplashWindow(); // Show the tiny window first
    autoUpdater.checkForUpdates(); // Trigger the check
  } else {
    createMainWindow(); // In development, skip straight to React
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});