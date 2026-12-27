import { GoogleGenAI, ThinkingLevel, Type, type Part, type Schema } from '@google/genai';
import { EDGE_CHINESE_VOICES } from '../data/curriculum';
import type {
  EdgeChineseVoice,
  GrammarQaResponse,
  HskLevel,
  ListeningStory,
  RoleplayCategory,
  RoleplayLevel,
  RoleplayScenario,
  ShadowingSentence,
  UiLanguage,
  WordViExplanation,
} from '../types/tutor';
import { buildThinkingConfig, DEFAULT_GEMINI_MODEL } from './geminiAudio';

const VALID_EDGE_VOICES = new Set<string>(EDGE_CHINESE_VOICES.map((v) => v.id));

function cleanJsonText(raw: string): string {
  return raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function mapGeneratorError(error: unknown, model: string, uiLanguage: UiLanguage = 'vi'): Error {
  const isEn = uiLanguage === 'en';
  const message = error instanceof Error ? error.message : String(error);
  const lower = message.toLowerCase();
  if (lower.includes('api key') || lower.includes('401') || lower.includes('403')) {
    return new Error(
      isEn
        ? 'Gemini API Key is invalid or denied. Please check Settings.'
        : 'Gemini API Key không hợp lệ hoặc bị từ chối quyền. Hãy kiểm tra trong Cài đặt.'
    );
  }
  if (lower.includes('404') || lower.includes('not found')) {
    return new Error(
      isEn
        ? `Model "${model}" not found. Check the model name in Settings.`
        : `Không tìm thấy model "${model}". Hãy kiểm tra tên model trong Cài đặt.`
    );
  }
  if (lower.includes('429') || lower.includes('quota')) {
    return new Error(
      isEn
        ? 'API Key hit rate limit (429). Please retry in a few seconds.'
        : 'API Key đang chạm giới hạn tần suất (429). Vui lòng thử lại sau vài giây.'
    );
  }
  return new Error(
    isEn ? `Could not generate content with Gemini: ${message}` : `Không thể tạo nội dung bằng Gemini: ${message}`
  );
}

const ROLEPLAY_GENERATOR_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    titleVi: { type: Type.STRING },
    titleZh: { type: Type.STRING },
    subtitleVi: { type: Type.STRING },
    sceneDescriptionVi: { type: Type.STRING },
    aiRoleVi: { type: Type.STRING },
    aiRoleZh: { type: Type.STRING },
    userRoleVi: { type: Type.STRING },
    userGoalVi: { type: Type.STRING },
    preferredEdgeVoice: {
      type: Type.STRING,
      enum: [
        'zh-CN-XiaoxiaoNeural',
        'zh-CN-YunxiNeural',
        'zh-CN-XiaoyiNeural',
        'zh-CN-YunjianNeural',
        'zh-TW-HsiaoChenNeural',
      ],
    },
    missions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    keyVocab: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          zh: { type: Type.STRING },
          pinyin: { type: Type.STRING },
          vi: { type: Type.STRING },
        },
        required: ['zh', 'pinyin', 'vi'],
      },
    },
    grammarNotes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          pattern: { type: Type.STRING },
          pinyin: { type: Type.STRING },
          explanationVi: { type: Type.STRING },
          exampleZh: { type: Type.STRING },
          examplePinyin: { type: Type.STRING },
          exampleVi: { type: Type.STRING },
        },
        required: [
          'pattern',
          'pinyin',
          'explanationVi',
          'exampleZh',
          'examplePinyin',
          'exampleVi',
        ],
      },
    },
    openingMessage: {
      type: Type.OBJECT,
      properties: {
        zh: { type: Type.STRING },
        pinyin: { type: Type.STRING },
        vi: { type: Type.STRING },
      },
      required: ['zh', 'pinyin', 'vi'],
    },
    starterHints: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          zh: { type: Type.STRING },
          pinyin: { type: Type.STRING },
          vi: { type: Type.STRING },
        },
        required: ['zh', 'pinyin', 'vi'],
      },
    },
  },
  required: [
    'titleVi',
    'titleZh',
    'subtitleVi',
    'sceneDescriptionVi',
    'aiRoleVi',
    'aiRoleZh',
    'userRoleVi',
    'userGoalVi',
    'preferredEdgeVoice',
    'missions',
    'keyVocab',
    'grammarNotes',
    'openingMessage',
    'starterHints',
  ],
};

export function parseGeneratedRoleplayScenario(
  rawText: string,
  category: RoleplayCategory,
  level: RoleplayLevel
): RoleplayScenario {
  const parsed = JSON.parse(cleanJsonText(rawText)) as Record<string, unknown>;
  const voiceRaw = String(parsed.preferredEdgeVoice ?? 'zh-CN-XiaoxiaoNeural');
  const preferredEdgeVoice: EdgeChineseVoice = VALID_EDGE_VOICES.has(voiceRaw)
    ? (voiceRaw as EdgeChineseVoice)
    : 'zh-CN-XiaoxiaoNeural';

  const missions = Array.isArray(parsed.missions)
    ? parsed.missions.map((m) => String(m ?? '').trim()).filter(Boolean).slice(0, 3)
    : [];

  const keyVocab = Array.isArray(parsed.keyVocab)
    ? parsed.keyVocab
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .map((x) => ({
          zh: String(x.zh ?? '').trim(),
          pinyin: String(x.pinyin ?? '').trim(),
          vi: String(x.vi ?? '').trim(),
        }))
        .filter((x) => x.zh)
        .slice(0, 5)
    : [];

  const grammarNotes = Array.isArray(parsed.grammarNotes)
    ? parsed.grammarNotes
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .map((x) => ({
          pattern: String(x.pattern ?? '').trim(),
          pinyin: String(x.pinyin ?? '').trim(),
          explanationVi: String(x.explanationVi ?? '').trim(),
          exampleZh: String(x.exampleZh ?? '').trim(),
          examplePinyin: String(x.examplePinyin ?? '').trim(),
          exampleVi: String(x.exampleVi ?? '').trim(),
        }))
        .filter((x) => x.pattern && x.exampleZh)
        .slice(0, 3)
    : [];

  const openingObj = (parsed.openingMessage && typeof parsed.openingMessage === 'object'
    ? parsed.openingMessage
    : {}) as Record<string, unknown>;

  const starterHints = Array.isArray(parsed.starterHints)
    ? parsed.starterHints
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .map((x) => ({
          zh: String(x.zh ?? '').trim(),
          pinyin: String(x.pinyin ?? '').trim(),
          vi: String(x.vi ?? '').trim(),
        }))
        .filter((x) => x.zh)
        .slice(0, 3)
    : [];

  return {
    id: `custom-rp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    category: category === 'custom' ? 'custom' : category,
    level,
    titleVi: String(parsed.titleVi ?? 'Tình huống giao tiếp mới').trim(),
    titleZh: String(parsed.titleZh ?? '情景对话').trim(),
    subtitleVi: String(parsed.subtitleVi ?? '').trim(),
    sceneDescriptionVi: String(parsed.sceneDescriptionVi ?? '').trim(),
    aiRoleVi: String(parsed.aiRoleVi ?? 'Đối tác hội thoại người Trung Quốc').trim(),
    aiRoleZh: String(parsed.aiRoleZh ?? '对话伙伴').trim(),
    userRoleVi: String(parsed.userRoleVi ?? 'Người học tiếng Trung').trim(),
    userGoalVi: String(parsed.userGoalVi ?? 'Hoàn thành 3 nhiệm vụ giao tiếp tự nhiên.').trim(),
    preferredEdgeVoice,
    missions:
      missions.length > 0
        ? missions
        : ['Mở lời và nêu đúng mục đích', 'Trao đổi chi tiết tự nhiên', 'Xác nhận kết quả và kết thúc lịch sự'],
    keyVocab,
    grammarNotes,
    openingMessage: {
      zh: String(openingObj.zh ?? '你好！请问有什么我可以帮你的吗？').trim(),
      pinyin: String(openingObj.pinyin ?? 'Nǐ hǎo! Qǐngwèn yǒu shénme wǒ kěyǐ bāng nǐ de ma?').trim(),
      vi: String(openingObj.vi ?? 'Xin chào! Tôi có thể giúp gì cho bạn?').trim(),
    },
    starterHints,
    isCustom: true,
    createdAt: new Date().toISOString(),
  };
}

export async function generateRoleplayScenario({
  apiKey,
  model = DEFAULT_GEMINI_MODEL,
  topicPrompt,
  level,
  category,
  imageBase64,
  imageMimeType,
  uiLanguage = 'vi',
}: {
  apiKey: string;
  model?: string;
  topicPrompt: string;
  level: RoleplayLevel;
  category: RoleplayCategory;
  imageBase64?: string;
  imageMimeType?: string;
  uiLanguage?: UiLanguage;
}): Promise<RoleplayScenario> {
  const isEn = uiLanguage === 'en';
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error(
      isEn
        ? 'Please add your Gemini API Key in Settings before generating a Roleplay scenario.'
        : 'Vui lòng nhập Gemini API Key trong Cài đặt trước khi tạo kịch bản Roleplay.'
    );
  }

  const activeModel = model.trim() || DEFAULT_GEMINI_MODEL;
  const langInstruction = isEn
    ? 'Write ALL titles, scene descriptions, 3 missions, grammar explanations, and translations (fields ending in Vi / vi) in clear, natural ENGLISH.'
    : 'Toàn bộ tiêu đề, mô tả bối cảnh, 3 nhiệm vụ, giải thích ngữ pháp, nghĩa tiếng Việt viết bằng tiếng Việt tự nhiên.';

  const parts: Part[] = [
    {
      text: `Design 1 vivid, practical Mandarin Chinese speaking Roleplay scenario combining Bunpo style (clear context, 4 key vocabulary items, 2 core grammar patterns) and Praktika style (3 concrete learner missions to complete in conversation).

Requested topic: "${topicPrompt.trim()}"
Target level: ${level}
Category: ${category}
${imageBase64 ? 'The user attached a scene photo — build the Roleplay scenario directly around details in this image!' : ''}

Requirements:
- ${langInstruction}
- All Pinyin MUST include accurate tone marks (ā á ǎ à ǖ ǘ ǚ ǜ).
- Pick \`preferredEdgeVoice\` matching the AI character's gender/persona.
- \`openingMessage\` is a natural 1–2 sentence opening line by the AI character.
- \`starterHints\` contains exactly 3 helpful learner responses appropriate for ${level}.`,
    },
  ];

  if (imageBase64 && imageMimeType) {
    parts.push({
      inlineData: {
        mimeType: imageMimeType,
        data: imageBase64,
      },
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey: trimmedKey });
    const thinkingConfig = buildThinkingConfig(activeModel, ThinkingLevel.LOW);
    const response = await ai.models.generateContent({
      model: activeModel,
      contents: [{ role: 'user', parts }],
      config: {
        responseMimeType: 'application/json',
        responseSchema: ROLEPLAY_GENERATOR_SCHEMA,
        ...(thinkingConfig ? { thinkingConfig } : {}),
      },
    });

    if (!response.text) {
      throw new Error(
        isEn ? 'Gemini did not return a Roleplay scenario.' : 'Gemini không trả về kịch bản Roleplay.'
      );
    }
    return parseGeneratedRoleplayScenario(response.text, category, level);
  } catch (err) {
    throw mapGeneratorError(err, activeModel, uiLanguage);
  }
}

const SHADOWING_DRILLS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    sentences: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          hanzi: { type: Type.STRING },
          pinyin: { type: Type.STRING },
          vi: { type: Type.STRING },
          focusTag: { type: Type.STRING },
          phoneticNoteVi: { type: Type.STRING },
        },
        required: ['hanzi', 'pinyin', 'vi', 'focusTag', 'phoneticNoteVi'],
      },
    },
  },
  required: ['sentences'],
};

export async function generateShadowingDrills({
  apiKey,
  model = DEFAULT_GEMINI_MODEL,
  topic,
  level,
  focusWeakness,
  uiLanguage = 'vi',
}: {
  apiKey: string;
  model?: string;
  topic: string;
  level: HskLevel;
  focusWeakness?: string;
  uiLanguage?: UiLanguage;
}): Promise<ShadowingSentence[]> {
  const isEn = uiLanguage === 'en';
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error(
      isEn
        ? 'Please add your Gemini API Key in Settings before generating drills.'
        : 'Vui lòng nhập Gemini API Key trong Cài đặt trước khi tạo câu Shadowing.'
    );
  }
  const activeModel = model.trim() || DEFAULT_GEMINI_MODEL;

  try {
    const ai = new GoogleGenAI({ apiKey: trimmedKey });
    const response = await ai.models.generateContent({
      model: activeModel,
      contents: isEn
        ? `Generate exactly 5 natural, practical Mandarin Chinese sentences for HSK ${level} Shadowing practice.
Topic: "${topic.trim() || 'Everyday conversation'}"
${focusWeakness ? `Prioritize drilling this specific pronunciation weakness: ${focusWeakness}` : ''}
Each sentence should be 8–18 Hanzi with accurate tone-marked Pinyin, and write \`vi\` (English translation), \`focusTag\`, and \`phoneticNoteVi\` (concise English articulation & tone-sandhi tip) in clear ENGLISH.`
        : `Hãy tạo đúng 5 câu tiếng Trung Phổ thông tự nhiên, giàu tính ứng dụng để người Việt luyện Shadowing ở trình độ HSK ${level}.
Chủ đề: "${topic.trim() || 'Giao tiếp hàng ngày'}"
${focusWeakness ? `Ưu tiên thiết kế các câu rèn khắc phục điểm yếu phát âm sau: ${focusWeakness}` : ''}
Mỗi câu dài 8-18 chữ Hán, Pinyin chuẩn có dấu thanh điệu (ghi rõ biến điệu nếu cần trong phoneticNoteVi), kèm nhãn trọng tâm phát âm và mẹo khẩu hình ngắn gọn bằng tiếng Việt.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: SHADOWING_DRILLS_SCHEMA,
        ...(buildThinkingConfig(activeModel, ThinkingLevel.LOW)
          ? { thinkingConfig: buildThinkingConfig(activeModel, ThinkingLevel.LOW) }
          : {}),
      },
    });

    if (!response.text) {
      throw new Error(
        isEn ? 'Gemini did not return any drill sentences.' : 'Gemini không trả về danh sách câu mẫu.'
      );
    }

    const parsed = JSON.parse(cleanJsonText(response.text)) as {
      sentences?: Array<Record<string, unknown>>;
    };
    const items = Array.isArray(parsed.sentences) ? parsed.sentences : [];

    return items
      .map((s, idx): ShadowingSentence => ({
        id: `custom-sh-${Date.now()}-${idx}`,
        level,
        hanzi: String(s.hanzi ?? '').trim(),
        pinyin: String(s.pinyin ?? '').trim(),
        vi: String(s.vi ?? '').trim(),
        focusTag: String(s.focusTag ?? `AI • HSK ${level}`).trim(),
        phoneticNoteVi: String(s.phoneticNoteVi ?? '').trim(),
        isCustom: true,
      }))
      .filter((s) => s.hanzi.length > 0);
  } catch (err) {
    throw mapGeneratorError(err, activeModel, uiLanguage);
  }
}

const LISTENING_STORY_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    titleVi: { type: Type.STRING },
    titleZh: { type: Type.STRING },
    topicTag: { type: Type.STRING },
    lines: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          zh: { type: Type.STRING },
          pinyin: { type: Type.STRING },
          vi: { type: Type.STRING },
        },
        required: ['zh', 'pinyin', 'vi'],
      },
    },
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          questionVi: { type: Type.STRING },
          optionsVi: { type: Type.ARRAY, items: { type: Type.STRING } },
          correctIndex: { type: Type.INTEGER },
          explanationVi: { type: Type.STRING },
        },
        required: ['questionVi', 'optionsVi', 'correctIndex', 'explanationVi'],
      },
    },
  },
  required: ['titleVi', 'titleZh', 'topicTag', 'lines', 'questions'],
};

export async function generateListeningStory({
  apiKey,
  model = DEFAULT_GEMINI_MODEL,
  topic,
  level,
  uiLanguage = 'vi',
}: {
  apiKey: string;
  model?: string;
  topic: string;
  level: HskLevel;
  uiLanguage?: UiLanguage;
}): Promise<ListeningStory> {
  const isEn = uiLanguage === 'en';
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error(
      isEn
        ? 'Please add your Gemini API Key in Settings before generating a story.'
        : 'Vui lòng nhập Gemini API Key trong Cài đặt trước khi tạo bài nghe.'
    );
  }
  const activeModel = model.trim() || DEFAULT_GEMINI_MODEL;

  try {
    const ai = new GoogleGenAI({ apiKey: trimmedKey });
    const response = await ai.models.generateContent({
      model: activeModel,
      contents: isEn
        ? `Write 1 short Mandarin Extensive Listening story (following the 98% Comprehensible Input rule) at HSK ${level} level.
Topic: "${topic.trim() || 'An enjoyable everyday weekend story'}"
Requirements:
- Exactly 5–6 coherent, natural sentences using HSK ${level} vocabulary.
- Write \`titleVi\`, \`topicTag\`, each line's \`vi\` translation, and 2 multiple-choice comprehension questions (\`questionVi\`, \`optionsVi\`, \`explanationVi\` quoting the Chinese evidence) in natural ENGLISH.`
        : `Hãy sáng tác 1 bài nghe ngắn tiếng Trung (Extensive Listening theo quy tắc 98% Comprehensible Input) trình độ HSK ${level}.
Chủ đề: "${topic.trim() || 'Cuộc sống thường ngày thú vị'}"
Yêu cầu:
- Gồm đúng 5-6 câu ngắn mạch lạc, tự nhiên như người bản xứ kể chuyện, từ vựng chuẩn HSK ${level}.
- Kèm đúng 2 câu hỏi trắc nghiệm nghe hiểu bằng tiếng Việt (mỗi câu 3 đáp án và giải thích dẫn chứng bằng chữ Hán từ bài nghe).`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: LISTENING_STORY_SCHEMA,
        ...(buildThinkingConfig(activeModel, ThinkingLevel.LOW)
          ? { thinkingConfig: buildThinkingConfig(activeModel, ThinkingLevel.LOW) }
          : {}),
      },
    });

    if (!response.text) {
      throw new Error(isEn ? 'Gemini did not return a story.' : 'Gemini không trả về bài nghe.');
    }

    const parsed = JSON.parse(cleanJsonText(response.text)) as Record<string, unknown>;
    const lines = Array.isArray(parsed.lines)
      ? parsed.lines
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
          .map((x) => ({
            zh: String(x.zh ?? '').trim(),
            pinyin: String(x.pinyin ?? '').trim(),
            vi: String(x.vi ?? '').trim(),
          }))
          .filter((x) => x.zh)
      : [];

    const questions = Array.isArray(parsed.questions)
      ? parsed.questions
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
          .map((x) => {
            const optionsVi = Array.isArray(x.optionsVi)
              ? x.optionsVi.map((o) => String(o ?? '').trim()).filter(Boolean)
              : [];
            const idx = Number(x.correctIndex);
            return {
              questionVi: String(x.questionVi ?? '').trim(),
              optionsVi,
              correctIndex:
                Number.isInteger(idx) && idx >= 0 && idx < optionsVi.length ? idx : 0,
              explanationVi: String(x.explanationVi ?? '').trim(),
            };
          })
          .filter((q) => q.questionVi && q.optionsVi.length >= 2)
      : [];

    return {
      id: `custom-story-${Date.now()}`,
      level,
      titleVi: String(parsed.titleVi ?? (isEn ? 'New AI Listening Story' : 'Bài nghe AI mới')).trim(),
      titleZh: String(parsed.titleZh ?? '听力短文').trim(),
      topicTag: String(parsed.topicTag ?? `AI • HSK ${level}`).trim(),
      lines,
      questions,
      isCustom: true,
    };
  } catch (err) {
    throw mapGeneratorError(err, activeModel, uiLanguage);
  }
}

const GRAMMAR_QA_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    titleVi: { type: Type.STRING },
    summaryVi: { type: Type.STRING },
    formula: { type: Type.STRING },
    commonMistakeVi: { type: Type.STRING },
    examples: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          zh: { type: Type.STRING },
          pinyin: { type: Type.STRING },
          vi: { type: Type.STRING },
        },
        required: ['zh', 'pinyin', 'vi'],
      },
    },
  },
  required: ['titleVi', 'summaryVi', 'formula', 'commonMistakeVi', 'examples'],
};

export async function askGrammarTutor({
  apiKey,
  model = DEFAULT_GEMINI_MODEL,
  question,
  uiLanguage = 'vi',
}: {
  apiKey: string;
  model?: string;
  question: string;
  uiLanguage?: UiLanguage;
}): Promise<GrammarQaResponse> {
  const isEn = uiLanguage === 'en';
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error(
      isEn
        ? 'Please add your Gemini API Key in Settings to ask the AI Grammar Tutor.'
        : 'Vui lòng nhập Gemini API Key trong Cài đặt để hỏi Gia sư Ngữ pháp AI.'
    );
  }
  const activeModel = model.trim() || DEFAULT_GEMINI_MODEL;

  try {
    const ai = new GoogleGenAI({ apiKey: trimmedKey });
    const response = await ai.models.generateContent({
      model: activeModel,
      contents: isEn
        ? `You are a Bunpo-style Mandarin Chinese grammar tutor: crisp, practical, intuitive, zero dry textbook fluff.
Learner question: "${question.trim()}"
Return JSON in clear ENGLISH:
- titleVi: short title for the grammar pattern / expression.
- summaryVi: concise 2–3 sentence explanation in English.
- formula: easy-to-remember structural formula.
- commonMistakeVi: 1 classic pitfall learners make with this pattern (in English).
- examples: exactly 2 practical examples (zh, tone-marked pinyin, and English translation in \`vi\`).`
        : `Bạn là Gia sư ngữ pháp tiếng Trung phong cách ứng dụng Bunpo cho người Việt: giải thích ngắn gọn, dễ hiểu, thực tế, tránh lý thuyết dài dòng.
Câu hỏi của học viên: "${question.trim()}"
Hãy trả về JSON chuẩn gồm:
- titleVi: tiêu đề ngắn gọn của điểm ngữ pháp / cách nói.
- summaryVi: giải thích súc tích 2-3 câu bằng tiếng Việt.
- formula: công thức mẫu câu ngắn gọn dễ nhớ.
- commonMistakeVi: 1 lỗi người Việt rất hay mắc khi dùng mẫu này.
- examples: đúng 2 câu ví dụ thực tế (zh, pinyin có dấu thanh, vi).`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: GRAMMAR_QA_SCHEMA,
        ...(buildThinkingConfig(activeModel, ThinkingLevel.LOW)
          ? { thinkingConfig: buildThinkingConfig(activeModel, ThinkingLevel.LOW) }
          : {}),
      },
    });

    if (!response.text) {
      throw new Error(
        isEn ? 'Gemini did not return a grammar answer.' : 'Gemini không trả về giải thích ngữ pháp.'
      );
    }

    const parsed = JSON.parse(cleanJsonText(response.text)) as Record<string, unknown>;
    const examples = Array.isArray(parsed.examples)
      ? parsed.examples
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
          .map((x) => ({
            zh: String(x.zh ?? '').trim(),
            pinyin: String(x.pinyin ?? '').trim(),
            vi: String(x.vi ?? '').trim(),
          }))
          .filter((x) => x.zh)
          .slice(0, 3)
      : [];

    return {
      titleVi: String(parsed.titleVi ?? (isEn ? 'Grammar Breakdown' : 'Giải đáp ngữ pháp')).trim(),
      summaryVi: String(parsed.summaryVi ?? '').trim(),
      formula: String(parsed.formula ?? '').trim(),
      commonMistakeVi: String(parsed.commonMistakeVi ?? '').trim(),
      examples,
    };
  } catch (err) {
    throw mapGeneratorError(err, activeModel, uiLanguage);
  }
}

const WORD_VI_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    meaningVi: { type: Type.STRING },
    nuanceVi: { type: Type.STRING },
    exampleZh: { type: Type.STRING },
    examplePinyin: { type: Type.STRING },
    exampleVi: { type: Type.STRING },
  },
  required: ['meaningVi', 'nuanceVi', 'exampleZh', 'examplePinyin', 'exampleVi'],
};

export async function explainWordInVietnamese({
  apiKey,
  model = DEFAULT_GEMINI_MODEL,
  word,
  sentenceContext,
  uiLanguage = 'vi',
}: {
  apiKey: string;
  model?: string;
  word: string;
  sentenceContext?: string;
  uiLanguage?: UiLanguage;
}): Promise<WordViExplanation> {
  const isEn = uiLanguage === 'en';
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error(
      isEn
        ? 'Add your Gemini API Key in Settings for AI contextual word explanations.'
        : 'Cần nhập Gemini API Key trong Cài đặt để dịch sắc thái tiếng Việt.'
    );
  }
  const activeModel = model.trim() || DEFAULT_GEMINI_MODEL;

  try {
    const ai = new GoogleGenAI({ apiKey: trimmedKey });
    const response = await ai.models.generateContent({
      model: activeModel,
      contents: isEn
        ? `Briefly explain the Mandarin Chinese word "${word.trim()}" in clear ENGLISH.${
            sentenceContext ? `\nSentence context: "${sentenceContext.trim()}"` : ''
          }
Return JSON: best contextual meaning in English (\`meaningVi\`), 1-sentence usage nuance/collocation note in English (\`nuanceVi\`), and 1 natural example sentence (\`exampleZh\`, \`examplePinyin\`, and English translation in \`exampleVi\`).`
        : `Giải thích ngắn gọn từ tiếng Trung "${word.trim()}" sang tiếng Việt cho người học.${
            sentenceContext ? `\nNgữ cảnh câu đang chứa từ này: "${sentenceContext.trim()}"` : ''
          }
Trả về JSON: nghĩa tiếng Việt sát ngữ cảnh nhất (meaningVi), sắc thái/lưu ý dùng từ ngắn gọn 1 câu (nuanceVi), và 1 câu ví dụ ngắn (exampleZh, examplePinyin, exampleVi).`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: WORD_VI_SCHEMA,
        ...(buildThinkingConfig(activeModel, ThinkingLevel.LOW)
          ? { thinkingConfig: buildThinkingConfig(activeModel, ThinkingLevel.LOW) }
          : {}),
      },
    });

    if (!response.text) {
      throw new Error(
        isEn ? 'Gemini did not return a word explanation.' : 'Gemini không trả về giải thích từ vựng.'
      );
    }

    const parsed = JSON.parse(cleanJsonText(response.text)) as Record<string, unknown>;
    return {
      meaningVi: String(parsed.meaningVi ?? '').trim(),
      nuanceVi: String(parsed.nuanceVi ?? '').trim(),
      exampleZh: String(parsed.exampleZh ?? '').trim(),
      examplePinyin: String(parsed.examplePinyin ?? '').trim(),
      exampleVi: String(parsed.exampleVi ?? '').trim(),
    };
  } catch (err) {
    throw mapGeneratorError(err, activeModel, uiLanguage);
  }
}
