import { Capacitor, registerPlugin } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import type {
  AppUpdateState,
  CedictLookupResult,
  DesktopTtsRequest,
  DesktopTtsResponse,
  HanziStrokeData,
  ThemeMode,
} from '../types/tutor';
import { fallbackCedictLookup } from '../utils/cedictFallback';
import { loadWebCedictEngine } from '../utils/webCedictEngine';
import { lookupWebOfflineStrokeData } from '../utils/webStrokeEngine';

export const APP_VERSION: string =
  typeof __APP_VERSION__ !== 'undefined' && __APP_VERSION__ ? __APP_VERSION__ : '1.1.0';

export const GITHUB_RELEASES_URL =
  'https://github.com/MareTNight/Chinese-Speaking-Ai-Tutor/releases/latest';
const GITHUB_RELEASES_API_URL =
  'https://api.github.com/repos/MareTNight/Chinese-Speaking-Ai-Tutor/releases?per_page=10';

interface NativeChineseTtsPluginInterface {
  synthesize(options: DesktopTtsRequest): Promise<DesktopTtsResponse>;
  ensureMicPermission(): Promise<{ granted: boolean }>;
}

const NativeChineseTts = registerPlugin<NativeChineseTtsPluginInterface>('NativeChineseTts');

export function isDesktopElectronApp(): boolean {
  return typeof window !== 'undefined' && Boolean(window.desktopRuntime?.isDesktopApp);
}

export function isAndroidNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export function isNativeAppRuntime(): boolean {
  return isDesktopElectronApp() || isAndroidNativeApp();
}

export function hasNativeNeuralTts(): boolean {
  return (
    (typeof window !== 'undefined' && typeof window.desktopRuntime?.synthesizeTts === 'function') ||
    isAndroidNativeApp()
  );
}

export async function synthesizeNativeTts(request: DesktopTtsRequest): Promise<DesktopTtsResponse> {
  if (typeof window !== 'undefined' && typeof window.desktopRuntime?.synthesizeTts === 'function') {
    return window.desktopRuntime.synthesizeTts(request);
  }
  if (isAndroidNativeApp()) {
    return NativeChineseTts.synthesize(request);
  }
  throw new Error('Native Neural TTS is only available on Desktop & Android apps.');
}

export async function ensureMicrophonePermission(): Promise<boolean> {
  if (!isAndroidNativeApp()) {
    return true;
  }
  try {
    const res = await NativeChineseTts.ensureMicPermission();
    return Boolean(res?.granted);
  } catch {
    return true;
  }
}

export async function lookupOfflineCedict(
  text: string,
  offset: number
): Promise<CedictLookupResult> {
  if (typeof window !== 'undefined' && window.desktopRuntime?.lookupCedict) {
    return window.desktopRuntime.lookupCedict(text, offset);
  }

  const webEngine = await loadWebCedictEngine();
  if (webEngine) {
    return webEngine.lookupAtOffset(text, offset);
  }

  return fallbackCedictLookup(text, offset);
}

export async function loadOfflineStrokeData(char: string): Promise<HanziStrokeData | null> {
  if (typeof window !== 'undefined' && window.desktopRuntime?.getStrokeData) {
    try {
      const data = await window.desktopRuntime.getStrokeData(char);
      if (data && Array.isArray(data.strokes) && data.strokes.length > 0) {
        return data;
      }
    } catch {
      // Fall through
    }
  }

  const webOffline = await lookupWebOfflineStrokeData(char);
  if (webOffline) {
    return webOffline;
  }

  return null;
}

export function compareSemver(a: string, b: string): number {
  const parse = (v: string) =>
    v
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map((n) => Number.parseInt(n, 10) || 0);
  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}

export async function checkAndroidGitHubUpdate(): Promise<AppUpdateState> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 10_000);
    const res = await fetch(GITHUB_RELEASES_API_URL, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
    window.clearTimeout(timer);

    if (!res.ok) {
      return {
        status: 'error',
        currentVersion: APP_VERSION,
        releaseUrl: GITHUB_RELEASES_URL,
        message: `GitHub HTTP ${res.status}`,
      };
    }

    type ReleaseItem = {
      tag_name?: string;
      html_url?: string;
      draft?: boolean;
      prerelease?: boolean;
      assets?: Array<{ name?: string; browser_download_url?: string }>;
    };

    const releases = (await res.json()) as ReleaseItem[];
    const published = Array.isArray(releases)
      ? releases.filter((r) => !r.draft && !r.prerelease)
      : [];
    // Ưu tiên chọn bản phát hành mới nhất thực sự có file .apk
    const target =
      published.find((r) => r.assets?.some((a) => a.name?.toLowerCase().endsWith('.apk'))) ??
      published[0];

    const latestVersion = (target?.tag_name ?? '').replace(/^v/i, '').trim();
    const apkAsset = target?.assets?.find((a) => a.name?.toLowerCase().endsWith('.apk'));
    const downloadUrl = apkAsset?.browser_download_url || target?.html_url || GITHUB_RELEASES_URL;

    if (latestVersion && compareSemver(latestVersion, APP_VERSION) > 0) {
      return {
        status: 'available',
        currentVersion: APP_VERSION,
        availableVersion: latestVersion,
        releaseUrl: downloadUrl,
      };
    }

    return {
      status: 'not-available',
      currentVersion: APP_VERSION,
      releaseUrl: target?.html_url || GITHUB_RELEASES_URL,
    };
  } catch (err) {
    return {
      status: 'error',
      currentVersion: APP_VERSION,
      releaseUrl: GITHUB_RELEASES_URL,
      message: err instanceof Error ? err.message : 'Network error',
    };
  }
}

export async function syncAndroidStatusBar(theme: ThemeMode): Promise<void> {
  if (!isAndroidNativeApp()) return;
  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setBackgroundColor({
      color: theme === 'dark' ? '#0E1117' : '#FAF8F5',
    });
    await StatusBar.setStyle({
      style: theme === 'dark' ? Style.Dark : Style.Light,
    });
  } catch {
    // Ignore on unsupported devices
  }
}
