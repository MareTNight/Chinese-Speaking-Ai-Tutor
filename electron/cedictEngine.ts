import * as fs from 'node:fs';
import * as path from 'node:path';
import * as zlib from 'node:zlib';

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

const TONE_VOWELS: Record<string, [string, string, string, string]> = {
  a: ['ā', 'á', 'ǎ', 'à'],
  e: ['ē', 'é', 'ě', 'è'],
  i: ['ī', 'í', 'ǐ', 'ì'],
  o: ['ō', 'ó', 'ǒ', 'ò'],
  u: ['ū', 'ú', 'ǔ', 'ù'],
  ü: ['ǖ', 'ǘ', 'ǚ', 'ǜ'],
  A: ['Ā', 'Á', 'Ǎ', 'À'],
  E: ['Ē', 'É', 'Ě', 'È'],
  I: ['Ī', 'Í', 'Ǐ', 'Ì'],
  O: ['Ō', 'Ó', 'Ǒ', 'Ò'],
  U: ['Ū', 'Ú', 'Ǔ', 'Ù'],
  Ü: ['Ǖ', 'Ǘ', 'Ǚ', 'Ǜ'],
};

const CJK_CHAR_RE = /[\u3400-\u9fff\uf900-\ufaff]/;

export function convertNumberedSyllableToMark(syllable: string): {
  marked: string;
  tone: number;
} {
  const normalized = syllable.replace(/u:/gi, (m) => (m[0] === 'U' ? 'Ü' : 'ü')).replace(/v/g, 'ü');
  const match = normalized.match(/^([a-zA-ZüÜ·',-]+?)([1-5])$/);
  if (!match) {
    return { marked: normalized, tone: 5 };
  }

  const base = match[1];
  const tone = Number(match[2]);
  if (tone === 5) {
    return { marked: base, tone: 5 };
  }

  const lower = base.toLowerCase();
  let targetIndex = -1;

  // Chuẩn đặt dấu thanh điệu Pinyin quốc tế:
  // 1) a hoặc e luôn nhận dấu
  // 2) trong tổ hợp ou, chữ o nhận dấu
  // 3) các trường hợp còn lại (iu, ui, v.v.), nguyên âm cuối cùng nhận dấu
  const aIdx = lower.indexOf('a');
  const eIdx = lower.indexOf('e');
  const ouIdx = lower.indexOf('ou');

  if (aIdx >= 0) {
    targetIndex = aIdx;
  } else if (eIdx >= 0) {
    targetIndex = eIdx;
  } else if (ouIdx >= 0) {
    targetIndex = ouIdx;
  } else {
    for (let i = lower.length - 1; i >= 0; i--) {
      if ('iouü'.includes(lower[i])) {
        targetIndex = i;
        break;
      }
    }
  }

  if (targetIndex < 0) {
    return { marked: base, tone };
  }

  const vowelChar = base[targetIndex];
  const replacement = TONE_VOWELS[vowelChar]?.[tone - 1] ?? vowelChar;
  const marked = base.slice(0, targetIndex) + replacement + base.slice(targetIndex + 1);
  return { marked, tone };
}

export function convertCedictPinyin(pinyinRaw: string): {
  pinyinDisplay: string;
  tones: number[];
} {
  const parts = pinyinRaw.trim().split(/\s+/).filter(Boolean);
  const markedParts: string[] = [];
  const tones: number[] = [];

  for (const part of parts) {
    const { marked, tone } = convertNumberedSyllableToMark(part);
    markedParts.push(marked);
    tones.push(tone);
  }

  return {
    pinyinDisplay: markedParts.join(' '),
    tones,
  };
}

export function parseCedictLine(line: string): CedictEntry | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) {
    return null;
  }

  const match = trimmed.match(/^(\S+)\s+(\S+)\s+\[([^\]]+)\]\s+\/(.+)\/$/);
  if (!match) {
    return null;
  }

  const [, traditional, simplified, pinyinRaw, rawDefs] = match;
  const allDefs = rawDefs
    .split('/')
    .map((d) => d.trim())
    .filter(Boolean);

  const definitions: string[] = [];
  const classifiers: string[] = [];

  for (const def of allDefs) {
    if (def.startsWith('CL:')) {
      classifiers.push(def.slice(3).trim());
    } else {
      definitions.push(def);
    }
  }

  const { pinyinDisplay, tones } = convertCedictPinyin(pinyinRaw);

  return {
    traditional,
    simplified,
    pinyinRaw,
    pinyinDisplay,
    tones,
    definitions: definitions.length > 0 ? definitions : allDefs,
    classifiers,
  };
}

const MAX_LOOKUP_WORD_LEN = 8;

export class CedictDictionaryEngine {
  private bySimplified = new Map<string, CedictEntry[]>();
  private byTraditional = new Map<string, CedictEntry[]>();
  private loaded = false;
  private totalEntries = 0;

  loadFromText(rawText: string): number {
    this.bySimplified.clear();
    this.byTraditional.clear();
    this.totalEntries = 0;

    const lines = rawText.split(/\r?\n/);
    for (const line of lines) {
      const entry = parseCedictLine(line);
      if (!entry) continue;
      this.totalEntries += 1;

      const simpList = this.bySimplified.get(entry.simplified);
      if (simpList) {
        simpList.push(entry);
      } else {
        this.bySimplified.set(entry.simplified, [entry]);
      }

      if (entry.traditional !== entry.simplified) {
        const tradList = this.byTraditional.get(entry.traditional);
        if (tradList) {
          tradList.push(entry);
        } else {
          this.byTraditional.set(entry.traditional, [entry]);
        }
      }
    }

    this.loaded = this.totalEntries > 0;
    return this.totalEntries;
  }

  loadFromGzipFile(gzipPath: string): number {
    if (!fs.existsSync(gzipPath)) {
      return 0;
    }
    const compressed = fs.readFileSync(gzipPath);
    const decompressed = zlib.gunzipSync(compressed).toString('utf8');
    return this.loadFromText(decompressed);
  }

  isLoaded(): boolean {
    return this.loaded;
  }

  getEntryCount(): number {
    return this.totalEntries;
  }

  private getExact(term: string): CedictEntry[] | undefined {
    return this.bySimplified.get(term) ?? this.byTraditional.get(term);
  }

  /**
   * Thuật toán tra từ Longest-Match kiểu Yomitan bắt đầu từ vị trí `offset` trong chuỗi `text`.
   * Trả về cụm từ dài nhất khớp trước, kèm các tiền tố / chữ đơn bên dưới để người học hiểu cấu tạo từ.
   */
  lookupAtOffset(text: string, offset: number): CedictLookupResult {
    const chars = Array.from(text);
    const safeOffset = Math.max(0, Math.min(offset, Math.max(0, chars.length - 1)));

    // Nếu con trỏ hơi lệch vào ký tự không phải Hán liền kề, kiểm tra ký tự ngay trước đó
    let start = safeOffset;
    if (chars[start] && !CJK_CHAR_RE.test(chars[start]) && start > 0 && CJK_CHAR_RE.test(chars[start - 1])) {
      start = start - 1;
    }

    if (!this.loaded || !chars[start] || !CJK_CHAR_RE.test(chars[start])) {
      return {
        queryText: text,
        offset: start,
        matchedTerm: '',
        matches: [],
        dictionaryLoaded: this.loaded,
        entryCount: this.totalEntries,
      };
    }

    // Gom tối đa MAX_LOOKUP_WORD_LEN ký tự Hán liên tiếp từ vị trí `start`
    let end = start;
    while (end < chars.length && end - start < MAX_LOOKUP_WORD_LEN && CJK_CHAR_RE.test(chars[end])) {
      end += 1;
    }

    const slice = chars.slice(start, end);
    const matches: CedictLookupMatch[] = [];

    for (let len = slice.length; len >= 1; len--) {
      const candidate = slice.slice(0, len).join('');
      const entries = this.getExact(candidate);
      if (entries && entries.length > 0) {
        matches.push({
          term: candidate,
          matchLength: len,
          entries: entries.slice(0, 6),
        });
      }
    }

    // Nếu không khớp cụm nào bắt đầu tại `start` nhưng chữ tại `start` là chữ thứ 2 của 1 từ ghép 2 chữ
    // (ví dụ người dùng bấm vào chữ `啡` trong `咖啡`), thử lùi lại 1 chữ để bắt đúng từ ghép!
    if (matches.length <= 1 && start > 0 && CJK_CHAR_RE.test(chars[start - 1])) {
      const pair = chars[start - 1] + chars[start];
      const pairEntries = this.getExact(pair);
      if (pairEntries && pairEntries.length > 0) {
        matches.unshift({
          term: pair,
          matchLength: 2,
          entries: pairEntries.slice(0, 6),
        });
      }
    }

    return {
      queryText: slice.join(''),
      offset: start,
      matchedTerm: matches[0]?.term ?? '',
      matches,
      dictionaryLoaded: this.loaded,
      entryCount: this.totalEntries,
    };
  }

  search(query: string, limit = 12): CedictEntry[] {
    const clean = query.trim();
    if (!this.loaded || !clean) return [];

    const exact = this.getExact(clean);
    if (exact) {
      return exact.slice(0, limit);
    }

    const lower = clean.toLowerCase();
    const results: CedictEntry[] = [];
    for (const entries of this.bySimplified.values()) {
      for (const entry of entries) {
        if (
          entry.simplified.includes(clean) ||
          entry.traditional.includes(clean) ||
          entry.pinyinRaw.toLowerCase().includes(lower) ||
          entry.pinyinDisplay.toLowerCase().includes(lower) ||
          entry.definitions.some((d) => d.toLowerCase().includes(lower))
        ) {
          results.push(entry);
          if (results.length >= limit) {
            return results;
          }
        }
      }
    }
    return results;
  }
}

let sharedEngine: CedictDictionaryEngine | null = null;

export function resolveCedictGzipPath(extraPaths: string[] = []): string | null {
  const candidates = [
    ...extraPaths,
    path.resolve(__dirname, '../resources/dictionaries/cedict_1_0_ts_utf-8_mdbg.txt.gz'),
    path.resolve(process.cwd(), 'resources/dictionaries/cedict_1_0_ts_utf-8_mdbg.txt.gz'),
  ];
  return candidates.find((p) => fs.existsSync(p)) ?? null;
}

export function getSharedCedictEngine(extraPaths: string[] = []): CedictDictionaryEngine {
  if (!sharedEngine) {
    sharedEngine = new CedictDictionaryEngine();
  }
  if (!sharedEngine.isLoaded()) {
    const gzPath = resolveCedictGzipPath(extraPaths);
    if (gzPath) {
      sharedEngine.loadFromGzipFile(gzPath);
    }
  }
  return sharedEngine;
}
