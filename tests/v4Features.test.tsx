import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BunpoContextCard } from '../src/components/BunpoContextCard';
import {
  COMPANION_PERSONAS,
  ROLEPLAY_SCENARIOS,
  SHADOWING_SENTENCES,
} from '../src/data/curriculum';
import { EXTENSIVE_LISTENING_STORIES, TONE_PAIR_DRILLS } from '../src/data/listeningData';
import {
  applyPracticeToStats,
  applySrsReviewToNote,
  createDefaultStats,
  loadTutorSettings,
  saveTutorSettings,
  useTutorStorage,
} from '../src/hooks/useTutorStorage';
import {
  localizePersona,
  localizeScenario,
  localizeSentence,
  localizeStory,
  localizeTonePair,
} from '../src/i18n/contentEn';
import { getT } from '../src/i18n/translations';
import { buildTutorSystemPrompt, parseAndValidateEvaluation } from '../src/services/geminiAudio';
import { parseGeneratedRoleplayScenario } from '../src/services/geminiGenerators';
import type { ReviewNoteItem, TutorEvaluationResult } from '../src/types/tutor';
import { comparePinyinPronunciation } from '../src/utils/pinyinAnalyzer';

describe('v4 features: Bunpo Context, Praktika Missions, Listening & SRS Stats', () => {
  it('provides 8 built-in Roleplay scenarios with Bunpo grammar/vocab and 3 Praktika missions each', () => {
    expect(ROLEPLAY_SCENARIOS).toHaveLength(8);
    for (const s of ROLEPLAY_SCENARIOS) {
      expect(s.missions).toHaveLength(3);
      expect(s.keyVocab.length).toBeGreaterThanOrEqual(3);
      expect(s.grammarNotes.length).toBeGreaterThanOrEqual(2);
      expect(s.preferredEdgeVoice).toBeTruthy();
    }
  });

  it('provides 20+ Tone-Pair drills and HSK 1-3 Extensive Listening stories', () => {
    expect(TONE_PAIR_DRILLS.length).toBeGreaterThanOrEqual(20);
    expect(EXTENSIVE_LISTENING_STORIES.some((s) => s.level === 1)).toBe(true);
    expect(EXTENSIVE_LISTENING_STORIES.some((s) => s.level === 2)).toBe(true);
    expect(EXTENSIVE_LISTENING_STORIES.some((s) => s.level === 3)).toBe(true);
  });

  it('parses AI-generated Roleplay scenarios cleanly', () => {
    const raw = JSON.stringify({
      titleVi: 'Báo mất hành lý ở sân bay',
      titleZh: '行李丢失',
      subtitleVi: 'Trình báo mất vali tại sân bay Bắc Kinh.',
      sceneDescriptionVi: 'Bạn vừa đáp xuống Bắc Kinh nhưng không thấy vali.',
      aiRoleVi: 'Nhân viên hỗ trợ hành lý',
      aiRoleZh: '机场工作人员',
      userRoleVi: 'Hành khách bị thất lạc vali',
      userGoalVi: 'Mô tả vali và để lại thông tin liên hệ.',
      preferredEdgeVoice: 'zh-CN-XiaoxiaoNeural',
      missions: ['Báo mất hành lý', 'Mô tả màu sắc vali', 'Để lại địa chỉ khách sạn'],
      keyVocab: [{ zh: '行李', pinyin: 'xíngli', vi: 'hành lý' }],
      grammarNotes: [
        {
          pattern: '我的...不见了',
          pinyin: 'Wǒ de ... bújiàn le',
          explanationVi: 'Dùng khi đồ đạc bị mất.',
          exampleZh: '我的黑色行李箱不见了。',
          examplePinyin: 'Wǒ de hēisè xínglixiāng bújiàn le.',
          exampleVi: 'Vali màu đen của tôi bị mất rồi.',
        },
      ],
      openingMessage: {
        zh: '您好，请问需要什么帮助？',
        pinyin: 'Nínhǎo, qǐngwèn xūyào shénme bāngzhù?',
        vi: 'Xin chào, bạn cần hỗ trợ gì ạ?',
      },
      starterHints: [
        {
          zh: '你好，我的行李不见了。',
          pinyin: 'Nǐ hǎo, wǒ de xíngli bújiàn le.',
          vi: 'Xin chào, hành lý của tôi bị mất rồi.',
        },
      ],
    });

    const scenario = parseGeneratedRoleplayScenario(raw, 'travel', 'HSK 3');
    expect(scenario.isCustom).toBe(true);
    expect(scenario.titleZh).toBe('行李丢失');
    expect(scenario.missions).toHaveLength(3);
    expect(scenario.grammarNotes[0].exampleZh).toBe('我的黑色行李箱不见了。');
  });

  it('updates practice streak, missions, error taxonomy, and SRS mastery accurately', () => {
    const evalSample: TutorEvaluationResult = {
      overall_score: 88,
      tokens: [
        { hanzi: '你', expected_pinyin: 'nǐ', heard_pinyin: 'ní', is_correct: true, error_type: 'none', tip_vi: '' },
        { hanzi: '好', expected_pinyin: 'hǎo', heard_pinyin: 'hào', is_correct: false, error_type: 'tone', tip_vi: '' },
        { hanzi: '请', expected_pinyin: 'qǐng', heard_pinyin: 'jǐng', is_correct: false, error_type: 'initial', tip_vi: '' },
      ],
      grammar_feedback: {
        has_error: false,
        corrected_zh: '你好请',
        corrected_pinyin: 'nǐ hǎo qǐng',
        native_zh: '你好请',
        native_pinyin: 'nǐ hǎo qǐng',
        explanation_vi: '',
      },
      ai_reply: { zh: '好', pinyin: 'hǎo', vi: 'Tốt' },
    };

    const stats1 = applyPracticeToStats(createDefaultStats(), evalSample, 2, new Date('2026-12-27T10:00:00'));
    expect(stats1.streakDays).toBe(1);
    expect(stats1.todayCount).toBe(1);
    expect(stats1.completedMissionsCount).toBe(2);
    expect(stats1.errorCounts.tone).toBe(1);
    expect(stats1.errorCounts.initial).toBe(1);

    const stats2 = applyPracticeToStats(stats1, evalSample, 1, new Date('2026-12-28T10:00:00'));
    expect(stats2.streakDays).toBe(2);
    expect(stats2.completedMissionsCount).toBe(3);

    const note: ReviewNoteItem = {
      id: 'n1',
      hanzi: '你好',
      pinyin: 'nǐ hǎo',
      vi: 'Xin chào',
      overallScore: 60,
      errorTokens: [],
      savedAt: '2026-12-27T00:00:00.000Z',
      sourceMode: 'shadowing',
      reviewCount: 1,
      masteryLevel: 'learning',
    };
    const mastered = applySrsReviewToNote(note, 90);
    expect(mastered.reviewCount).toBe(2);
    expect(mastered.masteryLevel).toBe('mastered');
  });

  it('renders BunpoContextCard with mission count and sends grammar example to Shadowing', () => {
    const onShadow = vi.fn();
    render(
      <BunpoContextCard
        scenario={ROLEPLAY_SCENARIOS[0]}
        completedMissionIndices={[0]}
        ttsRate={1.0}
        onSpeakText={vi.fn()}
        onPracticeInShadowing={onShadow}
      />
    );

    expect(screen.getByText(/Nhiệm vụ \(1\/3\)/)).toBeTruthy();
    fireEvent.click(screen.getByText(/Ngữ cảnh & Ngữ pháp \(Bunpo\)/));
    expect(screen.getByText('牛肉面')).toBeTruthy();

    const shadowBtns = screen.getAllByTitle('Luyện Shadowing câu ví dụ này');
    fireEvent.click(shadowBtns[0]);
    expect(onShadow).toHaveBeenCalledTimes(1);
  });

  it('synchronously returns newly completed mission count in useTutorStorage (Bug #1 regression)', () => {
    window.localStorage.clear();
    const { result } = renderHook(() => useTutorStorage());

    let addedFirst = 0;
    let addedDuplicate = 0;
    let addedSecond = 0;
    act(() => {
      addedFirst = result.current.markMissionsCompleted('ordering', [0, 1]);
      addedDuplicate = result.current.markMissionsCompleted('ordering', [0, 1]);
      addedSecond = result.current.markMissionsCompleted('ordering', [1, 2]);
    });

    expect(addedFirst).toBe(2);
    expect(addedDuplicate).toBe(0);
    expect(addedSecond).toBe(1);
    expect(result.current.completedMissionsByScenario.ordering).toEqual([0, 1, 2]);
  });

  it('persists uiLanguage (vi/en), localizes all built-in content, and switches AI prompts to English', () => {
    window.localStorage.clear();
    const initial = loadTutorSettings();
    expect(initial.uiLanguage).toBe('vi');

    saveTutorSettings({ ...initial, uiLanguage: 'en' });
    expect(loadTutorSettings().uiLanguage).toBe('en');

    expect(getT('en').tabs.companion).toBe('AI Companion');
    expect(getT('en').settings.langEn).toBe('English');

    // Every built-in dataset item has clean English localization
    for (const s of SHADOWING_SENTENCES) {
      const en = localizeSentence(s, 'en');
      expect(en.vi).not.toBe(s.vi);
    }
    for (const sc of ROLEPLAY_SCENARIOS) {
      const en = localizeScenario(sc, 'en');
      expect(en.titleVi).not.toBe(sc.titleVi);
      expect(en.missions).toHaveLength(3);
    }
    for (const p of COMPANION_PERSONAS) {
      const en = localizePersona(p, 'en');
      expect(en.taglineVi).not.toBe(p.taglineVi);
    }
    for (const tp of TONE_PAIR_DRILLS) {
      const en = localizeTonePair(tp, 'en');
      expect(en.vi).not.toBe(tp.vi);
    }
    for (const st of EXTENSIVE_LISTENING_STORIES) {
      const en = localizeStory(st, 'en');
      expect(en.titleVi).not.toBe(st.titleVi);
    }

    // English system prompt & deterministic pinyin error feedback
    const enPrompt = buildTutorSystemPrompt('shadowing', 'en');
    expect(enPrompt).toContain('ENGLISH');

    const pinyinCheck = comparePinyinPronunciation(
      [{ hanzi: '好', expected_pinyin: 'hǎo' }],
      0,
      'hào',
      'en'
    );
    expect(pinyinCheck.isCorrect).toBe(false);
    expect(pinyinCheck.reasonVi).toContain('Wrong tone');

    const parsedMissing = parseAndValidateEvaluation(
      JSON.stringify({
        overall_score: 50,
        tokens: [
          {
            hanzi: '你',
            expected_pinyin: 'nǐ',
            heard_pinyin: '(missing)',
            is_correct: false,
            error_type: 'missing',
            tip_vi: '',
          },
        ],
        grammar_feedback: {
          has_error: false,
          corrected_zh: '你',
          corrected_pinyin: 'nǐ',
          native_zh: '你',
          native_pinyin: 'nǐ',
          explanation_vi: '',
        },
        ai_reply: { zh: '好', pinyin: 'hǎo', vi: 'Good' },
      }),
      'en'
    );
    expect(parsedMissing.tokens[0].heard_pinyin).toBe('(missing)');
    expect(parsedMissing.tokens[0].tip_vi).toContain('did not pronounce');
  });

  it('renders BunpoContextCard cleanly in English mode', () => {
    const enScenario = localizeScenario(ROLEPLAY_SCENARIOS[0], 'en');
    render(
      <BunpoContextCard
        scenario={enScenario}
        completedMissionIndices={[0, 1, 2]}
        ttsRate={1.0}
        uiLanguage="en"
        onSpeakText={vi.fn()}
        onPracticeInShadowing={vi.fn()}
      />
    );
    expect(screen.getByText(/Missions \(3\/3\)/)).toBeTruthy();
    expect(screen.getByText(/Context & Grammar \(Bunpo\)/)).toBeTruthy();
    expect(screen.getByText(/completed all 3\/3 missions/i)).toBeTruthy();
  });
});
