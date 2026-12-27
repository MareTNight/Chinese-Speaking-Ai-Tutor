import { Download, ExternalLink, Loader2, RefreshCw, Sparkles, X } from 'lucide-react';
import { getT } from '../i18n/translations';
import type { AppUpdateState, UiLanguage } from '../types/tutor';

interface UpdateBannerProps {
  updateState: AppUpdateState | null;
  uiLanguage: UiLanguage;
  onDownload: () => void;
  onInstall: () => void;
  onDismiss: () => void;
}

export function UpdateBanner({
  updateState,
  uiLanguage,
  onDownload,
  onInstall,
  onDismiss,
}: UpdateBannerProps) {
  if (
    !updateState ||
    (updateState.status !== 'available' &&
      updateState.status !== 'downloading' &&
      updateState.status !== 'downloaded')
  ) {
    return null;
  }

  const tu = getT(uiLanguage).updater;
  const version = updateState.availableVersion || 'latest';
  const pct = updateState.progressPercent ?? 0;

  return (
    <div className="border-b border-emerald-200 bg-emerald-50/90 px-4 py-2 text-xs text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/45 dark:text-emerald-100">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 font-semibold">
          {updateState.status === 'downloading' ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-600 dark:text-emerald-400" />
          ) : (
            <Sparkles className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          )}
          <span>
            {updateState.status === 'available'
              ? tu.bannerAvailable(version)
              : updateState.status === 'downloading'
                ? tu.bannerDownloading(version, pct)
                : tu.bannerDownloaded(version)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {updateState.status === 'downloading' && (
            <div className="h-2 w-28 overflow-hidden rounded-full bg-emerald-200 dark:bg-emerald-900">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          )}

          {updateState.status === 'available' && (
            <>
              <button
                type="button"
                onClick={onDownload}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 font-bold text-white shadow-2xs transition hover:bg-emerald-700"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{tu.downloadBtn}</span>
              </button>
              <a
                href={updateState.releaseUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-stone-900 dark:text-emerald-300"
              >
                <ExternalLink className="h-3 w-3" />
                <span>{tu.manualReleaseLink}</span>
              </a>
            </>
          )}

          {updateState.status === 'downloaded' && (
            <button
              type="button"
              onClick={onInstall}
              className="inline-flex items-center gap-1 rounded-lg bg-[#C83E37] px-3 py-1 font-bold text-white shadow-2xs transition hover:bg-[#b0342e]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{tu.restartInstallBtn}</span>
            </button>
          )}

          {updateState.status !== 'downloading' && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss"
              className="rounded-md p-1 text-emerald-700 hover:bg-emerald-200/60 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
