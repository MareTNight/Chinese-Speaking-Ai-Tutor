import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  Brain,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Headphones,
  History,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { COMPANION_PERSONAS } from '../data/curriculum';
import { useAudioRecorder, type RecordingResult } from '../hooks/useAudioRecorder';
import type { SpeakVoiceOverride } from '../hooks/useChineseTTS';
import {
  COMPANION_THREADS_STORAGE_KEY,
  useConversationThreads,
} from '../hooks/useConversationMemory';
import { localizePersona } from '../i18n/contentEn';
import { getT } from '../i18n/translations';
import {
  blobToBase64,
  evaluateCompanionAudio,
  MAX_COMPANION_HISTORY_TURNS,
} from '../services/geminiAudio';
import type {
  AiReply,
  CompanionDifficulty,
  CompanionPersona,
  CorrectionStrictness,
  ReviewNoteItem,
  RoleplayHistoryItem,
  RoleplayTurn,
  TtsRate,
  TutorEvaluationResult,
  TutorSettings,
} from '../types/tutor';
import { AudioRecorderPanel } from './AudioRecorderPanel';
import { EvaluationResultCard } from './EvaluationResultCard';
import { KaraokeText } from './KaraokeText';
import { TutorAvatarStage } from './TutorAvatarStage';

interface FreeTalkViewProps {
  settings: TutorSettings;
  isSettingsOpen: boolean;
  onOpenSettings: () => void;
  onUpdateSettings: (next: Partial<TutorSettings>) => void;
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
  onEvaluationCompleted: (result: TutorEvaluationResult) => void;
}

const PERSONA_OPENINGS: Record<string, AiReply> = Object.fromEntries(
  COMPANION_PERSONAS.map((p) => [p.id, p.openingMessage])
);

export function FreeTalkView({
  settings,
  isSettingsOpen,
  onOpenSettings,
  onUpdateSettings,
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
}: FreeTalkViewProps) {
  const uiLanguage = settings.uiLanguage;
  const t = getT(uiLanguage);
  const tc = t.companion;

  const localizedPersonas = useMemo(
    () => COMPANION_PERSONAS.map((p) => localizePersona(p, uiLanguage)),
    [uiLanguage]
  );

  const [selectedPersonaId, setSelectedPersonaId] = useState<CompanionPersona['id']>('kafka');
  const [difficulty, setDifficulty] = useState<CompanionDifficulty>('hsk3');
  const [autoSpeakAi, setAutoSpeakAi] = useState(true);
  const [showPinyin, setShowPinyin] = useState(true);
  const [showVi, setShowVi] = useState(true);
  const [showIceBreakers, setShowIceBreakers] = useState(true);
  const [expandedTurnId, setExpandedTurnId] = useState<string | null>(null);
  const [redoBanner, setRedoBanner] = useState<string | null>(null);
  const [manualFactInput, setManualFactInput] = useState('');

  // Praktika Multimodal Image Context for Companion Chat
  const [attachedImageFile, setAttachedImageFile] = useState<File | null>(null);
  const [attachedImageUrl, setAttachedImageUrl] = useState<string | null>(null);
  const attachedUrlRef = useRef<string | null>(null);
  attachedUrlRef.current = attachedImageUrl;

  useEffect(() => {
    return () => {
      if (attachedUrlRef.current) {
        URL.revokeObjectURL(attachedUrlRef.current);
      }
    };
  }, []);

  const {
    threads,
    undoSnapshot,
    appendExchange,
    deleteTurnPair,
    rollbackToTurn,
    resetThread,
    removeMemoryFact,
    addManualMemoryFact,
    undoLastRollback,
    dismissUndo,
  } = useConversationThreads(COMPANION_THREADS_STORAGE_KEY, PERSONA_OPENINGS, uiLanguage);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const persona = useMemo(
    () => localizedPersonas.find((p) => p.id === selectedPersonaId) ?? localizedPersonas[0],
    [localizedPersonas, selectedPersonaId]
  );

  const currentThread = threads[persona.id];
  const turns = useMemo(() => {
    const rawTurns = currentThread?.turns ?? [];
    if (rawTurns.length > 0 && rawTurns[0].id === `init-${persona.id}`) {
      return [
        { ...rawTurns[0], vi: persona.openingMessage.vi },
        ...rawTurns.slice(1),
      ];
    }
    return rawTurns;
  }, [currentThread, persona.id, persona.openingMessage.vi]);
  const memoryFacts = useMemo(() => currentThread?.memoryFacts ?? [], [currentThread]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [turns.length]);

  const clearAttachedImage = useCallback(() => {
    if (attachedUrlRef.current) {
      URL.revokeObjectURL(attachedUrlRef.current);
      attachedUrlRef.current = null;
    }
    setAttachedImageFile(null);
    setAttachedImageUrl(null);
  }, []);

  const handleAttachImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    clearAttachedImage();
    setAttachedImageFile(file);
    setAttachedImageUrl(URL.createObjectURL(file));
  };

  const buildPersonaVoiceOverride = useCallback(
    (forcePlay = false): SpeakVoiceOverride => {
      if (persona.fishReferenceId && settings.fishApiKey.trim()) {
        return {
          provider: 'fish-audio',
          fishReferenceId: persona.fishReferenceId,
          edgeVoice: persona.preferredEdgeVoice,
          forcePlay,
        };
      }
      return {
        provider: settings.ttsProvider,
        edgeVoice: persona.preferredEdgeVoice,
        fishReferenceId: persona.fishReferenceId ?? settings.fishReferenceId,
        forcePlay,
      };
    },
    [
      persona.fishReferenceId,
      persona.preferredEdgeVoice,
      settings.fishApiKey,
      settings.fishReferenceId,
      settings.ttsProvider,
    ]
  );

  const speakAsPersona = useCallback(
    (text: string, customRate?: TtsRate, forcePlay = false) => {
      onSpeakText(text, customRate ?? ttsRate, buildPersonaVoiceOverride(forcePlay));
    },
    [buildPersonaVoiceOverride, onSpeakText, ttsRate]
  );

  const handleResetChat = (preserveMemory: boolean) => {
    onStopTts();
    resetThread(persona.id, preserveMemory);
    setExpandedTurnId(null);
    setRedoBanner(null);
    setApiError(null);
  };

  const handleRedoTurn = (turn: RoleplayTurn) => {
    onStopTts();
    rollbackToTurn(persona.id, turn.id, true, tc.redoNotice(turn.zh));
    setExpandedTurnId(null);
    setRedoBanner(tc.redoBanner(persona.nameZh));
  };

  const handleDeleteTurn = (turn: RoleplayTurn) => {
    onStopTts();
    deleteTurnPair(persona.id, turn.id);
    if (expandedTurnId === turn.id) {
      setExpandedTurnId(null);
    }
  };

  const handleRollbackToTurn = (turn: RoleplayTurn) => {
    onStopTts();
    rollbackToTurn(persona.id, turn.id, false, tc.rollbackNotice(persona.nameZh));
    setExpandedTurnId(null);
    setRedoBanner(null);
  };

  const handleAddMemoryFact = (e: FormEvent) => {
    e.preventDefault();
    if (!manualFactInput.trim()) return;
    addManualMemoryFact(persona.id, manualFactInput);
    setManualFactInput('');
  };

  const handleRecordingComplete = useCallback(
    async (recording: RecordingResult) => {
      setApiError(null);
      setRedoBanner(null);
      if (!settings.apiKey.trim()) {
        setApiError(tc.needApiKey);
        onOpenSettings();
        return;
      }

      const historyTurns: RoleplayHistoryItem[] = turns
        .slice(-MAX_COMPANION_HISTORY_TURNS)
        .map((turn) => ({
          role: turn.role,
          zh: turn.zh,
          pinyin: turn.pinyin,
        }));

      setIsAnalyzing(true);
      try {
        let contextImageBase64: string | undefined;
        let contextImageMimeType: string | undefined;
        if (attachedImageFile) {
          contextImageBase64 = await blobToBase64(attachedImageFile);
          contextImageMimeType = attachedImageFile.type || 'image/jpeg';
        }

        const result = await evaluateCompanionAudio({
          apiKey: settings.apiKey,
          model: settings.model,
          audioBlob: recording.blob,
          mimeType: recording.mimeType,
          persona,
          difficulty,
          strictness: settings.correctionStrictness,
          historyTurns,
          memoryFacts,
          contextImageBase64,
          contextImageMimeType,
          durationSec: recording.durationSec,
          uiLanguage,
        });

        onEvaluationCompleted(result);

        const spokenHanzi =
          result.tokens.map((tok) => tok.hanzi).join('') ||
          result.grammar_feedback.corrected_zh ||
          tc.unclearSpeech;
        const spokenPinyin =
          result.tokens.map((tok) => tok.heard_pinyin || tok.expected_pinyin).join(' ') ||
          result.grammar_feedback.corrected_pinyin;

        const userTurnId = `companion-user-${Date.now()}`;
        const userTurn: RoleplayTurn = {
          id: userTurnId,
          role: 'user',
          zh: spokenHanzi,
          pinyin: spokenPinyin,
          timestamp: Date.now(),
          audioUrl: recording.audioUrl,
          evaluation: result,
        };

        const aiReplyText = result.ai_reply.zh || '嗯，我明白了，你继续说吧！';
        const aiTurn: RoleplayTurn = {
          id: `companion-ai-${Date.now() + 1}`,
          role: 'assistant',
          zh: aiReplyText,
          pinyin: result.ai_reply.pinyin,
          vi: result.ai_reply.vi,
          timestamp: Date.now() + 1,
        };

        appendExchange(persona.id, userTurn, aiTurn, result.new_memory_facts);
        if (attachedImageFile) {
          clearAttachedImage();
        }

        if (autoSpeakAi && aiReplyText) {
          speakAsPersona(aiReplyText, ttsRate, true);
        }
      } catch (err) {
        setApiError(err instanceof Error ? err.message : tc.analyzeError);
      } finally {
        setIsAnalyzing(false);
      }
    },
    [
      appendExchange,
      attachedImageFile,
      autoSpeakAi,
      clearAttachedImage,
      difficulty,
      memoryFacts,
      onEvaluationCompleted,
      onOpenSettings,
      persona,
      settings.apiKey,
      settings.correctionStrictness,
      settings.model,
      speakAsPersona,
      tc.analyzeError,
      tc.needApiKey,
      tc.unclearSpeech,
      ttsRate,
      turns,
      uiLanguage,
    ]
  );

  const recorder = useAudioRecorder({
    disabled: isAnalyzing || isSettingsOpen,
    spacebarEnabled: !isSettingsOpen,
    uiLanguage,
    retainPreviousAudioUrls: true,
    onBeforeStart: onStopTts,
    onRecordingComplete: handleRecordingComplete,
  });

  const handleSaveUserTurn = (turn: RoleplayTurn) => {
    if (!turn.evaluation) return;
    const evalData = turn.evaluation;
    const targetHanzi =
      evalData.grammar_feedback.corrected_zh ||
      evalData.tokens.map((tok) => tok.hanzi).join('') ||
      turn.zh;
    const targetPinyin =
      evalData.grammar_feedback.corrected_pinyin ||
      evalData.tokens.map((tok) => tok.expected_pinyin).join(' ');

    onSaveReviewNote({
      hanzi: targetHanzi,
      pinyin: targetPinyin,
      vi: evalData.grammar_feedback.explanation_vi || persona.nameVi,
      overallScore: evalData.overall_score,
      errorTokens: evalData.tokens.filter((tok) => !tok.is_correct),
      sourceMode: 'companion',
    });
  };

  const difficultyOptions: { id: CompanionDifficulty; label: string }[] = [
    { id: 'hsk1-2', label: t.difficulty.hsk12 },
    { id: 'hsk3', label: t.difficulty.hsk3 },
    { id: 'native', label: t.difficulty.native },
  ];

  const isUsingKafkaVoice = persona.id === 'kafka' && Boolean(settings.fishApiKey.trim());
  const voiceLabel = isUsingKafkaVoice
    ? 'Voice Kafka (Fish Audio)'
    : persona.preferredEdgeVoice.replace('zh-CN-', '').replace('Neural', ' Neural');

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 4 Native Chinese AI Personas (Horizontal snap strip on mobile, 4-col grid on desktop) */}
      <section className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1.5 no-scrollbar sm:grid sm:grid-cols-2 sm:gap-3 sm:overflow-visible sm:pb-0 lg:grid-cols-4">
        {localizedPersonas.map((item) => {
          const active = item.id === persona.id;
          const savedTurnCount = Math.max(0, (threads[item.id]?.turns.length ?? 1) - 1);
          const savedMemCount = threads[item.id]?.memoryFacts.length ?? 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onStopTts();
                setSelectedPersonaId(item.id);
                setExpandedTurnId(null);
                setRedoBanner(null);
                setApiError(null);
              }}
              className={`relative w-[228px] shrink-0 snap-start overflow-hidden rounded-2xl border p-3.5 text-left transition-all sm:w-auto sm:p-4 ${
                active
                  ? 'border-[#7C2D50] bg-white shadow-sm ring-2 ring-[#7C2D50]/20 dark:border-fuchsia-500/70 dark:bg-[#161B24] dark:ring-fuchsia-500/20'
                  : 'border-stone-200 bg-white/80 hover:border-stone-300 hover:bg-white dark:border-stone-800 dark:bg-[#161B24]/80 dark:hover:border-stone-700'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: item.accentColor }}
                  className="absolute inset-x-0 top-0 h-1"
                />
              )}
              <div className="flex items-center gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-hanzi text-lg font-bold text-white shadow-xs"
                  style={{ backgroundColor: item.accentColor }}
                >
                  {item.avatarChar}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-stone-900 dark:text-stone-100">
                    {item.nameVi}
                  </p>
                  <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                    {item.id === 'kafka'
                      ? settings.fishApiKey.trim()
                        ? tc.fishActive
                        : tc.edgeFallbackKafka
                      : item.preferredEdgeVoice.replace('zh-CN-', '').replace('Neural', ' Neural')}
                  </p>
                </div>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
                {item.taglineVi}
              </p>
              {(savedTurnCount > 0 || savedMemCount > 0) && (
                <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-semibold">
                  {savedTurnCount > 0 && (
                    <span className="rounded-md bg-stone-100 px-1.5 py-0.5 text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                      {tc.messagesCount(savedTurnCount)}
                    </span>
                  )}
                  {savedMemCount > 0 && (
                    <span className="rounded-md bg-[#7C2D50]/10 px-1.5 py-0.5 text-[#7C2D50] dark:bg-fuchsia-950/60 dark:text-fuchsia-300">
                      {tc.memoryCount(savedMemCount)}
                    </span>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </section>

      {/* Praktika-Inspired Reactive Voice Avatar Stage */}
      <TutorAvatarStage
        nameVi={persona.nameVi}
        avatarChar={persona.avatarChar}
        accentColor={persona.accentColor}
        voiceLabel={voiceLabel}
        isRecording={recorder.isRecording}
        isAnalyzing={isAnalyzing}
        isSpeaking={isTtsSpeaking}
        audioLevels={recorder.audioLevels}
        uiLanguage={uiLanguage}
      />

      {/* Main Conversational Studio */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
        <div className="min-w-0 space-y-4 lg:col-span-8">
          <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-[#161B24]">
            {/* Call Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 bg-stone-50/70 px-5 py-3 dark:border-stone-800 dark:bg-stone-900/50">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAutoSpeakAi((prev) => !prev)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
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
                  <span>{tc.autoSpeak}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowPinyin((prev) => !prev)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    showPinyin
                      ? 'border-stone-300 bg-white text-stone-800 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100'
                      : 'border-stone-200 bg-stone-100 text-stone-400 dark:border-stone-800 dark:bg-stone-900'
                  }`}
                >
                  {showPinyin ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  <span>{tc.pinyin}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowVi((prev) => !prev)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    showVi
                      ? 'border-stone-300 bg-white text-stone-800 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100'
                      : 'border-stone-200 bg-stone-100 text-stone-400 dark:border-stone-800 dark:bg-stone-900'
                  }`}
                >
                  {showVi ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  <span>{tc.translationToggle}</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200">
                  <ImagePlus className="h-3.5 w-3.5 text-[#7C2D50] dark:text-fuchsia-400" />
                  <span>{tc.attachImage}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAttachImage}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => handleResetChat(true)}
                  title={tc.newChatTitle}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{tc.newChat}</span>
                </button>
              </div>
            </div>

            {/* Attached Image Preview Banner */}
            {attachedImageUrl && (
              <div className="flex items-center justify-between gap-3 border-b border-[#7C2D50]/20 bg-[#7C2D50]/[0.05] px-5 py-2.5 dark:border-fuchsia-800/40 dark:bg-fuchsia-950/25">
                <div className="flex items-center gap-3">
                  <img
                    src={attachedImageUrl}
                    alt={tc.attachedImageAlt}
                    className="h-12 w-12 rounded-lg border border-stone-200 object-cover dark:border-stone-700"
                  />
                  <div className="text-xs">
                    <p className="font-bold text-[#6B2142] dark:text-fuchsia-200">
                      {tc.attachedImageTitle}
                    </p>
                    <p className="text-stone-500 dark:text-stone-400">
                      {tc.attachedImageDesc(persona.nameZh)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={clearAttachedImage}
                  className="rounded-lg p-1.5 text-stone-400 hover:bg-white hover:text-rose-600 dark:hover:bg-stone-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Undo Rollback / Delete Banner */}
            {undoSnapshot && undoSnapshot.threadId === persona.id && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50/90 px-5 py-2 text-xs text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-200">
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

            {/* Kafka Voice Prompt Banner */}
            {persona.id === 'kafka' && !settings.fishApiKey.trim() && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#7C2D50]/15 bg-[#7C2D50]/[0.04] px-5 py-2.5 text-xs text-[#6B2142] dark:border-fuchsia-900/40 dark:bg-fuchsia-950/25 dark:text-fuchsia-200">
                <span>
                  {tc.kafkaBannerPrefix} <strong>Microsoft Edge Neural</strong> {tc.kafkaBannerMid}{' '}
                  <code className="rounded bg-white/80 px-1 dark:bg-stone-800">s3-pro-free</code>
                  {tc.kafkaBannerSuffix}
                </span>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="rounded-lg bg-[#7C2D50] px-2.5 py-1 font-semibold text-white hover:bg-[#652340]"
                >
                  {tc.enableKafkaBtn}
                </button>
              </div>
            )}

            {ttsVoiceWarning && (
              <div className="flex items-start gap-2 border-b border-amber-200 bg-amber-50 px-5 py-2 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>{ttsVoiceWarning}</span>
              </div>
            )}

            {/* Chat Feed */}
            <div className="max-h-[430px] space-y-4 overflow-y-auto bg-[#FAF8F5]/75 p-4 sm:p-5 dark:bg-[#0E1117]/70">
              {turns.map((turn, idx) => {
                const isAi = turn.role === 'assistant';
                const isThisPlaying = isTtsSpeaking && ttsActiveText === turn.zh.trim();
                const isThisLoading = isTtsLoading && ttsActiveText === turn.zh.trim();
                const isExpanded = expandedTurnId === turn.id;
                const score = turn.evaluation?.overall_score;
                const canRollbackHere = isAi && idx < turns.length - 1;

                return (
                  <div
                    key={turn.id}
                    className={`flex flex-col gap-2 ${isAi ? 'items-start' : 'items-end'}`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl px-4 py-3.5 shadow-2xs ${
                        isAi
                          ? 'rounded-tl-sm border border-stone-200 bg-white text-stone-900 dark:border-stone-800 dark:bg-[#161B24] dark:text-stone-100'
                          : 'rounded-tr-sm border border-[#7C2D50]/25 bg-[#7C2D50]/[0.05] text-stone-900 dark:border-fuchsia-800/40 dark:bg-fuchsia-950/25 dark:text-stone-100'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-stone-400">
                            <span>{isAi ? persona.nameVi : tc.youLabel}</span>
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
                            highlightColorClass={
                              isAi
                                ? 'bg-[#7C2D50]/15 text-[#6B2142] dark:bg-fuchsia-500/25 dark:text-fuchsia-200'
                                : 'bg-[#C83E37]/15 text-[#9E2A25] dark:bg-rose-500/25 dark:text-rose-200'
                            }
                            onSpeakChar={(ch) => speakAsPersona(ch, 0.7, true)}
                          />

                          {showPinyin && turn.pinyin && (
                            <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                              {turn.pinyin}
                            </p>
                          )}
                          {showVi && turn.vi && (
                            <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                              {turn.vi}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-col gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              isThisPlaying
                                ? onStopTts()
                                : speakAsPersona(turn.zh, ttsRate, true)
                            }
                            aria-label={tc.listenMsgAria}
                            className={`rounded-lg border p-1.5 transition ${
                              isThisPlaying
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300'
                            }`}
                          >
                            {isThisLoading ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : isThisPlaying ? (
                              <Square className="h-3.5 w-3.5 fill-current" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                          {isAi && (
                            <button
                              type="button"
                              onClick={() => speakAsPersona(turn.zh, 0.7, true)}
                              title={tc.slowTitle}
                              className="rounded-md border border-stone-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-stone-500 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-400"
                            >
                              0.7x
                            </button>
                          )}
                        </div>
                      </div>

                      {!isAi && (
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200/70 pt-2 dark:border-stone-800">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleRedoTurn(turn)}
                              className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-stone-700 transition hover:border-[#7C2D50] hover:text-[#7C2D50] dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
                            >
                              <RefreshCw className="h-3 w-3" />
                              <span>{tc.redoBtn}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTurn(turn)}
                              className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-stone-500 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-400"
                            >
                              <Trash2 className="h-3 w-3" />
                              <span>{tc.deleteTurnBtn}</span>
                            </button>
                          </div>

                          {turn.evaluation && (
                            <button
                              type="button"
                              onClick={() => setExpandedTurnId(isExpanded ? null : turn.id)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C2D50] hover:underline dark:text-fuchsia-300"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              <span>{isExpanded ? tc.hideEval : tc.showEval}</span>
                              {isExpanded ? (
                                <ChevronUp className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      )}

                      {canRollbackHere && (
                        <div className="mt-2 border-t border-stone-100 pt-2 dark:border-stone-800">
                          <button
                            type="button"
                            onClick={() => handleRollbackToTurn(turn)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-500 transition hover:text-[#7C2D50] dark:text-stone-400 dark:hover:text-fuchsia-300"
                          >
                            <History className="h-3 w-3" />
                            <span>{tc.rollbackMemoryBtn}</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {!isAi && turn.evaluation && isExpanded && (
                      <div className="w-full max-w-[96%]">
                        <EvaluationResultCard
                          result={turn.evaluation}
                          referenceText={
                            turn.evaluation.grammar_feedback.corrected_zh || turn.zh
                          }
                          userAudioUrl={turn.audioUrl ?? null}
                          ttsRate={ttsRate}
                          uiLanguage={uiLanguage}
                          isTtsLoading={isTtsLoading}
                          isTtsSpeaking={isTtsSpeaking}
                          ttsActiveText={ttsActiveText}
                          ttsVoiceWarning={null}
                          onChangeTtsRate={onChangeTtsRate}
                          onSpeakText={(txt, r) => speakAsPersona(txt, r)}
                          onStopTts={onStopTts}
                          isSavedToNotebook={isNoteSaved(
                            turn.evaluation.grammar_feedback.corrected_zh || turn.zh
                          )}
                          onSaveToNotebook={() => handleSaveUserTurn(turn)}
                          hideAiReply
                        />
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>
          </section>

          {/* Recorder */}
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
            analyzingLabel={tc.analyzingBy(persona.nameVi)}
            onCancelRecording={recorder.cancelRecording}
            onToggleRecording={recorder.toggleRecording}
            onOpenSettings={onOpenSettings}
          />
        </div>

        {/* Right Panel: AI Long-Term Memory + Settings + Ice-breakers */}
        <aside className="min-w-0 space-y-4 lg:col-span-4">
          <div className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-stone-800 dark:bg-[#161B24]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Brain className="h-4 w-4 text-[#7C2D50] dark:text-fuchsia-400" />
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                  {tc.memoryTitle(persona.nameZh, memoryFacts.length)}
                </h3>
              </div>
              {memoryFacts.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleResetChat(false)}
                  title={tc.clearAllMemoryTitle}
                  className="text-[11px] font-semibold text-stone-400 hover:text-rose-600 dark:hover:text-rose-400"
                >
                  {tc.clearAllMemory}
                </button>
              )}
            </div>

            <p className="text-xs leading-relaxed text-stone-500 dark:text-stone-400">
              {tc.memoryDesc}
            </p>

            {memoryFacts.length === 0 ? (
              <p className="rounded-xl border border-dashed border-stone-200 bg-[#FAF8F5] px-3 py-2.5 text-xs italic text-stone-400 dark:border-stone-700 dark:bg-stone-900/60">
                {tc.memoryEmpty}
              </p>
            ) : (
              <ul className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
                {memoryFacts.map((fact, i) => (
                  <li
                    key={`${fact}-${i}`}
                    className="flex items-start justify-between gap-2 rounded-lg border border-[#7C2D50]/15 bg-[#7C2D50]/[0.05] px-2.5 py-1.5 text-xs text-stone-700 dark:border-fuchsia-800/40 dark:bg-fuchsia-950/30 dark:text-stone-200"
                  >
                    <span className="leading-snug">{fact}</span>
                    <button
                      type="button"
                      onClick={() => removeMemoryFact(persona.id, i)}
                      aria-label={tc.removeMemoryAria}
                      className="shrink-0 rounded p-0.5 text-stone-400 hover:bg-white hover:text-rose-600 dark:hover:bg-stone-800"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={handleAddMemoryFact} className="flex gap-1.5">
              <input
                type="text"
                value={manualFactInput}
                onChange={(e) => setManualFactInput(e.target.value)}
                placeholder={tc.addMemoryPlaceholder}
                className="min-w-0 flex-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs text-stone-800 outline-none focus:border-[#7C2D50] focus:bg-white dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
              />
              <button
                type="submit"
                aria-label={tc.addMemoryAria}
                className="inline-flex items-center justify-center rounded-lg bg-[#7C2D50] px-2.5 py-1.5 text-white transition hover:bg-[#652340]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>

          <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-stone-800 dark:bg-[#161B24]">
            <div className="flex items-center gap-2">
              <Headphones className="h-4 w-4 text-[#7C2D50] dark:text-fuchsia-400" />
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                {tc.settingsCardTitle}
              </h3>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-semibold text-stone-600 dark:text-stone-300">
                {tc.aiLevelLabel}
              </p>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-stone-100 p-1 dark:bg-stone-800">
                {difficultyOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDifficulty(opt.id)}
                    className={`rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${
                      difficulty === opt.id
                        ? 'bg-white text-[#7C2D50] shadow-2xs dark:bg-stone-700 dark:text-fuchsia-300'
                        : 'text-stone-600 hover:text-stone-900 dark:text-stone-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-semibold text-stone-600 dark:text-stone-300">
                {tc.strictnessLabel}
              </p>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-stone-100 p-1 dark:bg-stone-800">
                {(
                  [
                    { id: 'flow', label: t.strictness.flow },
                    { id: 'balanced', label: t.strictness.balanced },
                    { id: 'strict', label: t.strictness.strict },
                  ] as { id: CorrectionStrictness; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateSettings({ correctionStrictness: opt.id })}
                    className={`rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${
                      settings.correctionStrictness === opt.id
                        ? 'bg-white text-[#7C2D50] shadow-2xs dark:bg-stone-700 dark:text-fuchsia-300'
                        : 'text-stone-600 hover:text-stone-900 dark:text-stone-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-semibold text-stone-600 dark:text-stone-300">
                {tc.voiceSpeedLabel(persona.nameZh)}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {([0.7, 1.0] as TtsRate[]).map((speed) => (
                  <button
                    key={speed}
                    type="button"
                    onClick={() => onChangeTtsRate(speed)}
                    className={`rounded-xl border py-1.5 text-xs font-semibold transition ${
                      ttsRate === speed
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'border-stone-200 bg-stone-50 text-stone-600 hover:bg-white dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300'
                    }`}
                  >
                    {speed === 0.7 ? tc.speedSlow : tc.speedNormal}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-stone-100 pt-3 dark:border-stone-800">
              <button
                type="button"
                onClick={() => setShowIceBreakers((prev) => !prev)}
                className="flex w-full items-center justify-between text-xs font-bold text-stone-800 dark:text-stone-200"
              >
                <span>{tc.iceBreakersTitle(persona.nameZh)}</span>
                {showIceBreakers ? (
                  <ChevronUp className="h-4 w-4 text-stone-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-stone-400" />
                )}
              </button>

              {showIceBreakers && (
                <div className="mt-2.5 space-y-2">
                  {persona.iceBreakers.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-3 dark:border-stone-800 dark:bg-stone-800/50"
                    >
                      <p className="font-hanzi text-sm font-semibold text-stone-900 dark:text-stone-100">
                        {item.zh}
                      </p>
                      <p className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                        {item.pinyin}
                      </p>
                      <p className="mt-1 text-[11px] text-stone-700 dark:text-stone-300">
                        {item.vi}
                      </p>
                      <button
                        type="button"
                        onClick={() => speakAsPersona(item.zh, ttsRate, true)}
                        className="mt-2 inline-flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2 py-0.5 text-[11px] font-medium text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300"
                      >
                        <Volume2 className="h-3 w-3 text-[#7C2D50] dark:text-fuchsia-400" />
                        <span>{tc.listenSampleBtn}</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
