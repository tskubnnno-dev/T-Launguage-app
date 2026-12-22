import React, { useState } from 'react';
import {
  ArrowRight,
  BookmarkCheck,
  ClipboardList,
  GraduationCap,
  Link2,
  Play,
  Sparkles,
} from 'lucide-react';
import { AvatarId } from '../data/signLibrary';
import {
  getLanguageOption,
  LearningStats,
  UserLanguagePrefs,
  WatchedVideoEntry,
} from '../utils/languageLearning';
import {
  DEMO_VIDEO_SAMPLES,
  getPlatformLabel,
  PLATFORM_CAPABILITY_MATRIX,
  SavedVideoTranslation,
} from '../utils/videoTranslator';
import { AppHeader, NavDestination } from './AppHeader';
import { AvatarPortrait } from './AvatarPortrait';

interface HomeScreenProps {
  avatarId: AvatarId;
  displayName: string;
  languagePrefs: UserLanguagePrefs;
  stats: LearningStats;
  recentWatched: WatchedVideoEntry[];
  surveyAnsweredCount: number;
  onStartUrlTranslate: (url: string) => void;
  onOpenVideo: (video: SavedVideoTranslation) => void;
  onOpenSurvey: () => void;
  onOpenFullDemo: () => void;
  onNavigate: (dest: NavDestination) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  avatarId,
  displayName,
  languagePrefs,
  stats,
  recentWatched,
  surveyAnsweredCount,
  onStartUrlTranslate,
  onOpenVideo,
  onOpenSurvey,
  onOpenFullDemo,
  onNavigate,
}) => {
  const [urlInput, setUrlInput] = useState('');

  const nativeLang = getLanguageOption(languagePrefs.nativeLanguage);
  const learningLabels = languagePrefs.learningLanguages
    .map((c) => getLanguageOption(c).labelMn)
    .join(', ');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartUrlTranslate(urlInput.trim());
  };

  return (
    <div className="min-h-screen w-full bg-[var(--tl-canvas)] text-[var(--tl-text-primary)] pb-24 md:pb-12">
      <AppHeader active="home" selectedAvatar={avatarId} onNavigate={onNavigate} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-9">
        {/* Hero: Motto + Video URL Launch + Learner Snapshot */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div>
              <p className="text-xs font-bold tracking-[0.14em] uppercase text-[var(--tl-gold-text)] mb-2">
                WATCH. UNDERSTAND. LEARN. · ҮЗ. ОЙЛГО. СУР.
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[var(--tl-primary)] leading-[1.12] [text-wrap:balance]">
                {displayName
                  ? `${displayName}, хүссэн видеогоо хэлээрээ ойлгож суралц`
                  : 'Дэлхийн видеог хэлээрээ ойлго, хэлээ хамт суралц'}
              </h1>
              <p className="mt-3.5 text-sm sm:text-base text-[var(--tl-text-secondary)] max-w-xl leading-relaxed">
                YouTube, Vimeo, Facebook, TikTok, Instagram, Twitch линкийг
                оруулж хадмал орчуулга, AI дуу хоолой, дохионы хэлний дүрслэл
                болон үг дарах сургалтын горимыг нэг дор ашиглаарай.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex flex-col sm:flex-row gap-2.5 p-2 rounded-2xl bg-[var(--tl-surface)]/95 border border-[var(--tl-border)] shadow-sm"
            >
              <label htmlFor="home-video-url" className="sr-only">
                Видео URL оруулах
              </label>
              <div className="relative flex-1 min-w-0">
                <Link2
                  className="w-4 h-4 text-[var(--tl-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="home-video-url"
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="YouTube, TikTok, Instagram, Facebook, Vimeo, Twitch линк…"
                  className="w-full min-h-[48px] pl-10 pr-3 py-2 rounded-xl bg-transparent text-sm text-[var(--tl-text-primary)] placeholder:text-[var(--tl-text-muted)] outline-none"
                />
              </div>
              <button
                type="submit"
                className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[var(--tl-primary)] hover:bg-[var(--tl-primary-hover)] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
              >
                <span>Орчуулах</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onOpenVideo(DEMO_VIDEO_SAMPLES[0])}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--tl-gold-soft)] border border-[var(--tl-gold-border)] text-[var(--tl-gold-text)] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>DEMO Видео үзэх</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('academy')}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--tl-surface)] hover:bg-[var(--tl-surface-elevated)] border border-[var(--tl-border)] text-[var(--tl-primary)] text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <GraduationCap className="w-4 h-4" aria-hidden="true" />
                <span>AI Багштай ярилцах</span>
              </button>

              <button
                type="button"
                onClick={onOpenFullDemo}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--tl-surface)] hover:bg-[var(--tl-surface-elevated)] border border-[var(--tl-border)] text-[var(--tl-primary)] text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <span>3D Дохио</span>
              </button>
            </div>
          </div>

          {/* Right Anchor: Active Learner & Sign Interpreter Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-gradient-to-br from-[#164631] to-[#0c2a1d] text-white p-6 sm:p-7 border border-[#245940] shadow-lg shadow-[#0c2a1d]/10 space-y-5">
              <div className="flex items-center gap-4">
                <AvatarPortrait
                  avatarId={avatarId}
                  framing="portrait"
                  className="w-20 h-24 sm:w-24 sm:h-28 rounded-2xl border border-[#e1cf9f]/40 shrink-0"
                />
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-semibold text-[#ebd392]">
                    {languagePrefs.cefrLevel} · {nativeLang.labelMn} ↔ {learningLabels}
                  </p>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                    Таны сургалтын самбар
                  </h2>
                  <p className="text-xs text-white/80 leading-relaxed">
                    Хадмалын дурын үг дээр дарж утга, дуудлага, дүрмээ хадгалаарай.
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-white/15 grid grid-cols-3 gap-3 text-left">
                <div>
                  <p className="text-[11px] text-white/70">Сурсан үг</p>
                  <p className="font-display text-xl sm:text-2xl font-bold text-white tabular-nums mt-0.5">
                    {stats.totalWords}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-white/70">Үзсэн видео</p>
                  <p className="font-display text-xl sm:text-2xl font-bold text-[#ebd392] tabular-nums mt-0.5">
                    {stats.totalWatchedVideos}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-white/70">Зорилго</p>
                  <p className="font-display text-xl sm:text-2xl font-bold text-white tabular-nums mt-0.5">
                    {stats.goalWordsPct}%
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('learning')}
                className="w-full min-h-[42px] px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors"
              >
                <BookmarkCheck className="w-4 h-4 text-[#ebd392]" aria-hidden="true" />
                <span>My Learning руу очих</span>
              </button>
            </div>
          </div>
        </section>

        {/* Featured Video Content Grid (Trending, Learning, Recommended) */}
        <section aria-label="Санал болгож буй видео хичээлүүд" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[var(--tl-gold-text)]">
                Тренд ба сурах хэлний контент
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--tl-primary)]">
                Видео үзээд суралцах (DEMO DATA)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('translate')}
              className="text-xs sm:text-sm font-semibold text-[var(--tl-primary)] hover:underline inline-flex items-center gap-1"
            >
              <span>Бүх видео орчуулах</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {DEMO_VIDEO_SAMPLES.map((sample) => (
              <article
                key={sample.id}
                className="rounded-3xl bg-[var(--tl-surface)] border border-[var(--tl-border)] overflow-hidden flex flex-col justify-between hover:border-[var(--tl-primary)]/50 transition-colors"
              >
                <div className="p-5 bg-gradient-to-br from-[#0e2d20] to-[#194a34] text-white min-h-[140px] flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-[#ebd392]">
                      {getPlatformLabel(sample.platform)} · {sample.levelTag ?? 'A1–B1'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white/15 font-medium">
                      DEMO
                    </span>
                  </div>
                  <p className="font-display text-base sm:text-lg font-bold leading-snug mt-3">
                    {sample.title}
                  </p>
                </div>

                <div className="p-5 space-y-4">
                  <p className="text-xs text-[var(--tl-text-muted)]">
                    {sample.segments.length} синхрон өгүүлбэр · Эх: {sample.detectedLanguage.toUpperCase()} → {sample.targetLanguage.toUpperCase()}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenVideo(sample)}
                    className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[var(--tl-primary)] hover:bg-[var(--tl-primary-hover)] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>Орчуулгатай үзэх</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Bottom Split: Platform Support Matrix + Recent & Survey */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-3xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--tl-gold-text)]" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[var(--tl-primary)]">
                Видео платформын дэмжлэгийн ил тод төлөв
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PLATFORM_CAPABILITY_MATRIX.map((item) => (
                <div
                  key={item.platform}
                  className="rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <span className="text-sm font-semibold text-[var(--tl-text-primary)]">
                    {item.name}
                  </span>
                  <span
                    className={`text-[11px] font-medium text-right ${
                      item.embedSupported
                        ? 'text-[var(--tl-success)]'
                        : 'text-[var(--tl-warning)]'
                    }`}
                  >
                    {item.statusMn}
                  </span>
                </div>
              ))}
            </div>
            {recentWatched.length > 0 && (
              <div className="pt-4 border-t border-[var(--tl-border)] space-y-2">
                <p className="text-xs font-semibold text-[var(--tl-text-muted)]">
                  Сүүлд үзсэн видеонууд
                </p>
                <div className="space-y-1.5">
                  {recentWatched.slice(0, 3).map((w) => (
                    <div
                      key={w.id}
                      className="text-xs text-[var(--tl-text-secondary)] flex items-center justify-between gap-2"
                    >
                      <span className="truncate font-medium">{w.title}</span>
                      <span className="text-[var(--tl-text-muted)] shrink-0">
                        {w.minutesSpent} мин
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-3xl bg-[var(--tl-gold-soft)] border border-[var(--tl-gold-border)] p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--tl-gold-text)]">
                <ClipboardList className="w-4 h-4" aria-hidden="true" />
                <span>Хэрэглэгчийн судалгаа · {surveyAnsweredCount} / 22</span>
              </div>
              <h2 className="font-display text-xl font-bold text-[var(--tl-primary)]">
                Олон улсын хүртээмжтэй сошиал платформын судалгаа
              </h2>
              <p className="text-sm text-[var(--tl-text-secondary)] leading-relaxed">
                Өмнөх 22 асуулттай хэрэглэгчийн судалгаа бүрэн хадгалагдсан.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSurvey}
              className="self-start min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--tl-primary)] hover:bg-[var(--tl-primary-hover)] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <span>
                {surveyAnsweredCount > 0 ? 'Судалгаа үргэлжлүүлэх' : 'Судалгаа өгөх'}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
