import React, { useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Clock,
  Film,
  Loader2,
  Play,
  Trash2,
  Volume2,
} from 'lucide-react';
import { AvatarId } from '../data/signLibrary';
import {
  playBase64Audio,
  speakWithBrowserVoice,
  synthesizeSpeech,
} from '../utils/aiClient';
import {
  getLanguageOption,
  LearningStats,
  SavedSentence,
  SavedVocabWord,
  UserLanguagePrefs,
  WatchedVideoEntry,
} from '../utils/languageLearning';
import {
  formatTimestamp,
  getPlatformLabel,
  SavedVideoTranslation,
  TARGET_LANGUAGES,
  TargetLanguageCode,
} from '../utils/videoTranslator';
import { AppHeader, NavDestination } from './AppHeader';

interface MyLearningScreenProps {
  avatarId: AvatarId;
  languagePrefs: UserLanguagePrefs;
  stats: LearningStats;
  savedVocab: SavedVocabWord[];
  savedSentences: SavedSentence[];
  watchedVideos: WatchedVideoEntry[];
  savedVideos: SavedVideoTranslation[];
  onCycleWordMastery: (id: string) => void;
  onDeleteWord: (id: string) => void;
  onDeleteSentence: (id: string) => void;
  onOpenSavedVideo: (video: SavedVideoTranslation) => void;
  onDeleteSavedVideo: (id: string) => void;
  onOpenUrlInTranslator: (url: string) => void;
  onNavigate: (dest: NavDestination) => void;
}

const MASTERY_META: Record<
  SavedVocabWord['mastery'],
  { label: string; cls: string }
> = {
  new: {
    label: 'Шинэ',
    cls: 'bg-[var(--tl-gold-soft)] border-[var(--tl-gold-border)] text-[var(--tl-gold-text)]',
  },
  practicing: {
    label: 'Давтаж буй',
    cls: 'bg-[#eef4fb] border-[#b7cde7] text-[#1f4d82]',
  },
  mastered: {
    label: 'Эзэмшсэн',
    cls: 'bg-[#eaf6ee] border-[#9fd3b3] text-[#145534]',
  },
};

export const MyLearningScreen: React.FC<MyLearningScreenProps> = ({
  avatarId,
  languagePrefs,
  stats,
  savedVocab,
  savedSentences,
  watchedVideos,
  savedVideos,
  onCycleWordMastery,
  onDeleteWord,
  onDeleteSentence,
  onOpenSavedVideo,
  onDeleteSavedVideo,
  onOpenUrlInTranslator,
  onNavigate,
}) => {
  const [filter, setFilter] = useState<'all' | SavedVocabWord['mastery']>('all');
  const [playingWordId, setPlayingWordId] = useState<string | null>(null);

  const visibleWords =
    filter === 'all' ? savedVocab : savedVocab.filter((w) => w.mastery === filter);

  const handlePlayWord = async (item: SavedVocabWord) => {
    setPlayingWordId(item.id);
    try {
      const lang: TargetLanguageCode = TARGET_LANGUAGES.some(
        (l) => l.code === item.sourceLanguage
      )
        ? (item.sourceLanguage as TargetLanguageCode)
        : 'en';
      const res = await synthesizeSpeech({
        text: item.word,
        gender: avatarId,
        language: lang,
      });
      await playBase64Audio(res.audioBase64, res.mimeType, 1);
    } catch {
      const opt = getLanguageOption(item.sourceLanguage);
      speakWithBrowserVoice(item.word, opt.ttsLang, 1);
    } finally {
      setPlayingWordId(null);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[var(--tl-canvas)] text-[var(--tl-text-primary)] pb-24 md:pb-12">
      <AppHeader active="learning" selectedAvatar={avatarId} onNavigate={onNavigate} />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-8">
        {/* Title */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[var(--tl-gold-text)] mb-1">
              My Learning · {languagePrefs.cefrLevel}
            </p>
            <h1 className="font-display text-3xl font-bold text-[var(--tl-primary)]">
              Миний үгийн сан ба ахиц
            </h1>
            <p className="mt-1 text-sm text-[var(--tl-text-muted)]">
              Видео үзэх явцад хадгалсан үг, өгүүлбэр болон үзсэн түүх энд төвлөрнө.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('translate')}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--tl-primary)] hover:bg-[var(--tl-primary-hover)] text-white text-sm font-semibold whitespace-nowrap self-start sm:self-auto"
          >
            Видеоноос үг нэмэх
          </button>
        </div>

        {/* Daily Goals & Stats */}
        <section className="rounded-3xl bg-gradient-to-br from-[#164631] to-[#0c2a1d] text-white p-6 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <p className="text-[11px] text-white/70">Нийт үг</p>
              <p className="font-display text-2xl font-bold tabular-nums mt-0.5">
                {stats.totalWords}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-white/70">Эзэмшсэн</p>
              <p className="font-display text-2xl font-bold text-[#ebd392] tabular-nums mt-0.5">
                {stats.masteredWords}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-white/70">Өгүүлбэр</p>
              <p className="font-display text-2xl font-bold tabular-nums mt-0.5">
                {stats.totalSentences}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-white/70">Үзсэн видео</p>
              <p className="font-display text-2xl font-bold text-[#ebd392] tabular-nums mt-0.5">
                {stats.totalWatchedVideos}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-white/15">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-white/85">
                  Өдрийн үгийн зорилго ({stats.wordsSavedToday}/{languagePrefs.dailyGoalWords})
                </span>
                <span className="font-bold text-[#ebd392] tabular-nums">
                  {stats.goalWordsPct}%
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#c19a3e] transition-all"
                  style={{ width: `${stats.goalWordsPct}%` }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-white/85">
                  Өдрийн минут ({stats.studyMinutesToday}/{languagePrefs.dailyGoalMinutes} мин)
                </span>
                <span className="font-bold text-[#ebd392] tabular-nums">
                  {stats.goalMinutesPct}%
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#7fd4a4] transition-all"
                  style={{ width: `${stats.goalMinutesPct}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Saved Vocabulary */}
        <section aria-label="Saved vocabulary" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-[var(--tl-primary)] inline-flex items-center gap-2">
              <Bookmark className="w-5 h-5 text-[var(--tl-gold-text)]" aria-hidden="true" />
              <span>Хадгалсан үгс ({savedVocab.length})</span>
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'Бүгд' },
                  { id: 'new', label: 'Шинэ' },
                  { id: 'practicing', label: 'Давтаж буй' },
                  { id: 'mastered', label: 'Эзэмшсэн' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={filter === tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={`min-h-[34px] px-3 rounded-xl text-xs font-medium border transition-colors ${
                    filter === tab.id
                      ? 'bg-[var(--tl-primary)] border-[var(--tl-primary)] text-white'
                      : 'bg-[var(--tl-surface)] border-[var(--tl-border)] text-[var(--tl-text-secondary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {visibleWords.length === 0 ? (
            <div className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-8 text-center space-y-2">
              <p className="font-display text-base font-semibold text-[var(--tl-text-primary)]">
                Хадгалсан үг одоогоор алга
              </p>
              <p className="text-xs sm:text-sm text-[var(--tl-text-muted)]">
                Video Translator доторх хадмалын дурын үг дээр дарж утга, дуудлагаа хадгалаарай.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleWords.map((item) => {
                const meta = MASTERY_META[item.mastery];
                return (
                  <article
                    key={item.id}
                    className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-display text-xl font-bold text-[var(--tl-primary)] break-words">
                          {item.word}
                        </p>
                        <p className="text-xs font-mono text-[var(--tl-text-muted)]">
                          {item.pronunciation}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onCycleWordMastery(item.id)}
                        title="Төлөв солих"
                        className={`min-h-[30px] px-2.5 rounded-full border text-[11px] font-semibold shrink-0 ${meta.cls}`}
                      >
                        {meta.label}
                      </button>
                    </div>

                    <p className="text-sm font-semibold text-[var(--tl-text-primary)]">
                      {item.meaning}
                    </p>

                    <div className="rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] p-3 text-xs space-y-0.5">
                      <p className="font-medium text-[var(--tl-text-primary)]">
                        {item.exampleSentence}
                      </p>
                      <p className="text-[var(--tl-text-muted)]">
                        {item.exampleTranslation}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void handlePlayWord(item)}
                        className="min-h-[36px] px-3 rounded-lg bg-[var(--tl-surface-elevated)] hover:bg-[#dfe9e2] text-[var(--tl-primary)] text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        {playingWordId === item.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>Сонсох</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteWord(item.id)}
                        aria-label={`Delete ${item.word}`}
                        className="min-h-[36px] min-w-[36px] rounded-lg border border-[var(--tl-border)] hover:border-red-400 text-[var(--tl-text-muted)] hover:text-red-700 inline-flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Saved Sentences */}
        <section aria-label="Saved sentences" className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--tl-primary)] inline-flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[var(--tl-gold-text)]" aria-hidden="true" />
            <span>Хадгалсан өгүүлбэр ({savedSentences.length})</span>
          </h2>
          {savedSentences.length === 0 ? (
            <p className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-6 text-sm text-[var(--tl-text-muted)]">
              Хадгалсан өгүүлбэр хараахан алга.
            </p>
          ) : (
            <div className="divide-y divide-[var(--tl-border)] rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] overflow-hidden">
              {savedSentences.map((s) => (
                <div
                  key={s.id}
                  className="p-4 sm:p-5 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-semibold text-[var(--tl-primary)]">
                      {s.original}
                    </p>
                    <p className="text-xs sm:text-sm text-[var(--tl-text-secondary)]">
                      {s.translation}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteSentence(s.id)}
                    aria-label="Delete sentence"
                    className="min-h-[36px] min-w-[36px] rounded-lg border border-[var(--tl-border)] hover:border-red-400 text-[var(--tl-text-muted)] hover:text-red-700 inline-flex items-center justify-center shrink-0"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Saved Video Sessions & Watched History */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-[var(--tl-primary)] inline-flex items-center gap-2">
              <Film className="w-4 h-4 text-[var(--tl-gold-text)]" aria-hidden="true" />
              <span>Хадгалсан видео ({savedVideos.length})</span>
            </h2>
            {savedVideos.length === 0 ? (
              <p className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-5 text-xs text-[var(--tl-text-muted)]">
                Video Translator дотроос “Save Session” дарсан видеонууд энд харагдана.
              </p>
            ) : (
              <div className="space-y-2.5">
                {savedVideos.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--tl-text-primary)] truncate">
                        {v.title}
                      </p>
                      <p className="text-xs text-[var(--tl-text-muted)]">
                        {getPlatformLabel(v.platform)} · {formatTimestamp(v.durationSec)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenSavedVideo(v)}
                        className="min-h-[36px] px-3 rounded-lg bg-[var(--tl-primary)] text-white text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                        <span>Нээх</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSavedVideo(v.id)}
                        aria-label={`Delete ${v.title}`}
                        className="min-h-[36px] min-w-[36px] rounded-lg border border-[var(--tl-border)] text-[var(--tl-text-muted)] hover:text-red-700 inline-flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-[var(--tl-primary)] inline-flex items-center gap-2">
              <Clock className="w-4 h-4 text-[var(--tl-gold-text)]" aria-hidden="true" />
              <span>Үзсэн түүх ({watchedVideos.length})</span>
            </h2>
            {watchedVideos.length === 0 ? (
              <p className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-5 text-xs text-[var(--tl-text-muted)]">
                Тоглуулж үзсэн видеонууд энд автоматаар бүртгэгдэнэ.
              </p>
            ) : (
              <div className="divide-y divide-[var(--tl-border)] rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] overflow-hidden">
                {watchedVideos.slice(0, 12).map((entry) => (
                  <div
                    key={entry.id}
                    className="p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--tl-text-primary)] truncate">
                        {entry.title}
                      </p>
                      <p className="text-xs text-[var(--tl-text-muted)]">
                        {entry.platform.toUpperCase()} · {entry.minutesSpent} мин
                        {entry.isDemo ? ' · DEMO' : ''}
                      </p>
                    </div>
                    {entry.sourceUrl && (
                      <button
                        type="button"
                        onClick={() => onOpenUrlInTranslator(entry.sourceUrl)}
                        className="min-h-[34px] px-3 rounded-lg bg-[var(--tl-surface-elevated)] text-[var(--tl-primary)] text-xs font-semibold shrink-0"
                      >
                        Дахин үзэх
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
