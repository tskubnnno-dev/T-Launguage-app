import {
  AvatarId,
  BILINGUAL_PHRASES,
  createWidgetSyncPayload,
  WidgetLanguageMode,
  WidgetSyncPayload,
} from '../data/signLibrary';
import { SurveyAnswers } from '../data/surveyData';
import { ChatMessage, ContrastMode, TextScale } from './communication';
import {
  CefrLevel,
  DEFAULT_LANGUAGE_PREFS,
  SavedSentence,
  SavedVocabWord,
  SignLanguageCode,
  TutorMessage,
  UserLanguagePrefs,
  WatchedVideoEntry,
} from './languageLearning';
import { SavedVideoTranslation, TargetLanguageCode } from './videoTranslator';

export const STORAGE_KEYS = {
  selectedAvatar: 'tlanguage.selectedAvatar',
  activePhraseId: 'tlanguage.activePhraseId',
  onboardingComplete: 'tlanguage.onboardingComplete',
  widgetPayload: 'tlanguage.widgetSyncPayload',
  displayName: 'tlanguage.displayName',
  widgetLanguageMode: 'tlanguage.widgetLanguageMode',
  dailyReminderEnabled: 'tlanguage.dailyReminderEnabled',
  textScale: 'tlanguage.textScale',
  contrastMode: 'tlanguage.contrastMode',
  messages: 'tlanguage.messages',
  savedVideos: 'tlanguage.savedVideos',
  preferredTargetLanguage: 'tlanguage.preferredTargetLanguage',
  surveyAnswers: 'tlanguage.surveyAnswers',
  surveyCompletedAt: 'tlanguage.surveyCompletedAt',
  // T LANGUAGE 2.0 keys
  languagePrefs: 'tlanguage.v2.languagePrefs',
  savedVocab: 'tlanguage.v2.savedVocab',
  savedSentences: 'tlanguage.v2.savedSentences',
  watchedVideos: 'tlanguage.v2.watchedVideos',
  tutorMessages: 'tlanguage.v2.tutorMessages',
} as const;

export interface PersistedAppState {
  selectedAvatar: AvatarId | null;
  activePhraseId: string;
  onboardingComplete: boolean;
  displayName: string;
  widgetLanguageMode: WidgetLanguageMode;
  dailyReminderEnabled: boolean;
  textScale: TextScale;
  contrastMode: ContrastMode;
  messages: ChatMessage[];
  savedVideos: SavedVideoTranslation[];
  preferredTargetLanguage: TargetLanguageCode;
  surveyAnswers: SurveyAnswers;
  surveyCompletedAt: string | null;
  widgetPayload: WidgetSyncPayload;
  // T LANGUAGE 2.0
  languagePrefs: UserLanguagePrefs;
  savedVocab: SavedVocabWord[];
  savedSentences: SavedSentence[];
  watchedVideos: WatchedVideoEntry[];
  tutorMessages: TutorMessage[];
}

const VALID_LANG_CODES = new Set<TargetLanguageCode>([
  'mn', 'en', 'zh', 'ko', 'ja', 'ru', 'de', 'fr', 'es',
]);
const VALID_CEFR = new Set<CefrLevel>(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
const VALID_SIGN = new Set<SignLanguageCode>(['MSL', 'ASL', 'BSL', 'JSL', 'KSL']);

function safeLoadArray<T>(key: string, maxItems: number = 100): T[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed.slice(0, maxItems) as T[]) : [];
  } catch {
    return [];
  }
}

function loadLanguagePrefs(): UserLanguagePrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.languagePrefs);
    if (!raw) return DEFAULT_LANGUAGE_PREFS;
    const p = JSON.parse(raw) as Partial<UserLanguagePrefs>;
    const nativeLanguage: TargetLanguageCode =
      p.nativeLanguage && VALID_LANG_CODES.has(p.nativeLanguage)
        ? p.nativeLanguage
        : DEFAULT_LANGUAGE_PREFS.nativeLanguage;
    const learningLanguages = Array.isArray(p.learningLanguages)
      ? p.learningLanguages.filter((c): c is TargetLanguageCode =>
          VALID_LANG_CODES.has(c)
        )
      : DEFAULT_LANGUAGE_PREFS.learningLanguages;
    const cefrLevel: CefrLevel =
      p.cefrLevel && VALID_CEFR.has(p.cefrLevel)
        ? p.cefrLevel
        : DEFAULT_LANGUAGE_PREFS.cefrLevel;
    const signLanguage: SignLanguageCode =
      p.signLanguage && VALID_SIGN.has(p.signLanguage)
        ? p.signLanguage
        : DEFAULT_LANGUAGE_PREFS.signLanguage;
    return {
      nativeLanguage,
      learningLanguages:
        learningLanguages.length > 0 ? learningLanguages : ['en'],
      cefrLevel,
      signLanguage,
      dailyGoalMinutes:
        typeof p.dailyGoalMinutes === 'number' && p.dailyGoalMinutes >= 5
          ? Math.min(180, p.dailyGoalMinutes)
          : 15,
      dailyGoalWords:
        typeof p.dailyGoalWords === 'number' && p.dailyGoalWords >= 1
          ? Math.min(100, p.dailyGoalWords)
          : 5,
    };
  } catch {
    return DEFAULT_LANGUAGE_PREFS;
  }
}

function loadSurveyAnswers(): SurveyAnswers {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.surveyAnswers);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as SurveyAnswers) : {};
  } catch {
    return {};
  }
}

export function loadPersistedState(): PersistedAppState {
  try {
    const rawAvatar = window.localStorage.getItem(STORAGE_KEYS.selectedAvatar);
    const selectedAvatar: AvatarId | null =
      rawAvatar === 'male' || rawAvatar === 'female' ? rawAvatar : null;

    const rawPhrase = window.localStorage.getItem(STORAGE_KEYS.activePhraseId);
    const validPhrase = BILINGUAL_PHRASES.some((p) => p.id === rawPhrase)
      ? rawPhrase!
      : BILINGUAL_PHRASES[0].id;

    const onboardingComplete =
      window.localStorage.getItem(STORAGE_KEYS.onboardingComplete) === 'true' &&
      selectedAvatar !== null;

    const displayName = (window.localStorage.getItem(STORAGE_KEYS.displayName) ?? '').slice(0, 40);

    const rawLang = window.localStorage.getItem(STORAGE_KEYS.widgetLanguageMode);
    const widgetLanguageMode: WidgetLanguageMode =
      rawLang === 'mn' || rawLang === 'en' || rawLang === 'bilingual'
        ? rawLang
        : 'bilingual';

    const dailyReminderEnabled =
      window.localStorage.getItem(STORAGE_KEYS.dailyReminderEnabled) === 'true';

    const rawScale = window.localStorage.getItem(STORAGE_KEYS.textScale);
    const textScale: TextScale =
      rawScale === 'large' || rawScale === 'xlarge' || rawScale === 'normal'
        ? rawScale
        : 'normal';

    const rawContrast = window.localStorage.getItem(STORAGE_KEYS.contrastMode);
    const contrastMode: ContrastMode = rawContrast === 'high' ? 'high' : 'standard';

    const rawTarget = window.localStorage.getItem(
      STORAGE_KEYS.preferredTargetLanguage
    ) as TargetLanguageCode | null;
    const preferredTargetLanguage: TargetLanguageCode =
      rawTarget && VALID_LANG_CODES.has(rawTarget) ? rawTarget : 'mn';

    const surveyCompletedAt = window.localStorage.getItem(STORAGE_KEYS.surveyCompletedAt);

    return {
      selectedAvatar,
      activePhraseId: validPhrase,
      onboardingComplete,
      displayName,
      widgetLanguageMode,
      dailyReminderEnabled,
      textScale,
      contrastMode,
      messages: safeLoadArray<ChatMessage>(STORAGE_KEYS.messages, 100),
      savedVideos: safeLoadArray<SavedVideoTranslation>(STORAGE_KEYS.savedVideos, 40),
      preferredTargetLanguage,
      surveyAnswers: loadSurveyAnswers(),
      surveyCompletedAt,
      widgetPayload: createWidgetSyncPayload(selectedAvatar ?? 'male', validPhrase),
      languagePrefs: loadLanguagePrefs(),
      savedVocab: safeLoadArray<SavedVocabWord>(STORAGE_KEYS.savedVocab, 200),
      savedSentences: safeLoadArray<SavedSentence>(STORAGE_KEYS.savedSentences, 120),
      watchedVideos: safeLoadArray<WatchedVideoEntry>(STORAGE_KEYS.watchedVideos, 60),
      tutorMessages: safeLoadArray<TutorMessage>(STORAGE_KEYS.tutorMessages, 80),
    };
  } catch {
    return {
      selectedAvatar: null,
      activePhraseId: BILINGUAL_PHRASES[0].id,
      onboardingComplete: false,
      displayName: '',
      widgetLanguageMode: 'bilingual',
      dailyReminderEnabled: false,
      textScale: 'normal',
      contrastMode: 'standard',
      messages: [],
      savedVideos: [],
      preferredTargetLanguage: 'mn',
      surveyAnswers: {},
      surveyCompletedAt: null,
      widgetPayload: createWidgetSyncPayload('male', BILINGUAL_PHRASES[0].id),
      languagePrefs: DEFAULT_LANGUAGE_PREFS,
      savedVocab: [],
      savedSentences: [],
      watchedVideos: [],
      tutorMessages: [],
    };
  }
}

export function saveAvatarSelection(avatar: AvatarId, phraseId: string): WidgetSyncPayload {
  const payload = createWidgetSyncPayload(avatar, phraseId);
  try {
    window.localStorage.setItem(STORAGE_KEYS.selectedAvatar, avatar);
    window.localStorage.setItem(STORAGE_KEYS.activePhraseId, payload.activePhraseId);
    window.localStorage.setItem(STORAGE_KEYS.onboardingComplete, 'true');
    window.localStorage.setItem(STORAGE_KEYS.widgetPayload, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
  return payload;
}

export function saveActivePhrase(avatar: AvatarId, phraseId: string): WidgetSyncPayload {
  const payload = createWidgetSyncPayload(avatar, phraseId);
  try {
    window.localStorage.setItem(STORAGE_KEYS.activePhraseId, payload.activePhraseId);
    window.localStorage.setItem(STORAGE_KEYS.widgetPayload, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
  return payload;
}

export function saveUserPreferences(prefs: {
  displayName?: string;
  widgetLanguageMode?: WidgetLanguageMode;
  dailyReminderEnabled?: boolean;
  textScale?: TextScale;
  contrastMode?: ContrastMode;
  preferredTargetLanguage?: TargetLanguageCode;
}): void {
  try {
    if (typeof prefs.displayName === 'string') {
      window.localStorage.setItem(STORAGE_KEYS.displayName, prefs.displayName.trim().slice(0, 40));
    }
    if (prefs.widgetLanguageMode) {
      window.localStorage.setItem(STORAGE_KEYS.widgetLanguageMode, prefs.widgetLanguageMode);
    }
    if (typeof prefs.dailyReminderEnabled === 'boolean') {
      window.localStorage.setItem(STORAGE_KEYS.dailyReminderEnabled, String(prefs.dailyReminderEnabled));
    }
    if (prefs.textScale) {
      window.localStorage.setItem(STORAGE_KEYS.textScale, prefs.textScale);
    }
    if (prefs.contrastMode) {
      window.localStorage.setItem(STORAGE_KEYS.contrastMode, prefs.contrastMode);
    }
    if (prefs.preferredTargetLanguage) {
      window.localStorage.setItem(STORAGE_KEYS.preferredTargetLanguage, prefs.preferredTargetLanguage);
    }
  } catch {
    // ignore storage errors
  }
}

export function saveLanguagePrefs(prefs: UserLanguagePrefs): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.languagePrefs, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function saveVocabList(words: SavedVocabWord[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.savedVocab, JSON.stringify(words.slice(0, 200)));
  } catch {
    // ignore
  }
}

export function saveSentencesList(sentences: SavedSentence[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.savedSentences, JSON.stringify(sentences.slice(0, 120)));
  } catch {
    // ignore
  }
}

export function saveWatchedVideos(entries: WatchedVideoEntry[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.watchedVideos, JSON.stringify(entries.slice(0, 60)));
  } catch {
    // ignore
  }
}

export function saveTutorMessages(messages: TutorMessage[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.tutorMessages, JSON.stringify(messages.slice(-80)));
  } catch {
    // ignore
  }
}

export function saveMessages(messages: ChatMessage[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.messages, JSON.stringify(messages.slice(-100)));
  } catch {
    // ignore
  }
}

export function saveVideoLibrary(videos: SavedVideoTranslation[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.savedVideos, JSON.stringify(videos.slice(0, 40)));
  } catch {
    // ignore
  }
}

export function saveSurveyData(answers: SurveyAnswers, completedAt: string | null): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.surveyAnswers, JSON.stringify(answers));
    if (completedAt) {
      window.localStorage.setItem(STORAGE_KEYS.surveyCompletedAt, completedAt);
    } else {
      window.localStorage.removeItem(STORAGE_KEYS.surveyCompletedAt);
    }
  } catch {
    // ignore
  }
}

export function resetAllLocalData(): void {
  try {
    Object.values(STORAGE_KEYS).forEach((key) => {
      window.localStorage.removeItem(key);
    });
  } catch {
    // ignore
  }
}
