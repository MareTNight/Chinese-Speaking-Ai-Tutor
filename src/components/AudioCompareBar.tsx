import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  BookmarkPlus,
  Loader2,
  Pause,
  Play,
  Square,
  Volume2,
} from 'lucide-react';
import { getT } from '../i18n/translations';
import type { TtsRate, UiLanguage } from '../types/tutor';

interface AudioCompareBarProps {
  userAudioUrl: string | null;
  referenceText: string;
  ttsRate: TtsRate;
  uiLanguage?: UiLanguage;
  isTtsLoading?: boolean;
  isTtsSpeaking: boolean;
  ttsActiveText: string | null;
  ttsVoiceWarning: string | null;
  onChangeTtsRate: (rate: TtsRate) => void;
  onSpeakReference: (text: string, rate?: TtsRate) => void;
  onStopTts: () => void;
  hasPronunciationErrors: boolean;
  isSavedToNotebook: boolean;
  onSaveToNotebook: () => void;
}

export function AudioCompareBar({
  userAudioUrl,
  referenceText,
  ttsRate,
  uiLanguage = 'vi',
  isTtsLoading = false,
  isTtsSpeaking,
  ttsActiveText,
  ttsVoiceWarning,
  onChangeTtsRate,
  onSpeakReference,
  onStopTts,
  hasPronunciationErrors,
  isSavedToNotebook,
  onSaveToNotebook,
}: AudioCompareBarProps) {
  const [isPlayingUserAudio, setIsPlayingUserAudio] = useState(false);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const tc = getT(uiLanguage).compareBar;

  useEffect(() => {
    setIsPlayingUserAudio(false);
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }
  }, [userAudioUrl]);

  useEffect(() => {
    return () => {
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current = null;
      }
    };
  }, []);

  const handleToggleUserAudio = () => {
    if (!userAudioUrl) return;

    if (isPlayingUserAudio && audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
      setIsPlayingUserAudio(false);
      return;
    }

    onStopTts();
    const audio = new Audio(userAudioUrl);
    audioElRef.current = audio;
    audio.onended = () => setIsPlayingUserAudio(false);
    audio.onerror = () => setIsPlayingUserAudio(false);
    setIsPlayingUserAudio(true);
    void audio.play().catch(() => setIsPlayingUserAudio(false));
  };

  const isPlayingThisReference =
    isTtsSpeaking && ttsActiveText !== null && ttsActiveText === referenceText.trim();
  const isLoadingThisReference =
    isTtsLoading && ttsActiveText !== null && ttsActiveText === referenceText.trim();

  const handleToggleReference = () => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      setIsPlayingUserAudio(false);
    }
    if (isPlayingThisReference) {
      onStopTts();
    } else {
      onSpeakReference(referenceText, ttsRate);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-stone-200 bg-stone-50/70 p-3 dark:border-stone-800 dark:bg-stone-800/40">
        <div className="flex flex-wrap items-center gap-2">
          {/* Replay user voice */}
          <button
            type="button"
            onClick={handleToggleUserAudio}
            disabled={!userAudioUrl}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-45 ${
              isPlayingUserAudio
                ? 'border-[#C83E37] bg-[#C83E37] text-white'
                : 'border-stone-200 bg-white text-stone-800 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200'
            }`}
          >
            {isPlayingUserAudio ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            <span>{isPlayingUserAudio ? tc.stopYourVoice : tc.playYourVoice}</span>
          </button>

          {/* Native voice + 0.7x / 1.0x */}
          <div className="inline-flex items-center rounded-lg border border-stone-200 bg-white p-0.5 dark:border-stone-700 dark:bg-stone-900">
            <button
              type="button"
              onClick={handleToggleReference}
              disabled={!referenceText.trim()}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm font-medium transition disabled:opacity-45 ${
                isPlayingThisReference
                  ? 'bg-emerald-600 text-white'
                  : 'text-stone-800 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-800'
              }`}
            >
              {isLoadingThisReference ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600 dark:text-emerald-400" />
              ) : isPlayingThisReference ? (
                <Square className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Volume2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              )}
              <span>
                {isLoadingThisReference
                  ? tc.loadingVoice
                  : isPlayingThisReference
                    ? tc.playingSample
                    : tc.playSample}
              </span>
            </button>

            <div className="mx-1 h-4 w-px bg-stone-200 dark:bg-stone-700" />

            {([0.7, 1.0] as TtsRate[]).map((speed) => (
              <button
                key={speed}
                type="button"
                onClick={() => {
                  onChangeTtsRate(speed);
                  if (isPlayingThisReference) {
                    onSpeakReference(referenceText, speed);
                  }
                }}
                className={`rounded-md px-2 py-1 text-xs font-semibold transition ${
                  ttsRate === speed
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                    : 'text-stone-500 hover:bg-stone-100 hover:text-stone-800 dark:text-stone-400'
                }`}
              >
                {speed.toFixed(1)}x
              </button>
            ))}
          </div>
        </div>

        {/* Save to notebook */}
        <button
          type="button"
          onClick={onSaveToNotebook}
          disabled={!referenceText.trim()}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition disabled:opacity-45 ${
            isSavedToNotebook
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300'
              : hasPronunciationErrors
                ? 'border-[#C83E37]/40 bg-[#C83E37]/10 text-[#C83E37] hover:bg-[#C83E37]/15 dark:border-rose-700/60 dark:bg-rose-950/40 dark:text-rose-300'
                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200'
          }`}
        >
          {isSavedToNotebook ? (
            <>
              <BookmarkCheck className="h-4 w-4" />
              <span>{tc.savedNotebook}</span>
            </>
          ) : (
            <>
              <BookmarkPlus className="h-4 w-4" />
              <span>{tc.saveNotebook}</span>
            </>
          )}
        </button>
      </div>

      {ttsVoiceWarning && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200/90 bg-amber-50/70 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{ttsVoiceWarning}</span>
        </div>
      )}
    </div>
  );
}
