import { contextBridge, ipcRenderer } from 'electron';
import type { CedictEntry, CedictLookupResult } from './cedictEngine';
import type { HanziStrokeData } from './strokeEngine';
import type { DesktopTtsRequest, DesktopTtsResponse } from './ttsEngine';
import type { AppUpdateState } from './updater';

contextBridge.exposeInMainWorld('desktopRuntime', {
  isDesktopApp: true,
  platform: process.platform,
  synthesizeTts: (request: DesktopTtsRequest): Promise<DesktopTtsResponse> =>
    ipcRenderer.invoke('tts:synthesize', request),
  lookupCedict: (text: string, offset: number): Promise<CedictLookupResult> =>
    ipcRenderer.invoke('dict:lookup', text, offset),
  searchCedict: (query: string, limit?: number): Promise<CedictEntry[]> =>
    ipcRenderer.invoke('dict:search', query, limit),
  getStrokeData: (char: string): Promise<HanziStrokeData | null> =>
    ipcRenderer.invoke('dict:strokeData', char),
  getUpdateState: (): Promise<AppUpdateState> => ipcRenderer.invoke('updater:getState'),
  checkForUpdates: (): Promise<AppUpdateState> => ipcRenderer.invoke('updater:check'),
  downloadUpdate: (): Promise<AppUpdateState> => ipcRenderer.invoke('updater:download'),
  installUpdate: (): Promise<void> => ipcRenderer.invoke('updater:install'),
  onUpdateStatus: (callback: (state: AppUpdateState) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, state: AppUpdateState) => {
      callback(state);
    };
    ipcRenderer.on('updater:status', listener);
    return () => {
      ipcRenderer.removeListener('updater:status', listener);
    };
  },
});
