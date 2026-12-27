import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  COMPANION_PERSONAS,
  EDGE_CHINESE_VOICES,
  KAFKA_FISH_REFERENCE_ID,
  ROLEPLAY_SCENARIOS,
  SHADOWING_SENTENCES,
} from '../src/data/curriculum';
import {
  DEFAULT_SETTINGS,
  loadReviewNotes,
  loadTutorSettings,
  persistReviewNotes,
  saveTutorSettings,
} from '../src/hooks/useTutorStorage';
import { EvaluationResultCard } from '../src/components/EvaluationResultCard';
import { KaraokeText } from '../src/components/KaraokeText';
import { RubyTokenFeedback } from '../src/components/RubyTokenFeedback';
import type { PronunciationToken, ReviewNoteItem, TutorEvaluationResult } from '../src/types/tutor';

describe('curriculum and localStorage persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('provides HSK 1-3 sentences, 4 roleplay scenarios, 4 AI personas including Kafka, and 5 Edge Chinese voices', () => {
    expect(SHADOWING_SENTENCES.some((s) => s.level === 1)).toBe(true);
    expect(SHADOWING_SENTENCES.some((s) => s.level === 2)).toBe(true);
    expect(SHADOWING_SENTENCES.some((s) => s.level === 3)).toBe(true);
    expect(ROLEPLAY_SCENARIOS.length).toBeGreaterThanOrEqual(8);
    expect(ROLEPLAY_SCENARIOS.slice(0, 4).map((s) => s.id)).toEqual([
      'ordering',
      'shopping',
      'greeting',
      'directions',
    ]);
    expect(EDGE_CHINESE_VOICES.length).toBeGreaterThanOrEqual(5);
    const kafka = COMPANION_PERSONAS.find((p) => p.id === 'kafka');
    expect(kafka).toBeDefined();
    expect(kafka?.fishReferenceId).toBe(KAFKA_FISH_REFERENCE_ID);
    expect(KAFKA_FISH_REFERENCE_ID).toBe('4c0be7e14fa24928b4f2541ca49b57d0');
  });

  it('persists BYOK Gemini + Fish Audio Kafka settings and review notes in localStorage', () => {
    saveTutorSettings({
      ...DEFAULT_SETTINGS,
      apiKey: 'AIzaTestKey123',
      model: 'gemini-3.8-flash',
      ttsRate: 0.7,
      ttsProvider: 'fish-audio',
      fishApiKey: 'fish-test-key',
      fishModel: 's3-pro-free',
      fishReferenceId: KAFKA_FISH_REFERENCE_ID,
    });
    const loaded = loadTutorSettings();
    expect(loaded.apiKey).toBe('AIzaTestKey123');
    expect(loaded.model).toBe('gemini-3.8-flash');
    expect(loaded.ttsRate).toBe(0.7);
    expect(loaded.ttsProvider).toBe('fish-audio');
    expect(loaded.fishApiKey).toBe('fish-test-key');
    expect(loaded.fishModel).toBe('s3-pro-free');
    expect(loaded.fishReferenceId).toBe(KAFKA_FISH_REFERENCE_ID);

    const sampleNote: ReviewNoteItem = {
      id: 'note-1',
      hanzi: '请问你叫什么名字？',
      pinyin: 'Qǐngwèn nǐ jiào shénme míngzi?',
      vi: 'Xin hỏi bạn tên gì?',
      overallScore: 76,
      errorTokens: [
        {
          hanzi: '请',
          expected_pinyin: 'qǐng',
          heard_pinyin: 'jǐng',
          is_correct: false,
          error_type: 'initial',
          tip_vi: 'Âm q cần bật hơi mạnh hơn âm j.',
        },
      ],
      savedAt: '2026-12-27T01:00:00.000Z',
      sourceMode: 'shadowing',
    };
    persistReviewNotes([sampleNote]);
    expect(loadReviewNotes()).toHaveLength(1);
    expect(loadReviewNotes()[0].hanzi).toBe('请问你叫什么名字？');
  });

  it('renders KaraokeText clickable Hanzi characters', () => {
    const clicked: string[] = [];
    render(
      <KaraokeText
        text="你好！"
        isPlaying={true}
        progress={0.6}
        onSpeakChar={(ch) => clicked.push(ch)}
      />
    );
    fireEvent.click(screen.getByText('好'));
    expect(clicked).toEqual(['好']);
  });

  it('renders <ruby> tokens and displays heard -> expected tooltip details for errors', () => {
    const tokens: PronunciationToken[] = [
      {
        hanzi: '请',
        expected_pinyin: 'qǐng',
        heard_pinyin: 'jǐng',
        is_correct: false,
        error_type: 'initial',
        tip_vi: 'Bật hơi mạnh ở đầu lưỡi cho âm q.',
      },
      {
        hanzi: '问',
        expected_pinyin: 'wèn',
        heard_pinyin: 'wèn',
        is_correct: true,
        error_type: 'none',
        tip_vi: '',
      },
    ];

    const { container } = render(<RubyTokenFeedback tokens={tokens} />);
    const rubyElements = container.querySelectorAll('ruby');
    expect(rubyElements.length).toBe(2);

    // First error token is auto-expanded; clicking toggles cleanly
    expect(screen.getByText('jǐng')).toBeTruthy();
    expect(screen.getByText(/Bật hơi mạnh ở đầu lưỡi cho âm q/)).toBeTruthy();

    // Clicking the correct token switches tooltip to that token
    fireEvent.click(screen.getByText('问'));
    expect(screen.getByText('Chuẩn')).toBeTruthy();
  });

  it('merges duplicate corrected_zh and native_zh cards in EvaluationResultCard so the user does not get two identical boxes', () => {
    const duplicateEval: TutorEvaluationResult = {
      overall_score: 60,
      tokens: [
        { hanzi: '我', expected_pinyin: 'wǒ', heard_pinyin: 'wú', is_correct: false, error_type: 'final', tip_vi: 'Mở miệng tròn hơn.' },
      ],
      grammar_feedback: {
        has_error: true,
        corrected_zh: '我每天早上七点起床去跑步。',
        corrected_pinyin: 'wǒ měitiān zǎoshang qīdiǎn qǐchuáng qù pǎobù.',
        native_zh: '我每天早上七点起床去跑步。',
        native_pinyin: 'wǒ měitiān zǎoshang qīdiǎn qǐchuáng qù pǎobù.',
        explanation_vi: 'Cần sửa thanh điệu.',
      },
      ai_reply: { zh: '加油！', pinyin: 'Jiāyóu!', vi: 'Cố lên!' },
    };

    const { rerender } = render(
      <EvaluationResultCard
        result={duplicateEval}
        referenceText="我每天早上七点起床去跑步。"
        userAudioUrl={null}
        ttsRate={1.0}
        isTtsSpeaking={false}
        ttsActiveText={null}
        ttsVoiceWarning={null}
        onChangeTtsRate={() => {}}
        onSpeakText={() => {}}
        onStopTts={() => {}}
        isSavedToNotebook={false}
        onSaveToNotebook={() => {}}
      />
    );

    // Merged into 1 single card instead of 2 identical sentences
    expect(screen.getAllByText('我每天早上七点起床去跑步。')).toHaveLength(1);
    expect(screen.getByText('Câu chuẩn ngữ pháp & tự nhiên')).toBeTruthy();

    // When native_zh is genuinely different, both cards render
    rerender(
      <EvaluationResultCard
        result={{
          ...duplicateEval,
          grammar_feedback: {
            ...duplicateEval.grammar_feedback,
            native_zh: '我每天一早七点就起来跑步。',
            native_pinyin: 'wǒ měitiān yìzǎo qīdiǎn jiù qǐlái pǎobù.',
          },
        }}
        referenceText="我每天早上七点起床去跑步。"
        userAudioUrl={null}
        ttsRate={1.0}
        isTtsSpeaking={false}
        ttsActiveText={null}
        ttsVoiceWarning={null}
        onChangeTtsRate={() => {}}
        onSpeakText={() => {}}
        onStopTts={() => {}}
        isSavedToNotebook={false}
        onSaveToNotebook={() => {}}
      />
    );
    expect(screen.getByText('我每天早上七点起床去跑步。')).toBeTruthy();
    expect(screen.getByText('我每天一早七点就起来跑步。')).toBeTruthy();
  });
});
