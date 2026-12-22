import { BILINGUAL_PHRASES, BilingualPhrase } from '../data/signLibrary';

export type TextScale = 'normal' | 'large' | 'xlarge';
export type ContrastMode = 'standard' | 'high';
export type CaptionLanguage = 'mn-MN' | 'en-US';

export interface ChatMessage {
  id: string;
  sender: 'me' | 'partner';
  text: string;
  englishTranslation?: string;
  matchedPhraseId: string | null;
  source: 'text' | 'speech' | 'quick';
  createdAtIso: string;
}

export interface CaptionEntry {
  id: string;
  text: string;
  language: CaptionLanguage;
  speakerLabel: string;
  createdAtIso: string;
}

export interface QuickReplyPhrase {
  id: string;
  mongolian: string;
  english: string;
  matchedPhraseId: string | null;
}

export const QUICK_COMMUNICATION_PHRASES: QuickReplyPhrase[] = [
  {
    id: 'q_hello',
    mongolian: 'Сайн байна уу? Та сайн байна уу?',
    english: 'Hello! How are you?',
    matchedPhraseId: 'hello_how_are_you',
  },
  {
    id: 'q_thanks',
    mongolian: 'Маш их баярлалаа.',
    english: 'Thank you very much.',
    matchedPhraseId: 'thank_you',
  },
  {
    id: 'q_help',
    mongolian: 'Надад туслаач, гуйж байна?',
    english: 'Can you help me, please?',
    matchedPhraseId: 'please_help',
  },
  {
    id: 'q_slower',
    mongolian: 'Уучлаарай, дахин удаан хэлээч.',
    english: 'Sorry, please say that again more slowly.',
    matchedPhraseId: null,
  },
  {
    id: 'q_type',
    mongolian: 'Боломжтой бол бичиж өгнө үү.',
    english: 'Could you please write it down?',
    matchedPhraseId: null,
  },
  {
    id: 'q_meet',
    mongolian: 'Тантай танилцсандаа таатай байна.',
    english: 'Nice to meet you.',
    matchedPhraseId: 'nice_to_meet_you',
  },
];

const PHRASE_KEYWORDS: Array<{ id: string; terms: string[] }> = [
  {
    id: 'good_morning',
    terms: ['өглөөний мэнд', 'good morning', 'өглөө'],
  },
  {
    id: 'thank_you',
    terms: ['баярлалаа', 'гялайлаа', 'талархлаа', 'thank you', 'thanks'],
  },
  {
    id: 'nice_to_meet_you',
    terms: ['танилцсандаа', 'nice to meet you', 'pleased to meet'],
  },
  {
    id: 'please_help',
    terms: ['туслаач', 'тусламж', 'help me', 'can you help', 'please help'],
  },
  {
    id: 'hello_how_are_you',
    terms: ['сайн байна уу', 'сайн уу', 'мэнд үү', 'hello', 'how are you', 'hi!'],
  },
];

/**
 * Matches free text strictly to one of the curated sign phrases when the core
 * meaning clearly overlaps. Returns null when uncertain so the app never plays
 * an unrelated gesture.
 */
export function matchPhraseFromText(
  rawText: string,
  phrases: BilingualPhrase[] = BILINGUAL_PHRASES
): BilingualPhrase | null {
  const normalized = rawText.trim().toLowerCase();
  if (!normalized) return null;

  // Exact match on Mongolian or English text first
  const exact = phrases.find(
    (p) =>
      p.mongolian.toLowerCase() === normalized ||
      p.english.toLowerCase() === normalized ||
      p.shortLabelMn.toLowerCase() === normalized
  );
  if (exact) return exact;

  // Keep keyword matching conservative for short single-intent messages
  if (normalized.length > 90) {
    return null;
  }

  for (const rule of PHRASE_KEYWORDS) {
    if (rule.terms.some((term) => normalized.includes(term))) {
      return phrases.find((p) => p.id === rule.id) ?? null;
    }
  }

  return null;
}

export function createChatMessage(input: {
  sender: 'me' | 'partner';
  text: string;
  source?: 'text' | 'speech' | 'quick';
  englishTranslation?: string;
  matchedPhraseId?: string | null;
  nowIso?: string;
}): ChatMessage | null {
  const cleaned = input.text.trim();
  if (!cleaned) return null;

  const autoMatch =
    input.matchedPhraseId !== undefined
      ? input.matchedPhraseId
      : matchPhraseFromText(cleaned)?.id ?? null;

  return {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    sender: input.sender,
    text: cleaned.slice(0, 1200),
    englishTranslation: input.englishTranslation?.trim() || undefined,
    matchedPhraseId: autoMatch,
    source: input.source ?? 'text',
    createdAtIso: input.nowIso ?? new Date().toISOString(),
  };
}

export function formatTimeHm(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getTextScaleFontSize(scale: TextScale): string {
  if (scale === 'xlarge') return '18.5px';
  if (scale === 'large') return '17px';
  return '16px';
}

export const MAX_MEDIA_UPLOAD_BYTES = 12 * 1024 * 1024;

export function validateMediaFile(file: {
  type: string;
  size: number;
  name: string;
}): { ok: true } | { ok: false; error: string } {
  const mime = file.type.split(';')[0].trim().toLowerCase();
  const isAudioOrVideo =
    mime.startsWith('audio/') ||
    mime.startsWith('video/') ||
    /\.(mp3|wav|m4a|webm|ogg|mp4|mov|aac|flac)$/i.test(file.name);

  if (!isAudioOrVideo) {
    return {
      ok: false,
      error: 'Зөвхөн дуу эсвэл видео файл (MP3, WAV, M4A, WebM, MP4, MOV) сонгоно уу.',
    };
  }

  if (file.size === 0) {
    return {
      ok: false,
      error: 'Сонгосон файл хоосон байна.',
    };
  }

  if (file.size > MAX_MEDIA_UPLOAD_BYTES) {
    return {
      ok: false,
      error: 'Файлын хэмжээ 12 МБ-аас бага байх шаардлагатай.',
    };
  }

  return { ok: true };
}
