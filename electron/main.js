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
    transparent: true, // Enables the rounded corners and floating effect
    frame: false,
    alwaysOnTop: true,
    resizable: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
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
  // 🚨 PASTE YOUR REAL GITHUB TOKEN HERE AGAIN!
  process.env.GH_TOKEN = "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";
  
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  // Scenario A: No update found. Launch the app!
  autoUpdater.on('update-not-available', () => {
    // Artificial delay of 1.5s so the user can enjoy your beautiful splash screen
    setTimeout(() => createMainWindow(), 1500); 
  });

  // Scenario B: No internet / Error. Fallback to launching the app!
  autoUpdater.on('error', (err) => {
    console.log("Updater Error: ", err);
    setTimeout(() => createMainWindow(), 1500);
  });

  // Scenario C: Update found! It stays on the Splash screen while downloading, then restarts.
  autoUpdater.on('update-downloaded', () => {
    autoUpdater.quitAndInstall();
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