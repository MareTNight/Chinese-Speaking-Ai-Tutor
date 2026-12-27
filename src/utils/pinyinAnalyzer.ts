import type { PronunciationToken, TokenErrorType, UiLanguage } from '../types/tutor';

export interface ParsedPinyin {
  raw: string;
  initial: string;
  final: string;
  tone: 1 | 2 | 3 | 4 | 5;
  base: string;
}

const TONE_CHAR_MAP: Record<string, { vowel: string; tone: 1 | 2 | 3 | 4 }> = {
  ā: { vowel: 'a', tone: 1 },
  á: { vowel: 'a', tone: 2 },
  ǎ: { vowel: 'a', tone: 3 },
  à: { vowel: 'a', tone: 4 },
  ē: { vowel: 'e', tone: 1 },
  é: { vowel: 'e', tone: 2 },
  ě: { vowel: 'e', tone: 3 },
  è: { vowel: 'e', tone: 4 },
  ī: { vowel: 'i', tone: 1 },
  í: { vowel: 'i', tone: 2 },
  ǐ: { vowel: 'i', tone: 3 },
  ì: { vowel: 'i', tone: 4 },
  ō: { vowel: 'o', tone: 1 },
  ó: { vowel: 'o', tone: 2 },
  ǒ: { vowel: 'o', tone: 3 },
  ò: { vowel: 'o', tone: 4 },
  ū: { vowel: 'u', tone: 1 },
  ú: { vowel: 'u', tone: 2 },
  ǔ: { vowel: 'u', tone: 3 },
  ù: { vowel: 'u', tone: 4 },
  ǖ: { vowel: 'ü', tone: 1 },
  ǘ: { vowel: 'ü', tone: 2 },
  ǚ: { vowel: 'ü', tone: 3 },
  ǜ: { vowel: 'ü', tone: 4 },
};

const TWO_CHAR_INITIALS = ['zh', 'ch', 'sh'] as const;
const ONE_CHAR_INITIALS = [
  'b',
  'p',
  'm',
  'f',
  'd',
  't',
  'n',
  'l',
  'g',
  'k',
  'h',
  'j',
  'q',
  'x',
  'r',
  'z',
  'c',
  's',
  'y',
  'w',
] as const;

export function parsePinyinSyllable(raw: string): ParsedPinyin | null {
  const trimmed = raw
    .trim()
    .toLowerCase()
    .replace(/['’.,?!，。？！\s()（）]/g, '');

  if (!trimmed || trimmed === 'thiếu' || trimmed === 'missing' || trimmed === '?') {
    return null;
  }

  let tone: 1 | 2 | 3 | 4 | 5 = 5;
  let plain = '';

  // Chuẩn hóa NFD -> NFC để khớp đầy đủ ký tự có dấu
  const nfc = trimmed.normalize('NFC');
  for (const ch of nfc) {
    const mapped = TONE_CHAR_MAP[ch];
    if (mapped) {
      plain += mapped.vowel;
      tone = mapped.tone;
    } else if (ch === 'v') {
      plain += 'ü';
    } else if (/[a-zü0-5]/.test(ch)) {
      plain += ch;
    }
  }

  // Hỗ trợ dạng Pinyin ghi số thanh ở cuối (vd: ni3, hao3)
  const trailingDigit = plain.match(/[1-5]$/);
  if (trailingDigit) {
    const digit = Number(trailingDigit[0]) as 1 | 2 | 3 | 4 | 5;
    if (tone === 5) {
      tone = digit;
    }
    plain = plain.slice(0, -1);
  }

  if (!plain || !/[a-zü]/.test(plain)) {
    return null;
  }

  let initial = '';
  let final = plain;

  for (const two of TWO_CHAR_INITIALS) {
    if (plain.startsWith(two)) {
      initial = two;
      final = plain.slice(2);
      break;
    }
  }

  if (!initial) {
    for (const one of ONE_CHAR_INITIALS) {
      if (plain.startsWith(one)) {
        initial = one;
        final = plain.slice(1);
        break;
      }
    }
  }

  // Chuẩn hóa quy tắc viết tắt âm ü sau j/q/x/y (ju -> jü, qu -> qü, xu -> xü, yu -> yü)
  if ((initial === 'j' || initial === 'q' || initial === 'x' || initial === 'y') && final.startsWith('u')) {
    final = `ü${final.slice(1)}`;
  }

  return {
    raw,
    initial,
    final,
    tone,
    base: `${initial}${final}`,
  };
}

/**
 * Kiểm tra xem thanh điệu thực tế nghe được có hợp lệ theo quy tắc biến điệu tiếng Trung không:
 * - Thanh 3 + Thanh 3 (vd: 你好 nǐ hǎo -> ní hǎo)
 * - Biến điệu của 一 (yī): yí trước thanh 4, yì trước thanh 1/2/3, yī khi đứng độc lập/số đếm
 * - Biến điệu của 不 (bù): bú trước thanh 4, bù trước thanh 1/2/3
 */
export function isValidToneSandhi(
  tokens: Pick<PronunciationToken, 'hanzi' | 'expected_pinyin'>[],
  index: number,
  expectedTone: 1 | 2 | 3 | 4 | 5,
  heardTone: 1 | 2 | 3 | 4 | 5
): boolean {
  const current = tokens[index];
  const next = tokens[index + 1];
  const nextParsed = next ? parsePinyinSyllable(next.expected_pinyin) : null;
  const nextTone = nextParsed?.tone ?? null;

  if (current.hanzi === '一') {
    if (nextTone === 4) {
      // Trước thanh 4: yí (biến điệu chuẩn) hoặc yī (đọc tách từng chữ)
      return heardTone === 2;
    }
    if (nextTone === 1 || nextTone === 2 || nextTone === 3) {
      // Trước thanh 1/2/3: BẮT BUỘC yì (thanh 4) — KHÔNG chấp nhận yí (thanh 2) như "yí bēi"!
      return heardTone === 4;
    }
    return heardTone === 1;
  }

  if (current.hanzi === '不') {
    if (nextTone === 4) {
      return heardTone === 2;
    }
    return heardTone === 4;
  }

  // Biến điệu thanh 3 kép: thanh 3 đứng trước thanh 3 đọc thành thanh 2 là ĐÚNG
  if (expectedTone === 3 && nextTone === 3 && heardTone === 2) {
    return true;
  }

  return heardTone === expectedTone;
}

/**
 * Kiểm định tất định (deterministic) giữa `expected_pinyin` và `heard_pinyin` của 1 âm tiết.
 * Chặn triệt để trường hợp AI báo is_correct=true dù thanh mẫu, vận mẫu hoặc thanh điệu bị lệch.
 */
export function comparePinyinPronunciation(
  tokens: Pick<PronunciationToken, 'hanzi' | 'expected_pinyin'>[],
  index: number,
  heardPinyin: string,
  uiLanguage: UiLanguage = 'vi'
): { isCorrect: boolean; errorType: TokenErrorType; reasonVi: string } {
  const isEn = uiLanguage === 'en';
  const expected = parsePinyinSyllable(tokens[index]?.expected_pinyin ?? '');
  const heard = parsePinyinSyllable(heardPinyin);

  if (!heard) {
    return {
      isCorrect: false,
      errorType: 'missing',
      reasonVi: isEn
        ? 'This syllable was not clearly heard in your recording.'
        : 'Không nghe rõ âm tiết này trong bản thu.',
    };
  }
  if (!expected) {
    return { isCorrect: true, errorType: 'none', reasonVi: '' };
  }

  if (heard.initial !== expected.initial) {
    return {
      isCorrect: false,
      errorType: 'initial',
      reasonVi: isEn
        ? `Heard initial "${heard.initial || '(none)'}" instead of "${expected.initial || '(none)'}". Check aspiration and tongue position.`
        : `Bạn đọc thanh mẫu "${heard.initial || '(không đầu âm)'}" thay vì "${expected.initial || '(không đầu âm)'}". Chú ý khẩu hình bật hơi và vị trí đặt lưỡi.`,
    };
  }

  if (heard.final !== expected.final) {
    return {
      isCorrect: false,
      errorType: 'final',
      reasonVi: isEn
        ? `Heard final "${heard.final}" instead of "${expected.final}". Adjust mouth opening or lip rounding.`
        : `Bạn đọc vận mẫu "${heard.final}" thay vì "${expected.final}". Hãy điều chỉnh độ mở miệng / tròn môi.`,
    };
  }

  const toneOk =
    heard.tone === expected.tone ||
    isValidToneSandhi(tokens, index, expected.tone, heard.tone);

  // Trường hợp đặc biệt của 一 và 不: dù expected_pinyin viết yī/bù hay yì/bú,
  // vẫn kiểm tra ngược xem heardTone có phạm luật biến điệu không (vd: 一杯 đọc yí là SAI)
  if (tokens[index].hanzi === '一' || tokens[index].hanzi === '不') {
    const sandhiOk = isValidToneSandhi(tokens, index, expected.tone, heard.tone);
    if (!sandhiOk) {
      return {
        isCorrect: false,
        errorType: 'tone',
        reasonVi:
          tokens[index].hanzi === '一'
            ? isEn
              ? 'Watch 一 tone sandhi: pronounce 4th tone (yì) before tones 1/2/3, and 2nd tone (yí) before tone 4.'
              : 'Chú ý quy tắc biến điệu của 一: đọc thanh 4 (yì) trước thanh 1/2/3 và đọc thanh 2 (yí) trước thanh 4.'
            : isEn
              ? 'Watch 不 tone sandhi: pronounce 2nd tone (bú) before tone 4, and keep 4th tone (bù) elsewhere.'
              : 'Chú ý quy tắc biến điệu của 不: đọc thanh 2 (bú) trước thanh 4 và giữ thanh 4 (bù) trước các thanh còn lại.',
      };
    }
    return { isCorrect: true, errorType: 'none', reasonVi: '' };
  }

  if (!toneOk) {
    return {
      isCorrect: false,
      errorType: 'tone',
      reasonVi: isEn
        ? `Wrong tone: heard ${heard.tone === 5 ? 'neutral tone' : `tone ${heard.tone}`} instead of ${expected.tone === 5 ? 'neutral tone' : `tone ${expected.tone}`}.`
        : `Sai thanh điệu: bạn đọc thanh ${heard.tone === 5 ? 'nhẹ' : heard.tone} thay vì thanh ${expected.tone === 5 ? 'nhẹ' : expected.tone}.`,
    };
  }

  return { isCorrect: true, errorType: 'none', reasonVi: '' };
}

/**
 * Độ tương đồng âm học [0..1] giữa 2 âm tiết Pinyin để phục vụ đối chiếu chuỗi (DP alignment).
 */
export function pinyinSimilarity(aRaw: string, bRaw: string): number {
  const a = parsePinyinSyllable(aRaw);
  const b = parsePinyinSyllable(bRaw);
  if (!a || !b) return 0;
  if (a.base === b.base && a.tone === b.tone) return 1.0;
  if (a.base === b.base) return 0.78;
  let score = 0;
  if (a.initial === b.initial && a.initial !== '') score += 0.4;
  if (a.final === b.final && a.final !== '') score += 0.45;
  if (a.tone === b.tone) score += 0.12;
  return score;
}
