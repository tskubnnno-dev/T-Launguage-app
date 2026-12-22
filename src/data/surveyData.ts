export type SurveyQuestionType = 'single' | 'multi' | 'text';

export interface SurveyQuestion {
  id: string;
  number: number;
  section: string;
  prompt: string;
  type: SurveyQuestionType;
  options?: string[];
  placeholder?: string;
}

export type SurveyAnswers = Record<string, string | string[]>;

export const SURVEY_SECTIONS = [
  'I. Таны тухай',
  'II. Сошиал платформын хэрэглээ',
  'III. Харилцааны асуудал',
  'IV. T Language-ийн шинэ боломж',
  'V. Хамгийн чухал асуултууд',
] as const;

export const SURVEY_QUESTIONS: SurveyQuestion[] = [
  {
    id: 'q1',
    number: 1,
    section: 'I. Таны тухай',
    prompt: 'Та аль бүлэгт хамаарах вэ?',
    type: 'single',
    options: [
      'Сонсголгүй',
      'Сонсголын бэрхшээлтэй',
      'Хэл ярианы бэрхшээлтэй',
      'Сонсгол болон хэл ярианы бэрхшээлтэй',
      'Дохионы хэл суралцагч',
      'Сонсгол хэвийн, дохионы хэл сонирхдог',
      'Бусад',
    ],
  },
  {
    id: 'q2',
    number: 2,
    section: 'I. Таны тухай',
    prompt: 'Та аль улсад амьдардаг вэ?',
    type: 'single',
    options: ['Монгол', 'АНУ', 'Их Британи', 'Япон', 'БНСУ', 'Бусад'],
  },
  {
    id: 'q3',
    number: 3,
    section: 'I. Таны тухай',
    prompt: 'Та ямар хэлээр харилцдаг вэ?',
    type: 'multi',
    options: ['Монгол хэл', 'Англи хэл', 'Япон хэл', 'Солонгос хэл', 'Бусад'],
  },
  {
    id: 'q4',
    number: 4,
    section: 'I. Таны тухай',
    prompt: 'Та ямар дохионы хэл мэддэг вэ?',
    type: 'multi',
    options: [
      'Монгол дохионы хэл',
      'ASL',
      'BSL',
      'JSL',
      'KSL',
      'Бусад',
      'Дохионы хэл мэдэхгүй',
    ],
  },
  {
    id: 'q5',
    number: 5,
    section: 'II. Сошиал платформын хэрэглээ',
    prompt: 'Та ямар платформуудыг ашигладаг вэ?',
    type: 'multi',
    options: [
      'Facebook',
      'Instagram',
      'Threads',
      'TikTok',
      'YouTube',
      'Snapchat',
      'Бусад',
    ],
  },
  {
    id: 'q6',
    number: 6,
    section: 'II. Сошиал платформын хэрэглээ',
    prompt: 'Та өдөрт дунджаар хэдэн цаг сошиал платформ ашигладаг вэ?',
    type: 'single',
    options: ['1 цагаас бага', '1–3 цаг', '3–5 цаг', '5 цагаас дээш'],
  },
  {
    id: 'q7',
    number: 7,
    section: 'II. Сошиал платформын хэрэглээ',
    prompt: 'Видео үзэх үед танд ойлгоход хүндрэл гардаг уу?',
    type: 'single',
    options: ['Маш их', 'Заримдаа', 'Ховор', 'Огт гардаггүй'],
  },
  {
    id: 'q8',
    number: 8,
    section: 'II. Сошиал платформын хэрэглээ',
    prompt: 'Ямар төрлийн контентыг ойлгоход хамгийн их хүндрэлтэй байдаг вэ?',
    type: 'multi',
    options: [
      'Яриатай видео',
      'Шууд дамжуулалт (Live)',
      'Подкаст',
      'Гадаад хэл дээрх видео',
      'Богино хэмжээний видео',
      'Видео дуудлага',
      'Бусад',
    ],
  },
  {
    id: 'q9',
    number: 9,
    section: 'II. Сошиал платформын хэрэглээ',
    prompt: 'Автомат хадмал танд хангалттай тусалдаг уу?',
    type: 'single',
    options: ['Тийм', 'Заримдаа', 'Үгүй', 'Би хадмал ашигладаггүй'],
  },
  {
    id: 'q10',
    number: 10,
    section: 'II. Сошиал платформын хэрэглээ',
    prompt: 'Та өөрийн дохионы хэлээр сошиал контент үзэх боломж хэр их байдаг гэж боддог вэ?',
    type: 'single',
    options: ['Хангалттай', 'Дунд зэрэг', 'Маш ховор', 'Огт байдаггүй'],
  },
  {
    id: 'q11',
    number: 11,
    section: 'III. Харилцааны асуудал',
    prompt: 'Сонсголтой хүнтэй цахимаар харилцахад танд хүндрэл гардаг уу?',
    type: 'single',
    options: ['Тийм', 'Заримдаа', 'Үгүй'],
  },
  {
    id: 'q12',
    number: 12,
    section: 'III. Харилцааны асуудал',
    prompt: 'Видео дуудлага хийх үед ямар асуудал тулгардаг вэ?',
    type: 'multi',
    options: [
      'Нөгөө хүний яриаг ойлгохгүй байх',
      'Дохионы хэл мэдэхгүй хүнтэй харилцах',
      'Орчуулгын хэрэгсэл байхгүй',
      'Хадмал байхгүй',
      'Ямар нэг асуудалгүй',
    ],
  },
  {
    id: 'q13',
    number: 13,
    section: 'III. Харилцааны асуудал',
    prompt: 'Та өөрийн бодол, мэдрэмжээ сошиал платформд илэрхийлэхэд хэр амар байдаг вэ?',
    type: 'single',
    options: ['Маш амар', 'Боломжийн', 'Хүндрэлтэй', 'Маш хүндрэлтэй'],
  },
  {
    id: 'q14',
    number: 14,
    section: 'IV. T Language-ийн шинэ боломж',
    prompt: 'Дараах боломжуудаас танд хамгийн хэрэгтэй нь аль вэ?',
    type: 'multi',
    options: [
      'Дохионы хэлээр видео нийтлэх',
      'Автомат хадмал',
      'AI дохионы хэлний орчуулга',
      'Дэлхийн бусад улсын дохионы хэл сурах',
      'Дохионы хэлээр видео дуудлага хийх',
      'AI 3D багшаар хэл сурах',
      'Олон улсын хүмүүстэй харилцах',
      'Бүгд',
    ],
  },
  {
    id: 'q15',
    number: 15,
    section: 'IV. T Language-ийн шинэ боломж',
    prompt:
      'Нэг апп дотор Facebook, Instagram, Threads, TikTok, YouTube-тэй төстэй олон төрлийн нийгмийн сүлжээний боломж байвал ашиглах уу?',
    type: 'single',
    options: ['Тийм', 'Магадгүй', 'Үгүй'],
  },
  {
    id: 'q16',
    number: 16,
    section: 'IV. T Language-ийн шинэ боломж',
    prompt: 'Та өөрийн улсаас өөр улсын дохионы хэлийг сурах хүсэлтэй юу?',
    type: 'single',
    options: ['Тийм', 'Үгүй', 'Магадгүй'],
  },
  {
    id: 'q17',
    number: 17,
    section: 'IV. T Language-ийн шинэ боломж',
    prompt: 'Та ямар улсын дохионы хэл сурахыг хүсдэг вэ?',
    type: 'multi',
    options: ['АНУ', 'Их Британи', 'Япон', 'Солонгос', 'Франц', 'Бусад'],
  },
  {
    id: 'q18',
    number: 18,
    section: 'IV. T Language-ийн шинэ боломж',
    prompt:
      'Видео үзэхдээ өөрийн сонгосон хэлээр хадмал болон дохионы орчуулга авах боломжтой байвал танд хэрэгтэй юу?',
    type: 'single',
    options: ['Маш хэрэгтэй', 'Хэрэгтэй', 'Тийм ч хэрэггүй', 'Хэрэггүй'],
  },
  {
    id: 'q19',
    number: 19,
    section: 'V. Хамгийн чухал асуултууд',
    prompt:
      'Одоогийн Facebook, Instagram, TikTok, YouTube зэрэг платформууд таны хэрэгцээг хэр хангаж байна вэ?',
    type: 'single',
    options: [
      'Бүрэн хангаж байна',
      'Зарим талаар хангаж байна',
      'Хангалтгүй',
      'Огт хангаж чадахгүй байна',
    ],
  },
  {
    id: 'q20',
    number: 20,
    section: 'V. Хамгийн чухал асуултууд',
    prompt: 'Таны хувьд өнөөгийн сошиал платформуудын хамгийн том асуудал юу вэ?',
    type: 'text',
    placeholder: 'Санал, туршлагаа энд бичнэ үү…',
  },
  {
    id: 'q21',
    number: 21,
    section: 'V. Хамгийн чухал асуултууд',
    prompt: 'Хэрэв та T Language-д нэг шинэ боломж нэмэх эрхтэй байсан бол юу нэмэх вэ?',
    type: 'text',
    placeholder: 'Хүсэж буй боломжоо бичнэ үү…',
  },
  {
    id: 'q22',
    number: 22,
    section: 'V. Хамгийн чухал асуултууд',
    prompt: 'Та T Language-ийн туршилтын хэрэглэгч болох сонирхолтой юу?',
    type: 'single',
    options: ['Тийм', 'Үгүй', 'Дараа шийднэ'],
  },
];

export function countAnsweredSurveyQuestions(answers: SurveyAnswers): number {
  let count = 0;
  for (const q of SURVEY_QUESTIONS) {
    const val = answers[q.id];
    if (Array.isArray(val) && val.length > 0) count++;
    else if (typeof val === 'string' && val.trim().length > 0) count++;
  }
  return count;
}
