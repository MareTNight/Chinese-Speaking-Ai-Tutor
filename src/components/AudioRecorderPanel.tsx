import { useState } from 'react';
import { Activity, AlertCircle, AudioLines, Keyboard, Loader2, Mic, Square, X } from 'lucide-react';
import {
  MAX_RECORDING_SECONDS,
  MIN_RECORDING_SECONDS,
  PITCH_HISTORY_POINTS,
} from '../hooks/useAudioRecorder';
import { getT } from '../i18n/translations';
import type { UiLanguage } from '../types/tutor';

interface AudioRecorderPanelProps {
  isRecording: boolean;
  isSpaceHeld: boolean;
  isAnalyzing: boolean;
  durationSec: number;
  audioLevels: number[];
  pitchHistory?: (number | null)[];
  detectedMimeType: string;
  cancelNotice?: string | null;
  error: string | null;
  hasApiKey: boolean;
  uiLanguage?: UiLanguage;
  analyzingLabel?: string;
  redoBanner?: string | null;
  onCancelRedo?: () => void;
  onCancelRecording?: () => void;
  onToggleRecording: () => void;
  onOpenSettings: () => void;
}

function buildPitchSvgPaths(points: (number | null)[]): string[] {
  if (points.length === 0) return [];
  const width = 360;
  const height = 64;
  const padY = 6;
  const segments: string[] = [];
  let current: string[] = [];

  points.forEach((val, idx) => {
    if (val === null) {
      if (current.length > 1) {
        segments.push(`M ${current.join(' L ')}`);
      }
      current = [];
      return;
    }
    const x = (idx / Math.max(1, PITCH_HISTORY_POINTS - 1)) * width;
    const y = height - padY - val * (height - padY * 2);
    current.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
  });

  if (current.length > 1) {
    segments.push(`M ${current.join(' L ')}`);
  }
  return segments;
}

export function AudioRecorderPanel({
  isRecording,
  isSpaceHeld,
  isAnalyzing,
  durationSec,
  audioLevels,
  pitchHistory = [],
  detectedMimeType,
  cancelNotice,
  error,
  hasApiKey,
  uiLanguage = 'vi',
  analyzingLabel,
  redoBanner,
  onCancelRedo,
  onCancelRecording,
  onToggleRecording,
  onOpenSettings,
}: AudioRecorderPanelProps) {
  const [visualMode, setVisualMode] = useState<'waveform' | 'pitch'>('waveform');
  const t = getT(uiLanguage);
  const tr = t.recorder;
  const effectiveAnalyzingLabel = analyzingLabel ?? tr.analyzingDefault;
  const progressPct = Math.min(100, (durationSec / MAX_RECORDING_SECONDS) * 100);
  const isUnderMinimum = isRecording && durationSec < MIN_RECORDING_SECONDS;
  const pitchPaths = buildPitchSvgPaths(pitchHistory);

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs sm:p-5 dark:border-stone-800 dark:bg-[#161B24]">
      {!hasApiKey && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-200">
          <span>{tr.needApiKey}</span>
          <button
            type="button"
            onClick={onOpenSettings}
            className="rounded-lg bg-amber-600 px-2.5 py-1 font-semibold text-white transition hover:bg-amber-700"
          >
            {tr.enterApiKeyNow}
          </button>
        </div>
      )}

      {redoBanner && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#7C2D50]/25 bg-[#7C2D50]/[0.06] px-3.5 py-2.5 text-xs text-[#6B2142] dark:border-fuchsia-800/40 dark:bg-fuchsia-950/30 dark:text-fuchsia-200">
          <span className="font-medium">{redoBanner}</span>
          {onCancelRedo && (
            <button
              type="button"
              onClick={onCancelRedo}
              className="rounded-md px-2 py-0.5 font-semibold text-[#7C2D50] hover:bg-white/70 dark:text-fuchsia-300 dark:hover:bg-stone-800"
            >
              {t.common.close}
            </button>
          )}
        </div>
      )}

      <div className="flex flex-col items-center gap-4">
        {/* Visualizer Mode Switcher */}
        <div className="flex w-full items-center justify-between gap-2">
          <div className="inline-flex rounded-lg border border-stone-200 bg-stone-50 p-0.5 text-[11px] font-semibold dark:border-stone-700 dark:bg-stone-800">
            <button
              type="button"
              onClick={() => setVisualMode('waveform')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                visualMode === 'waveform'
                  ? 'bg-white text-[#C83E37] shadow-2xs dark:bg-stone-700 dark:text-rose-300'
                  : 'text-stone-500 hover:text-stone-800 dark:text-stone-400'
              }`}
            >
              <AudioLines className="h-3.5 w-3.5" />
              <span>{tr.waveform}</span>
            </button>
            <button
              type="button"
              onClick={() => setVisualMode('pitch')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                visualMode === 'pitch'
                  ? 'bg-white text-[#C83E37] shadow-2xs dark:bg-stone-700 dark:text-rose-300'
                  : 'text-stone-500 hover:text-stone-800 dark:text-stone-400'
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              <span>{tr.pitchF0}</span>
            </button>
          </div>

          {visualMode === 'pitch' && (
            <div className="hidden items-center gap-2 text-[10px] font-medium text-stone-400 sm:flex">
              <span>T1 ━ 55</span>
              <span>T2 ╱ 35</span>
              <span>T3 ∨ 214</span>
              <span>T4 ╲ 51</span>
            </div>
          )}
        </div>

        {/* Real-time Visualizer Box */}
        {visualMode === 'waveform' ? (
          <div
            aria-label={tr.waveformAria}
            className="flex h-16 w-full items-center justify-center gap-[3px] overflow-hidden rounded-xl border border-stone-100 bg-stone-50/80 px-2.5 sm:gap-1 sm:px-4 dark:border-stone-800 dark:bg-stone-900/70"
          >
            {audioLevels.map((level, index) => {
              const heightPct = isRecording ? Math.max(12, Math.round(level * 100)) : 12;
              return (
                <span
                  key={index}
                  className={`min-w-[3px] max-w-[6px] flex-1 rounded-full transition-all duration-75 ${
                    isRecording
                      ? isUnderMinimum
                        ? 'bg-amber-400'
                        : 'bg-[#C83E37] dark:bg-rose-500'
                      : 'bg-stone-300 dark:bg-stone-700'
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              );
            })}
          </div>
        ) : (
          <div
            aria-label={tr.pitchAria}
            className="relative h-16 w-full overflow-hidden rounded-xl border border-stone-100 bg-stone-50/80 px-2 dark:border-stone-800 dark:bg-stone-900/70"
          >
            <svg viewBox="0 0 360 64" preserveAspectRatio="none" className="h-full w-full">
              {[12, 24, 36, 48].map((y) => (
                <line
                  key={y}
                  x1="0"
                  y1={y}
                  x2="360"
                  y2={y}
                  stroke="currentColor"
                  className="text-stone-200 dark:text-stone-700/70"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
              ))}
              {pitchPaths.map((d, idx) => (
                <path
                  key={idx}
                  d={d}
                  fill="none"
                  stroke="#D9483F"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
            </svg>
            {pitchPaths.length === 0 && (
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-stone-400">
                {isRecording ? tr.pitchMeasuring : tr.pitchIdle}
              </span>
            )}
          </div>
        )}

        {/* Duration Counter & Progress Bar */}
        <div className="w-full max-w-md space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className={isRecording ? 'text-[#C83E37] dark:text-rose-400' : 'text-stone-500'}>
              {isAnalyzing
                ? effectiveAnalyzingLabel
                : isRecording
                  ? isSpaceHeld
                    ? tr.recordingSpaceHeld
                    : tr.recordingClickStop
                  : tr.ready}
            </span>
            <span className="font-mono text-stone-700 dark:text-stone-300">
              {durationSec.toFixed(1)}s / {MAX_RECORDING_SECONDS}s
            </span>
          </div>
          <div className="relative h-2 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
            <div
              className={`h-full rounded-full transition-all duration-75 ${
                isUnderMinimum ? 'bg-amber-400' : 'bg-gradient-to-r from-[#D9483F] to-[#B5322C]'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-stone-400">
            <span>{tr.minSecHint(MIN_RECORDING_SECONDS)}</span>
            <span>{tr.autoStopHint(MAX_RECORDING_SECONDS)}</span>
          </div>
        </div>

        {/* Main Record Toggle & Cancel Controls */}
        <div className="flex flex-col items-center gap-2.5 pt-1">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onToggleRecording}
              disabled={isAnalyzing}
              aria-label={isRecording ? tr.stopAndGradeAria : tr.startRecordAria}
              className={`group relative flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lg transition-all focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60 ${
                isRecording
                  ? 'bg-rose-600 shadow-rose-500/35 ring-4 ring-rose-500/20 hover:bg-rose-700'
                  : 'bg-gradient-to-br from-[#D9483F] to-[#B12E28] shadow-[#C83E37]/30 hover:scale-105 hover:brightness-105 focus:ring-[#C83E37]/25'
              }`}
            >
              {isRecording && (
                <span className="absolute inset-0 animate-ping rounded-full bg-rose-400 opacity-30" />
              )}
              {isAnalyzing ? (
                <Loader2 className="h-7 w-7 animate-spin" />
              ) : isRecording ? (
                <Square className="h-6 w-6 fill-current" />
              ) : (
                <Mic className="h-7 w-7" />
              )}
            </button>

            {isRecording && onCancelRecording && (
              <button
                type="button"
                onClick={onCancelRecording}
                aria-label={tr.cancelRecordAria}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-stone-700 shadow-xs transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:border-rose-700 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
              >
                <X className="h-4 w-4" />
                <span>{tr.cancelBtn}</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 text-center text-xs text-stone-500 dark:text-stone-400">
            <span className="hidden items-center gap-1 rounded-md border border-stone-200 bg-stone-50 px-2 py-0.5 font-medium text-stone-600 sm:inline-flex dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300">
              <Keyboard className="h-3.5 w-3.5" />
              <span>{tr.holdSpace}</span>
            </span>
            <span className="hidden sm:inline">
              {isRecording ? tr.hintRecording : tr.hintIdle}
            </span>
            <span className="sm:hidden">
              {isRecording ? tr.mobileHintRecording : tr.mobileHintIdle}
            </span>
            {detectedMimeType && (
              <span className="hidden text-[11px] text-stone-400 md:inline">
                • {detectedMimeType}
              </span>
            )}
          </div>
        </div>
      </div>

      {cancelNotice && !error && (
        <div className="mt-4 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-center text-xs font-medium text-stone-600 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300">
          {cancelNotice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
