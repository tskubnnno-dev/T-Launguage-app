import { matchPhraseFromText } from './communication';

export type VideoPlatform =
  | 'youtube'
  | 'facebook'
  | 'instagram'
  | 'tiktok'
  | 'twitch'
  | 'vimeo'
  | 'uploaded'
  | 'unsupported';

export type PlatformSupportStatus =
  | 'embed'
  | 'restricted'
  | 'upload'
  | 'unsupported';

export type TargetLanguageCode =
  | 'mn'
  | 'en'
  | 'zh'
  | 'ko'
  | 'ja'
  | 'ru'
  | 'de'
  | 'fr'
  | 'es';

export type VoiceGender = 'female' | 'male';

export type AudioSourceMode = 'original' | 'translated';

export type SubtitleSize = 'sm' | 'md' | 'lg';
export type SubtitleColor = 'white' | 'gold' | 'mint';
export type SubtitlePosition = 'bottom' | 'top';
export type SubtitleDisplayMode = 'translated' | 'bilingual' | 'original';

export type AvatarOverlaySize = 'sm' | 'md' | 'lg';
export type AvatarOverlayPosition = 'side' | 'bottom-right' | 'bottom-left';

export interface SubtitleSegment {
  id: string;
  startSec: number;
  endSec: number;
  originalText: string;
  translatedText: string;
  matchedPhraseId: string | null;
}

export interface ParsedVideoSource {
  platform: VideoPlatform;
  supportStatus: PlatformSupportStatus;
  originalUrl: string;
  embedUrl: string | null;
  videoId: string | null;
  supportsOfficialEmbed: boolean;
  restrictionNote: string;
}

export interface SavedVideoTranslation {
  id: string;
  title: string;
  platform: VideoPlatform;
  category?: 'trending' | 'recommended' | 'learning' | 'community';
  levelTag?: string;
  sourceUrl: string;
  embedUrl: string | null;
  detectedLanguage: string;
  targetLanguage: TargetLanguageCode;
  durationSec: number;
  segments: SubtitleSegment[];
  isDemo: boolean;
  createdAtIso: string;
}

export interface TargetLanguageOption {
  code: TargetLanguageCode;
  label: string;
  nativeLabel: string;
  ttsLang: string;
}

export const TARGET_LANGUAGES: TargetLanguageOption[] = [
  { code: 'mn', label: 'Mongolian', nativeLabel: 'Монгол', ttsLang: 'mn-MN' },
  { code: 'en', label: 'English', nativeLabel: 'English', ttsLang: 'en-US' },
  { code: 'zh', label: 'Chinese', nativeLabel: '中文', ttsLang: 'zh-CN' },
  { code: 'ko', label: 'Korean', nativeLabel: '한국어', ttsLang: 'ko-KR' },
  { code: 'ja', label: 'Japanese', nativeLabel: '日本語', ttsLang: 'ja-JP' },
  { code: 'ru', label: 'Russian', nativeLabel: 'Русский', ttsLang: 'ru-RU' },
  { code: 'de', label: 'German', nativeLabel: 'Deutsch', ttsLang: 'de-DE' },
  { code: 'fr', label: 'French', nativeLabel: 'Français', ttsLang: 'fr-FR' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español', ttsLang: 'es-ES' },
];

export const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5] as const;

export function getTargetLanguageOption(code: TargetLanguageCode): TargetLanguageOption {
  return TARGET_LANGUAGES.find((l) => l.code === code) ?? TARGET_LANGUAGES[0];
}

export function extractYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      const v = parsed.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = parsed.pathname.split('/').filter(Boolean);
      const markerIdx = parts.findIndex((p) => p === 'shorts' || p === 'embed' || p === 'live');
      if (markerIdx >= 0 && parts[markerIdx + 1]) {
        const candidate = parts[markerIdx + 1];
        return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function extractVimeoId(url: string): string | null {
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const parts = parsed.pathname.split('/').filter(Boolean);
      const candidate = parts.find((p) => /^\d{6,12}$/.test(p));
      return candidate ?? null;
    }
  } catch {
    return null;
  }
  return null;
}

export function parseVideoSource(rawUrl: string): ParsedVideoSource {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      platform: 'unsupported',
      supportStatus: 'unsupported',
      originalUrl: '',
      embedUrl: null,
      videoId: null,
      supportsOfficialEmbed: false,
      restrictionNote:
        'YouTube, Facebook, Instagram, TikTok, Twitch эсвэл Vimeo линк оруулна уу.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
  } catch {
    return {
      platform: 'unsupported',
      supportStatus: 'unsupported',
      originalUrl: trimmed,
      embedUrl: null,
      videoId: null,
      supportsOfficialEmbed: false,
      restrictionNote: 'Линкийн формат буруу байна. Хаягаа шалгаад дахин оролдоно уу.',
    };
  }

  const host = parsed.hostname.replace(/^www\./, '').replace(/^m\./, '').toLowerCase();
  const normalizedUrl = parsed.toString();

  if (host === 'youtube.com' || host === 'youtu.be' || host === 'music.youtube.com') {
    const id = extractYouTubeId(normalizedUrl);
    if (id) {
      return {
        platform: 'youtube',
        supportStatus: 'embed',
        originalUrl: normalizedUrl,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?enablejsapi=1&rel=0`,
        videoId: id,
        supportsOfficialEmbed: true,
        restrictionNote:
          'YouTube-ийн албан ёсны embed player ашиглаж байна. Зохиогчийн эрх, API бодлогын дагуу аудио урсгал шууд татахгүй; хадмал/текст хуулж эсвэл өөрийн файл оруулж орчуулаарай.',
      };
    }
  }

  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = extractVimeoId(normalizedUrl);
    if (id) {
      return {
        platform: 'vimeo',
        supportStatus: 'embed',
        originalUrl: normalizedUrl,
        embedUrl: `https://player.vimeo.com/video/${id}`,
        videoId: id,
        supportsOfficialEmbed: true,
        restrictionNote:
          'Vimeo албан ёсны embed player холбогдлоо. Хадмал орчуулахын тулд өөрийн зөвшөөрөгдсөн текст эсвэл видео файлаа ашиглана уу.',
      };
    }
  }

  if (host === 'facebook.com' || host === 'fb.watch' || host === 'web.facebook.com') {
    return {
      platform: 'facebook',
      supportStatus: 'embed',
      originalUrl: normalizedUrl,
      embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(normalizedUrl)}&show_text=false`,
      videoId: null,
      supportsOfficialEmbed: true,
      restrictionNote:
        'Нийтийн Facebook бичлэг албан ёсны plugin-аар тоглогдоно. Хувийн болон DRM бичлэгт шууд хандах боломжгүй; файл оруулж эсвэл текст хуулж орчуулаарай.',
    };
  }

  if (host === 'twitch.tv' || host === 'clips.twitch.tv') {
    return {
      platform: 'twitch',
      supportStatus: 'restricted',
      originalUrl: normalizedUrl,
      embedUrl: null,
      videoId: null,
      supportsOfficialEmbed: false,
      restrictionNote:
        'Twitch embed нь домэйн parent тохиргоо болон шууд дамжуулалтын API зөвшөөрөл шаарддаг. Одоогоор шууд аудио татахыг дэмжихгүй тул бичлэгийн хадмал/текстээ доор оруулж орчуулаарай.',
    };
  }

  if (host === 'instagram.com') {
    return {
      platform: 'instagram',
      supportStatus: 'restricted',
      originalUrl: normalizedUrl,
      embedUrl: null,
      videoId: null,
      supportsOfficialEmbed: false,
      restrictionNote:
        'Instagram нь гуравдагч апп дотор шууд аудио татах, нэвтрээгүй embed тоглуулахыг хязгаарладаг. Өөрийн бичлэгээ оруулах эсвэл хадмалын текстээ хуулж орчуулаарай.',
    };
  }

  if (host === 'tiktok.com' || host === 'vm.tiktok.com') {
    return {
      platform: 'tiktok',
      supportStatus: 'restricted',
      originalUrl: normalizedUrl,
      embedUrl: null,
      videoId: null,
      supportsOfficialEmbed: false,
      restrictionNote:
        'TikTok нь гаднын апп руу аудио шууд дамжуулахыг хязгаарладаг. Зөвшөөрөгдсөн файлаа оруулах эсвэл хадмал/текстээ доор хуулж AI орчуулга үүсгээрэй.',
    };
  }

  return {
    platform: 'unsupported',
    supportStatus: 'unsupported',
    originalUrl: normalizedUrl,
    embedUrl: null,
    videoId: null,
    supportsOfficialEmbed: false,
    restrictionNote:
      'Дэмжигдсэн платформууд: YouTube, Vimeo, Facebook, Instagram, TikTok, Twitch. Мөн дурын MP4/WebM/MOV файлаа шууд оруулах боломжтой.',
  };
}

export function formatTimestamp(seconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function findActiveSubtitleSegment(
  segments: SubtitleSegment[],
  currentTimeSec: number
): SubtitleSegment | null {
  if (!segments.length) return null;
  for (const seg of segments) {
    if (currentTimeSec >= seg.startSec && currentTimeSec < seg.endSec) {
      return seg;
    }
  }
  return null;
}

export function buildTimedSegmentsFromTranscript(
  transcript: string,
  durationSec: number = 30
): SubtitleSegment[] {
  const cleaned = transcript.trim();
  if (!cleaned) return [];

  const sentences = cleaned
    .split(/(?<=[.!?。！？])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const list = sentences.length > 0 ? sentences : [cleaned];
  const total = Math.max(list.length * 4, Math.min(600, Math.round(durationSec) || list.length * 4));
  const step = total / list.length;

  return list.map((line, index) => {
    const startSec = Number((index * step).toFixed(1));
    const endSec = Number(((index + 1) * step).toFixed(1));
    return {
      id: `seg_${index + 1}`,
      startSec,
      endSec,
      originalText: line,
      translatedText: '',
      matchedPhraseId: matchPhraseFromText(line)?.id ?? null,
    };
  });
}

export function buildShareLink(videoUrl: string, origin: string): string {
  const cleanOrigin = origin.replace(/\/$/, '');
  return `${cleanOrigin}/?share_url=${encodeURIComponent(videoUrl.trim())}`;
}

export function getPlatformLabel(platform: VideoPlatform): string {
  switch (platform) {
    case 'youtube':
      return 'YouTube';
    case 'facebook':
      return 'Facebook';
    case 'instagram':
      return 'Instagram';
    case 'tiktok':
      return 'TikTok';
    case 'twitch':
      return 'Twitch';
    case 'vimeo':
      return 'Vimeo';
    case 'uploaded':
      return 'Файл';
    default:
      return 'Линк';
  }
}

export function getPlatformStatusLabelMn(status: PlatformSupportStatus): string {
  switch (status) {
    case 'embed':
      return 'Албан ёсны Embed';
    case 'restricted':
      return 'API хязгаарлалттай';
    case 'upload':
      return 'Хэрэглэгчийн файл';
    default:
      return 'Шалгах шаардлагатай';
  }
}

export const PLATFORM_CAPABILITY_MATRIX: Array<{
  platform: VideoPlatform;
  name: string;
  statusMn: string;
  embedSupported: boolean;
}> = [
  { platform: 'youtube', name: 'YouTube', statusMn: 'Албан ёсны Embed + Текст/Файл', embedSupported: true },
  { platform: 'vimeo', name: 'Vimeo', statusMn: 'Албан ёсны Embed + Текст/Файл', embedSupported: true },
  { platform: 'facebook', name: 'Facebook', statusMn: 'Нийтийн видео Plugin', embedSupported: true },
  { platform: 'tiktok', name: 'TikTok', statusMn: 'Хязгаарлалттай (Текст/Файл)', embedSupported: false },
  { platform: 'instagram', name: 'Instagram', statusMn: 'Хязгаарлалттай (Текст/Файл)', embedSupported: false },
  { platform: 'twitch', name: 'Twitch', statusMn: 'Зөвшөөрөл шаардлагатай (Текст)', embedSupported: false },
];

export const DEMO_VIDEO_SAMPLES: SavedVideoTranslation[] = [
  {
    id: 'demo_greeting_lesson',
    title: 'Everyday Greetings & Support (DEMO)',
    platform: 'youtube',
    category: 'learning',
    levelTag: 'A1–A2',
    sourceUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    embedUrl: null,
    detectedLanguage: 'en',
    targetLanguage: 'mn',
    durationSec: 20,
    isDemo: true,
    createdAtIso: '2026-12-21T08:00:00.000Z',
    segments: [
      {
        id: 'dseg_1',
        startSec: 0,
        endSec: 4,
        originalText: 'Hello! How are you?',
        translatedText: 'Сайн байна уу? Та сайн байна уу?',
        matchedPhraseId: 'hello_how_are_you',
      },
      {
        id: 'dseg_2',
        startSec: 4,
        endSec: 8,
        originalText: 'Nice to meet you.',
        translatedText: 'Тантай танилцсандаа таатай байна.',
        matchedPhraseId: 'nice_to_meet_you',
      },
      {
        id: 'dseg_3',
        startSec: 8,
        endSec: 12,
        originalText: 'Today we are sharing accessible captions for everyone.',
        translatedText: 'Өнөөдөр бид хүн бүрт хүртээмжтэй хадмал орчуулгыг танилцуулж байна.',
        matchedPhraseId: null,
      },
      {
        id: 'dseg_4',
        startSec: 12,
        endSec: 16,
        originalText: 'Can you help me, please?',
        translatedText: 'Надад туслаач, гуйж байна?',
        matchedPhraseId: 'please_help',
      },
      {
        id: 'dseg_5',
        startSec: 16,
        endSec: 20,
        originalText: 'Thank you very much.',
        translatedText: 'Маш их баярлалаа.',
        matchedPhraseId: 'thank_you',
      },
    ],
  },
  {
    id: 'demo_morning_update',
    title: 'Morning Community Check-in (DEMO)',
    platform: 'instagram',
    category: 'trending',
    levelTag: 'A2–B1',
    sourceUrl: 'https://www.instagram.com/',
    embedUrl: null,
    detectedLanguage: 'en',
    targetLanguage: 'mn',
    durationSec: 16,
    isDemo: true,
    createdAtIso: '2026-12-21T09:15:00.000Z',
    segments: [
      {
        id: 'mseg_1',
        startSec: 0,
        endSec: 4,
        originalText: 'Good morning! Have a bright day.',
        translatedText: 'Өглөөний мэнд! Өдрийг сайхан өнгөрүүлээрэй.',
        matchedPhraseId: 'good_morning',
      },
      {
        id: 'mseg_2',
        startSec: 4,
        endSec: 8,
        originalText: 'Clear captions make short social videos much easier to follow.',
        translatedText: 'Тод хадмал нь богино бичлэгийг ойлгоход илүү хялбар болгодог.',
        matchedPhraseId: null,
      },
      {
        id: 'mseg_3',
        startSec: 8,
        endSec: 12,
        originalText: 'Choose your preferred language and playback speed anytime.',
        translatedText: 'Өөрийн хүссэн хэл болон тоглуулах хурдаа хүссэн үедээ сонгоорой.',
        matchedPhraseId: null,
      },
      {
        id: 'mseg_4',
        startSec: 12,
        endSec: 16,
        originalText: 'Thank you very much.',
        translatedText: 'Маш их баярлалаа.',
        matchedPhraseId: 'thank_you',
      },
    ],
  },
  {
    id: 'demo_daily_cafe',
    title: 'Real-World Cafe Conversation (DEMO)',
    platform: 'vimeo',
    category: 'recommended',
    levelTag: 'B1',
    sourceUrl: 'https://vimeo.com/76979871',
    embedUrl: null,
    detectedLanguage: 'en',
    targetLanguage: 'mn',
    durationSec: 16,
    isDemo: true,
    createdAtIso: '2026-12-21T10:30:00.000Z',
    segments: [
      {
        id: 'cseg_1',
        startSec: 0,
        endSec: 4,
        originalText: 'How are you doing today?',
        translatedText: 'Өнөөдөр чи сайн уу? Юу байна?',
        matchedPhraseId: 'hello_how_are_you',
      },
      {
        id: 'cseg_2',
        startSec: 4,
        endSec: 8,
        originalText: 'Could you please explain that word again?',
        translatedText: 'Тэр үгийг дахин тайлбарлаж өгч болох уу?',
        matchedPhraseId: null,
      },
      {
        id: 'cseg_3',
        startSec: 8,
        endSec: 12,
        originalText: 'Tap any subtitle word to learn pronunciation and grammar.',
        translatedText: 'Хадмалын дурын үг дээр дарж дуудлага болон дүрэм сураарай.',
        matchedPhraseId: null,
      },
      {
        id: 'cseg_4',
        startSec: 12,
        endSec: 16,
        originalText: 'Thank you very much.',
        translatedText: 'Маш их баярлалаа.',
        matchedPhraseId: 'thank_you',
      },
    ],
  },
  {
    id: 'demo_korean_daily',
    title: 'Seoul Street Food & Phrases (DEMO)',
    platform: 'tiktok',
    category: 'trending',
    levelTag: 'A1',
    sourceUrl: 'https://www.tiktok.com/',
    embedUrl: null,
    detectedLanguage: 'ko',
    targetLanguage: 'mn',
    durationSec: 16,
    isDemo: true,
    createdAtIso: '2026-12-21T11:00:00.000Z',
    segments: [
      {
        id: 'kseg_1',
        startSec: 0,
        endSec: 4,
        originalText: '안녕하세요! 만나서 반갑습니다.',
        translatedText: 'Сайн байна уу! Тантай уулзсандаа таатай байна.',
        matchedPhraseId: 'hello_how_are_you',
      },
      {
        id: 'kseg_2',
        startSec: 4,
        endSec: 8,
        originalText: '이거 하나 주세요.',
        translatedText: 'Үүнээс нэгийг өгнө үү.',
        matchedPhraseId: null,
      },
      {
        id: 'kseg_3',
        startSec: 8,
        endSec: 12,
        originalText: '정말 맛있어요!',
        translatedText: 'Үнэхээр амттай байна!',
        matchedPhraseId: null,
      },
      {
        id: 'kseg_4',
        startSec: 12,
        endSec: 16,
        originalText: '감사합니다!',
        translatedText: 'Баярлалаа!',
        matchedPhraseId: 'thank_you',
      },
    ],
  },
  {
    id: 'demo_japanese_travel',
    title: 'Tokyo Morning Walk & Greetings (DEMO)',
    platform: 'youtube',
    category: 'recommended',
    levelTag: 'A1–A2',
    sourceUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    embedUrl: null,
    detectedLanguage: 'ja',
    targetLanguage: 'mn',
    durationSec: 16,
    isDemo: true,
    createdAtIso: '2026-12-21T11:45:00.000Z',
    segments: [
      {
        id: 'jseg_1',
        startSec: 0,
        endSec: 4,
        originalText: 'おはようございます！',
        translatedText: 'Өглөөний мэнд!',
        matchedPhraseId: 'good_morning',
      },
      {
        id: 'jseg_2',
        startSec: 4,
        endSec: 8,
        originalText: 'すみません、駅はどこですか？',
        translatedText: 'Уучлаарай, өртөө хаана байдаг вэ?',
        matchedPhraseId: 'please_help',
      },
      {
        id: 'jseg_3',
        startSec: 8,
        endSec: 12,
        originalText: 'ゆっくり話してください。',
        translatedText: 'Удаан ярьж өгнө үү.',
        matchedPhraseId: null,
      },
      {
        id: 'jseg_4',
        startSec: 12,
        endSec: 16,
        originalText: 'ありがとうございます。',
        translatedText: 'Баярлалаа.',
        matchedPhraseId: 'thank_you',
      },
    ],
  },
  {
    id: 'demo_spanish_story',
    title: 'Weekend Coffee in Madrid (DEMO)',
    platform: 'facebook',
    category: 'community',
    levelTag: 'A2',
    sourceUrl: 'https://www.facebook.com/',
    embedUrl: null,
    detectedLanguage: 'es',
    targetLanguage: 'mn',
    durationSec: 16,
    isDemo: true,
    createdAtIso: '2026-12-21T12:15:00.000Z',
    segments: [
      {
        id: 'sseg_1',
        startSec: 0,
        endSec: 4,
        originalText: 'Hola! ¿Cómo estás hoy?',
        translatedText: 'Сайн уу! Өнөөдөр чи сайн байна уу?',
        matchedPhraseId: 'hello_how_are_you',
      },
      {
        id: 'sseg_2',
        startSec: 4,
        endSec: 8,
        originalText: 'Un café con leche, por favor.',
        translatedText: 'Сүүтэй кофе нэг ширхэг өгнө үү.',
        matchedPhraseId: null,
      },
      {
        id: 'sseg_3',
        startSec: 8,
        endSec: 12,
        originalText: '¿Puedes ayudarme con esta palabra?',
        translatedText: 'Энэ үгээр надад тусалж чадах уу?',
        matchedPhraseId: 'please_help',
      },
      {
        id: 'sseg_4',
        startSec: 12,
        endSec: 16,
        originalText: 'Muchas gracias.',
        translatedText: 'Маш их баярлалаа.',
        matchedPhraseId: 'thank_you',
      },
    ],
  },
];
