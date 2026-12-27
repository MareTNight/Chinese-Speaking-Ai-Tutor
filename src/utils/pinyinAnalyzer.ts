import type { PronunciationToken, TokenErrorType, UiLanguage } from '../types/tutor';

export interface ParsedPinyin {
  raw: string;
  initial: string;
  final: string;
  tone: 1 | 2 | 3 | 4 | 5;
  base: string;
  hasErhua: boolean;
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

// Các chữ đứng trước 一 khiến 一 giữ nguyên thanh 1 (số thứ tự, ngày tháng, đếm số, từ cố định)
const YI_ORDINAL_PREFIXES = new Set([
  '第',
  '初',
  '十',
  '百',
  '千',
  '万',
  '亿',
  '零',
  '〇',
  '期', // 星期一
  '周', // 周一
  '拜', // 礼拜一
  '唯', // 唯一
  '统', // 统一
  '之', // 之一
  '单', // 单一
  '专', // 专一
  '一',
  '二',
  '三',
  '四',
  '五',
  '六',
  '七',
  '八',
  '九',
]);

// Các chữ đứng ngay sau 一 khiến 一 đọc theo số đếm / thứ tự (giữ nguyên thanh 1)
const YI_ORDINAL_SUFFIXES = new Set([
  '二',
  '三',
  '四',
  '五',
  '六',
  '七',
  '八',
  '九',
  '十',
  '零',
  '〇',
  '号',
  '楼',
  '班',
  '室',
  '线',
  '站',
  '路',
]);

// Các từ ghép phổ thông HSK có âm tiết thứ 2 đọc thanh nhẹ tự nhiên trong tiếng Phổ thông
const NATURAL_NEUTRAL_SECOND_COMPOUNDS = new Set([
  '名字',
  '朋友',
  '喜欢',
  '东西',
  '时候',
  '意思',
  '便宜',
  '客气',
  '清楚',
  '舒服',
  '漂亮',
  '认识',
  '告诉',
  '先生',
  '关系',
  '衣服',
  '地方',
  '明白',
  '知道',
  '头发',
  '眼睛',
  '耳朵',
  '休息',
  '照顾',
  '收拾',
  '热闹',
  '玻璃',
  '葡萄',
  '谢谢',
  '爸爸',
  '妈妈',
  '哥哥',
  '姐姐',
  '弟弟',
  '妹妹',
  '爷爷',
  '奶奶',
  '叔叔',
  '阿姨',
  '孩子',
  '杯子',
  '桌子',
  '椅子',
  '筷子',
  '饺子',
  '包子',
  '样子',
  '日子',
  '房子',
  '箱子',
  '本子',
  '句子',
  '什么',
  '怎么',
  '这么',
  '那么',
  '我们',
  '你们',
  '他们',
  '她们',
  '咱们',
  '人们',
]);

export function parsePinyinSyllable(raw: string): ParsedPinyin | null {
  const preNormalized = raw
    .trim()
    .toLowerCase()
    // Hỗ trợ chuẩn CC-CEDICT u: (vd: nu:3 -> nü3, lu:e4 -> lüe4) trước khi bỏ dấu câu
    .replace(/u:/g, 'ü')
    .replace(/['’.,?!，。？！\s()（）\-—_]/g, '');

  if (
    !preNormalized ||
    preNormalized === 'thiếu' ||
    preNormalized === 'missing' ||
    preNormalized === 'khôngrõ' ||
    preNormalized === 'unclear' ||
    /^\?+$/.test(preNormalized)
  ) {
    return null;
  }

  let tone: 1 | 2 | 3 | 4 | 5 = 5;
  let plain = '';

  // Chuẩn hóa NFD -> NFC để khớp đầy đủ ký tự có dấu thanh (kể cả combining marks)
  const nfc = preNormalized.normalize('NFC');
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

  // Âm uốn lưỡi hậu tố 'r' độc lập (cho chữ 儿 khi AI ký hiệu là "r")
  if (plain === 'r') {
    return {
      raw,
      initial: '',
      final: 'er',
      tone: 5,
      base: 'er',
      hasErhua: true,
    };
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

  // Tách hậu tố âm uốn lưỡi nhi hóa (Erhua, vd: diǎnr -> diǎn + erhua, zhèr -> zhè + erhua)
  // Giữ nguyên âm tiết độc lập 'er' (ér / ěr / èr)
  let hasErhua = false;
  if (plain !== 'er' && final.length >= 2 && final.endsWith('r')) {
    final = final.slice(0, -1);
    hasErhua = true;
  }

  return {
    raw,
    initial,
    final,
    tone,
    base: `${initial}${final}`,
    hasErhua,
  };
}

/**
 * Kiểm tra xem chữ 一 tại vị trí `index` có nằm trong ngữ cảnh số thứ tự / ngày tháng / đếm số
 * (bắt buộc giữ thanh 1 yī, KHÔNG biến điệu) hay không.
 */
export function isOrdinalOrNumberYi(
  tokens: Pick<PronunciationToken, 'hanzi' | 'expected_pinyin'>[],
  index: number
): boolean {
  const prev = tokens[index - 1]?.hanzi ?? '';
  const next = tokens[index + 1]?.hanzi ?? '';
  if (prev && YI_ORDINAL_PREFIXES.has(prev)) {
    return true;
  }
  if (next && YI_ORDINAL_SUFFIXES.has(next)) {
    return true;
  }
  return false;
}

/**
 * Kiểm tra xem thanh điệu thực tế nghe được có hợp lệ theo quy tắc biến điệu tiếng Trung không:
 * - Thanh 3 + Thanh 3 (vd: 你好 nǐ hǎo -> ní hǎo, 我很好 wó hén hǎo)
 * - Biến điệu của 一 (yī):
 *   + Số thứ tự / đếm số (第一天, 星期一, 十一, 一号, 一二三): giữ nguyên thanh 1 (yī)
 *   + Giữa 2 động từ lặp (看一看, 试一试): thanh nhẹ hoặc thanh 1
 *   + Trước thanh 4 (一个, 一定): yí (thanh 2)
 *   + Trước thanh 1/2/3 (一杯, 一起): yì (thanh 4)
 * - Biến điệu của 不 (bù):
 *   + Giữa cấu trúc A不A (是不是, 好不好, 顺不顺利) hoặc bổ ngữ khả năng (对不起, 听不懂): chấp nhận thanh nhẹ
 *   + Trước thanh 4 (不要, 不是): bú (thanh 2)
 *   + Trước thanh 1/2/3: bù (thanh 4)
 * - Thanh nhẹ tự nhiên ở âm tiết thứ 2 của từ lặp (谢谢, 看看) và từ ghép HSK phổ thông (名字, 朋友, 喜欢...)
 */
export function isValidToneSandhi(
  tokens: Pick<PronunciationToken, 'hanzi' | 'expected_pinyin'>[],
  index: number,
  expectedTone: 1 | 2 | 3 | 4 | 5,
  heardTone: 1 | 2 | 3 | 4 | 5
): boolean {
  const current = tokens[index];
  const prev = tokens[index - 1];
  const next = tokens[index + 1];
  const nextParsed = next ? parsePinyinSyllable(next.expected_pinyin) : null;
  const nextTone = nextParsed?.tone ?? null;

  if (current.hanzi === '一') {
    // Động từ lặp A一A (vd: 看一看, 试一试, 听一听): đọc thanh nhẹ hoặc thanh 1 đều chuẩn
    if (prev && next && prev.hanzi === next.hanzi) {
      return heardTone === 5 || heardTone === 1;
    }
    // Số thứ tự / ngày tháng / số đếm (vd: 第一天, 星期一, 十一点, 一号, 一楼, 一二三)
    if (isOrdinalOrNumberYi(tokens, index)) {
      return heardTone === 1;
    }
    // "一月" (Tháng 1): chuẩn là yī yuè, khẩu ngữ đôi khi đọc yí yuè
    if (next?.hanzi === '月') {
      return heardTone === 1 || heardTone === 2;
    }
    if (nextTone === 4) {
      return heardTone === 2;
    }
    if (nextTone === 1 || nextTone === 2 || nextTone === 3) {
      // Trước thanh 1/2/3: BẮT BUỘC yì (thanh 4) — KHÔNG chấp nhận yí (thanh 2) như "yí bēi"!
      return heardTone === 4;
    }
    return heardTone === 1;
  }

  if (current.hanzi === '不') {
    // Cấu trúc câu hỏi chính phản A不A (是不是, 好不好, 顺不顺利): thanh nhẹ hoàn toàn tự nhiên
    if (prev && next && prev.hanzi === next.hanzi) {
      return heardTone === 5 || (nextTone === 4 ? heardTone === 2 : heardTone === 4);
    }
    // Bổ ngữ khả năng / từ cố định thanh nhẹ (对不起 duìbuqǐ, 听不懂, 差不多)
    if (expectedTone === 5) {
      return heardTone === 5 || (nextTone === 4 ? heardTone === 2 : heardTone === 4);
    }
    if (nextTone === 4) {
      return heardTone === 2;
    }
    return heardTone === 4;
  }

  // Biến điệu thanh 3 kép: thanh 3 đứng trước thanh 3 đọc thành thanh 2 là ĐÚNG
  if (expectedTone === 3 && nextTone === 3 && heardTone === 2) {
    return true;
  }

  // Âm tiết lặp thứ 2 (谢谢 xièxie, 妈妈 māma, 看看 kànkan) hoặc từ ghép thanh nhẹ tự nhiên (名字 míngzi, 喜欢 xǐhuan)
  if (heardTone === 5 && prev) {
    if (prev.hanzi === current.hanzi) {
      return true;
    }
    if (NATURAL_NEUTRAL_SECOND_COMPOUNDS.has(`${prev.hanzi}${current.hanzi}`)) {
      return true;
    }
  }

  return heardTone === expectedTone;
}

/**
 * Trả về true nếu người học phát âm chuẩn nhờ áp dụng quy tắc biến điệu (thanh điệu đọc khác
 * thanh gốc từ điển nhưng hoàn toàn đúng ngữ âm tiếng Trung, ví dụ 你好 nǐ -> ní, 不要 bù -> bú).
 */
export function isToneSandhiApplied(
  tokens: Pick<PronunciationToken, 'hanzi' | 'expected_pinyin'>[],
  index: number,
  heardPinyin: string
): boolean {
  const expected = parsePinyinSyllable(tokens[index]?.expected_pinyin ?? '');
  const heard = parsePinyinSyllable(heardPinyin);
  if (!expected || !heard) return false;
  if (expected.initial !== heard.initial || expected.final !== heard.final) return false;
  if (expected.tone === heard.tone) return false;
  return isValidToneSandhi(tokens, index, expected.tone, heard.tone);
}

const ASPIRATED_PAIRS: Record<string, string> = {
  p: 'b',
  t: 'd',
  k: 'g',
  q: 'j',
  c: 'z',
  ch: 'zh',
};

const RETROFLEX_SET = new Set(['zh', 'ch', 'sh', 'r']);
const DENTAL_SET = new Set(['z', 'c', 's']);

function buildInitialTip(expectedInit: string, heardInit: string, isEn: boolean): string {
  // Nhầm âm bật hơi thành không bật hơi (p->b, t->d, k->g, q->j, c->z, ch->zh)
  if (ASPIRATED_PAIRS[expectedInit] === heardInit) {
    return isEn
      ? `Initial "${expectedInit}" is ASPIRATED (you said "${heardInit}"). Push a strong burst of air out when releasing.`
      : `Âm "${expectedInit}" cần BẬT HƠI mạnh (bạn đang đọc thiếu hơi thành "${heardInit}"). Đặt tay trước miệng phải cảm nhận luồng hơi bật ra rõ.`;
  }
  // Bật hơi thừa (b->p, d->t, ...)
  if (ASPIRATED_PAIRS[heardInit] === expectedInit) {
    return isEn
      ? `Initial "${expectedInit}" is UNASPIRATED (you over-aspirated as "${heardInit}"). Release softly without pushing air.`
      : `Âm "${expectedInit}" KHÔNG bật hơi (bạn đang bật hơi quá mạnh thành "${heardInit}"). Thả nhẹ luồng hơi thôi nhé.`;
  }
  // Nhầm uốn lưỡi (zh/ch/sh/r) với đầu lưỡi (z/c/s)
  if (RETROFLEX_SET.has(expectedInit) && DENTAL_SET.has(heardInit)) {
    return isEn
      ? `"${expectedInit}" is retroflex (heard flat "${heardInit}"). Curl the tip of your tongue up toward the hard palate.`
      : `Âm "${expectedInit}" là âm UỐN LƯỠI (bạn đang đọc thẳng lưỡi thành "${heardInit}"). Cong đầu lưỡi lên sát vòm miệng trên.`;
  }
  if (DENTAL_SET.has(expectedInit) && RETROFLEX_SET.has(heardInit)) {
    return isEn
      ? `"${expectedInit}" is flat dental (heard retroflex "${heardInit}"). Keep the tongue tip flat behind the upper teeth.`
      : `Âm "${expectedInit}" là âm ĐẦU LƯỠI THẲNG (bạn đang uốn lưỡi thành "${heardInit}"). Đưa đầu lưỡi thẳng ra sau chân răng cửa trên.`;
  }
  return isEn
    ? `Heard initial "${heardInit || '(none)'}" instead of "${expectedInit || '(none)'}". Check aspiration and tongue position.`
    : `Bạn đọc thanh mẫu "${heardInit || '(không đầu âm)'}" thay vì "${expectedInit || '(không đầu âm)'}". Chú ý khẩu hình bật hơi và vị trí đặt lưỡi.`;
}

function buildFinalTip(expectedFinal: string, heardFinal: string, isEn: boolean): string {
  if (expectedFinal.includes('ü') && !heardFinal.includes('ü')) {
    return isEn
      ? `Round your lips tightly like "oo" while keeping your tongue in the "ee" position for "${expectedFinal}" (heard "${heardFinal}").`
      : `Vận mẫu "${expectedFinal}" chứa nguyên âm tròn môi ü (bạn đọc thành "${heardFinal}"). Chu tròn môi như đọc "u" nhưng giữ lưỡi ở vị trí chữ "i".`;
  }
  return isEn
    ? `Heard final "${heardFinal}" instead of "${expectedFinal}". Adjust mouth opening and vowel ending.`
    : `Bạn đọc vận mẫu "${heardFinal}" thay vì "${expectedFinal}". Điều chỉnh độ mở miệng và kết thúc nguyên âm rõ hơn.`;
}

function buildToneTip(expectedTone: number, heardTone: number, isEn: boolean): string {
  const toneGuideVi: Record<number, string> = {
    1: 'thanh 1 (cao và phẳng đều 55)',
    2: 'thanh 2 (đi lên dứt khoát từ trung bình lên cao 35)',
    3: 'thanh 3 (hạ thấp trầm sâu 214/21)',
    4: 'thanh 4 (rơi mạnh và ngắn từ cao xuống thấp 51)',
    5: 'thanh nhẹ (đọc ngắn, nhẹ, thả lỏng)',
  };
  const toneGuideEn: Record<number, string> = {
    1: '1st tone (high and steady flat 55)',
    2: '2nd tone (clean rising pitch 35)',
    3: '3rd tone (low dipping tone 214/21)',
    4: '4th tone (sharp, crisp falling drop 51)',
    5: 'neutral tone (short and light)',
  };
  const heardLabel = isEn
    ? heardTone === 5
      ? 'neutral tone'
      : `tone ${heardTone}`
    : heardTone === 5
      ? 'thanh nhẹ'
      : `thanh ${heardTone}`;
  return isEn
    ? `Wrong tone: heard ${heardLabel} instead of ${toneGuideEn[expectedTone]}.`
    : `Sai thanh điệu: bạn đọc ${heardLabel} thay vì ${toneGuideVi[expectedTone]}.`;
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
      reasonVi: buildInitialTip(expected.initial, heard.initial, isEn),
    };
  }

  if (heard.final !== expected.final) {
    return {
      isCorrect: false,
      errorType: 'final',
      reasonVi: buildFinalTip(expected.final, heard.final, isEn),
    };
  }

  // Trường hợp đặc biệt của 一 và 不: dù expected_pinyin viết yī/bù hay yì/bú,
  // vẫn kiểm tra ngược xem heardTone có phạm luật biến điệu hoặc luật số thứ tự không
  if (tokens[index].hanzi === '一' || tokens[index].hanzi === '不') {
    const sandhiOk = isValidToneSandhi(tokens, index, expected.tone, heard.tone);
    if (!sandhiOk) {
      const isYiOrdinal = tokens[index].hanzi === '一' && isOrdinalOrNumberYi(tokens, index);
      return {
        isCorrect: false,
        errorType: 'tone',
        reasonVi:
          tokens[index].hanzi === '一'
            ? isYiOrdinal
              ? isEn
                ? 'Here 一 is an ordinal/number (e.g. 第一, 星期一, 十一), so keep 1st tone (yī) without sandhi.'
                : 'Ở đây 一 là số thứ tự / số đếm (vd: 第一, 星期一, 十一) nên giữ nguyên thanh 1 (yī), không biến điệu.'
              : isEn
                ? 'Watch 一 tone sandhi: pronounce 4th tone (yì) before tones 1/2/3, and 2nd tone (yí) before tone 4.'
                : 'Chú ý quy tắc biến điệu của 一: đọc thanh 4 (yì) trước thanh 1/2/3 và đọc thanh 2 (yí) trước thanh 4.'
            : isEn
              ? 'Watch 不 tone sandhi: pronounce 2nd tone (bú) before tone 4, and keep 4th tone (bù) elsewhere.'
              : 'Chú ý quy tắc biến điệu của 不: đọc thanh 2 (bú) trước thanh 4 và giữ thanh 4 (bù) trước các thanh còn lại.',
      };
    }
    return { isCorrect: true, errorType: 'none', reasonVi: '' };
  }

  const toneOk =
    heard.tone === expected.tone ||
    isValidToneSandhi(tokens, index, expected.tone, heard.tone);

  if (!toneOk) {
    return {
      isCorrect: false,
      errorType: 'tone',
      reasonVi: buildToneTip(expected.tone, heard.tone, isEn),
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
