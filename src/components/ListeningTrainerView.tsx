import { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Ear,
  Eye,
  EyeOff,
  Loader2,
  Mic,
  RefreshCw,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  XCircle,
} from 'lucide-react';
import { EXTENSIVE_LISTENING_STORIES, TONE_PAIR_DRILLS } from '../data/listeningData';
import { localizeStory, localizeTonePair } from '../i18n/contentEn';
import { getT } from '../i18n/translations';
import { generateListeningStory } from '../services/geminiGenerators';
import type {
  HskLevel,
  ListeningStory,
  PracticeStats,
  TtsRate,
  TutorSettings,
} from '../types/tutor';
import { KaraokeText } from './KaraokeText';

interface ListeningTrainerViewProps {
  settings: TutorSettings;
  practiceStats: PracticeStats;
  customStories: ListeningStory[];
  ttsRate: TtsRate;
  isTtsLoading: boolean;
  isTtsSpeaking: boolean;
  ttsActiveText: string | null;
  ttsProgress: number;
  onChangeTtsRate: (rate: TtsRate) => void;
  onSpeakText: (text: string, rate?: TtsRate) => void;
  onStopTts: () => void;
  onRecordTonePair: (pairKey: string, isCorrect: boolean) => void;
  onAddCustomStory: (story: ListeningStory) => void;
  onRemoveCustomStory: (id: string) => void;
  onPracticeInShadowing: (hanzi: string, pinyin?: string, vi?: string) => void;
  onOpenSettings: () => void;
}

export function ListeningTrainerView({
  settings,
  practiceStats,
  customStories,
  ttsRate,
  isTtsLoading,
  isTtsSpeaking,
  ttsActiveText,
  ttsProgress,
  onChangeTtsRate,
  onSpeakText,
  onStopTts,
  onRecordTonePair,
  onAddCustomStory,
  onRemoveCustomStory,
  onPracticeInShadowing,
  onOpenSettings,
}: ListeningTrainerViewProps) {
  const uiLanguage = settings.uiLanguage;
  const t = getT(uiLanguage);
  const tl = t.listening;

  const [subMode, setSubMode] = useState<'tone-pairs' | 'extensive'>('tone-pairs');

  // --- Tone-Pair Ear Gym state ---
  const [drillIndex, setDrillIndex] = useState(0);
  const [guessFirst, setGuessFirst] = useState<number | null>(null);
  const [guessSecond, setGuessSecond] = useState<number | null>(null);
  const [submittedTone, setSubmittedTone] = useState(false);

  const localizedDrills = useMemo(
    () => TONE_PAIR_DRILLS.map((d) => localizeTonePair(d, uiLanguage)),
    [uiLanguage]
  );

  const currentDrill = localizedDrills[drillIndex % localizedDrills.length];
  const isDrillCorrect =
    submittedTone &&
    guessFirst === currentDrill.tones[0] &&
    guessSecond === currentDrill.tones[1];

  const handleCheckTonePair = () => {
    if (guessFirst === null || guessSecond === null || submittedTone) return;
    const correct =
      guessFirst === currentDrill.tones[0] && guessSecond === currentDrill.tones[1];
    setSubmittedTone(true);
    onRecordTonePair(currentDrill.pairKey, correct);
  };

  const handleNextDrill = (random = false) => {
    let nextIdx = (drillIndex + 1) % localizedDrills.length;
    if (random && localizedDrills.length > 1) {
      do {
        nextIdx = Math.floor(Math.random() * localizedDrills.length);
      } while (nextIdx === drillIndex);
    }
    setDrillIndex(nextIdx);
    setGuessFirst(null);
    setGuessSecond(null);
    setSubmittedTone(false);
    const nextItem = localizedDrills[nextIdx];
    onSpeakText(nextItem.hanzi, ttsRate);
  };

  // --- Extensive Listening (98% Input Rule) state ---
  const [storyLevelFilter, setStoryLevelFilter] = useState<HskLevel | 'all'>('all');
  const allStories = useMemo(
    () => [
      ...customStories,
      ...EXTENSIVE_LISTENING_STORIES.map((s) => localizeStory(s, uiLanguage)),
    ],
    [customStories, uiLanguage]
  );
  const filteredStories = useMemo(
    () =>
      storyLevelFilter === 'all'
        ? allStories
        : allStories.filter((s) => s.level === storyLevelFilter),
    [allStories, storyLevelFilter]
  );
  const [selectedStoryId, setSelectedStoryId] = useState<string>(EXTENSIVE_LISTENING_STORIES[0].id);
  const activeStory =
    allStories.find((s) => s.id === selectedStoryId) ?? filteredStories[0] ?? allStories[0];

  const [revealStage, setRevealStage] = useState<'blind' | 'hanzi' | 'full'>('blind');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [storyPrompt, setStoryPrompt] = useState('');
  const [genLevel, setGenLevel] = useState<HskLevel>(2);
  const [isGeneratingStory, setIsGeneratingStory] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const fullStoryText = activeStory.lines.map((l) => l.zh).join(' ');
  const isPlayingFullStory = isTtsSpeaking && ttsActiveText === fullStoryText.trim();
  const isLoadingFullStory = isTtsLoading && ttsActiveText === fullStoryText.trim();

  const handleGenerateStory = async () => {
    setGenError(null);
    if (!settings.apiKey.trim()) {
      setGenError(tl.aiStoryNeedKey);
      onOpenSettings();
      return;
    }
    setIsGeneratingStory(true);
    try {
      const created = await generateListeningStory({
        apiKey: settings.apiKey,
        model: settings.model,
        topic:
          storyPrompt.trim() ||
          (uiLanguage === 'en'
            ? 'An enjoyable weekend outing in China'
            : 'Một buổi đi chơi cuối tuần thú vị tại Trung Quốc'),
        level: genLevel,
        uiLanguage,
      });
      onAddCustomStory(created);
      setSelectedStoryId(created.id);
      setRevealStage('blind');
      setSelectedAnswers({});
      setStoryPrompt('');
    } catch (err) {
      setGenError(err instanceof Error ? err.message : tl.aiStoryError);
    } finally {
      setIsGeneratingStory(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-stone-800 dark:bg-[#161B24]">
        <div>
          <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
            {tl.headerTitle}
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">{tl.headerSub}</p>
        </div>

        <div className="inline-flex rounded-xl border border-stone-200 bg-stone-50 p-1 dark:border-stone-700 dark:bg-stone-800">
          <button
            type="button"
            onClick={() => {
              onStopTts();
              setSubMode('tone-pairs');
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              subMode === 'tone-pairs'
                ? 'bg-[#C83E37] text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-300'
            }`}
          >
            <Ear className="h-3.5 w-3.5" />
            <span>{tl.tabTonePairs}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onStopTts();
              setSubMode('extensive');
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              subMode === 'extensive'
                ? 'bg-[#C83E37] text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-300'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>{tl.tabExtensive}</span>
          </button>
        </div>
      </div>

      {subMode === 'tone-pairs' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
          {/* Left: Interactive Tone-Pair Quiz */}
          <section className="min-w-0 space-y-5 rounded-2xl border border-stone-200 bg-white p-4 shadow-xs sm:p-6 lg:col-span-7 dark:border-stone-800 dark:bg-[#161B24]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-[#C83E37]/10 px-3 py-1 text-xs font-semibold text-[#C83E37] dark:bg-rose-500/20 dark:text-rose-300">
                {tl.drillCounter(drillIndex + 1, localizedDrills.length)}
              </span>
              <div className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 p-0.5 text-xs dark:border-stone-700 dark:bg-stone-800">
                {([0.7, 1.0] as TtsRate[]).map((speed) => (
                  <button
                    key={speed}
                    type="button"
                    onClick={() => onChangeTtsRate(speed)}
                    className={`rounded-md px-2 py-1 font-semibold ${
                      ttsRate === speed
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                        : 'text-stone-500 dark:text-stone-400'
                    }`}
                  >
                    {speed.toFixed(1)}x
                  </button>
                ))}
              </div>
            </div>

            {/* Audio Play Box */}
            <div className="flex flex-col items-center justify-center rounded-2xl border border-stone-200 bg-[#FAF8F5] p-6 text-center dark:border-stone-700 dark:bg-stone-800/50">
              <button
                type="button"
                onClick={() => onSpeakText(currentDrill.hanzi, ttsRate)}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#D9483F] to-[#B5322C] px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-[#C83E37]/25 transition hover:brightness-105"
              >
                {isTtsLoading && ttsActiveText === currentDrill.hanzi ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Volume2 className="h-5 w-5" />
                )}
                <span>{tl.playTwoSyllable(ttsRate.toFixed(1))}</span>
              </button>

              {submittedTone ? (
                <div className="mt-4 space-y-1 animate-fade-in">
                  <p className="font-hanzi text-4xl font-bold text-stone-900 dark:text-stone-100">
                    {currentDrill.hanzi}
                  </p>
                  <p className="text-lg font-semibold text-emerald-700 dark:text-emerald-400">
                    {currentDrill.pinyin}
                  </p>
                  <p className="text-sm text-stone-600 dark:text-stone-300">{currentDrill.vi}</p>
                  <p className="text-xs text-stone-400">{tl.shiftClickTip}</p>
                </div>
              ) : (
                <p className="mt-4 text-xs text-stone-500 dark:text-stone-400">{tl.blindPrompt}</p>
              )}
            </div>

            {/* Tone Selectors */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-stone-400">
                  {tl.syllable1Label}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {[1, 2, 3, 4].map((toneNum) => (
                    <button
                      key={toneNum}
                      type="button"
                      disabled={submittedTone}
                      onClick={() => setGuessFirst(toneNum)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        guessFirst === toneNum
                          ? 'border-[#C83E37] bg-[#C83E37] text-white'
                          : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200'
                      }`}
                    >
                      {t.toneLabels[toneNum]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-stone-400">
                  {tl.syllable2Label}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {[1, 2, 3, 4, 5].map((toneNum) => (
                    <button
                      key={toneNum}
                      type="button"
                      disabled={submittedTone}
                      onClick={() => setGuessSecond(toneNum)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        toneNum === 5 ? 'col-span-2' : ''
                      } ${
                        guessSecond === toneNum
                          ? 'border-[#C83E37] bg-[#C83E37] text-white'
                          : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200'
                      }`}
                    >
                      {t.toneLabels[toneNum]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Action & Result */}
            {!submittedTone ? (
              <button
                type="button"
                disabled={guessFirst === null || guessSecond === null}
                onClick={handleCheckTonePair}
                className="w-full rounded-xl bg-stone-900 py-3 text-sm font-bold text-white transition hover:bg-stone-800 disabled:opacity-40 dark:bg-[#C83E37] dark:hover:bg-[#b0342e]"
              >
                {tl.checkAnswer}
              </button>
            ) : (
              <div
                className={`space-y-3 rounded-xl border p-4 animate-fade-in ${
                  isDrillCorrect
                    ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-800/60 dark:bg-emerald-950/35'
                    : 'border-rose-200 bg-rose-50/70 dark:border-rose-800/60 dark:bg-rose-950/35'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-bold">
                  {isDrillCorrect ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                      <span className="text-emerald-800 dark:text-emerald-300">
                        {tl.correctMsg(
                          currentDrill.tones[0],
                          currentDrill.tones[1] === 5
                            ? tl.toneNeutralShort
                            : String(currentDrill.tones[1])
                        )}
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                      <span className="text-rose-800 dark:text-rose-300">
                        {tl.wrongMsg(
                          currentDrill.tones[0],
                          currentDrill.tones[1] === 5
                            ? tl.toneNeutralFull
                            : tl.toneNumber(currentDrill.tones[1])
                        )}
                      </span>
                    </>
                  )}
                </div>

                {currentDrill.sandhiNoteVi && (
                  <p className="text-xs text-stone-700 dark:text-stone-300">
                    <strong>{tl.sandhiNoteLabel}</strong> {currentDrill.sandhiNoteVi}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleNextDrill(false)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#C83E37] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#b0342e]"
                  >
                    <span>{tl.nextWord}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNextDrill(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>{tl.randomWord}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onPracticeInShadowing(
                        currentDrill.hanzi,
                        currentDrill.pinyin,
                        currentDrill.vi
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-stone-800 dark:text-emerald-300"
                  >
                    <Mic className="h-3.5 w-3.5" />
                    <span>{tl.shadowThisWord}</span>
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Right: 4×4 Tone-Pair Accuracy Heatmap */}
          <aside className="min-w-0 space-y-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-xs sm:p-5 lg:col-span-5 dark:border-stone-800 dark:bg-[#161B24]">
            <div>
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                {tl.heatmapTitle}
              </h3>
              <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">{tl.heatmapSub}</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full table-fixed border-separate border-spacing-1 text-center text-[11px] sm:border-spacing-1.5 sm:text-xs">
                <thead>
                  <tr className="text-[10px] font-semibold text-stone-500 sm:text-[11px] dark:text-stone-400">
                    <th className="w-10 p-0.5 sm:w-12 sm:p-1">T1\2</th>
                    <th>T1</th>
                    <th>T2</th>
                    <th>T3</th>
                    <th>T4</th>
                    <th className="truncate">{tl.neutralCol}</th>
                  </tr>
                </thead>
                <tbody>
                  {[1, 2, 3, 4].map((t1) => (
                    <tr key={t1}>
                      <td className="font-bold text-stone-600 dark:text-stone-300">T{t1}</td>
                      {[1, 2, 3, 4, 5].map((t2) => {
                        const key = `${t1}-${t2}`;
                        const stat = practiceStats.tonePairStats[key];
                        const pct =
                          stat && stat.total > 0
                            ? Math.round((stat.correct / stat.total) * 100)
                            : null;
                        const cellClass =
                          pct === null
                            ? 'bg-stone-100 text-stone-400 dark:bg-stone-800'
                            : pct >= 80
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                              : pct >= 50
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'
                                : 'bg-rose-100 text-[#C83E37] dark:bg-rose-950/70 dark:text-rose-300';

                        return (
                          <td key={key}>
                            <button
                              type="button"
                              onClick={() => {
                                const idx = localizedDrills.findIndex((d) => d.pairKey === key);
                                if (idx >= 0) {
                                  setDrillIndex(idx);
                                  setGuessFirst(null);
                                  setGuessSecond(null);
                                  setSubmittedTone(false);
                                  onSpeakText(localizedDrills[idx].hanzi, ttsRate);
                                }
                              }}
                              className={`w-full rounded-lg py-2 font-semibold transition hover:ring-2 hover:ring-[#C83E37]/40 ${cellClass}`}
                            >
                              {pct !== null ? `${pct}%` : '—'}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-3 text-xs leading-relaxed text-stone-600 dark:border-stone-700 dark:bg-stone-800/60 dark:text-stone-300">
              <strong>{tl.tenguTipLabel}</strong> {tl.tenguTipBody}
            </p>
          </aside>
        </div>
      ) : (
        /* Extensive Listening Mode (98% Comprehensible Input) */
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
          {/* Left: Story Picker + AI Story Generator (Below player on mobile so Audio-First is immediate) */}
          <aside className="order-2 min-w-0 space-y-4 lg:order-1 lg:col-span-4">
            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-stone-800 dark:bg-[#161B24]">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                  {tl.storyLibraryTitle}
                </h3>
                <div className="inline-flex flex-wrap gap-1 text-[11px]">
                  {(['all', 1, 2, 3] as const).map((lv) => (
                    <button
                      key={String(lv)}
                      type="button"
                      onClick={() => setStoryLevelFilter(lv)}
                      className={`shrink-0 whitespace-nowrap rounded-md px-2 py-0.5 font-semibold transition ${
                        storyLevelFilter === lv
                          ? 'bg-[#C83E37] text-white'
                          : 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300'
                      }`}
                    >
                      {lv === 'all' ? t.common.all : `HSK ${lv}`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="max-h-[300px] space-y-2 overflow-y-auto pr-1">
                {filteredStories.map((story) => {
                  const selected = story.id === activeStory.id;
                  return (
                    <div
                      key={story.id}
                      onClick={() => {
                        onStopTts();
                        setSelectedStoryId(story.id);
                        setRevealStage('blind');
                        setSelectedAnswers({});
                      }}
                      className={`cursor-pointer rounded-xl border p-3 transition ${
                        selected
                          ? 'border-[#C83E37] bg-[#C83E37]/[0.06] dark:border-rose-500/70 dark:bg-rose-950/25'
                          : 'border-stone-200 bg-white hover:bg-stone-50 dark:border-stone-800 dark:bg-stone-900 dark:hover:bg-stone-800/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-hanzi text-sm font-bold text-stone-900 dark:text-stone-100">
                            {story.titleZh}
                          </p>
                          <p className="text-xs font-medium text-stone-600 dark:text-stone-300">
                            {story.titleVi}
                          </p>
                        </div>
                        {story.isCustom && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveCustomStory(story.id);
                            }}
                            aria-label={tl.deleteStoryAria}
                            className="rounded p-1 text-stone-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <span className="mt-1.5 inline-block rounded bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-500 dark:bg-stone-800 dark:text-stone-400">
                        {story.topicTag}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* AI Generate Listening Story */}
            <div className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-stone-800 dark:bg-[#161B24]">
              <div className="flex items-center gap-1.5 text-xs font-bold text-stone-900 dark:text-stone-100">
                <Sparkles className="h-4 w-4 text-[#C83E37] dark:text-rose-400" />
                <span>{tl.aiStoryTitle}</span>
              </div>
              <input
                type="text"
                value={storyPrompt}
                onChange={(e) => setStoryPrompt(e.target.value)}
                placeholder={tl.aiStoryPlaceholder}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-800 outline-none focus:border-[#C83E37] focus:bg-white dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
              />
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex gap-1">
                  {([1, 2, 3] as HskLevel[]).map((lv) => (
                    <button
                      key={lv}
                      type="button"
                      onClick={() => setGenLevel(lv)}
                      className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                        genLevel === lv
                          ? 'bg-[#C83E37] text-white'
                          : 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300'
                      }`}
                    >
                      HSK {lv}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={isGeneratingStory}
                  onClick={handleGenerateStory}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#C83E37] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#b0342e] disabled:opacity-50"
                >
                  {isGeneratingStory ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>{tl.aiStoryBtn}</span>
                </button>
              </div>
              {genError && <p className="text-xs text-rose-600 dark:text-rose-400">{genError}</p>}
            </div>
          </aside>

          {/* Right: Audio-First Player + Progressive Reveal + Quiz (First on mobile!) */}
          <section className="order-1 min-w-0 space-y-5 lg:order-2 lg:col-span-8">
            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs sm:p-6 dark:border-stone-800 dark:bg-[#161B24]">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-4 dark:border-stone-800">
                <div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    {activeStory.topicTag}
                  </span>
                  <h3 className="mt-1.5 font-hanzi text-2xl font-bold text-stone-900 dark:text-stone-100">
                    {activeStory.titleZh}
                  </h3>
                  <p className="text-sm text-stone-500 dark:text-stone-400">{activeStory.titleVi}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      isPlayingFullStory ? onStopTts() : onSpeakText(fullStoryText, ttsRate)
                    }
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-xs transition ${
                      isPlayingFullStory
                        ? 'bg-emerald-600 hover:bg-emerald-700'
                        : 'bg-[#C83E37] hover:bg-[#b0342e]'
                    }`}
                  >
                    {isLoadingFullStory ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : isPlayingFullStory ? (
                      <Square className="h-3.5 w-3.5 fill-current" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                    <span>{isPlayingFullStory ? tl.stopFullStory : tl.playFullStory}</span>
                  </button>

                  <div className="inline-flex rounded-xl border border-stone-200 bg-stone-50 p-0.5 text-xs dark:border-stone-700 dark:bg-stone-800">
                    {([0.7, 1.0] as TtsRate[]).map((speed) => (
                      <button
                        key={speed}
                        type="button"
                        onClick={() => onChangeTtsRate(speed)}
                        className={`rounded-lg px-2 py-1 font-semibold ${
                          ttsRate === speed
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                            : 'text-stone-500 dark:text-stone-400'
                        }`}
                      >
                        {speed.toFixed(1)}x
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 3-Stage Progressive Immersion Bar (guide.tengu.fi) */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-xl bg-stone-100 p-1 text-xs dark:bg-stone-800">
                  <button
                    type="button"
                    onClick={() => setRevealStage('blind')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold ${
                      revealStage === 'blind'
                        ? 'bg-white text-[#C83E37] shadow-2xs dark:bg-stone-700 dark:text-rose-300'
                        : 'text-stone-600 dark:text-stone-300'
                    }`}
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    <span>{tl.stageBlind}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRevealStage('hanzi')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold ${
                      revealStage === 'hanzi'
                        ? 'bg-white text-[#C83E37] shadow-2xs dark:bg-stone-700 dark:text-rose-300'
                        : 'text-stone-600 dark:text-stone-300'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>{tl.stageHanzi}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRevealStage('full')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold ${
                      revealStage === 'full'
                        ? 'bg-white text-[#C83E37] shadow-2xs dark:bg-stone-700 dark:text-rose-300'
                        : 'text-stone-600 dark:text-stone-300'
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>{tl.stageFull}</span>
                  </button>
                </div>

                {revealStage !== 'blind' && (
                  <span className="text-[11px] font-medium text-stone-400">
                    {t.common.shiftClickHintPrefix}{' '}
                    <kbd className="rounded border border-stone-300 px-1 dark:border-stone-600">
                      Shift
                    </kbd>{' '}
                    {t.common.shiftClickHintSuffix}
                  </span>
                )}
              </div>

              {/* Story Body */}
              {revealStage === 'blind' ? (
                <div className="mt-5 rounded-2xl border border-dashed border-stone-300 bg-[#FAF8F5] p-8 text-center dark:border-stone-700 dark:bg-stone-800/50">
                  <Ear className="mx-auto h-10 w-10 text-[#C83E37] dark:text-rose-400" />
                  <p className="mt-3 text-sm font-bold text-stone-800 dark:text-stone-100">
                    {tl.blindCardTitle}
                  </p>
                  <p className="mx-auto mt-1 max-w-md text-xs text-stone-500 dark:text-stone-400">
                    {tl.blindCardBody}
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {activeStory.lines.map((line, idx) => {
                    const isLinePlaying = isTtsSpeaking && ttsActiveText === line.zh.trim();
                    return (
                      <div
                        key={idx}
                        className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-3.5 dark:border-stone-800 dark:bg-stone-800/50"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <KaraokeText
                              text={line.zh}
                              isPlaying={isLinePlaying}
                              progress={ttsProgress}
                              uiLanguage={uiLanguage}
                              className="font-hanzi text-lg font-semibold leading-relaxed text-stone-900 dark:text-stone-100"
                              onSpeakChar={(ch) => onSpeakText(ch, 0.7)}
                            />
                            {revealStage === 'full' && (
                              <>
                                <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                                  {line.pinyin}
                                </p>
                                <p className="text-xs text-stone-700 dark:text-stone-300">
                                  {line.vi}
                                </p>
                              </>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onSpeakText(line.zh, ttsRate)}
                              title={tl.listenLineTitle}
                              className="rounded-lg border border-stone-200 bg-white p-1.5 text-emerald-700 hover:bg-emerald-50 dark:border-stone-700 dark:bg-stone-900 dark:text-emerald-400"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onPracticeInShadowing(line.zh, line.pinyin, line.vi)}
                              title={tl.shadowLineTitle}
                              className="rounded-lg border border-stone-200 bg-white p-1.5 text-[#C83E37] hover:bg-rose-50 dark:border-stone-700 dark:bg-stone-900 dark:text-rose-400"
                            >
                              <Mic className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Listening Comprehension Check Questions */}
              {activeStory.questions.length > 0 && (
                <div className="mt-6 space-y-3 border-t border-stone-100 pt-5 dark:border-stone-800">
                  <h4 className="text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-stone-400">
                    {tl.quizTitle(activeStory.questions.length)}
                  </h4>
                  {activeStory.questions.map((q, qIdx) => {
                    const picked = selectedAnswers[qIdx];
                    const isAnswered = typeof picked === 'number';
                    return (
                      <div
                        key={qIdx}
                        className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 dark:border-stone-800 dark:bg-stone-800/40"
                      >
                        <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                          {qIdx + 1}. {q.questionVi}
                        </p>
                        <div className="mt-2.5 space-y-1.5">
                          {q.optionsVi.map((opt, oIdx) => {
                            const isSelected = picked === oIdx;
                            const isRight = oIdx === q.correctIndex;
                            let btnClass =
                              'border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200';
                            if (isAnswered) {
                              if (isRight) {
                                btnClass =
                                  'border-emerald-400 bg-emerald-50 text-emerald-900 font-semibold dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200';
                              } else if (isSelected) {
                                btnClass =
                                  'border-rose-400 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200';
                              }
                            }
                            return (
                              <button
                                key={oIdx}
                                type="button"
                                onClick={() =>
                                  setSelectedAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                                }
                                className={`block w-full rounded-lg border px-3 py-2 text-left text-xs transition ${btnClass}`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {isAnswered && (
                          <p className="mt-2.5 text-xs text-stone-600 dark:text-stone-300">
                            <strong>{tl.explanationLabel}</strong> {q.explanationVi}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
