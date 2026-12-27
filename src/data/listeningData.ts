import type { ListeningStory, TonePairDrillItem } from '../types/tutor';

/**
 * 20 cặp thanh điệu tiêu chuẩn lấy cảm hứng từ "Ma or Ma?" & "SinoSplice Tone Pair Drills"
 * được khuyến nghị trên guide.tengu.fi (/r/ChineseLanguage) để luyện tai nghe phân biệt cặp thanh điệu.
 */
export const TONE_PAIR_DRILLS: TonePairDrillItem[] = [
  // Thanh 1 + (1, 2, 3, 4, 5)
  { id: 'tp-11', hanzi: '咖啡', pinyin: 'kāfēi', vi: 'cà phê', tones: [1, 1], pairKey: '1-1' },
  { id: 'tp-12', hanzi: '中国', pinyin: 'Zhōngguó', vi: 'Trung Quốc', tones: [1, 2], pairKey: '1-2' },
  { id: 'tp-13', hanzi: '开始', pinyin: 'kāishǐ', vi: 'bắt đầu', tones: [1, 3], pairKey: '1-3' },
  { id: 'tp-14', hanzi: '高兴', pinyin: 'gāoxìng', vi: 'vui vẻ', tones: [1, 4], pairKey: '1-4' },
  { id: 'tp-15', hanzi: '桌子', pinyin: 'zhuōzi', vi: 'cái bàn', tones: [1, 5], pairKey: '1-5' },

  // Thanh 2 + (1, 2, 3, 4, 5)
  { id: 'tp-21', hanzi: '明天', pinyin: 'míngtiān', vi: 'ngày mai', tones: [2, 1], pairKey: '2-1' },
  { id: 'tp-22', hanzi: '学习', pinyin: 'xuéxí', vi: 'học tập', tones: [2, 2], pairKey: '2-2' },
  { id: 'tp-23', hanzi: '牛奶', pinyin: 'niúnǎi', vi: 'sữa bò', tones: [2, 3], pairKey: '2-3' },
  { id: 'tp-24', hanzi: '文化', pinyin: 'wénhuà', vi: 'văn hóa', tones: [2, 4], pairKey: '2-4' },
  { id: 'tp-25', hanzi: '朋友', pinyin: 'péngyou', vi: 'bạn bè', tones: [2, 5], pairKey: '2-5' },

  // Thanh 3 + (1, 2, 3, 4, 5)
  { id: 'tp-31', hanzi: '老师', pinyin: 'lǎoshī', vi: 'giáo viên', tones: [3, 1], pairKey: '3-1' },
  { id: 'tp-32', hanzi: '旅游', pinyin: 'lǚyóu', vi: 'du lịch', tones: [3, 2], pairKey: '3-2' },
  {
    id: 'tp-33',
    hanzi: '你好',
    pinyin: 'nǐ hǎo',
    vi: 'xin chào',
    tones: [3, 3],
    pairKey: '3-3',
    sandhiNoteVi: 'Biến điệu thanh 3 kép: đọc thực tế thành thanh 2 + thanh 3 (ní hǎo), nhưng thanh gốc là 3-3.',
  },
  { id: 'tp-34', hanzi: '准备', pinyin: 'zhǔnbèi', vi: 'chuẩn bị', tones: [3, 4], pairKey: '3-4' },
  { id: 'tp-35', hanzi: '喜欢', pinyin: 'xǐhuan', vi: 'thích', tones: [3, 5], pairKey: '3-5' },

  // Thanh 4 + (1, 2, 3, 4, 5)
  { id: 'tp-41', hanzi: '面包', pinyin: 'miànbāo', vi: 'bánh mì', tones: [4, 1], pairKey: '4-1' },
  { id: 'tp-42', hanzi: '问题', pinyin: 'wèntí', vi: 'vấn đề / câu hỏi', tones: [4, 2], pairKey: '4-2' },
  { id: 'tp-43', hanzi: '电脑', pinyin: 'diànnǎo', vi: 'máy tính', tones: [4, 3], pairKey: '4-3' },
  { id: 'tp-44', hanzi: '练习', pinyin: 'liànxí', vi: 'luyện tập (4-2)', tones: [4, 2], pairKey: '4-2' },
  { id: 'tp-44b', hanzi: '再见', pinyin: 'zàijiàn', vi: 'tạm biệt', tones: [4, 4], pairKey: '4-4' },
  { id: 'tp-45', hanzi: '谢谢', pinyin: 'xièxie', vi: 'cảm ơn', tones: [4, 5], pairKey: '4-5' },
];

/**
 * Kho bài Nghe Hiểu Mở Rộng (Extensive Listening — Quy tắc 98% Input theo guide.tengu.fi).
 * Khuyến khích nghe mù trước -> đọc Chữ Hán không Pinyin (Shift+Click tra CC-CEDICT) -> kiểm chứng.
 */
export const EXTENSIVE_LISTENING_STORIES: ListeningStory[] = [
  {
    id: 'story-hsk1-morning',
    level: 1,
    titleVi: 'Buổi sáng ở quán cà phê',
    titleZh: '咖啡馆的早晨',
    topicTag: 'Đời sống • HSK 1',
    lines: [
      {
        zh: '今天是星期六，天气很好。',
        pinyin: 'Jīntiān shì xīngqīliù, tiānqì hěn hǎo.',
        vi: 'Hôm nay là thứ Bảy, thời tiết rất đẹp.',
      },
      {
        zh: '早上九点，我和朋友去家附近的咖啡馆。',
        pinyin: 'Zǎoshang jiǔ diǎn, wǒ hé péngyou qù jiā fùjìn de kāfēiguǎn.',
        vi: '9 giờ sáng, tôi và bạn đi tới quán cà phê gần nhà.',
      },
      {
        zh: '我点了一杯热牛奶和一块面包。',
        pinyin: 'Wǒ diǎnle yì bēi rè niúnǎi hé yí kuài miànbāo.',
        vi: 'Tôi gọi một ly sữa nóng và một miếng bánh mì.',
      },
      {
        zh: '我的朋友喜欢喝冰咖啡，不要糖。',
        pinyin: 'Wǒ de péngyou xǐhuan hē bīng kāfēi, bú yào táng.',
        vi: 'Bạn của tôi thích uống cà phê đá, không đường.',
      },
      {
        zh: '我们一边聊天，一边练习说汉语，非常开心。',
        pinyin: 'Wǒmen yìbiān liáotiān, yìbiān liànxí shuō Hànyǔ, fēicháng kāixīn.',
        vi: 'Chúng tôi vừa trò chuyện vừa luyện nói tiếng Trung, vô cùng vui vẻ.',
      },
    ],
    questions: [
      {
        questionVi: 'Người kể chuyện đã gọi món gì ở quán cà phê?',
        optionsVi: [
          'Cà phê đá không đường',
          'Một ly sữa nóng và một miếng bánh mì',
          'Trà sữa trân châu và mì bò',
        ],
        correctIndex: 1,
        explanationVi: 'Câu 3 nói rõ: "我点了一杯热牛奶和一块面包" (một ly sữa nóng và một miếng bánh mì).',
      },
      {
        questionVi: 'Họ đến quán cà phê vào lúc mấy giờ?',
        optionsVi: ['7 giờ sáng Chủ nhật', '9 giờ sáng thứ Bảy', '10 giờ sáng thứ Sáu'],
        correctIndex: 1,
        explanationVi: 'Câu 1 & 2: "今天是星期六... 早上九点".',
      },
    ],
  },
  {
    id: 'story-hsk1-market',
    level: 1,
    titleVi: 'Đi chợ mua trái cây',
    titleZh: '去超市买水果',
    topicTag: 'Mua sắm • HSK 1',
    lines: [
      {
        zh: '下午下班以后，妈妈去超市买水果。',
        pinyin: 'Xiàwǔ xiàbān yǐhòu, māma qù chāoshì mǎi shuǐguǒ.',
        vi: 'Buổi chiều sau khi tan làm, mẹ đi siêu thị mua trái cây.',
      },
      {
        zh: '这里的苹果又红又大，八块钱一斤。',
        pinyin: 'Zhèlǐ de píngguǒ yòu hóng yòu dà, bā kuài qián yì jīn.',
        vi: 'Táo ở đây vừa đỏ vừa to, 8 tệ một cân.',
      },
      {
        zh: '妈妈买了两斤苹果和一斤西瓜。',
        pinyin: 'Māma mǎile liǎng jīn píngguǒ hé yì jīn xīguā.',
        vi: 'Mẹ mua 2 cân táo và 1 cân dưa hấu.',
      },
      {
        zh: '因为西瓜很甜，妹妹最喜欢吃西瓜。',
        pinyin: 'Yīnwèi xīguā hěn tián, mèimei zuì xǐhuan chī xīguā.',
        vi: 'Bởi vì dưa hấu rất ngọt, em gái thích ăn dưa hấu nhất.',
      },
      {
        zh: '回家以后，全家人一起吃水果看电视。',
        pinyin: 'Huíjiā yǐhòu, quánjiā rén yìqǐ chī shuǐguǒ kàn diànshì.',
        vi: 'Sau khi về nhà, cả nhà cùng nhau ăn trái cây xem TV.',
      },
    ],
    questions: [
      {
        questionVi: 'Em gái thích ăn loại trái cây nào nhất?',
        optionsVi: ['Táo (苹果)', 'Dưa hấu (西瓜)', 'Chuối (香蕉)'],
        correctIndex: 1,
        explanationVi: 'Câu 4: "妹妹最喜欢吃西瓜" (Em gái thích ăn dưa hấu nhất).',
      },
      {
        questionVi: 'Mẹ đã mua bao nhiêu cân táo?',
        optionsVi: ['1 cân', '2 cân', '8 cân'],
        correctIndex: 1,
        explanationVi: 'Câu 3: "妈妈买了两斤苹果" (2 cân táo, giá 8 tệ/cân).',
      },
    ],
  },
  {
    id: 'story-hsk2-beijing-trip',
    level: 2,
    titleVi: 'Chuyến đi Bắc Kinh đầu tiên',
    titleZh: '第一次去北京旅游',
    topicTag: 'Du lịch • HSK 2',
    lines: [
      {
        zh: '上个月，我坐飞机去北京旅游了五天。',
        pinyin: 'Shàng gè yuè, wǒ zuò fēijī qù Běijīng lǚyóu le wǔ tiān.',
        vi: 'Tháng trước, tôi đi máy bay đến Bắc Kinh du lịch 5 ngày.',
      },
      {
        zh: '虽然那几天有点冷，但是天很蓝，没有下雨。',
        pinyin: 'Suīrán nà jǐ tiān yǒudiǎn lěng, dànshì tiān hěn lán, méiyǒu xiàyǔ.',
        vi: 'Tuy mấy ngày đó hơi lạnh, nhưng trời rất xanh và không mưa.',
      },
      {
        zh: '第一天，我坐地铁去了故宫，拍了很多照片。',
        pinyin: 'Dì yī tiān, wǒ zuò dìtiě qùle Gùgōng, pāile hěn duō zhàopiàn.',
        vi: 'Ngày đầu tiên, tôi đi tàu điện ngầm tới Cố Cung, chụp rất nhiều ảnh.',
      },
      {
        zh: '晚上我和中国朋友一起吃了北京烤鸭。',
        pinyin: 'Wǎnshang wǒ hé Zhōngguó péngyou yìqǐ chīle Běijīng kǎoyā.',
        vi: 'Buổi tối tôi cùng bạn Trung Quốc ăn vịt quay Bắc Kinh.',
      },
      {
        zh: '那里的地铁非常方便，下次我还想带家人一起来。',
        pinyin: 'Nàlǐ de dìtiě fēicháng fāngbiàn, xià cì wǒ hái xiǎng dài jiārén yìqǐ lái.',
        vi: 'Tàu điện ngầm ở đó rất tiện lợi, lần sau tôi còn muốn đưa gia đình cùng đến.',
      },
    ],
    questions: [
      {
        questionVi: 'Ngày đầu tiên ở Bắc Kinh, nhân vật đi đâu và bằng phương tiện gì?',
        optionsVi: [
          'Đi taxi tới Vạn Lý Trường Thành',
          'Đi tàu điện ngầm tới Cố Cung',
          'Đi xe buýt tới công viên',
        ],
        correctIndex: 1,
        explanationVi: 'Câu 3: "第一天，我坐地铁去了故宫".',
      },
      {
        questionVi: 'Thời tiết những ngày đó ở Bắc Kinh thế nào?',
        optionsVi: [
          'Rất nóng và mưa to',
          'Hơi lạnh nhưng trời xanh, không mưa',
          'Có tuyết rơi suốt 5 ngày',
        ],
        correctIndex: 1,
        explanationVi: 'Câu 2: "虽然那几天有点冷，但是天很蓝，没有下雨".',
      },
    ],
  },
  {
    id: 'story-hsk2-exercise',
    level: 2,
    titleVi: 'Thói quen chạy bộ buổi sáng',
    titleZh: '每天早起去跑步',
    topicTag: 'Sức khỏe • HSK 2',
    lines: [
      {
        zh: '以前我每天都很晚睡觉，早上常常起不来。',
        pinyin: 'Yǐqián wǒ měitiān dōu hěn wǎn shuìjiào, zǎoshang chángcháng qǐ bù lái.',
        vi: 'Trước đây ngày nào tôi cũng ngủ rất muộn, buổi sáng thường không dậy nổi.',
      },
      {
        zh: '后来我觉得身体越来越累，就决定改变生活习惯。',
        pinyin: 'Hòulái wǒ juéde shēntǐ yuèláiyuè lèi, jiù juédìng gǎibiàn shēnghuó xíguàn.',
        vi: 'Sau đó tôi thấy cơ thể ngày càng mệt, bèn quyết định thay đổi thói quen sống.',
      },
      {
        zh: '现在我每天早上六点半起床，去公园跑三十分钟步。',
        pinyin: 'Xiànzài wǒ měitiān zǎoshang liù diǎn bàn qǐchuáng, qù gōngyuán pǎo sānshí fēnzhōng bù.',
        vi: 'Bây giờ sáng nào tôi cũng dậy lúc 6 rưỡi, ra công viên chạy bộ 30 phút.',
      },
      {
        zh: '跑步的时候，我喜欢戴着耳机听中文播客。',
        pinyin: 'Pǎobù de shíhou, wǒ xǐhuan dàizhe ěrjī tīng Zhōngwén bōkè.',
        vi: 'Lúc chạy bộ, tôi thích đeo tai nghe để nghe podcast tiếng Trung.',
      },
      {
        zh: '坚持两个月以后，不仅身体变好了，听力也进步了不少。',
        pinyin: 'Jiānchí liǎng gè yuè yǐhòu, bùjǐn shēntǐ biàn hǎo le, tīnglì yě jìnbù le bùshǎo.',
        vi: 'Kiên trì sau hai tháng, không chỉ sức khỏe tốt lên mà kỹ năng nghe cũng tiến bộ không ít.',
      },
    ],
    questions: [
      {
        questionVi: 'Nhân vật thường làm gì trong lúc chạy bộ?',
        optionsVi: [
          'Gọi điện thoại cho bạn bè',
          'Đeo tai nghe nghe podcast tiếng Trung',
          'Học viết chữ Hán',
        ],
        correctIndex: 1,
        explanationVi: 'Câu 4: "跑步的时候，我喜欢戴着耳机听中文播客".',
      },
      {
        questionVi: 'Nhân vật dậy lúc mấy giờ và chạy bộ trong bao lâu?',
        optionsVi: ['6:30 sáng, chạy 30 phút', '7:00 sáng, chạy 1 tiếng', '5:30 sáng, chạy 15 phút'],
        correctIndex: 0,
        explanationVi: 'Câu 3: "六点半起床，去公园跑三十分钟步".',
      },
    ],
  },
  {
    id: 'story-hsk3-learning-tones',
    level: 3,
    titleVi: 'Bí quyết vượt qua nỗi sợ thanh điệu',
    titleZh: '克服中文声调的小方法',
    topicTag: 'Học tập • HSK 3',
    lines: [
      {
        zh: '刚开始学汉语的时候，我觉得最难的部分不是汉字，而是声调。',
        pinyin: 'Gāng kāishǐ xué Hànyǔ de shíhou, wǒ juéde zuì nán de bùfen bú shì Hànzì, érshì shēngdiào.',
        vi: 'Lúc mới bắt đầu học tiếng Hán, tôi thấy phần khó nhất không phải chữ Hán mà là thanh điệu.',
      },
      {
        zh: '有一次我去买水饺，结果把“水饺”说成了“睡觉”，服务员都笑了。',
        pinyin: 'Yǒu yí cì wǒ qù mǎi shuǐjiǎo, jiéguǒ bǎ "shuǐjiǎo" shuō chéngle "shuìjiào", fúwùyuán dōu xiào le.',
        vi: 'Có một lần tôi đi mua sủi cảo, kết quả đọc nhầm "shuǐjiǎo" thành "shuìjiào" (đi ngủ), phục vụ cười quá trời.',
      },
      {
        zh: '从那以后，我每天花十分钟练习声调组合，并且跟着音频大声跟读。',
        pinyin: 'Cóng nà yǐhòu, wǒ měitiān huā shí fēnzhōng liànxí shēngdiào zǔhé, bìngqiě gēnzhe yīnpín dàshēng gēndú.',
        vi: 'Từ đó trở đi, mỗi ngày tôi dành 10 phút luyện cặp thanh điệu và đọc nhại to theo băng ghi âm.',
      },
      {
        zh: '我还把自己的声音录下来，和标准发音一句一句对比。',
        pinyin: 'Wǒ hái bǎ zìjǐ de shēngyīn lù xiàlái, hé biāozhǔn fāyīn yí jù yí jù duìbǐ.',
        vi: 'Tôi còn thu âm lại giọng của mình rồi so sánh từng câu một với phát âm chuẩn.',
      },
      {
        zh: '慢慢地，我不但能听出自己的错误，开口说中文也越来越自然了。',
        pinyin: 'Mànmàn de, wǒ búdàn néng tīngchū zìjǐ de cuòwù, kāikǒu shuō Zhōngwén yě yuèláiyuè zìrán le.',
        vi: 'Dần dần, tôi không những tự nghe ra lỗi sai của mình mà mở miệng nói tiếng Trung cũng ngày càng tự nhiên.',
      },
    ],
    questions: [
      {
        questionVi: 'Nhân vật đã đọc nhầm từ nào thành "睡觉" (đi ngủ)?',
        optionsVi: ['水果 (trái cây)', '水饺 (sủi cảo)', '书包 (cặp sách)'],
        correctIndex: 1,
        explanationVi: 'Câu 2: "把‘水饺’说成了‘睡觉’" (shuǐjiǎo thanh 3-3 bị đọc thành shuìjiào thanh 4-4).',
      },
      {
        questionVi: 'Nhân vật đã áp dụng cách luyện nào mỗi ngày?',
        optionsVi: [
          'Chỉ chép chữ Hán 100 lần',
          'Luyện cặp thanh điệu 10 phút, shadowing theo audio và tự thu âm đối chiếu',
          'Chỉ đọc thầm trong đầu không phát âm',
        ],
        correctIndex: 1,
        explanationVi: 'Câu 3 & 4 nhắc rõ cả 3 phương pháp: luyện cặp thanh điệu, shadowing và thu âm đối chiếu.',
      },
    ],
  },
  {
    id: 'story-hsk3-remote-work',
    level: 3,
    titleVi: 'Làm việc từ xa ở quán trà yên tĩnh',
    titleZh: '在茶馆远程办公',
    topicTag: 'Công việc • HSK 3',
    lines: [
      {
        zh: '这个星期三不用去公司开会，所以我带着电脑去了一家安静的茶馆。',
        pinyin: 'Zhège xīngqīsān bú yòng qù gōngsī kāihuì, suǒyǐ wǒ dàizhe diànnǎo qùle yì jiā ānjìng de cháguǎn.',
        vi: 'Thứ Tư tuần này không cần lên công ty họp, nên tôi mang máy tính tới một quán trà yên tĩnh.',
      },
      {
        zh: '茶馆的老板非常热情，给我推荐了一壶很香的乌龙茶。',
        pinyin: 'Cháguǎn de lǎobǎn fēicháng rèqíng, gěi wǒ tuījiànle yì hú hěn xiāng de wūlóngchá.',
        vi: 'Ông chủ quán trà rất nhiệt tình, giới thiệu cho tôi một ấm trà Ô Long rất thơm.',
      },
      {
        zh: '上午我专心完成了两份报告，还用中文跟上海的同事讨论了新项目。',
        pinyin: 'Shàngwǔ wǒ zhuānxīn wánchéngle liǎng fèn bàogào, hái yòng Zhōngwén gēn Shànghǎi de tóngshì tǎolùnle xīn xiàngmù.',
        vi: 'Buổi sáng tôi tập trung hoàn thành hai bản báo cáo, còn thảo luận dự án mới bằng tiếng Trung với đồng nghiệp ở Thượng Hải.',
      },
      {
        zh: '中午休息的时候，窗外下起了小雨，茶馆里响着轻柔的音乐。',
        pinyin: 'Zhōngwǔ xiūxi de shíhou, chuāngwài xiàqǐle xiǎoyǔ, cháguǎn lǐ xiǎngzhe qīngróu de yīnyuè.',
        vi: 'Lúc nghỉ trưa, ngoài cửa sổ bắt đầu đổ mưa nhỏ, trong quán vang lên tiếng nhạc dịu nhẹ.',
      },
      {
        zh: '换一个舒服的环境工作，效率竟然比平时高了很多。',
        pinyin: 'Huàn yí gè shūfu de huánjìng gōngzuò, xiàolǜ jìngrán bǐ píngshí gāole hěn duō.',
        vi: 'Đổi sang một môi trường thoải mái làm việc, hiệu suất lại cao hơn bình thường rất nhiều.',
      },
    ],
    questions: [
      {
        questionVi: 'Ông chủ quán trà đã giới thiệu loại trà nào?',
        optionsVi: ['Trà sữa trân châu', 'Trà Ô Long (乌龙茶)', 'Trà chanh đá'],
        correctIndex: 1,
        explanationVi: 'Câu 2: "给我推荐了一壶很香的乌龙茶".',
      },
      {
        questionVi: 'Buổi sáng nhân vật đã trao đổi với đồng nghiệp ở thành phố nào?',
        optionsVi: ['Bắc Kinh', 'Thượng Hải', 'Thâm Quyến'],
        correctIndex: 1,
        explanationVi: 'Câu 3: "跟上海的同事讨论了新项目".',
      },
    ],
  },
];
