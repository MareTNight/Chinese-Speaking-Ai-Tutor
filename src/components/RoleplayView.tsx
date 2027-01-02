import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  History,
  Lightbulb,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ROLEPLAY_CATEGORIES, ROLEPLAY_SCENARIOS } from '../data/curriculum';
import { useAudioRecorder, type RecordingResult } from '../hooks/useAudioRecorder';
import type { SpeakVoiceOverride } from '../hooks/useChineseTTS';
import {
  createInitialThread,
  ROLEPLAY_THREADS_STORAGE_KEY,
  useConversationThreads,
} from '../hooks/useConversationMemory';
import { localizeCategoryLabel, localizeScenario } from '../i18n/contentEn';
import { getT } from '../i18n/translations';
import { evaluateRoleplayAudio, MAX_ROLEPLAY_HISTORY_TURNS } from '../services/geminiAudio';
import type {
  AiReply,
  CorrectionStrictness,
  ReviewNoteItem,
  RoleplayCategory,
  RoleplayHistoryItem,
  RoleplayScenario,
  RoleplayTurn,
  TtsRate,
  TutorEvaluationResult,
  TutorSettings,
} from '../types/tutor';
import { AudioRecorderPanel } from './AudioRecorderPanel';
import { BunpoContextCard } from './BunpoContextCard';
import { EvaluationResultCard } from './EvaluationResultCard';
import { KaraokeText } from './KaraokeText';
import { RoleplayGeneratorModal } from './RoleplayGeneratorModal';

interface RoleplayViewProps {
  settings: TutorSettings;
  isSettingsOpen: boolean;
  onOpenSettings: () => void;
  onUpdateSettings: (next: Partial<TutorSettings>) => void;
  customScenarios: RoleplayScenario[];
  onAddCustomScenario: (scenario: RoleplayScenario) => void;
  onRemoveCustomScenario: (id: string) => void;
  completedMissionsByScenario: Record<string, number[]>;
  onMarkMissionsCompleted: (scenarioId: string, indices: number[]) => number;
  onResetScenarioMissions: (scenarioId: string) => void;
  ttsRate: TtsRate;
  isTtsLoading: boolean;
  isTtsSpeaking: boolean;
  ttsActiveText: string | null;
  ttsProgress: number;
  ttsVoiceWarning: string | null;
  onChangeTtsRate: (rate: TtsRate) => void;
  onSpeakText: (text: string, rate?: TtsRate, override?: SpeakVoiceOverride) => void;
  onStopTts: () => void;
  isNoteSaved: (hanzi: string) => boolean;
  onSaveReviewNote: (note: Omit<ReviewNoteItem, 'id' | 'savedAt'>) => void;
  onPracticeInShadowing: (hanzi: string, pinyin?: string, vi?: string) => void;
  onEvaluationCompleted: (result: TutorEvaluationResult, newlyCompletedMissions: number) => void;
}

export function RoleplayView({
  settings,
  isSettingsOpen,
  onOpenSettings,
  onUpdateSettings,
  customScenarios,
  onAddCustomScenario,
  onRemoveCustomScenario,
  completedMissionsByScenario,
  onMarkMissionsCompleted,
  onResetScenarioMissions,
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
  onPracticeInShadowing,
  onEvaluationCompleted,
}: RoleplayViewProps) {
  const uiLanguage = settings.uiLanguage;
  const t = getT(uiLanguage);
  const tr = t.roleplay;

  const allScenarios = useMemo(
    () => [
      ...customScenarios,
      ...ROLEPLAY_SCENARIOS.map((s) => localizeScenario(s, uiLanguage)),
    ],
    [customScenarios, uiLanguage]
  );

  const openingMap = useMemo<Record<string, AiReply>>(
    () => Object.fromEntries(allScenarios.map((s) => [s.id, s.openingMessage])),
    [allScenarios]
  );

  const [categoryFilter, setCategoryFilter] = useState<RoleplayCategory | 'all'>('all');
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(ROLEPLAY_SCENARIOS[0].id);
  const [isGeneratorOpen, setIsGeneratorOpen] = useState(false);
  const [autoSpeakAi, setAutoSpeakAi] = useState(true);

  const {
    threads,
    undoSnapshot,
    appendExchange,
    deleteTurnPair,
    rollbackToTurn,
    resetThread,
    undoLastRollback,
    dismissUndo,
  } = useConversationThreads(ROLEPLAY_THREADS_STORAGE_KEY, openingMap, uiLanguage);

  const [selectedTurnId, setSelectedTurnId] = useState<string | null>(null);
  const [showHints, setShowHints] = useState(true);
  const [redoBanner, setRedoBanner] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const filteredScenarios = useMemo(() => {
    if (categoryFilter === 'all') return allScenarios;
    if (categoryFilter === 'custom') return allScenarios.filter((s) => s.isCustom);
    return allScenarios.filter((s) => s.category === categoryFilter);
  }, [allScenarios, categoryFilter]);

  const scenario = useMemo(
    () => allScenarios.find((s) => s.id === selectedScenarioId) ?? allScenarios[0],
    [allScenarios, selectedScenarioId]
  );

  const turns = useMemo(() => {
    const rawTurns =
      threads[scenario.id]?.turns ??
      createInitialThread(scenario.id, scenario.openingMessage).turns;
    // Cập nhật bản dịch lời mở đầu của tình huống có sẵn theo ngôn ngữ giao diện
    if (rawTurns.length > 0 && rawTurns[0].id === `init-${scenario.id}` && !scenario.isCustom) {
      return [
        { ...rawTurns[0], vi: scenario.openingMessage.vi },
        ...rawTurns.slice(1),
      ];
    }
    return rawTurns;
  }, [scenario.id, scenario.isCustom, scenario.openingMessage, threads]);

  const completedMissions = useMemo(
    () => completedMissionsByScenario[scenario.id] ?? [],
    [completedMissionsByScenario, scenario.id]
  );

  const inspectedUserTurn = useMemo(() => {
    if (selectedTurnId) {
      const exact = turns.find((turn) => turn.id === selectedTurnId && turn.role === 'user');
      if (exact) return exact;
    }
    for (let i = turns.length - 1; i >= 0; i--) {
      if (turns[i].role === 'user' && turns[i].evaluation) {
        return turns[i];
      }
    }
    return null;
  }, [selectedTurnId, turns]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [turns.length]);

  const speakForRoleplay = useCallback(
    (text: string, customRate?: TtsRate, forcePlay = false) => {
      onSpeakText(text, customRate ?? ttsRate, {
        edgeVoice: scenario.preferredEdgeVoice,
        forcePlay,
      });
    },
    [onSpeakText, scenario.preferredEdgeVoice, ttsRate]
  );

  const handleResetScenario = () => {
    onStopTts();
    resetThread(scenario.id, false);
    onResetScenarioMissions(scenario.id);
    setSelectedTurnId(null);
    setRedoBanner(null);
    setApiError(null);
  };

  const handleRedoUserTurn = (turn: RoleplayTurn) => {
    onStopTts();
    rollbackToTurn(scenario.id, turn.id, true, tr.redoNotice(turn.zh));
    setSelectedTurnId(null);
    setRedoBanner(tr.redoBanner);
  };

  const handleDeleteUserTurn = (turn: RoleplayTurn) => {
    onStopTts();
    deleteTurnPair(scenario.id, turn.id);
    if (selectedTurnId === turn.id) {
      setSelectedTurnId(null);
    }
  };

  const handleRollbackToAiTurn = (turn: RoleplayTurn) => {
    onStopTts();
    rollbackToTurn(scenario.id, turn.id, false, tr.rollbackNotice);
    setSelectedTurnId(null);
    setRedoBanner(null);
  };

  const handleCreatedScenario = (created: RoleplayScenario) => {
    onAddCustomScenario(created);
    setCategoryFilter('all');
    setSelectedScenarioId(created.id);
    setSelectedTurnId(null);
    setRedoBanner(null);
    if (autoSpeakAi && created.openingMessage.zh) {
      onSpeakText(created.openingMessage.zh, ttsRate, {
        edgeVoice: created.preferredEdgeVoice,
        forcePlay: true,
      });
    }
  };

  const handleRecordingComplete = useCallback(
    async (recording: RecordingResult) => {
      setApiError(null);
      setRedoBanner(null);
      if (!settings.apiKey.trim()) {
        setApiError(tr.needApiKey);
        onOpenSettings();
        return;
      }

      const historyTurns: RoleplayHistoryItem[] = turns
        .slice(-MAX_ROLEPLAY_HISTORY_TURNS)
        .map((turn) => ({
          role: turn.role,
          zh: turn.zh,
          pinyin: turn.pinyin,
        }));

      setIsAnalyzing(true);
      try {
        const result = await evaluateRoleplayAudio({
          apiKey: settings.apiKey,
          model: settings.model,
          audioBlob: recording.blob,
          mimeType: recording.mimeType,
          scenario,
          historyTurns,
          completedMissionIndices: completedMissions,
          strictness: settings.correctionStrictness,
          durationSec: recording.durationSec,
          uiLanguage,
        });

        const newlyDone =
          result.completed_mission_indices && result.completed_mission_indices.length > 0
            ? onMarkMissionsCompleted(scenario.id, result.completed_mission_indices)
            : 0;

        onEvaluationCompleted(result, newlyDone);

        const spokenHanzi =
          result.tokens.map((tok) => tok.hanzi).join('') ||
          result.grammar_feedback.corrected_zh ||
          tr.unclearSpeech;
        const spokenPinyin =
          result.tokens.map((tok) => tok.heard_pinyin || tok.expected_pinyin).join(' ') ||
          result.grammar_feedback.corrected_pinyin;

        const userTurnId = `user-${Date.now()}`;
        const userTurn: RoleplayTurn = {
          id: userTurnId,
          role: 'user',
          zh: spokenHanzi,
          pinyin: spokenPinyin,
          timestamp: Date.now(),
          audioUrl: recording.audioUrl,
          evaluation: result,
        };

        const aiReplyText = result.ai_reply.zh || '好的，我们继续聊吧！';
        const aiTurn: RoleplayTurn = {
          id: `ai-${Date.now() + 1}`,
          role: 'assistant',
          zh: aiReplyText,
          pinyin: result.ai_reply.pinyin,
          vi: result.ai_reply.vi,
          timestamp: Date.now() + 1,
        };

        appendExchange(scenario.id, userTurn, aiTurn);
        setSelectedTurnId(userTurnId);

        if (autoSpeakAi && aiReplyText) {
          speakForRoleplay(aiReplyText, ttsRate, true);
        }
      } catch (err) {
        setApiError(err instanceof Error ? err.message : tr.analyzeError);
      } finally {
        setIsAnalyzing(false);
      }
    },
    [
      appendExchange,
      autoSpeakAi,
      completedMissions,
      onEvaluationCompleted,
      onMarkMissionsCompleted,
      onOpenSettings,
      scenario,
      settings.apiKey,
      settings.correctionStrictness,
      settings.model,
      speakForRoleplay,
      tr.analyzeError,
      tr.needApiKey,
      tr.unclearSpeech,
      ttsRate,
      turns,
      uiLanguage,
    ]
  );

  const recorder = useAudioRecorder({
    disabled: isAnalyzing || isSettingsOpen || isGeneratorOpen,
    spacebarEnabled: !isSettingsOpen && !isGeneratorOpen,
    uiLanguage,
    retainPreviousAudioUrls: true,
    onBeforeStart: onStopTts,
    onRecordingComplete: handleRecordingComplete,
  });

  const handleSaveInspectedTurn = () => {
    if (!inspectedUserTurn?.evaluation) return;
    const evalData = inspectedUserTurn.evaluation;
    const targetHanzi =
      evalData.grammar_feedback.corrected_zh ||
      evalData.tokens.map((tok) => tok.hanzi).join('') ||
      inspectedUserTurn.zh;
    const targetPinyin =
      evalData.grammar_feedback.corrected_pinyin ||
      evalData.tokens.map((tok) => tok.expected_pinyin).join(' ');

    onSaveReviewNote({
      hanzi: targetHanzi,
      pinyin: targetPinyin,
      vi: evalData.grammar_feedback.explanation_vi || scenario.titleVi,
      overallScore: evalData.overall_score,
      errorTokens: evalData.tokens.filter((tok) => !tok.is_correct),
      sourceMode: 'roleplay',
    });
  };

  return (
    <div className="space-y-5">
      {/* Dynamic Roleplay Studio Filter Bar + Create with AI Button */}
      <section className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar sm:flex-wrap sm:overflow-visible">
            {ROLEPLAY_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`shrink-0 whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  categoryFilter === cat.id
                    ? 'border-[#C83E37] bg-[#C83E37] text-white shadow-xs'
                    : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50 dark:border-stone-800 dark:bg-[#161B24] dark:text-stone-300'
                }`}
              >
                {localizeCategoryLabel(cat, uiLanguage)}
                {cat.id === 'custom' && customScenarios.length > 0 && ` (${customScenarios.length})`}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIsGeneratorOpen(true)}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D9483F] to-[#B5322C] px-4 py-2 text-xs font-bold text-white shadow-sm shadow-[#C83E37]/25 transition hover:brightness-105"
          >
            <Plus className="h-4 w-4" />
            <span>{tr.createAiBtn}</span>
          </button>
        </div>

        {/* Scenario Cards Grid */}
        {filteredScenarios.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white/80 p-8 text-center dark:border-stone-700 dark:bg-[#161B24]/80">
            <Sparkles className="h-8 w-8 text-[#C83E37] dark:text-rose-400" />
            <p className="mt-2.5 text-sm font-bold text-stone-900 dark:text-stone-100">
              {tr.emptyCustomTitle}
            </p>
            <p className="mt-1 max-w-md text-xs text-stone-500 dark:text-stone-400">
              {tr.emptyCustomDesc}
            </p>
            <button
              type="button"
              onClick={() => setIsGeneratorOpen(true)}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#C83E37] px-4 py-2 text-xs font-bold text-white hover:bg-[#b0342e]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{tr.createAiBtn}</span>
            </button>
          </div>
        ) : (
          <div className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1.5 no-scrollbar sm:grid sm:grid-cols-2 sm:gap-3 sm:overflow-visible sm:pb-0 lg:grid-cols-4">
            {filteredScenarios.map((item) => {
              const active = item.id === scenario.id;
              const doneCount = (completedMissionsByScenario[item.id] ?? []).length;
              const totalMissions = item.missions.length;
              const progressPct =
                totalMissions > 0 ? Math.min(100, Math.round((doneCount / totalMissions) * 100)) : 0;

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    onStopTts();
                    setSelectedScenarioId(item.id);
                    setSelectedTurnId(null);
                    setRedoBanner(null);
                    setApiError(null);
                  }}
                  className={`w-[248px] shrink-0 snap-start cursor-pointer rounded-2xl border p-3.5 text-left transition-all sm:w-auto ${
                    active
                      ? 'border-[#C83E37] bg-white shadow-sm ring-2 ring-[#C83E37]/15 dark:border-rose-500/80 dark:bg-[#161B24] dark:ring-rose-500/20'
                      : 'border-stone-200 bg-white/80 hover:border-stone-300 hover:bg-white dark:border-stone-800 dark:bg-[#161B24]/80 dark:hover:border-stone-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-bold leading-snug text-stone-900 dark:text-stone-100">
                      {item.titleVi}
                    </span>
                    <div className="flex shrink-0 items-center gap-1">
                      <span
                        className={`whitespace-nowrap rounded-lg px-2 py-0.5 font-hanzi text-xs font-semibold ${
                          active
                            ? 'bg-[#C83E37] text-white'
                            : 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300'
                        }`}
                      >
                        {item.titleZh}
                      </span>
                      {item.isCustom && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemoveCustomScenario(item.id);
                          }}
                          aria-label={tr.deleteScenarioAria}
                          className="rounded p-1 text-stone-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
                    {item.subtitleVi}
                  </p>

                  <div className="mt-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-semibold">
                      <span className="rounded bg-stone-100 px-1.5 py-0.5 text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                        {item.level}
                        {item.isCustom ? ' • AI' : ''}
                      </span>
                      <span
                        className={
                          doneCount >= totalMissions && totalMissions > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-stone-400'
                        }
                      >
                        {tr.missionsProgress(doneCount, totalMissions)}
                      </span>
                    </div>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                      <div
                        className={`h-full rounded-full transition-all ${
                          doneCount >= totalMissions && totalMissions > 0
                            ? 'bg-emerald-500'
                            : 'bg-[#C83E37]'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
        {/* Left: Chat Conversation + Recorder */}
        <div className="min-w-0 space-y-4 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-[#161B24]">
            {/* Scenario Context Banner */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-stone-100 px-5 py-3.5 dark:border-stone-800">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-stone-900 dark:text-stone-100">
                    {scenario.titleVi} ({scenario.titleZh})
                  </span>
                  <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                    {scenario.aiRoleVi}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  aria-label={tr.strictnessAria}
                  value={settings.correctionStrictness}
                  onChange={(e) =>
                    onUpdateSettings({
                      correctionStrictness: e.target.value as CorrectionStrictness,
                    })
                  }
                  className="rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-[11px] font-semibold text-stone-600 outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
                >
                  <option value="flow">
                    {t.strictness.roleplayPrefix} {t.strictness.flow}
                  </option>
                  <option value="balanced">
                    {t.strictness.roleplayPrefix} {t.strictness.balanced}
                  </option>
                  <option value="strict">
                    {t.strictness.roleplayPrefix} {t.strictness.strict}
                  </option>
                </select>

                <button
                  type="button"
                  onClick={() => setAutoSpeakAi((prev) => !prev)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                    autoSpeakAi
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'border-stone-200 bg-white text-stone-500 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-400'
                  }`}
                >
                  {autoSpeakAi ? (
                    <Volume2 className="h-3.5 w-3.5" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                  <span>{tr.autoSpeak}</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetScenario}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2 py-1 text-[11px] font-medium text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{tr.resetBtn}</span>
                </button>
              </div>
            </div>

            {/* Undo Rollback Banner */}
            {undoSnapshot && undoSnapshot.threadId === scenario.id && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50/80 px-5 py-2 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-200">
                <span>{undoSnapshot.label}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={undoLastRollback}
                    className="inline-flex items-center gap-1 rounded-md bg-amber-600 px-2.5 py-1 font-semibold text-white hover:bg-amber-700"
                  >
                    <Undo2 className="h-3.5 w-3.5" />
                    <span>{t.common.undo}</span>
                  </button>
                  <button
                    type="button"
                    onClick={dismissUndo}
                    className="text-amber-700 hover:underline dark:text-amber-300"
                  >
                    {t.common.hide}
                  </button>
                </div>
              </div>
            )}

            {/* Conversation Transcript */}
            <div className="max-h-[400px] space-y-3.5 overflow-y-auto bg-[#FAF8F5]/70 p-4 sm:p-5 dark:bg-[#0E1117]/70">
              {turns.map((turn, idx) => {
                const isAi = turn.role === 'assistant';
                const isInspected = inspectedUserTurn?.id === turn.id;
                const isThisPlaying = isTtsSpeaking && ttsActiveText === turn.zh.trim();
                const score = turn.evaluation?.overall_score;
                const canRollbackHere = isAi && idx < turns.length - 1;

                return (
                  <div
                    key={turn.id}
                    className={`flex flex-col ${isAi ? 'items-start' : 'items-end'}`}
                  >
                    <div
                      onClick={() => {
                        if (!isAi && turn.evaluation) {
                          setSelectedTurnId(turn.id);
                        }
                      }}
                      className={`max-w-[88%] rounded-2xl px-4 py-3 shadow-2xs transition ${
                        isAi
                          ? 'rounded-tl-sm border border-stone-200 bg-white text-stone-900 dark:border-stone-800 dark:bg-[#161B24] dark:text-stone-100'
                          : isInspected
                            ? 'cursor-pointer rounded-tr-sm border-2 border-[#C83E37] bg-[#C83E37]/[0.06] text-stone-900 dark:border-rose-500 dark:bg-rose-950/30 dark:text-stone-100'
                            : 'cursor-pointer rounded-tr-sm border border-stone-200 bg-white text-stone-900 hover:border-[#C83E37]/40 dark:border-stone-800 dark:bg-[#161B24] dark:text-stone-100'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-stone-400">
                            <span>{isAi ? scenario.aiRoleVi : tr.youSpoke}</span>
                            {typeof score === 'number' && (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                  score >= 85
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-200'
                                    : score >= 65
                                      ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-200'
                                      : 'bg-rose-100 text-[#C83E37] dark:bg-rose-900/60 dark:text-rose-200'
                                }`}
                              >
                                {score} {t.common.points}
                              </span>
                            )}
                          </div>
                          <KaraokeText
                            text={turn.zh}
                            isPlaying={isThisPlaying}
                            progress={ttsProgress}
                            uiLanguage={uiLanguage}
                            className="font-hanzi text-lg font-semibold leading-snug text-stone-900 dark:text-stone-100"
                            onSpeakChar={(ch) => speakForRoleplay(ch, 0.7, true)}
                          />
                          {turn.pinyin && (
                            <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                              {turn.pinyin}
                            </p>
                          )}
                          {turn.vi && (
                            <p className="text-xs text-stone-600 dark:text-stone-300">{turn.vi}</p>
                          )}
                        </div>

                        {turn.zh && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              speakForRoleplay(turn.zh, ttsRate, true);
                            }}
                            aria-label={tr.listenTurnAria}
                            className="shrink-0 rounded-lg border border-stone-200 bg-stone-50 p-1.5 text-stone-600 transition hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      {!isAi && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-stone-200/70 pt-2 dark:border-stone-800">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRedoUserTurn(turn);
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-stone-700 transition hover:border-[#C83E37] hover:text-[#C83E37] dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
                          >
                            <RefreshCw className="h-3 w-3" />
                            <span>{tr.redoBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteUserTurn(turn);
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-stone-500 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-400"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>{tr.deleteTurnBtn}</span>
                          </button>
                        </div>
                      )}

                      {canRollbackHere && (
                        <div className="mt-2 border-t border-stone-100 pt-2 dark:border-stone-800">
                          <button
                            type="button"
                            onClick={() => handleRollbackToAiTurn(turn)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-500 transition hover:text-[#C83E37] dark:text-stone-400 dark:hover:text-rose-300"
                          >
                            <History className="h-3 w-3" />
                            <span>{tr.rollbackBtn}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>

            {/* Collapsible Beginner Reply Hints */}
            <div className="border-t border-stone-100 px-4 py-3 dark:border-stone-800">
              <button
                type="button"
                onClick={() => setShowHints((prev) => !prev)}
                className="flex w-full items-center justify-between text-xs font-semibold text-stone-600 hover:text-stone-900 dark:text-stone-300"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                  {tr.hintsTitle(scenario.titleVi)}
                </span>
                {showHints ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>

              {showHints && (
                <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
                  {scenario.starterHints.map((hint, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col justify-between rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-2.5 dark:border-stone-800 dark:bg-stone-800/50"
                    >
                      <div>
                        <p className="font-hanzi text-sm font-semibold text-stone-900 dark:text-stone-100">
                          {hint.zh}
                        </p>
                        <p className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                          {hint.pinyin}
                        </p>
                        <p className="mt-1 text-[11px] text-stone-700 dark:text-stone-300">
                          {hint.vi}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakForRoleplay(hint.zh, ttsRate, true)}
                        className="mt-2 inline-flex items-center gap-1 self-start rounded-md border border-stone-200 bg-white px-2 py-0.5 text-[11px] font-medium text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300"
                      >
                        <Volume2 className="h-3 w-3 text-[#C83E37] dark:text-rose-400" />
                        {t.common.listenSample}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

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
            redoBanner={redoBanner}
            onCancelRedo={() => setRedoBanner(null)}
            error={apiError || recorder.error}
            hasApiKey={Boolean(settings.apiKey.trim())}
            uiLanguage={uiLanguage}
            onCancelRecording={recorder.cancelRecording}
            onToggleRecording={recorder.toggleRecording}
            onOpenSettings={onOpenSettings}
          />
        </div>

        {/* Right: Bunpo Context & Praktika Missions + Detailed Turn Evaluation */}
        <div className="min-w-0 space-y-4 lg:col-span-5">
          <BunpoContextCard
            scenario={scenario}
            completedMissionIndices={completedMissions}
            ttsRate={ttsRate}
            uiLanguage={uiLanguage}
            onSpeakText={(txt, r) => speakForRoleplay(txt, r, true)}
            onPracticeInShadowing={onPracticeInShadowing}
          />

          {inspectedUserTurn?.evaluation ? (
            <EvaluationResultCard
              result={inspectedUserTurn.evaluation}
              referenceText={
                inspectedUserTurn.evaluation.grammar_feedback.corrected_zh ||
                inspectedUserTurn.zh
              }
              userAudioUrl={inspectedUserTurn.audioUrl ?? recorder.lastAudioUrl}
              ttsRate={ttsRate}
              uiLanguage={uiLanguage}
              isTtsLoading={isTtsLoading}
              isTtsSpeaking={isTtsSpeaking}
              ttsActiveText={ttsActiveText}
              ttsVoiceWarning={ttsVoiceWarning}
              onChangeTtsRate={onChangeTtsRate}
              onSpeakText={(txt, r) => speakForRoleplay(txt, r, true)}
              onStopTts={onStopTts}
              isSavedToNotebook={isNoteSaved(
                inspectedUserTurn.evaluation.grammar_feedback.corrected_zh ||
                  inspectedUserTurn.zh
              )}
              onSaveToNotebook={handleSaveInspectedTurn}
              hideAiReply
            />
          ) : (
            <div className="flex min-h-[200px] flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white/70 p-6 text-center dark:border-stone-700 dark:bg-[#161B24]/70">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#C83E37]/10 text-[#C83E37] dark:bg-rose-500/20 dark:text-rose-300">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-stone-900 dark:text-stone-100">
                {tr.emptyEvalTitle}
              </h3>
              <p className="mt-1 max-w-xs text-xs text-stone-500 dark:text-stone-400">
                {tr.emptyEvalDesc}
              </p>
            </div>
          )}
        </div>
      </div>

      <RoleplayGeneratorModal
        isOpen={isGeneratorOpen}
        settings={settings}
        onCreated={handleCreatedScenario}
        onOpenSettings={onOpenSettings}
        onClose={() => setIsGeneratorOpen(false)}
      />
    </div>
  );
}
