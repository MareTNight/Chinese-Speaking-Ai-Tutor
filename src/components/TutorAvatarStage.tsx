import { Mic, Sparkles, Volume2 } from 'lucide-react';
import { getT } from '../i18n/translations';
import type { UiLanguage } from '../types/tutor';

interface TutorAvatarStageProps {
  nameVi: string;
  avatarChar: string;
  accentColor: string;
  voiceLabel: string;
  isRecording: boolean;
  isAnalyzing: boolean;
  isSpeaking: boolean;
  audioLevels: number[];
  uiLanguage?: UiLanguage;
}

/**
 * Sân khấu Avatar sống động lấy cảm hứng từ Praktika.com nhưng siêu nhẹ (0ms độ trễ),
 * phản ứng trực tiếp theo trạng thái Micro, Đang suy nghĩ và Giọng đọc tiếng Trung.
 */
export function TutorAvatarStage({
  nameVi,
  avatarChar,
  accentColor,
  voiceLabel,
  isRecording,
  isAnalyzing,
  isSpeaking,
  audioLevels,
  uiLanguage = 'vi',
}: TutorAvatarStageProps) {
  const tc = getT(uiLanguage).companion;
  const avgEnergy =
    audioLevels.length > 0
      ? audioLevels.reduce((sum, v) => sum + v, 0) / audioLevels.length
      : 0.1;

  const statusText = isRecording
    ? tc.statusListening
    : isAnalyzing
      ? tc.statusAnalyzing
      : isSpeaking
        ? tc.statusSpeaking
        : tc.statusReady;

  const ringScale = isRecording
    ? 1 + Math.min(0.3, avgEnergy * 0.48)
    : isSpeaking
      ? 1.14
      : 1;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200/90 bg-gradient-to-r from-white via-[#FAF8F5] to-white px-5 py-4 shadow-xs dark:border-stone-800 dark:from-[#161B24] dark:via-[#1B2230] dark:to-[#161B24]">
      <div className="flex items-center gap-4">
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
          {/* Outer ambient pulse halo */}
          <span
            aria-hidden="true"
            style={{
              backgroundColor: accentColor,
              transform: `scale(${(ringScale * 1.12).toFixed(3)})`,
            }}
            className={`absolute inset-0 rounded-full opacity-12 blur-xs transition-transform duration-150 ${
              isSpeaking || isAnalyzing ? 'animate-pulse' : ''
            }`}
          />
          {/* Inner reactive ring */}
          <span
            aria-hidden="true"
            style={{
              backgroundColor: accentColor,
              transform: `scale(${ringScale.toFixed(3)})`,
            }}
            className={`absolute inset-0 rounded-full opacity-25 transition-transform duration-100 ${
              isSpeaking || isAnalyzing ? 'animate-pulse' : ''
            }`}
          />
          <div
            style={{ backgroundColor: accentColor }}
            className="relative flex h-14 w-14 items-center justify-center rounded-full font-hanzi text-2xl font-bold text-white shadow-lg ring-2 ring-white/80 dark:ring-stone-900"
          >
            {avatarChar}
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">{nameVi}</h2>
            <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold text-stone-600 dark:bg-stone-800 dark:text-stone-300">
              {voiceLabel}
            </span>
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-stone-400">
            {isRecording ? (
              <Mic className="h-3.5 w-3.5 text-rose-500" />
            ) : isAnalyzing ? (
              <Sparkles className="h-3.5 w-3.5 animate-spin text-amber-500" />
            ) : isSpeaking ? (
              <Volume2 className="h-3.5 w-3.5 text-emerald-500" />
            ) : null}
            <span>{statusText}</span>
          </p>
        </div>
      </div>

      {/* Live Speech Bars Indicator */}
      <div className="flex h-8 items-center gap-1">
        {Array.from({ length: 12 }).map((_, idx) => {
          const sample = audioLevels[Math.min(audioLevels.length - 1, idx * 2)] ?? 0.15;
          const heightPct = isRecording
            ? Math.max(18, Math.round(sample * 100))
            : isSpeaking
              ? 32 + ((idx * 23) % 58)
              : isAnalyzing
                ? 24 + ((idx * 17) % 36)
                : 18;
          return (
            <span
              key={idx}
              style={{
                height: `${heightPct}%`,
                backgroundColor: isRecording ? '#E04B43' : isSpeaking ? '#10B981' : accentColor,
              }}
              className={`w-1.5 rounded-full transition-all duration-100 ${
                isSpeaking ? 'animate-pulse' : isRecording ? 'opacity-95' : 'opacity-25'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}
