export type TokenErrorType = 'none' | 'tone' | 'initial' | 'final' | 'missing';

export interface PronunciationToken {
  hanzi: string;
  expected_pinyin: string;
  heard_pinyin: string;
  is_correct: boolean;
  error_type: TokenErrorType;
  tip_vi: string;
}

export interface GrammarFeedback {
  has_error: boolean;
  corrected_zh: string;
  corrected_pinyin: string;
  native_zh: string;
  native_pinyin: string;
  explanation_vi: string;
}

export interface AiReply {
  zh: string;
  pinyin: string;
  vi: string;
}

export interface TutorEvaluationResult {
  overall_score: number;
  tokens: PronunciationToken[];
  grammar_feedback: GrammarFeedback;
  ai_reply: AiReply;
  new_memory_facts?: string[];
  completed_mission_indices?: number[];
}

export type PracticeMode = 'shadowing' | 'listening' | 'roleplay' | 'companion' | 'notebook';

export type HskLevel = 1 | 2 | 3;

export type TtsRate = 0.7 | 1.0;

export type TtsProvider = 'edge-neural' | 'fish-audio';

export type FishAudioModel = 's3-pro-free' | 's3-pro';

export type EdgeChineseVoice =
  | 'zh-CN-XiaoxiaoNeural'
  | 'zh-CN-YunxiNeural'
  | 'zh-CN-XiaoyiNeural'
  | 'zh-CN-YunjianNeural'
  | 'zh-TW-HsiaoChenNeural';

export type CompanionDifficulty = 'hsk1-2' | 'hsk3' | 'native';

export type CorrectionStrictness = 'flow' | 'balanced' | 'strict';

export type ThemeMode = 'light' | 'dark';

export type UiLanguage = 'vi' | 'en';

export type RoleplayCategory = 'daily' | 'travel' | 'work' | 'social' | 'custom';

export type RoleplayLevel = 'HSK 1-2' | 'HSK 3' | 'HSK 4+';

export interface ShadowingSentence {
  id: string;
  level: HskLevel;
  hanzi: string;
  pinyin: string;
  vi: string;
  focusTag: string;
  phoneticNoteVi: string;
  isCustom?: boolean;
}

export interface RoleplayHint {
  zh: string;
  pinyin: string;
  vi: string;
}

export interface RoleplayVocabItem {
  zh: string;
  pinyin: string;
  vi: string;
}

export interface RoleplayGrammarNote {
  pattern: string;
  pinyin: string;
  explanationVi: string;
  exampleZh: string;
  examplePinyin: string;
  exampleVi: string;
}

export interface RoleplayScenario {
  id: string;
  category: RoleplayCategory;
  level: RoleplayLevel;
  titleVi: string;
  titleZh: string;
  subtitleVi: string;
  sceneDescriptionVi: string;
  aiRoleVi: string;
  aiRoleZh: string;
  userRoleVi: string;
  userGoalVi: string;
  preferredEdgeVoice: EdgeChineseVoice;
  missions: string[];
  keyVocab: RoleplayVocabItem[];
  grammarNotes: RoleplayGrammarNote[];
  openingMessage: AiReply;
  starterHints: RoleplayHint[];
  isCustom?: boolean;
  createdAt?: string;
}

export interface CompanionPersona {
  id: 'kafka' | 'xiaomei' | 'aming' | 'linlaoshi';
  nameVi: string;
  nameZh: string;
  avatarChar: string;
  accentColor: string;
  taglineVi: string;
  personalityPrompt: string;
  preferredEdgeVoice: EdgeChineseVoice;
  fishReferenceId?: string;
  openingMessage: AiReply;
  iceBreakers: RoleplayHint[];
}

export interface RoleplayHistoryItem {
  role: 'user' | 'assistant';
  zh: string;
  pinyin?: string;
}

export interface RoleplayTurn {
  id: string;
  role: 'user' | 'assistant';
  zh: string;
  pinyin: string;
  vi?: string;
  timestamp: number;
  audioUrl?: string;
  evaluation?: TutorEvaluationResult;
  memorySnapshot?: string[];
  imagePreviewUrl?: string;
}

export interface ConversationThreadState {
  turns: RoleplayTurn[];
  memoryFacts: string[];
  updatedAt: number;
}

export type SrsMasteryLevel = 'new' | 'learning' | 'mastered';

export interface ReviewNoteItem {
  id: string;
  hanzi: string;
  pinyin: string;
  vi: string;
  overallScore: number;
  errorTokens: PronunciationToken[];
  savedAt: string;
  sourceMode: 'shadowing' | 'roleplay' | 'companion' | 'listening';
  reviewCount?: number;
  lastReviewedAt?: string;
  masteryLevel?: SrsMasteryLevel;
}

export interface SavedVocabItem {
  id: string;
  simplified: string;
  traditional: string;
  pinyinDisplay: string;
  tones: number[];
  definitionsEn: string[];
  meaningVi?: string;
  classifiers: string[];
  exampleContext?: string;
  savedAt: string;
}

export interface TonePairDrillItem {
  id: string;
  hanzi: string;
  pinyin: string;
  vi: string;
  tones: [1 | 2 | 3 | 4, 1 | 2 | 3 | 4 | 5];
  pairKey: string;
  sandhiNoteVi?: string;
}

export interface ListeningStoryLine {
  speaker?: string;
  zh: string;
  pinyin: string;
  vi: string;
}

export interface ListeningQuestion {
  questionVi: string;
  optionsVi: string[];
  correctIndex: number;
  explanationVi: string;
}

export interface ListeningStory {
  id: string;
  level: HskLevel;
  titleVi: string;
  titleZh: string;
  topicTag: string;
  lines: ListeningStoryLine[];
  questions: ListeningQuestion[];
  isCustom?: boolean;
}

export interface GrammarQaExample {
  zh: string;
  pinyin: string;
  vi: string;
}

export interface GrammarQaResponse {
  titleVi: string;
  summaryVi: string;
  formula: string;
  commonMistakeVi: string;
  examples: GrammarQaExample[];
}

export interface WordViExplanation {
  meaningVi: string;
  nuanceVi: string;
  exampleZh: string;
  examplePinyin: string;
  exampleVi: string;
}

export interface TonePairStatEntry {
  correct: number;
  total: number;
}

export interface PracticeStats {
  streakDays: number;
  lastPracticeDate: string | null;
  todayCount: number;
  todayDate: string;
  totalTurnsSpoken: number;
  scoreSum: number;
  scoreCount: number;
  completedMissionsCount: number;
  errorCounts: {
    tone: number;
    initial: number;
    final: number;
    missing: number;
  };
  tonePairStats: Record<string, TonePairStatEntry>;
}

export interface TutorSettings {
  apiKey: string;
  model: string;
  ttsRate: TtsRate;
  ttsProvider: TtsProvider;
  edgeVoice: EdgeChineseVoice;
  fishApiKey: string;
  fishModel: FishAudioModel;
  fishReferenceId: string;
  theme: ThemeMode;
  uiLanguage: UiLanguage;
  correctionStrictness: CorrectionStrictness;
  yomitanShiftHover: boolean;
}

export interface CedictEntry {
  traditional: string;
  simplified: string;
  pinyinRaw: string;
  pinyinDisplay: string;
  tones: number[];
  definitions: string[];
  classifiers: string[];
}

export interface CedictLookupMatch {
  term: string;
  matchLength: number;
  entries: CedictEntry[];
}

export interface CedictLookupResult {
  queryText: string;
  offset: number;
  matchedTerm: string;
  matches: CedictLookupMatch[];
  dictionaryLoaded: boolean;
  entryCount: number;
}

export interface DesktopTtsRequest {
  text: string;
  provider?: TtsProvider;
  edgeVoice?: string;
  rate?: number;
  fishApiKey?: string;
  fishReferenceId?: string;
  fishModel?: FishAudioModel;
}

export interface DesktopTtsResponse {
  dataUrl: string;
  providerUsed: TtsProvider;
  voiceUsed: string;
  cached: boolean;
  fallbackNotice?: string;
}

export interface HanziStrokeData {
  strokes: string[];
  medians: number[][][];
  radStrokes?: number[];
}

export type AppUpdateStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'not-available'
  | 'downloading'
  | 'downloaded'
  | 'unsupported'
  | 'error';

export interface AppUpdateState {
  status: AppUpdateStatus;
  currentVersion: string;
  availableVersion?: string;
  progressPercent?: number;
  releaseUrl: string;
  message?: string;
}

declare global {
  interface Window {
    desktopRuntime?: {
      isDesktopApp: boolean;
      platform: string;
      synthesizeTts?: (request: DesktopTtsRequest) => Promise<DesktopTtsResponse>;
      lookupCedict?: (text: string, offset: number) => Promise<CedictLookupResult>;
      searchCedict?: (query: string, limit?: number) => Promise<CedictEntry[]>;
      getStrokeData?: (char: string) => Promise<HanziStrokeData | null>;
      getUpdateState?: () => Promise<AppUpdateState>;
      checkForUpdates?: () => Promise<AppUpdateState>;
      downloadUpdate?: () => Promise<AppUpdateState>;
      installUpdate?: () => Promise<void>;
      onUpdateStatus?: (callback: (state: AppUpdateState) => void) => () => void;
    };
  }
}
