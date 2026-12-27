import { useCallback, useEffect, useState } from 'react';
import { FreeTalkView } from './components/FreeTalkView';
import { GrammarQaDrawer } from './components/GrammarQaDrawer';
import { Header } from './components/Header';
import { ListeningTrainerView } from './components/ListeningTrainerView';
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

  const [externalShadowingTarget, setExternalShadowingTarget] =
    useState<ExternalShadowingTarget | null>(null);
  const [weaknessDrillRequest, setWeaknessDrillRequest] =
    useState<WeaknessDrillRequest | null>(null);
  const [updateState, setUpdateState] = useState<AppUpdateState | null>(null);
  const [updateBannerDismissed, setUpdateBannerDismissed] = useState(false);

  const anyModalOpen = isSettingsOpen || isGrammarQaOpen || isStatsOpen;

  // Kết nối bộ tự động cập nhật (electron-updater qua GitHub Releases)
  useEffect(() => {
    const rt = window.desktopRuntime;
    if (!rt?.getUpdateState) return;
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
  }, []);

  const handleCheckForUpdates = useCallback(() => {
    const rt = window.desktopRuntime;
    if (!rt?.checkForUpdates) return;
    void rt.checkForUpdates().then((state) => setUpdateState(state));
  }, []);

  const handleDownloadUpdate = useCallback(() => {
    const rt = window.desktopRuntime;
    if (!rt?.downloadUpdate) return;
    void rt.downloadUpdate().then((state) => setUpdateState(state));
  }, []);

  const handleInstallUpdate = useCallback(() => {
    void window.desktopRuntime?.installUpdate?.();
  }, []);

  // Đồng bộ class .dark, lang và title trên thẻ html
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.lang = settings.uiLanguage;
    document.title = getT(settings.uiLanguage).appTitle;
  }, [settings.theme, settings.uiLanguage]);

  // Global Yomitan CC-CEDICT Shift+Click & Shift+Hover Lookup
  const yomitan = useYomitanLookup({
    enabled: !isSettingsOpen,
    shiftHoverEnabled: settings.yomitanShiftHover,
  });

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

  return (
    <div className="min-h-screen text-[#1E242B] dark:text-stone-100">
      <Header
        activeMode={activeMode}
        onModeChange={(mode) => {
          tts.stop();
          yomitan.closePopup();
          setActiveMode(mode);
        }}
        notebookCount={reviewNotes.length + savedVocab.length}
        streakDays={practiceStats.streakDays}
        hasApiKey={Boolean(settings.apiKey.trim())}
        theme={settings.theme}
        uiLanguage={settings.uiLanguage}
        onToggleTheme={() =>
          updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
        }
        onChangeLanguage={(uiLanguage) => updateSettings({ uiLanguage })}
        onOpenGrammarQa={() => setIsGrammarQaOpen(true)}
        onOpenStats={() => setIsStatsOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {!updateBannerDismissed && (
        <UpdateBanner
          updateState={updateState}
          uiLanguage={settings.uiLanguage}
          onDownload={handleDownloadUpdate}
          onInstall={handleInstallUpdate}
          onDismiss={() => setUpdateBannerDismissed(true)}
        />
      )}

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 animate-fade-in">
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

      {/* BYOK & Voice Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        settings={settings}
        hasDesktopNeuralTts={tts.hasDesktopNeuralTts}
        isTestingVoice={tts.isLoadingAudio}
        updateState={updateState}
        onCheckForUpdates={window.desktopRuntime?.checkForUpdates ? handleCheckForUpdates : undefined}
        onDownloadUpdate={window.desktopRuntime?.downloadUpdate ? handleDownloadUpdate : undefined}
        onInstallUpdate={window.desktopRuntime?.installUpdate ? handleInstallUpdate : undefined}
        onTestVoice={handleTestVoiceFromSettings}
        onSave={updateSettings}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
}
