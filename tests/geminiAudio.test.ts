import { describe, expect, it } from 'vitest';
import {
  blobToBase64,
  buildTutorSystemPrompt,
  buildUnintelligibleOpenSpeechResult,
  DEFAULT_GEMINI_MODEL,
  enforceDeterministicTokenAudit,
  enforceScoreConsistency,
  extractHanziChars,
  formatRoleplayHistoryForPrompt,
  MAX_ROLEPLAY_HISTORY_TURNS,
  normalizeGeminiAudioMimeType,
  parseAndValidateEvaluation,
  reconcileShadowingWithBlindObservation,
  TUTOR_RESPONSE_SCHEMA,
} from '../src/services/geminiAudio';
import { detectSupportedAudioMimeType } from '../src/hooks/useAudioRecorder';
import type { PronunciationToken, RoleplayHistoryItem, TutorEvaluationResult } from '../src/types/tutor';

describe('geminiAudio service utilities', () => {
  it('uses gemini-3.8-flash as default model', () => {
    expect(DEFAULT_GEMINI_MODEL).toBe('gemini-3.8-flash');
  });

  it('normalizes browser MediaRecorder MIME types for Gemini API', () => {
    expect(normalizeGeminiAudioMimeType('audio/webm;codecs=opus')).toBe('audio/webm');
    expect(normalizeGeminiAudioMimeType('audio/webm')).toBe('audio/webm');
    expect(normalizeGeminiAudioMimeType('audio/mp4')).toBe('audio/m4a');
    expect(normalizeGeminiAudioMimeType('audio/mp4; codecs=mp4a.40.2')).toBe('audio/m4a');
    expect(normalizeGeminiAudioMimeType('')).toBe('audio/webm');
  });

  it('detects MediaRecorder MIME types in Chrome -> Safari fallback order', () => {
    const chromeMock = {
      isTypeSupported: (mime: string) => mime === 'audio/webm;codecs=opus' || mime === 'audio/webm',
    } as unknown as typeof MediaRecorder;
    expect(detectSupportedAudioMimeType(chromeMock)).toBe('audio/webm;codecs=opus');

    const safariMock = {
      isTypeSupported: (mime: string) => mime === 'audio/mp4',
    } as unknown as typeof MediaRecorder;
    expect(detectSupportedAudioMimeType(safariMock)).toBe('audio/mp4');
  });

  it('converts audio Blob to clean base64 payload', async () => {
    const blob = new Blob(['hello-audio'], { type: 'audio/webm' });
    const b64 = await blobToBase64(blob);
    expect(atob(b64)).toBe('hello-audio');
  });

  it('enforces strict response schema with required keys and error_type enum', () => {
    expect(TUTOR_RESPONSE_SCHEMA.required).toEqual([
      'overall_score',
      'tokens',
      'grammar_feedback',
      'ai_reply',
    ]);
    const tokenItem = TUTOR_RESPONSE_SCHEMA.properties?.tokens?.items;
    expect(tokenItem?.properties?.error_type?.enum).toEqual([
      'none',
      'tone',
      'initial',
      'final',
      'missing',
    ]);
  });

  it('builds Vietnamese-learner system prompt with tone sandhi and anti-autocorrect rules', () => {
    const shadowingPrompt = buildTutorSystemPrompt('shadowing');
    expect(shadowingPrompt).toContain('heard_pinyin');
    expect(shadowingPrompt).toContain('你好');
    expect(shadowingPrompt).toContain('一');
    expect(shadowingPrompt).toContain('不');
    expect(shadowingPrompt).toContain('p, t, k, c, ch, q');
    expect(shadowingPrompt).toContain('zh, ch, sh, r');
    expect(shadowingPrompt).toContain('z, c, s');
    expect(shadowingPrompt).toContain('ü');
  });

  it('keeps at most 6 latest roleplay turns for context', () => {
    const turns: RoleplayHistoryItem[] = Array.from({ length: 10 }, (_, idx) => ({
      role: idx % 2 === 0 ? 'assistant' : 'user',
      zh: `第${idx + 1}句`,
    }));

    const { recentTurns, formattedText } = formatRoleplayHistoryForPrompt(turns);
    expect(recentTurns).toHaveLength(MAX_ROLEPLAY_HISTORY_TURNS);
    expect(recentTurns[0].zh).toBe('第5句');
    expect(recentTurns[5].zh).toBe('第10句');
    expect(formattedText).toContain('第10句');
    expect(formattedText).not.toContain('第1句');
  });

  it('parses and clamps valid TutorEvaluationResult JSON while preserving valid 3rd-tone sandhi', () => {
    const raw = JSON.stringify({
      overall_score: 108,
      tokens: [
        {
          hanzi: '你',
          expected_pinyin: 'nǐ',
          heard_pinyin: 'ní',
          is_correct: true,
          error_type: 'none',
          tip_vi: '',
        },
        {
          hanzi: '好',
          expected_pinyin: 'hǎo',
          heard_pinyin: 'hào',
          is_correct: false,
          error_type: 'tone',
          tip_vi: 'Hạ giọng trầm xuống thay vì rơi gắt thanh 4.',
        },
      ],
      grammar_feedback: {
        has_error: false,
        corrected_zh: '你好',
        corrected_pinyin: 'nǐ hǎo',
        native_zh: '你好！',
        native_pinyin: 'nǐ hǎo!',
        explanation_vi: 'Câu chuẩn tự nhiên.',
      },
      ai_reply: {
        zh: '很好，再试一次“好”的第三声！',
        pinyin: 'Hěn hǎo, zài shì yí cì "hǎo" de dì sān shēng!',
        vi: 'Tốt lắm, hãy thử lại thanh 3 của chữ "hǎo" nhé!',
      },
    });

    const parsed = parseAndValidateEvaluation(raw);
    expect(parsed.overall_score).toBeLessThanOrEqual(70);
    expect(parsed.tokens).toHaveLength(2);
    expect(parsed.tokens[0].is_correct).toBe(true); // ní before hǎo is valid sandhi
    expect(parsed.tokens[1].is_correct).toBe(false);
    expect(parsed.tokens[1].error_type).toBe('tone');
  });

  it('catches invalid sandhi like yí bēi (should be yì bēi) even if LLM marked it correct', () => {
    const tokens: PronunciationToken[] = [
      { hanzi: '一', expected_pinyin: 'yì', heard_pinyin: 'yí', is_correct: true, error_type: 'none', tip_vi: '' },
      { hanzi: '杯', expected_pinyin: 'bēi', heard_pinyin: 'bēi', is_correct: true, error_type: 'none', tip_vi: '' },
    ];
    const audited = enforceDeterministicTokenAudit(tokens);
    expect(audited[0].is_correct).toBe(false);
    expect(audited[0].error_type).toBe('tone');
    expect(audited[1].is_correct).toBe(true);
  });

  it('prevents hallucinated full-sentence pass when user only says 你好 out of 10 characters', () => {
    const targetChars = extractHanziChars('你好，请问你叫什么名字？');
    expect(targetChars).toHaveLength(10);

    const hallucinatedResult: TutorEvaluationResult = {
      overall_score: 95,
      tokens: [
        { hanzi: '你', expected_pinyin: 'nǐ', heard_pinyin: 'ní', is_correct: true, error_type: 'none', tip_vi: '' },
        { hanzi: '好', expected_pinyin: 'hǎo', heard_pinyin: 'hǎo', is_correct: true, error_type: 'none', tip_vi: '' },
        { hanzi: '请', expected_pinyin: 'qǐng', heard_pinyin: 'qǐng', is_correct: true, error_type: 'none', tip_vi: '' },
        { hanzi: '问', expected_pinyin: 'wèn', heard_pinyin: 'wèn', is_correct: true, error_type: 'none', tip_vi: '' },
        { hanzi: '你', expected_pinyin: 'nǐ', heard_pinyin: 'nǐ', is_correct: true, error_type: 'none', tip_vi: '' },
        { hanzi: '叫', expected_pinyin: 'jiào', heard_pinyin: 'jiào', is_correct: true, error_type: 'none', tip_vi: '' },
        { hanzi: '什', expected_pinyin: 'shén', heard_pinyin: 'shén', is_correct: true, error_type: 'none', tip_vi: '' },
        { hanzi: '么', expected_pinyin: 'me', heard_pinyin: 'me', is_correct: true, error_type: 'none', tip_vi: '' },
        { hanzi: '名', expected_pinyin: 'míng', heard_pinyin: 'míng', is_correct: true, error_type: 'none', tip_vi: '' },
        { hanzi: '字', expected_pinyin: 'zì', heard_pinyin: 'zì', is_correct: true, error_type: 'none', tip_vi: '' },
      ],
      grammar_feedback: {
        has_error: false,
        corrected_zh: '你好，请问你叫什么名字？',
        corrected_pinyin: 'Nǐ hǎo, qǐngwèn nǐ jiào shénme míngzi?',
        native_zh: '你好，请问你叫什么名字？',
        native_pinyin: 'Nǐ hǎo, qǐngwèn nǐ jiào shénme míngzi?',
        explanation_vi: 'Tốt.',
      },
      ai_reply: { zh: '很好', pinyin: 'hěn hǎo', vi: 'Rất tốt' },
    };

    const reconciled = reconcileShadowingWithBlindObservation(hallucinatedResult, {
      is_speech_detected: true,
      is_intelligible_mandarin: true,
      detected_language: 'zh',
      acoustic_clarity_score: 90,
      spoken_syllables: [
        { hanzi: '你', heard_pinyin: 'ní', is_clear_mandarin: true, confidence: 92 },
        { hanzi: '好', heard_pinyin: 'hǎo', is_clear_mandarin: true, confidence: 90 },
      ],
    });

    expect(reconciled.tokens[0].is_correct).toBe(true);
    expect(reconciled.tokens[1].is_correct).toBe(true);
    const missingTokens = reconciled.tokens.slice(2);
    expect(
      missingTokens.every(
        (t) => !t.is_correct && t.error_type === 'missing' && t.heard_pinyin === '(thiếu)'
      )
    ).toBe(true);
    expect(reconciled.overall_score).toBeLessThanOrEqual(20);
  });

  it('rejects random wrong words spoken in Shadowing even when syllable count matches', () => {
    const hallucinatedResult: TutorEvaluationResult = {
      overall_score: 92,
      tokens: [
        { hanzi: '请', expected_pinyin: 'qǐng', heard_pinyin: 'qǐng', is_correct: true, error_type: 'none', tip_vi: '' },
        { hanzi: '问', expected_pinyin: 'wèn', heard_pinyin: 'wèn', is_correct: true, error_type: 'none', tip_vi: '' },
        { hanzi: '你', expected_pinyin: 'nǐ', heard_pinyin: 'nǐ', is_correct: true, error_type: 'none', tip_vi: '' },
        { hanzi: '好', expected_pinyin: 'hǎo', heard_pinyin: 'hǎo', is_correct: true, error_type: 'none', tip_vi: '' },
      ],
      grammar_feedback: {
        has_error: false,
        corrected_zh: '请问你好',
        corrected_pinyin: 'qǐngwèn nǐ hǎo',
        native_zh: '请问你好',
        native_pinyin: 'qǐngwèn nǐ hǎo',
        explanation_vi: '',
      },
      ai_reply: { zh: '很好', pinyin: 'hěn hǎo', vi: 'Tốt' },
    };

    const reconciled = reconcileShadowingWithBlindObservation(hallucinatedResult, {
      is_speech_detected: true,
      is_intelligible_mandarin: true,
      detected_language: 'zh',
      acoustic_clarity_score: 60,
      spoken_syllables: [
        { hanzi: '巴', heard_pinyin: 'bā', is_clear_mandarin: true, confidence: 80 },
        { hanzi: '拉', heard_pinyin: 'lā', is_clear_mandarin: true, confidence: 80 },
        { hanzi: '波', heard_pinyin: 'bō', is_clear_mandarin: true, confidence: 80 },
        { hanzi: '罗', heard_pinyin: 'luó', is_clear_mandarin: true, confidence: 80 },
      ],
    });

    expect(reconciled.tokens.every((t) => !t.is_correct)).toBe(true);
    expect(reconciled.overall_score).toBeLessThanOrEqual(40);
  });

  it('returns honest low-score clarification for unintelligible speech in Roleplay/Companion', () => {
    const result = buildUnintelligibleOpenSpeechResult(
      {
        is_speech_detected: true,
        is_intelligible_mandarin: false,
        detected_language: 'unclear',
        acoustic_clarity_score: 18,
        spoken_syllables: [
          { hanzi: '?', heard_pinyin: 'ba', is_clear_mandarin: false, confidence: 20 },
        ],
      },
      '卡芙卡'
    );
    expect(result.overall_score).toBeLessThanOrEqual(15);
    expect(result.grammar_feedback.has_error).toBe(true);
    expect(result.ai_reply.zh).toContain('没听清楚');
  });

  it('scores 0 and marks all tokens missing when no speech is detected', () => {
    const sample: TutorEvaluationResult = {
      overall_score: 80,
      tokens: [
        { hanzi: '你', expected_pinyin: 'nǐ', heard_pinyin: 'nǐ', is_correct: true, error_type: 'none', tip_vi: '' },
        { hanzi: '好', expected_pinyin: 'hǎo', heard_pinyin: 'hǎo', is_correct: true, error_type: 'none', tip_vi: '' },
      ],
      grammar_feedback: {
        has_error: false,
        corrected_zh: '你好',
        corrected_pinyin: 'nǐ hǎo',
        native_zh: '你好',
        native_pinyin: 'nǐ hǎo',
        explanation_vi: '',
      },
      ai_reply: { zh: '', pinyin: '', vi: '' },
    };

    const reconciled = reconcileShadowingWithBlindObservation(sample, {
      is_speech_detected: false,
      is_intelligible_mandarin: false,
      detected_language: 'silence',
      acoustic_clarity_score: 0,
      spoken_syllables: [],
    });

    expect(reconciled.overall_score).toBe(0);
    expect(reconciled.tokens.every((t) => t.error_type === 'missing' && !t.is_correct)).toBe(true);
    expect(enforceScoreConsistency(95, reconciled.tokens)).toBe(0);
  });

  it('throws friendly Vietnamese error on invalid JSON', () => {
    expect(() => parseAndValidateEvaluation('not-json')).toThrow(/JSON/);
  });
});
