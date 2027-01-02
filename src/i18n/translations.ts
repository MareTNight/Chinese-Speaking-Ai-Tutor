import type { TokenErrorType, UiLanguage } from '../types/tutor';

export interface UiTranslations {
  appTitle: string;
  brandSubtitle: string;
  navAriaLabel: string;
  tabs: {
    shadowing: string;
    listening: string;
    roleplay: string;
    companion: string;
    notebook: string;
    shadowingShort: string;
    listeningShort: string;
    roleplayShort: string;
    companionShort: string;
    notebookShort: string;
  };
  header: {
    statsTooltip: string;
    grammarQaTooltip: string;
    grammarBtn: string;
    lookupToggleTooltip: string;
    lookupModeActiveBanner: string;
    themeLight: string;
    themeDark: string;
    settings: string;
    apiKey: string;
    langSwitchTooltip: string;
  };
  common: {
    cancel: string;
    close: string;
    hide: string;
    undo: string;
    delete: string;
    save: string;
    listen: string;
    stopListening: string;
    loadingAudio: string;
    listenSample: string;
    listenSlow: string;
    practiceShadowing: string;
    points: string;
    all: string;
    noApiKeyShort: string;
    openSettings: string;
    shiftClickHintPrefix: string;
    shiftClickHintSuffix: string;
  };
  errorTypes: Record<TokenErrorType, string>;
  toneLabels: Record<number, string>;
  strictness: {
    flow: string;
    balanced: string;
    strict: string;
    flowLong: string;
    balancedLong: string;
    strictLong: string;
    roleplayPrefix: string;
  };
  difficulty: {
    hsk12: string;
    hsk3: string;
    native: string;
  };
  settings: {
    title: string;
    subtitle: string;
    closeAria: string;
    languageSectionTitle: string;
    languageSectionDesc: string;
    langVi: string;
    langViSub: string;
    langEn: string;
    langEnSub: string;
    geminiKeyLabel: string;
    getKeyPrefix: string;
    showKey: string;
    hideKey: string;
    modelLabel: string;
    defaultBadge: string;
    recommendedBadge: string;
    freeTierBadge: string;
    paidBadge: string;
    modelHint: string;
    ttsTitle: string;
    testVoice: string;
    webBrowserNotice: string;
    edgeTitle: string;
    edgeSub: string;
    fishTitle: string;
    fishSub: string;
    edgeVoicePrimary: string;
    edgeVoiceFallback: string;
    fishKeyLabel: string;
    fishKeyPlaceholder: string;
    fishGetKeyPrefix: string;
    fishVoiceIdLabel: string;
    fishUseKafkaId: string;
    fishModelLabel: string;
    fishModelFree: string;
    fishModelPaid: string;
    yomitanSectionTitle: string;
    shiftHoverTitle: string;
    shiftHoverSub: string;
    strictnessTitle: string;
    securityPrefix: string;
    securityBody: string;
    clearKeys: string;
    saveBtn: string;
  };
  recorder: {
    needApiKey: string;
    enterApiKeyNow: string;
    waveform: string;
    pitchF0: string;
    waveformAria: string;
    pitchAria: string;
    pitchMeasuring: string;
    pitchIdle: string;
    analyzingDefault: string;
    recordingSpaceHeld: string;
    recordingClickStop: string;
    ready: string;
    minSecHint: (min: number) => string;
    autoStopHint: (max: number) => string;
    stopAndGradeAria: string;
    startRecordAria: string;
    cancelRecordAria: string;
    cancelBtn: string;
    holdSpace: string;
    hintRecording: string;
    hintIdle: string;
    mobileHintRecording: string;
    mobileHintIdle: string;
    cancelledNotice: string;
    errNoMediaDevices: string;
    errNoMediaRecorder: string;
    errTooShort: (sec: string, min: number) => string;
    errSilence: string;
    errNoChunks: string;
    errEmptyBlob: string;
    errGeneric: string;
    errPermission: string;
    errNoMic: string;
    errMicBusy: string;
    errStartFailed: string;
  };
  compareBar: {
    stopYourVoice: string;
    playYourVoice: string;
    loadingVoice: string;
    playingSample: string;
    playSample: string;
    savedNotebook: string;
    saveNotebook: string;
  };
  evaluation: {
    scoreGreat: string;
    scoreGood: string;
    scorePractice: string;
    resultTitle: string;
    grammarErrorTitle: string;
    grammarOkTitle: string;
    correctedLabel: string;
    combinedAccurateLabel: string;
    listenCorrectedAria: string;
    nativeLabel: string;
    listenNativeAria: string;
    aiReplyTitle: string;
    listenAiReplyAria: string;
    rubyTitle: string;
    rubyEmpty: string;
    rubyAllGood: (count: number) => string;
    rubyErrors: (errors: number, total: number) => string;
    rubyDetailAria: string;
    listenSyllable: string;
    youSaid: string;
    standard: string;
    unclear: string;
    mouthTipLabel: string;
    validSandhiBadge: string;
    closeDetailAria: string;
  };
  shadowing: {
    pickTitle: string;
    mobilePickOpen: string;
    mobilePickClose: string;
    aiGenBtn: string;
    customBtn: string;
    genCardTitle: (level: number) => string;
    genTopicPlaceholder: string;
    genWeaknessPlaceholder: string;
    genLoading: string;
    genSubmit: string;
    genNeedKey: string;
    genError: string;
    customLabel: string;
    customPlaceholder: string;
    customNote: string;
    customBadge: string;
    emptyTarget: string;
    listenFirst: string;
    phoneticTipLabel: string;
    needKeyToGrade: string;
    needTargetText: string;
    analyzeError: string;
    deleteCustomAria: string;
    weaknessDefaultTopic: string;
  };
  listening: {
    headerTitle: string;
    headerSub: string;
    tabTonePairs: string;
    tabExtensive: string;
    drillCounter: (idx: number, total: number) => string;
    playTwoSyllable: (rate: string) => string;
    shiftClickTip: string;
    blindPrompt: string;
    syllable1Label: string;
    syllable2Label: string;
    checkAnswer: string;
    correctMsg: (t1: number, t2Label: string) => string;
    wrongMsg: (t1: number, t2Label: string) => string;
    toneNeutralShort: string;
    toneNeutralFull: string;
    toneNumber: (n: number) => string;
    sandhiNoteLabel: string;
    nextWord: string;
    randomWord: string;
    shadowThisWord: string;
    heatmapTitle: string;
    heatmapSub: string;
    neutralCol: string;
    tenguTipLabel: string;
    tenguTipBody: string;
    storyLibraryTitle: string;
    aiStoryTitle: string;
    aiStoryPlaceholder: string;
    aiStoryBtn: string;
    aiStoryNeedKey: string;
    aiStoryError: string;
    deleteStoryAria: string;
    playFullStory: string;
    stopFullStory: string;
    stageBlind: string;
    stageHanzi: string;
    stageFull: string;
    blindCardTitle: string;
    blindCardBody: string;
    listenLineTitle: string;
    shadowLineTitle: string;
    quizTitle: (count: number) => string;
    explanationLabel: string;
  };
  roleplay: {
    createAiBtn: string;
    missionsProgress: (done: number, total: number) => string;
    emptyCustomTitle: string;
    emptyCustomDesc: string;
    strictnessAria: string;
    autoSpeak: string;
    resetBtn: string;
    youSpoke: string;
    listenTurnAria: string;
    redoBtn: string;
    deleteTurnBtn: string;
    rollbackBtn: string;
    hintsTitle: (title: string) => string;
    emptyEvalTitle: string;
    emptyEvalDesc: string;
    deleteScenarioAria: string;
    redoNotice: (zh: string) => string;
    redoBanner: string;
    rollbackNotice: string;
    needApiKey: string;
    analyzeError: string;
    unclearSpeech: string;
    missionsTab: (done: number, total: number) => string;
    bunpoTab: string;
    contextLabel: string;
    yourRoleLabel: (role: string) => string;
    allMissionsDone: (total: number) => string;
    keyVocabTitle: string;
    grammarNotesTitle: string;
    listenExampleTitle: string;
    shadowExampleTitle: string;
    genModalTitle: string;
    genModalSub: string;
    genCloseAria: string;
    genTopicLabel: string;
    genSurpriseBtn: string;
    genTopicPlaceholder: string;
    genLevelLabel: string;
    genCategoryLabel: string;
    genImageLabel: string;
    genPickImage: string;
    genRemoveImage: string;
    genImageAlt: string;
    genImageInvalid: string;
    genNeedKey: string;
    genError: string;
    genLoading: string;
    genSubmitBtn: string;
  };
  companion: {
    fishActive: string;
    edgeFallbackKafka: string;
    messagesCount: (n: number) => string;
    memoryCount: (n: number) => string;
    statusListening: string;
    statusAnalyzing: string;
    statusSpeaking: string;
    statusReady: string;
    autoSpeak: string;
    pinyin: string;
    translationToggle: string;
    attachImage: string;
    newChat: string;
    newChatTitle: string;
    attachedImageTitle: string;
    attachedImageDesc: (nameZh: string) => string;
    attachedImageAlt: string;
    kafkaBannerPrefix: string;
    kafkaBannerMid: string;
    kafkaBannerSuffix: string;
    enableKafkaBtn: string;
    youLabel: string;
    listenMsgAria: string;
    slowTitle: string;
    redoBtn: string;
    deleteTurnBtn: string;
    hideEval: string;
    showEval: string;
    rollbackMemoryBtn: string;
    analyzingBy: (name: string) => string;
    memoryTitle: (nameZh: string, count: number) => string;
    clearAllMemory: string;
    clearAllMemoryTitle: string;
    memoryDesc: string;
    memoryEmpty: string;
    removeMemoryAria: string;
    addMemoryPlaceholder: string;
    addMemoryAria: string;
    settingsCardTitle: string;
    aiLevelLabel: string;
    strictnessLabel: string;
    voiceSpeedLabel: (nameZh: string) => string;
    speedSlow: string;
    speedNormal: string;
    iceBreakersTitle: (nameZh: string) => string;
    listenSampleBtn: string;
    redoNotice: (zh: string) => string;
    redoBanner: (nameZh: string) => string;
    rollbackNotice: (nameZh: string) => string;
    needApiKey: string;
    analyzeError: string;
    unclearSpeech: string;
    undoDeleteLabel: string;
    undoRedoLabel: string;
    undoRollbackLabel: string;
    undoResetKeepMem: string;
    undoResetClearMem: string;
  };
  notebook: {
    tabSentences: (n: number) => string;
    tabVocab: (n: number) => string;
    clearAll: string;
    emptySentencesTitle: string;
    emptySentencesDesc: string;
    emptyVocabTitle: string;
    emptyVocabDesc: string;
    masteryNew: string;
    masteryLearning: string;
    masteryMastered: string;
    reviewedCount: (n: number) => string;
    errorsHeader: (n: number) => string;
    removeNoteAria: string;
    practiceNow: string;
    removeVocabAria: string;
    practiceRead: string;
    sourceShadowing: string;
    sourceCompanion: string;
    sourceListening: string;
    sourceRoleplay: string;
    filterAll: string;
    filterTone: string;
    filterInitial: string;
    filterFinal: string;
    filterMissing: string;
    noFilterMatches: string;
  };
  yomitan: {
    dialogAria: string;
    offlineBadge: (k: string) => string;
    closeAria: string;
    noMatches: string;
    compoundBadge: string;
    listenTitle: string;
    savedTitle: string;
    saveTitle: string;
    shadowTitle: string;
    classifierLabel: string;
    aiMeaningLabel: string;
    aiExplainBtn: string;
    aiExplainError: string;
  };
  grammarQa: {
    dialogAria: string;
    title: string;
    subtitle: string;
    closeAria: string;
    inputPlaceholder: string;
    needKey: string;
    error: string;
    emptyTitle: string;
    emptyDesc: string;
    youAsked: string;
    formulaLabel: string;
    commonMistakeLabel: string;
    listenExampleTitle: string;
    shadowExampleTitle: string;
    sampleQuestions: string[];
  };
  stats: {
    title: string;
    subtitle: string;
    closeAria: string;
    streakLabel: string;
    turnsLabel: (today: number) => string;
    avgScoreLabel: string;
    missionsLabel: string;
    taxonomyTitle: string;
    errorsRecorded: (n: number) => string;
    drillCtaPrefix: string;
    footerSummary: (notes: number, vocab: number) => string;
    resetStats: string;
    errorMeta: {
      tone: { label: string; drillFocus: string };
      initial: { label: string; drillFocus: string };
      final: { label: string; drillFocus: string };
      missing: { label: string; drillFocus: string };
    };
  };
  tts: {
    browserUnsupported: string;
    audioPlayFailed: string;
    neuralErrorFallback: (msg: string) => string;
    noZhCnAlt: (lang: string) => string;
    noZhCnMissing: string;
  };
  karaoke: {
    clickCharTitle: (ch: string) => string;
  };
  stroke: {
    btnLabel: string;
    btnHide: string;
    modalTitle: (word: string) => string;
    tabAnimate: string;
    tabSteps: string;
    tabQuiz: string;
    strokeCount: (n: number) => string;
    play: string;
    loop: string;
    stopLoop: string;
    outlineOn: string;
    outlineOff: string;
    speedSlow: string;
    speedNormal: string;
    stepsHint: string;
    quizHint: string;
    quizProgress: (done: number, total: number) => string;
    quizMistakes: (n: number) => string;
    quizReset: string;
    quizCompleted: (mistakes: number) => string;
    loading: string;
    unavailable: (ch: string) => string;
    radicalLegend: string;
  };
  updater: {
    bannerAvailable: (v: string) => string;
    bannerDownloading: (v: string, pct: number) => string;
    bannerDownloaded: (v: string) => string;
    downloadBtn: string;
    restartInstallBtn: string;
    manualReleaseLink: string;
    settingsSectionTitle: string;
    currentVersion: (v: string) => string;
    checkBtn: string;
    checking: string;
    upToDate: string;
    devModeNotice: string;
    errorPrefix: string;
    githubRepoLink: string;
  };
}

const VI: UiTranslations = {
  appTitle: 'AI Chinese Speaking Tutor — Gia Sư Luyện Nói Tiếng Trung',
  brandSubtitle: 'Giữ Shift + Click / Hover chữ Hán để tra từ CC-CEDICT',
  navAriaLabel: 'Chế độ luyện tập',
  tabs: {
    shadowing: 'Shadowing',
    listening: 'Nghe & Thanh',
    roleplay: 'Roleplay',
    companion: 'Trò chuyện AI',
    notebook: 'Sổ ôn tập',
    shadowingShort: 'Shadowing',
    listeningShort: 'Nghe',
    roleplayShort: 'Roleplay',
    companionShort: 'Chat AI',
    notebookShort: 'Sổ ôn',
  },
  header: {
    statsTooltip: 'Bảng Tiến Độ & Chuỗi luyện nói',
    grammarQaTooltip: 'Hỏi nhanh Ngữ pháp AI kiểu Bunpo',
    grammarBtn: 'Ngữ pháp',
    lookupToggleTooltip: 'Bật/tắt chế độ Chạm chữ Hán để tra từ CC-CEDICT & nét viết',
    lookupModeActiveBanner:
      'Đang bật chế độ Tra từ — chạm vào bất kỳ chữ Hán nào để xem nghĩa CC-CEDICT & thứ tự nét (hoặc nhấn giữ chữ bất kỳ lúc nào).',
    themeLight: 'Chuyển sang giao diện Sáng',
    themeDark: 'Chuyển sang giao diện Tối',
    settings: 'Cài đặt',
    apiKey: 'API Key',
    langSwitchTooltip: 'Đổi ngôn ngữ giao diện & phản hồi AI (Tiếng Việt / English)',
  },
  common: {
    cancel: 'Hủy',
    close: 'Đóng',
    hide: 'Ẩn',
    undo: 'Hoàn tác',
    delete: 'Xóa',
    save: 'Lưu',
    listen: 'Nghe',
    stopListening: 'Dừng nghe',
    loadingAudio: 'Đang tải...',
    listenSample: 'Nghe mẫu',
    listenSlow: 'Nghe (0.7x)',
    practiceShadowing: 'Luyện Shadowing',
    points: 'điểm',
    all: 'Tất cả',
    noApiKeyShort: 'Chưa có API Key',
    openSettings: 'Mở Cài đặt',
    shiftClickHintPrefix: 'Giữ',
    shiftClickHintSuffix: '+ Click/Hover chữ bất kỳ để tra CC-CEDICT',
  },
  errorTypes: {
    none: 'Chuẩn',
    tone: 'Lỗi thanh điệu',
    initial: 'Lỗi thanh mẫu (phụ âm đầu)',
    final: 'Lỗi vận mẫu (nguyên âm)',
    missing: 'Đọc thiếu âm',
  },
  toneLabels: {
    1: 'Thanh 1 (━)',
    2: 'Thanh 2 (╱)',
    3: 'Thanh 3 (∨)',
    4: 'Thanh 4 (╲)',
    5: 'Thanh nhẹ (·)',
  },
  strictness: {
    flow: 'Thoải mái',
    balanced: 'Cân bằng',
    strict: 'Nghiêm khắc',
    flowLong: 'Thoải mái (Flow)',
    balancedLong: 'Cân bằng',
    strictLong: 'Nghiêm khắc',
    roleplayPrefix: 'Chấm:',
  },
  difficulty: {
    hsk12: 'HSK 1–2 (Chậm)',
    hsk3: 'HSK 3 (Tự nhiên)',
    native: 'Bản xứ',
  },
  settings: {
    title: 'Cài đặt Gemini AI & Giọng nói tiếng Trung',
    subtitle: 'BYOK lưu cục bộ tại localStorage • Hỗ trợ Edge Neural (Miễn phí) & Fish Audio Kafka',
    closeAria: 'Đóng cài đặt',
    languageSectionTitle: 'Ngôn ngữ giao diện & Phản hồi AI (Language)',
    languageSectionDesc: 'Áp dụng cho toàn bộ giao diện, giải thích ngữ pháp, mẹo khẩu hình và bản dịch AI.',
    langVi: 'Tiếng Việt',
    langViSub: 'Phản hồi & mẹo phát âm tối ưu cho người Việt',
    langEn: 'English',
    langEnSub: 'Full English UI & AI Mandarin coaching feedback',
    geminiKeyLabel: 'Gemini API Key (Chấm phát âm & Trò chuyện)',
    getKeyPrefix: 'Lấy API Key tại',
    showKey: 'Hiện API key',
    hideKey: 'Ẩn API key',
    modelLabel: 'Tên Model Gemini',
    defaultBadge: 'Mặc định',
    recommendedBadge: 'Khuyên dùng • Free',
    freeTierBadge: 'Ổn định • Free',
    paidBadge: 'Trả phí',
    modelHint:
      'Khuyên dùng gemini-4-hydrogen (hỗ trợ Free Tier, giảm ảo giác >5x so với 3.8 Flash). Các bản gemini-4-neon / carbon chỉ chạy trên API trả phí.',
    ttsTitle: 'Giọng đọc tiếng Trung (TTS & Voice Kafka)',
    testVoice: 'Nghe thử giọng này',
    webBrowserNotice:
      'Bạn đang mở trên trình duyệt web thường. Hãy mở bằng Ứng dụng Desktop trên màn hình để dùng đầy đủ giọng Microsoft Edge Neural miễn phí và Fish Audio Kafka không bị chặn CORS.',
    edgeTitle: 'Microsoft Edge Neural',
    edgeSub: 'Miễn phí 100% • Không cần key • Giọng Trung bản xứ',
    fishTitle: 'Fish Audio (Voice Kafka)',
    fishSub: 'Hỗ trợ giọng Kafka (卡芙卡) & gói free s3-pro-free',
    edgeVoicePrimary: 'Chọn giọng Trung Quốc bản xứ (Edge Neural)',
    edgeVoiceFallback: 'Giọng dự phòng Edge Neural (khi Fish Audio hết hạn mức)',
    fishKeyLabel: 'Fish Audio API Key',
    fishKeyPlaceholder: 'Nhập Fish Audio API Key...',
    fishGetKeyPrefix: 'Lấy key tại',
    fishVoiceIdLabel: 'Voice Model ID',
    fishUseKafkaId: 'Dùng ID Kafka',
    fishModelLabel: 'Model Fish Audio',
    fishModelFree: 's3-pro-free (Miễn phí Fair-Use)',
    fishModelPaid: 's3-pro (Trả phí • Siêu nhanh)',
    yomitanSectionTitle: 'Tra từ Yomitan (CC-CEDICT) & Phong cách chấm lỗi',
    shiftHoverTitle: 'Bật Shift + Hover để tra từ tự động (kiểu Yomitan)',
    shiftHoverSub: 'Tắt tùy chọn này nếu bạn chỉ muốn tra từ bằng Shift + Click.',
    strictnessTitle: 'Mức độ sửa lỗi trong Roleplay & Trò chuyện AI (Praktika)',
    securityPrefix: 'Lưu ý bảo mật:',
    securityBody:
      'Các API Key chỉ lưu cục bộ trên máy của bạn (localStorage), không gửi tới bất kỳ máy chủ trung gian nào.',
    clearKeys: 'Xóa các API Key',
    saveBtn: 'Lưu cài đặt',
  },
  recorder: {
    needApiKey: 'Bạn cần nhập Gemini API Key để gia sư AI nghe và chấm điểm phát âm.',
    enterApiKeyNow: 'Nhập API Key ngay',
    waveform: 'Sóng âm',
    pitchF0: 'Cao độ thanh điệu (F0)',
    waveformAria: 'Sóng âm ghi âm thời gian thực',
    pitchAria: 'Biểu đồ cao độ thanh điệu F0 thời gian thực',
    pitchMeasuring: 'Đang đo đường cong thanh điệu F0...',
    pitchIdle: 'Bấm ghi âm để xem đường cao độ thanh điệu lên / xuống theo giọng nói',
    analyzingDefault: 'Gia sư AI đang lắng nghe thanh điệu & phát âm...',
    recordingSpaceHeld: 'Đang ghi âm (thả phím Space để gửi)...',
    recordingClickStop: 'Đang ghi âm... Bấm lần nữa để dừng',
    ready: 'Sẵn sàng ghi âm',
    minSecHint: (min) => `Tối thiểu ${min}s • Tự lọc im lặng`,
    autoStopHint: (max) => `Tự dừng ở ${max}s`,
    stopAndGradeAria: 'Dừng ghi âm và chấm điểm',
    startRecordAria: 'Bắt đầu ghi âm',
    cancelRecordAria: 'Hủy bản ghi âm hiện tại',
    cancelBtn: 'Hủy (Esc)',
    holdSpace: 'Nhấn giữ phím Space',
    hintRecording: '• Bấm Hủy hoặc Esc nếu lỡ ấn ghi âm',
    hintIdle: 'hoặc bấm nút micro để bắt đầu / dừng',
    mobileHintRecording: 'Chạm nút đỏ để chấm điểm • Bấm Hủy nếu đọc nhầm',
    mobileHintIdle: 'Chạm nút micro để nói • Chạm lần nữa để chấm điểm',
    cancelledNotice: 'Đã hủy bản ghi âm — không gửi tới AI.',
    errNoMediaDevices: 'Trình duyệt hiện tại không hỗ trợ ghi âm micro (MediaDevices API).',
    errNoMediaRecorder: 'Trình duyệt không hỗ trợ MediaRecorder API.',
    errTooShort: (sec, min) =>
      `Bản thu quá ngắn (${sec}s < ${min}s). Hãy nói rõ và dài hơn một chút.`,
    errSilence:
      'Không nghe thấy giọng nói trong bản thu (tín hiệu micro quá nhỏ hoặc im lặng). Hãy kiểm tra micro và nói to rõ hơn.',
    errNoChunks: 'Không thu được dữ liệu âm thanh. Vui lòng kiểm tra micro và thử lại.',
    errEmptyBlob: 'Bản thu bị trống. Vui lòng thử ghi âm lại.',
    errGeneric: 'Đã xảy ra lỗi trong quá trình ghi âm. Vui lòng thử lại.',
    errPermission: 'Bạn chưa cấp quyền sử dụng micro. Hãy bật quyền micro trên hệ thống.',
    errNoMic: 'Không tìm thấy thiết bị micro trên thiết bị của bạn.',
    errMicBusy:
      'Micro đang được ứng dụng khác sử dụng hoặc tạm thời không truy cập được. Hãy đóng ứng dụng khác rồi thử lại.',
    errStartFailed: 'Không thể khởi động micro. Vui lòng kiểm tra lại thiết bị âm thanh.',
  },
  compareBar: {
    stopYourVoice: 'Dừng giọng bạn',
    playYourVoice: 'Nghe lại giọng bạn',
    loadingVoice: 'Đang tải giọng...',
    playingSample: 'Đang đọc mẫu',
    playSample: 'Nghe giọng mẫu',
    savedNotebook: 'Đã lưu sổ ôn tập',
    saveNotebook: 'Lưu vào sổ ôn tập',
  },
  evaluation: {
    scoreGreat: 'Phát âm rất tốt',
    scoreGood: 'Khá tốt, cần tinh chỉnh',
    scorePractice: 'Cần luyện thêm thanh điệu',
    resultTitle: 'Kết quả đánh giá phát âm & thanh điệu',
    grammarErrorTitle: 'Sửa ngữ pháp & Cách nói tự nhiên',
    grammarOkTitle: 'Nhận xét ngữ pháp & Diễn đạt tự nhiên',
    correctedLabel: 'Câu chuẩn ngữ pháp',
    combinedAccurateLabel: 'Câu chuẩn ngữ pháp & tự nhiên',
    listenCorrectedAria: 'Nghe câu chuẩn ngữ pháp',
    nativeLabel: 'Cách nói bản xứ tự nhiên',
    listenNativeAria: 'Nghe cách nói bản xứ',
    aiReplyTitle: 'Lời nhắn từ Gia sư AI',
    listenAiReplyAria: 'Nghe lời nhắn từ Gia sư AI',
    rubyTitle: 'Phân tích từng âm tiết (Chữ Hán & Pinyin)',
    rubyEmpty: 'Chưa nhận diện được âm tiết tiếng Trung rõ ràng từ bản ghi âm.',
    rubyAllGood: (count) => `Tất cả ${count} âm tiết đều đạt chuẩn`,
    rubyErrors: (errors, total) => `${errors}/${total} âm cần chỉnh — bấm vào chữ đỏ để xem chi tiết`,
    rubyDetailAria: 'Chi tiết phát âm âm tiết',
    listenSyllable: 'Nghe âm này (0.7x)',
    youSaid: 'Bạn đọc:',
    standard: 'Chuẩn:',
    unclear: '(không rõ)',
    mouthTipLabel: 'Mẹo chỉnh khẩu hình:',
    validSandhiBadge: 'Biến điệu chuẩn',
    closeDetailAria: 'Đóng chi tiết âm tiết',
  },
  shadowing: {
    pickTitle: 'Chọn câu mẫu Shadowing',
    mobilePickOpen: 'Đổi câu mẫu / AI tạo bài',
    mobilePickClose: 'Thu gọn danh sách câu',
    aiGenBtn: 'AI tạo bài',
    customBtn: 'Tự nhập',
    genCardTitle: (level) => `Sinh 5 câu Shadowing mới (HSK ${level})`,
    genTopicPlaceholder: 'Chủ đề: đặt đồ ăn, du lịch, họp nhóm...',
    genWeaknessPlaceholder: 'Trọng tâm phát âm (vd: âm bật hơi q/p, thanh 3 kép)',
    genLoading: 'Đang tạo 5 câu luyện...',
    genSubmit: 'Tạo 5 câu luyện ngay',
    genNeedKey: 'Cần nhập Gemini API Key trong Cài đặt để tạo bài luyện mới.',
    genError: 'Không thể tạo câu luyện.',
    customLabel: 'Nhập câu tiếng Trung muốn luyện (Chữ Hán)',
    customPlaceholder: 'Ví dụ: 请给我一杯冰美式咖啡，谢谢。',
    customNote:
      'Gemini tự phân tích Pinyin chuẩn (kèm xét biến điệu thanh 3, 一, 不) và chấm sát từng âm tiết.',
    customBadge: 'Câu tự nhập',
    emptyTarget: 'Chưa có câu tiếng Trung mẫu',
    listenFirst: 'Nghe mẫu trước',
    phoneticTipLabel: 'Mẹo phát âm cần chú ý:',
    needKeyToGrade: 'Bạn chưa nhập Gemini API Key. Hãy mở Cài đặt để nhập key rồi thử lại.',
    needTargetText: 'Vui lòng nhập hoặc chọn một câu tiếng Trung mẫu để chấm Shadowing.',
    analyzeError: 'Không thể phân tích âm thanh.',
    deleteCustomAria: 'Xóa câu AI tạo',
    weaknessDefaultTopic: 'Luyện khắc phục lỗi phát âm hay gặp',
  },
  listening: {
    headerTitle: 'Phòng Luyện Nghe & Cặp Thanh Điệu (guide.tengu.fi)',
    headerSub:
      'Rèn tai phân biệt 20 cặp thanh điệu (Tone-Pair Drills) và Nghe mở rộng (Audio-First → Chữ Hán không Pinyin → Shift+Click tra từ CC-CEDICT)',
    tabTonePairs: 'Luyện cặp thanh điệu (4×4)',
    tabExtensive: 'Nghe hiểu mở rộng (98% Input)',
    drillCounter: (idx, total) => `Từ ${idx} / ${total} • Nghe mù đoán thanh`,
    playTwoSyllable: (rate) => `Nghe từ 2 âm tiết (${rate}x)`,
    shiftClickTip: '(Mẹo: giữ Shift + Click vào chữ Hán để tra CC-CEDICT chi tiết)',
    blindPrompt:
      'Chữ Hán và Pinyin đang ẩn để bạn rèn tai nghe thực sự. Bấm phát âm rồi chọn thanh điệu cho từng âm tiết bên dưới!',
    syllable1Label: 'Âm tiết 1 (Thanh 1 – 4)',
    syllable2Label: 'Âm tiết 2 (Thanh 1 – 4 hoặc Nhẹ)',
    checkAnswer: 'Kiểm tra đáp án cặp thanh điệu',
    correctMsg: (t1, t2Label) => `Chính xác! Cặp thanh ${t1} – ${t2Label}`,
    wrongMsg: (t1, t2Label) => `Chưa khớp! Đáp án đúng là Thanh ${t1} + ${t2Label}`,
    toneNeutralShort: 'Nhẹ',
    toneNeutralFull: 'Thanh nhẹ',
    toneNumber: (n) => `Thanh ${n}`,
    sandhiNoteLabel: 'Lưu ý biến điệu:',
    nextWord: 'Từ tiếp theo',
    randomWord: 'Ngẫu nhiên',
    shadowThisWord: 'Nói nhại từ này (Shadowing)',
    heatmapTitle: 'Ma trận nhiệt 4×4 Cặp Thanh Điệu',
    heatmapSub: 'Hàng = Thanh của âm tiết 1 • Cột = Thanh của âm tiết 2. Bấm vào ô để luyện đúng cặp thanh đó!',
    neutralCol: 'Nhẹ',
    tenguTipLabel: 'Phương pháp từ guide.tengu.fi:',
    tenguTipBody:
      'Người học thường nghe nhầm cặp 2–3 / 3–2 và 1–4 / 4–1. Luyện nghe 10 phút cặp thanh điệu mỗi ngày trước khi Shadowing giúp tai nhận ra độ cao thanh điệu tự nhiên hơn hẳn.',
    storyLibraryTitle: 'Kho bài Nghe mở rộng',
    aiStoryTitle: 'AI tạo bài nghe mới theo chủ đề',
    aiStoryPlaceholder: 'Vd: Chợ đêm Đài Loan, Kể về thú cưng...',
    aiStoryBtn: 'Tạo bài nghe',
    aiStoryNeedKey: 'Cần nhập Gemini API Key trong Cài đặt để tạo bài nghe mới.',
    aiStoryError: 'Không thể tạo bài nghe mới.',
    deleteStoryAria: 'Xóa bài nghe tự tạo',
    playFullStory: 'Nghe trọn bài',
    stopFullStory: 'Dừng đọc',
    stageBlind: '1. Nghe mù',
    stageHanzi: '2. Chỉ chữ Hán (Bỏ Pinyin)',
    stageFull: '3. Pinyin & Dịch',
    blindCardTitle: 'Chế độ Nghe Mù (Audio-First)',
    blindCardBody:
      'Hãy bấm “Nghe trọn bài” 1–2 lần trước khi nhìn chữ để tai tự nhận diện nhịp điệu và thanh điệu. Sau đó chuyển sang bước 2. Chỉ chữ Hán và dùng Shift + Click tra từ lạ.',
    listenLineTitle: 'Nghe câu này',
    shadowLineTitle: 'Đưa câu này sang luyện Shadowing',
    quizTitle: (count) => `Kiểm tra nghe hiểu (${count} câu hỏi)`,
    explanationLabel: 'Giải thích:',
  },
  roleplay: {
    createAiBtn: 'Tạo Roleplay mới bằng AI',
    missionsProgress: (done, total) => `Nhiệm vụ ${done}/${total}`,
    emptyCustomTitle: 'Chưa có kịch bản AI tự tạo nào',
    emptyCustomDesc:
      'Bấm “Tạo Roleplay mới bằng AI” để biến bất kỳ chủ đề hoặc bức ảnh nào thành tình huống nhập vai kèm 3 nhiệm vụ và ngữ pháp Bunpo.',
    strictnessAria: 'Mức độ sửa lỗi',
    autoSpeak: 'Tự đọc',
    resetBtn: 'Làm lại',
    youSpoke: 'Bạn vừa nói',
    listenTurnAria: 'Nghe câu này',
    redoBtn: 'Nói lại (Redo)',
    deleteTurnBtn: 'Xóa lượt này',
    rollbackBtn: 'Quay lại mốc này (Rollback)',
    hintsTitle: (title) => `Gợi ý câu trả lời (${title})`,
    emptyEvalTitle: 'Chấm phát âm & ngữ pháp chi tiết',
    emptyEvalDesc:
      'Xem thẻ Ngữ cảnh & Ngữ pháp (Bunpo) ở trên rồi nhấn Micro hoặc giữ phím Space để hoàn thành 3 nhiệm vụ!',
    deleteScenarioAria: 'Xóa kịch bản AI tạo',
    redoNotice: (zh) => `Đã xóa lượt "${zh}" và các lượt sau đó để bạn nói lại.`,
    redoBanner: 'Đang ở chế độ Nói lại (Redo) — bấm nút Micro hoặc giữ phím Space để thu câu mới.',
    rollbackNotice: 'Đã quay lại (Rollback) cuộc hội thoại về mốc câu nói này của AI.',
    needApiKey: 'Bạn chưa nhập Gemini API Key. Hãy mở Cài đặt để nhập key rồi thử lại.',
    analyzeError: 'Không thể phân tích lượt hội thoại.',
    unclearSpeech: '(Chưa nghe rõ tiếng Trung)',
    missionsTab: (done, total) => `Nhiệm vụ (${done}/${total})`,
    bunpoTab: 'Ngữ cảnh & Ngữ pháp (Bunpo)',
    contextLabel: 'Bối cảnh:',
    yourRoleLabel: (role) => `(Vai của bạn: ${role})`,
    allMissionsDone: (total) => `Xuất sắc! Bạn đã hoàn thành trọn vẹn ${total}/${total} nhiệm vụ của tình huống này!`,
    keyVocabTitle: 'Từ vựng trọng tâm trong bối cảnh (giữ Shift+Click để tra CC-CEDICT)',
    grammarNotesTitle: 'Cấu trúc ngữ pháp thực chiến (Bunpo Context)',
    listenExampleTitle: 'Nghe câu ví dụ',
    shadowExampleTitle: 'Luyện Shadowing câu ví dụ này',
    genModalTitle: 'Tạo kịch bản Roleplay mới bằng AI',
    genModalSub: 'Tự sinh bối cảnh, 3 nhiệm vụ Praktika, từ vựng & ngữ pháp cốt lõi kiểu Bunpo',
    genCloseAria: 'Đóng trình tạo Roleplay',
    genTopicLabel: 'Ý tưởng tình huống muốn nhập vai',
    genSurpriseBtn: 'Ngẫu nhiên (Surprise Me)',
    genTopicPlaceholder:
      'Ví dụ: Trả giá thuê phòng gần ga tàu điện ngầm Thượng Hải, Báo mất hành lý ở sân bay Bắc Kinh, Bàn luận về game với bạn Trung Quốc...',
    genLevelLabel: 'Cấp độ ngôn ngữ',
    genCategoryLabel: 'Danh mục',
    genImageLabel: 'Tùy chọn: Tải ảnh bối cảnh (Thực đơn, Bản đồ, CV, Sản phẩm...)',
    genPickImage: 'Chọn ảnh',
    genRemoveImage: 'Gỡ ảnh',
    genImageAlt: 'Ảnh bối cảnh Roleplay',
    genImageInvalid: 'Vui lòng chọn tệp hình ảnh (PNG, JPG, WebP).',
    genNeedKey: 'Bạn cần nhập Gemini API Key trước khi tạo kịch bản Roleplay bằng AI.',
    genError: 'Không thể tạo kịch bản mới.',
    genLoading: 'AI đang dựng kịch bản...',
    genSubmitBtn: 'Tạo tình huống Roleplay',
  },
  companion: {
    fishActive: 'Fish Audio Kafka Voice',
    edgeFallbackKafka: 'Edge Neural (Hỗ trợ Kafka)',
    messagesCount: (n) => `${n} tin nhắn`,
    memoryCount: (n) => `${n} ký ức AI`,
    statusListening: 'Đang lắng nghe giọng nói của bạn...',
    statusAnalyzing: 'Đang phân tích thanh điệu & suy nghĩ lời đáp...',
    statusSpeaking: 'Đang trò chuyện cùng bạn bằng tiếng Trung...',
    statusReady: 'Sẵn sàng gọi thoại tiếng Trung',
    autoSpeak: 'Tự đọc đáp',
    pinyin: 'Pinyin',
    translationToggle: 'Dịch VI',
    attachImage: 'Gửi ảnh ngữ cảnh',
    newChat: 'Chat mới',
    newChatTitle: 'Làm mới cuộc trò chuyện (vẫn giữ ký ức dài hạn)',
    attachedImageTitle: 'Đã đính kèm ảnh ngữ cảnh (Praktika Multimodal)',
    attachedImageDesc: (nameZh) =>
      `Hãy nói tiếng Trung về bức ảnh này — ${nameZh} sẽ nhìn ảnh và trò chuyện cùng bạn!`,
    attachedImageAlt: 'Ảnh ngữ cảnh đính kèm',
    kafkaBannerPrefix: 'Đang dùng giọng',
    kafkaBannerMid: 'miễn phí. Nhập Fish Audio API Key (có gói free',
    kafkaBannerSuffix: ') để kích hoạt đúng Voice Kafka (卡芙卡)!',
    enableKafkaBtn: 'Bật Voice Kafka',
    youLabel: 'Bạn',
    listenMsgAria: 'Nghe câu thoại này',
    slowTitle: 'Nghe chậm 0.7x',
    redoBtn: 'Nói lại (Redo)',
    deleteTurnBtn: 'Xóa lượt này',
    hideEval: 'Ẩn chấm lỗi',
    showEval: 'Chấm phát âm',
    rollbackMemoryBtn: 'Quay lại mốc này (Rollback memory)',
    analyzingBy: (name) => `${name} đang lắng nghe và suy nghĩ câu trả lời...`,
    memoryTitle: (nameZh, count) => `Bộ nhớ của ${nameZh} (${count})`,
    clearAllMemory: 'Xóa hết ký ức',
    clearAllMemoryTitle: 'Xóa cả lịch sử và toàn bộ bộ nhớ nhân vật',
    memoryDesc:
      'AI tự động ghi nhớ tên, sở thích và câu chuyện của bạn qua các phiên mở app. Khi bấm Rollback hoặc Nói lại, bộ nhớ cũng tự quay về đúng mốc đó.',
    memoryEmpty:
      'Chưa có ký ức nào được ghi nhận. Hãy giới thiệu tên hoặc sở thích của bạn khi trò chuyện!',
    removeMemoryAria: 'Xóa ghi nhớ này',
    addMemoryPlaceholder: 'Thêm ghi nhớ (vd: Tên mình là...)',
    addMemoryAria: 'Thêm ghi nhớ',
    settingsCardTitle: 'Tùy chỉnh cuộc trò chuyện',
    aiLevelLabel: 'Mức độ tiếng Trung của AI',
    strictnessLabel: 'Mức độ sửa lỗi (Praktika)',
    voiceSpeedLabel: (nameZh) => `Tốc độ giọng nói của ${nameZh}`,
    speedSlow: '0.7x (Chậm dễ nghe)',
    speedNormal: '1.0x (Tự nhiên)',
    iceBreakersTitle: (nameZh) => `Gợi ý mở lời cùng ${nameZh}`,
    listenSampleBtn: 'Nghe cách đọc',
    redoNotice: (zh) => `Đã hoàn tác lượt "${zh}" và bộ nhớ phát sinh từ lượt đó để bạn nói lại.`,
    redoBanner: (nameZh) =>
      `Đang ở chế độ Nói lại (Redo) cùng ${nameZh} — bấm Micro hoặc giữ phím Space để thu câu mới.`,
    rollbackNotice: (nameZh) => `Đã rollback hội thoại và bộ nhớ của ${nameZh} về đúng mốc đã chọn.`,
    needApiKey: 'Bạn chưa nhập Gemini API Key. Hãy mở Cài đặt để nhập key rồi thử lại.',
    analyzeError: 'Không thể kết nối AI trò chuyện.',
    unclearSpeech: '(Chưa nghe rõ tiếng Trung)',
    undoDeleteLabel: 'Đã xóa lượt thoại và cập nhật lại bộ nhớ.',
    undoRedoLabel: 'Đã quay lại trước lượt nói vừa chọn để bạn thu lại.',
    undoRollbackLabel: 'Đã rollback hội thoại và bộ nhớ AI về mốc đã chọn.',
    undoResetKeepMem: 'Đã làm mới cuộc trò chuyện (vẫn giữ ký ức dài hạn của AI).',
    undoResetClearMem: 'Đã xóa toàn bộ lịch sử và bộ nhớ của nhân vật này.',
  },
  notebook: {
    tabSentences: (n) => `Câu lỗi SRS (${n})`,
    tabVocab: (n) => `Từ vựng CC-CEDICT (${n})`,
    clearAll: 'Xóa tất cả',
    emptySentencesTitle: 'Sổ ôn tập SRS đang trống',
    emptySentencesDesc:
      'Khi chấm phát âm ở chế độ Shadowing, Roleplay hoặc Trò chuyện AI, bấm “Lưu vào sổ ôn tập” để theo dõi tiến trình SRS tại đây.',
    emptyVocabTitle: 'Kho từ vựng CC-CEDICT đang trống',
    emptyVocabDesc:
      'Ở bất kỳ đâu trong ứng dụng, hãy giữ Shift + Click hoặc Hover vào chữ Hán để mở popup từ điển Yomitan và bấm biểu tượng lưu từ!',
    masteryNew: 'Cần ôn ngay',
    masteryLearning: 'Đang tiến bộ',
    masteryMastered: 'Đã vững',
    reviewedCount: (n) => `Đã ôn ${n} lần`,
    errorsHeader: (n) => `Các âm từng đọc sai (${n})`,
    removeNoteAria: 'Xóa khỏi sổ ôn tập',
    practiceNow: 'Ôn Shadowing ngay',
    removeVocabAria: 'Xóa từ vựng',
    practiceRead: 'Luyện đọc',
    sourceShadowing: 'Shadowing',
    sourceCompanion: 'Trò chuyện AI',
    sourceListening: 'Nghe',
    sourceRoleplay: 'Roleplay',
    filterAll: 'Tất cả',
    filterTone: 'Thanh điệu',
    filterInitial: 'Thanh mẫu',
    filterFinal: 'Vận mẫu',
    filterMissing: 'Đọc thiếu',
    noFilterMatches: 'Không có câu nào thuộc nhóm lỗi này.',
  },
  yomitan: {
    dialogAria: 'Từ điển tiếng Trung CC-CEDICT kiểu Yomitan',
    offlineBadge: (k) => `${k}k+ từ offline`,
    closeAria: 'Đóng từ điển',
    noMatches: 'Không tìm thấy mục từ khớp cho',
    compoundBadge: 'Từ ghép',
    listenTitle: 'Nghe phát âm (0.7x)',
    savedTitle: 'Đã lưu từ vựng',
    saveTitle: 'Lưu vào Kho từ vựng',
    shadowTitle: 'Đưa sang Shadowing luyện đọc',
    classifierLabel: 'Lượng từ:',
    aiMeaningLabel: 'Nghĩa tiếng Việt:',
    aiExplainBtn: 'Dịch nghĩa tiếng Việt theo ngữ cảnh (AI)',
    aiExplainError: 'Không thể dịch nghĩa tiếng Việt.',
  },
  grammarQa: {
    dialogAria: 'Hỏi nhanh Gia sư Ngữ pháp AI kiểu Bunpo',
    title: 'Hỏi nhanh Ngữ pháp AI (Bunpo)',
    subtitle: 'Giải thích súc tích bằng tiếng Việt + câu ví dụ có âm thanh & Shadowing ngay',
    closeAria: 'Đóng trợ lý ngữ pháp',
    inputPlaceholder: 'Hỏi bất kỳ mẫu câu hay cách nói tiếng Trung nào...',
    needKey: 'Vui lòng nhập Gemini API Key trong Cài đặt để hỏi Gia sư Ngữ pháp.',
    error: 'Không thể giải đáp lúc này.',
    emptyTitle: 'Bí cấu trúc câu khi đang nói?',
    emptyDesc:
      'Chọn 1 câu hỏi gợi ý ở trên hoặc gõ câu hỏi của bạn để nhận giải thích gọn kiểu Bunpo và luyện phát âm ngay lập tức.',
    youAsked: 'Bạn hỏi:',
    formulaLabel: 'Công thức:',
    commonMistakeLabel: 'Lỗi hay gặp:',
    listenExampleTitle: 'Nghe ví dụ',
    shadowExampleTitle: 'Luyện Shadowing câu này',
    sampleQuestions: [
      'Phân biệt cách dùng 了 (le) và 过 (guo)?',
      'Khi nào dùng 会, 能 và 可以?',
      'Cấu trúc câu chữ 把 (bǎ) dùng thế nào cho tự nhiên?',
      'Quy tắc biến điệu của 一 và 不 khi nói nhanh?',
      'Nói "cho tôi một ly trà sữa ít đá ít đường" tự nhiên nhất sao?',
    ],
  },
  stats: {
    title: 'Bảng Tiến Độ & Phân Tích Phát Âm (Praktika)',
    subtitle: 'Theo dõi chuỗi ngày luyện nói, nhiệm vụ Roleplay và nhóm lỗi cần ưu tiên sửa',
    closeAria: 'Đóng thống kê',
    streakLabel: 'Chuỗi ngày',
    turnsLabel: (today) => `Lượt nói (${today} hôm nay)`,
    avgScoreLabel: 'Điểm TB / 100',
    missionsLabel: 'Nhiệm vụ xong',
    taxonomyTitle: 'Phân bố 4 nhóm lỗi phát âm của bạn',
    errorsRecorded: (n) => `${n} lỗi đã ghi nhận`,
    drillCtaPrefix: 'AI tạo 5 câu Shadowing khắc phục:',
    footerSummary: (notes, vocab) =>
      `Sổ ôn tập: ${notes} câu • Kho từ CC-CEDICT: ${vocab} từ`,
    resetStats: 'Đặt lại thống kê',
    errorMeta: {
      tone: {
        label: 'Thanh điệu (1/2/3/4 & biến điệu)',
        drillFocus: 'Thanh điệu 1/2/3/4 và biến điệu thanh 3 kép, 一, 不',
      },
      initial: {
        label: 'Thanh mẫu (Bật hơi p/t/k/q & uốn lưỡi zh/ch/sh)',
        drillFocus: 'Âm bật hơi p, t, k, c, ch, q và phân biệt uốn lưỡi zh/ch/sh/r với đầu lưỡi z/c/s',
      },
      final: {
        label: 'Vận mẫu (Nguyên âm ü, vần mũi...)',
        drillFocus: 'Nguyên âm tròn môi ü (nü, lü, ju, qu, xu, yu) và các vận mẫu khó',
      },
      missing: {
        label: 'Đọc thiếu âm / Bỏ sót chữ',
        drillFocus: 'Đọc trọn vẹn từng âm tiết rõ ràng, giữ nhịp nói ổn định',
      },
    },
  },
  tts: {
    browserUnsupported: 'Trình duyệt không hỗ trợ phát giọng nói.',
    audioPlayFailed: 'Không thể phát tệp âm thanh TTS vừa tải.',
    neuralErrorFallback: (msg) =>
      `Không thể tải giọng đọc Neural (${msg}). Đang thử giọng dự phòng của hệ thống.`,
    noZhCnAlt: (lang) =>
      `Trình duyệt không có giọng chuẩn zh-CN (đang dùng tạm giọng ${lang}). Mở bằng ứng dụng Desktop để dùng giọng Microsoft Edge Neural & Kafka miễn phí.`,
    noZhCnMissing:
      'Trình duyệt hiện chưa có gói giọng tiếng Trung (zh-CN). Hãy mở bằng ứng dụng Desktop để dùng giọng Trung Quốc Neural bản xứ tích hợp sẵn.',
  },
  karaoke: {
    clickCharTitle: (ch) => `Bấm để nghe chữ "${ch}" (0.7x) • Giữ Shift + Click để tra từ CC-CEDICT`,
  },
  stroke: {
    btnLabel: 'Cách viết & Nét',
    btnHide: 'Ẩn cách viết',
    modalTitle: (word) => `Thứ tự nét & Tập viết chữ “${word}”`,
    tabAnimate: 'Hoạt ảnh nét',
    tabSteps: 'Thứ tự 1→N',
    tabQuiz: 'Tự viết thử',
    strokeCount: (n) => `${n} nét`,
    play: 'Chạy lại',
    loop: 'Lặp liên tục',
    stopLoop: 'Dừng lặp',
    outlineOn: 'Hiện mẫu',
    outlineOff: 'Ẩn mẫu',
    speedSlow: '0.7x Chậm',
    speedNormal: '1.2x Chuẩn',
    stepsHint: 'Nét màu đỏ là nét viết ở bước hiện tại, chấm xanh là điểm đặt bút bắt đầu.',
    quizHint: 'Giữ chuột (hoặc bút cảm ứng) vẽ từng nét đúng chiều và thứ tự trong ô Mi-zi-ge.',
    quizProgress: (done, total) => `Nét ${done} / ${total}`,
    quizMistakes: (n) => `Sai: ${n}`,
    quizReset: 'Viết lại',
    quizCompleted: (mistakes) =>
      mistakes === 0
        ? 'Xuất sắc! Bạn viết đúng 100% thứ tự nét không sai nét nào!'
        : `Hoàn thành chữ! (Số lần lệch nét: ${mistakes})`,
    loading: 'Đang tải dữ liệu nét viết...',
    unavailable: (ch) => `Chưa có dữ liệu nét viết cho ký tự “${ch}”.`,
    radicalLegend: 'Bộ thủ được tô màu xanh ngọc',
  },
  updater: {
    bannerAvailable: (v) => `Đã có phiên bản mới v${v} trên GitHub Releases!`,
    bannerDownloading: (v, pct) => `Đang tải bản cập nhật v${v} (${pct}%)...`,
    bannerDownloaded: (v) => `Đã tải xong v${v} — sẵn sàng cập nhật (giữ nguyên toàn bộ dữ liệu học).`,
    downloadBtn: 'Tải cập nhật ngay',
    restartInstallBtn: 'Khởi động lại & Cập nhật',
    manualReleaseLink: 'Tải .exe từ GitHub',
    settingsSectionTitle: 'Phiên bản ứng dụng & Tự động cập nhật (GitHub Releases)',
    currentVersion: (v) => `Phiên bản hiện tại: v${v}`,
    checkBtn: 'Kiểm tra cập nhật',
    checking: 'Đang kiểm tra...',
    upToDate: 'Bạn đang dùng phiên bản mới nhất!',
    devModeNotice:
      'Tính năng tự động cập nhật trong app hoạt động khi cài đặt từ file Setup .exe phát hành trên GitHub Releases.',
    errorPrefix: 'Không thể kiểm tra cập nhật:',
    githubRepoLink: 'Mở trang GitHub Releases',
  },
};

const EN: UiTranslations = {
  appTitle: 'AI Chinese Speaking Tutor — Mandarin Pronunciation & Conversation Coach',
  brandSubtitle: 'Hold Shift + Click / Hover any Hanzi for offline CC-CEDICT lookup',
  navAriaLabel: 'Practice modes',
  tabs: {
    shadowing: 'Shadowing',
    listening: 'Listening',
    roleplay: 'Roleplay',
    companion: 'AI Companion',
    notebook: 'Notebook',
    shadowingShort: 'Shadow',
    listeningShort: 'Listen',
    roleplayShort: 'Roleplay',
    companionShort: 'AI Chat',
    notebookShort: 'Review',
  },
  header: {
    statsTooltip: 'Progress Dashboard & Daily Streak',
    grammarQaTooltip: 'Quick AI Grammar Tutor (Bunpo-style)',
    grammarBtn: 'Grammar',
    lookupToggleTooltip: 'Toggle Tap-to-Lookup mode for offline CC-CEDICT & stroke order',
    lookupModeActiveBanner:
      'Tap-to-Lookup active — tap any Chinese character for offline CC-CEDICT & stroke order (or long-press any Hanzi anytime).',
    themeLight: 'Switch to Light Mode',
    themeDark: 'Switch to Dark Mode',
    settings: 'Settings',
    apiKey: 'API Key',
    langSwitchTooltip: 'Switch UI & AI feedback language (Vietnamese / English)',
  },
  common: {
    cancel: 'Cancel',
    close: 'Close',
    hide: 'Hide',
    undo: 'Undo',
    delete: 'Delete',
    save: 'Save',
    listen: 'Listen',
    stopListening: 'Stop',
    loadingAudio: 'Loading...',
    listenSample: 'Listen',
    listenSlow: 'Listen (0.7x)',
    practiceShadowing: 'Shadowing',
    points: 'pts',
    all: 'All',
    noApiKeyShort: 'Missing API Key',
    openSettings: 'Open Settings',
    shiftClickHintPrefix: 'Hold',
    shiftClickHintSuffix: '+ Click/Hover any Hanzi for CC-CEDICT lookup',
  },
  errorTypes: {
    none: 'Accurate',
    tone: 'Tone error',
    initial: 'Initial consonant error',
    final: 'Final vowel error',
    missing: 'Missing syllable',
  },
  toneLabels: {
    1: 'Tone 1 (━)',
    2: 'Tone 2 (╱)',
    3: 'Tone 3 (∨)',
    4: 'Tone 4 (╲)',
    5: 'Neutral (·)',
  },
  strictness: {
    flow: 'Flow',
    balanced: 'Balanced',
    strict: 'Strict',
    flowLong: 'Relaxed (Flow)',
    balancedLong: 'Balanced',
    strictLong: 'Strict Coach',
    roleplayPrefix: 'Coach:',
  },
  difficulty: {
    hsk12: 'HSK 1–2 (Slow)',
    hsk3: 'HSK 3 (Natural)',
    native: 'Native',
  },
  settings: {
    title: 'Gemini AI & Mandarin Voice Settings',
    subtitle: 'Local BYOK stored in localStorage • Free Edge Neural TTS & Fish Audio Kafka',
    closeAria: 'Close settings',
    languageSectionTitle: 'Interface & AI Feedback Language',
    languageSectionDesc: 'Applies to all UI text, pronunciation tips, grammar explanations, and AI translations.',
    langVi: 'Tiếng Việt',
    langViSub: 'Vietnamese UI & phonetic tips tailored for Vietnamese speakers',
    langEn: 'English',
    langEnSub: 'Full English UI & AI Mandarin coaching feedback',
    geminiKeyLabel: 'Gemini API Key (Pronunciation Audit & Chat)',
    getKeyPrefix: 'Get your API Key at',
    showKey: 'Show API key',
    hideKey: 'Hide API key',
    modelLabel: 'Gemini Model Name',
    defaultBadge: 'Default',
    recommendedBadge: 'Recommended • Free',
    freeTierBadge: 'Stable • Free',
    paidBadge: 'Paid Tier',
    modelHint:
      'Recommended: gemini-4-hydrogen (Free Tier supported, >5x less hallucination than 3.8 Flash). gemini-4-neon / carbon require a Paid API key.',
    ttsTitle: 'Chinese Native Voice (TTS & Kafka Voice)',
    testVoice: 'Test voice',
    webBrowserNotice:
      'You are running in a standard web browser. Launch the Desktop App to unlock free Microsoft Edge Neural Chinese voices and Fish Audio Kafka without CORS limits.',
    edgeTitle: 'Microsoft Edge Neural',
    edgeSub: '100% Free • No key needed • Native Mandarin voices',
    fishTitle: 'Fish Audio (Kafka Voice)',
    fishSub: 'Supports Kafka (卡芙卡) voice & free s3-pro-free tier',
    edgeVoicePrimary: 'Choose Native Chinese Voice (Edge Neural)',
    edgeVoiceFallback: 'Fallback Edge Neural voice (if Fish Audio hits quota)',
    fishKeyLabel: 'Fish Audio API Key',
    fishKeyPlaceholder: 'Enter Fish Audio API Key...',
    fishGetKeyPrefix: 'Get a key at',
    fishVoiceIdLabel: 'Voice Model ID',
    fishUseKafkaId: 'Use Kafka ID',
    fishModelLabel: 'Fish Audio Model',
    fishModelFree: 's3-pro-free (Free Fair-Use)',
    fishModelPaid: 's3-pro (Paid • Ultra-fast)',
    yomitanSectionTitle: 'Yomitan Dictionary (CC-CEDICT) & Coaching Strictness',
    shiftHoverTitle: 'Enable Shift + Hover instant lookup (Yomitan-style)',
    shiftHoverSub: 'Turn off if you prefer triggering the dictionary via Shift + Click only.',
    strictnessTitle: 'Correction strictness in Roleplay & AI Companion (Praktika)',
    securityPrefix: 'Privacy note:',
    securityBody:
      'Your API keys are stored locally on your machine (localStorage) and are never sent to any third-party proxy server.',
    clearKeys: 'Clear API Keys',
    saveBtn: 'Save settings',
  },
  recorder: {
    needApiKey: 'Add your Gemini API Key so the AI tutor can listen and grade your Mandarin.',
    enterApiKeyNow: 'Enter API Key',
    waveform: 'Waveform',
    pitchF0: 'Pitch Contour (F0)',
    waveformAria: 'Real-time recording waveform',
    pitchAria: 'Real-time F0 tone pitch contour chart',
    pitchMeasuring: 'Tracking live F0 pitch contour...',
    pitchIdle: 'Start recording to visualize your live rising & falling tone curve',
    analyzingDefault: 'AI Tutor is analyzing your tones & pronunciation...',
    recordingSpaceHeld: 'Recording (release Space to submit)...',
    recordingClickStop: 'Recording... Click again to stop',
    ready: 'Ready to record',
    minSecHint: (min) => `Min ${min}s • Auto silence filter`,
    autoStopHint: (max) => `Auto-stops at ${max}s`,
    stopAndGradeAria: 'Stop recording and evaluate',
    startRecordAria: 'Start recording',
    cancelRecordAria: 'Cancel current recording',
    cancelBtn: 'Cancel (Esc)',
    holdSpace: 'Hold Spacebar',
    hintRecording: '• Press Cancel or Esc to discard recording',
    hintIdle: 'or click the mic button to start / stop',
    mobileHintRecording: 'Tap stop to grade • Tap Cancel to discard',
    mobileHintIdle: 'Tap mic to speak • Tap again to grade',
    cancelledNotice: 'Recording cancelled — nothing was sent to AI.',
    errNoMediaDevices: 'This browser does not support microphone capture (MediaDevices API).',
    errNoMediaRecorder: 'This browser does not support the MediaRecorder API.',
    errTooShort: (sec, min) =>
      `Recording too short (${sec}s < ${min}s). Please speak clearly and a bit longer.`,
    errSilence:
      'No voice detected (mic input was silent or too quiet). Please check your microphone and speak louder.',
    errNoChunks: 'No audio data captured. Please check your microphone and try again.',
    errEmptyBlob: 'Recorded audio was empty. Please try recording again.',
    errGeneric: 'An error occurred during recording. Please try again.',
    errPermission: 'Microphone permission was denied. Please allow microphone access in system settings.',
    errNoMic: 'No microphone device was found on your device.',
    errMicBusy:
      'Your microphone is currently busy or used by another app. Close other audio apps and try again.',
    errStartFailed: 'Could not start microphone. Please check your audio input device.',
  },
  compareBar: {
    stopYourVoice: 'Stop your voice',
    playYourVoice: 'Replay your voice',
    loadingVoice: 'Loading voice...',
    playingSample: 'Playing native',
    playSample: 'Native audio',
    savedNotebook: 'Saved to notebook',
    saveNotebook: 'Save to notebook',
  },
  evaluation: {
    scoreGreat: 'Excellent pronunciation',
    scoreGood: 'Good — minor tweaks needed',
    scorePractice: 'Needs more tone practice',
    resultTitle: 'Pronunciation & Tone Evaluation',
    grammarErrorTitle: 'Grammar Fix & Native Phrasing',
    grammarOkTitle: 'Grammar Notes & Native Phrasing',
    correctedLabel: 'Corrected Mandarin',
    combinedAccurateLabel: 'Accurate & Natural Mandarin',
    listenCorrectedAria: 'Listen to corrected sentence',
    nativeLabel: 'Natural Native Expression',
    listenNativeAria: 'Listen to native expression',
    aiReplyTitle: 'AI Tutor Reply',
    listenAiReplyAria: 'Listen to AI Tutor reply',
    rubyTitle: 'Syllable-by-Syllable Audit (Hanzi & Pinyin)',
    rubyEmpty: 'No clear Mandarin syllables were recognized in this recording.',
    rubyAllGood: (count) => `All ${count} syllables accurate`,
    rubyErrors: (errors, total) => `${errors}/${total} to fix — click red characters for details`,
    rubyDetailAria: 'Syllable pronunciation details',
    listenSyllable: 'Hear syllable (0.7x)',
    youSaid: 'Heard:',
    standard: 'Target:',
    unclear: '(unclear)',
    mouthTipLabel: 'Articulation tip:',
    validSandhiBadge: 'Valid sandhi',
    closeDetailAria: 'Close syllable details',
  },
  shadowing: {
    pickTitle: 'Shadowing Drills',
    mobilePickOpen: 'Switch drill / AI Generator',
    mobilePickClose: 'Hide drill list',
    aiGenBtn: 'AI Drills',
    customBtn: 'Custom',
    genCardTitle: (level) => `Generate 5 New Shadowing Drills (HSK ${level})`,
    genTopicPlaceholder: 'Topic: ordering food, travel, team meeting...',
    genWeaknessPlaceholder: 'Phonetic focus (e.g. aspirated q/p, double 3rd tones)',
    genLoading: 'Generating 5 drills...',
    genSubmit: 'Generate 5 Drills',
    genNeedKey: 'Please add your Gemini API Key in Settings to generate new drills.',
    genError: 'Could not generate shadowing drills.',
    customLabel: 'Enter any Mandarin sentence to practice (Hanzi)',
    customPlaceholder: 'Example: 请给我一杯冰美式咖啡，谢谢。',
    customNote:
      'Gemini automatically analyzes standard Pinyin (including tone sandhi for 3rd tone, 一, 不) and audits every syllable.',
    customBadge: 'Custom Sentence',
    emptyTarget: 'No target Chinese sentence yet',
    listenFirst: 'Listen first',
    phoneticTipLabel: 'Pronunciation focus:',
    needKeyToGrade: 'Missing Gemini API Key. Open Settings to add your key and try again.',
    needTargetText: 'Please select or enter a Chinese sentence before recording.',
    analyzeError: 'Could not analyze audio.',
    deleteCustomAria: 'Delete AI-generated sentence',
    weaknessDefaultTopic: 'Targeted pronunciation drill for frequent errors',
  },
  listening: {
    headerTitle: 'Listening & Tone-Pair Gym (guide.tengu.fi)',
    headerSub:
      'Train your ear on 20 Tone-Pair Drills and 98%-Input Extensive Listening (Audio-First → Hanzi without Pinyin → Shift+Click CC-CEDICT)',
    tabTonePairs: 'Tone-Pair Drills (4×4)',
    tabExtensive: 'Extensive Listening (98% Input)',
    drillCounter: (idx, total) => `Word ${idx} / ${total} • Blind Tone Recognition`,
    playTwoSyllable: (rate) => `Play 2-Syllable Word (${rate}x)`,
    shiftClickTip: '(Tip: hold Shift + Click Hanzi for full CC-CEDICT dictionary entry)',
    blindPrompt:
      'Hanzi & Pinyin are hidden so you truly train your ear. Listen first, then pick the tone for each syllable below!',
    syllable1Label: 'Syllable 1 (Tone 1 – 4)',
    syllable2Label: 'Syllable 2 (Tone 1 – 4 or Neutral)',
    checkAnswer: 'Check Tone Pair',
    correctMsg: (t1, t2Label) => `Spot on! Tone pair ${t1} – ${t2Label}`,
    wrongMsg: (t1, t2Label) => `Not quite! Correct answer is Tone ${t1} + ${t2Label}`,
    toneNeutralShort: 'Neutral',
    toneNeutralFull: 'Neutral tone',
    toneNumber: (n) => `Tone ${n}`,
    sandhiNoteLabel: 'Tone sandhi note:',
    nextWord: 'Next word',
    randomWord: 'Random',
    shadowThisWord: 'Shadow this word',
    heatmapTitle: '4×4 Tone-Pair Accuracy Heatmap',
    heatmapSub: 'Row = 1st syllable tone • Column = 2nd syllable tone. Click any cell to drill that pair!',
    neutralCol: '5th',
    tenguTipLabel: 'Method from guide.tengu.fi:',
    tenguTipBody:
      'Learners most often confuse 2–3 / 3–2 and 1–4 / 4–1 pairs. Doing 10 minutes of blind tone-pair ear training daily before Shadowing builds effortless pitch perception.',
    storyLibraryTitle: 'Extensive Listening Library',
    aiStoryTitle: 'AI Generate Story by Topic',
    aiStoryPlaceholder: 'e.g. Taipei night market, Adopting a cat...',
    aiStoryBtn: 'Generate Story',
    aiStoryNeedKey: 'Add your Gemini API Key in Settings to generate a new listening story.',
    aiStoryError: 'Could not generate a new story.',
    deleteStoryAria: 'Delete custom story',
    playFullStory: 'Play Full Audio',
    stopFullStory: 'Stop Audio',
    stageBlind: '1. Blind Audio',
    stageHanzi: '2. Hanzi Only (No Pinyin)',
    stageFull: '3. Pinyin & Translation',
    blindCardTitle: 'Audio-First Blind Mode',
    blindCardBody:
      'Click “Play Full Audio” 1–2 times before looking at the text so your ear adapts to natural rhythm and tones. Then switch to 2. Hanzi Only and Shift+Click unfamiliar words.',
    listenLineTitle: 'Play this line',
    shadowLineTitle: 'Practice this line in Shadowing',
    quizTitle: (count) => `Comprehension Check (${count} questions)`,
    explanationLabel: 'Explanation:',
  },
  roleplay: {
    createAiBtn: 'New AI Roleplay',
    missionsProgress: (done, total) => `Missions ${done}/${total}`,
    emptyCustomTitle: 'No AI-generated scenarios yet',
    emptyCustomDesc:
      'Click “New AI Roleplay” to turn any topic or photo into a custom conversation with 3 missions and Bunpo grammar cards.',
    strictnessAria: 'Correction strictness',
    autoSpeak: 'Auto-speak',
    resetBtn: 'Reset',
    youSpoke: 'You said',
    listenTurnAria: 'Play this line',
    redoBtn: 'Redo',
    deleteTurnBtn: 'Delete turn',
    rollbackBtn: 'Rollback here',
    hintsTitle: (title) => `Reply ideas (${title})`,
    emptyEvalTitle: 'Detailed Pronunciation & Grammar Audit',
    emptyEvalDesc:
      'Review the Bunpo Context & Grammar card above, then press Mic or hold Space to complete all 3 missions!',
    deleteScenarioAria: 'Delete custom scenario',
    redoNotice: (zh) => `Removed "${zh}" and later turns so you can re-record.`,
    redoBanner: 'Redo mode active — click Mic or hold Space to record your new response.',
    rollbackNotice: 'Rolled conversation back to this AI turn.',
    needApiKey: 'Missing Gemini API Key. Open Settings to add your key and try again.',
    analyzeError: 'Could not analyze conversation turn.',
    unclearSpeech: '(Unclear Mandarin speech)',
    missionsTab: (done, total) => `Missions (${done}/${total})`,
    bunpoTab: 'Context & Grammar (Bunpo)',
    contextLabel: 'Scene:',
    yourRoleLabel: (role) => `(Your role: ${role})`,
    allMissionsDone: (total) => `Awesome! You completed all ${total}/${total} missions in this scenario!`,
    keyVocabTitle: 'Key Scene Vocabulary (hold Shift+Click for CC-CEDICT)',
    grammarNotesTitle: 'Practical Grammar Patterns (Bunpo Context)',
    listenExampleTitle: 'Listen to example',
    shadowExampleTitle: 'Practice example in Shadowing',
    genModalTitle: 'Generate Custom AI Roleplay',
    genModalSub: 'Creates a rich scene, 3 Praktika missions, key vocab & Bunpo grammar notes',
    genCloseAria: 'Close Roleplay generator',
    genTopicLabel: 'Roleplay scenario idea',
    genSurpriseBtn: 'Surprise Me',
    genTopicPlaceholder:
      'e.g. Negotiating rent near a Shanghai subway station, Reporting lost luggage at Beijing Airport, Talking about games with a Chinese friend...',
    genLevelLabel: 'Target Level',
    genCategoryLabel: 'Category',
    genImageLabel: 'Optional: Upload scene photo (Menu, Map, Resume, Product...)',
    genPickImage: 'Choose Image',
    genRemoveImage: 'Remove',
    genImageAlt: 'Roleplay scene preview',
    genImageInvalid: 'Please select an image file (PNG, JPG, WebP).',
    genNeedKey: 'Add your Gemini API Key before generating an AI Roleplay scenario.',
    genError: 'Could not generate a new scenario.',
    genLoading: 'AI is crafting your scenario...',
    genSubmitBtn: 'Create Roleplay Scenario',
  },
  companion: {
    fishActive: 'Fish Audio Kafka Voice',
    edgeFallbackKafka: 'Edge Neural (Kafka-ready)',
    messagesCount: (n) => `${n} msgs`,
    memoryCount: (n) => `${n} memories`,
    statusListening: 'Listening closely to your Mandarin...',
    statusAnalyzing: 'Analyzing tones & crafting a reply...',
    statusSpeaking: 'Speaking to you in Mandarin...',
    statusReady: 'Ready for Mandarin voice chat',
    autoSpeak: 'Auto-speak',
    pinyin: 'Pinyin',
    translationToggle: 'English',
    attachImage: 'Attach Photo',
    newChat: 'New Chat',
    newChatTitle: 'Start fresh conversation (keeps long-term AI memory)',
    attachedImageTitle: 'Context Photo Attached (Praktika Multimodal)',
    attachedImageDesc: (nameZh) =>
      `Speak in Mandarin about this photo — ${nameZh} will see it and chat with you!`,
    attachedImageAlt: 'Attached context photo',
    kafkaBannerPrefix: 'Currently using free',
    kafkaBannerMid: 'voice. Add a Fish Audio API Key (free',
    kafkaBannerSuffix: 'tier available) to unlock authentic Kafka (卡芙卡) Voice!',
    enableKafkaBtn: 'Enable Kafka Voice',
    youLabel: 'You',
    listenMsgAria: 'Play message',
    slowTitle: 'Slow 0.7x',
    redoBtn: 'Redo',
    deleteTurnBtn: 'Delete',
    hideEval: 'Hide audit',
    showEval: 'Audit tones',
    rollbackMemoryBtn: 'Rollback conversation & memory here',
    analyzingBy: (name) => `${name} is listening and thinking of a reply...`,
    memoryTitle: (nameZh, count) => `${nameZh}'s Memory (${count})`,
    clearAllMemory: 'Clear all',
    clearAllMemoryTitle: 'Clear both chat history and all long-term memories',
    memoryDesc:
      'AI automatically remembers your name, hobbies, and goals across sessions. Rolling back or redoing a turn restores memory to that exact checkpoint.',
    memoryEmpty: 'No saved memories yet. Introduce your name or hobbies while chatting!',
    removeMemoryAria: 'Remove memory',
    addMemoryPlaceholder: 'Add a memory (e.g. My name is...)',
    addMemoryAria: 'Add memory',
    settingsCardTitle: 'Conversation Controls',
    aiLevelLabel: 'AI Mandarin Level',
    strictnessLabel: 'Coaching Strictness (Praktika)',
    voiceSpeedLabel: (nameZh) => `${nameZh}'s Voice Speed`,
    speedSlow: '0.7x (Clear & Slow)',
    speedNormal: '1.0x (Natural)',
    iceBreakersTitle: (nameZh) => `Ice-breakers with ${nameZh}`,
    listenSampleBtn: 'Listen',
    redoNotice: (zh) => `Undid "${zh}" and memories from that turn so you can re-record.`,
    redoBanner: (nameZh) =>
      `Redo mode active with ${nameZh} — click Mic or hold Space to speak again.`,
    rollbackNotice: (nameZh) => `Rolled ${nameZh}'s chat and memory back to the chosen turn.`,
    needApiKey: 'Missing Gemini API Key. Open Settings to add your key and try again.',
    analyzeError: 'Could not connect to AI companion.',
    unclearSpeech: '(Unclear Mandarin speech)',
    undoDeleteLabel: 'Deleted turn and restored memory.',
    undoRedoLabel: 'Rewound before the selected turn so you can speak again.',
    undoRollbackLabel: 'Rolled conversation & AI memory back to selected checkpoint.',
    undoResetKeepMem: 'Started a fresh chat (long-term AI memory preserved).',
    undoResetClearMem: 'Cleared full chat history and memory for this persona.',
  },
  notebook: {
    tabSentences: (n) => `SRS Sentences (${n})`,
    tabVocab: (n) => `CC-CEDICT Vocab (${n})`,
    clearAll: 'Clear all',
    emptySentencesTitle: 'Your SRS Notebook is empty',
    emptySentencesDesc:
      'After grading your pronunciation in Shadowing, Roleplay, or AI Companion, click “Save to notebook” to track SRS mastery here.',
    emptyVocabTitle: 'No saved CC-CEDICT words yet',
    emptyVocabDesc:
      'Anywhere in the app, hold Shift + Click or Hover on any Chinese character to open the Yomitan popup and bookmark words!',
    masteryNew: 'Review due',
    masteryLearning: 'Improving',
    masteryMastered: 'Mastered',
    reviewedCount: (n) => `Reviewed ${n}×`,
    errorsHeader: (n) => `Past pronunciation errors (${n})`,
    removeNoteAria: 'Remove from notebook',
    practiceNow: 'Practice Shadowing',
    removeVocabAria: 'Delete word',
    practiceRead: 'Practice',
    sourceShadowing: 'Shadowing',
    sourceCompanion: 'AI Companion',
    sourceListening: 'Listening',
    sourceRoleplay: 'Roleplay',
    filterAll: 'All',
    filterTone: 'Tones',
    filterInitial: 'Initials',
    filterFinal: 'Finals',
    filterMissing: 'Missing',
    noFilterMatches: 'No saved sentences match this error category.',
  },
  yomitan: {
    dialogAria: 'Yomitan-style offline CC-CEDICT Chinese dictionary',
    offlineBadge: (k) => `${k}k+ offline`,
    closeAria: 'Close dictionary',
    noMatches: 'No dictionary entry found for',
    compoundBadge: 'Compound',
    listenTitle: 'Hear pronunciation (0.7x)',
    savedTitle: 'Saved to Vocabulary',
    saveTitle: 'Save to Vocabulary',
    shadowTitle: 'Send to Shadowing',
    classifierLabel: 'Classifier:',
    aiMeaningLabel: 'Contextual Nuance:',
    aiExplainBtn: 'Explain context & usage nuance (AI)',
    aiExplainError: 'Could not generate AI explanation.',
  },
  grammarQa: {
    dialogAria: 'Quick Bunpo-style AI Grammar Tutor',
    title: 'Quick AI Grammar Tutor (Bunpo)',
    subtitle: 'Concise explanations in English + audio examples & 1-click Shadowing',
    closeAria: 'Close grammar drawer',
    inputPlaceholder: 'Ask any Chinese grammar or phrasing question...',
    needKey: 'Add your Gemini API Key in Settings to ask the AI Grammar Tutor.',
    error: 'Could not get a grammar answer right now.',
    emptyTitle: 'Stuck on a Mandarin pattern?',
    emptyDesc:
      'Pick a sample question above or type your own to get a crisp Bunpo-style breakdown and practice saying it immediately.',
    youAsked: 'You asked:',
    formulaLabel: 'Formula:',
    commonMistakeLabel: 'Common pitfall:',
    listenExampleTitle: 'Listen to example',
    shadowExampleTitle: 'Shadow this sentence',
    sampleQuestions: [
      'Difference between 了 (le) and 过 (guo)?',
      'When to use 会, 能, and 可以?',
      'How do native speakers use 把 (bǎ) naturally?',
      'Tone sandhi rules for 一 and 不 in fast speech?',
      'Most natural way to order less-ice, less-sugar milk tea?',
    ],
  },
  stats: {
    title: 'Progress & Pronunciation Analytics (Praktika)',
    subtitle: 'Track your speaking streak, Roleplay missions, and top pronunciation weaknesses',
    closeAria: 'Close stats modal',
    streakLabel: 'Day Streak',
    turnsLabel: (today) => `Turns (${today} today)`,
    avgScoreLabel: 'Avg Score / 100',
    missionsLabel: 'Missions Done',
    taxonomyTitle: 'Your 4 Pronunciation Error Categories',
    errorsRecorded: (n) => `${n} errors logged`,
    drillCtaPrefix: 'AI Generate 5 Shadowing Drills for:',
    footerSummary: (notes, vocab) =>
      `SRS Notebook: ${notes} sentences • CC-CEDICT Vocab: ${vocab} words`,
    resetStats: 'Reset stats',
    errorMeta: {
      tone: {
        label: 'Tones (1/2/3/4 & Tone Sandhi)',
        drillFocus: 'Mandarin tones 1/2/3/4 and tone sandhi for double 3rd tone, 一, and 不',
      },
      initial: {
        label: 'Initials (Aspirated p/t/k/q & Retroflex zh/ch/sh)',
        drillFocus: 'Aspirated consonants p, t, k, c, ch, q and retroflex zh/ch/sh/r vs z/c/s',
      },
      final: {
        label: 'Finals (Rounded vowel ü, nasal endings...)',
        drillFocus: 'Rounded vowel ü (nü, lü, ju, qu, xu, yu) and tricky compound finals',
      },
      missing: {
        label: 'Missing / Skipped Syllables',
        drillFocus: 'Pronouncing every syllable cleanly at a steady natural rhythm',
      },
    },
  },
  tts: {
    browserUnsupported: 'This browser does not support speech synthesis.',
    audioPlayFailed: 'Could not play the synthesized TTS audio.',
    neuralErrorFallback: (msg) =>
      `Could not load Neural TTS (${msg}). Falling back to system voice.`,
    noZhCnAlt: (lang) =>
      `No exact zh-CN browser voice found (using ${lang}). Open the Desktop App for free Microsoft Edge Neural & Kafka voices.`,
    noZhCnMissing:
      'No Chinese (zh-CN) browser voice is installed. Open the Desktop App to use built-in Microsoft Edge Neural native voices.',
  },
  karaoke: {
    clickCharTitle: (ch) => `Click to hear "${ch}" (0.7x) • Hold Shift + Click for CC-CEDICT`,
  },
  stroke: {
    btnLabel: 'Stroke Order',
    btnHide: 'Hide Strokes',
    modalTitle: (word) => `Stroke Order & Writing Practice: “${word}”`,
    tabAnimate: 'Animate',
    tabSteps: 'Steps 1→N',
    tabQuiz: 'Practice',
    strokeCount: (n) => `${n} strokes`,
    play: 'Replay',
    loop: 'Loop',
    stopLoop: 'Stop loop',
    outlineOn: 'Outline on',
    outlineOff: 'Outline off',
    speedSlow: '0.7x Slow',
    speedNormal: '1.2x Normal',
    stepsHint: 'Red marks the active stroke for each step; green dot marks the starting point.',
    quizHint: 'Draw each stroke in order inside the calligraphy grid with your mouse or stylus.',
    quizProgress: (done, total) => `Stroke ${done} / ${total}`,
    quizMistakes: (n) => `Mistakes: ${n}`,
    quizReset: 'Reset',
    quizCompleted: (mistakes) =>
      mistakes === 0
        ? 'Flawless! You wrote every stroke in perfect order!'
        : `Character complete! (${mistakes} minor misses)`,
    loading: 'Loading stroke data...',
    unavailable: (ch) => `No stroke data available for “${ch}”.`,
    radicalLegend: 'Radical strokes highlighted in jade',
  },
  updater: {
    bannerAvailable: (v) => `New version v${v} is available on GitHub Releases!`,
    bannerDownloading: (v, pct) => `Downloading update v${v} (${pct}%)...`,
    bannerDownloaded: (v) => `Update v${v} is ready — restart to upgrade (all your data stays intact).`,
    downloadBtn: 'Download Update',
    restartInstallBtn: 'Restart & Install',
    manualReleaseLink: 'GitHub .exe',
    settingsSectionTitle: 'App Version & Auto-Updates (GitHub Releases)',
    currentVersion: (v) => `Installed version: v${v}`,
    checkBtn: 'Check for Updates',
    checking: 'Checking...',
    upToDate: 'You are up to date!',
    devModeNotice:
      'In-app auto-updater activates when running the installed Windows Setup (.exe) from GitHub Releases.',
    errorPrefix: 'Update check failed:',
    githubRepoLink: 'Open GitHub Releases',
  },
};

export const TRANSLATIONS: Record<UiLanguage, UiTranslations> = {
  vi: VI,
  en: EN,
};

export function getT(lang: UiLanguage): UiTranslations {
  return TRANSLATIONS[lang] ?? VI;
}
