import type { TargetLanguageCode } from './videoTranslator';

export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type SignLanguageCode = 'MSL' | 'ASL' | 'BSL' | 'JSL' | 'KSL';

export interface LanguageOption {
  code: TargetLanguageCode;
  labelEn: string;
  labelMn: string;
  nativeLabel: string;
  ttsLang: string;
  speechLang: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'mn', labelEn: 'Mongolian', labelMn: 'Монгол', nativeLabel: 'Монгол', ttsLang: 'mn-MN', speechLang: 'mn-MN' },
  { code: 'en', labelEn: 'English', labelMn: 'Англи', nativeLabel: 'English', ttsLang: 'en-US', speechLang: 'en-US' },
  { code: 'zh', labelEn: 'Chinese', labelMn: 'Хятад', nativeLabel: '中文', ttsLang: 'zh-CN', speechLang: 'zh-CN' },
  { code: 'ko', labelEn: 'Korean', labelMn: 'Солонгос', nativeLabel: '한국어', ttsLang: 'ko-KR', speechLang: 'ko-KR' },
  { code: 'ja', labelEn: 'Japanese', labelMn: 'Япон', nativeLabel: '日本語', ttsLang: 'ja-JP', speechLang: 'ja-JP' },
  { code: 'ru', labelEn: 'Russian', labelMn: 'Орос', nativeLabel: 'Русский', ttsLang: 'ru-RU', speechLang: 'ru-RU' },
  { code: 'de', labelEn: 'German', labelMn: 'Герман', nativeLabel: 'Deutsch', ttsLang: 'de-DE', speechLang: 'de-DE' },
  { code: 'fr', labelEn: 'French', labelMn: 'Франц', nativeLabel: 'Français', ttsLang: 'fr-FR', speechLang: 'fr-FR' },
  { code: 'es', labelEn: 'Spanish', labelMn: 'Испани', nativeLabel: 'Español', ttsLang: 'es-ES', speechLang: 'es-ES' },
];

export const CEFR_LEVELS: Array<{
  code: CefrLevel;
  labelMn: string;
  descMn: string;
}> = [
  { code: 'A1', labelMn: 'Анхан шат A1', descMn: 'Энгийн үг, өдөр тутмын мэндчилгээ' },
  { code: 'A2', labelMn: 'Анхан шат A2', descMn: 'Богино өгүүлбэр, энгийн харилцан яриа' },
  { code: 'B1', labelMn: 'Дунд шат B1', descMn: 'Ажил, аялал, сонирхлын сэдвүүд' },
  { code: 'B2', labelMn: 'Дунд шат B2', descMn: 'Чөлөөт яриа, видеоны үндсэн санаа' },
  { code: 'C1', labelMn: 'Ахисан шат C1', descMn: 'Нарийн тайлбар, мэргэжлийн хэллэг' },
  { code: 'C2', labelMn: 'Ахисан шат C2', descMn: 'Төрөлх хэлний түвшний бүрэн ойлголт' },
];

export const SIGN_LANGUAGE_OPTIONS: Array<{
  code: SignLanguageCode;
  labelMn: string;
  status: 'demo' | 'planned';
}> = [
  { code: 'MSL', labelMn: 'Монгол дохионы хэл (MSL)', status: 'demo' },
  { code: 'ASL', labelMn: 'Америк дохионы хэл (ASL)', status: 'planned' },
  { code: 'BSL', labelMn: 'Британи дохионы хэл (BSL)', status: 'planned' },
  { code: 'JSL', labelMn: 'Япон дохионы хэл (JSL)', status: 'planned' },
  { code: 'KSL', labelMn: 'Солонгос дохионы хэл (KSL)', status: 'planned' },
];

export interface UserLanguagePrefs {
  nativeLanguage: TargetLanguageCode;
  learningLanguages: TargetLanguageCode[];
  cefrLevel: CefrLevel;
  signLanguage: SignLanguageCode;
  dailyGoalMinutes: number;
  dailyGoalWords: number;
}

export const DEFAULT_LANGUAGE_PREFS: UserLanguagePrefs = {
  nativeLanguage: 'mn',
  learningLanguages: ['en'],
  cefrLevel: 'A2',
  signLanguage: 'MSL',
  dailyGoalMinutes: 15,
  dailyGoalWords: 5,
};

export interface WordToken {
  raw: string;
  clean: string;
  isClickable: boolean;
}

export interface WordBreakdownItem {
  word: string;
  meaning: string;
  pronunciation?: string;
}

export interface WordExplanation {
  word: string;
  meaning: string;
  pronunciation: string;
  partOfSpeech: string;
  sentenceOriginal: string;
  sentenceTranslation: string;
  wordBreakdown: WordBreakdownItem[];
  grammarNote: string;
  dailyExample: string;
  dailyExampleTranslation: string;
  level: CefrLevel;
  source: 'ai' | 'demo';
}

export interface SavedVocabWord {
  id: string;
  word: string;
  meaning: string;
  pronunciation: string;
  sourceLanguage: string;
  targetLanguage: TargetLanguageCode;
  exampleSentence: string;
  exampleTranslation: string;
  grammarNote: string;
  videoTitle?: string;
  mastery: 'new' | 'practicing' | 'mastered';
  savedAtIso: string;
}

export interface SavedSentence {
  id: string;
  original: string;
  translation: string;
  language: string;
  videoTitle?: string;
  grammarNote?: string;
  savedAtIso: string;
}

export interface WatchedVideoEntry {
  id: string;
  title: string;
  platform: string;
  sourceUrl: string;
  watchedAtIso: string;
  minutesSpent: number;
  isDemo: boolean;
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAtIso: string;
  isDemo?: boolean;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LearningStats {
  totalWords: number;
  masteredWords: number;
  totalSentences: number;
  totalWatchedVideos: number;
  studyMinutesToday: number;
  wordsSavedToday: number;
  goalWordsPct: number;
  goalMinutesPct: number;
}

export function getLanguageOption(code: string): LanguageOption {
  return (
    SUPPORTED_LANGUAGES.find((l) => l.code === code) ?? SUPPORTED_LANGUAGES[0]
  );
}

/** Splits a subtitle line into clickable word tokens while preserving whitespace and punctuation. */
export function tokenizeSubtitleWords(sentence: string): WordToken[] {
  if (!sentence) return [];
  const parts = sentence.split(/(\s+)/);
  return parts.map((raw) => {
    const clean = raw
      .replace(/^[^\p{L}\p{N}'-]+|[^\p{L}\p{N}'-]+$/gu, '')
      .trim();
    return {
      raw,
      clean,
      isClickable: clean.length > 0 && /[\p{L}]/u.test(clean),
    };
  });
}

const DEMO_WORD_GLOSSARY: Record<
  string,
  { meaning: string; pronunciation: string; pos: string; example: string; exampleMn: string; grammar: string }
> = {
  hello: {
    meaning: 'Сайн байна уу / Сайн уу',
    pronunciation: '/həˈloʊ/ (хэ-лоу)',
    pos: 'Мэндчилгээ',
    example: 'Hello! It is nice to meet you today.',
    exampleMn: 'Сайн байна уу! Өнөөдөр тантай уулзах сайхан байна.',
    grammar: 'Өдөр тутмын ярианд болон албан ёсны харилцаанд аль алинд нь хэрэглэнэ.',
  },
  how: {
    meaning: 'Яаж / Хэр',
    pronunciation: '/haʊ/ (хау)',
    pos: 'Асуух үг',
    example: 'How do you say this in English?',
    exampleMn: 'Үүнийг англиар юу гэж хэлдэг вэ?',
    grammar: 'Байдал, арга зам асуухад өгүүлбэрийн эхэнд орно.',
  },
  are: {
    meaning: 'Байна (олон тоо / you-тэй)',
    pronunciation: '/ɑːr/ (ар)',
    pos: 'Холбоос үйл үг',
    example: 'You are learning very quickly.',
    exampleMn: 'Чи маш хурдан сурч байна.',
    grammar: '"Be" үйл үгийн you / we / they эзэн биеийн одоо цагийн хэлбэр.',
  },
  you: {
    meaning: 'Чи / Та',
    pronunciation: '/juː/ (юү)',
    pos: 'Төлөөний үг',
    example: 'Can you speak a little slower?',
    exampleMn: 'Та арай удаан ярьж чадах уу?',
    grammar: 'Нэг ба олон хүн, мөн хүндэтгэлтэй харилцаанд ижил хэрэглэнэ.',
  },
  doing: {
    meaning: 'Хийж байгаа',
    pronunciation: '/ˈduːɪŋ/ (дү-ин)',
    pos: 'Үйл үг (-ing)',
    example: 'What are you doing this weekend?',
    exampleMn: 'Чи энэ амралтын өдрөөр юу хийх вэ?',
    grammar: '"How are you doing?" нь "Юу байна / Бие нь сайн уу?" гэсэн найрсаг хэллэг.',
  },
  nice: {
    meaning: 'Сайхан / Таатай',
    pronunciation: '/naɪs/ (найс)',
    pos: 'Тэмдэг нэр',
    example: 'That is a very nice idea.',
    exampleMn: 'Энэ маш сайхан санаа байна.',
    grammar: '"Nice to meet you" — танилцах үед хэрэглэх хамгийн түгээмэл хэллэг.',
  },
  meet: {
    meaning: 'Уулзах / Танилцах',
    pronunciation: '/miːt/ (мит)',
    pos: 'Үйл үг',
    example: 'Let us meet at the cafe at noon.',
    exampleMn: 'Үд дунд кафед уулзацгаая.',
    grammar: 'Уулзах эсвэл анх удаа танилцах утгыг хоёуланг нь илэрхийлнэ.',
  },
  thank: {
    meaning: 'Талархах / Баярлалаа',
    pronunciation: '/θæŋk/ (тэнк)',
    pos: 'Үйл үг',
    example: 'Thank you for your help.',
    exampleMn: 'Тусалсанд тань баярлалаа.',
    grammar: '"Thank you very much" нь илүү хүндэтгэлтэй, тод талархал.',
  },
  please: {
    meaning: 'Гуйж байна / Тэгнэ үү',
    pronunciation: '/pliːz/ (плийз)',
    pos: 'Эелдэг үг',
    example: 'Please repeat that sentence.',
    exampleMn: 'Тэр өгүүлбэрийг давтаж хэлнэ үү.',
    grammar: 'Өгүүлбэрийн эхэнд эсвэл төгсгөлд орж хүсэлтийг эелдэг болгоно.',
  },
  help: {
    meaning: 'Туслах / Тусламж',
    pronunciation: '/hɛlp/ (хэлп)',
    pos: 'Үйл үг / Нэр үг',
    example: 'Can you help me understand this?',
    exampleMn: 'Үүнийг ойлгоход надад тусалж чадах уу?',
    grammar: '"Can you help me?" нь шууд, ойлгомжтой тусламж хүсэх загвар.',
  },
  morning: {
    meaning: 'Өглөө',
    pronunciation: '/ˈmɔːrnɪŋ/ (мор-нинг)',
    pos: 'Нэр үг',
    example: 'Good morning! Did you sleep well?',
    exampleMn: 'Өглөөний мэнд! Сайхан унтаж амарсан уу?',
    grammar: 'Үдээс өмнө мэндлэхэд "Good morning" гэж хэрэглэнэ.',
  },
  accessible: {
    meaning: 'Хүртээмжтэй',
    pronunciation: '/əkˈsɛsəbl/ (эк-сэс-э-бл)',
    pos: 'Тэмдэг нэр',
    example: 'Clear captions make videos accessible to everyone.',
    exampleMn: 'Тод хадмал нь видеог хүн бүрт хүртээмжтэй болгодог.',
    grammar: '"accessible to + хүн/бүлэг" хэлбэрээр ихэвчлэн хэрэглэгдэнэ.',
  },
  captions: {
    meaning: 'Хадмал орчуулга',
    pronunciation: '/ˈkæpʃənz/ (кэп-шнз)',
    pos: 'Нэр үг (олон тоо)',
    example: 'Please turn on the bilingual captions.',
    exampleMn: 'Хос хэлний хадмалыг асаана уу.',
    grammar: 'Яриа болон дууг текстээр харуулдаг дэлгэцийн бичвэр.',
  },
};

export function buildDemoWordExplanation(params: {
  word: string;
  sentenceOriginal: string;
  sentenceTranslation: string;
  level: CefrLevel;
}): WordExplanation {
  const key = params.word.toLowerCase().replace(/[^\p{L}]/gu, '');
  const entry = DEMO_WORD_GLOSSARY[key];
  const tokens = tokenizeSubtitleWords(params.sentenceOriginal)
    .filter((t) => t.isClickable)
    .slice(0, 8);

  const wordBreakdown: WordBreakdownItem[] = tokens.map((t) => {
    const found = DEMO_WORD_GLOSSARY[t.clean.toLowerCase()];
    return {
      word: t.clean,
      meaning: found ? found.meaning.split('/')[0].trim() : 'Түлхүүр үг',
      pronunciation: found?.pronunciation,
    };
  });

  return {
    word: params.word,
    meaning: entry?.meaning ?? 'AI тайлбар түр ачаалагдаагүй байна (DEMO)',
    pronunciation: entry?.pronunciation ?? 'Дуудлага сонсох товчийг дарна уу',
    partOfSpeech: entry?.pos ?? 'Үг',
    sentenceOriginal: params.sentenceOriginal,
    sentenceTranslation: params.sentenceTranslation,
    wordBreakdown,
    grammarNote:
      entry?.grammar ??
      `${params.level} түвшин: Энэ өгүүлбэрийн эх болон орчуулгыг харьцуулан утгыг ойлгоорой.`,
    dailyExample: entry?.example ?? params.sentenceOriginal,
    dailyExampleTranslation: entry?.exampleMn ?? params.sentenceTranslation,
    level: params.level,
    source: 'demo',
  };
}

export function buildQuizFromVocab(
  words: SavedVocabWord[],
  maxQuestions: number = 5
): QuizQuestion[] {
  const pool =
    words.length >= 2
      ? words
      : [
          {
            id: 'demo_q1',
            word: 'Hello',
            meaning: 'Сайн байна уу',
            pronunciation: 'хэ-лоу',
            sourceLanguage: 'en',
            targetLanguage: 'mn' as TargetLanguageCode,
            exampleSentence: 'Hello! How are you?',
            exampleTranslation: 'Сайн байна уу?',
            grammarNote: 'Мэндчилгээний үндсэн хэллэг.',
            mastery: 'new' as const,
            savedAtIso: '',
          },
          {
            id: 'demo_q2',
            word: 'Thank you',
            meaning: 'Баярлалаа',
            pronunciation: 'тэнк юү',
            sourceLanguage: 'en',
            targetLanguage: 'mn' as TargetLanguageCode,
            exampleSentence: 'Thank you very much.',
            exampleTranslation: 'Маш их баярлалаа.',
            grammarNote: 'Талархал илэрхийлэх хэллэг.',
            mastery: 'new' as const,
            savedAtIso: '',
          },
          {
            id: 'demo_q3',
            word: 'Please',
            meaning: 'Гуйж байна',
            pronunciation: 'плийз',
            sourceLanguage: 'en',
            targetLanguage: 'mn' as TargetLanguageCode,
            exampleSentence: 'Can you help me, please?',
            exampleTranslation: 'Надад туслаач, гуйж байна?',
            grammarNote: 'Эелдэг хүсэлт.',
            mastery: 'new' as const,
            savedAtIso: '',
          },
          {
            id: 'demo_q4',
            word: 'Accessible',
            meaning: 'Хүртээмжтэй',
            pronunciation: 'эк-сэс-э-бл',
            sourceLanguage: 'en',
            targetLanguage: 'mn' as TargetLanguageCode,
            exampleSentence: 'Accessible captions help everyone.',
            exampleTranslation: 'Хүртээмжтэй хадмал хүн бүрт тустай.',
            grammarNote: 'Тэмдэг нэр.',
            mastery: 'new' as const,
            savedAtIso: '',
          },
        ];

  const fallbackMeanings = [
    'Сайн байна уу',
    'Баярлалаа',
    'Гуйж байна',
    'Хүртээмжтэй',
    'Уулзах',
    'Туслах',
  ];

  return pool.slice(0, maxQuestions).map((item, idx) => {
    const distractors = Array.from(
      new Set([
        ...pool.filter((w) => w.id !== item.id).map((w) => w.meaning),
        ...fallbackMeanings,
      ])
    )
      .filter((m) => m !== item.meaning)
      .slice(0, 3);

    const options = [item.meaning, ...distractors];
    // Deterministic rotation so options aren't always index 0
    const shift = idx % options.length;
    const rotated = [...options.slice(shift), ...options.slice(0, shift)];
    const correctIndex = rotated.indexOf(item.meaning);

    return {
      id: `quiz_${item.id}`,
      prompt: `“${item.word}” гэдэг үгийн утга аль нь вэ?`,
      options: rotated,
      correctIndex,
      explanation: `${item.word} (${item.pronunciation}) = ${item.meaning}. Жишээ: “${item.exampleSentence}”`,
    };
  });
}

export function calculateLearningStats(params: {
  vocabWords: SavedVocabWord[];
  sentences: SavedSentence[];
  watchedVideos: WatchedVideoEntry[];
  prefs: UserLanguagePrefs;
  todayIsoDate?: string;
}): LearningStats {
  const today = (params.todayIsoDate ?? new Date().toISOString()).slice(0, 10);
  const wordsSavedToday = params.vocabWords.filter((w) =>
    w.savedAtIso.startsWith(today)
  ).length;
  const studyMinutesToday = params.watchedVideos
    .filter((v) => v.watchedAtIso.startsWith(today))
    .reduce((acc, v) => acc + Math.max(0, v.minutesSpent), 0);

  const masteredWords = params.vocabWords.filter(
    (w) => w.mastery === 'mastered'
  ).length;

  return {
    totalWords: params.vocabWords.length,
    masteredWords,
    totalSentences: params.sentences.length,
    totalWatchedVideos: params.watchedVideos.length,
    studyMinutesToday: Math.round(studyMinutesToday),
    wordsSavedToday,
    goalWordsPct: Math.min(
      100,
      Math.round((wordsSavedToday / Math.max(1, params.prefs.dailyGoalWords)) * 100)
    ),
    goalMinutesPct: Math.min(
      100,
      Math.round((studyMinutesToday / Math.max(1, params.prefs.dailyGoalMinutes)) * 100)
    ),
  };
}
