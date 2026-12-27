import type { CedictEntry, CedictLookupMatch, CedictLookupResult } from '../types/tutor';

/**
 * Từ điển mini dự phòng chỉ dùng khi mở app trực tiếp trên trình duyệt web thường ngoài Electron.
 * Trên ứng dụng Desktop Electron, app dùng toàn bộ >124.000 mục từ CC-CEDICT offline qua IPC.
 */
const WEB_FALLBACK_ENTRIES: CedictEntry[] = [
  {
    traditional: '你好',
    simplified: '你好',
    pinyinRaw: 'ni3 hao3',
    pinyinDisplay: 'nǐ hǎo',
    tones: [3, 3],
    definitions: ['hello', 'hi'],
    classifiers: [],
  },
  {
    traditional: '請問',
    simplified: '请问',
    pinyinRaw: 'qing3 wen4',
    pinyinDisplay: 'qǐng wèn',
    tones: [3, 4],
    definitions: ['Excuse me, may I ask...?'],
    classifiers: [],
  },
  {
    traditional: '咖啡',
    simplified: '咖啡',
    pinyinRaw: 'ka1 fei1',
    pinyinDisplay: 'kā fēi',
    tones: [1, 1],
    definitions: ['coffee'],
    classifiers: ['杯[bei1]'],
  },
  {
    traditional: '奶茶',
    simplified: '奶茶',
    pinyinRaw: 'nai3 cha2',
    pinyinDisplay: 'nǎi chá',
    tones: [3, 2],
    definitions: ['milk tea'],
    classifiers: ['杯[bei1]'],
  },
  {
    traditional: '謝謝',
    simplified: '谢谢',
    pinyinRaw: 'xie4 xie5',
    pinyinDisplay: 'xiè xie',
    tones: [4, 5],
    definitions: ['to thank', 'thanks'],
    classifiers: [],
  },
  {
    traditional: '老師',
    simplified: '老师',
    pinyinRaw: 'lao3 shi1',
    pinyinDisplay: 'lǎo shī',
    tones: [3, 1],
    definitions: ['teacher'],
    classifiers: ['個|个[ge4]', '位[wei4]'],
  },
  {
    traditional: '地鐵站',
    simplified: '地铁站',
    pinyinRaw: 'di4 tie3 zhan4',
    pinyinDisplay: 'dì tiě zhàn',
    tones: [4, 3, 4],
    definitions: ['subway station'],
    classifiers: ['個|个[ge4]'],
  },
  {
    traditional: '旅遊',
    simplified: '旅游',
    pinyinRaw: 'lu:3 you2',
    pinyinDisplay: 'lǚ yóu',
    tones: [3, 2],
    definitions: ['trip', 'journey', 'tourism', 'travel'],
    classifiers: [],
  },
];

const CJK_RE = /[\u3400-\u9fff\uf900-\ufaff]/;

export function fallbackCedictLookup(text: string, offset: number): CedictLookupResult {
  const chars = Array.from(text);
  const start = Math.max(0, Math.min(offset, Math.max(0, chars.length - 1)));
  if (!chars[start] || !CJK_RE.test(chars[start])) {
    return {
      queryText: text,
      offset: start,
      matchedTerm: '',
      matches: [],
      dictionaryLoaded: false,
      entryCount: WEB_FALLBACK_ENTRIES.length,
    };
  }

  let end = start;
  while (end < chars.length && end - start < 8 && CJK_RE.test(chars[end])) {
    end += 1;
  }
  const slice = chars.slice(start, end);
  const matches: CedictLookupMatch[] = [];

  for (let len = slice.length; len >= 1; len--) {
    const candidate = slice.slice(0, len).join('');
    const found = WEB_FALLBACK_ENTRIES.filter(
      (e) => e.simplified === candidate || e.traditional === candidate
    );
    if (found.length > 0) {
      matches.push({ term: candidate, matchLength: len, entries: found });
    }
  }

  return {
    queryText: slice.join(''),
    offset: start,
    matchedTerm: matches[0]?.term ?? '',
    matches,
    dictionaryLoaded: false,
    entryCount: WEB_FALLBACK_ENTRIES.length,
  };
}

export function getToneColorClass(tone: number): string {
  switch (tone) {
    case 1:
      return 'text-[#C83E37] dark:text-rose-400';
    case 2:
      return 'text-emerald-700 dark:text-emerald-400';
    case 3:
      return 'text-blue-700 dark:text-sky-400';
    case 4:
      return 'text-purple-700 dark:text-violet-400';
    default:
      return 'text-stone-500 dark:text-stone-400';
  }
}
