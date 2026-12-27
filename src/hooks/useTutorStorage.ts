import { useCallback, useRef, useState } from 'react';
import { EDGE_CHINESE_VOICES, KAFKA_FISH_REFERENCE_ID } from '../data/curriculum';
import { DEFAULT_GEMINI_MODEL, INVALID_LEGACY_MODELS } from '../services/geminiAudio';
import type {
  CorrectionStrictness,
  EdgeChineseVoice,
  FishAudioModel,
  ListeningStory,
  PracticeStats,
  ReviewNoteItem,
  RoleplayScenario,
  SavedVocabItem,
  ShadowingSentence,
  SrsMasteryLevel,
  ThemeMode,
  TtsProvider,
  TutorEvaluationResult,
  TutorSettings,
  UiLanguage,
} from '../types/tutor';

export const SETTINGS_STORAGE_KEY = 'ai_chinese_tutor_settings_v1';
export const REVIEW_NOTEBOOK_STORAGE_KEY = 'ai_chinese_tutor_review_notebook_v1';
export const CUSTOM_SCENARIOS_STORAGE_KEY = 'ai_chinese_tutor_custom_scenarios_v1';
export const MISSION_PROGRESS_STORAGE_KEY = 'ai_chinese_tutor_mission_progress_v1';
export const CUSTOM_SHADOWING_STORAGE_KEY = 'ai_chinese_tutor_custom_shadowing_v1';
export const CUSTOM_STORIES_STORAGE_KEY = 'ai_chinese_tutor_custom_stories_v1';
export const SAVED_VOCAB_STORAGE_KEY = 'ai_chinese_tutor_saved_vocab_v1';
export const PRACTICE_STATS_STORAGE_KEY = 'ai_chinese_tutor_practice_stats_v1';

const VALID_EDGE_VOICES = new Set<string>(EDGE_CHINESE_VOICES.map((v) => v.id));

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const DEFAULT_SETTINGS: TutorSettings = {
  apiKey: '',
  model: DEFAULT_GEMINI_MODEL,
  ttsRate: 1.0,
  ttsProvider: 'edge-neural',
  edgeVoice: 'zh-CN-XiaoxiaoNeural',
  fishApiKey: '',
  fishModel: 's3-pro-free',
  fishReferenceId: KAFKA_FISH_REFERENCE_ID,
  theme: 'light',
  uiLanguage: 'vi',
  correctionStrictness: 'balanced',
  yomitanShiftHover: true,
};

export function createDefaultStats(): PracticeStats {
  return {
    streakDays: 0,
    lastPracticeDate: null,
    todayCount: 0,
    todayDate: getLocalDateKey(),
    totalTurnsSpoken: 0,
    scoreSum: 0,
    scoreCount: 0,
    completedMissionsCount: 0,
    errorCounts: {
      tone: 0,
      initial: 0,
      final: 0,
      missing: 0,
    },
    tonePairStats: {},
  };
}

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore private mode / quota errors
  }
}

export function loadTutorSettings(): TutorSettings {
  const parsed = readJsonStorage<Partial<TutorSettings>>(SETTINGS_STORAGE_KEY, {});
  const ttsProvider: TtsProvider =
    parsed.ttsProvider === 'fish-audio' ? 'fish-audio' : 'edge-neural';
  const edgeVoice: EdgeChineseVoice =
    typeof parsed.edgeVoice === 'string' && VALID_EDGE_VOICES.has(parsed.edgeVoice)
      ? (parsed.edgeVoice as EdgeChineseVoice)
      : DEFAULT_SETTINGS.edgeVoice;
  const fishModel: FishAudioModel = parsed.fishModel === 's3-pro' ? 's3-pro' : 's3-pro-free';
  const theme: ThemeMode = parsed.theme === 'dark' ? 'dark' : 'light';
  const uiLanguage: UiLanguage = parsed.uiLanguage === 'en' ? 'en' : 'vi';
  const correctionStrictness: CorrectionStrictness =
    parsed.correctionStrictness === 'flow' || parsed.correctionStrictness === 'strict'
      ? parsed.correctionStrictness
      : 'balanced';

  const rawModel = typeof parsed.model === 'string' ? parsed.model.trim() : '';
  const sanitizedModel =
    rawModel && !INVALID_LEGACY_MODELS.has(rawModel.toLowerCase())
      ? rawModel
      : DEFAULT_GEMINI_MODEL;

  return {
    apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
    model: sanitizedModel,
    ttsRate: parsed.ttsRate === 0.7 ? 0.7 : 1.0,
    ttsProvider,
    edgeVoice,
    fishApiKey: typeof parsed.fishApiKey === 'string' ? parsed.fishApiKey : '',
    fishModel,
    fishReferenceId:
      typeof parsed.fishReferenceId === 'string' && parsed.fishReferenceId.trim()
        ? parsed.fishReferenceId.trim()
        : KAFKA_FISH_REFERENCE_ID,
    theme,
    uiLanguage,
    correctionStrictness,
    yomitanShiftHover: parsed.yomitanShiftHover !== false,
  };
}

export function saveTutorSettings(settings: TutorSettings): void {
  writeJsonStorage(SETTINGS_STORAGE_KEY, settings);
}

export function loadReviewNotes(): ReviewNoteItem[] {
  const parsed = readJsonStorage<unknown>(REVIEW_NOTEBOOK_STORAGE_KEY, []);
  return Array.isArray(parsed) ? (parsed as ReviewNoteItem[]) : [];
}

export function persistReviewNotes(notes: ReviewNoteItem[]): void {
  writeJsonStorage(REVIEW_NOTEBOOK_STORAGE_KEY, notes);
}

export function applySrsReviewToNote(
  note: ReviewNoteItem,
  newScore: number,
  nowIso = new Date().toISOString()
): ReviewNoteItem {
  const nextCount = (note.reviewCount ?? 0) + 1;
  let masteryLevel: SrsMasteryLevel = 'learning';
  if (newScore >= 85 && nextCount >= 2) {
    masteryLevel = 'mastered';
  } else if (newScore < 60) {
    masteryLevel = 'new';
  }

  return {
    ...note,
    overallScore: newScore,
    reviewCount: nextCount,
    lastReviewedAt: nowIso,
    masteryLevel,
  };
}

export function applyPracticeToStats(
  prev: PracticeStats,
  evaluation: TutorEvaluationResult,
  newlyCompletedMissions = 0,
  now = new Date()
): PracticeStats {
  const today = getLocalDateKey(now);
  const yesterdayDate = new Date(now);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = getLocalDateKey(yesterdayDate);

  let streakDays = prev.streakDays;
  if (prev.lastPracticeDate === today) {
    streakDays = Math.max(1, prev.streakDays);
  } else if (prev.lastPracticeDate === yesterday) {
    streakDays = prev.streakDays + 1;
  } else {
    streakDays = 1;
  }

  const todayCount = prev.todayDate === today ? prev.todayCount + 1 : 1;
  const errorCounts = { ...prev.errorCounts };
  for (const tok of evaluation.tokens) {
    if (!tok.is_correct) {
      if (tok.error_type === 'tone') errorCounts.tone += 1;
      else if (tok.error_type === 'initial') errorCounts.initial += 1;
      else if (tok.error_type === 'final') errorCounts.final += 1;
      else if (tok.error_type === 'missing') errorCounts.missing += 1;
    }
  }

  return {
    ...prev,
    streakDays,
    lastPracticeDate: today,
    todayDate: today,
    todayCount,
    totalTurnsSpoken: prev.totalTurnsSpoken + 1,
    scoreSum: prev.scoreSum + evaluation.overall_score,
    scoreCount: prev.scoreCount + 1,
    completedMissionsCount: prev.completedMissionsCount + Math.max(0, newlyCompletedMissions),
    errorCounts,
  };
}

export function useTutorStorage() {
  const [settings, setSettingsState] = useState<TutorSettings>(() => loadTutorSettings());
  const [reviewNotes, setReviewNotesState] = useState<ReviewNoteItem[]>(() => loadReviewNotes());
  const [customScenarios, setCustomScenariosState] = useState<RoleplayScenario[]>(() => {
    const raw = readJsonStorage<unknown>(CUSTOM_SCENARIOS_STORAGE_KEY, []);
    return Array.isArray(raw) ? (raw as RoleplayScenario[]) : [];
  });
  const [completedMissionsByScenario, setCompletedMissionsState] = useState<
    Record<string, number[]>
  >(() => readJsonStorage<Record<string, number[]>>(MISSION_PROGRESS_STORAGE_KEY, {}));
  const completedMissionsRef = useRef(completedMissionsByScenario);
  completedMissionsRef.current = completedMissionsByScenario;
  const [customShadowingSentences, setCustomShadowingState] = useState<ShadowingSentence[]>(() => {
    const raw = readJsonStorage<unknown>(CUSTOM_SHADOWING_STORAGE_KEY, []);
    return Array.isArray(raw) ? (raw as ShadowingSentence[]) : [];
  });
  const [customListeningStories, setCustomStoriesState] = useState<ListeningStory[]>(() => {
    const raw = readJsonStorage<unknown>(CUSTOM_STORIES_STORAGE_KEY, []);
    return Array.isArray(raw) ? (raw as ListeningStory[]) : [];
  });
  const [savedVocab, setSavedVocabState] = useState<SavedVocabItem[]>(() => {
    const raw = readJsonStorage<unknown>(SAVED_VOCAB_STORAGE_KEY, []);
    return Array.isArray(raw) ? (raw as SavedVocabItem[]) : [];
  });
  const [practiceStats, setPracticeStatsState] = useState<PracticeStats>(() => {
    const saved = readJsonStorage<Partial<PracticeStats>>(PRACTICE_STATS_STORAGE_KEY, {});
    const base = createDefaultStats();
    return {
      ...base,
      ...saved,
      errorCounts: {
        ...base.errorCounts,
        ...(saved.errorCounts ?? {}),
      },
      tonePairStats: saved.tonePairStats ?? {},
    };
  });

  const updateSettings = useCallback((next: Partial<TutorSettings>) => {
    setSettingsState((prev) => {
      const merged: TutorSettings = {
        ...prev,
        ...next,
        model: (next.model ?? prev.model).trim() || DEFAULT_GEMINI_MODEL,
        fishReferenceId:
          (next.fishReferenceId ?? prev.fishReferenceId).trim() || KAFKA_FISH_REFERENCE_ID,
      };
      saveTutorSettings(merged);
      return merged;
    });
  }, []);

  const addReviewNote = useCallback((note: Omit<ReviewNoteItem, 'id' | 'savedAt'>) => {
    const normalizedHanzi = note.hanzi.trim();
    if (!normalizedHanzi) return;

    setReviewNotesState((prev) => {
      const existing = prev.find((item) => item.hanzi === normalizedHanzi);
      const filtered = prev.filter((item) => item.hanzi !== normalizedHanzi);
      const created: ReviewNoteItem = {
        ...note,
        hanzi: normalizedHanzi,
        id: existing?.id ?? `note-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        savedAt: existing?.savedAt ?? new Date().toISOString(),
        reviewCount: existing?.reviewCount ?? 0,
        lastReviewedAt: new Date().toISOString(),
        masteryLevel: existing?.masteryLevel ?? 'new',
      };
      const updated = [created, ...filtered].slice(0, 120);
      persistReviewNotes(updated);
      return updated;
    });
  }, []);

  const markNoteReviewed = useCallback((hanzi: string, newScore: number) => {
    const clean = hanzi.trim();
    if (!clean) return;
    setReviewNotesState((prev) => {
      const hasMatch = prev.some((item) => item.hanzi === clean);
      if (!hasMatch) return prev;
      const updated = prev.map((item) =>
        item.hanzi === clean ? applySrsReviewToNote(item, newScore) : item
      );
      persistReviewNotes(updated);
      return updated;
    });
  }, []);

  const removeReviewNote = useCallback((id: string) => {
    setReviewNotesState((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      persistReviewNotes(updated);
      return updated;
    });
  }, []);

  const clearReviewNotes = useCallback(() => {
    setReviewNotesState([]);
    persistReviewNotes([]);
  }, []);

  const isNoteSaved = useCallback(
    (hanzi: string) => reviewNotes.some((item) => item.hanzi === hanzi.trim()),
    [reviewNotes]
  );

  // Custom AI Roleplay Scenarios
  const addCustomScenario = useCallback((scenario: RoleplayScenario) => {
    setCustomScenariosState((prev) => {
      const updated = [scenario, ...prev].slice(0, 40);
      writeJsonStorage(CUSTOM_SCENARIOS_STORAGE_KEY, updated);
      return updated;
    });
  }, []);

  const removeCustomScenario = useCallback((id: string) => {
    setCustomScenariosState((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      writeJsonStorage(CUSTOM_SCENARIOS_STORAGE_KEY, updated);
      return updated;
    });
  }, []);

  const markMissionsCompleted = useCallback((scenarioId: string, indices: number[]): number => {
    if (indices.length === 0) return 0;
    const prev = completedMissionsRef.current;
    const existing = new Set(prev[scenarioId] ?? []);
    const beforeSize = existing.size;
    for (const idx of indices) {
      if (Number.isInteger(idx) && idx >= 0) {
        existing.add(idx);
      }
    }
    const newlyAddedCount = existing.size - beforeSize;
    if (newlyAddedCount === 0) return 0;

    const next = {
      ...prev,
      [scenarioId]: Array.from(existing).sort((a, b) => a - b),
    };
    completedMissionsRef.current = next;
    writeJsonStorage(MISSION_PROGRESS_STORAGE_KEY, next);
    setCompletedMissionsState(next);
    return newlyAddedCount;
  }, []);

  const resetScenarioMissions = useCallback((scenarioId: string) => {
    const prev = completedMissionsRef.current;
    if (!prev[scenarioId]) return;
    const next = { ...prev, [scenarioId]: [] };
    completedMissionsRef.current = next;
    writeJsonStorage(MISSION_PROGRESS_STORAGE_KEY, next);
    setCompletedMissionsState(next);
  }, []);

  // Custom AI Shadowing & Listening
  const addCustomShadowingSentences = useCallback((items: ShadowingSentence[]) => {
    if (items.length === 0) return;
    setCustomShadowingState((prev) => {
      const updated = [...items, ...prev].slice(0, 60);
      writeJsonStorage(CUSTOM_SHADOWING_STORAGE_KEY, updated);
      return updated;
    });
  }, []);

  const removeCustomShadowingSentence = useCallback((id: string) => {
    setCustomShadowingState((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      writeJsonStorage(CUSTOM_SHADOWING_STORAGE_KEY, updated);
      return updated;
    });
  }, []);

  const addCustomListeningStory = useCallback((story: ListeningStory) => {
    setCustomStoriesState((prev) => {
      const updated = [story, ...prev].slice(0, 25);
      writeJsonStorage(CUSTOM_STORIES_STORAGE_KEY, updated);
      return updated;
    });
  }, []);

  const removeCustomListeningStory = useCallback((id: string) => {
    setCustomStoriesState((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      writeJsonStorage(CUSTOM_STORIES_STORAGE_KEY, updated);
      return updated;
    });
  }, []);

  // Saved CC-CEDICT Vocabulary (from Yomitan popup)
  const saveVocabItem = useCallback((item: Omit<SavedVocabItem, 'id' | 'savedAt'>) => {
    const clean = item.simplified.trim();
    if (!clean) return;
    setSavedVocabState((prev) => {
      const filtered = prev.filter((v) => v.simplified !== clean);
      const created: SavedVocabItem = {
        ...item,
        simplified: clean,
        id: `vocab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        savedAt: new Date().toISOString(),
      };
      const updated = [created, ...filtered].slice(0, 300);
      writeJsonStorage(SAVED_VOCAB_STORAGE_KEY, updated);
      return updated;
    });
  }, []);

  const removeVocabItem = useCallback((id: string) => {
    setSavedVocabState((prev) => {
      const updated = prev.filter((v) => v.id !== id);
      writeJsonStorage(SAVED_VOCAB_STORAGE_KEY, updated);
      return updated;
    });
  }, []);

  const isVocabSaved = useCallback(
    (simplified: string) => savedVocab.some((v) => v.simplified === simplified.trim()),
    [savedVocab]
  );

  // Fluency & Error Stats + Tone-Pair Heatmap
  const recordPracticeSession = useCallback(
    (evaluation: TutorEvaluationResult, newlyCompletedMissions = 0) => {
      setPracticeStatsState((prev) => {
        const next = applyPracticeToStats(prev, evaluation, newlyCompletedMissions);
        writeJsonStorage(PRACTICE_STATS_STORAGE_KEY, next);
        return next;
      });
    },
    []
  );

  const recordTonePairAttempt = useCallback((pairKey: string, isCorrect: boolean) => {
    setPracticeStatsState((prev) => {
      const cur = prev.tonePairStats[pairKey] ?? { correct: 0, total: 0 };
      const next: PracticeStats = {
        ...prev,
        tonePairStats: {
          ...prev.tonePairStats,
          [pairKey]: {
            correct: cur.correct + (isCorrect ? 1 : 0),
            total: cur.total + 1,
          },
        },
      };
      writeJsonStorage(PRACTICE_STATS_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const resetPracticeStats = useCallback(() => {
    const fresh = createDefaultStats();
    setPracticeStatsState(fresh);
    writeJsonStorage(PRACTICE_STATS_STORAGE_KEY, fresh);
  }, []);

  return {
    settings,
    updateSettings,
    reviewNotes,
    addReviewNote,
    markNoteReviewed,
    removeReviewNote,
    clearReviewNotes,
    isNoteSaved,
    customScenarios,
    addCustomScenario,
    removeCustomScenario,
    completedMissionsByScenario,
    markMissionsCompleted,
    resetScenarioMissions,
    customShadowingSentences,
    addCustomShadowingSentences,
    removeCustomShadowingSentence,
    customListeningStories,
    addCustomListeningStory,
    removeCustomListeningStory,
    savedVocab,
    saveVocabItem,
    removeVocabItem,
    isVocabSaved,
    practiceStats,
    recordPracticeSession,
    recordTonePairAttempt,
    resetPracticeStats,
  };
}
