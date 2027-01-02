import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { EDGE_CHINESE_VOICES, KAFKA_FISH_REFERENCE_ID } from '../data/curriculum';
import { localizeEdgeVoice } from '../i18n/contentEn';
import { getT } from '../i18n/translations';
import { DEFAULT_GEMINI_MODEL } from '../services/geminiAudio';
import { APP_VERSION, isAndroidNativeApp } from '../services/platformRuntime';
import type {
  AppUpdateState,
  CorrectionStrictness,
  EdgeChineseVoice,
  FishAudioModel,
  TtsProvider,
  TutorSettings,
  UiLanguage,
} from '../types/tutor';

interface SettingsModalProps {
  isOpen: boolean;
  settings: TutorSettings;
  hasDesktopNeuralTts: boolean;
  isTestingVoice: boolean;
  updateState?: AppUpdateState | null;
  onCheckForUpdates?: () => void;
  onDownloadUpdate?: () => void;
  onInstallUpdate?: () => void;
  onTestVoice: (draft: Partial<TutorSettings>) => void;
  onSave: (next: Partial<TutorSettings>) => void;
  onClose: () => void;
}

export function SettingsModal({
  isOpen,
  settings,
  hasDesktopNeuralTts,
  isTestingVoice,
  updateState,
  onCheckForUpdates,
  onDownloadUpdate,
  onInstallUpdate,
  onTestVoice,
  onSave,
  onClose,
}: SettingsModalProps) {
  const [apiKey, setApiKey] = useState(settings.apiKey);
  const [model, setModel] = useState(settings.model);
  const [showKey, setShowKey] = useState(false);

  const [uiLanguage, setUiLanguage] = useState<UiLanguage>(settings.uiLanguage);
  const [ttsProvider, setTtsProvider] = useState<TtsProvider>(settings.ttsProvider);
  const [edgeVoice, setEdgeVoice] = useState<EdgeChineseVoice>(settings.edgeVoice);
  const [fishApiKey, setFishApiKey] = useState(settings.fishApiKey);
  const [showFishKey, setShowFishKey] = useState(false);
  const [fishModel, setFishModel] = useState<FishAudioModel>(settings.fishModel);
  const [fishReferenceId, setFishReferenceId] = useState(settings.fishReferenceId);
  const [correctionStrictness, setCorrectionStrictness] = useState<CorrectionStrictness>(
    settings.correctionStrictness
  );
  const [yomitanShiftHover, setYomitanShiftHover] = useState(settings.yomitanShiftHover);

  const t = getT(uiLanguage);
  const ts = t.settings;

  const modelPresets = [
    { id: 'gemini-4-hydrogen', label: `gemini-4-hydrogen (${ts.recommendedBadge})` },
    { id: 'gemini-3.8-flash', label: `gemini-3.8-flash (${ts.freeTierBadge})` },
    { id: 'gemini-4-neon', label: `gemini-4-neon (${ts.paidBadge})` },
    { id: 'gemini-4-carbon', label: `gemini-4-carbon (${ts.paidBadge})` },
  ];

  useEffect(() => {
    if (isOpen) {
      setApiKey(settings.apiKey);
      setModel(settings.model);
      setUiLanguage(settings.uiLanguage);
      setTtsProvider(settings.ttsProvider);
      setEdgeVoice(settings.edgeVoice);
      setFishApiKey(settings.fishApiKey);
      setFishModel(settings.fishModel);
      setFishReferenceId(settings.fishReferenceId || KAFKA_FISH_REFERENCE_ID);
      setCorrectionStrictness(settings.correctionStrictness);
      setYomitanShiftHover(settings.yomitanShiftHover);
    }
  }, [isOpen, settings]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const buildDraftSettings = (): Partial<TutorSettings> => ({
    apiKey: apiKey.trim(),
    model: model.trim() || DEFAULT_GEMINI_MODEL,
    uiLanguage,
    ttsProvider,
    edgeVoice,
    fishApiKey: fishApiKey.trim(),
    fishModel,
    fishReferenceId: fishReferenceId.trim() || KAFKA_FISH_REFERENCE_ID,
    correctionStrictness,
    yomitanShiftHover,
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSave(buildDraftSettings());
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-stone-200 bg-white p-4 pb-safe shadow-2xl animate-fade-in sm:rounded-2xl sm:p-6 dark:border-stone-700 dark:bg-[#161B24]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-stone-100 pb-4 dark:border-stone-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C83E37]/10 text-[#C83E37]">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="settings-modal-title"
                className="text-lg font-bold text-stone-900 dark:text-stone-100"
              >
                {ts.title}
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">{ts.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={ts.closeAria}
            className="rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Section 0: Interface & AI Feedback Language (Vietnamese / English) */}
          <div className="space-y-2.5 rounded-2xl border border-stone-200 bg-[#FAF8F5] p-4 dark:border-stone-800 dark:bg-stone-800/40">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-[#C83E37]" />
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                {ts.languageSectionTitle}
              </h3>
            </div>
            <p className="text-[11px] text-stone-500 dark:text-stone-400">
              {ts.languageSectionDesc}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setUiLanguage('vi')}
                className={`rounded-xl border p-3 text-left transition ${
                  uiLanguage === 'vi'
                    ? 'border-[#C83E37] bg-white ring-2 ring-[#C83E37]/20 dark:bg-[#161B24]'
                    : 'border-stone-200 bg-white/70 hover:bg-white dark:border-stone-700 dark:bg-stone-900/60'
                }`}
              >
                <p className="text-xs font-bold text-stone-900 dark:text-stone-100">
                  🇻🇳 {ts.langVi}
                </p>
                <p className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                  {ts.langViSub}
                </p>
              </button>
              <button
                type="button"
                onClick={() => setUiLanguage('en')}
                className={`rounded-xl border p-3 text-left transition ${
                  uiLanguage === 'en'
                    ? 'border-[#C83E37] bg-white ring-2 ring-[#C83E37]/20 dark:bg-[#161B24]'
                    : 'border-stone-200 bg-white/70 hover:bg-white dark:border-stone-700 dark:bg-stone-900/60'
                }`}
              >
                <p className="text-xs font-bold text-stone-900 dark:text-stone-100">
                  🇬🇧 {ts.langEn}
                </p>
                <p className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                  {ts.langEnSub}
                </p>
              </button>
            </div>
          </div>

          {/* Section 1: Gemini API Key & Model */}
          <div className="space-y-4">
            <div>
              <label
                htmlFor="gemini-api-key-input"
                className="mb-1.5 block text-sm font-semibold text-stone-800 dark:text-stone-200"
              >
                {ts.geminiKeyLabel}
              </label>
              <div className="relative">
                <input
                  id="gemini-api-key-input"
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  autoComplete="off"
                  className="w-full rounded-xl border border-stone-300 bg-stone-50/70 py-2.5 pl-3.5 pr-11 text-sm text-stone-900 outline-none transition focus:border-[#C83E37] focus:bg-white focus:ring-2 focus:ring-[#C83E37]/15 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  aria-label={showKey ? ts.hideKey : ts.showKey}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-stone-400 hover:bg-stone-200/60 hover:text-stone-700 dark:hover:bg-stone-800"
                >
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">
                {ts.getKeyPrefix}{' '}
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-[#C83E37] underline underline-offset-2 hover:text-[#a8312b] dark:text-rose-400"
                >
                  Google AI Studio
                </a>
                .
              </p>
            </div>

            <div>
              <label
                htmlFor="gemini-model-input"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-stone-800 dark:text-stone-200"
              >
                <Sparkles className="h-4 w-4 text-[#C83E37]" />
                <span>{ts.modelLabel}</span>
              </label>
              <input
                id="gemini-model-input"
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder={DEFAULT_GEMINI_MODEL}
                className="w-full rounded-xl border border-stone-300 bg-stone-50/70 px-3.5 py-2.5 font-mono text-sm text-stone-900 outline-none transition focus:border-[#C83E37] focus:bg-white focus:ring-2 focus:ring-[#C83E37]/15 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {modelPresets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setModel(preset.id)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      model === preset.id
                        ? 'border-[#C83E37] bg-[#C83E37]/12 text-[#C83E37] dark:text-rose-300'
                        : 'border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-stone-500 dark:text-stone-400">
                {ts.modelHint}
              </p>
            </div>
          </div>

          {/* Section 2: Chinese Voice / TTS Engine (Edge Neural + Fish Audio Kafka) */}
          <div className="space-y-3.5 rounded-2xl border border-stone-200 bg-[#FAF8F5] p-4 dark:border-stone-800 dark:bg-stone-800/40">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Volume2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                  {ts.ttsTitle}
                </h3>
              </div>

              <button
                type="button"
                disabled={isTestingVoice}
                onClick={() => onTestVoice(buildDraftSettings())}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-800 dark:bg-stone-900 dark:text-emerald-300"
              >
                {isTestingVoice ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" />
                )}
                <span>{ts.testVoice}</span>
              </button>
            </div>

            {!hasDesktopNeuralTts && (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
                {ts.webBrowserNotice}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTtsProvider('edge-neural')}
                className={`rounded-xl border p-3 text-left transition ${
                  ttsProvider === 'edge-neural'
                    ? 'border-emerald-600 bg-white ring-2 ring-emerald-500/20 dark:bg-[#161B24]'
                    : 'border-stone-200 bg-white/60 hover:bg-white dark:border-stone-700 dark:bg-stone-900/60'
                }`}
              >
                <p className="text-xs font-bold text-stone-900 dark:text-stone-100">
                  {ts.edgeTitle}
                </p>
                <p className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                  {ts.edgeSub}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setTtsProvider('fish-audio')}
                className={`rounded-xl border p-3 text-left transition ${
                  ttsProvider === 'fish-audio'
                    ? 'border-[#7C2D50] bg-white ring-2 ring-[#7C2D50]/20 dark:bg-[#161B24]'
                    : 'border-stone-200 bg-white/60 hover:bg-white dark:border-stone-700 dark:bg-stone-900/60'
                }`}
              >
                <p className="text-xs font-bold text-stone-900 dark:text-stone-100">
                  {ts.fishTitle}
                </p>
                <p className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                  {ts.fishSub}
                </p>
              </button>
            </div>

            {/* Edge Voice Selector */}
            <div>
              <label
                htmlFor="edge-voice-select"
                className="mb-1 block text-xs font-semibold text-stone-700 dark:text-stone-300"
              >
                {ttsProvider === 'edge-neural' ? ts.edgeVoicePrimary : ts.edgeVoiceFallback}
              </label>
              <select
                id="edge-voice-select"
                value={edgeVoice}
                onChange={(e) => setEdgeVoice(e.target.value as EdgeChineseVoice)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-[#C83E37] dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
              >
                {EDGE_CHINESE_VOICES.map((voice) => {
                  const loc = localizeEdgeVoice(voice, uiLanguage);
                  return (
                    <option key={loc.id} value={loc.id}>
                      {loc.label}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Fish Audio Config */}
            {ttsProvider === 'fish-audio' && (
              <div className="space-y-3 rounded-xl border border-[#7C2D50]/25 bg-white p-3.5 dark:bg-stone-900">
                <div>
                  <label
                    htmlFor="fish-api-key-input"
                    className="mb-1 block text-xs font-semibold text-stone-800 dark:text-stone-200"
                  >
                    {ts.fishKeyLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="fish-api-key-input"
                      type={showFishKey ? 'text' : 'password'}
                      value={fishApiKey}
                      onChange={(e) => setFishApiKey(e.target.value)}
                      placeholder={ts.fishKeyPlaceholder}
                      autoComplete="off"
                      className="w-full rounded-lg border border-stone-300 bg-stone-50/70 py-2 pl-3 pr-10 text-xs text-stone-900 outline-none focus:border-[#7C2D50] focus:bg-white dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowFishKey((prev) => !prev)}
                      aria-label={showFishKey ? ts.hideKey : ts.showKey}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-stone-400 hover:text-stone-700"
                    >
                      {showFishKey ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
                    {ts.fishGetKeyPrefix}{' '}
                    <a
                      href="https://fish.audio/app/api-keys"
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-[#7C2D50] underline underline-offset-2 dark:text-fuchsia-300"
                    >
                      fish.audio/app/api-keys
                    </a>
                    .
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="fish-reference-input"
                      className="mb-1 flex items-center justify-between text-xs font-semibold text-stone-800 dark:text-stone-200"
                    >
                      <span>{ts.fishVoiceIdLabel}</span>
                      <button
                        type="button"
                        onClick={() => setFishReferenceId(KAFKA_FISH_REFERENCE_ID)}
                        className="text-[11px] font-semibold text-[#7C2D50] hover:underline dark:text-fuchsia-300"
                      >
                        {ts.fishUseKafkaId}
                      </button>
                    </label>
                    <input
                      id="fish-reference-input"
                      type="text"
                      value={fishReferenceId}
                      onChange={(e) => setFishReferenceId(e.target.value)}
                      placeholder={KAFKA_FISH_REFERENCE_ID}
                      className="w-full rounded-lg border border-stone-300 bg-stone-50/70 px-2.5 py-2 font-mono text-[11px] text-stone-900 outline-none focus:border-[#7C2D50] focus:bg-white dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="fish-model-select"
                      className="mb-1 block text-xs font-semibold text-stone-800 dark:text-stone-200"
                    >
                      {ts.fishModelLabel}
                    </label>
                    <select
                      id="fish-model-select"
                      value={fishModel}
                      onChange={(e) => setFishModel(e.target.value as FishAudioModel)}
                      className="w-full rounded-lg border border-stone-300 bg-stone-50/70 px-2.5 py-2 text-xs text-stone-900 outline-none focus:border-[#7C2D50] focus:bg-white dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    >
                      <option value="s3-pro-free">{ts.fishModelFree}</option>
                      <option value="s3-pro">{ts.fishModelPaid}</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Section 3: Yomitan CC-CEDICT & Coaching Strictness */}
          <div className="space-y-3 rounded-2xl border border-stone-200 bg-[#FAF8F5] p-4 dark:border-stone-800 dark:bg-stone-800/40">
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
              {ts.yomitanSectionTitle}
            </h3>

            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-xs dark:border-stone-700 dark:bg-stone-900">
              <div>
                <p className="font-semibold text-stone-800 dark:text-stone-100">
                  {ts.shiftHoverTitle}
                </p>
                <p className="text-[11px] text-stone-500 dark:text-stone-400">{ts.shiftHoverSub}</p>
              </div>
              <input
                type="checkbox"
                checked={yomitanShiftHover}
                onChange={(e) => setYomitanShiftHover(e.target.checked)}
                className="h-4 w-4 accent-[#C83E37]"
              />
            </label>

            <div>
              <p className="mb-1.5 text-xs font-semibold text-stone-700 dark:text-stone-300">
                {ts.strictnessTitle}
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'flow', label: t.strictness.flowLong },
                    { id: 'balanced', label: t.strictness.balancedLong },
                    { id: 'strict', label: t.strictness.strictLong },
                  ] as { id: CorrectionStrictness; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCorrectionStrictness(item.id)}
                    className={`rounded-lg border py-1.5 text-xs font-semibold transition ${
                      correctionStrictness === item.id
                        ? 'border-[#C83E37] bg-[#C83E37] text-white'
                        : 'border-stone-200 bg-white text-stone-600 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Section 4: App Version & GitHub Releases Auto-Updater */}
          <div className="space-y-2.5 rounded-2xl border border-stone-200 bg-[#FAF8F5] p-4 dark:border-stone-800 dark:bg-stone-800/40">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                  {t.updater.settingsSectionTitle}
                </h3>
                <p className="text-[11px] text-stone-500 dark:text-stone-400">
                  {t.updater.currentVersion(updateState?.currentVersion ?? APP_VERSION)}
                  {isAndroidNativeApp() ? ' • Android' : ''}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {onCheckForUpdates && (
                  <button
                    type="button"
                    disabled={
                      updateState?.status === 'checking' || updateState?.status === 'downloading'
                    }
                    onClick={onCheckForUpdates}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 disabled:opacity-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
                  >
                    {updateState?.status === 'checking' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {updateState?.status === 'checking' ? t.updater.checking : t.updater.checkBtn}
                    </span>
                  </button>
                )}
                <a
                  href={
                    updateState?.releaseUrl ??
                    'https://github.com/MareTNight/Chinese-Speaking-Ai-Tutor/releases/latest'
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#C83E37] hover:bg-rose-50 dark:border-stone-700 dark:bg-stone-900 dark:text-rose-300"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>GitHub</span>
                </a>
              </div>
            </div>

            {updateState?.status === 'not-available' && (
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                ✓ {t.updater.upToDate}
              </p>
            )}
            {updateState?.status === 'available' && updateState.availableVersion && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-200">
                <span className="font-semibold">
                  {t.updater.bannerAvailable(updateState.availableVersion)}
                </span>
                {onDownloadUpdate && (
                  <button
                    type="button"
                    onClick={onDownloadUpdate}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white hover:bg-emerald-700"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{t.updater.downloadBtn}</span>
                  </button>
                )}
              </div>
            )}
            {updateState?.status === 'downloading' && (
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                {t.updater.bannerDownloading(
                  updateState.availableVersion ?? 'latest',
                  updateState.progressPercent ?? 0
                )}
              </p>
            )}
            {updateState?.status === 'downloaded' && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-200">
                <span className="font-semibold">
                  {t.updater.bannerDownloaded(updateState.availableVersion ?? 'latest')}
                </span>
                {onInstallUpdate && (
                  <button
                    type="button"
                    onClick={onInstallUpdate}
                    className="rounded-lg bg-[#C83E37] px-2.5 py-1 font-bold text-white hover:bg-[#b0342e]"
                  >
                    {t.updater.restartInstallBtn}
                  </button>
                )}
              </div>
            )}
            {updateState?.status === 'unsupported' && (
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                {t.updater.devModeNotice}
              </p>
            )}
            {updateState?.status === 'error' && updateState.message && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400">
                {t.updater.errorPrefix} {updateState.message}
              </p>
            )}
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-200">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <p>
              <strong>{ts.securityPrefix}</strong> {ts.securityBody}
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-stone-100 pt-4 dark:border-stone-800">
            {apiKey || fishApiKey ? (
              <button
                type="button"
                onClick={() => {
                  setApiKey('');
                  setFishApiKey('');
                }}
                className="text-xs font-medium text-stone-500 underline-offset-2 hover:text-rose-600 hover:underline dark:text-stone-400"
              >
                {ts.clearKeys}
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-medium text-stone-600 transition hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D4443C] to-[#B5322C] px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-[#C83E37]/25 transition hover:brightness-105"
              >
                <Check className="h-4 w-4" />
                <span>{ts.saveBtn}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
