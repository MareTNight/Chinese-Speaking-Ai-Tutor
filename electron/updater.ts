import { app, type BrowserWindow } from 'electron';
import { autoUpdater } from 'electron-updater';

export type AppUpdateStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'not-available'
  | 'downloading'
  | 'downloaded'
  | 'unsupported'
  | 'error';

export interface AppUpdateState {
  status: AppUpdateStatus;
  currentVersion: string;
  availableVersion?: string;
  progressPercent?: number;
  releaseUrl: string;
  message?: string;
}

export const GITHUB_RELEASES_URL =
  'https://github.com/MareTNight/Chinese-Speaking-Ai-Tutor/releases/latest';

let currentState: AppUpdateState = {
  status: 'idle',
  currentVersion: app.getVersion(),
  releaseUrl: GITHUB_RELEASES_URL,
};

let boundWindowGetter: (() => BrowserWindow | null) | null = null;
let initialized = false;

function broadcastState(next: Partial<AppUpdateState>): AppUpdateState {
  currentState = {
    ...currentState,
    ...next,
    currentVersion: app.getVersion(),
    releaseUrl: GITHUB_RELEASES_URL,
  };
  const win = boundWindowGetter?.();
  if (win && !win.isDestroyed()) {
    win.webContents.send('updater:status', currentState);
  }
  return currentState;
}

export function getUpdateState(): AppUpdateState {
  return {
    ...currentState,
    currentVersion: app.getVersion(),
    releaseUrl: GITHUB_RELEASES_URL,
  };
}

export function initDesktopAutoUpdater(getMainWindow: () => BrowserWindow | null): void {
  boundWindowGetter = getMainWindow;
  if (initialized) return;
  initialized = true;

  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.allowDowngrade = false;

  autoUpdater.on('checking-for-update', () => {
    broadcastState({ status: 'checking', message: undefined });
  });

  autoUpdater.on('update-available', (info) => {
    broadcastState({
      status: 'available',
      availableVersion: info.version,
      progressPercent: 0,
      message: undefined,
    });
  });

  autoUpdater.on('update-not-available', () => {
    broadcastState({
      status: 'not-available',
      availableVersion: undefined,
      progressPercent: undefined,
      message: undefined,
    });
  });

  autoUpdater.on('download-progress', (progress) => {
    broadcastState({
      status: 'downloading',
      progressPercent: Math.max(0, Math.min(100, Math.round(progress.percent))),
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    broadcastState({
      status: 'downloaded',
      availableVersion: info.version,
      progressPercent: 100,
    });
  });

  autoUpdater.on('error', (err) => {
    const msg = err instanceof Error ? err.message : String(err);
    broadcastState({
      status: 'error',
      message: msg.slice(0, 220),
    });
  });

  // Kiểm tra nhẹ ở nền 6 giây sau khi mở app (chỉ chạy khi app đã đóng gói production)
  if (app.isPackaged) {
    setTimeout(() => {
      void checkForDesktopUpdates(true);
    }, 6_000);
  }
}

export async function checkForDesktopUpdates(silent = false): Promise<AppUpdateState> {
  if (!app.isPackaged) {
    return broadcastState({
      status: 'unsupported',
      message: 'Auto-update runs in the installed Windows Setup (.exe) app.',
    });
  }

  try {
    if (!silent) {
      broadcastState({ status: 'checking', message: undefined });
    }
    await autoUpdater.checkForUpdates();
    return getUpdateState();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return broadcastState({
      status: silent ? 'idle' : 'error',
      message: silent ? undefined : msg.slice(0, 220),
    });
  }
}

export async function downloadDesktopUpdate(): Promise<AppUpdateState> {
  if (!app.isPackaged) {
    return getUpdateState();
  }
  try {
    broadcastState({ status: 'downloading', progressPercent: 0, message: undefined });
    await autoUpdater.downloadUpdate();
    return getUpdateState();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return broadcastState({ status: 'error', message: msg.slice(0, 220) });
  }
}

export function quitAndInstallDesktopUpdate(): void {
  if (!app.isPackaged) return;
  autoUpdater.quitAndInstall(false, true);
}
