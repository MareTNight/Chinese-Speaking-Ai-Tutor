import type { CedictEntry, CedictLookupMatch, CedictLookupResult } from '../types/tutor';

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
const MAX_LOOKUP_WORD_LEN = 8;

function convertNumberedSyllableToMark(syllable: string): { marked: string; tone: number } {
  const normalized = syllable
    .replace(/u:/gi, (m) => (m[0] === 'U' ? 'Ü' : 'ü'))
    .replace(/v/g, 'ü');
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
  const aIdx = lower.indexOf('a');
  const eIdx = lower.indexOf('e');
  const ouIdx = lower.indexOf('ou');

  if (aIdx >= 0) targetIndex = aIdx;
  else if (eIdx >= 0) targetIndex = eIdx;
  else if (ouIdx >= 0) targetIndex = ouIdx;
  else {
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
  return {
    marked: base.slice(0, targetIndex) + replacement + base.slice(targetIndex + 1),
    tone,
  };
}

function parseCedictLine(line: string): CedictEntry | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) return null;

  const match = trimmed.match(/^(\S+)\s+(\S+)\s+\[([^\]]+)\]\s+\/(.+)\/$/);
  if (!match) return null;

  const [, traditional, simplified, pinyinRaw, rawDefs] = match;
  const allDefs = rawDefs
    .split('/')
    .map((d) => d.trim())
    .filter(Boolean);

  const definitions: string[] = [];
  const classifiers: string[] = [];
  for (const def of allDefs) {
    if (def.startsWith('CL:')) classifiers.push(def.slice(3).trim());
    else definitions.push(def);
  }

  const parts = pinyinRaw.trim().split(/\s+/).filter(Boolean);
  const markedParts: string[] = [];
  const tones: number[] = [];
  for (const part of parts) {
    const { marked, tone } = convertNumberedSyllableToMark(part);
    markedParts.push(marked);
    tones.push(tone);
  }

  return {
    traditional,
    simplified,
    pinyinRaw,
    pinyinDisplay: markedParts.join(' '),
    tones,
    definitions: definitions.length > 0 ? definitions : allDefs,
    classifiers,
  };
}

export class WebCedictEngine {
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
      if (simpList) simpList.push(entry);
      else this.bySimplified.set(entry.simplified, [entry]);

      if (entry.traditional !== entry.simplified) {
        const tradList = this.byTraditional.get(entry.traditional);
        if (tradList) tradList.push(entry);
        else this.byTraditional.set(entry.traditional, [entry]);
      }
    }

    this.loaded = this.totalEntries > 0;
    return this.totalEntries;
  }

  isLoaded(): boolean {
    return this.loaded;
  }

  private getExact(term: string): CedictEntry[] | undefined {
    return this.bySimplified.get(term) ?? this.byTraditional.get(term);
  }

  lookupAtOffset(text: string, offset: number): CedictLookupResult {
    const chars = Array.from(text);
    const safeOffset = Math.max(0, Math.min(offset, Math.max(0, chars.length - 1)));
    let start = safeOffset;
    if (
      chars[start] &&
      !CJK_CHAR_RE.test(chars[start]) &&
      start > 0 &&
      CJK_CHAR_RE.test(chars[start - 1])
    ) {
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
}

let webEnginePromise: Promise<WebCedictEngine | null> | null = null;

async function decompressGzipResponse(res: Response): Promise<string> {
  if (!res.body || typeof DecompressionStream === 'undefined') {
    throw new Error('DecompressionStream unavailable');
  }
  const ds = new DecompressionStream('gzip');
  const decompressedStream = res.body.pipeThrough(ds);
  return new Response(decompressedStream).text();
}

export function loadWebCedictEngine(): Promise<WebCedictEngine | null> {
  if (webEnginePromise) return webEnginePromise;

  webEnginePromise = (async () => {
    try {
      const res = await fetch('./dictionaries/cedict_1_0_ts_utf-8_mdbg.txt.gz');
      if (!res.ok) return null;
      const text = await decompressGzipResponse(res);
      const engine = new WebCedictEngine();
      engine.loadFromText(text);
      return engine.isLoaded() ? engine : null;
    } catch {
      return null;
    }
  })();

  return webEnginePromise;
}
