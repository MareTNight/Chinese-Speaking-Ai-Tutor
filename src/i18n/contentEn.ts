import type {
  CompanionPersona,
  EdgeChineseVoice,
  ListeningStory,
  RoleplayCategory,
  RoleplayLevel,
  RoleplayScenario,
  ShadowingSentence,
  TonePairDrillItem,
  UiLanguage,
} from '../types/tutor';

const EDGE_VOICES_EN: Record<EdgeChineseVoice, { label: string; description: string }> = {
  'zh-CN-XiaoxiaoNeural': {
    label: 'Xiaoxiao (Female • Beijing Standard)',
    description: 'Warm, crisp, natural standard Mandarin female voice',
  },
  'zh-CN-YunxiNeural': {
    label: 'Yunxi (Male • Young & Friendly)',
    description: 'Youthful, conversational male voice like chatting with a friend',
  },
  'zh-CN-XiaoyiNeural': {
    label: 'Xiaoyi (Female • Gentle & Clear)',
    description: 'Soft female voice with extra clear tone separation for Shadowing',
  },
  'zh-CN-YunjianNeural': {
    label: 'Yunjian (Male • Deep & Steady)',
    description: 'Deep, clear male voice great for business and travel roleplays',
  },
  'zh-TW-HsiaoChenNeural': {
    label: 'HsiaoChen (Female • Taiwan Mandarin)',
    description: 'Smooth, natural Taiwanese Mandarin female voice',
  },
};

const ROLEPLAY_CATEGORIES_EN: Record<RoleplayCategory | 'all', string> = {
  all: 'All',
  daily: 'Daily Life',
  travel: 'Travel',
  work: 'Work',
  social: 'Social',
  custom: 'AI Custom',
};

const SURPRISE_PROMPTS_EN: {
  topic: string;
  level: RoleplayLevel;
  category: RoleplayCategory;
}[] = [
  {
    topic: 'Reporting lost luggage at the Beijing Airport service counter',
    level: 'HSK 3',
    category: 'travel',
  },
  {
    topic: 'Negotiating rent for a studio apartment near a Shanghai subway station',
    level: 'HSK 4+',
    category: 'daily',
  },
  {
    topic: 'Returning an online order delivered in the wrong color',
    level: 'HSK 3',
    category: 'daily',
  },
  {
    topic: 'Getting a haircut at a Chengdu salon and describing your desired style',
    level: 'HSK 3',
    category: 'daily',
  },
  {
    topic: 'Inviting a Chinese coworker out for spicy hotpot on Friday evening',
    level: 'HSK 1-2',
    category: 'social',
  },
  {
    topic: 'Giving a short project update to a Chinese team manager',
    level: 'HSK 4+',
    category: 'work',
  },
  {
    topic: 'Booking a birthday dinner table for 6 at a Cantonese restaurant',
    level: 'HSK 1-2',
    category: 'daily',
  },
  {
    topic: 'Opening a bank account and getting a SIM card after arriving in China',
    level: 'HSK 3',
    category: 'travel',
  },
];

const SHADOWING_EN: Record<
  string,
  { vi: string; focusTag: string; phoneticNoteVi: string }
> = {
  'hsk1-1': {
    vi: 'Hello, may I ask what your name is?',
    focusTag: '3rd-Tone Sandhi & Aspirated q',
    phoneticNoteVi:
      'Notice 你好 shifts to ní hǎo (2nd + 3rd tone); aspirate q clearly in 请 (qǐng) with a low 3rd tone.',
  },
  'hsk1-2': {
    vi: 'I am very well, thank you for asking.',
    focusTag: 'Triple 3rd Tones & Neutral Tone',
    phoneticNoteVi:
      '我很好 chains three 3rd tones (naturally pronounced wó hén hǎo or wǒ hén hǎo); the second 谢 and 的 are neutral.',
  },
  'hsk1-3': {
    vi: 'I am from Vietnam, and I am learning Chinese.',
    focusTag: 'Retroflex sh/r vs z & Rounded ü',
    phoneticNoteVi:
      'Contrast retroflex 是 (shì) with flat alveolar 在 (zài); keep lips rounded for ü in 越 (yuè), 学 (xué), and 语 (yǔ).',
  },
  'hsk1-4': {
    vi: 'Please give me a cup of hot tea, no sugar.',
    focusTag: '一 / 不 Sandhi & Aspirated t/ch',
    phoneticNoteVi:
      '一杯 shifts to yì bēi and 不要 shifts to bú yào; release a crisp burst of air on 请 (q), 茶 (ch), and 糖 (t).',
  },
  'hsk1-5': {
    vi: 'How much is this apple per jin (500g)?',
    focusTag: 'Aspirated p/q & Retroflex zh/sh',
    phoneticNoteVi:
      'Aspirate 苹 (píng) and 钱 (qián) clearly so they do not sound like b/j; curl the tongue back on 这 (zhè) and 少 (shao).',
  },
  'hsk2-1': {
    vi: 'Every morning I wake up at 7 to go jogging.',
    focusTag: 'Aspirated q/ch/p & Rounded ü',
    phoneticNoteVi:
      'Focus on strong aspiration in 七 (qī), 起 (qǐ), 床 (chuáng), 跑 (pǎo) and rounded lips in 去 (qù = qǜ).',
  },
  'hsk2-2': {
    vi: 'The weather is nice today, let us go to the park together.',
    focusTag: '不/一 Sandhi & Alveolar c',
    phoneticNoteVi:
      '不错 becomes búcuò (before 4th tone); 一起 becomes yìqǐ; 错 (cuò) is an aspirated alveolar ts sound, not curled.',
  },
  'hsk2-3': {
    vi: 'My daughter loves traveling to China.',
    focusTag: 'Rounded Vowel ü (nǚ / lǚ / qù)',
    phoneticNoteVi:
      'Hold tightly rounded lips while placing your tongue in the "ee" position for 女 (nǚ), 去 (qù), and 旅 (lǚ).',
  },
  'hsk2-4': {
    vi: 'This piece of clothing is a bit expensive; could it be a little cheaper?',
    focusTag: 'Aspirated k/p & 一 Sandhi',
    phoneticNoteVi:
      'Aspirate 可 (kě) and 便 (pián); 一点儿 shifts to yìdiǎnr; drop firmly on the 4th tones 这, 件, and 贵.',
  },
  'hsk2-5': {
    vi: 'Let us meet at the supermarket entrance at 10 AM.',
    focusTag: 'Alveolar z/c/s vs Retroflex zh/ch/sh',
    phoneticNoteVi:
      'Keep the tongue flat on 早 (zǎo) and 在 (zài), then curl it back cleanly for 十 (shí) and 超市 (chāoshì).',
  },
  'hsk3-1': {
    vi: 'The teacher says tones are crucial in Mandarin — never be careless with them.',
    focusTag: 'Dense Retroflexes & 一/不 Sandhi',
    phoneticNoteVi:
      '一定 shifts to yídìng (before 4th tone) while 不能 stays bù néng; maintain retroflex posture on 师/说/中/声/常/重.',
  },
  'hsk3-2': {
    vi: 'Excuse me, how do I get to the nearest subway station, and how many stops is it?',
    focusTag: 'z vs zh Contrast & Consecutive 4th Tones',
    phoneticNoteVi:
      'Separate flat 最/怎/走/坐 (z) from curled 站 (zhàn); deliver crisp falling 4th tones on 近, 地, and 站.',
  },
  'hsk3-3': {
    vi: 'Although Chinese pronunciation is a bit hard, you will improve if you keep practicing.',
    focusTag: 's/r/sh/zh/ch Mix & 1st/4th Tones',
    phoneticNoteVi:
      'Keep 虽 (suī) high and flat (1st tone), curl on 然 (rán) and 持 (chí), and keep falling 4th tones sharp on 但/是/练/就/会/进/步.',
  },
  'hsk3-4': {
    vi: 'Waiter, please bring the menu over — we would like to order two signature dishes.',
    focusTag: 'Aspirated c/t & 3rd-Tone Sandhi',
    phoneticNoteVi:
      'Aspirate 菜 (cài) sharply at the teeth (not ch); 想点 shifts to xiáng diǎn before another 3rd tone.',
  },
  'hsk3-5': {
    vi: 'If it does not rain this weekend, I plan to go hiking with friends to unwind.',
    focusTag: '不/一 Sandhi & Aspirated p',
    phoneticNoteVi:
      '不下雨 becomes bú xiàyǔ and 一下 becomes yíxià; aspirate 朋 (péng) and 爬 (pá); contrast 算/松 (s) with 山 (sh).',
  },
};

const PERSONAS_EN: Record<
  string,
  {
    nameVi: string;
    taglineVi: string;
    openingVi: string;
    iceBreakersVi: string[];
  }
> = {
  kafka: {
    nameVi: 'Kafka (卡芙卡)',
    taglineVi: 'Calm, captivating, witty • Supports native Fish Audio Kafka Voice',
    openingVi:
      'Hey, finally getting to hear your voice. How has your day been? We can chat about anything — take your time.',
    iceBreakersVi: [
      'I am a bit tired today, but I really want to practice speaking Chinese.',
      'What kind of music do you usually like listening to?',
      'I plan to grab a coffee this weekend and relax a little.',
    ],
  },
  xiaomei: {
    nameVi: 'Xiao Mei (小美 • Beijing)',
    taglineVi: 'Upbeat, warm best friend • Loves food, C-dramas & travel',
    openingVi:
      'Hello! Long time no see — what have you been up to lately? Did you eat anything delicious today?',
    iceBreakersVi: [
      'I have been watching a really great Chinese drama lately.',
      'I especially love eating hotpot and drinking bubble tea.',
      'If I travel to Beijing, where do you recommend visiting?',
    ],
  },
  aming: {
    nameVi: 'A Ming (阿明 • Shanghai)',
    taglineVi: 'Witty, easygoing guy • Tech, coffee & modern city life',
    openingVi:
      'Hey buddy! Just brewed an iced Americano. How are work or studies going for you today?',
    iceBreakersVi: [
      'Work was a bit busy today, though I am finally off the clock now.',
      'Is the pace of life in Shanghai really fast?',
      'What sports do you usually like playing on weekends?',
    ],
  },
  linlaoshi: {
    nameVi: 'Teacher Lin (林老师 • HSK)',
    taglineVi: 'Patient, warm, crystal-clear tones • Ideal for beginners',
    openingVi:
      'Hi there! Welcome to our chat. Let us just talk casually today — no pressure, say whatever comes to mind!',
    iceBreakersVi: [
      'Hello Teacher! I have been studying Chinese for three months.',
      'I find Chinese tones the hardest part, especially the third tone.',
      'I want to improve my speaking — how should I practice every day?',
    ],
  },
};

const SCENARIOS_EN: Record<
  string,
  {
    titleVi: string;
    subtitleVi: string;
    sceneDescriptionVi: string;
    aiRoleVi: string;
    userRoleVi: string;
    userGoalVi: string;
    missions: string[];
    keyVocabVi: string[];
    grammarNotes: { pattern: string; explanationVi: string; exampleVi: string }[];
    openingVi: string;
    hintsVi: string[];
  }
> = {
  ordering: {
    titleVi: 'Ordering Food & Milk Tea',
    subtitleVi: 'Order dishes, customize sweetness/ice, and ask for the bill at a Chinese eatery.',
    sceneDescriptionVi:
      'You just walked into a popular Beijing noodle & milk tea shop at lunchtime. The server is waiting for your order and preferences.',
    aiRoleVi: 'Friendly Beijing restaurant server',
    userRoleVi: 'Customer ordering lunch & drinks',
    userGoalVi: 'Order at least one dish or drink, customize flavor (less sugar/not spicy), and ask for the total.',
    missions: [
      'Order at least one specific dish or drink',
      'Request a customization (less ice, less sugar, or not too spicy)',
      'Ask for the total price or how to pay',
    ],
    keyVocabVi: ['beef noodles', 'bubble milk tea', 'less ice / less sugar', 'pay the bill'],
    grammarNotes: [
      {
        pattern: '我要 + Number + Classifier + Dish',
        explanationVi:
          'The most natural way to order at a restaurant (remember tone sandhi: 一杯 → yì bēi, 一碗 → yì wǎn).',
        exampleVi: 'I would like a bowl of beef noodles and a cup of less-ice milk tea.',
      },
      {
        pattern: '不要太 + Adj / 少放一点 + Ingredient',
        explanationVi: 'Use this to tell the kitchen how spicy, sweet, or icy you want your order.',
        exampleVi: 'Not too spicy, put a little less sugar, thank you.',
      },
    ],
    openingVi: 'Hello! Welcome in — what would you like to eat or drink today?',
    hintsVi: [
      'I would like a bowl of beef noodles and a less-ice milk tea.',
      'Excuse me, what are your house specialties?',
      'Not too spicy, a little less sugar — how much is the total?',
    ],
  },
  shopping: {
    titleVi: 'Shopping & Bargaining',
    subtitleVi: 'Ask prices, pick colors/sizes, and bargain politely at a clothing boutique.',
    sceneDescriptionVi:
      'You are browsing a fashion shop in Shanghai. You spotted a shirt you love and want to try a size and negotiate the price.',
    aiRoleVi: 'Enthusiastic Shanghai boutique owner',
    userRoleVi: 'Shopper trying clothes and bargaining',
    userGoalVi: 'Ask the price, request another size/color, and bargain politely.',
    missions: [
      'Ask the price and ask to try on a specific item',
      'Ask for a different size (larger/smaller) or another color',
      'Politely negotiate a discount',
    ],
    keyVocabVi: ['try on briefly', 'one size bigger', 'a bit cheaper', 'pay by card / WeChat Pay'],
    grammarNotes: [
      {
        pattern: 'Verb + 一下 (yíxià)',
        explanationVi:
          'Softens a request to sound casual and polite ("try it for a second", "take a quick look"). Notice 一 shifts to yí.',
        exampleVi: 'Could I try on this white piece of clothing?',
      },
      {
        pattern: '有点儿 + Adjective (undesirable)',
        explanationVi: 'Expresses mild dissatisfaction ("a bit pricey", "a bit small") before asking for an alternative.',
        exampleVi: 'It is a bit expensive — could you make it a little cheaper?',
      },
    ],
    openingVi: 'Hello! Feel free to look around — we just got lots of new arrivals. What color are you looking for?',
    hintsVi: [
      'How much is this white shirt? May I try it on?',
      'It is a bit expensive — could you give a small discount?',
      'Do you have one size larger? This one is a bit small.',
    ],
  },
  greeting: {
    titleVi: 'Greetings & Making Friends',
    subtitleVi: 'Introduce your name, nationality, work/studies, and hobbies to a new friend.',
    sceneDescriptionVi:
      'You are at a weekend language exchange sitting next to Xiao Ming, a friendly young Chinese local.',
    aiRoleVi: 'New Chinese friend at a language exchange',
    userRoleVi: 'Language-exchange attendee',
    userGoalVi: 'Introduce yourself, share a hobby, and ask Xiao Ming a follow-up question.',
    missions: [
      'Introduce your name and where you are from',
      'Share at least one personal hobby, job, or study interest',
      'Ask Xiao Ming a friendly getting-to-know-you question',
    ],
    keyVocabVi: ['Vietnamese person', 'usually / ordinarily', 'hobbies & interests', 'add on WeChat'],
    grammarNotes: [
      {
        pattern: '正在 + Verb (currently doing)',
        explanationVi: 'Emphasizes an ongoing action in the present period.',
        exampleVi: 'I am currently learning Chinese — I have studied for three months.',
      },
      {
        pattern: 'Verb + 过 (have experienced)',
        explanationVi: 'Asks whether someone has ever had an experience — great for keeping small talk flowing.',
        exampleVi: 'Have you ever been to Vietnam? Vietnamese food is delicious!',
      },
    ],
    openingVi: 'Hi, hello! My name is Xiao Ming — nice to meet you. What is your name and where are you from?',
    hintsVi: [
      'Hello! I am Vietnamese and I am currently studying Chinese.',
      'Nice to meet you! I usually enjoy listening to music and traveling.',
      'Have you ever visited Vietnam? Vietnamese food is super tasty!',
    ],
  },
  directions: {
    titleVi: 'Asking Directions & Subway',
    subtitleVi: 'Ask how to reach the nearest subway station, turns, and walking time.',
    sceneDescriptionVi:
      'You are traveling independently and your phone is nearly out of battery, so you ask a helpful local for directions to the nearest subway.',
    aiRoleVi: 'Helpful local passerby',
    userRoleVi: 'Traveler looking for the subway station',
    userGoalVi: 'Ask directions to the subway, check walking time, and confirm the turns.',
    missions: [
      'Politely ask for directions to the subway station or your destination',
      'Ask how far it is or how many minutes it takes on foot',
      'Repeat the directions to confirm and say thank you',
    ],
    keyVocabVi: ['subway station', 'walk straight ahead', 'turn left / turn right', 'intersection'],
    grammarNotes: [
      {
        pattern: '请问，去 + Place + 怎么走？',
        explanationVi: 'The classic, polite, must-know sentence for asking directions.',
        exampleVi: 'Excuse me, how do I get to the nearest subway station?',
      },
      {
        pattern: '从这里 + Verb + 大概需要 + Duration',
        explanationVi: 'Asks for an estimated travel duration from your current spot.',
        exampleVi: 'About how many minutes does it take to walk there from here?',
      },
    ],
    openingVi: 'Hi, it looks like you are looking for a place — need a hand with directions? Where are you headed?',
    hintsVi: [
      'Excuse me, how do I get to the nearest subway station?',
      'About how many minutes does it take to walk there from here?',
      'Thank you so much! Go straight and then turn left, right?',
    ],
  },
  'hotel-checkin': {
    titleVi: 'Hotel Check-In',
    subtitleVi: 'Check in, ask for Wi-Fi password, breakfast hours, and request a quiet room.',
    sceneDescriptionVi:
      'You just landed in Hangzhou and approached the reception desk of your pre-booked hotel to check in.',
    aiRoleVi: 'Professional hotel receptionist',
    userRoleVi: 'Guest checking into a hotel',
    userGoalVi: 'Confirm your booking, ask about breakfast/Wi-Fi, and request a quiet room.',
    missions: [
      'State your reservation and present your name/passport for check-in',
      'Ask about breakfast hours or the hotel Wi-Fi password',
      'Request a quiet room or ask about check-out time',
    ],
    keyVocabVi: ['check in', 'passport', 'breakfast included', 'check out'],
    grammarNotes: [
      {
        pattern: '我在网上预订了 + Room Type',
        explanationVi: 'Tells reception you already booked online (using 了 for a completed action).',
        exampleVi: 'Hello, I booked a queen-bed room online.',
      },
      {
        pattern: '能不能帮我安排 + Request？',
        explanationVi: 'Polite, idiomatic way to ask hotel staff for room arrangements.',
        exampleVi: 'Could you please arrange a quieter room for me?',
      },
    ],
    openingVi: 'Hello, welcome to West Lake Hotel! Do you have a reservation? May I see your passport?',
    hintsVi: [
      'Hello, I booked a queen room — here is my passport.',
      'What time does breakfast start, and what is the Wi-Fi password?',
      'Could you arrange a quieter room? What time is check-out tomorrow?',
    ],
  },
  'job-interview': {
    titleVi: 'Job Interview',
    subtitleVi: 'Present your background, strengths, and motivation to a Chinese hiring manager.',
    sceneDescriptionVi:
      'You are in an online interview with an HR manager at a tech/international trade firm in Shenzhen.',
    aiRoleVi: 'Shenzhen tech company interviewer',
    userRoleVi: 'Mandarin-speaking job candidate',
    userGoalVi: 'Give a crisp self-intro, highlight one strength/experience, and ask a thoughtful question.',
    missions: [
      'Briefly introduce yourself and your work/study experience',
      'Highlight at least one strength or reason you want this role',
      'Ask the interviewer one professional question about the role or team',
    ],
    keyVocabVi: ['work experience', 'strength / advantage', 'teamwork', 'growth opportunity'],
    grammarNotes: [
      {
        pattern: '对 + Role/Field + 很感兴趣',
        explanationVi: 'Standard professional structure for expressing interest in a position or industry.',
        exampleVi: 'I am very interested in this position at your company.',
      },
      {
        pattern: '不仅... 而且... (Not only... but also...)',
        explanationVi: 'Makes your strengths answer sound structured and fluent at HSK 4+ level.',
        exampleVi: 'Not only can I speak Chinese, I also have solid project experience.',
      },
    ],
    openingVi: 'Hello, welcome to today’s interview! First, please briefly introduce yourself in Chinese.',
    hintsVi: [
      'Hello! I have two years of work experience and really enjoy teamwork.',
      'My strength is learning quickly, and I am very interested in your products.',
      'May I ask what the main day-to-day responsibilities of this role are?',
    ],
  },
  pharmacy: {
    titleVi: 'Pharmacy & Symptoms',
    subtitleVi: 'Describe cold symptoms, sore throat, and ask about medicine dosage.',
    sceneDescriptionVi:
      'The weather turned chilly and you caught a mild fever and sore throat. You stop by a neighborhood pharmacy to describe symptoms and buy medicine.',
    aiRoleVi: 'Caring local pharmacist',
    userRoleVi: 'Customer with a cold buying medicine',
    userGoalVi: 'Describe symptoms, mention allergies/duration, and ask for dosage instructions.',
    missions: [
      'Describe at least two symptoms (fever, sore throat, cough, headache...)',
      'Mention when symptoms started or whether you have drug allergies',
      'Ask clearly about dosage (how many times a day, before or after meals)',
    ],
    keyVocabVi: ['catch a cold', 'sore throat', 'have a fever', 'take after meals'],
    grammarNotes: [
      {
        pattern: 'Body Part + 有点儿疼/不舒服',
        explanationVi: 'The core pattern for explaining aches or discomfort to a doctor or pharmacist.',
        exampleVi: 'I caught a cold — my throat is a bit sore and I have a slight cough.',
      },
      {
        pattern: '一天吃几次，一次吃几粒？',
        explanationVi: 'Essential dosage question (watch 一 sandhi: 一天 yì tiān, 一次 yí cì).',
        exampleVi: 'How many times a day should I take this medicine, before or after meals?',
      },
    ],
    openingVi: 'Hello! Where are you feeling unwell? What kind of medicine are you looking for?',
    hintsVi: [
      'Hello, I think I caught a cold — my throat is sore and I have a mild fever.',
      'It started last night, and I have no drug allergies.',
      'How many times a day should I take this — after meals?',
    ],
  },
  'taxi-chat': {
    titleVi: 'Taxi Ride & Small Talk',
    subtitleVi: 'Confirm destination, ask about traffic/AC, and chat with a Beijing cab driver.',
    sceneDescriptionVi:
      'You just hopped into a Beijing taxi/Didi heading to the airport. The driver is talkative and loves chatting with international visitors.',
    aiRoleVi: 'Chatty, friendly Beijing taxi driver',
    userRoleVi: 'Passenger heading to the airport',
    userGoalVi: 'Confirm destination, ask about traffic/ETA, and make a small request or chat.',
    missions: [
      'Confirm your destination and ask about traffic or travel time',
      'Make one polite in-car request (turn up AC, open window, or take a faster route)',
      'Chat warmly with the driver about your trip or local food',
    ],
    keyVocabVi: ['traffic jam', 'air conditioning', 'driver / master (polite)', 'catch a flight'],
    grammarNotes: [
      {
        pattern: '麻烦您 + Action (Would you mind...)',
        explanationVi: 'Super polite, warm way to ask a driver or service worker for a favor in China.',
        exampleVi: 'Driver, could you please turn up the air conditioning a bit? Thanks!',
      },
      {
        pattern: '现在... 会不会 + Event?',
        explanationVi: 'Asks about likelihood ("Will there be traffic?", "Will we make it in time?").',
        exampleVi: 'Will there be traffic heading to the airport now? About how long will it take?',
      },
    ],
    openingVi: 'Hello! Please fasten your seatbelt. We are heading to Capital Airport Terminal 3, right?',
    hintsVi: [
      'Yes, driver — is there traffic right now? About how long will it take?',
      'It is a bit warm in here; could you turn the AC up a little?',
      'It is my first time visiting Beijing — Peking duck is amazing!',
    ],
  },
};

const TONE_PAIRS_EN: Record<string, { vi: string; sandhiNoteVi?: string }> = {
  'tp-11': { vi: 'coffee' },
  'tp-12': { vi: 'China' },
  'tp-13': { vi: 'to begin / start' },
  'tp-14': { vi: 'happy / glad' },
  'tp-15': { vi: 'table / desk' },
  'tp-21': { vi: 'tomorrow' },
  'tp-22': { vi: 'to study / learn' },
  'tp-23': { vi: 'cow milk' },
  'tp-24': { vi: 'culture' },
  'tp-25': { vi: 'friend' },
  'tp-31': { vi: 'teacher' },
  'tp-32': { vi: 'to travel' },
  'tp-33': {
    vi: 'hello',
    sandhiNoteVi:
      'Double 3rd-tone sandhi: spoken aloud as 2nd + 3rd tone (ní hǎo), while the underlying dictionary tones are 3–3.',
  },
  'tp-34': { vi: 'to prepare' },
  'tp-35': { vi: 'to like' },
  'tp-41': { vi: 'bread' },
  'tp-42': { vi: 'question / problem' },
  'tp-43': { vi: 'computer' },
  'tp-44': { vi: 'practice (4–2)' },
  'tp-44b': { vi: 'goodbye' },
  'tp-45': { vi: 'thank you' },
};

const STORIES_EN: Record<
  string,
  {
    titleVi: string;
    topicTag: string;
    linesVi: string[];
    questions: { questionVi: string; optionsVi: string[]; explanationVi: string }[];
  }
> = {
  'story-hsk1-morning': {
    titleVi: 'Morning at the Café',
    topicTag: 'Daily Life • HSK 1',
    linesVi: [
      'Today is Saturday, and the weather is lovely.',
      'At nine in the morning, my friend and I went to a café near home.',
      'I ordered a cup of hot milk and a slice of bread.',
      'My friend likes drinking iced coffee without sugar.',
      'We chatted while practicing Mandarin and felt super happy.',
    ],
    questions: [
      {
        questionVi: 'What did the narrator order at the café?',
        optionsVi: [
          'Iced coffee without sugar',
          'A cup of hot milk and a slice of bread',
          'Bubble tea and beef noodles',
        ],
        explanationVi: 'Line 3 states: "我点了一杯热牛奶和一块面包" (hot milk and bread).',
      },
      {
        questionVi: 'When did they visit the café?',
        optionsVi: ['7 AM Sunday', '9 AM Saturday', '10 AM Friday'],
        explanationVi: 'Lines 1 & 2: "今天是星期六... 早上九点" (Saturday, 9 AM).',
      },
    ],
  },
  'story-hsk1-market': {
    titleVi: 'Buying Fruit at the Supermarket',
    topicTag: 'Shopping • HSK 1',
    linesVi: [
      'After getting off work in the afternoon, Mom went to the supermarket to buy fruit.',
      'The apples here are red and big, eight yuan per jin.',
      'Mom bought two jin of apples and one jin of watermelon.',
      'Because watermelon is very sweet, my little sister likes eating it best.',
      'After returning home, the whole family ate fruit and watched TV together.',
    ],
    questions: [
      {
        questionVi: 'Which fruit does the younger sister like most?',
        optionsVi: ['Apples (苹果)', 'Watermelon (西瓜)', 'Bananas (香蕉)'],
        explanationVi: 'Line 4: "妹妹最喜欢吃西瓜" (little sister likes watermelon best).',
      },
      {
        questionVi: 'How many jin of apples did Mom buy?',
        optionsVi: ['1 jin', '2 jin', '8 jin'],
        explanationVi: 'Line 3: "妈妈买了两斤苹果" (2 jin of apples; 8 yuan was the price).',
      },
    ],
  },
  'story-hsk2-beijing-trip': {
    titleVi: 'First Trip to Beijing',
    topicTag: 'Travel • HSK 2',
    linesVi: [
      'Last month, I flew to Beijing for a five-day trip.',
      'Although those few days were a bit chilly, the sky was blue and it did not rain.',
      'On day one, I took the subway to the Forbidden City and took lots of photos.',
      'In the evening, I ate Peking duck with my Chinese friend.',
      'The subway there is super convenient; next time I want to bring my family too.',
    ],
    questions: [
      {
        questionVi: 'Where did the narrator go on day one, and how did they get there?',
        optionsVi: [
          'By taxi to the Great Wall',
          'By subway to the Forbidden City',
          'By bus to a park',
        ],
        explanationVi: 'Line 3: "第一天，我坐地铁去了故宫".',
      },
      {
        questionVi: 'How was the weather in Beijing during the trip?',
        optionsVi: [
          'Very hot with heavy rain',
          'A bit chilly, blue sky, no rain',
          'Snowed for all five days',
        ],
        explanationVi: 'Line 2: "虽然那几天有点冷，但是天很蓝，没有下雨".',
      },
    ],
  },
  'story-hsk2-exercise': {
    titleVi: 'Morning Jogging Habit',
    topicTag: 'Health • HSK 2',
    linesVi: [
      'Before, I went to bed very late every night and often could not wake up in the morning.',
      'Later I felt more and more tired, so I decided to change my lifestyle habits.',
      'Now I get up at 6:30 every morning and jog in the park for thirty minutes.',
      'While jogging, I like wearing headphones to listen to Chinese podcasts.',
      'After keeping it up for two months, not only did my health improve, my listening improved a lot too.',
    ],
    questions: [
      {
        questionVi: 'What does the narrator enjoy doing while jogging?',
        optionsVi: [
          'Calling friends on the phone',
          'Wearing headphones to listen to Chinese podcasts',
          'Practicing writing Hanzi',
        ],
        explanationVi: 'Line 4: "跑步的时候，我喜欢戴着耳机听中文播客".',
      },
      {
        questionVi: 'What time do they wake up and how long do they jog?',
        optionsVi: ['6:30 AM, jog for 30 minutes', '7:00 AM, jog for 1 hour', '5:30 AM, jog for 15 minutes'],
        explanationVi: 'Line 3: "六点半起床，去公园跑三十分钟步".',
      },
    ],
  },
  'story-hsk3-learning-tones': {
    titleVi: 'Overcoming Tone Anxiety',
    topicTag: 'Learning • HSK 3',
    linesVi: [
      'When I first started learning Chinese, I felt the hardest part was not characters, but tones.',
      'Once I went to buy dumplings ("shuǐjiǎo") and accidentally said "sleep" ("shuìjiào") — even the waiter laughed.',
      'Ever since then, I spent ten minutes daily practicing tone combinations and shadowing aloud with audio.',
      'I also recorded my own voice and compared it sentence by sentence with native pronunciation.',
      'Gradually, I could not only hear my own mistakes, but speaking Chinese felt more and more natural.',
    ],
    questions: [
      {
        questionVi: 'Which word did the narrator mispronounce as "睡觉" (sleep)?',
        optionsVi: ['水果 (fruit)', '水饺 (dumplings)', '书包 (backpack)'],
        explanationVi: 'Line 2: "把‘水饺’说成了‘睡觉’" (3–3 shuǐjiǎo mispronounced as 4–4 shuìjiào).',
      },
      {
        questionVi: 'What daily routine did the narrator adopt?',
        optionsVi: [
          'Copying characters 100 times silently',
          '10 min of tone pairs, loud shadowing, and recording to compare',
          'Only reading silently in their head',
        ],
        explanationVi: 'Lines 3 & 4 highlight all three: tone pairs, shadowing, and voice comparison.',
      },
    ],
  },
  'story-hsk3-remote-work': {
    titleVi: 'Remote Work at a Quiet Teahouse',
    topicTag: 'Work • HSK 3',
    linesVi: [
      'This Wednesday I did not have to go into the office for meetings, so I brought my laptop to a quiet teahouse.',
      'The teahouse owner was super welcoming and recommended a pot of fragrant Oolong tea.',
      'In the morning I focused on finishing two reports and discussed a new project in Mandarin with colleagues in Shanghai.',
      'During lunch break, a light rain started outside while gentle music played inside.',
      'Switching to a comfortable environment actually boosted my productivity far above normal.',
    ],
    questions: [
      {
        questionVi: 'Which tea did the teahouse owner recommend?',
        optionsVi: ['Bubble milk tea', 'Oolong tea (乌龙茶)', 'Iced lemon tea'],
        explanationVi: 'Line 2: "给我推荐了一壶很香的乌龙茶".',
      },
      {
        questionVi: 'Where were the colleagues the narrator spoke with that morning?',
        optionsVi: ['Beijing', 'Shanghai', 'Shenzhen'],
        explanationVi: 'Line 3: "跟上海的同事讨论了新项目".',
      },
    ],
  },
};

export function localizeEdgeVoice(
  voice: { id: EdgeChineseVoice; label: string; description: string },
  lang: UiLanguage
) {
  if (lang === 'vi') return voice;
  const en = EDGE_VOICES_EN[voice.id];
  return en ? { id: voice.id, ...en } : voice;
}

export function localizeCategoryLabel(
  cat: { id: RoleplayCategory | 'all'; labelVi: string },
  lang: UiLanguage
): string {
  return lang === 'en' ? ROLEPLAY_CATEGORIES_EN[cat.id] ?? cat.labelVi : cat.labelVi;
}

export function getSurprisePrompts(
  defaultVi: { topic: string; level: RoleplayLevel; category: RoleplayCategory }[],
  lang: UiLanguage
) {
  return lang === 'en' ? SURPRISE_PROMPTS_EN : defaultVi;
}

export function localizeSentence(item: ShadowingSentence, lang: UiLanguage): ShadowingSentence {
  if (lang === 'vi' || item.isCustom) return item;
  const en = SHADOWING_EN[item.id];
  if (!en) return item;
  return {
    ...item,
    vi: en.vi,
    focusTag: en.focusTag,
    phoneticNoteVi: en.phoneticNoteVi,
  };
}

export function localizePersona(persona: CompanionPersona, lang: UiLanguage): CompanionPersona {
  if (lang === 'vi') return persona;
  const en = PERSONAS_EN[persona.id];
  if (!en) return persona;
  return {
    ...persona,
    nameVi: en.nameVi,
    taglineVi: en.taglineVi,
    openingMessage: {
      ...persona.openingMessage,
      vi: en.openingVi,
    },
    iceBreakers: persona.iceBreakers.map((ib, idx) => ({
      ...ib,
      vi: en.iceBreakersVi[idx] ?? ib.vi,
    })),
  };
}

export function localizeScenario(scenario: RoleplayScenario, lang: UiLanguage): RoleplayScenario {
  if (lang === 'vi' || scenario.isCustom) return scenario;
  const en = SCENARIOS_EN[scenario.id];
  if (!en) return scenario;
  return {
    ...scenario,
    titleVi: en.titleVi,
    subtitleVi: en.subtitleVi,
    sceneDescriptionVi: en.sceneDescriptionVi,
    aiRoleVi: en.aiRoleVi,
    userRoleVi: en.userRoleVi,
    userGoalVi: en.userGoalVi,
    missions: en.missions,
    keyVocab: scenario.keyVocab.map((v, i) => ({
      ...v,
      vi: en.keyVocabVi[i] ?? v.vi,
    })),
    grammarNotes: scenario.grammarNotes.map((g, i) => ({
      ...g,
      pattern: en.grammarNotes[i]?.pattern ?? g.pattern,
      explanationVi: en.grammarNotes[i]?.explanationVi ?? g.explanationVi,
      exampleVi: en.grammarNotes[i]?.exampleVi ?? g.exampleVi,
    })),
    openingMessage: {
      ...scenario.openingMessage,
      vi: en.openingVi,
    },
    starterHints: scenario.starterHints.map((h, i) => ({
      ...h,
      vi: en.hintsVi[i] ?? h.vi,
    })),
  };
}

export function localizeTonePair(drill: TonePairDrillItem, lang: UiLanguage): TonePairDrillItem {
  if (lang === 'vi') return drill;
  const en = TONE_PAIRS_EN[drill.id];
  if (!en) return drill;
  return {
    ...drill,
    vi: en.vi,
    sandhiNoteVi: en.sandhiNoteVi ?? drill.sandhiNoteVi,
  };
}

export function localizeStory(story: ListeningStory, lang: UiLanguage): ListeningStory {
  if (lang === 'vi' || story.isCustom) return story;
  const en = STORIES_EN[story.id];
  if (!en) return story;
  return {
    ...story,
    titleVi: en.titleVi,
    topicTag: en.topicTag,
    lines: story.lines.map((line, i) => ({
      ...line,
      vi: en.linesVi[i] ?? line.vi,
    })),
    questions: story.questions.map((q, i) => ({
      ...q,
      questionVi: en.questions[i]?.questionVi ?? q.questionVi,
      optionsVi: en.questions[i]?.optionsVi ?? q.optionsVi,
      explanationVi: en.questions[i]?.explanationVi ?? q.explanationVi,
    })),
  };
}
