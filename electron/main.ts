import { app, BrowserWindow, ipcMain, net, protocol, session, shell } from 'electron';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { pathToFileURL } from 'node:url';
import { getSharedCedictEngine } from './cedictEngine';
import { getSharedStrokeEngine } from './strokeEngine';
import { synthesizeDesktopTts, type DesktopTtsRequest } from './ttsEngine';
import {
  checkForDesktopUpdates,
  downloadDesktopUpdate,
  getUpdateState,
  initDesktopAutoUpdater,
  quitAndInstallDesktopUpdate,
} from './updater';

const APP_SCHEME = 'app';
const APP_HOST = 'tutor';
const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;
const DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL;

// Đăng ký custom protocol với secure context để micro (getUserMedia), MediaRecorder,
// AudioContext và localStorage hoạt động ổn định, không xung đột cổng localhost.
protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

let mainWindow: BrowserWindow | null = null;

function resolveDistPath(requestPathname: string): string {
  const distDir = path.resolve(__dirname, '../dist');
  const decoded = decodeURIComponent(requestPathname);
  const safeRelative = decoded.replace(/^\/+/, '') || 'index.html';
  const candidate = path.resolve(distDir, safeRelative);

  if (candidate.startsWith(distDir) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return candidate;
  }
  return path.join(distDir, 'index.html');
}

function registerAppProtocol(): void {
  protocol.handle(APP_SCHEME, (request) => {
    const url = new URL(request.url);
    const filePath = resolveDistPath(url.pathname);
    return net.fetch(pathToFileURL(filePath).toString());
  });
}

function configurePermissions(): void {
  const allowedPermissions = new Set(['media', 'audioCapture', 'microphone', 'speech']);

  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback, details) => {
    const origin = details.requestingUrl || '';
    const isTrustedOrigin =
      origin.startsWith(APP_ORIGIN) || origin.startsWith('http://localhost:5173');
    if (isTrustedOrigin && allowedPermissions.has(permission)) {
      callback(true);
      return;
    }
    callback(false);
  });

  session.defaultSession.setPermissionCheckHandler((_webContents, permission, requestingOrigin) => {
    const isTrustedOrigin =
      requestingOrigin.startsWith(APP_ORIGIN) ||
      requestingOrigin.startsWith('http://localhost:5173');
    return isTrustedOrigin && allowedPermissions.has(permission);
  });
}

function getAppIconPath(): string | undefined {
  const candidates = [
    path.resolve(__dirname, '../assets/icon.ico'),
    path.resolve(__dirname, '../assets/icon.png'),
  ];
  return candidates.find((p) => fs.existsSync(p));
}

function createMainWindow(): void {
  const iconPath = getAppIconPath();

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 680,
    title: 'AI Chinese Speaking Tutor',
    backgroundColor: '#FAF8F5',
    autoHideMenuBar: true,
    icon: iconPath,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  // Mở các đường link ngoài (như Google AI Studio) bằng trình duyệt mặc định của hệ thống
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    const isAppUrl =
      url.startsWith(APP_ORIGIN) || (DEV_SERVER_URL ? url.startsWith(DEV_SERVER_URL) : false);
    if (!isAppUrl && (url.startsWith('http://') || url.startsWith('https://'))) {
      event.preventDefault();
      void shell.openExternal(url);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  if (DEV_SERVER_URL) {
    void mainWindow.loadURL(DEV_SERVER_URL);
  } else {
    void mainWindow.loadURL(`${APP_ORIGIN}/index.html`);
  }
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      }
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    app.setAppUserModelId('com.aichinesetutor.desktop');
    registerAppProtocol();
    configurePermissions();

    const ttsCacheDir = path.join(app.getPath('userData'), 'tts-cache');
    ipcMain.handle('tts:synthesize', async (_event, request: DesktopTtsRequest) => {
      return synthesizeDesktopTts(request, ttsCacheDir);
    });

    const cedictResourcePaths = [
      path.join(process.resourcesPath, 'dictionaries', 'cedict_1_0_ts_utf-8_mdbg.txt.gz'),
      path.resolve(__dirname, '../resources/dictionaries/cedict_1_0_ts_utf-8_mdbg.txt.gz'),
    ];
    ipcMain.handle('dict:lookup', (_event, text: string, offset: number) => {
      const engine = getSharedCedictEngine(cedictResourcePaths);
      return engine.lookupAtOffset(text, offset);
    });
    ipcMain.handle('dict:search', (_event, query: string, limit?: number) => {
      const engine = getSharedCedictEngine(cedictResourcePaths);
      return engine.search(query, limit);
    });

    const strokeResourcePaths = [
      path.join(process.resourcesPath, 'dictionaries', 'hanzi-strokes.json.gz'),
      path.resolve(__dirname, '../resources/dictionaries/hanzi-strokes.json.gz'),
    ];
    ipcMain.handle('dict:strokeData', (_event, char: string) => {
      const engine = getSharedStrokeEngine(strokeResourcePaths);
      return engine.getStrokeData(char);
    });

    ipcMain.handle('updater:getState', () => getUpdateState());
    ipcMain.handle('updater:check', () => checkForDesktopUpdates(false));
    ipcMain.handle('updater:download', () => downloadDesktopUpdate());
    ipcMain.handle('updater:install', () => {
      quitAndInstallDesktopUpdate();
    });

    createMainWindow();
    initDesktopAutoUpdater(() => mainWindow);

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        const strokeResourcePaths = [
      path.join(process.resourcesPath, 'dictionaries', 'hanzi-strokes.json.gz'),
      path.resolve(__dirname, '../resources/dictionaries/hanzi-strokes.json.gz'),
    ];
    ipcMain.handle('dict:strokeData', (_event, char: string) => {
      const engine = getSharedStrokeEngine(strokeResourcePaths);
      return engine.getStrokeData(char);
    });

    ipcMain.handle('updater:getState', () => getUpdateState());
    ipcMain.handle('updater:check', () => checkForDesktopUpdates(false));
    ipcMain.handle('updater:download', () => downloadDesktopUpdate());
    ipcMain.handle('updater:install', () => {
      quitAndInstallDesktopUpdate();
    });

    createMainWindow();
    initDesktopAutoUpdater(() => mainWindow);
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
