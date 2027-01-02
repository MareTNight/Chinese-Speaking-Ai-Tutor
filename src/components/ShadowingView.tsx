import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Edit3,
  Lightbulb,
  Loader2,
  Sparkles,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { SHADOWING_SENTENCES } from '../data/curriculum';
import { useAudioRecorder, type RecordingResult } from '../hooks/useAudioRecorder';
import { localizeSentence } from '../i18n/contentEn';
import { getT } from '../i18n/translations';
import { evaluateShadowingAudio } from '../services/geminiAudio';
import { generateShadowingDrills } from '../services/geminiGenerators';
import type {
  HskLevel,
  ReviewNoteItem,
  ShadowingSentence,
  TtsRate,
  TutorEvaluationResult,
  TutorSettings,
} from '../types/tutor';
import { AudioRecorderPanel } from './AudioRecorderPanel';
import { EvaluationResultCard } from './EvaluationResultCard';
import { KaraokeText } from './KaraokeText';

export interface ExternalShadowingTarget {
  hanzi: string;
  pinyin?: string;
  vi?: string;
  requestId: number;
}

export interface WeaknessDrillRequest {
  focusWeakness: string;
  requestId: number;
}

interface ShadowingViewProps {
  settings: TutorSettings;
  isSettingsOpen: boolean;
  onOpenSettings: () => void;
  externalTarget: ExternalShadowingTarget | null;
  weaknessDrillRequest: WeaknessDrillRequest | null;
  customSentences: ShadowingSentence[];
  onAddCustomSentences: (items: ShadowingSentence[]) => void;
  onRemoveCustomSentence: (id: string) => void;
  ttsRate: TtsRate;
  isTtsLoading: boolean;
  isTtsSpeaking: boolean;
  ttsActiveText: string | null;
  ttsProgress: number;
  ttsVoiceWarning: string | null;
  onChangeTtsRate: (rate: TtsRate) => void;
  onSpeakText: (text: string, rate?: TtsRate) => void;
  onStopTts: () => void;
  isNoteSaved: (hanzi: string) => boolean;
  onSaveReviewNote: (note: Omit<ReviewNoteItem, 'id' | 'savedAt'>) => void;
  onEvaluationCompleted: (result: TutorEvaluationResult, targetHanzi: string) => void;
}

export function ShadowingView({
  settings,
  isSettingsOpen,
  onOpenSettings,
  externalTarget,
  weaknessDrillRequest,
  customSentences,
  onAddCustomSentences,
  onRemoveCustomSentence,
  ttsRate,
  isTtsLoading,
  isTtsSpeaking,
  ttsActiveText,
  ttsProgress,
  ttsVoiceWarning,
  onChangeTtsRate,
  onSpeakText,
  onStopTts,
  isNoteSaved,
  onSaveReviewNote,
  onEvaluationCompleted,
}: ShadowingViewProps) {
  const uiLanguage = settings.uiLanguage;
  const t = getT(uiLanguage);
  const ts = t.shadowing;

  const [selectedLevel, setSelectedLevel] = useState<HskLevel>(1);
  const [useCustomMode, setUseCustomMode] = useState(false);
  const [showAiGenerator, setShowAiGenerator] = useState(false);
  const [showMobilePicker, setShowMobilePicker] = useState(false);
  const [aiTopic, setAiTopic] = useState('');
  const [aiFocusWeakness, setAiFocusWeakness] = useState('');
  const [isGeneratingDrills, setIsGeneratingDrills] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const [selectedSentenceId, setSelectedSentenceId] = useState<string>(SHADOWING_SENTENCES[0].id);
  const [customText, setCustomText] = useState('你好，我每天都在练习说中文。');
  const [customPinyin, setCustomPinyin] = useState('');
  const [customVi, setCustomVi] = useState('');

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<TutorEvaluationResult | null>(null);
  const [evaluatedAudioUrl, setEvaluatedAudioUrl] = useState<string | null>(null);
  const [evaluatedTarget, setEvaluatedTarget] = useState<string>('');

  const lastHandledExternalIdRef = useRef<number | null>(null);
  const lastHandledWeaknessIdRef = useRef<number | null>(null);

  const allSentences = useMemo(
    () => [
      ...customSentences,
      ...SHADOWING_SENTENCES.map((s) => localizeSentence(s, uiLanguage)),
    ],
    [customSentences, uiLanguage]
  );

  const levelSentences = useMemo(
    () => allSentences.filter((s) => s.level === selectedLevel),
    [allSentences, selectedLevel]
  );

  const selectedSentence: ShadowingSentence = useMemo(() => {
    return (
      allSentences.find((s) => s.id === selectedSentenceId) ??
      levelSentences[0] ??
      allSentences[0]
    );
  }, [allSentences, levelSentences, selectedSentenceId]);

  useEffect(() => {
    if (!externalTarget || externalTarget.requestId === lastHandledExternalIdRef.current) return;
    lastHandledExternalIdRef.current = externalTarget.requestId;
    const matchedPreset = allSentences.find((s) => s.hanzi === externalTarget.hanzi);
    if (matchedPreset) {
      setUseCustomMode(false);
      setSelectedLevel(matchedPreset.level);
      setSelectedSentenceId(matchedPreset.id);
    } else {
      setUseCustomMode(true);
      setCustomText(externalTarget.hanzi);
      setCustomPinyin(externalTarget.pinyin ?? '');
      setCustomVi(externalTarget.vi ?? '');
    }
    setEvaluation(null);
    setApiError(null);
  }, [allSentences, externalTarget]);

  useEffect(() => {
    if (
      !weaknessDrillRequest ||
      weaknessDrillRequest.requestId === lastHandledWeaknessIdRef.current
    ) {
      return;
    }
    lastHandledWeaknessIdRef.current = weaknessDrillRequest.requestId;
    setShowAiGenerator(true);
    setAiFocusWeakness(weaknessDrillRequest.focusWeakness);
    setAiTopic(ts.weaknessDefaultTopic);
  }, [ts.weaknessDefaultTopic, weaknessDrillRequest]);

  const activeTargetText = useCustomMode ? customText.trim() : selectedSentence.hanzi;
  const activePinyin = useCustomMode ? customPinyin : selectedSentence.pinyin;
  const activeVi = useCustomMode ? customVi : selectedSentence.vi;

  const handleGenerateDrills = async () => {
    setGenError(null);
    if (!settings.apiKey.trim()) {
      setGenError(ts.genNeedKey);
      onOpenSettings();
      return;
    }
    setIsGeneratingDrills(true);
    try {
      const drills = await generateShadowingDrills({
        apiKey: settings.apiKey,
        model: settings.model,
        topic: aiTopic.trim() || (uiLanguage === 'en' ? 'Everyday conversation' : 'Giao tiếp đời sống hàng ngày'),
        level: selectedLevel,
        focusWeakness: aiFocusWeakness.trim() || undefined,
        uiLanguage,
      });
      if (drills.length > 0) {
        onAddCustomSentences(drills);
        setUseCustomMode(false);
        setSelectedSentenceId(drills[0].id);
        setShowAiGenerator(false);
        setAiTopic('');
        setAiFocusWeakness('');
        setEvaluation(null);
      }
    } catch (err) {
      setGenError(err instanceof Error ? err.message : ts.genError);
    } finally {
      setIsGeneratingDrills(false);
    }
  };

  const handleRecordingComplete = useCallback(
    async (recording: RecordingResult) => {
      setApiError(null);
      setEvaluatedAudioUrl(recording.audioUrl);

      if (!settings.apiKey.trim()) {
        setApiError(ts.needKeyToGrade);
        onOpenSettings();
        return;
      }
      if (!activeTargetText) {
        setApiError(ts.needTargetText);
        return;
      }

      setIsAnalyzing(true);
      try {
        const result = await evaluateShadowingAudio({
          apiKey: settings.apiKey,
          model: settings.model,
          audioBlob: recording.blob,
          mimeType: recording.mimeType,
          targetText: activeTargetText,
          durationSec: recording.durationSec,
          uiLanguage,
        });
        setEvaluation(result);
        setEvaluatedTarget(activeTargetText);
        onEvaluationCompleted(result, activeTargetText);
      } catch (err) {
        setApiError(err instanceof Error ? err.message : ts.analyzeError);
      } finally {
        setIsAnalyzing(false);
      }
    },
    [
      activeTargetText,
      onEvaluationCompleted,
      onOpenSettings,
      settings.apiKey,
      settings.model,
      ts.analyzeError,
      ts.needKeyToGrade,
      ts.needTargetText,
      uiLanguage,
    ]
  );

  const recorder = useAudioRecorder({
    disabled: isAnalyzing || isSettingsOpen,
    spacebarEnabled: !isSettingsOpen,
    uiLanguage,
    onBeforeStart: onStopTts,
    onRecordingComplete: handleRecordingComplete,
  });

  const handleSelectLevel = (level: HskLevel) => {
    onStopTts();
    setUseCustomMode(false);
    setSelectedLevel(level);
    const firstOfLevel = allSentences.find((s) => s.level === level);
    if (firstOfLevel) {
      setSelectedSentenceId(firstOfLevel.id);
    }
    setEvaluation(null);
    setApiError(null);
  };

  const handleSelectSentence = (sentence: ShadowingSentence) => {
    onStopTts();
    setUseCustomMode(false);
    setSelectedSentenceId(sentence.id);
    setShowMobilePicker(false);
    setEvaluation(null);
    setApiError(null);
  };

  const activeLevelIdx = Math.max(
    0,
    levelSentences.findIndex((s) => s.id === selectedSentence.id)
  );

  const handleStepSentence = (delta: number) => {
    if (levelSentences.length === 0) return;
    const nextIdx = (activeLevelIdx + delta + levelSentences.length) % levelSentences.length;
    handleSelectSentence(levelSentences[nextIdx]);
  };

  const handleSaveToNotebook = () => {
    if (!evaluation) return;
    const hanzi = evaluatedTarget || activeTargetText;
    const pinyin =
      activePinyin ||
      evaluation.grammar_feedback.corrected_pinyin ||
      evaluation.tokens.map((tok) => tok.expected_pinyin).join(' ');
    const errorTokens = evaluation.tokens.filter((tok) => !tok.is_correct);
    onSaveReviewNote({
      hanzi,
      pinyin,
      vi: activeVi || evaluation.ai_reply.vi || '',
      overallScore: evaluation.overall_score,
      errorTokens,
      sourceMode: 'shadowing',
    });
  };

  const isPlayingTarget =
    isTtsSpeaking && ttsActiveText !== null && ttsActiveText === activeTargetText;
  const isLoadingTarget =
    isTtsLoading && ttsActiveText !== null && ttsActiveText === activeTargetText;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
      {/* Mobile Compact Drill Bar (< lg): Switch sentences immediately without scrolling */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-white px-2.5 py-2 shadow-xs lg:hidden dark:border-stone-800 dark:bg-[#161B24]">
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => handleStepSentence(-1)}
            aria-label="Previous sentence"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 text-stone-700 active:scale-95 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="whitespace-nowrap px-1 text-xs font-bold text-stone-700 dark:text-stone-200">
            HSK {selectedLevel} · {activeLevelIdx + 1}/{Math.max(1, levelSentences.length)}
          </span>
          <button
            type="button"
            onClick={() => handleStepSentence(1)}
            aria-label="Next sentence"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 text-stone-700 active:scale-95 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowMobilePicker((prev) => !prev)}
          className="inline-flex min-w-0 shrink items-center gap-1 whitespace-nowrap rounded-xl border border-[#C83E37]/30 bg-[#C83E37]/8 px-2.5 py-1.5 text-[11px] font-semibold text-[#C83E37] sm:text-xs dark:border-rose-700/50 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <span className="truncate">
            {showMobilePicker ? ts.mobilePickClose : ts.mobilePickOpen}
          </span>
          {showMobilePicker ? (
            <ChevronUp className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 shrink-0" />
          )}
        </button>
      </div>

      {/* Left Sidebar: Curriculum Picker + AI Generator (Collapsible on mobile, always visible on desktop) */}
      <aside
        className={`min-w-0 space-y-4 lg:col-span-5 ${
          showMobilePicker ? 'block' : 'hidden lg:block'
        }`}
      >
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-stone-800 dark:bg-[#161B24]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#C83E37] dark:text-rose-400" />
              <h2 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                {ts.pickTitle}
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowAiGenerator((prev) => !prev)}
                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-1 text-xs font-semibold transition ${
                  showAiGenerator
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{ts.aiGenBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setUseCustomMode((prev) => !prev);
                  setEvaluation(null);
                  setApiError(null);
                }}
                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-1 text-xs font-semibold transition ${
                  useCustomMode
                    ? 'border-[#C83E37] bg-[#C83E37] text-white'
                    : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200'
                }`}
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>{ts.customBtn}</span>
              </button>
            </div>
          </div>

          {/* HSK 1-3 Level Pills */}
          <div className="mb-3 grid grid-cols-3 gap-1.5 rounded-xl bg-stone-100 p-1 dark:bg-stone-800">
            {([1, 2, 3] as HskLevel[]).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => handleSelectLevel(level)}
                className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                  !useCustomMode && selectedLevel === level
                    ? 'bg-white text-[#C83E37] shadow-2xs dark:bg-stone-700 dark:text-rose-300'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-300'
                }`}
              >
                HSK {level}
              </button>
            ))}
          </div>

          {/* Inline AI Drill Generator */}
          {showAiGenerator && (
            <div className="mb-3 space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 animate-fade-in dark:border-emerald-800/60 dark:bg-emerald-950/30">
              <p className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
                {ts.genCardTitle(selectedLevel)}
              </p>
              <input
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder={ts.genTopicPlaceholder}
                className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
              />
              <input
                type="text"
                value={aiFocusWeakness}
                onChange={(e) => setAiFocusWeakness(e.target.value)}
                placeholder={ts.genWeaknessPlaceholder}
                className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
              />
              <button
                type="button"
                disabled={isGeneratingDrills}
                onClick={handleGenerateDrills}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {isGeneratingDrills ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>{ts.genLoading}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{ts.genSubmit}</span>
                  </>
                )}
              </button>
              {genError && <p className="text-[11px] text-rose-600 dark:text-rose-400">{genError}</p>}
            </div>
          )}

          {useCustomMode ? (
            <div className="space-y-3 rounded-xl border border-stone-200 bg-[#FAF8F5] p-3.5 dark:border-stone-800 dark:bg-stone-900/60">
              <div>
                <label
                  htmlFor="custom-chinese-input"
                  className="mb-1 block text-xs font-semibold text-stone-700 dark:text-stone-300"
                >
                  {ts.customLabel}
                </label>
                <textarea
                  id="custom-chinese-input"
                  rows={3}
                  value={customText}
                  onChange={(e) => {
                    setCustomText(e.target.value);
                    setCustomPinyin('');
                    setCustomVi('');
                  }}
                  placeholder={ts.customPlaceholder}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-hanzi text-base text-stone-900 outline-none focus:border-[#C83E37] focus:ring-2 focus:ring-[#C83E37]/15 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                />
              </div>
              <p className="text-xs text-stone-500 dark:text-stone-400">{ts.customNote}</p>
            </div>
          ) : (
            <div className="max-h-[430px] space-y-2 overflow-y-auto pr-1">
              {levelSentences.map((item) => {
                const isSelected = item.id === selectedSentence.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelectSentence(item)}
                    className={`cursor-pointer rounded-xl border p-3 text-left transition-all ${
                      isSelected
                        ? 'border-[#C83E37] bg-[#C83E37]/[0.06] shadow-2xs ring-1 ring-[#C83E37]/20 dark:border-rose-500/70 dark:bg-rose-950/25'
                        : 'border-stone-200/80 bg-white hover:border-stone-300 hover:bg-stone-50/70 dark:border-stone-800 dark:bg-stone-900/50 dark:hover:border-stone-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-hanzi text-base font-semibold text-stone-900 dark:text-stone-100">
                        {item.hanzi}
                      </p>
                      {item.isCustom && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemoveCustomSentence(item.id);
                          }}
                          aria-label={ts.deleteCustomAria}
                          className="rounded p-1 text-stone-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                      {item.pinyin}
                    </p>
                    <p className="mt-1 text-xs text-stone-700 dark:text-stone-300">{item.vi}</p>
                    <span className="mt-2 inline-block rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                      {item.focusTag}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      {/* Right Workspace: Target Card + Recorder + Evaluation (First on mobile!) */}
      <div className="min-w-0 space-y-4 sm:space-y-5 lg:col-span-7">
        {/* Active Target Card */}
        <section className="relative overflow-hidden rounded-2xl border border-stone-200 bg-white p-4 shadow-xs sm:p-6 dark:border-stone-800 dark:bg-[#161B24]">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#D9483F] via-[#E67E51] to-[#1E7F5C]" />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-[#C83E37]/10 px-3 py-1 text-xs font-semibold text-[#C83E37] dark:bg-rose-500/20 dark:text-rose-300">
              {useCustomMode
                ? ts.customBadge
                : `HSK ${selectedSentence.level} • ${selectedSentence.focusTag}`}
            </span>

            <div className="inline-flex items-center rounded-lg border border-stone-200 bg-stone-50 p-0.5 dark:border-stone-700 dark:bg-stone-800">
              <button
                type="button"
                onClick={() =>
                  isPlayingTarget ? onStopTts() : onSpeakText(activeTargetText, ttsRate)
                }
                disabled={!activeTargetText}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition disabled:opacity-45 ${
                  isPlayingTarget
                    ? 'bg-emerald-600 text-white'
                    : 'text-stone-700 hover:bg-white dark:text-stone-200 dark:hover:bg-stone-700'
                }`}
              >
                {isLoadingTarget ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600 dark:text-emerald-400" />
                ) : isPlayingTarget ? (
                  <Square className="h-3 w-3 fill-current" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                )}
                <span>
                  {isLoadingTarget
                    ? t.common.loadingAudio
                    : isPlayingTarget
                      ? t.common.stopListening
                      : ts.listenFirst}
                </span>
              </button>
              <div className="mx-1 h-3.5 w-px bg-stone-200 dark:bg-stone-700" />
              {([0.7, 1.0] as TtsRate[]).map((speed) => (
                <button
                  key={speed}
                  type="button"
                  onClick={() => {
                    onChangeTtsRate(speed);
                    if (isPlayingTarget) {
                      onSpeakText(activeTargetText, speed);
                    }
                  }}
                  className={`rounded-md px-2 py-1 text-xs font-semibold transition ${
                    ttsRate === speed
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                      : 'text-stone-500 hover:bg-white dark:text-stone-400'
                  }`}
                >
                  {speed.toFixed(1)}x
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 space-y-1.5">
            {activeTargetText ? (
              <KaraokeText
                text={activeTargetText}
                isPlaying={isPlayingTarget}
                progress={ttsProgress}
                uiLanguage={uiLanguage}
                className="font-hanzi text-2xl font-bold leading-relaxed text-stone-900 sm:text-3xl dark:text-stone-100"
                onSpeakChar={(ch) => onSpeakText(ch, 0.7)}
              />
            ) : (
              <p className="font-hanzi text-2xl font-bold leading-relaxed text-stone-400 sm:text-3xl">
                {ts.emptyTarget}
              </p>
            )}
            {activePinyin && (
              <p className="text-base font-medium text-stone-500 dark:text-stone-400">
                {activePinyin}
              </p>
            )}
            {activeVi && (
              <p className="text-sm text-stone-700 dark:text-stone-300">{activeVi}</p>
            )}
          </div>

          {!useCustomMode && selectedSentence.phoneticNoteVi && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/60 p-3 text-xs leading-relaxed text-amber-950 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-200">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <div>
                <span className="font-semibold">{ts.phoneticTipLabel} </span>
                {selectedSentence.phoneticNoteVi}
              </div>
            </div>
          )}

          {ttsVoiceWarning && !evaluation && (
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200/80 bg-amber-50/60 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{ttsVoiceWarning}</span>
            </div>
          )}
        </section>

        {/* Recorder Panel */}
        <AudioRecorderPanel
          isRecording={recorder.isRecording}
          isSpaceHeld={recorder.isSpaceHeld}
          isAnalyzing={isAnalyzing}
          durationSec={recorder.durationSec}
          audioLevels={recorder.audioLevels}
          pitchHistory={recorder.pitchHistory}
          detectedMimeType={recorder.detectedMimeType}
          cancelNotice={recorder.cancelNotice}
          error={apiError || recorder.error}
          hasApiKey={Boolean(settings.apiKey.trim())}
          uiLanguage={uiLanguage}
          onCancelRecording={recorder.cancelRecording}
          onToggleRecording={recorder.toggleRecording}
          onOpenSettings={onOpenSettings}
        />

        {/* Evaluation Result */}
        {evaluation && (
          <EvaluationResultCard
            result={evaluation}
            referenceText={evaluatedTarget || activeTargetText}
            userAudioUrl={evaluatedAudioUrl || recorder.lastAudioUrl}
            ttsRate={ttsRate}
            uiLanguage={uiLanguage}
            isTtsLoading={isTtsLoading}
            isTtsSpeaking={isTtsSpeaking}
            ttsActiveText={ttsActiveText}
            ttsVoiceWarning={ttsVoiceWarning}
            onChangeTtsRate={onChangeTtsRate}
            onSpeakText={onSpeakText}
            onStopTts={onStopTts}
            isSavedToNotebook={isNoteSaved(evaluatedTarget || activeTargetText)}
            onSaveToNotebook={handleSaveToNotebook}
          />
        )}
      </div>
    </div>
  );
}
