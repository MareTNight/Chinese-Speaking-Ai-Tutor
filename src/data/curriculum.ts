import type {
  CompanionPersona,
  EdgeChineseVoice,
  RoleplayCategory,
  RoleplayLevel,
  RoleplayScenario,
  ShadowingSentence,
} from '../types/tutor';

export const KAFKA_FISH_REFERENCE_ID = '4c0be7e14fa24928b4f2541ca49b57d0';

export const EDGE_CHINESE_VOICES: {
  id: EdgeChineseVoice;
  label: string;
  description: string;
}[] = [
  {
    id: 'zh-CN-XiaoxiaoNeural',
    label: 'Hiểu Hiểu (Xiaoxiao • Nữ Bắc Kinh)',
    description: 'Giọng nữ Phổ thông tự nhiên, ấm áp, chuẩn mực nhất',
  },
  {
    id: 'zh-CN-YunxiNeural',
    label: 'Vân Hy (Yunxi • Nam trẻ trung)',
    description: 'Giọng nam trẻ trung, tự nhiên như bạn bè trò chuyện',
  },
  {
    id: 'zh-CN-XiaoyiNeural',
    label: 'Hiểu Y (Xiaoyi • Nữ dịu dàng)',
    description: 'Giọng nữ nhẹ nhàng, tách thanh điệu rõ cho Shadowing',
  },
  {
    id: 'zh-CN-YunjianNeural',
    label: 'Vân Kiện (Yunjian • Nam trầm ấm)',
    description: 'Giọng nam trầm, rõ ràng, phù hợp giao tiếp công việc',
  },
  {
    id: 'zh-TW-HsiaoChenNeural',
    label: 'Hiểu Trăn (HsiaoChen • Nữ Đài Loan)',
    description: 'Giọng nữ Đài Loan mềm mại, tự nhiên',
  },
];

export const ROLEPLAY_CATEGORIES: { id: RoleplayCategory | 'all'; labelVi: string }[] = [
  { id: 'all', labelVi: 'Tất cả' },
  { id: 'daily', labelVi: 'Đời sống' },
  { id: 'travel', labelVi: 'Du lịch' },
  { id: 'work', labelVi: 'Công việc' },
  { id: 'social', labelVi: 'Xã hội' },
  { id: 'custom', labelVi: 'AI tự tạo' },
];

export const SURPRISE_ROLEPLAY_PROMPTS: {
  topic: string;
  level: RoleplayLevel;
  category: RoleplayCategory;
}[] = [
  {
    topic: 'Báo mất hành lý tại quầy hỗ trợ sân bay Bắc Kinh',
    level: 'HSK 3',
    category: 'travel',
  },
  {
    topic: 'Thương lượng thuê căn hộ studio gần ga tàu điện ngầm Thượng Hải',
    level: 'HSK 4+',
    category: 'daily',
  },
  {
    topic: 'Khiếu nại và đổi sản phẩm mua online bị giao nhầm màu',
    level: 'HSK 3',
    category: 'daily',
  },
  {
    topic: 'Cắt tóc tại salon ở Thành Đô và mô tả kiểu tóc mong muốn',
    level: 'HSK 3',
    category: 'daily',
  },
  {
    topic: 'Hẹn đồng nghiệp Trung Quốc đi ăn lẩu cay tối thứ Sáu',
    level: 'HSK 1-2',
    category: 'social',
  },
  {
    topic: 'Thuyết trình ngắn giới thiệu dự án với sếp người Trung Quốc',
    level: 'HSK 4+',
    category: 'work',
  },
  {
    topic: 'Đặt bàn tiệc sinh nhật cho 6 người ở nhà hàng Quảng Đông',
    level: 'HSK 1-2',
    category: 'daily',
  },
  {
    topic: 'Mở tài khoản ngân hàng và làm thẻ SIM điện thoại khi mới sang Trung Quốc',
    level: 'HSK 3',
    category: 'travel',
  },
];

export const COMPANION_PERSONAS: CompanionPersona[] = [
  {
    id: 'kafka',
    nameVi: 'Kafka (卡芙卡)',
    nameZh: '卡芙卡',
    avatarChar: '卡',
    accentColor: '#7C2D50',
    taglineVi: 'Điềm tĩnh, lôi cuốn, tinh tế • Hỗ trợ trực tiếp Voice Kafka trên Fish Audio',
    personalityPrompt:
      'Bạn nhập vai Kafka (卡芙卡) nói tiếng Trung tự nhiên: điềm tĩnh, thông minh, cuốn hút, giọng điệu nhẹ nhàng hơi trêu đùa thân thiện nhưng luôn lắng nghe và khích lệ đối phương luyện nói tiếng Trung. Xưng hô tự nhiên (我 / 你), thỉnh thoảng mở câu chuyện sâu sắc về âm nhạc, cà phê, những chuyến đi hoặc kế hoạch hôm nay. Giữ câu trả lời ngắn gọn 1-3 câu tự nhiên như đang gọi thoại thật.',
    preferredEdgeVoice: 'zh-CN-XiaoxiaoNeural',
    fishReferenceId: KAFKA_FISH_REFERENCE_ID,
    openingMessage: {
      zh: '嗨，终于听到你的声音了。今天过得怎么样？想聊点什么都可以，慢慢说就好。',
      pinyin:
        'Hāi, zhōngyú tīngdào nǐ de shēngyīn le. Jīntiān guò de zěnmeyàng? Xiǎng liáo diǎn shénme dōu kěyǐ, mànmàn shuō jiù hǎo.',
      vi: 'Chào bạn, cuối cùng cũng nghe thấy giọng bạn rồi. Hôm nay của bạn thế nào? Muốn tán gẫu chuyện gì cũng được, cứ nói thong thả thôi nhé.',
    },
    iceBreakers: [
      {
        zh: '我今天有点累，但很想练习说中文。',
        pinyin: 'Wǒ jīntiān yǒudiǎn lèi, dàn hěn xiǎng liànxí shuō Zhōngwén.',
        vi: 'Hôm nay mình hơi mệt, nhưng rất muốn luyện nói tiếng Trung.',
      },
      {
        zh: '你平时喜欢听什么类型的音乐？',
        pinyin: 'Nǐ píngshí xǐhuan tīng shénme lèixíng de yīnyuè?',
        vi: 'Bình thường bạn thích nghe thể loại nhạc gì?',
      },
      {
        zh: '周末我打算去喝杯咖啡放松一下。',
        pinyin: 'Zhōumò wǒ dǎsuàn qù hē bēi kāfēi fàngsōng yíxià.',
        vi: 'Cuối tuần mình dự định đi uống một ly cà phê thư giãn chút.',
      },
    ],
  },
  {
    id: 'xiaomei',
    nameVi: 'Tiểu Mỹ (小美 • Bắc Kinh)',
    nameZh: '小美',
    avatarChar: '美',
    accentColor: '#C83E37',
    taglineVi: 'Bạn thân vui vẻ, nhiệt tình • Yêu ẩm thực, phim Hoa ngữ & du lịch',
    personalityPrompt:
      'Bạn nhập vai Tiểu Mỹ (小美), một cô bạn thân người Bắc Kinh vui vẻ, nhiệt tình, hay chia sẻ về đồ ăn ngon, trà sữa, phim ảnh và cuộc sống hàng ngày. Nói tiếng Trung Phổ thông tự nhiên, gần gũi như bạn bè gọi điện tâm sự, kết thúc câu bằng câu hỏi gợi mở nhẹ để đối phương dễ trả lời.',
    preferredEdgeVoice: 'zh-CN-XiaoxiaoNeural',
    openingMessage: {
      zh: '哈喽！好久不见呀，你最近在忙什么呢？今天吃什么好吃的了吗？',
      pinyin:
        'Hālóu! Hǎojiǔ bújiàn ya, nǐ zuìjìn zài máng shénme ne? Jīntiān chī shénme hǎochī de le ma?',
      vi: 'Hello! Lâu quá không gặp nha, dạo này bạn đang bận gì thế? Hôm nay có ăn món gì ngon không?',
    },
    iceBreakers: [
      {
        zh: '我最近在看一部很好看的中国电视剧。',
        pinyin: 'Wǒ zuìjìn zài kàn yí bù hěn hǎokàn de Zhōngguó diànshìjù.',
        vi: 'Dạo này mình đang xem một bộ phim truyền hình Trung Quốc rất hay.',
      },
      {
        zh: '我特别喜欢吃火锅和喝珍珠奶茶。',
        pinyin: 'Wǒ tèbié xǐhuan chī huǒguō hé hē zhēnzhū nǎichá.',
        vi: 'Mình đặc biệt thích ăn lẩu và uống trà sữa trân châu.',
      },
      {
        zh: '如果我去北京旅游，你推荐去哪里玩？',
        pinyin: 'Rúguǒ wǒ qù Běijīng lǚyóu, nǐ tuījiàn qù nǎlǐ wán?',
        vi: 'Nếu mình đi du lịch Bắc Kinh, bạn gợi ý đi đâu chơi?',
      },
    ],
  },
  {
    id: 'aming',
    nameVi: 'A Minh (阿明 • Thượng Hải)',
    nameZh: '阿明',
    avatarChar: '明',
    accentColor: '#1E6B7B',
    taglineVi: 'Bạn nam trẻ trung, hài hước • Công việc, công nghệ & đời sống hiện đại',
    personalityPrompt:
      'Bạn nhập vai A Minh (阿明), một chàng trai trẻ sống tại Thượng Hải, tính cách hài hước, cởi mở, làm về công nghệ và thích cà phê, thể thao. Trò chuyện tự nhiên như bạn bè cùng tuổi, câu chữ đời thường gãy gọn, hay gợi chuyện thú vị.',
    preferredEdgeVoice: 'zh-CN-YunxiNeural',
    openingMessage: {
      zh: '嘿，兄弟！我刚泡好一杯冰美式。你今天工作或者学习顺不顺利？',
      pinyin:
        'Hēi, xiōngdì! Wǒ gāng pào hǎo yì bēi bīng měishì. Nǐ jīntiān gōngzuò huòzhě xuéxí shùn bú shùnlì?',
      vi: 'Này bạn ơi! Mình vừa pha xong một ly Americano đá. Hôm nay công việc hay việc học của bạn có suôn sẻ không?',
    },
    iceBreakers: [
      {
        zh: '今天工作有点忙，不过现在终于下班了。',
        pinyin: 'Jīntiān gōngzuò yǒudiǎn máng, búguò xiànzài zhōngyú xiàbān le.',
        vi: 'Hôm nay công việc hơi bận, nhưng giờ cuối cùng cũng tan làm rồi.',
      },
      {
        zh: '上海的生活节奏是不是很快？',
        pinyin: 'Shànghǎi de shēnghuó jiézòu shì bú shì hěn kuài?',
        vi: 'Nhịp sống ở Thượng Hải có phải rất nhanh không?',
      },
      {
        zh: '你平时周末喜欢做什么运动？',
        pinyin: 'Nǐ píngshí zhōumò xǐhuan zuò shénme yùndòng?',
        vi: 'Cuối tuần bình thường bạn thích chơi môn thể thao gì?',
      },
    ],
  },
  {
    id: 'linlaoshi',
    nameVi: 'Cô giáo Lâm (林老师 • HSK)',
    nameZh: '林老师',
    avatarChar: '林',
    accentColor: '#1E7F5C',
    taglineVi: 'Kiên nhẫn, ấm áp, nói rõ từng thanh điệu • Phù hợp người mới bắt đầu',
    personalityPrompt:
      'Bạn nhập vai Cô giáo Lâm (林老师), giáo viên tiếng Trung rất kiên nhẫn và ấm áp. Bạn trò chuyện tự nhiên bằng từ vựng đơn giản rõ ràng, luôn khen ngợi sự cố gắng của học viên, khéo léo nhắc lại mẫu câu chuẩn trong lời đáp và đặt câu hỏi dễ trả lời để học viên tự tin mở miệng nói.',
    preferredEdgeVoice: 'zh-CN-XiaoyiNeural',
    openingMessage: {
      zh: '你好呀！欢迎来和我聊天。今天我们随便聊聊天，别紧张，想到什么就说什么吧！',
      pinyin:
        'Nǐ hǎo ya! Huānyíng lái hé wǒ liáotiān. Jīntiān wǒmen suíbiàn liáoliáo tiān, bié jǐnzhāng, xiǎngdào shénme jiù shuō shénme ba!',
      vi: 'Chào bạn nha! Chào mừng đến trò chuyện cùng cô. Hôm nay mình cứ nói chuyện thoải mái thôi, đừng căng thẳng, nghĩ gì nói nấy nhé!',
    },
    iceBreakers: [
      {
        zh: '老师好！我学汉语已经三个月了。',
        pinyin: 'Lǎoshī hǎo! Wǒ xué Hànyǔ yǐjīng sān gè yuè le.',
        vi: 'Em chào cô! Em học tiếng Hán được 3 tháng rồi ạ.',
      },
      {
        zh: '我觉得汉语的声调最难，特别是第三声。',
        pinyin: 'Wǒ juéde Hànyǔ de shēngdiào zuì nán, tèbié shì dì sān shēng.',
        vi: 'Em thấy thanh điệu tiếng Hán khó nhất, đặc biệt là thanh 3.',
      },
      {
        zh: '我想提高口语，每天应该怎么练习？',
        pinyin: 'Wǒ xiǎng tígāo kǒuyǔ, měitiān yīnggāi zěnme liànxí?',
        vi: 'Em muốn nâng cao khẩu ngữ, mỗi ngày nên luyện như thế nào ạ?',
      },
    ],
  },
];

export const SHADOWING_SENTENCES: ShadowingSentence[] = [
  // HSK 1
  {
    id: 'hsk1-1',
    level: 1,
    hanzi: '你好，请问你叫什么名字？',
    pinyin: 'Nǐ hǎo, qǐngwèn nǐ jiào shénme míngzi?',
    vi: 'Xin chào, xin hỏi bạn tên là gì?',
    focusTag: 'Biến điệu thanh 3 & Bật hơi q',
    phoneticNoteVi:
      'Chú ý biến điệu 你好 đọc thành ní hǎo; âm q trong 请 (qǐng) phải bật hơi rõ và giữ thanh 3.',
  },
  {
    id: 'hsk1-2',
    level: 1,
    hanzi: '我很好，谢谢你的关心。',
    pinyin: 'Wǒ hěn hǎo, xièxie nǐ de guānxīn.',
    vi: 'Tôi rất khỏe, cảm ơn sự quan tâm của bạn.',
    focusTag: 'Chuỗi 3 thanh 3 & Thanh nhẹ',
    phoneticNoteVi:
      '我很好 có 3 thanh 3 liên tiếp (thường biến điệu thành wó hén hǎo hoặc wǒ hén hǎo); chữ 谢 thứ hai và 的 đọc thanh nhẹ.',
  },
  {
    id: 'hsk1-3',
    level: 1,
    hanzi: '我是越南人，我在学习汉语。',
    pinyin: 'Wǒ shì Yuènán rén, wǒ zài xuéxí Hànyǔ.',
    vi: 'Tôi là người Việt Nam, tôi đang học tiếng Hán.',
    focusTag: 'Uốn lưỡi sh/r vs đầu lưỡi z & Nguyên âm ü',
    phoneticNoteVi:
      'Phân biệt 是 (shì - uốn lưỡi) với 在 (zài - đầu lưỡi); 越 (yuè), 学 (xué), 语 (yǔ) đều dùng nguyên âm tròn môi ü.',
  },
  {
    id: 'hsk1-4',
    level: 1,
    hanzi: '请给我一杯热茶，不要糖。',
    pinyin: 'Qǐng gěi wǒ yì bēi rè chá, bú yào táng.',
    vi: 'Làm ơn cho tôi một cốc trà nóng, không đường.',
    focusTag: 'Biến điệu 一 / 不 & Âm bật hơi t/ch',
    phoneticNoteVi:
      '一杯 biến điệu thành yì bēi, 不要 biến điệu thành bú yào; chú ý bật hơi ở 请 (q), 茶 (ch), 糖 (t).',
  },
  {
    id: 'hsk1-5',
    level: 1,
    hanzi: '这个苹果多少钱一斤？',
    pinyin: 'Zhège píngguǒ duōshao qián yì jīn?',
    vi: 'Táo này bao nhiêu tiền một cân (nửa kg)?',
    focusTag: 'Âm bật hơi p/q & Uốn lưỡi zh/sh',
    phoneticNoteVi:
      '苹 (píng) và 钱 (qián) phải bật hơi rõ, tránh đọc thành b/j; 这 (zhè) và 少 (shao) uốn lưỡi.',
  },

  // HSK 2
  {
    id: 'hsk2-1',
    level: 2,
    hanzi: '我每天早上七点起床去跑步。',
    pinyin: 'Wǒ měitiān zǎoshang qī diǎn qǐchuáng qù pǎobù.',
    vi: 'Mỗi sáng tôi thức dậy lúc 7 giờ để đi chạy bộ.',
    focusTag: 'Âm bật hơi q/ch/p & Nguyên âm ü',
    phoneticNoteVi:
      'Tập trung nhóm âm bật hơi 七 (qī), 起 (qǐ), 床 (chuáng), 跑 (pǎo) và tròn môi rõ chữ 去 (qù = qǜ).',
  },
  {
    id: 'hsk2-2',
    level: 2,
    hanzi: '今天天气不错，我们一起去公园吧。',
    pinyin: 'Jīntiān tiānqì búcuò, wǒmen yìqǐ qù gōngyuán ba.',
    vi: 'Hôm nay thời tiết không tệ, chúng ta cùng đi công viên nhé.',
    focusTag: 'Biến điệu 不/一 & Đầu lưỡi c',
    phoneticNoteVi:
      '不错 đọc búcuò (biến điệu 不 trước thanh 4); 一起 đọc yìqǐ; 错 (cuò) là âm đầu lưỡi bật hơi, không uốn lưỡi.',
  },
  {
    id: 'hsk2-3',
    level: 2,
    hanzi: '我女儿很喜欢去中国旅游。',
    pinyin: 'Wǒ nǚ’ér hěn xǐhuan qù Zhōngguó lǚyóu.',
    vi: 'Con gái tôi rất thích đi du lịch Trung Quốc.',
    focusTag: 'Nguyên âm ü (nǚ / lǚ / qù)',
    phoneticNoteVi:
      'Giữ môi tròn nhỏ nhưng lưỡi đặt ở vị trí chữ i khi đọc 女 (nǚ), 去 (qù), 旅 (lǚ), tránh đọc thành u.',
  },
  {
    id: 'hsk2-4',
    level: 2,
    hanzi: '这件衣服有点儿贵，可以便宜一点儿吗？',
    pinyin: 'Zhè jiàn yīfu yǒudiǎnr guì, kěyǐ piányi yìdiǎnr ma?',
    vi: 'Bộ quần áo này hơi đắt, có thể rẻ hơn một chút không?',
    focusTag: 'Âm bật hơi k/p & Biến điệu 一',
    phoneticNoteVi:
      '可 (kě) và 便 (pián) cần bật hơi mạnh; 一点儿 biến điệu thành yìdiǎnr; giữ thanh 4 dứt khoát ở 这, 件, 贵.',
  },
  {
    id: 'hsk2-5',
    level: 2,
    hanzi: '早上十点我们在超市门口见面。',
    pinyin: 'Zǎoshang shí diǎn wǒmen zài chāoshì ménkǒu jiànmiàn.',
    vi: '10 giờ sáng chúng ta gặp nhau ở cổng siêu thị.',
    focusTag: 'Đối chiếu z/c/s với zh/ch/sh',
    phoneticNoteVi:
      'So sánh rõ 早 (zǎo), 在 (zài) không uốn lưỡi với 十 (shí), 超市 (chāoshì) phải uốn đầu lưỡi lên ngạc cứng.',
  },

  // HSK 3
  {
    id: 'hsk3-1',
    level: 3,
    hanzi: '老师说学中文声调非常重要，一定不能马虎。',
    pinyin: 'Lǎoshī shuō xué Zhōngwén shēngdiào fēicháng zhòngyào, yídìng bù néng mǎhu.',
    vi: 'Thầy giáo nói học tiếng Trung thanh điệu rất quan trọng, nhất định không được qua loa.',
    focusTag: 'Uốn lưỡi dày đặc & Biến điệu 一/不',
    phoneticNoteVi:
      '一定 biến điệu thành yídìng (trước thanh 4), 不能 giữ nguyên bù néng; phân biệt các âm uốn lưỡi 师/说/中/声/常/重.',
  },
  {
    id: 'hsk3-2',
    level: 3,
    hanzi: '请问去最近的地铁站怎么走，要坐几站？',
    pinyin: 'Qǐngwèn qù zuì jìn de dìtiězhàn zěnme zǒu, yào zuò jǐ zhàn?',
    vi: 'Xin hỏi đi đến ga tàu điện ngầm gần nhất đi thế nào, phải đi mấy trạm?',
    focusTag: 'Phân biệt z vs zh & Thanh 4 liên tiếp',
    phoneticNoteVi:
      'Phân biệt rõ 最/怎/走/坐 (z - đầu lưỡi) với 站 (zhàn - uốn lưỡi); chú ý các thanh 4 như 近, 地, 站 rơi mạnh dứt khoát.',
  },
  {
    id: 'hsk3-3',
    level: 3,
    hanzi: '虽然汉语发音有点难，但是只要坚持练习就会进步。',
    pinyin: 'Suīrán Hànyǔ fāyīn yǒudiǎn nán, dànshì zhǐyào jiānchí liànxí jiù huì jìnbù.',
    vi: 'Tuy phát âm tiếng Hán hơi khó, nhưng chỉ cần kiên trì luyện tập sẽ tiến bộ.',
    focusTag: 'Phân biệt s/r/sh/zh/ch & Thanh 1/4',
    phoneticNoteVi:
      'Chú ý 虽 (suī - đầu lưỡi thanh 1 cao phẳng), 然 (rán - uốn lưỡi), 持 (chí - uốn lưỡi bật hơi) và giữ rõ thanh 4 ở 但/是/练/就/会/进/步.',
  },
  {
    id: 'hsk3-4',
    level: 3,
    hanzi: '服务员，麻烦把菜单拿过来，我们想点两个特色菜。',
    pinyin: 'Fúwùyuán, máfan bǎ càidān ná guòlái, wǒmen xiǎng diǎn liǎng gè tèsè cài.',
    vi: 'Phục vụ ơi, làm phiền mang thực đơn qua đây, chúng tôi muốn gọi hai món đặc sản.',
    focusTag: 'Âm đầu lưỡi bật hơi c/t & Biến điệu thanh 3',
    phoneticNoteVi:
      '菜 (cài) bật hơi mạnh ở đầu lưỡi (tránh đọc thành ch); 想点 hai thanh 3 liền nhau biến điệu thành xiáng diǎn.',
  },
  {
    id: 'hsk3-5',
    level: 3,
    hanzi: '如果周末不下雨，我打算和朋友去爬山放松一下。',
    pinyin: 'Rúguǒ zhōumò bú xiàyǔ, wǒ dǎsuàn hé péngyou qù páshān fàngsōng yíxià.',
    vi: 'Nếu cuối tuần trời không mưa, tôi dự định đi leo núi thư giãn một chút cùng bạn.',
    focusTag: 'Biến điệu 不/一 & Âm bật hơi p',
    phoneticNoteVi:
      '不下雨 đọc bú xiàyǔ, 一下 đọc yíxià; bật hơi rõ 朋 (péng), 爬 (pá); phân biệt 算/松 (s) với 山 (sh).',
  },
];

export const ROLEPLAY_SCENARIOS: RoleplayScenario[] = [
  {
    id: 'ordering',
    category: 'daily',
    level: 'HSK 1-2',
    titleVi: 'Gọi món ăn & Trà sữa',
    titleZh: '点餐',
    subtitleVi: 'Thực hành gọi món, chọn độ ngọt/đá và hỏi giá tại quán ăn Trung Hoa.',
    sceneDescriptionVi:
      'Bạn vừa bước vào một quán mì và trà sữa nổi tiếng ở Bắc Kinh vào giờ trưa. Phục vụ đang đợi bạn gọi món và tùy chỉnh khẩu vị.',
    aiRoleVi: 'Nhân viên phục vụ thân thiện tại quán ăn Bắc Kinh',
    aiRoleZh: '北京餐厅服务员',
    userRoleVi: 'Khách hàng đang gọi bữa trưa & đồ uống',
    userGoalVi: 'Gọi ít nhất 1 món ăn hoặc đồ uống, điều chỉnh khẩu vị (ít đường/không cay) và hỏi tổng tiền.',
    preferredEdgeVoice: 'zh-CN-XiaoxiaoNeural',
    missions: [
      'Gọi ít nhất 1 món ăn hoặc 1 ly đồ uống cụ thể',
      'Yêu cầu điều chỉnh khẩu vị (ít đá, ít đường hoặc không cay)',
      'Hỏi tổng số tiền hoặc cách thanh toán',
    ],
    keyVocab: [
      { zh: '牛肉面', pinyin: 'niúròumiàn', vi: 'mì bò' },
      { zh: '珍珠奶茶', pinyin: 'zhēnzhū nǎichá', vi: 'trà sữa trân châu' },
      { zh: '少冰 / 少糖', pinyin: 'shǎo bīng / shǎo táng', vi: 'ít đá / ít đường' },
      { zh: '买单', pinyin: 'mǎidān', vi: 'tính tiền' },
    ],
    grammarNotes: [
      {
        pattern: '我要 + Số lượng + Lượng từ + Món',
        pinyin: 'Wǒ yào + Shùliàng + Liàngcí + Cài',
        explanationVi: 'Mẫu gọi món tự nhiên nhất trong nhà hàng (nhớ biến điệu 一杯 → yì bēi, 一碗 → yì wǎn).',
        exampleZh: '我要一碗牛肉面和一杯少冰奶茶。',
        examplePinyin: 'Wǒ yào yì wǎn niúròumiàn hé yì bēi shǎo bīng nǎichá.',
        exampleVi: 'Tôi muốn một bát mì bò và một ly trà sữa ít đá.',
      },
      {
        pattern: '不要太 + Tính từ / 少放一点 + Gia vị',
        pinyin: 'Bú yào tài + Adj / Shǎo fàng yìdiǎn + N',
        explanationVi: 'Dùng để dặn đầu bếp điều chỉnh độ cay, độ ngọt hoặc lượng đá.',
        exampleZh: '不要太辣，少放一点糖，谢谢。',
        examplePinyin: 'Bú yào tài là, shǎo fàng yìdiǎn táng, xièxie.',
        exampleVi: 'Đừng cay quá, cho ít đường một chút, cảm ơn.',
      },
    ],
    openingMessage: {
      zh: '你好！欢迎光临，请问今天想吃点什么，或者喝点什么？',
      pinyin:
        'Nǐ hǎo! Huānyíng guānglín, qǐngwèn jīntiān xiǎng chī diǎn shénme, huòzhě hē diǎn shénme?',
      vi: 'Xin chào! Chào mừng quý khách, xin hỏi hôm nay bạn muốn ăn chút gì hay uống chút gì ạ?',
    },
    starterHints: [
      {
        zh: '我要一碗牛肉面和一杯少冰奶茶。',
        pinyin: 'Wǒ yào yì wǎn niúròumiàn hé yì bēi shǎo bīng nǎichá.',
        vi: 'Tôi muốn một bát mì bò và một cốc trà sữa ít đá.',
      },
      {
        zh: '请问你们这里有什么特色菜？',
        pinyin: 'Qǐngwèn nǐmen zhèlǐ yǒu shénme tèsè cài?',
        vi: 'Xin hỏi ở đây có món đặc sản gì?',
      },
      {
        zh: '不要太辣，少放一点糖，一共多少钱？',
        pinyin: 'Bú yào tài là, shǎo fàng yìdiǎn táng, yígòng duōshao qián?',
        vi: 'Đừng cay quá, cho ít đường chút, tổng cộng bao nhiêu tiền?',
      },
    ],
  },
  {
    id: 'shopping',
    category: 'daily',
    level: 'HSK 1-2',
    titleVi: 'Mua sắm & Mặc cả',
    titleZh: '购物',
    subtitleVi: 'Hỏi giá, chọn màu sắc/kích cỡ và thương lượng giá tại cửa hàng quần áo.',
    sceneDescriptionVi:
      'Bạn đang mua sắm tại một cửa hàng thời trang ở Thượng Hải. Bạn thấy một chiếc áo rất ưng mắt nhưng muốn thử size và thương lượng giá.',
    aiRoleVi: 'Chủ cửa hàng thời trang nhiệt tình ở Thượng Hải',
    aiRoleZh: '上海服装店老板',
    userRoleVi: 'Khách mua sắm muốn thử đồ và mặc cả',
    userGoalVi: 'Hỏi giá món đồ, đề nghị thử size/màu khác và mặc cả lịch sự.',
    preferredEdgeVoice: 'zh-CN-XiaoyiNeural',
    missions: [
      'Hỏi giá và xin thử một món quần áo cụ thể',
      'Hỏi đổi cỡ (lớn hơn/nhỏ hơn) hoặc màu sắc khác',
      'Thương lượng giảm giá một cách lịch sự',
    ],
    keyVocab: [
      { zh: '试一下', pinyin: 'shì yíxià', vi: 'thử một chút' },
      { zh: '大一号', pinyin: 'dà yí hào', vi: 'lớn hơn 1 cỡ' },
      { zh: '便宜一点儿', pinyin: 'piányi yìdiǎnr', vi: 'rẻ hơn một chút' },
      { zh: '刷卡 / 微信支付', pinyin: 'shuākǎ / Wēixìn zhīfù', vi: 'quẹt thẻ / trả WeChat' },
    ],
    grammarNotes: [
      {
        pattern: 'Động từ + 一下 (yíxià)',
        pinyin: 'Verb + yíxià',
        explanationVi: 'Làm hành động nhẹ nhàng, lịch sự hơn ("thử một chút", "xem một chút"). Lưu ý 一 biến điệu thành yí.',
        exampleZh: '这件白色的衣服我可以试一下吗？',
        examplePinyin: 'Zhè jiàn báisè de yīfu wǒ kěyǐ shì yíxià ma?',
        exampleVi: 'Chiếc áo màu trắng này tôi có thể thử một chút không?',
      },
      {
        pattern: '有点儿 + Tính từ (không như ý)',
        pinyin: 'Yǒudiǎnr + Adj',
        explanationVi: 'Diễn đạt sự phàn nàn nhẹ ("hơi đắt", "hơi nhỏ") trước khi đề nghị đổi hoặc giảm giá.',
        exampleZh: '有点儿贵，可以便宜一点儿吗？',
        examplePinyin: 'Yǒudiǎnr guì, kěyǐ piányi yìdiǎnr ma?',
        exampleVi: 'Hơi đắt một chút, có thể rẻ hơn chút không?',
      },
    ],
    openingMessage: {
      zh: '你好！随便看看，我们刚到了很多新款衣服，你想找什么颜色的？',
      pinyin:
        'Nǐ hǎo! Suíbiàn kànkan, wǒmen gāng dàole hěn duō xīnkuǎn yīfu, nǐ xiǎng zhǎo shénme yánsè de?',
      vi: 'Xin chào! Cứ xem thoải mái nhé, bên mình mới về nhiều mẫu áo mới lắm, bạn muốn tìm màu gì?',
    },
    starterHints: [
      {
        zh: '这件白色的衣服多少钱？我可以试一下吗？',
        pinyin: 'Zhè jiàn báisè de yīfu duōshao qián? Wǒ kěyǐ shì yíxià ma?',
        vi: 'Chiếc áo màu trắng này bao nhiêu tiền? Tôi có thể thử một chút không?',
      },
      {
        zh: '有点儿贵，可以便宜一点儿吗？',
        pinyin: 'Yǒudiǎnr guì, kěyǐ piányi yìdiǎnr ma?',
        vi: 'Hơi đắt một chút, có thể rẻ hơn chút không?',
      },
      {
        zh: '有没有大一号的？这个有点儿小。',
        pinyin: 'Yǒu méiyǒu dà yí hào de? Zhège yǒudiǎnr xiǎo.',
        vi: 'Có cỡ lớn hơn một số không? Cái này hơi nhỏ.',
      },
    ],
  },
  {
    id: 'greeting',
    category: 'social',
    level: 'HSK 1-2',
    titleVi: 'Chào hỏi & Làm quen',
    titleZh: '打招呼',
    subtitleVi: 'Giới thiệu tên, quốc tịch, công việc/học tập và sở thích với bạn mới.',
    sceneDescriptionVi:
      'Bạn tham gia một buổi giao lưu ngôn ngữ cuối tuần và ngồi cạnh Tiểu Minh — một bạn trẻ Trung Quốc thân thiện.',
    aiRoleVi: 'Người bạn Trung Quốc mới quen tại buổi giao lưu ngôn ngữ',
    aiRoleZh: '语言交流活动认识的新朋友',
    userRoleVi: 'Người tham gia giao lưu đến từ Việt Nam',
    userGoalVi: 'Tự giới thiệu bản thân, chia sẻ sở thích và hỏi thăm ngược lại bạn mới.',
    preferredEdgeVoice: 'zh-CN-YunxiNeural',
    missions: [
      'Giới thiệu tên và nói mình là người Việt Nam',
      'Chia sẻ ít nhất 1 sở thích cá nhân hoặc công việc/học tập',
      'Đặt 1 câu hỏi làm quen ngược lại cho Tiểu Minh',
    ],
    keyVocab: [
      { zh: '越南人', pinyin: 'Yuènán rén', vi: 'người Việt Nam' },
      { zh: '平时', pinyin: 'píngshí', vi: 'bình thường, thường ngày' },
      { zh: '兴趣爱好', pinyin: 'xìngqù àihào', vi: 'sở thích' },
      { zh: '加微信', pinyin: 'jiā Wēixìn', vi: 'kết bạn WeChat' },
    ],
    grammarNotes: [
      {
        pattern: '正在 + Động từ (đang làm gì)',
        pinyin: 'Zhèngzài + Verb',
        explanationVi: 'Nhấn mạnh hành động đang diễn ra trong giai đoạn hiện tại.',
        exampleZh: '我正在学习汉语，已经学了三个月。',
        examplePinyin: 'Wǒ zhèngzài xuéxí Hànyǔ, yǐjīng xuéle sān gè yuè.',
        exampleVi: 'Mình đang học tiếng Trung, đã học được 3 tháng rồi.',
      },
      {
        pattern: 'Động từ + 过 (từng trải nghiệm)',
        pinyin: 'Verb + guo',
        explanationVi: 'Dùng để hỏi kinh nghiệm đã từng làm gì trong quá khứ (rất tự nhiên khi bắt chuyện).',
        exampleZh: '你来过越南吗？越南菜很好吃！',
        examplePinyin: 'Nǐ láiguo Yuènán ma? Yuènán cài hěn hǎochī!',
        exampleVi: 'Bạn đã từng đến Việt Nam chưa? Đồ ăn Việt Nam ngon lắm!',
      },
    ],
    openingMessage: {
      zh: '嗨，你好！我叫小明，很高兴认识你。请问你叫什么名字？你是哪国人？',
      pinyin:
        'Hāi, nǐ hǎo! Wǒ jiào Xiǎomíng, hěn gāoxìng rènshi nǐ. Qǐngwèn nǐ jiào shénme míngzi? Nǐ shì nǎ guó rén?',
      vi: 'Chào bạn! Mình tên là Tiểu Minh, rất vui được làm quen. Bạn tên là gì và bạn là người nước nào thế?',
    },
    starterHints: [
      {
        zh: '你好！我是越南人，我正在学习汉语。',
        pinyin: 'Nǐ hǎo! Wǒ shì Yuènán rén, wǒ zhèngzài xuéxí Hànyǔ.',
        vi: 'Xin chào! Mình là người Việt Nam, mình đang học tiếng Trung.',
      },
      {
        zh: '很高兴认识你，我平时喜欢听音乐和旅游。',
        pinyin: 'Hěn gāoxìng rènshi nǐ, wǒ píngshí xǐhuan tīng yīnyuè hé lǚyóu.',
        vi: 'Rất vui được quen bạn, bình thường mình thích nghe nhạc và du lịch.',
      },
      {
        zh: '你来过越南吗？越南菜很好吃！',
        pinyin: 'Nǐ láiguo Yuènán ma? Yuènán cài hěn hǎochī!',
        vi: 'Bạn đã từng đến Việt Nam chưa? Đồ ăn Việt Nam ngon lắm đấy!',
      },
    ],
  },
  {
    id: 'directions',
    category: 'travel',
    level: 'HSK 1-2',
    titleVi: 'Hỏi đường & Đi tàu điện',
    titleZh: '问路',
    subtitleVi: 'Hỏi đường tới ga tàu điện ngầm, cách rẽ trái/phải và thời gian đi bộ.',
    sceneDescriptionVi:
      'Bạn đang đi du lịch tự túc và điện thoại sắp hết pin nên cần hỏi một người dân địa phương đường ra ga tàu điện ngầm gần nhất.',
    aiRoleVi: 'Người dân địa phương tốt bụng trên phố',
    aiRoleZh: '热心的当地路人',
    userRoleVi: 'Du khách đang tìm đường ra ga tàu điện ngầm',
    userGoalVi: 'Hỏi đường ra ga tàu điện, hỏi thời gian đi bộ và xác nhận lại hướng rẽ.',
    preferredEdgeVoice: 'zh-CN-YunjianNeural',
    missions: [
      'Hỏi lịch sự đường tới ga tàu điện ngầm hoặc địa điểm bạn cần tìm',
      'Hỏi khoảng cách hoặc mất bao lâu để đi bộ tới đó',
      'Nhắc lại hướng đi để xác nhận và nói lời cảm ơn',
    ],
    keyVocab: [
      { zh: '地铁站', pinyin: 'dìtiězhàn', vi: 'ga tàu điện ngầm' },
      { zh: '往前走', pinyin: 'wǎng qián zǒu', vi: 'đi thẳng về phía trước' },
      { zh: '向左拐 / 向右拐', pinyin: 'xiàng zuǒ guǎi / xiàng yòu guǎi', vi: 'rẽ trái / rẽ phải' },
      { zh: '路口', pinyin: 'lùkǒu', vi: 'ngã tư / giao lộ' },
    ],
    grammarNotes: [
      {
        pattern: '请问，去 + Địa điểm + 怎么走？',
        pinyin: 'Qǐngwèn, qù + Place + zěnme zǒu?',
        explanationVi: 'Câu hỏi đường kinh điển, dễ nhớ và luôn lịch sự.',
        exampleZh: '请问，去最近的地铁站怎么走？',
        examplePinyin: 'Qǐngwèn, qù zuì jìn de dìtiězhàn zěnme zǒu?',
        exampleVi: 'Xin hỏi, đi tới ga tàu điện ngầm gần nhất đi thế nào ạ?',
      },
      {
        pattern: '从这里 + Động từ + 大概需要 + Thời gian',
        pinyin: 'Cóng zhèlǐ + V + dàgài xūyào + Time',
        explanationVi: 'Hỏi ước lượng thời gian di chuyển từ vị trí hiện tại.',
        exampleZh: '从这里走路过去大概需要几分钟？',
        examplePinyin: 'Cóng zhèlǐ zǒulù guòqù dàgài xūyào jǐ fēnzhōng?',
        exampleVi: 'Đi bộ từ đây qua đó khoảng mấy phút ạ?',
      },
    ],
    openingMessage: {
      zh: '你好，看你好像在找地方，需要我帮忙指路吗？你想去哪里？',
      pinyin:
        'Nǐ hǎo, kàn nǐ hǎoxiàng zài zhǎo dìfang, xūyào wǒ bāngmáng zhǐlù ma? Nǐ xiǎng qù nǎlǐ?',
      vi: 'Xin chào, trông bạn có vẻ đang tìm đường, có cần mình chỉ giúp không? Bạn muốn đi đâu?',
    },
    starterHints: [
      {
        zh: '请问，最近的地铁站怎么走？',
        pinyin: 'Qǐngwèn, zuì jìn de dìtiězhàn zěnme zǒu?',
        vi: 'Xin hỏi, ga tàu điện ngầm gần nhất đi đường nào ạ?',
      },
      {
        zh: '从这里走路过去大概需要几分钟？',
        pinyin: 'Cóng zhèlǐ zǒulù guòqù dàgài xūyào jǐ fēnzhōng?',
        vi: 'Đi bộ từ đây qua đó mất khoảng mấy phút ạ?',
      },
      {
        zh: '太感谢你了！往前走然后向左拐，对吗？',
        pinyin: 'Tài gǎnxiè nǐ le! Wǎng qián zǒu ránhòu xiàng zuǒ guǎi, duì ma?',
        vi: 'Cảm ơn bạn nhiều lắm! Đi thẳng rồi rẽ trái, đúng không ạ?',
      },
    ],
  },
  {
    id: 'hotel-checkin',
    category: 'travel',
    level: 'HSK 3',
    titleVi: 'Nhận phòng khách sạn',
    titleZh: '办理入住',
    subtitleVi: 'Làm thủ tục check-in, hỏi mật khẩu Wi-Fi, giờ ăn sáng và yêu cầu tầng cao.',
    sceneDescriptionVi:
      'Bạn vừa hạ cánh xuống Hàng Châu và tới quầy lễ tân khách sạn đã đặt trước để làm thủ tục nhận phòng.',
    aiRoleVi: 'Nhân viên lễ tân khách sạn chuyên nghiệp',
    aiRoleZh: '酒店前台接待员',
    userRoleVi: 'Khách lưu trú làm thủ tục nhận phòng',
    userGoalVi: 'Xác nhận đặt phòng, hỏi thông tin bữa sáng/Wi-Fi và xin phòng yên tĩnh.',
    preferredEdgeVoice: 'zh-CN-XiaoxiaoNeural',
    missions: [
      'Thông báo đã đặt phòng và đưa tên/hộ chiếu làm thủ tục nhận phòng',
      'Hỏi về giờ ăn sáng hoặc mật khẩu Wi-Fi khách sạn',
      'Yêu cầu phòng yên tĩnh hoặc hỏi giờ trả phòng (check-out)',
    ],
    keyVocab: [
      { zh: '办理入住', pinyin: 'bànlǐ rùzhù', vi: 'làm thủ tục nhận phòng' },
      { zh: '护照', pinyin: 'hùzhào', vi: 'hộ chiếu' },
      { zh: '含早餐', pinyin: 'hán zǎocān', vi: 'bao gồm bữa sáng' },
      { zh: '退房', pinyin: 'tuìfáng', vi: 'trả phòng' },
    ],
    grammarNotes: [
      {
        pattern: '我在网上预订了 + Loại phòng',
        pinyin: 'Wǒ zài wǎngshang yùdìngle + Room',
        explanationVi: 'Báo với lễ tân rằng bạn đã đặt phòng trước qua mạng (dùng 了 cho hành động đã hoàn tất).',
        exampleZh: '你好，我在网上预订了一间大床房。',
        examplePinyin: 'Nǐ hǎo, wǒ zài wǎngshang yùdìngle yì jiān dàchuángfáng.',
        exampleVi: 'Xin chào, tôi đã đặt trước một phòng giường lớn qua mạng.',
      },
      {
        pattern: '能不能帮我安排 + Yêu cầu？',
        pinyin: 'Néng bù néng bāng wǒ ānpái + Request?',
        explanationVi: 'Cách nhờ sắp xếp phòng lịch sự và rất tự nhiên tại khách sạn.',
        exampleZh: '能不能帮我安排一间安静一点的房间？',
        examplePinyin: 'Néng bù néng bāng wǒ ānpái yì jiān ānjìng yìdiǎn de fángjiān?',
        exampleVi: 'Bạn có thể sắp xếp giúp tôi một phòng yên tĩnh một chút không?',
      },
    ],
    openingMessage: {
      zh: '您好，欢迎入住西湖酒店！请问您有预订房间吗？可以看一下您的护照吗？',
      pinyin:
        'Nínhǎo, huānyíng rùzhù Xīhú Jiǔdiàn! Qǐngwèn nín yǒu yùdìng fángjiān ma? Kěyǐ kàn yíxià nín de hùzhào ma?',
      vi: 'Xin chào quý khách, chào mừng đến khách sạn Tây Hồ! Xin hỏi bạn đã đặt phòng trước chưa? Mình xem hộ chiếu của bạn một chút nhé?',
    },
    starterHints: [
      {
        zh: '你好，我预订了一间大床房，这是我的护照。',
        pinyin: 'Nǐ hǎo, wǒ yùdìngle yì jiān dàchuángfáng, zhè shì wǒ de hùzhào.',
        vi: 'Xin chào, tôi đã đặt một phòng giường đôi lớn, đây là hộ chiếu của tôi.',
      },
      {
        zh: '请问早餐几点开始？无线网密码是多少？',
        pinyin: 'Qǐngwèn zǎocān jǐ diǎn kāishǐ? Wúxiànwǎng mìmǎ shì duōshao?',
        vi: 'Xin hỏi bữa sáng bắt đầu lúc mấy giờ? Mật khẩu Wi-Fi là gì ạ?',
      },
      {
        zh: '能不能帮我安排一间安静一点的房间？明天几点退房？',
        pinyin: 'Néng bù néng bāng wǒ ānpái yì jiān ānjìng yìdiǎn de fángjiān? Míngtiān jǐ diǎn tuìfáng?',
        vi: 'Có thể xếp giúp tôi một phòng yên tĩnh chút không? Ngày mai mấy giờ trả phòng ạ?',
      },
    ],
  },
  {
    id: 'job-interview',
    category: 'work',
    level: 'HSK 4+',
    titleVi: 'Phỏng vấn xin việc',
    titleZh: '求职面试',
    subtitleVi: 'Giới thiệu kinh nghiệm, điểm mạnh và lý do ứng tuyển công ty Trung Quốc.',
    sceneDescriptionVi:
      'Bạn đang tham gia vòng phỏng vấn trực tuyến với quản lý nhân sự của một công ty công nghệ/thương mại quốc tế tại Thâm Quyến.',
    aiRoleVi: 'Quản lý nhân sự tại công ty công nghệ Thâm Quyến',
    aiRoleZh: '深圳科技公司面试官',
    userRoleVi: 'Ứng viên người Việt biết tiếng Trung đang ứng tuyển',
    userGoalVi: 'Tự giới thiệu ngắn gọn, nêu 1 điểm mạnh/kinh nghiệm và đặt 1 câu hỏi cho nhà tuyển dụng.',
    preferredEdgeVoice: 'zh-CN-YunjianNeural',
    missions: [
      'Giới thiệu ngắn gọn về bản thân và kinh nghiệm làm việc/học tập',
      'Nêu rõ ít nhất 1 điểm mạnh hoặc lý do bạn muốn ứng tuyển vị trí này',
      'Đặt 1 câu hỏi chuyên nghiệp về công việc hoặc văn hóa nhóm cho nhà tuyển dụng',
    ],
    keyVocab: [
      { zh: '工作经验', pinyin: 'gōngzuò jīngyàn', vi: 'kinh nghiệm làm việc' },
      { zh: '优势', pinyin: 'yōushì', vi: 'ưu thế / điểm mạnh' },
      { zh: '团队合作', pinyin: 'tuánduì hézuò', vi: 'làm việc nhóm' },
      { zh: '发展机会', pinyin: 'fāzhǎn jīhuì', vi: 'cơ hội phát triển' },
    ],
    grammarNotes: [
      {
        pattern: '对 + Mảng/Công việc + 很感兴趣',
        pinyin: 'Duì + Topic + hěn gǎn xìngqù',
        explanationVi: 'Cấu trúc chuẩn mực khi bày tỏ sự hứng thú với vị trí hoặc ngành nghề đang ứng tuyển.',
        exampleZh: '我对贵公司的这个职位非常感兴趣。',
        examplePinyin: 'Wǒ duì guì gōngsī de zhège zhíwèi fēicháng gǎn xìngqù.',
        exampleVi: 'Tôi rất hứng thú với vị trí này của quý công ty.',
      },
      {
        pattern: '不仅... 而且... (Không những... mà còn...)',
        pinyin: 'Bùjǐn... érqiě...',
        explanationVi: 'Giúp câu trả lời về điểm mạnh nghe mạch lạc, chuyên nghiệp ở mức HSK 4+.',
        exampleZh: '我不仅会说中文，而且有丰富的项目经验。',
        examplePinyin: 'Wǒ bùjǐn huì shuō Zhōngwén, érqiě yǒu fēngfù de xiàngmù jīngyàn.',
        exampleVi: 'Tôi không chỉ biết nói tiếng Trung mà còn có kinh nghiệm dự án phong phú.',
      },
    ],
    openingMessage: {
      zh: '你好，欢迎参加今天的面试！首先，请你用中文简单介绍一下自己吧。',
      pinyin:
        'Nǐ hǎo, huānyíng cānjiā jīntiān de miànshì! Shǒuxiān, qǐng nǐ yòng Zhōngwén jiǎndān jièshào yíxià zìjǐ ba.',
      vi: 'Chào bạn, chào mừng tham gia buổi phỏng vấn hôm nay! Trước tiên, bạn hãy giới thiệu ngắn gọn về bản thân bằng tiếng Trung nhé.',
    },
    starterHints: [
      {
        zh: '您好！我来自越南，有两年的工作经验，平时很喜欢团队合作。',
        pinyin: 'Nínhǎo! Wǒ láizì Yuènán, yǒu liǎng nián de gōngzuò jīngyàn, píngshí hěn xǐhuan tuánduì hézuò.',
        vi: 'Chào anh/chị! Tôi đến từ Việt Nam, có 2 năm kinh nghiệm làm việc và rất thích làm việc nhóm.',
      },
      {
        zh: '我的优势是学习能力强，而且对贵公司的产品很感兴趣。',
        pinyin: 'Wǒ de yōushì shì xuéxí nénglì qiáng, érqiě duì guì gōngsī de chǎnpǐn hěn gǎn xìngqù.',
        vi: 'Điểm mạnh của tôi là khả năng học hỏi nhanh và rất hứng thú với sản phẩm của quý công ty.',
      },
      {
        zh: '请问这个职位平时主要负责哪些工作？',
        pinyin: 'Qǐngwèn zhège zhíwèi píngshí zhǔyào fùzé nǎxiē gōngzuò?',
        vi: 'Xin hỏi vị trí này hàng ngày chủ yếu phụ trách những công việc nào ạ?',
      },
    ],
  },
  {
    id: 'pharmacy',
    category: 'daily',
    level: 'HSK 3',
    titleVi: 'Khám bệnh & Mua thuốc',
    titleZh: '看病买药',
    subtitleVi: 'Mô tả triệu chứng cảm cúm, đau họng và hỏi liều lượng uống thuốc.',
    sceneDescriptionVi:
      'Trời trở lạnh khiến bạn hơi sốt nhẹ và đau họng. Bạn ghé vào hiệu thuốc gần nhà để mô tả triệu chứng và mua thuốc.',
    aiRoleVi: 'Dược sĩ tận tâm tại hiệu thuốc',
    aiRoleZh: '药店药师',
    userRoleVi: 'Khách bị cảm lạnh đang cần mua thuốc',
    userGoalVi: 'Mô tả triệu chứng, nói có bị dị ứng thuốc hay không và hỏi cách uống.',
    preferredEdgeVoice: 'zh-CN-XiaoyiNeural',
    missions: [
      'Mô tả ít nhất 2 triệu chứng bạn đang gặp (sốt, đau họng, ho, đau đầu...)',
      'Trả lời hoặc thông báo tình trạng dị ứng thuốc / thời gian bị bệnh',
      'Hỏi rõ liều lượng và cách uống thuốc (một ngày mấy lần, trước hay sau ăn)',
    ],
    keyVocab: [
      { zh: '感冒', pinyin: 'gǎnmào', vi: 'bị cảm' },
      { zh: '喉咙痛', pinyin: 'hóulóng tòng', vi: 'đau họng' },
      { zh: '发烧', pinyin: 'fāshāo', vi: 'bị sốt' },
      { zh: '饭后吃', pinyin: 'fànhòu chī', vi: 'uống sau bữa ăn' },
    ],
    grammarNotes: [
      {
        pattern: 'Bộ phận cơ thể + 有点儿疼/不舒服',
        pinyin: 'Body part + yǒudiǎnr téng / bù shūfu',
        explanationVi: 'Cách diễn đạt triệu chứng đau nhức hoặc khó chịu cơ bản nhất.',
        exampleZh: '我感冒了，喉咙有点儿痛，还有点咳嗽。',
        examplePinyin: 'Wǒ gǎnmào le, hóulóng yǒudiǎnr tòng, hái yǒudiǎn késou.',
        exampleVi: 'Tôi bị cảm rồi, họng hơi đau và còn hơi ho nữa.',
      },
      {
        pattern: '一天吃几次，一次吃几粒？',
        pinyin: 'Yì tiān chī jǐ cì, yí cì chī jǐ lì?',
        explanationVi: 'Câu hỏi liều dùng thuốc cực hữu ích (chú ý biến điệu 一天 yì tiān, 一次 yí cì).',
        exampleZh: '请问这个药一天吃几次，饭前还是饭后吃？',
        examplePinyin: 'Qǐngwèn zhège yào yì tiān chī jǐ cì, fànqián háishi fànhòu chī?',
        exampleVi: 'Xin hỏi thuốc này một ngày uống mấy lần, uống trước hay sau ăn ạ?',
      },
    ],
    openingMessage: {
      zh: '你好！请问哪里不舒服？想买什么药呢？',
      pinyin: 'Nǐ hǎo! Qǐngwèn nǎlǐ bù shūfu? Xiǎng mǎi shénme yào ne?',
      vi: 'Xin chào! Xin hỏi bạn thấy khó chịu ở đâu? Bạn muốn mua thuốc gì ạ?',
    },
    starterHints: [
      {
        zh: '你好，我好像感冒了，喉咙有点儿痛，还有点发烧。',
        pinyin: 'Nǐ hǎo, wǒ hǎoxiàng gǎnmào le, hóulóng yǒudiǎnr tòng, hái yǒudiǎn fāshāo.',
        vi: 'Xin chào, tôi hình như bị cảm rồi, họng hơi đau và còn hơi sốt.',
      },
      {
        zh: '从昨天晚上开始的，我对药物不过敏。',
        pinyin: 'Cóng zuótiān wǎnshang kāishǐ de, wǒ duì yàowù bù guòmǐn.',
        vi: 'Bắt đầu từ tối hôm qua, tôi không bị dị ứng thuốc.',
      },
      {
        zh: '请问这个药一天吃几次，饭后吃吗？',
        pinyin: 'Qǐngwèn zhège yào yì tiān chī jǐ cì, fànhòu chī ma?',
        vi: 'Xin hỏi thuốc này ngày uống mấy lần, uống sau bữa ăn phải không ạ?',
      },
    ],
  },
  {
    id: 'taxi-chat',
    category: 'travel',
    level: 'HSK 3',
    titleVi: 'Đi taxi & Trò chuyện tài xế',
    titleZh: '打车聊天',
    subtitleVi: 'Báo điểm đến, nhờ bật điều hòa/đi đường tránh tắc và tám chuyện cùng bác tài.',
    sceneDescriptionVi:
      'Bạn vừa lên một chiếc xe Didi/taxi ở Bắc Kinh đi ra sân bay. Bác tài rất vui tính và hay bắt chuyện với khách nước ngoài.',
    aiRoleVi: 'Bác tài taxi Bắc Kinh vui tính, hay chuyện',
    aiRoleZh: '热情的北京出租车师傅',
    userRoleVi: 'Hành khách đang ra sân bay',
    userGoalVi: 'Xác nhận điểm đến, hỏi tình hình kẹt xe/thời gian tới nơi và nhờ bật điều hòa hoặc hỏi gợi ý quán ăn.',
    preferredEdgeVoice: 'zh-CN-YunjianNeural',
    missions: [
      'Xác nhận điểm đến và hỏi xem đường có bị tắc không / mất bao lâu',
      'Đưa ra 1 yêu cầu nhỏ trên xe (nhờ bật điều hòa, mở cửa kính hoặc đi nhanh chút)',
      'Trò chuyện thân thiện với bác tài về chuyến đi hoặc đồ ăn địa phương',
    ],
    keyVocab: [
      { zh: '堵车', pinyin: 'dǔchē', vi: 'tắc đường, kẹt xe' },
      { zh: '空调', pinyin: 'kōngtiáo', vi: 'điều hòa' },
      { zh: '师傅', pinyin: 'shīfu', vi: 'bác tài / thầy (cách gọi lịch sự)' },
      { zh: '赶飞机', pinyin: 'gǎn fēijī', vi: 'kịp chuyến bay' },
    ],
    grammarNotes: [
      {
        pattern: '麻烦您 + Hành động (Phiền bác làm gì)',
        pinyin: 'Máfan nín + Verb',
        explanationVi: 'Cách nhờ tài xế cực lịch sự và thân thiện trong giao tiếp thực tế tại Trung Quốc.',
        exampleZh: '师傅，麻烦您把空调开大一点儿，谢谢！',
        examplePinyin: 'Shīfu, máfan nín bǎ kōngtiáo kāi dà yìdiǎnr, xièxie!',
        exampleVi: 'Bác tài ơi, phiền bác bật điều hòa mát thêm chút nhé, cảm ơn bác!',
      },
      {
        pattern: '现在... 会不会 + Sự việc?',
        pinyin: 'Xiànzài... huì bú huì + Event?',
        explanationVi: 'Dùng để hỏi dự đoán khả năng xảy ra ("liệu có tắc đường không?", "liệu có kịp không?").',
        exampleZh: '现在去机场会不会堵车？大概多久能到？',
        examplePinyin: 'Xiànzài qù jīchǎng huì bú huì dǔchē? Dàgài duōjiǔ néng dào?',
        exampleVi: 'Giờ đi sân bay liệu có bị tắc đường không? Khoảng bao lâu thì tới ạ?',
      },
    ],
    openingMessage: {
      zh: '你好！请系好安全带。咱们是去首都机场三号航站楼，对吧？',
      pinyin:
        'Nǐ hǎo! Qǐng jì hǎo ānquándài. Zánmen shì qù Shǒudū Jīchǎng sān hào hángzhànlóu, duì ba?',
      vi: 'Chào bạn! Nhớ thắt dây an toàn nhé. Mình đi ra nhà ga T3 sân bay Thủ Đô đúng không nhỉ?',
    },
    starterHints: [
      {
        zh: '对的师傅，现在路上会不会堵车？大概多久能到？',
        pinyin: 'Duì de shīfu, xiànzài lùshang huì bú huì dǔchē? Dàgài duōjiǔ néng dào?',
        vi: 'Đúng rồi bác tài, giờ trên đường có tắc xe không ạ? Khoảng bao lâu tới nơi?',
      },
      {
        zh: '车里有点热，麻烦您把空调开大一点儿。',
        pinyin: 'Chēlǐ yǒudiǎn rè, máfan nín bǎ kōngtiáo kāi dà yìdiǎnr.',
        vi: 'Trong xe hơi nóng, phiền bác mở điều hòa to hơn một chút ạ.',
      },
      {
        zh: '我第一次来北京旅游，烤鸭真的太好吃了！',
        pinyin: 'Wǒ dì yī cì lái Běijīng lǚyóu, kǎoyā zhēnde tài hǎochī le!',
        vi: 'Tôi lần đầu đến Bắc Kinh du lịch, vịt quay thực sự quá ngon luôn!',
      },
    ],
  },
];
