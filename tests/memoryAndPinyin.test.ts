import { beforeEach, describe, expect, it } from 'vitest';
import {
  COMPANION_THREADS_STORAGE_KEY,
  createInitialThread,
  deleteTurnPairFromState,
  loadThreadsFromStorage,
  mergeMemoryFacts,
  rollbackThreadState,
  saveThreadsToStorage,
} from '../src/hooks/useConversationMemory';
import {
  comparePinyinPronunciation,
  parsePinyinSyllable,
} from '../src/utils/pinyinAnalyzer';
import type { ConversationThreadState } from '../src/types/tutor';

describe('pinyinAnalyzer deterministic checks', () => {
  it('parses initials, finals (including j/q/x + u -> ü), and tones accurately', () => {
    expect(parsePinyinSyllable('qǐng')).toMatchObject({ initial: 'q', final: 'ing', tone: 3 });
    expect(parsePinyinSyllable('zhōng')).toMatchObject({ initial: 'zh', final: 'ong', tone: 1 });
    expect(parsePinyinSyllable('qù')).toMatchObject({ initial: 'q', final: 'ü', tone: 4 });
    expect(parsePinyinSyllable('nǚ')).toMatchObject({ initial: 'n', final: 'ü', tone: 3 });
    expect(parsePinyinSyllable('me')).toMatchObject({ initial: 'm', final: 'e', tone: 5 });
    expect(parsePinyinSyllable('ni3')).toMatchObject({ initial: 'n', final: 'i', tone: 3 });
  });

  it('enforces tone sandhi rules accurately', () => {
    // 你好: ní before hǎo is valid sandhi
    const nihao = [
      { hanzi: '你', expected_pinyin: 'nǐ' },
      { hanzi: '好', expected_pinyin: 'hǎo' },
    ];
    expect(comparePinyinPronunciation(nihao, 0, 'ní').isCorrect).toBe(true);
    expect(comparePinyinPronunciation(nihao, 1, 'hào')).toMatchObject({
      isCorrect: false,
      errorType: 'tone',
    });

    // 一杯: yì before bēi (Tone 1) is required; yí is WRONG
    const yibei = [
      { hanzi: '一', expected_pinyin: 'yì' },
      { hanzi: '杯', expected_pinyin: 'bēi' },
    ];
    expect(comparePinyinPronunciation(yibei, 0, 'yì').isCorrect).toBe(true);
    expect(comparePinyinPronunciation(yibei, 0, 'yí')).toMatchObject({
      isCorrect: false,
      errorType: 'tone',
    });

    // 不要: bú before yào (Tone 4) is valid sandhi
    const buyao = [
      { hanzi: '不', expected_pinyin: 'bù' },
      { hanzi: '要', expected_pinyin: 'yào' },
    ];
    expect(comparePinyinPronunciation(buyao, 0, 'bú').isCorrect).toBe(true);

    // Initial mismatch: qǐng vs jǐng
    const qingwen = [
      { hanzi: '请', expected_pinyin: 'qǐng' },
      { hanzi: '问', expected_pinyin: 'wèn' },
    ];
    expect(comparePinyinPronunciation(qingwen, 0, 'jǐng')).toMatchObject({
      isCorrect: false,
      errorType: 'initial',
    });
  });
});

describe('conversation persistence, delete turn, redo, and memory rollback', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  const makeSampleThread = (): ConversationThreadState => ({
    memoryFacts: ['Tên là Minh', 'Thích uống cà phê'],
    updatedAt: 1000,
    turns: [
      {
        id: 'init-kafka',
        role: 'assistant',
        zh: '嗨！',
        pinyin: 'Hāi!',
        vi: 'Chào!',
        timestamp: 100,
        memorySnapshot: [],
      },
      {
        id: 'u1',
        role: 'user',
        zh: '我叫明',
        pinyin: 'Wǒ jiào Míng',
        timestamp: 200,
        audioUrl: 'blob:http://localhost/temp-audio',
        memorySnapshot: [],
      },
      {
        id: 'a1',
        role: 'assistant',
        zh: '你好，明！',
        pinyin: 'Nǐ hǎo, Míng!',
        vi: 'Chào Minh!',
        timestamp: 201,
        memorySnapshot: ['Tên là Minh'],
      },
      {
        id: 'u2',
        role: 'user',
        zh: '我喜欢喝咖啡',
        pinyin: 'Wǒ xǐhuan hē kāfēi',
        timestamp: 300,
        memorySnapshot: ['Tên là Minh'],
      },
      {
        id: 'a2',
        role: 'assistant',
        zh: '我也喜欢咖啡。',
        pinyin: 'Wǒ yě xǐhuan kāfēi.',
        vi: 'Mình cũng thích cà phê.',
        timestamp: 301,
        memorySnapshot: ['Tên là Minh', 'Thích uống cà phê'],
      },
    ],
  });

  it('deduplicates memory facts case-insensitively', () => {
    expect(mergeMemoryFacts(['Thích cà phê'], ['thích cà phê', 'Học HSK 3'])).toEqual([
      'Thích cà phê',
      'Học HSK 3',
    ]);
  });

  it('deletes a user turn and its paired AI reply while restoring memory snapshot', () => {
    const thread = makeSampleThread();
    const afterDelete = deleteTurnPairFromState(thread, 'u2');
    expect(afterDelete.turns.map((t) => t.id)).toEqual(['init-kafka', 'u1', 'a1']);
    expect(afterDelete.memoryFacts).toEqual(['Tên là Minh']);
  });

  it('rolls back conversation and AI memory to an earlier checkpoint or exclusive redo point', () => {
    const thread = makeSampleThread();

    // Inclusive rollback to AI turn a1
    const rolledToA1 = rollbackThreadState(thread, 'a1', false);
    expect(rolledToA1.turns.map((t) => t.id)).toEqual(['init-kafka', 'u1', 'a1']);
    expect(rolledToA1.memoryFacts).toEqual(['Tên là Minh']);

    // Exclusive rollback for Redo on user turn u1 (rewinds to before u1)
    const redoU1 = rollbackThreadState(thread, 'u1', true);
    expect(redoU1.turns.map((t) => t.id)).toEqual(['init-kafka']);
    expect(redoU1.memoryFacts).toEqual([]);
  });

  it('persists conversation threads and memory facts across restarts while stripping ephemeral blob URLs', () => {
    const opening = { zh: '嗨！', pinyin: 'Hāi!', vi: 'Chào!' };
    const thread = makeSampleThread();
    saveThreadsToStorage(COMPANION_THREADS_STORAGE_KEY, { kafka: thread });

    const loaded = loadThreadsFromStorage(COMPANION_THREADS_STORAGE_KEY, {
      kafka: opening,
      xiaomei: opening,
    });

    expect(loaded.kafka.turns).toHaveLength(5);
    expect(loaded.kafka.memoryFacts).toEqual(['Tên là Minh', 'Thích uống cà phê']);
    expect(loaded.kafka.turns[1].audioUrl).toBeUndefined();
    expect(loaded.xiaomei.turns).toEqual(createInitialThread('xiaomei', opening).turns.map((t) => ({
      ...t,
      timestamp: expect.any(Number),
    })));
  });
});
