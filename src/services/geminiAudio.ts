import { GoogleGenAI, ThinkingLevel, Type, type Part, type Schema, type ThinkingConfig } from '@google/genai';
import type {
  CompanionDifficulty,
  CompanionPersona,
  CorrectionStrictness,
  PronunciationToken,
  RoleplayHistoryItem,
  RoleplayScenario,
  TokenErrorType,
  TutorEvaluationResult,
  UiLanguage,
} from '../types/tutor';
import {
  comparePinyinPronunciation,
  isToneSandhiApplied,
  parsePinyinSyllable,
  pinyinSimilarity,
} from '../utils/pinyinAnalyzer';

export const DEFAULT_GEMINI_MODEL = 'gemini-4-hydrogen';
export const INVALID_LEGACY_MODELS: ReadonlySet<string> = new Set(['gemini-helium']);
export const MAX_ROLEPLAY_HISTORY_TURNS = 6;
export const MAX_COMPANION_HISTORY_TURNS = 8;

/**
 * Chọn mức thinking tối ưu độ trễ cho bước 2:
 * - Gemini 4 (`gemini-4-hydrogen`, `gemini-4-neon`, ...): dùng `LOW` để giảm độ trễ ~50%
 *   nhưng vẫn giữ nguyên độ chính xác âm học + JSON chuẩn (do đã có hậu kiểm tất định).
 * - Gemini 3 (`gemini-3.8-flash`, ...): dùng `MEDIUM`.
 */
export function buildStep2ThinkingConfig(model: string): ThinkingConfig | undefined {
  const lower = model.trim().toLowerCase();
  if (/^gemini-4(?:$|[.-])/.test(lower)) {
    return { thinkingLevel: ThinkingLevel.LOW };
  }
  if (/^gemini-3(?:$|[.-])/.test(lower)) {
    return { thinkingLevel: ThinkingLevel.MEDIUM };
  }
  return undefined;
}

/**
 * Xây dựng `thinkingConfig` an toàn theo đúng tài liệu Gemini API:
 * Chỉ áp dụng `thinkingLevel` cho họ Gemini 3 / Gemini 4 (tránh lỗi 400 nếu người dùng
 * nhập tay model thế hệ cũ hơn).
 */
export function buildThinkingConfig(
  model: string,
  level: ThinkingLevel
): ThinkingConfig | undefined {
  const lower = model.trim().toLowerCase();
  if (/^gemini-[34](?:$|[.-])/.test(lower)) {
    return { thinkingLevel: level };
  }
  return undefined;
}

const VALID_ERROR_TYPES: ReadonlySet<TokenErrorType> = new Set([
  'none',
  'tone',
  'initial',
  'final',
  'missing',
]);

export interface BlindHeardSyllable {
  hanzi: string;
  heard_pinyin: string;
  is_clear_mandarin: boolean;
  confidence: number;
}

export interface BlindAudioObservation {
  is_speech_detected: boolean;
  is_intelligible_mandarin: boolean;
  detected_language: 'zh' | 'vi' | 'mixed' | 'unclear' | 'silence';
  acoustic_clarity_score: number;
  spoken_syllables: BlindHeardSyllable[];
}

/**
 * Chuẩn hóa audio MIME type từ MediaRecorder sang định dạng được Gemini API hỗ trợ.
 * - Tách bỏ phần `;codecs=...` (ví dụ `audio/webm;codecs=opus` -> `audio/webm`).
 * - Safari trả về `audio/mp4` (container MP4 chứa AAC) -> ánh xạ sang `audio/m4a`.
 */
export function normalizeGeminiAudioMimeType(rawMimeType: string | undefined): string {
  const base = (rawMimeType || '').split(';')[0].trim().toLowerCase();
  if (!base) {
    return 'audio/webm';
  }
  if (base === 'audio/mp4' || base === 'audio/x-m4a') {
    return 'audio/m4a';
  }
  return base;
}

/**
 * Chuyển đổi Blob sang chuỗi base64 thuần (không chứa tiền tố data:...;base64,).
 */
export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Không thể đọc dữ liệu âm thanh sang base64.'));
        return;
      }
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => {
      reject(new Error('Lỗi khi mã hóa tệp ghi âm sang base64.'));
    };
    reader.readAsDataURL(blob);
  });
}

/**
 * Trích xuất các ký tự chữ Hán (CJK Unified Ideographs) từ một câu tiếng Trung.
 */
export function extractHanziChars(text: string): string[] {
  return Array.from(text).filter((ch) => /[\u4e00-\u9fff]/.test(ch));
}

const BLIND_TRANSCRIPTION_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    is_speech_detected: {
      type: Type.BOOLEAN,
      description: 'true nếu có tiếng người nói trong bản thu; false nếu chỉ là im lặng hoặc tiếng ồn.',
    },
    is_intelligible_mandarin: {
      type: Type.BOOLEAN,
      description:
        'true CHỈ KHI người nói thực sự phát âm thành từ/câu tiếng Trung Phổ thông có thể nhận diện được; false nếu nói lảm nhảm vô nghĩa, nói đại đại, nói tiếng Việt, hoặc phát âm mờ không thể hiểu.',
    },
    detected_language: {
      type: Type.STRING,
      enum: ['zh', 'vi', 'mixed', 'unclear', 'silence'],
      description:
        'Ngôn ngữ thực sự nghe được trong sóng âm: zh (tiếng Trung rõ ràng), vi (tiếng Việt), mixed (pha trộn), unclear (nói bừa/lảm nhảm/không rõ), silence (im lặng).',
    },
    acoustic_clarity_score: {
      type: Type.NUMBER,
      description:
        'Độ rõ nét và chuẩn xác âm học tổng thể của tiếng Trung nghe được (0-100). Nếu nói đại/lảm nhảm/nhầm tiếng Việt thì phải dưới 30.',
    },
    spoken_syllables: {
      type: Type.ARRAY,
      description:
        'Danh sách CHÍNH XÁC từng âm tiết vật lý thực sự phát ra theo thứ tự thời gian. Nếu người nói chỉ đọc 2 chữ thì CHỈ trả về 2 phần tử. TUYỆT ĐỐI không tự bịa hay sửa giúp thành câu hay hơn.',
      items: {
        type: Type.OBJECT,
        properties: {
          hanzi: {
            type: Type.STRING,
            description: '1 chữ Hán tương ứng với âm tiết nghe được (ghi "?" nếu là âm vô nghĩa/không phải tiếng Trung).',
          },
          heard_pinyin: {
            type: Type.STRING,
            description:
              'Pinyin có dấu thanh điệu phản ánh ĐÚNG cao độ & phụ âm/nguyên âm vật lý nghe được (ghi "???" nếu lẩm bẩm không rõ).',
          },
          is_clear_mandarin: {
            type: Type.BOOLEAN,
            description: 'true nếu âm tiết này thực sự là âm tiếng Trung rõ ràng; false nếu bị méo nặng, nói bừa hoặc nói tiếng Việt.',
          },
          confidence: {
            type: Type.NUMBER,
            description: 'Độ chắc chắn âm học từ 0 đến 100 cho âm tiết này.',
          },
        },
        required: ['hanzi', 'heard_pinyin', 'is_clear_mandarin', 'confidence'],
      },
    },
  },
  required: [
    'is_speech_detected',
    'is_intelligible_mandarin',
    'detected_language',
    'acoustic_clarity_score',
    'spoken_syllables',
  ],
  propertyOrdering: [
    'is_speech_detected',
    'is_intelligible_mandarin',
    'detected_language',
    'acoustic_clarity_score',
    'spoken_syllables',
  ],
};

export const TUTOR_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    tokens: {
      type: Type.ARRAY,
      description:
        'Danh sách từng chữ Hán (âm tiết) được chấm sát theo âm thanh thực tế. Không bao gồm dấu câu thuần túy.',
      items: {
        type: Type.OBJECT,
        properties: {
          hanzi: {
            type: Type.STRING,
            description: 'Chữ Hán đơn lẻ của âm tiết đang chấm.',
          },
          expected_pinyin: {
            type: Type.STRING,
            description: 'Pinyin chuẩn có dấu thanh điệu (ví dụ: nǐ, hǎo, qǐng).',
          },
          heard_pinyin: {
            type: Type.STRING,
            description:
              'Pinyin mô tả chính xác những gì thực sự nghe được từ sóng âm (KHÔNG tự động sửa thanh điệu/âm sai về expected_pinyin). Nếu người học KHÔNG đọc âm tiết này, BẮT BUỘC ghi "(thiếu)".',
          },
          is_correct: {
            type: Type.BOOLEAN,
            description:
              'true nếu phát âm & thanh điệu chấp nhận được (bao gồm khi áp dụng biến điệu đúng quy tắc); false nếu sai hoặc bị thiếu.',
          },
          error_type: {
            type: Type.STRING,
            enum: ['none', 'tone', 'initial', 'final', 'missing'],
            description:
              'Loại lỗi chính: none (đúng), tone (sai thanh điệu), initial (sai thanh mẫu/phụ âm đầu), final (sai vận mẫu/nguyên âm), missing (không đọc / bỏ sót âm).',
          },
          tip_vi: {
            type: Type.STRING,
            description:
              'Hướng dẫn khẩu hình/vị trí lưỡi/cách sửa thanh điệu ngắn gọn bằng tiếng Việt nếu sai (hoặc nhắc đọc bổ sung nếu thiếu); để chuỗi rỗng "" nếu đúng.',
          },
        },
        required: [
          'hanzi',
          'expected_pinyin',
          'heard_pinyin',
          'is_correct',
          'error_type',
          'tip_vi',
        ],
      },
    },
    grammar_feedback: {
      type: Type.OBJECT,
      properties: {
        has_error: {
          type: Type.BOOLEAN,
          description: 'true nếu câu người dùng nói có lỗi ngữ pháp, nói thiếu ý hoặc dùng từ chưa chuẩn.',
        },
        corrected_zh: {
          type: Type.STRING,
          description: 'Câu tiếng Trung đã sửa chuẩn ngữ pháp (hoặc câu gốc chuẩn nếu không có lỗi).',
        },
        corrected_pinyin: {
          type: Type.STRING,
          description: 'Pinyin có dấu thanh đầy đủ cho corrected_zh.',
        },
        native_zh: {
          type: Type.STRING,
          description:
            'Một cách diễn đạt KHẨU NGỮ bản xứ tự nhiên hơn (khác với corrected_zh nếu có cách nói đời thường hay hơn; nếu câu gốc đã hoàn toàn tự nhiên rồi thì có thể giữ giống corrected_zh).',
        },
        native_pinyin: {
          type: Type.STRING,
          description: 'Pinyin có dấu thanh đầy đủ cho native_zh.',
        },
        explanation_vi: {
          type: Type.STRING,
          description:
            'Giải thích ngắn gọn bằng tiếng Việt về lỗi ngữ pháp, phần đọc thiếu hoặc lý do cách nói bản xứ tự nhiên hơn.',
        },
      },
      required: [
        'has_error',
        'corrected_zh',
        'corrected_pinyin',
        'native_zh',
        'native_pinyin',
        'explanation_vi',
      ],
    },
    overall_score: {
      type: Type.NUMBER,
      description:
        'Điểm tổng thể từ 0 đến 100 tính DỰA TRÊN danh sách tokens đã chấm ở trên. Phải chấm nghiêm khắc, không chấm nới tay.',
    },
    ai_reply: {
      type: Type.OBJECT,
      properties: {
        zh: {
          type: Type.STRING,
          description:
            'Lời phản hồi của gia sư (Shadowing: nhận xét ngắn bằng tiếng Trung; Roleplay/Companion: lời đối đáp tiếp tục cuộc hội thoại tự nhiên).',
        },
        pinyin: {
          type: Type.STRING,
          description: 'Pinyin có dấu thanh đầy đủ cho ai_reply.zh.',
        },
        vi: {
          type: Type.STRING,
          description: 'Bản dịch tiếng Việt tự nhiên của ai_reply.zh.',
        },
      },
      required: ['zh', 'pinyin', 'vi'],
    },
  },
  required: ['overall_score', 'tokens', 'grammar_feedback', 'ai_reply'],
  propertyOrdering: ['tokens', 'grammar_feedback', 'overall_score', 'ai_reply'],
};

const ROLEPLAY_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    ...TUTOR_RESPONSE_SCHEMA.properties,
    completed_mission_indices: {
      type: Type.ARRAY,
      description:
        'Danh sách các chỉ số (0, 1, 2...) của những nhiệm vụ (missions) trong tình huống Roleplay mà người học ĐÃ HOÀN THÀNH qua lượt nói này (hoặc trong lịch sử). Để mảng rỗng [] nếu chưa hoàn thành nhiệm vụ nào mới.',
      items: { type: Type.INTEGER },
    },
  },
  required: [
    'overall_score',
    'tokens',
    'grammar_feedback',
    'ai_reply',
    'completed_mission_indices',
  ],
  propertyOrdering: [
    'tokens',
    'grammar_feedback',
    'overall_score',
    'ai_reply',
    'completed_mission_indices',
  ],
};

const COMPANION_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    ...TUTOR_RESPONSE_SCHEMA.properties,
    new_memory_facts: {
      type: Type.ARRAY,
      description:
        'Danh sách 0-2 ghi chú ngắn gọn bằng tiếng Việt về thông tin cá nhân mới của người học tiết lộ trong lượt nói này (tên, nghề nghiệp, sở thích, trình độ, kế hoạch...) để AI nhớ cho các cuộc trò chuyện sau. Để mảng rỗng [] nếu không có thông tin cá nhân mới.',
      items: {
        type: Type.STRING,
      },
    },
  },
  required: ['overall_score', 'tokens', 'grammar_feedback', 'ai_reply', 'new_memory_facts'],
  propertyOrdering: ['tokens', 'grammar_feedback', 'overall_score', 'ai_reply', 'new_memory_facts'],
};

export function buildTutorSystemPrompt(
  mode: 'shadowing' | 'roleplay',
  uiLanguage: UiLanguage = 'vi'
): string {
  if (uiLanguage === 'en') {
    return `You are an ULTRA-STRICT Mandarin Chinese (Putonghua) Speaking Tutor coaching an English-speaking learner.

## MANDATORY STRICT ACOUSTIC AUDITOR RULES
1. **Listen to the actual waveform — NEVER auto-correct or invent syllables**:
   - \`heard_pinyin\` MUST truthfully capture the pitch contour, initial consonant, and final vowel actually spoken in the audio.
   - NEVER copy characters from \`target_text\` or invent roleplay lines if the learner skipped words or spoke gibberish!
   - If the learner only spoke 2 characters of a 10-character sentence → mark all 8 unspoken syllables with \`heard_pinyin: "(missing)"\`, \`is_correct: false\`, \`error_type: "missing"\`.
   - Any mispronounced tone, initial, or final MUST be marked \`is_correct: false\` with the exact mispronounced Pinyin in \`heard_pinyin\`.

2. **Respect Mandarin TONE SANDHI rules — accept valid sandhi, CATCH invalid sandhi**:
   - Always put the **dictionary/citation Pinyin** in \`expected_pinyin\` (e.g. \`nǐ\`, \`hǎo\`, \`bù\`, \`yī\`), and the **actual heard Pinyin** in \`heard_pinyin\`.
   - **Double 3rd-tone sandhi**: Two consecutive 3rd tones (e.g. 你好 \`nǐ hǎo\` → \`ní hǎo\`, 很好 \`hěn hǎo\` → \`hén hǎo\`) pronounced as 2nd + 3rd tone is CORRECT.
   - **Half-third tone**: A 3rd tone dipping low (21) before tones 1, 2, 4, or neutral is CORRECT.
   - **一 (yī) sandhi**:
     - Standalone / counting / ordinals (\`第一天 dì yī tiān\`, \`星期一 xīngqīyī\`, \`十一 shíyī\`, \`一号 yī hào\`): MUST keep \`yī\` (1st tone).
     - Between identical verbs (\`看一看\`, \`试一试\`): neutral \`yi\` or \`yī\` → CORRECT.
     - Before 4th tone (\`一个 yí gè\`, \`一定 yídìng\`): \`yí\` (2nd tone) → CORRECT.
     - Before 1st/2nd/3rd tone (\`一杯 yì bēi\`, \`一起 yìqǐ\`): MUST be \`yì\` (4th tone). Pronouncing \`yí bēi\` is WRONG!
   - **不 (bù) sandhi**:
     - Between A-not-A questions (\`是不是\`, \`好不好\`, \`顺不顺利\`) or potential complements (\`对不起\`, \`听不懂\`): neutral \`bu\` → CORRECT.
     - Before 4th tone (\`不是 bú shì\`, \`不要 bú yào\`, \`不错 bú cuò\`): \`bú\` (2nd tone) → CORRECT.
     - Before 1st/2nd/3rd tone: keep \`bù\` (4th tone) → CORRECT.
   - **Erhua (儿)**: Accept both Beijing retroflex \`diǎnr\` and standard \`diǎn\` for \`点儿\`.

3. **Audit key Mandarin pronunciation pitfalls and write concise English articulation tips in \`tip_vi\`**:
   - **Tones (tone)**: 1st high flat (55), 2nd rising (35), 3rd low dipping (214/21), 4th sharp falling (51), neutral.
   - **Aspirated initials (initial)**: \`p, t, k, c, ch, q\` vs unaspirated \`b, d, g, z, zh, j\`.
   - **Retroflex vs Palatal vs Alveolar (initial)**: \`zh, ch, sh, r\` vs \`j, q, x\` vs \`z, c, s\`.
   - **Rounded vowel ü (final)**: \`nü, lü\` and \`ju, qu, xu, yu\` (round lips like "oo", tongue like "ee").

4. **Current Mode: ${mode === 'shadowing' ? 'SHADOWING (Target Sentence Repetition)' : 'ROLEPLAY / FREE CONVERSATION'}**:
${
  mode === 'shadowing'
    ? `   - Reconcile the independent blind audio transcript against EVERY Hanzi in \`target_text\`.
   - Return \`tokens\` covering every Hanzi character in \`target_text\` (excluding punctuation).
   - Any skipped or substituted character MUST have \`is_correct: false\`.
   - Calculate \`overall_score\` strictly proportional to accurate syllables / total syllables.`
    : `   - ONLY grade the syllables actually heard in the blind audio audit — NEVER invent scenario dialogue when the learner spoke unclearly.
   - Check grammar & natural native phrasing in \`grammar_feedback\`.
   - Continue the conversation naturally in \`ai_reply\`.`
}

5. **Output Format**:
   - Return pure JSON strictly matching the configured schema.
   - Write ALL feedback, articulation tips, grammar explanations, memory facts, and reply translations (\`tip_vi\`, \`explanation_vi\`, \`ai_reply.vi\`, \`new_memory_facts\`) in clear, concise, natural **ENGLISH**.`;
  }

  return `Bạn là Gia sư luyện nói tiếng Trung Quốc (Phổ thông / Putonghua) CỰC KỲ NGHIÊM KHẮC chuyên hướng dẫn người học Việt Nam.

## NGUYÊN TẮC BẮT BUỘC KHI NGHE ÂM THANH THỰC TẾ (STRICT ACOUSTIC AUDITOR)
1. **Lắng nghe sóng âm trực tiếp, TUYỆT ĐỐI KHÔNG tự động sửa lỗi hay tự bịa âm tiết**:
   - Trường \`heard_pinyin\` PHẢI phản ánh trung thực cao độ (pitch contour), thanh mẫu (initial) và vận mẫu (final) bạn thực sự nghe thấy trong bản thu.
   - TUYỆT ĐỐI KHÔNG suy diễn hay tự điền các chữ từ \`target_text\` hoặc từ ngữ cảnh kịch bản nếu người học nói đại, nói sai từ hoặc bỏ sót!
   - Nếu người học chỉ đọc 2 chữ của câu 10 chữ → 8 chữ còn lại BẮT BUỘC đặt \`heard_pinyin: "(thiếu)"\`, \`is_correct: false\`, \`error_type: "missing"\`.
   - Nếu người học đọc sai từ, đọc bừa hoặc sai thanh điệu/phụ âm → BẮT BUỘC đặt \`is_correct: false\` và ghi đúng âm sai vào \`heard_pinyin\`.

2. **Tôn trọng QUY TẮC BIẾN ĐIỆU (Tone Sandhi) — KHÔNG đánh dấu sai nếu biến điệu đúng, NHƯNG PHẢI bắt lỗi nếu biến điệu sai**:
   - Luôn ghi **Pinyin gốc từ điển** vào \`expected_pinyin\` (vd: \`nǐ\`, \`hǎo\`, \`bù\`, \`yī\`), còn \`heard_pinyin\` ghi đúng âm thực sự nghe được.
   - **Biến điệu thanh 3 kép**: Khi hai âm tiết thanh 3 đi liền nhau (ví dụ: 你好 \`nǐ hǎo\` → đọc thành \`ní hǎo\`, 很好 \`hěn hǎo\` → \`hén hǎo\`), đọc thành thanh 2 + thanh 3 là ĐÚNG.
   - **Bán tam thanh (Half-third tone)**: Thanh 3 đứng trước thanh 1, 2, 4 hoặc thanh nhẹ hạ xuống thấp (21) là ĐÚNG.
   - **Biến điệu của 一 (yī)**:
     - Đứng độc lập / số đếm / số thứ tự (\`第一天 dì yī tiān\`, \`星期一\`, \`十一\`, \`一号\`): giữ nguyên \`yī\` (thanh 1).
     - Giữa động từ lặp (\`看一看\`, \`试一试\`): thanh nhẹ \`yi\` hoặc \`yī\` → ĐÚNG.
     - Đứng trước thanh 4 (\`一个 yí gè\`, \`一定 yídìng\`): đọc \`yí\` (thanh 2) → ĐÚNG.
     - Đứng trước thanh 1, 2, 3 (\`一杯 yì bēi\`, \`一起 yìqǐ\`): BẮT BUỘC đọc \`yì\` (thanh 4). Nếu đọc thành \`yí bēi\` là SAI thanh điệu!
   - **Biến điệu của 不 (bù)**:
     - Giữa câu hỏi A不A (\`是不是\`, \`好不好\`, \`顺不顺利\`) hoặc bổ ngữ (\`对不起\`, \`听不懂\`): thanh nhẹ \`bu\` → ĐÚNG.
     - Đứng trước thanh 4 (\`不是 bú shì\`, \`不要 bú yào\`, \`不错 bú cuò\`): đọc \`bú\` (thanh 2) → ĐÚNG.
     - Đứng trước thanh 1, 2, 3: giữ \`bù\` (thanh 4) → ĐÚNG.
   - **Âm uốn lưỡi nhi hóa (儿)**: Chấp nhận cả giọng Bắc Kinh (\`diǎnr\`) lẫn phát âm tách rõ (\`diǎn\`) cho \`点儿\`.

3. **Soi kỹ các lỗi phát âm đặc thù của NGƯỜI VIỆT NAM và viết \`tip_vi\` ngắn gọn theo khẩu hình**:
   - **Thanh điệu (tone)**: thanh 1 cao phẳng (55), thanh 2 lên đều (35), thanh 3 trầm (214/21), thanh 4 rơi mạnh dứt khoát (51), thanh nhẹ.
   - **Âm bật hơi (initial)**: \`p, t, k, c, ch, q\` (dễ đọc thiếu hơi thành \`b, d, g, z, zh, j\`).
   - **Uốn lưỡi vs đầu lưỡi (initial)**: \`zh, ch, sh, r\` vs \`z, c, s\`.
   - **Nguyên âm ü (final)**: \`nü, lü\` và \`ju, qu, xu, yu\` (tròn môi như "u", lưỡi vị trí "i").

4. **Chế độ hiện tại: ${mode === 'shadowing' ? 'SHADOWING (Đọc nhại câu mẫu)' : 'ROLEPLAY / TRÒ CHUYỆN TỰ DO'}**:
${
  mode === 'shadowing'
    ? `   - Đối chiếu kết quả nghe mù độc lập và sóng âm với TỪNG chữ Hán trong \`target_text\`.
   - Trả về đủ danh sách \`tokens\` tương ứng các chữ Hán trong \`target_text\` (bỏ qua dấu câu).
   - Bất kỳ chữ Hán nào KHÔNG được đọc hoặc đọc thành từ khác hẳn phải bị đánh dấu \`is_correct: false\`.
   - Tính \`overall_score\` nghiêm khắc tỷ lệ thuận với số chữ thực sự đọc chuẩn / tổng số chữ.`
    : `   - CHỈ chấm các âm tiết thực sự xuất hiện trong kết quả nghe mù từ sóng âm — TUYỆT ĐỐI KHÔNG tự sáng tác câu từ kịch bản khi người học nói sai hoặc không rõ.
   - Kiểm tra ngữ pháp & độ tự nhiên trong \`grammar_feedback\`.
   - Trả lời hội thoại tự nhiên trong \`ai_reply\`.`
}

5. **Định dạng đầu ra**:
   - Chỉ trả về JSON thuần khớp hoàn toàn schema được cấu hình.
   - Mọi phần giải thích (\`tip_vi\`, \`explanation_vi\`, \`ai_reply.vi\`) viết bằng tiếng Việt tự nhiên, súc tích.`;
}

export function formatRoleplayHistoryForPrompt(
  historyTurns: RoleplayHistoryItem[],
  maxTurns = MAX_ROLEPLAY_HISTORY_TURNS
): { recentTurns: RoleplayHistoryItem[]; formattedText: string } {
  const recentTurns = historyTurns.slice(-maxTurns);
  if (recentTurns.length === 0) {
    return { recentTurns, formattedText: '(Chưa có lượt hội thoại trước đó)' };
  }

  const formattedText = recentTurns
    .map((turn, idx) => {
      const speaker = turn.role === 'assistant' ? 'AI' : 'Học viên';
      const pinyinPart = turn.pinyin ? ` (${turn.pinyin})` : '';
      return `${idx + 1}. ${speaker}: ${turn.zh}${pinyinPart}`;
    })
    .join('\n');

  return { recentTurns, formattedText };
}

/**
 * Kiểm định tất định từng token: nếu `heard_pinyin` và `expected_pinyin` khác nhau về
 * thanh mẫu / vận mẫu / thanh điệu (và không nằm trong quy tắc biến điệu hợp lệ),
 * bắt buộc đánh dấu `is_correct = false` ngay cả khi LLM đánh dấu nhầm là `true`.
 */
export function enforceDeterministicTokenAudit(
  tokens: PronunciationToken[],
  uiLanguage: UiLanguage = 'vi'
): PronunciationToken[] {
  const isEn = uiLanguage === 'en';
  const missingTag = isEn ? '(missing)' : '(thiếu)';

  return tokens.map((token, idx) => {
    if (
      token.error_type === 'missing' ||
      token.heard_pinyin === '(thiếu)' ||
      token.heard_pinyin.toLowerCase() === '(missing)'
    ) {
      return {
        ...token,
        heard_pinyin: missingTag,
        is_correct: false,
        error_type: 'missing',
        tip_vi:
          token.tip_vi ||
          (isEn
            ? 'You did not pronounce this syllable in the recording.'
            : 'Bạn chưa đọc âm tiết này trong bản thu.'),
      };
    }

    const check = comparePinyinPronunciation(tokens, idx, token.heard_pinyin, uiLanguage);
    if (!check.isCorrect && token.is_correct) {
      return {
        ...token,
        is_correct: false,
        error_type: check.errorType,
        tip_vi: token.tip_vi || check.reasonVi,
      };
    }

    // Cứu lỗi đánh nhầm (false negative): nếu AI quên quy tắc biến điệu chuẩn (vd: 你好 ní, 不要 bú, 第一天 yī)
    // nhưng âm thanh nghe được khớp 100% thanh mẫu, vận mẫu và luật biến điệu → khôi phục thành ĐÚNG.
    if (
      check.isCorrect &&
      !token.is_correct &&
      token.error_type === 'tone' &&
      isToneSandhiApplied(tokens, idx, token.heard_pinyin)
    ) {
      return {
        ...token,
        is_correct: true,
        error_type: 'none',
        tip_vi: '',
      };
    }

    return token;
  });
}

/**
 * Chuẩn hóa danh sách tokens của Shadowing về đúng từng chữ Hán trong `targetText` (1-1),
 * chống trường hợp LLM bỏ sót chữ cuối, đổi chữ Hán hoặc lọt dấu câu.
 */
export function normalizeShadowingTokensToTarget(
  tokens: PronunciationToken[],
  targetText: string,
  uiLanguage: UiLanguage = 'vi'
): PronunciationToken[] {
  const targetChars = extractHanziChars(targetText);
  if (targetChars.length === 0) {
    return tokens;
  }

  const isEn = uiLanguage === 'en';
  const missingTag = isEn ? '(missing)' : '(thiếu)';

  // Nếu số lượng & chữ Hán đã khớp 100% thì giữ nguyên
  if (
    tokens.length === targetChars.length &&
    tokens.every((tok, idx) => tok.hanzi === targetChars[idx])
  ) {
    return tokens;
  }

  // Căn chỉnh DP nhẹ giữa targetChars và tokens trả về từ bước 2
  const n = targetChars.length;
  const m = tokens.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  const trace: number[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));

  for (let i = 1; i <= n; i++) {
    dp[i][0] = -i;
    trace[i][0] = 2;
  }
  for (let j = 1; j <= m; j++) {
    dp[0][j] = -j;
    trace[0][j] = 3;
  }

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const match = targetChars[i - 1] === tokens[j - 1].hanzi ? 2 : -1;
      const diag = dp[i - 1][j - 1] + match;
      const up = dp[i - 1][j] - 1;
      const left = dp[i][j - 1] - 1;

      if (diag >= up && diag >= left) {
        dp[i][j] = diag;
        trace[i][j] = 1;
      } else if (up >= left) {
        dp[i][j] = up;
        trace[i][j] = 2;
      } else {
        dp[i][j] = left;
        trace[i][j] = 3;
      }
    }
  }

  const mapped: (PronunciationToken | null)[] = Array(n).fill(null);
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && trace[i][j] === 1) {
      mapped[i - 1] = tokens[j - 1];
      i -= 1;
      j -= 1;
    } else if (i > 0 && (j === 0 || trace[i][j] === 2)) {
      mapped[i - 1] = null;
      i -= 1;
    } else {
      j -= 1;
    }
  }

  return targetChars.map((ch, idx) => {
    const matched = mapped[idx];
    if (matched && matched.hanzi === ch) {
      return matched;
    }
    return {
      hanzi: ch,
      expected_pinyin: matched?.expected_pinyin || '',
      heard_pinyin: missingTag,
      is_correct: false,
      error_type: 'missing',
      tip_vi: isEn
        ? 'This syllable was not clearly pronounced in your recording.'
        : 'Bạn chưa đọc rõ âm tiết này trong bản thu.',
    };
  });
}

/**
 * Giới hạn điểm tổng thể nhất quán với danh sách tokens thực tế và độ rõ âm học.
 */
export function enforceScoreConsistency(
  rawScore: number,
  tokens: PronunciationToken[],
  acousticClarityCap?: number
): number {
  const clamped = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : 0;
  const clarityCeiling =
    typeof acousticClarityCap === 'number' && Number.isFinite(acousticClarityCap)
      ? Math.max(0, Math.min(100, Math.round(acousticClarityCap + 10)))
      : 100;

  if (tokens.length === 0) {
    return Math.min(clamped, clarityCeiling);
  }

  const total = tokens.length;
  const missingCount = tokens.filter((t) => t.error_type === 'missing').length;
  const spokenCount = total - missingCount;
  const correctCount = tokens.filter((t) => t.is_correct).length;
  const wrongSpokenCount = Math.max(0, spokenCount - correctCount);

  if (spokenCount === 0) {
    return 0;
  }

  const weightedMax = Math.round(((correctCount * 1 + wrongSpokenCount * 0.4) / total) * 100);
  const coverageCap = Math.round((spokenCount / total) * 100);

  return Math.max(0, Math.min(clamped, coverageCap, weightedMax, clarityCeiling));
}

/**
 * Đối chiếu chuỗi bằng Quy hoạch động (Needleman-Wunsch) giữa âm tiết nghe mù và câu mẫu.
 * Trả về mảng map `targetIndex -> BlindHeardSyllable | null`.
 */
function alignBlindToTargets(
  targets: PronunciationToken[],
  spoken: BlindHeardSyllable[]
): (BlindHeardSyllable | null)[] {
  const n = targets.length;
  const m = spoken.length;
  const gapPenalty = -0.35;

  const dp: number[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  const trace: number[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  // 1 = diagonal (match/sub), 2 = up (target missing), 3 = left (extra spoken)

  for (let i = 1; i <= n; i++) {
    dp[i][0] = i * gapPenalty;
    trace[i][0] = 2;
  }
  for (let j = 1; j <= m; j++) {
    dp[0][j] = j * gapPenalty;
    trace[0][j] = 3;
  }

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const t = targets[i - 1];
      const s = spoken[j - 1];
      const hanziExact = s.hanzi && t.hanzi === s.hanzi ? 1.15 : 0;
      const pySim = pinyinSimilarity(t.expected_pinyin, s.heard_pinyin);
      const matchScore = Math.max(hanziExact, pySim) - 0.25; // phạt nếu âm lệch hoàn toàn

      const diag = dp[i - 1][j - 1] + matchScore;
      const up = dp[i - 1][j] + gapPenalty;
      const left = dp[i][j - 1] + gapPenalty;

      if (diag >= up && diag >= left) {
        dp[i][j] = diag;
        trace[i][j] = 1;
      } else if (up >= left) {
        dp[i][j] = up;
        trace[i][j] = 2;
      } else {
        dp[i][j] = left;
        trace[i][j] = 3;
      }
    }
  }

  const aligned: (BlindHeardSyllable | null)[] = Array(n).fill(null);
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && trace[i][j] === 1) {
      aligned[i - 1] = spoken[j - 1];
      i -= 1;
      j -= 1;
    } else if (i > 0 && (j === 0 || trace[i][j] === 2)) {
      aligned[i - 1] = null;
      i -= 1;
    } else {
      j -= 1;
    }
  }

  return aligned;
}

/**
 * Hậu kiểm NGHIÊM NGẶT chế độ Shadowing bằng kết quả Nghe Mù + Đối chiếu Pinyin tất định.
 * Chặn triệt để cả 2 lỗi:
 * 1) Chỉ đọc 1-2 chữ nhưng AI tự chấm đúng cả câu 10 chữ.
 * 2) Nói đại đại / đọc sai từ / nói tiếng Việt nhưng AI vẫn báo đúng.
 */
export function reconcileShadowingWithBlindObservation(
  evaluation: TutorEvaluationResult,
  blindObservation: BlindAudioObservation,
  uiLanguage: UiLanguage = 'vi',
  targetText?: string
): TutorEvaluationResult {
  const baseTokens = targetText
    ? normalizeShadowingTokensToTarget(evaluation.tokens, targetText, uiLanguage)
    : evaluation.tokens;

  if (baseTokens.length === 0) {
    return evaluation;
  }
  const isEn = uiLanguage === 'en';
  const missingTag = isEn ? '(missing)' : '(thiếu)';

  // Chỉ xóa trắng thành (thiếu) khi thực sự im lặng, nói thuần tiếng Việt,
  // hoặc KHÔNG có bất kỳ âm tiết Pinyin nào phân tích được (chỉ là nhiễu/lẩm bẩm "???").
  // Nếu người mới học cố đọc đủ câu nhưng bị nặng giọng/sai nhiều thanh điệu (vd: "wú méi tán..."),
  // VẪN căn chỉnh từng âm tiết để hiển thị rõ từng chữ sai (Bạn đọc -> Chuẩn) thay vì xóa trắng!
  const parseableBlindSyllables = blindObservation.spoken_syllables.filter((s) =>
    Boolean(parsePinyinSyllable(s.heard_pinyin))
  );
  const isUnintelligible =
    !blindObservation.is_speech_detected ||
    blindObservation.detected_language === 'silence' ||
    blindObservation.detected_language === 'vi' ||
    parseableBlindSyllables.length === 0;

  if (isUnintelligible) {
    const heardSummary = blindObservation.spoken_syllables
      .map((s) => s.heard_pinyin)
      .filter(Boolean)
      .join(' ');
    const failedTokens: PronunciationToken[] = baseTokens.map((tok) => ({
      ...tok,
      heard_pinyin: missingTag,
      is_correct: false,
      error_type: 'missing',
      tip_vi: isEn
        ? 'No clear Mandarin pronunciation was recognized for this syllable. Listen to the native audio and speak slowly.'
        : 'Không nhận diện được phát âm tiếng Trung rõ ràng cho âm tiết này. Hãy nghe giọng mẫu rồi đọc chậm từng chữ.',
    }));
    return {
      ...evaluation,
      overall_score: 0,
      tokens: failedTokens,
      grammar_feedback: {
        ...evaluation.grammar_feedback,
        has_error: true,
        explanation_vi:
          blindObservation.detected_language === 'vi'
            ? isEn
              ? 'This recording sounded more like Vietnamese than Mandarin. Play the native sample and follow the Pinyin.'
              : 'Bản thu nghe giống tiếng Việt hơn là tiếng Trung. Hãy bấm "Nghe giọng mẫu" rồi đọc theo Pinyin nhé.'
            : isEn
              ? `Could not recognize clear Mandarin speech in this recording${heardSummary ? ` (only heard unclear sounds: "${heardSummary}")` : ''}. Please pronounce each syllable clearly.`
              : `Hệ thống không nhận diện được câu tiếng Trung rõ ràng trong bản thu${heardSummary ? ` (chỉ nghe thấy âm mờ: "${heardSummary}")` : ''}. Hãy đọc rõ ràng từng âm tiết theo câu mẫu.`,
      },
      ai_reply: {
        zh: '不好意思，我刚才没听清楚你的中文发音，请听一遍示范再试一次吧！',
        pinyin: 'Bù hǎoyìsi, wǒ gāngcái méi tīng qīngchu nǐ de Zhōngwén fāyīn, qǐng tīng yí biàn shìfàn zài shì yí cì ba!',
        vi: isEn
          ? 'Sorry, I could not clearly catch your Mandarin just now. Please listen to the native sample and try again!'
          : 'Xin lỗi, vừa rồi mình chưa nghe rõ tiếng Trung của bạn. Bạn nghe lại giọng mẫu rồi thử đọc lại nhé!',
      },
    };
  }

  const aligned = alignBlindToTargets(baseTokens, blindObservation.spoken_syllables);
  let missingCount = 0;

  const reconciledTokens: PronunciationToken[] = baseTokens.map((tok, idx) => {
    const blindSyl = aligned[idx];

    if (!blindSyl) {
      // Ngoại lệ âm uốn lưỡi nhi hóa (Erhua): vd 一点儿 đọc liền thành 1 âm tiết `diǎnr`
      // khiến chữ 儿 đã hòa vào âm tiết trước đó → không tính là đọc thiếu!
      const prevBlind = idx > 0 ? aligned[idx - 1] : null;
      const prevParsed = prevBlind ? parsePinyinSyllable(prevBlind.heard_pinyin) : null;
      if (tok.hanzi === '儿' && prevBlind && prevParsed?.hasErhua) {
        return {
          ...tok,
          expected_pinyin: tok.expected_pinyin || 'r',
          heard_pinyin: 'r',
          is_correct: true,
          error_type: 'none',
          tip_vi: '',
        };
      }

      missingCount += 1;
      return {
        ...tok,
        heard_pinyin: missingTag,
        is_correct: false,
        error_type: 'missing',
        tip_vi: isEn
          ? 'This syllable was skipped in your recording. Try reading the entire sentence.'
          : 'Bạn chưa đọc âm tiết này trong bản thu. Hãy đọc trọn vẹn cả câu mẫu.',
      };
    }

    // Kiểm tra xem âm tiết nghe mù có thực sự khớp với expected_pinyin của chữ mẫu không
    const blindCheck = comparePinyinPronunciation(
      baseTokens,
      idx,
      blindSyl.heard_pinyin,
      uiLanguage
    );
    const lowClarity = !blindSyl.is_clear_mandarin || blindSyl.confidence < 55;

    // Nếu bước nghe mù nghe ra âm hoàn toàn khác (nói đại/đọc sai từ/sai thanh điệu)
    // hoặc độ rõ quá thấp → BẮT BUỘC đánh sai và hiển thị đúng âm mà bước nghe mù đã nghe!
    if (!blindCheck.isCorrect || lowClarity) {
      const errorType: TokenErrorType = !blindCheck.isCorrect
        ? blindCheck.errorType
        : tok.error_type !== 'none'
          ? tok.error_type
          : 'tone';
      const displayHeard =
        blindSyl.heard_pinyin && blindSyl.heard_pinyin !== '???'
          ? blindSyl.heard_pinyin
          : tok.heard_pinyin || (isEn ? '(unclear)' : '(không rõ)');
      const tip =
        tok.tip_vi && !tok.is_correct
          ? tok.tip_vi
          : !blindCheck.isCorrect
            ? blindCheck.reasonVi
            : isEn
              ? 'This syllable was not crisp enough. Enunciate clearly with steady tone pitch.'
              : 'Phát âm âm tiết này chưa rõ nét. Hãy mở khẩu hình và đọc dứt khoát hơn.';

      return {
        ...tok,
        heard_pinyin: displayHeard,
        is_correct: false,
        error_type: errorType,
        tip_vi: tip,
      };
    }

    // Bước nghe mù xác nhận đúng âm, tiếp tục chạy hậu kiểm trên kết quả bước 2
    return tok;
  });

  const auditedTokens = enforceDeterministicTokenAudit(reconciledTokens, uiLanguage);
  const finalScore = enforceScoreConsistency(
    evaluation.overall_score,
    auditedTokens,
    blindObservation.acoustic_clarity_score
  );

  const spokenActualCount = auditedTokens.length - missingCount;
  const wrongCount = auditedTokens.filter((t) => !t.is_correct).length;
  const explanationVi =
    missingCount > 0
      ? isEn
        ? `Only ${spokenActualCount}/${auditedTokens.length} syllables of the target sentence were heard. Red characters mark skipped or inaccurate syllables — listen to the sample and try the full sentence.`
        : `Hệ thống chỉ nghe thấy ${spokenActualCount}/${auditedTokens.length} âm tiết của câu mẫu. Các chữ tô đỏ là phần đọc thiếu hoặc phát âm chưa chuẩn — hãy nghe mẫu rồi thử đọc lại trọn câu.`
      : !blindObservation.is_intelligible_mandarin && wrongCount > 0
        ? isEn
          ? `Several syllables had heavy accent or tone drift (${wrongCount}/${auditedTokens.length} to fix). Click each red character above to see exact Heard vs Target Pinyin and mouth-position tips.`
          : `Phát âm còn nhiều âm lệch thanh điệu/vận mẫu (${wrongCount}/${auditedTokens.length} âm cần chỉnh). Bấm vào từng chữ đỏ ở trên để xem rõ "Bạn đọc → Chuẩn" và mẹo đặt khẩu hình nhé.`
        : evaluation.grammar_feedback.explanation_vi;

  return {
    ...evaluation,
    tokens: auditedTokens,
    overall_score: finalScore,
    grammar_feedback: {
      ...evaluation.grammar_feedback,
      has_error: evaluation.grammar_feedback.has_error || missingCount > 0 || finalScore < 60,
      explanation_vi: explanationVi,
    },
  };
}

/**
 * Hậu kiểm chế độ Roleplay / Trò chuyện AI bằng kết quả Nghe Mù bước 1:
 * Chặn triệt để việc bước 2 (khi nhìn thấy bối cảnh kịch bản) tự bịa thêm chữ người dùng
 * không hề đọc hoặc âm thầm sửa lỗi phát âm mờ/sai thanh điệu thành đúng.
 */
export function reconcileOpenSpeechWithBlindObservation(
  evaluation: TutorEvaluationResult,
  blindObservation: BlindAudioObservation,
  uiLanguage: UiLanguage = 'vi'
): TutorEvaluationResult {
  if (evaluation.tokens.length === 0 || blindObservation.spoken_syllables.length === 0) {
    return {
      ...evaluation,
      overall_score: enforceScoreConsistency(
        evaluation.overall_score,
        evaluation.tokens,
        blindObservation.acoustic_clarity_score
      ),
    };
  }

  const isEn = uiLanguage === 'en';
  const aligned = alignBlindToTargets(evaluation.tokens, blindObservation.spoken_syllables);
  const reconciledTokens: PronunciationToken[] = [];

  for (let idx = 0; idx < evaluation.tokens.length; idx++) {
    const tok = evaluation.tokens[idx];
    const blindSyl = aligned[idx];

    if (!blindSyl) {
      // Nếu là chữ 儿 hòa âm trong âm tiết erhua trước đó → giữ lại như âm chuẩn
      const prevBlind = idx > 0 ? aligned[idx - 1] : null;
      const prevParsed = prevBlind ? parsePinyinSyllable(prevBlind.heard_pinyin) : null;
      if (tok.hanzi === '儿' && prevBlind && prevParsed?.hasErhua) {
        reconciledTokens.push({
          ...tok,
          expected_pinyin: tok.expected_pinyin || 'r',
          heard_pinyin: 'r',
          is_correct: true,
          error_type: 'none',
          tip_vi: '',
        });
      }
      // Ngược lại: bước 2 đã tự bịa thêm chữ không tồn tại trong sóng âm bước 1 → loại bỏ!
      continue;
    }

    const blindCheck = comparePinyinPronunciation(
      evaluation.tokens,
      idx,
      blindSyl.heard_pinyin,
      uiLanguage
    );
    const lowClarity = !blindSyl.is_clear_mandarin || blindSyl.confidence < 55;

    if (!blindCheck.isCorrect || lowClarity) {
      const errorType: TokenErrorType = !blindCheck.isCorrect
        ? blindCheck.errorType
        : tok.error_type !== 'none'
          ? tok.error_type
          : 'tone';
      const displayHeard =
        blindSyl.heard_pinyin && blindSyl.heard_pinyin !== '???'
          ? blindSyl.heard_pinyin
          : tok.heard_pinyin || (isEn ? '(unclear)' : '(không rõ)');
      const tip =
        tok.tip_vi && !tok.is_correct
          ? tok.tip_vi
          : !blindCheck.isCorrect
            ? blindCheck.reasonVi
            : isEn
              ? 'This syllable sounded unclear in the recording. Enunciate with clearer tone pitch.'
              : 'Âm tiết này trong bản thu nghe chưa rõ nét. Hãy đọc rõ thanh điệu và khẩu hình hơn.';

      reconciledTokens.push({
        ...tok,
        heard_pinyin: displayHeard,
        is_correct: false,
        error_type: errorType,
        tip_vi: tip,
      });
    } else {
      reconciledTokens.push(tok);
    }
  }

  const finalTokens =
    reconciledTokens.length > 0
      ? enforceDeterministicTokenAudit(reconciledTokens, uiLanguage)
      : enforceDeterministicTokenAudit(evaluation.tokens, uiLanguage);

  return {
    ...evaluation,
    tokens: finalTokens,
    overall_score: enforceScoreConsistency(
      evaluation.overall_score,
      finalTokens,
      blindObservation.acoustic_clarity_score
    ),
  };
}

/**
 * Tạo phản hồi trung thực khi ở chế độ Roleplay / Trò chuyện AI mà người dùng nói đại,
 * nói lảm nhảm hoặc nói tiếng Việt không thể nhận diện thành tiếng Trung.
 */
export function buildUnintelligibleOpenSpeechResult(
  blindObservation: BlindAudioObservation,
  speakerNameZh = 'AI',
  uiLanguage: UiLanguage = 'vi'
): TutorEvaluationResult {
  const isEn = uiLanguage === 'en';
  const unclearTokens: PronunciationToken[] = blindObservation.spoken_syllables
    .slice(0, 12)
    .map((s) => ({
      hanzi: s.hanzi && s.hanzi !== '?' ? s.hanzi : '？',
      expected_pinyin: '—',
      heard_pinyin: s.heard_pinyin || (isEn ? '(unclear)' : '(không rõ)'),
      is_correct: false,
      error_type: 'tone',
      tip_vi: isEn
        ? 'Syllable sounded unclear or did not match standard Mandarin.'
        : 'Âm tiết chưa rõ hoặc không giống tiếng Trung Phổ thông.',
    }));

  const reasonVi =
    blindObservation.detected_language === 'vi'
      ? isEn
        ? 'This recording sounded more like Vietnamese than Mandarin. Click "Redo" to try speaking in Chinese!'
        : 'Bản thu hiện nghe giống tiếng Việt hơn là tiếng Trung. Bạn hãy bấm "Nói lại" để đọc bằng tiếng Trung nhé!'
      : isEn
        ? 'Could not catch clear Mandarin words in this recording. Click "Redo" or "Delete" to try again!'
        : 'Mình chưa nghe rõ câu tiếng Trung trong bản thu (âm thanh mờ hoặc chưa đúng từ tiếng Trung). Bạn có thể bấm "Nói lại" hoặc "Xóa lượt này" để thu lại!';

  return {
    overall_score: Math.min(15, Math.max(0, Math.round(blindObservation.acoustic_clarity_score * 0.3))),
    tokens: unclearTokens,
    grammar_feedback: {
      has_error: true,
      corrected_zh: '',
      corrected_pinyin: '',
      native_zh: '',
      native_pinyin: '',
      explanation_vi: reasonVi,
    },
    ai_reply: {
      zh: '不好意思，我刚才没听清楚，你能再慢慢说一遍吗？',
      pinyin: 'Bù hǎoyìsi, wǒ gāngcái méi tīng qīngchu, nǐ néng zài mànmàn shuō yí biàn ma?',
      vi: isEn
        ? `${speakerNameZh}: Sorry, I didn't quite catch that — could you say it again a bit more slowly?`
        : `${speakerNameZh}: Xin lỗi, vừa rồi mình chưa nghe rõ, bạn có thể nói chậm lại một lần nữa được không?`,
    },
    new_memory_facts: [],
  };
}

export function parseBlindObservation(rawText: string): BlindAudioObservation {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    const parsed = JSON.parse(cleaned) as Record<string, unknown>;
    const rawSyllables = Array.isArray(parsed.spoken_syllables) ? parsed.spoken_syllables : [];
    const spoken_syllables: BlindHeardSyllable[] = rawSyllables
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => {
        const rawConf = Number(item.confidence);
        return {
          hanzi: String(item.hanzi ?? '').trim(),
          heard_pinyin: String(item.heard_pinyin ?? '').trim(),
          is_clear_mandarin: item.is_clear_mandarin !== false,
          confidence: Number.isFinite(rawConf) ? Math.max(0, Math.min(100, rawConf)) : 70,
        };
      })
      .filter((item) => item.hanzi.length > 0 || item.heard_pinyin.length > 0);

    const langRaw = String(parsed.detected_language ?? 'zh');
    const detected_language = (
      ['zh', 'vi', 'mixed', 'unclear', 'silence'].includes(langRaw) ? langRaw : 'unclear'
    ) as BlindAudioObservation['detected_language'];

    const clarityRaw = Number(parsed.acoustic_clarity_score);
    const acoustic_clarity_score = Number.isFinite(clarityRaw)
      ? Math.max(0, Math.min(100, Math.round(clarityRaw)))
      : 50;

    return {
      is_speech_detected: Boolean(parsed.is_speech_detected) && spoken_syllables.length > 0,
      is_intelligible_mandarin:
        Boolean(parsed.is_intelligible_mandarin) &&
        spoken_syllables.length > 0 &&
        detected_language !== 'vi' &&
        detected_language !== 'silence' &&
        detected_language !== 'unclear',
      detected_language,
      acoustic_clarity_score,
      spoken_syllables,
    };
  } catch {
    return {
      is_speech_detected: false,
      is_intelligible_mandarin: false,
      detected_language: 'unclear',
      acoustic_clarity_score: 0,
      spoken_syllables: [],
    };
  }
}

export function parseAndValidateEvaluation(
  rawText: string,
  uiLanguage: UiLanguage = 'vi'
): TutorEvaluationResult {
  const isEn = uiLanguage === 'en';
  const missingTag = isEn ? '(missing)' : '(thiếu)';
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error(
      isEn
        ? 'Gemini response was not valid JSON. Please try recording again.'
        : 'Phản hồi từ Gemini không phải JSON hợp lệ. Vui lòng thử thu âm lại.'
    );
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error(
      isEn
        ? 'Invalid JSON structure returned by Gemini.'
        : 'Cấu trúc JSON trả về từ Gemini không hợp lệ.'
    );
  }

  const obj = parsed as Record<string, unknown>;
  const rawScore = Number(obj.overall_score);

  const rawTokens = Array.isArray(obj.tokens) ? obj.tokens : [];
  const baseTokens: PronunciationToken[] = [];

  for (const rawItem of rawTokens) {
    if (!rawItem || typeof rawItem !== 'object') continue;
    const item = rawItem as Record<string, unknown>;
    const rawHanzi = String(item.hanzi ?? '').trim();
    const rawErrorType = String(item.error_type ?? 'none') as TokenErrorType;
    const expectedPinyin = String(item.expected_pinyin ?? '').trim();
    const heardPinyin = String(item.heard_pinyin ?? '').trim();
    const tipVi = String(item.tip_vi ?? '').trim();

    const isMarkedMissing =
      rawErrorType === 'missing' ||
      heardPinyin === '(thiếu)' ||
      heardPinyin.toLowerCase() === '(missing)' ||
      heardPinyin.toLowerCase() === 'missing';
    const isCorrect = isMarkedMissing ? false : Boolean(item.is_correct);
    const errorType: TokenErrorType = VALID_ERROR_TYPES.has(rawErrorType)
      ? rawErrorType
      : isCorrect
        ? 'none'
        : 'tone';
    const normalizedErrorType: TokenErrorType = isMarkedMissing
      ? 'missing'
      : isCorrect
        ? 'none'
        : errorType === 'none'
          ? 'tone'
          : errorType;

    // Lọc bỏ token chỉ chứa dấu câu thuần túy (giữ lại chữ Hán hoặc ký hiệu '？' cho âm không rõ)
    const hanziChars = extractHanziChars(rawHanzi);
    if (hanziChars.length === 0) {
      if (rawHanzi === '？' || rawHanzi === '?') {
        baseTokens.push({
          hanzi: '？',
          expected_pinyin: expectedPinyin || '—',
          heard_pinyin: isMarkedMissing ? missingTag : heardPinyin,
          is_correct: false,
          error_type: normalizedErrorType,
          tip_vi: tipVi,
        });
      }
      continue;
    }

    // Nếu LLM lỡ gộp 2+ chữ Hán vào 1 token (vd: "你好" / "nǐ hǎo"), tự động tách về 1 chữ = 1 token
    if (hanziChars.length > 1) {
      const expParts = expectedPinyin.split(/\s+/).filter(Boolean);
      const heardParts = isMarkedMissing ? [] : heardPinyin.split(/\s+/).filter(Boolean);
      hanziChars.forEach((ch, idx) => {
        baseTokens.push({
          hanzi: ch,
          expected_pinyin: expParts[idx] ?? expectedPinyin,
          heard_pinyin: isMarkedMissing ? missingTag : heardParts[idx] ?? heardPinyin,
          is_correct: isCorrect,
          error_type: normalizedErrorType,
          tip_vi: tipVi,
        });
      });
    } else {
      baseTokens.push({
        hanzi: hanziChars[0],
        expected_pinyin: expectedPinyin,
        heard_pinyin: isMarkedMissing ? missingTag : heardPinyin,
        is_correct: isCorrect,
        error_type: normalizedErrorType,
        tip_vi: tipVi,
      });
    }
  }

  const tokens = enforceDeterministicTokenAudit(baseTokens, uiLanguage);
  const overall_score = enforceScoreConsistency(rawScore, tokens);

  const rawGrammar = (obj.grammar_feedback && typeof obj.grammar_feedback === 'object'
    ? obj.grammar_feedback
    : {}) as Record<string, unknown>;

  const rawReply = (obj.ai_reply && typeof obj.ai_reply === 'object'
    ? obj.ai_reply
    : {}) as Record<string, unknown>;

  const rawMemory = Array.isArray(obj.new_memory_facts)
    ? obj.new_memory_facts
        .map((x) => String(x ?? '').trim())
        .filter((x) => x.length > 0)
        .slice(0, 3)
    : undefined;

  const rawMissions = Array.isArray(obj.completed_mission_indices)
    ? obj.completed_mission_indices
        .map((x) => Number(x))
        .filter((x) => Number.isInteger(x) && x >= 0 && x <= 10)
    : undefined;

  return {
    overall_score,
    tokens,
    grammar_feedback: {
      has_error: Boolean(rawGrammar.has_error),
      corrected_zh: String(rawGrammar.corrected_zh ?? '').trim(),
      corrected_pinyin: String(rawGrammar.corrected_pinyin ?? '').trim(),
      native_zh: String(rawGrammar.native_zh ?? '').trim(),
      native_pinyin: String(rawGrammar.native_pinyin ?? '').trim(),
      explanation_vi: String(rawGrammar.explanation_vi ?? '').trim(),
    },
    ai_reply: {
      zh: String(rawReply.zh ?? '').trim(),
      pinyin: String(rawReply.pinyin ?? '').trim(),
      vi: String(rawReply.vi ?? '').trim(),
    },
    ...(rawMemory ? { new_memory_facts: rawMemory } : {}),
    ...(rawMissions ? { completed_mission_indices: rawMissions } : {}),
  };
}

async function runBlindPhoneticAudit(
  ai: GoogleGenAI,
  activeModel: string,
  base64Audio: string,
  normalizedMime: string,
  durationLabel: string
): Promise<BlindAudioObservation> {
  const thinkingConfig = buildThinkingConfig(activeModel, ThinkingLevel.LOW);
  const blindResponse = await ai.models.generateContent({
    model: activeModel,
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: `Bạn là máy kiểm định âm học tiếng Trung NGHIÊM KHẮC (Strict Acoustic Phonetic Transcriber).
Hãy lắng nghe trực tiếp sóng âm đính kèm (thời lượng: ${durationLabel}) mà KHÔNG suy đoán trước nội dung hay kịch bản.

QUY TẮC BẮT BUỘC:
1. Ghi lại trung thực TỪNG ÂM TIẾT VẬT LÝ thực sự phát ra theo thứ tự thời gian (mỗi phần tử trong \`spoken_syllables\` đúng 1 chữ Hán + 1 âm tiết Pinyin; không gộp nhiều chữ vào 1 phần tử).
2. Nếu người nói chỉ đọc 1–2 chữ rồi im lặng, CHỈ trả về đúng 1–2 phần tử — TUYỆT ĐỐI không bịa thêm phần còn lại của câu quen thuộc.
3. \`heard_pinyin\` PHẢI ghi theo cao độ & âm vật lý thực tế nghe thấy (KHÔNG tự sửa về thanh từ điển hay thanh chuẩn):
   - Ví dụ: nếu người nói đọc "一杯" thành thanh 2 "yí bēi" → PHẢI ghi "yí", "bēi" (không sửa thành "yì").
   - Nếu người nói đọc thiếu bật hơi (ví dụ "qǐng" nghe thành "jǐng", "pà" nghe thành "bà") → PHẢI ghi đúng âm nghe được ("jǐng", "bà").
   - Soi kỹ ranh giới uốn lưỡi (\`zh, ch, sh, r\`) vs đầu lưỡi (\`z, c, s\`) vs mặt lưỡi (\`j, q, x\`) và nguyên âm tròn môi \`ü\` vs \`u\`.
4. Nếu người nói lẩm bẩm, nói đại đại/vô nghĩa, nói tiếng Việt/Anh, hoặc âm méo không thể nhận diện thành tiếng Trung Phổ thông → PHẢI đặt \`is_intelligible_mandarin: false\`, \`detected_language: "unclear"\` hoặc \`"vi"\`, và \`acoustic_clarity_score\` dưới 30.`,
          },
          {
            inlineData: {
              mimeType: normalizedMime,
              data: base64Audio,
            },
          },
        ],
      },
    ],
    config: {
      responseMimeType: 'application/json',
      responseSchema: BLIND_TRANSCRIPTION_SCHEMA,
      maxOutputTokens: 1024,
      ...(thinkingConfig ? { thinkingConfig } : {}),
    },
  });

  if (!blindResponse.text) {
    return {
      is_speech_detected: false,
      is_intelligible_mandarin: false,
      detected_language: 'unclear',
      acoustic_clarity_score: 0,
      spoken_syllables: [],
    };
  }

  return parseBlindObservation(blindResponse.text);
}

function mapGeminiError(error: unknown, model: string, uiLanguage: UiLanguage = 'vi'): Error {
  const isEn = uiLanguage === 'en';
  const message = error instanceof Error ? error.message : String(error);
  const lower = message.toLowerCase();

  if (
    lower.includes('api key') ||
    lower.includes('401') ||
    lower.includes('403') ||
    lower.includes('permission')
  ) {
    return new Error(
      isEn
        ? 'Gemini API Key is invalid or access was denied. Please check Settings.'
        : 'Gemini API Key không hợp lệ hoặc bị từ chối quyền truy cập. Hãy kiểm tra lại trong Cài đặt.'
    );
  }
  if (lower.includes('404') || lower.includes('not found')) {
    return new Error(
      isEn
        ? `Model "${model}" was not found. You can switch models in Settings (default: ${DEFAULT_GEMINI_MODEL}).`
        : `Không tìm thấy model "${model}". Bạn có thể đổi sang tên model khác trong Cài đặt (mặc định: ${DEFAULT_GEMINI_MODEL}).`
    );
  }
  if (lower.includes('429') || lower.includes('quota') || lower.includes('rate limit')) {
    return new Error(
      isEn
        ? 'API Key hit a rate limit or quota (429). Please wait a few seconds and try again.'
        : 'API Key đang chạm giới hạn tần suất (Rate limit / Quota). Vui lòng đợi vài giây rồi thử lại.'
    );
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return new Error(
      isEn
        ? 'Could not reach the Gemini API. Please check your internet connection.'
        : 'Không thể kết nối tới Gemini API. Vui lòng kiểm tra kết nối mạng.'
    );
  }
  return new Error(
    isEn ? `Gemini audio analysis failed: ${message}` : `Lỗi khi phân tích âm thanh với Gemini: ${message}`
  );
}

export interface ShadowingEvaluationParams {
  apiKey: string;
  model?: string;
  audioBlob: Blob;
  mimeType: string;
  targetText: string;
  durationSec?: number;
  uiLanguage?: UiLanguage;
}

export async function evaluateShadowingAudio({
  apiKey,
  model = DEFAULT_GEMINI_MODEL,
  audioBlob,
  mimeType,
  targetText,
  durationSec,
  uiLanguage = 'vi',
}: ShadowingEvaluationParams): Promise<TutorEvaluationResult> {
  const isEn = uiLanguage === 'en';
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error(
      isEn
        ? 'Please add your Gemini API Key in Settings before grading pronunciation.'
        : 'Vui lòng nhập Gemini API Key trong mục Cài đặt trước khi chấm phát âm.'
    );
  }
  const cleanTarget = targetText.trim();
  if (!cleanTarget) {
    throw new Error(
      isEn
        ? 'Please select or enter a target Chinese sentence before recording.'
        : 'Vui lòng chọn hoặc nhập câu tiếng Trung mẫu trước khi ghi âm.'
    );
  }

  const normalizedMime = normalizeGeminiAudioMimeType(mimeType || audioBlob.type);
  const base64Audio = await blobToBase64(audioBlob);
  const activeModel = model.trim() || DEFAULT_GEMINI_MODEL;
  const durationLabel =
    typeof durationSec === 'number' && durationSec > 0 ? `${durationSec.toFixed(1)}s` : 'unknown';

  try {
    const ai = new GoogleGenAI({ apiKey: trimmedKey });
    const targetChars = extractHanziChars(cleanTarget);
    const step2Thinking = buildStep2ThinkingConfig(activeModel);

    // TỐI ƯU ĐỘ TRỄ (~2x nhanh hơn): Chạy SONG SONG Bước 1 (Nghe mù không biết target_text)
    // và Bước 2 (Phân tích theo câu mẫu + mẹo khẩu hình + cách nói bản xứ), rồi hợp nhất
    // nghiêm ngặt bằng thuật toán Needleman-Wunsch DP + bộ kiểm định Pinyin tất định!
    const [blindObservation, response] = await Promise.all([
      runBlindPhoneticAudit(ai, activeModel, base64Audio, normalizedMime, durationLabel),
      ai.models.generateContent({
        model: activeModel,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Mode: SHADOWING
target_text (${targetChars.length} Hanzi): ${cleanTarget}
Duration: ${durationLabel}
Feedback Language: ${isEn ? 'ENGLISH (write tip_vi, explanation_vi, and ai_reply.vi in clear natural English!)' : 'VIETNAMESE (write tip_vi, explanation_vi, and ai_reply.vi in natural Vietnamese!)'}

STRICT RULES:
1. Return exactly ${targetChars.length} items in \`tokens\` matching every Hanzi in \`target_text\` (1 Hanzi per token, no punctuation).
2. Put dictionary/citation Pinyin in \`expected_pinyin\`, and the literal heard Pinyin from the waveform in \`heard_pinyin\` (NEVER auto-correct).
3. Any unspoken syllable → \`heard_pinyin: "${isEn ? '(missing)' : '(thiếu)'}"\`, \`is_correct: false\`, \`error_type: "missing"\`. Any mispronounced syllable → \`is_correct: false\` with exact heard Pinyin and concise mouth-position tip in \`tip_vi\`.
4. Accept valid tone sandhi (double 3rd tone, 一, 不, ordinal 一 keeping yī, A不A neutral bu, Beijing erhua 儿) and catch invalid sandhi (e.g. 一杯 spoken as yí is WRONG).
5. In \`grammar_feedback\`: \`corrected_zh\` is the clean target sentence; \`native_zh\` should offer a more colloquial/natural native alternative wording if a noticeably more idiomatic spoken phrasing exists (otherwise match \`corrected_zh\`).`,
              },
              {
                inlineData: {
                  mimeType: normalizedMime,
                  data: base64Audio,
                },
              },
            ],
          },
        ],
        config: {
          systemInstruction: buildTutorSystemPrompt('shadowing', uiLanguage),
          responseMimeType: 'application/json',
          responseSchema: TUTOR_RESPONSE_SCHEMA,
          maxOutputTokens: 2048,
          ...(step2Thinking ? { thinkingConfig: step2Thinking } : {}),
        },
      }),
    ]);

    if (!response.text) {
      throw new Error(
        isEn ? 'Gemini returned an empty evaluation.' : 'Gemini không trả về nội dung đánh giá.'
      );
    }

    const parsed = parseAndValidateEvaluation(response.text, uiLanguage);
    return reconcileShadowingWithBlindObservation(parsed, blindObservation, uiLanguage, cleanTarget);
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.startsWith('Phản hồi từ Gemini') || error.message.startsWith('Gemini response'))
    ) {
      throw error;
    }
    throw mapGeminiError(error, activeModel, uiLanguage);
  }
}

const STRICTNESS_GUIDES: Record<CorrectionStrictness, string> = {
  flow: 'Coaching style FLOW (Relaxed): prioritize natural conversational flow and encouragement; focus explanation_vi on errors that affect meaning while keeping heard_pinyin strictly honest.',
  balanced:
    'Coaching style BALANCED: clearly correct important tone/grammar issues and suggest natural native phrasing.',
  strict:
    'Coaching style STRICT COACH: audit every tone, tone sandhi, aspirated consonant, retroflex, and word order detail toward native-level accuracy.',
};

export interface RoleplayEvaluationParams {
  apiKey: string;
  model?: string;
  audioBlob: Blob;
  mimeType: string;
  scenario: RoleplayScenario;
  historyTurns: RoleplayHistoryItem[];
  completedMissionIndices?: number[];
  strictness?: CorrectionStrictness;
  durationSec?: number;
  uiLanguage?: UiLanguage;
}

export async function evaluateRoleplayAudio({
  apiKey,
  model = DEFAULT_GEMINI_MODEL,
  audioBlob,
  mimeType,
  scenario,
  historyTurns,
  completedMissionIndices = [],
  strictness = 'balanced',
  durationSec,
  uiLanguage = 'vi',
}: RoleplayEvaluationParams): Promise<TutorEvaluationResult> {
  const isEn = uiLanguage === 'en';
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error(
      isEn
        ? 'Please add your Gemini API Key in Settings before speaking.'
        : 'Vui lòng nhập Gemini API Key trong mục Cài đặt trước khi trò chuyện.'
    );
  }

  const normalizedMime = normalizeGeminiAudioMimeType(mimeType || audioBlob.type);
  const base64Audio = await blobToBase64(audioBlob);
  const activeModel = model.trim() || DEFAULT_GEMINI_MODEL;
  const { formattedText } = formatRoleplayHistoryForPrompt(historyTurns);
  const durationLabel =
    typeof durationSec === 'number' && durationSec > 0 ? `${durationSec.toFixed(1)}s` : 'unknown';
  const missionsBlock = scenario.missions
    .map((m, idx) => {
      const done = completedMissionIndices.includes(idx) ? '[DONE]' : '[TODO]';
      return `${idx}: ${done} ${m}`;
    })
    .join('\n');

  try {
    const ai = new GoogleGenAI({ apiKey: trimmedKey });

    // BƯỚC 1: Nghe mù KHÔNG biết tình huống Roleplay để chặn hoàn toàn việc AI tự bịa câu theo kịch bản
    const blindObservation = await runBlindPhoneticAudit(
      ai,
      activeModel,
      base64Audio,
      normalizedMime,
      durationLabel
    );

    if (
      !blindObservation.is_intelligible_mandarin ||
      blindObservation.acoustic_clarity_score < 35 ||
      blindObservation.spoken_syllables.length === 0
    ) {
      return buildUnintelligibleOpenSpeechResult(blindObservation, scenario.aiRoleVi, uiLanguage);
    }

    const blindSummary = blindObservation.spoken_syllables
      .map(
        (s, idx) =>
          `${idx + 1}. ${s.hanzi} (${s.heard_pinyin}, clear: ${s.is_clear_mandarin ? 'yes' : 'no'}, conf: ${s.confidence}%)`
      )
      .join('\n');

    const step2Thinking = buildStep2ThinkingConfig(activeModel);
    const response = await ai.models.generateContent({
      model: activeModel,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Mode: ROLEPLAY
Scenario: ${scenario.titleVi} (${scenario.titleZh}) — Level ${scenario.level}
Scene: ${scenario.sceneDescriptionVi}
AI Role: ${scenario.aiRoleVi} (${scenario.aiRoleZh})
Learner Role: ${scenario.userRoleVi}
${STRICTNESS_GUIDES[strictness]}
Feedback Language: ${isEn ? 'ENGLISH (write tip_vi, explanation_vi, and ai_reply.vi in clear natural English!)' : 'VIETNAMESE (write tip_vi, explanation_vi, and ai_reply.vi in natural Vietnamese!)'}
Audio duration: ${durationLabel}

Learner Missions:
${missionsBlock}

Recent history (max ${MAX_ROLEPLAY_HISTORY_TURNS} turns):
${formattedText}

INDEPENDENT BLIND AUDIO AUDIT (Clarity: ${blindObservation.acoustic_clarity_score}/100, ${blindObservation.spoken_syllables.length} syllables):
${blindSummary}

STRICT REQUIREMENTS:
1) ONLY grade syllables actually spoken in the blind audit above into \`tokens\` (1 Hanzi per token, no punctuation) — NEVER hallucinate scenario lines.
2) Mark any low-confidence or mispronounced tone/initial/final/sandhi as \`is_correct: false\`.
3) Provide grammar correction & a distinctly more natural colloquial phrasing (when applicable) in \`grammar_feedback\`.
4) Reply in character in \`ai_reply\` (keep Mandarin natural to ${scenario.level}).
5) In \`completed_mission_indices\`: return indices (0, 1, 2) of missions genuinely fulfilled in meaningful Mandarin.`,
            },
            {
              inlineData: {
                mimeType: normalizedMime,
                data: base64Audio,
              },
            },
          ],
        },
      ],
      config: {
        systemInstruction: buildTutorSystemPrompt('roleplay', uiLanguage),
        responseMimeType: 'application/json',
        responseSchema: ROLEPLAY_RESPONSE_SCHEMA,
        maxOutputTokens: 2048,
        ...(step2Thinking ? { thinkingConfig: step2Thinking } : {}),
      },
    });

    if (!response.text) {
      throw new Error(
        isEn ? 'Gemini returned an empty evaluation.' : 'Gemini không trả về nội dung đánh giá.'
      );
    }
    const parsed = parseAndValidateEvaluation(response.text, uiLanguage);
    return reconcileOpenSpeechWithBlindObservation(parsed, blindObservation, uiLanguage);
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.startsWith('Phản hồi từ Gemini') || error.message.startsWith('Gemini response'))
    ) {
      throw error;
    }
    throw mapGeminiError(error, activeModel, uiLanguage);
  }
}

export interface CompanionEvaluationParams {
  apiKey: string;
  model?: string;
  audioBlob: Blob;
  mimeType: string;
  persona: CompanionPersona;
  difficulty: CompanionDifficulty;
  strictness?: CorrectionStrictness;
  historyTurns: RoleplayHistoryItem[];
  memoryFacts?: string[];
  contextImageBase64?: string;
  contextImageMimeType?: string;
  durationSec?: number;
  uiLanguage?: UiLanguage;
}

const DIFFICULTY_GUIDES: Record<CompanionDifficulty, string> = {
  'hsk1-2':
    'Use simple HSK 1-2 Mandarin vocabulary, short sentences (1-2 sentences, under 22 Hanzi), easy for beginners.',
  hsk3: 'Use natural conversational HSK 3-4 Mandarin, medium length (1-3 sentences), warm and everyday.',
  native:
    'Speak fully natural native everyday Mandarin (including casual particles 呀/呢/吧/嘛), concise 1-3 sentences.',
};

export async function evaluateCompanionAudio({
  apiKey,
  model = DEFAULT_GEMINI_MODEL,
  audioBlob,
  mimeType,
  persona,
  difficulty,
  strictness = 'balanced',
  historyTurns,
  memoryFacts = [],
  contextImageBase64,
  contextImageMimeType,
  durationSec,
  uiLanguage = 'vi',
}: CompanionEvaluationParams): Promise<TutorEvaluationResult> {
  const isEn = uiLanguage === 'en';
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error(
      isEn
        ? 'Please add your Gemini API Key in Settings before chatting.'
        : 'Vui lòng nhập Gemini API Key trong mục Cài đặt trước khi trò chuyện.'
    );
  }

  const normalizedMime = normalizeGeminiAudioMimeType(mimeType || audioBlob.type);
  const base64Audio = await blobToBase64(audioBlob);
  const activeModel = model.trim() || DEFAULT_GEMINI_MODEL;
  const { formattedText } = formatRoleplayHistoryForPrompt(
    historyTurns,
    MAX_COMPANION_HISTORY_TURNS
  );
  const durationLabel =
    typeof durationSec === 'number' && durationSec > 0 ? `${durationSec.toFixed(1)}s` : 'unknown';
  const memoryBlock =
    memoryFacts.length > 0
      ? memoryFacts.map((fact, idx) => `- ${idx + 1}. ${fact}`).join('\n')
      : '(No saved personal facts yet)';

  try {
    const ai = new GoogleGenAI({ apiKey: trimmedKey });

    // BƯỚC 1: Nghe mù KHÔNG biết lịch sử hay nhân vật để tránh ảo giác câu nói
    const blindObservation = await runBlindPhoneticAudit(
      ai,
      activeModel,
      base64Audio,
      normalizedMime,
      durationLabel
    );

    if (
      !blindObservation.is_intelligible_mandarin ||
      blindObservation.acoustic_clarity_score < 35 ||
      blindObservation.spoken_syllables.length === 0
    ) {
      return buildUnintelligibleOpenSpeechResult(blindObservation, persona.nameZh, uiLanguage);
    }

    const blindSummary = blindObservation.spoken_syllables
      .map(
        (s, idx) =>
          `${idx + 1}. ${s.hanzi} (${s.heard_pinyin}, clear: ${s.is_clear_mandarin ? 'yes' : 'no'}, conf: ${s.confidence}%)`
      )
      .join('\n');

    const parts: Part[] = [
      {
        text: `Mode: NATIVE AI COMPANION FREE TALK
Persona: ${persona.nameVi} (${persona.nameZh})
Personality: ${persona.personalityPrompt}
Mandarin level for \`ai_reply.zh\`: ${DIFFICULTY_GUIDES[difficulty]}
${STRICTNESS_GUIDES[strictness]}
Feedback Language: ${isEn ? 'ENGLISH (write tip_vi, explanation_vi, ai_reply.vi, and new_memory_facts in clear natural English!)' : 'VIETNAMESE (write tip_vi, explanation_vi, ai_reply.vi, and new_memory_facts in natural Vietnamese!)'}
${contextImageBase64 ? 'The learner attached a context image this turn — observe it and naturally talk about details in the photo!' : ''}
Audio duration: ${durationLabel}

LONG-TERM MEMORY ABOUT LEARNER:
${memoryBlock}

Recent conversation history (max ${MAX_COMPANION_HISTORY_TURNS} turns):
${formattedText}

INDEPENDENT BLIND AUDIO AUDIT (Clarity: ${blindObservation.acoustic_clarity_score}/100, ${blindObservation.spoken_syllables.length} syllables):
${blindSummary}

STRICT REQUIREMENTS:
1) ONLY grade syllables actually heard in the blind audit above into \`tokens\`.
2) In \`grammar_feedback\`: suggest a more natural native Chinese phrasing with concise explanation in ${isEn ? 'English' : 'Vietnamese'}.
3) In \`ai_reply\`: stay 100% in character as ${persona.nameZh}, referencing memory, attached photo (if any), and conversation history.
4) In \`new_memory_facts\`: extract 0–2 brief memorable facts about the learner (name, job, hobbies, city, goals...) in ${isEn ? 'English' : 'Vietnamese'}, or [] if none.`,
      },
      {
        inlineData: {
          mimeType: normalizedMime,
          data: base64Audio,
        },
      },
    ];

    if (contextImageBase64 && contextImageMimeType) {
      parts.push({
        inlineData: {
          mimeType: contextImageMimeType,
          data: contextImageBase64,
        },
      });
    }

    const step2Thinking = buildStep2ThinkingConfig(activeModel);
    const response = await ai.models.generateContent({
      model: activeModel,
      contents: [{ role: 'user', parts }],
      config: {
        systemInstruction: buildTutorSystemPrompt('roleplay', uiLanguage),
        responseMimeType: 'application/json',
        responseSchema: COMPANION_RESPONSE_SCHEMA,
        maxOutputTokens: 2048,
        ...(step2Thinking ? { thinkingConfig: step2Thinking } : {}),
      },
    });

    if (!response.text) {
      throw new Error(
        isEn ? 'Gemini returned an empty reply.' : 'Gemini không trả về nội dung phản hồi.'
      );
    }
    const parsed = parseAndValidateEvaluation(response.text, uiLanguage);
    return reconcileOpenSpeechWithBlindObservation(parsed, blindObservation, uiLanguage);
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.startsWith('Phản hồi từ Gemini') || error.message.startsWith('Gemini response'))
    ) {
      throw error;
    }
    throw mapGeminiError(error, activeModel, uiLanguage);
  }
}
