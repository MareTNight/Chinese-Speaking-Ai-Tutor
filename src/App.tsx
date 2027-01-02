import { useCallback, useEffect, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Search, X } from 'lucide-react';
import { FreeTalkView } from './components/FreeTalkView';
import { GrammarQaDrawer } from './components/GrammarQaDrawer';
import { Header } from './components/Header';
import { ListeningTrainerView } from './components/ListeningTrainerView';
import { MobileBottomNav } from './components/MobileBottomNav';
import { ProgressStatsModal } from './components/ProgressStatsModal';
import { ReviewNotebookView } from './components/ReviewNotebookView';
import { RoleplayView } from './components/RoleplayView';
import { SettingsModal } from './components/SettingsModal';
import {
  ShadowingView,
  type ExternalShadowingTarget,
  type WeaknessDrillRequest,
} from './components/ShadowingView';
import { UpdateBanner } from './components/UpdateBanner';
import { YomitanDictPopup } from './components/YomitanDictPopup';
import { useChineseTTS } from './hooks/useChineseTTS';
import { useTutorStorage } from './hooks/useTutorStorage';
import { useYomitanLookup } from './hooks/useYomitanLookup';
import { getT } from './i18n/translations';
import {
  APP_VERSION,
  checkAndroidGitHubUpdate,
  GITHUB_RELEASES_URL,
  isAndroidNativeApp,
  syncAndroidStatusBar,
} from './services/platformRuntime';
import type { AppUpdateState, PracticeMode, TtsRate, TutorSettings } from './types/tutor';

export default function App() {
  const {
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
  } = useTutorStorage();

  const tts = useChineseTTS(settings);

  const [activeMode, setActiveMode] = useState<PracticeMode>('shadowing');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isGrammarQaOpen, setIsGrammarQaOpen] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [tapLookupMode, setTapLookupMode] = useState(false);

  const [externalShadowingTarget, setExternalShadowingTarget] =
    useState<ExternalShadowingTarget | null>(null);
  const [weaknessDrillRequest, setWeaknessDrillRequest] =
    useState<WeaknessDrillRequest | null>(null);
  const [updateState, setUpdateState] = useState<AppUpdateState | null>(null);
  const [updateBannerDismissed, setUpdateBannerDismissed] = useState(false);

  const anyModalOpen = isSettingsOpen || isGrammarQaOpen || isStatsOpen;
  const isAndroid = isAndroidNativeApp();

  // Kết nối bộ tự động cập nhật (Electron auto-updater hoặc GitHub Releases APK cho Android)
  useEffect(() => {
    const rt = window.desktopRuntime;
    if (rt?.getUpdateState) {
      void rt.getUpdateState().then((state) => setUpdateState(state));
      const unsubscribe = rt.onUpdateStatus?.((next) => {
        setUpdateState(next);
        if (next.status === 'available' || next.status === 'downloaded') {
          setUpdateBannerDismissed(false);
        }
      });
      return () => {
        unsubscribe?.();
      };
    }

    if (isAndroid) {
      setUpdateState({
        status: 'idle',
        currentVersion: APP_VERSION,
        releaseUrl: GITHUB_RELEASES_URL,
      });
      const timer = window.setTimeout(() => {
        void checkAndroidGitHubUpdate().then((next) => {
          setUpdateState(next);
          if (next.status === 'available') {
            setUpdateBannerDismissed(false);
          }
        });
      }, 3000);
      return () => window.clearTimeout(timer);
    }
  }, [isAndroid]);

  const handleCheckForUpdates = useCallback(() => {
    const rt = window.desktopRuntime;
    if (rt?.checkForUpdates) {
      void rt.checkForUpdates().then((state) => setUpdateState(state));
      return;
    }
    if (isAndroid) {
      setUpdateState({
        status: 'checking',
        currentVersion: APP_VERSION,
        releaseUrl: GITHUB_RELEASES_URL,
      });
      void checkAndroidGitHubUpdate().then((state) => setUpdateState(state));
    }
  }, [isAndroid]);

  const handleDownloadUpdate = useCallback(() => {
    const rt = window.desktopRuntime;
    if (rt?.downloadUpdate) {
      void rt.downloadUpdate().then((state) => setUpdateState(state));
      return;
    }
    if (isAndroid && updateState?.releaseUrl) {
      window.open(updateState.releaseUrl, '_blank', 'noopener,noreferrer');
    }
  }, [isAndroid, updateState?.releaseUrl]);

  const handleInstallUpdate = useCallback(() => {
    void window.desktopRuntime?.installUpdate?.();
  }, []);

  // Đồng bộ class .dark, lang, title, meta theme-color và Android StatusBar
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.lang = settings.uiLanguage;
    document.title = getT(settings.uiLanguage).appTitle;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', settings.theme === 'dark' ? '#0E1117' : '#FAF8F5');
    }
    void syncAndroidStatusBar(settings.theme);
  }, [settings.theme, settings.uiLanguage]);

  // Global Yomitan CC-CEDICT Lookup (Desktop Shift+Click/Hover + Mobile Long-Press / Tap-Lookup)
  const yomitan = useYomitanLookup({
    enabled: !isSettingsOpen,
    shiftHoverEnabled: settings.yomitanShiftHover,
    tapLookupMode,
  });
  const yomitanPopup = yomitan.popup;
  const closeYomitanPopup = yomitan.closePopup;

  // Hỗ trợ nút Back phần cứng trên Android (đóng modal/popup trước khi thu nhỏ app)
  useEffect(() => {
    if (!isAndroid) return;
    let handle: { remove: () => Promise<void> } | null = null;
    void CapacitorApp.addListener('backButton', () => {
      if (isSettingsOpen) {
        setIsSettingsOpen(false);
        return;
      }
      if (isGrammarQaOpen) {
        setIsGrammarQaOpen(false);
        return;
      }
      if (isStatsOpen) {
        setIsStatsOpen(false);
        return;
      }
      if (yomitanPopup) {
        closeYomitanPopup();
        return;
      }
      if (tapLookupMode) {
        setTapLookupMode(false);
        return;
      }
      if (activeMode !== 'shadowing') {
        setActiveMode('shadowing');
        return;
      }
      void CapacitorApp.minimizeApp();
    }).then((listener) => {
      handle = listener;
    });
    return () => {
      void handle?.remove();
    };
  }, [
    activeMode,
    closeYomitanPopup,
    isAndroid,
    isGrammarQaOpen,
    isSettingsOpen,
    isStatsOpen,
    tapLookupMode,
    yomitanPopup,
  ]);

  const handleChangeTtsRate = useCallback(
    (rate: TtsRate) => {
      tts.setRate(rate);
      updateSettings({ ttsRate: rate });
    },
    [tts, updateSettings]
  );

  const handleSendToShadowing = useCallback(
    (hanzi: string, pinyin?: string, vi?: string) => {
      tts.stop();
      setExternalShadowingTarget({
        hanzi,
        pinyin,
        vi,
        requestId: Date.now(),
      });
      setActiveMode('shadowing');
    },
    [tts]
  );

  const handlePracticeWeakness = useCallback(
    (focusWeakness: string) => {
      tts.stop();
      setWeaknessDrillRequest({
        focusWeakness,
        requestId: Date.now(),
      });
      setActiveMode('shadowing');
    },
    [tts]
  );

  const handleTestVoiceFromSettings = useCallback(
    (draft: Partial<TutorSettings>) => {
      updateSettings(draft);
      void tts.speak('你好！很高兴和你一起练习说中文。', 1.0, {
        provider: draft.ttsProvider ?? settings.ttsProvider,
        edgeVoice: draft.edgeVoice ?? settings.edgeVoice,
        fishApiKey: draft.fishApiKey ?? settings.fishApiKey,
        fishModel: draft.fishModel ?? settings.fishModel,
        fishReferenceId: draft.fishReferenceId ?? settings.fishReferenceId,
        forcePlay: true,
      });
    },
    [
      settings.edgeVoice,
      settings.fishApiKey,
      settings.fishModel,
      settings.fishReferenceId,
      settings.ttsProvider,
      tts,
      updateSettings,
    ]
  );

  const handleModeChange = useCallback(
    (mode: PracticeMode) => {
      tts.stop();
      closeYomitanPopup();
      setActiveMode(mode);
    },
    [closeYomitanPopup, tts]
  );

  return (
    <div className="min-h-dvh overflow-x-clip text-[#1E242B] dark:text-stone-100">
      <Header
        activeMode={activeMode}
        onModeChange={handleModeChange}
        notebookCount={reviewNotes.length + savedVocab.length}
        streakDays={practiceStats.streakDays}
        hasApiKey={Boolean(settings.apiKey.trim())}
        theme={settings.theme}
        uiLanguage={settings.uiLanguage}
        tapLookupMode={tapLookupMode}
        onToggleTapLookup={() => setTapLookupMode((prev) => !prev)}
        onToggleTheme={() =>
          updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
        }
        onChangeLanguage={(uiLanguage) => updateSettings({ uiLanguage })}
        onOpenGrammarQa={() => setIsGrammarQaOpen(true)}
        onOpenStats={() => setIsStatsOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {tapLookupMode && (
        <div
          data-yomitan-ignore="true"
          className="border-b border-[#C83E37]/20 bg-[#C83E37]/10 px-3 py-1.5 text-xs text-[#9E2A25] dark:border-rose-800/50 dark:bg-rose-950/50 dark:text-rose-200"
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-medium">
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span>{getT(settings.uiLanguage).header.lookupModeActiveBanner}</span>
            </span>
            <button
              type="button"
              onClick={() => setTapLookupMode(false)}
              className="shrink-0 rounded-md p-1 hover:bg-[#C83E37]/15"
              aria-label={getT(settings.uiLanguage).common.close}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {!updateBannerDismissed && (
        <UpdateBanner
          updateState={updateState}
          uiLanguage={settings.uiLanguage}
          onDownload={handleDownloadUpdate}
          onInstall={handleInstallUpdate}
          onDismiss={() => setUpdateBannerDismissed(true)}
        />
      )}

      <main className="mx-auto max-w-6xl px-3 pb-24 pt-4 sm:px-6 sm:pt-6 lg:py-8 animate-fade-in">
        {activeMode === 'shadowing' && (
          <ShadowingView
            settings={settings}
            isSettingsOpen={anyModalOpen}
            onOpenSettings={() => setIsSettingsOpen(true)}
            externalTarget={externalShadowingTarget}
            weaknessDrillRequest={weaknessDrillRequest}
            customSentences={customShadowingSentences}
            onAddCustomSentences={addCustomShadowingSentences}
            onRemoveCustomSentence={removeCustomShadowingSentence}
            ttsRate={tts.rate}
            isTtsLoading={tts.isLoadingAudio}
            isTtsSpeaking={tts.isSpeaking}
            ttsActiveText={tts.activeText}
            ttsProgress={tts.playbackProgress}
            ttsVoiceWarning={tts.voiceWarning}
            onChangeTtsRate={handleChangeTtsRate}
            onSpeakText={tts.speak}
            onStopTts={tts.stop}
            isNoteSaved={isNoteSaved}
            onSaveReviewNote={addReviewNote}
            onEvaluationCompleted={(result, targetHanzi) => {
              recordPracticeSession(result, 0);
              markNoteReviewed(targetHanzi, result.overall_score);
            }}
          />
        )}

        {activeMode === 'listening' && (
          <ListeningTrainerView
            settings={settings}
            practiceStats={practiceStats}
            customStories={customListeningStories}
            ttsRate={tts.rate}
            isTtsLoading={tts.isLoadingAudio}
            isTtsSpeaking={tts.isSpeaking}
            ttsActiveText={tts.activeText}
            ttsProgress={tts.playbackProgress}
            onChangeTtsRate={handleChangeTtsRate}
            onSpeakText={tts.speak}
            onStopTts={tts.stop}
            onRecordTonePair={recordTonePairAttempt}
            onAddCustomStory={addCustomListeningStory}
            onRemoveCustomStory={removeCustomListeningStory}
            onPracticeInShadowing={handleSendToShadowing}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        )}

        {activeMode === 'roleplay' && (
          <RoleplayView
            settings={settings}
            isSettingsOpen={anyModalOpen}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onUpdateSettings={updateSettings}
            customScenarios={customScenarios}
            onAddCustomScenario={addCustomScenario}
            onRemoveCustomScenario={removeCustomScenario}
            completedMissionsByScenario={completedMissionsByScenario}
            onMarkMissionsCompleted={markMissionsCompleted}
            onResetScenarioMissions={resetScenarioMissions}
            ttsRate={tts.rate}
            isTtsLoading={tts.isLoadingAudio}
            isTtsSpeaking={tts.isSpeaking}
            ttsActiveText={tts.activeText}
            ttsProgress={tts.playbackProgress}
            ttsVoiceWarning={tts.voiceWarning}
            onChangeTtsRate={handleChangeTtsRate}
            onSpeakText={tts.speak}
            onStopTts={tts.stop}
            isNoteSaved={isNoteSaved}
            onSaveReviewNote={addReviewNote}
            onPracticeInShadowing={handleSendToShadowing}
            onEvaluationCompleted={(result, newlyCompletedMissions) => {
              recordPracticeSession(result, newlyCompletedMissions);
            }}
          />
        )}

        {activeMode === 'companion' && (
          <FreeTalkView
            settings={settings}
            isSettingsOpen={anyModalOpen}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onUpdateSettings={updateSettings}
            ttsRate={tts.rate}
            isTtsLoading={tts.isLoadingAudio}
            isTtsSpeaking={tts.isSpeaking}
            ttsActiveText={tts.activeText}
            ttsProgress={tts.playbackProgress}
            ttsVoiceWarning={tts.voiceWarning}
            onChangeTtsRate={handleChangeTtsRate}
            onSpeakText={tts.speak}
            onStopTts={tts.stop}
            isNoteSaved={isNoteSaved}
            onSaveReviewNote={addReviewNote}
            onEvaluationCompleted={(result) => {
              recordPracticeSession(result, 0);
            }}
          />
        )}

        {activeMode === 'notebook' && (
          <ReviewNotebookView
            notes={reviewNotes}
            savedVocab={savedVocab}
            uiLanguage={settings.uiLanguage}
            ttsRate={tts.rate}
            onChangeTtsRate={handleChangeTtsRate}
            onSpeakText={tts.speak}
            onPracticeInShadowing={handleSendToShadowing}
            onRemoveNote={removeReviewNote}
            onClearAll={clearReviewNotes}
            onRemoveVocab={removeVocabItem}
          />
        )}
      </main>

      {/* Global Yomitan CC-CEDICT Popup (Shift + Click / Shift + Hover anywhere) */}
      <YomitanDictPopup
        popup={yomitan.popup}
        settings={settings}
        onClose={yomitan.closePopup}
        onSpeakText={(txt, r) => void tts.speak(txt, r)}
        isVocabSaved={isVocabSaved}
        onSaveVocab={saveVocabItem}
        onPracticeShadowing={handleSendToShadowing}
      />

      {/* Bunpo Open-Ended Grammar Tutor Drawer */}
      <GrammarQaDrawer
        isOpen={isGrammarQaOpen}
        settings={settings}
        ttsRate={tts.rate}
        onSpeakText={(txt, r) => void tts.speak(txt, r)}
        onPracticeInShadowing={handleSendToShadowing}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onClose={() => setIsGrammarQaOpen(false)}
      />

      {/* Praktika Fluency & Streak Dashboard */}
      <ProgressStatsModal
        isOpen={isStatsOpen}
        stats={practiceStats}
        uiLanguage={settings.uiLanguage}
        savedVocabCount={savedVocab.length}
        reviewNotesCount={reviewNotes.length}
        onPracticeWeakness={handlePracticeWeakness}
        onResetStats={resetPracticeStats}
        onClose={() => setIsStatsOpen(false)}
      />

      {/* Mobile Native-Feel Bottom Navigation Bar (< lg) */}
      <MobileBottomNav
        activeMode={activeMode}
        onModeChange={handleModeChange}
        notebookCount={reviewNotes.length + savedVocab.length}
        uiLanguage={settings.uiLanguage}
      />

      {/* BYOK & Voice Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        settings={settings}
        hasDesktopNeuralTts={tts.hasDesktopNeuralTts}
        isTestingVoice={tts.isLoadingAudio}
        updateState={updateState}
        onCheckForUpdates={
          window.desktopRuntime?.checkForUpdates || isAndroid ? handleCheckForUpdates : undefined
        }
        onDownloadUpdate={
          window.desktopRuntime?.downloadUpdate || isAndroid ? handleDownloadUpdate : undefined
        }
        onInstallUpdate={window.desktopRuntime?.installUpdate ? handleInstallUpdate : undefined}
        onTestVoice={handleTestVoiceFromSettings}
        onSave={updateSettings}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
}
