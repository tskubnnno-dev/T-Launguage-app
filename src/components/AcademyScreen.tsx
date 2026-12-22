import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  Hand,
  Loader2,
  MessageSquareText,
  Play,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import {
  AvatarId,
  DATASET_DISCLAIMER,
  filterPhrases,
  PHRASE_CATEGORIES,
  PhraseCategory,
} from '../data/signLibrary';
import { askAiTutor, generateAiQuiz } from '../utils/aiClient';
import {
  buildQuizFromVocab,
  getLanguageOption,
  QuizQuestion,
  SavedVocabWord,
  TutorMessage,
  UserLanguagePrefs,
  WatchedVideoEntry,
} from '../utils/languageLearning';
import { AppHeader, NavDestination } from './AppHeader';
import { GestureIllustration } from './GestureIllustration';

interface AcademyScreenProps {
  avatarId: AvatarId;
  activePhraseId: string;
  languagePrefs: UserLanguagePrefs;
  savedVocabWords: SavedVocabWord[];
  watchedVideos: WatchedVideoEntry[];
  tutorMessages: TutorMessage[];
  onSaveTutorMessages: (msgs: TutorMessage[]) => void;
  onOpenDetail: (phraseId: string) => void;
  onPlayDemo: (phraseId: string) => void;
  onNavigate: (dest: NavDestination) => void;
}

type AcademyTab = 'tutor' | 'quiz' | 'sign';

const FUTURE_SIGN_TRACKS = [
  { code: 'ASL', name: 'American Sign Language' },
  { code: 'BSL', name: 'British Sign Language' },
  { code: 'JSL', name: 'Japanese Sign Language' },
  { code: 'KSL', name: 'Korean Sign Language' },
];

const QUICK_PROMPTS = [
  'Өдрийн 5 чухал үг заа',
  'Миний түвшинд тохирсон богино шалгалт ав',
  'Өдөр тутмын ярианы дүрэм тайлбарла',
  'Англиар богино харилцан яриа хийцгээе',
];

export const AcademyScreen: React.FC<AcademyScreenProps> = ({
  avatarId,
  activePhraseId,
  languagePrefs,
  savedVocabWords,
  watchedVideos,
  tutorMessages,
  onSaveTutorMessages,
  onOpenDetail,
  onPlayDemo,
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<AcademyTab>('tutor');

  // AI Tutor state
  const [tutorInput, setTutorInput] = useState('');
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorError, setTutorError] = useState<string | null>(null);

  // Quiz state
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>(() =>
    buildQuizFromVocab(savedVocabWords, 4)
  );
  const [quizSource, setQuizSource] = useState<'ai' | 'demo'>('demo');
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  // Sign language library state
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | PhraseCategory>('all');
  const results = useMemo(() => filterPhrases(query, category), [query, category]);

  const learningLabels = languagePrefs.learningLanguages
    .map((c) => getLanguageOption(c).labelMn)
    .join(', ');

  const displayMessages = useMemo<TutorMessage[]>(() => {
    if (tutorMessages.length > 0) return tutorMessages;
    return [
      {
        id: 'welcome_tutor',
        role: 'assistant',
        content: `Сайн байна уу! Би таны T LANGUAGE хувийн AI багш. Таны түвшин: ${languagePrefs.cefrLevel}. Сурах хэл: ${learningLabels}. Юунаас эхлэх вэ? Доорх асуултуудаас сонгох эсвэл хүссэн зүйлээ бичээрэй.`,
        createdAtIso: new Date().toISOString(),
        isDemo: false,
      },
    ];
  }, [tutorMessages, languagePrefs.cefrLevel, learningLabels]);

  const handleSendTutor = async (textOverride?: string) => {
    const content = (textOverride ?? tutorInput).trim();
    if (!content || tutorLoading) return;

    setTutorError(null);
    setTutorInput('');

    const userMsg: TutorMessage = {
      id: `tm_u_${Date.now()}`,
      role: 'user',
      content,
      createdAtIso: new Date().toISOString(),
    };
    const nextHistory = [...tutorMessages, userMsg];
    onSaveTutorMessages(nextHistory);
    setTutorLoading(true);

    try {
      const res = await askAiTutor({
        message: content,
        nativeLanguage: languagePrefs.nativeLanguage,
        learningLanguages: languagePrefs.learningLanguages,
        cefrLevel: languagePrefs.cefrLevel,
        savedWords: savedVocabWords.slice(0, 15).map((w) => `${w.word} (${w.meaning})`),
        watchedTitles: watchedVideos.slice(0, 5).map((v) => v.title),
      });

      const botMsg: TutorMessage = {
        id: `tm_a_${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        createdAtIso: new Date().toISOString(),
      };
      onSaveTutorMessages([...nextHistory, botMsg]);
    } catch (err) {
      setTutorError(
        err instanceof Error
          ? err.message
          : 'AI багшаас хариу авч чадсангүй. Дахин оролдоно уу.'
      );
    } finally {
      setTutorLoading(false);
    }
  };

  const handleGenerateQuiz = async () => {
    setQuizLoading(true);
    setQuizError(null);
    setAnswers({});
    try {
      const payloadWords = savedVocabWords.slice(0, 10).map((w) => ({
        word: w.word,
        meaning: w.meaning,
      }));
      const res = await generateAiQuiz({
        words: payloadWords,
        cefrLevel: languagePrefs.cefrLevel,
        nativeLanguage: languagePrefs.nativeLanguage,
      });
      if (Array.isArray(res.questions) && res.questions.length > 0) {
        setQuizQuestions(res.questions);
        setQuizSource('ai');
      } else {
        setQuizQuestions(buildQuizFromVocab(savedVocabWords, 4));
        setQuizSource('demo');
      }
    } catch (err) {
      setQuizError(
        err instanceof Error
          ? err.message
          : 'AI шалгалт үүсгэж чадсангүй. Дотоод DEMO шалгалт харуулж байна.'
      );
      setQuizQuestions(buildQuizFromVocab(savedVocabWords, 4));
      setQuizSource('demo');
    } finally {
      setQuizLoading(false);
    }
  };

  const quizScore = quizQuestions.reduce((acc, q) => {
    return acc + (answers[q.id] === q.correctIndex ? 1 : 0);
  }, 0);
  const quizAnsweredCount = Object.keys(answers).length;

  return (
    <div className="min-h-screen w-full bg-[var(--tl-canvas)] text-[var(--tl-text-primary)] pb-24 md:pb-12">
      <AppHeader active="academy" selectedAvatar={avatarId} onNavigate={onNavigate} />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--tl-gold-text)] mb-1">
              T LANGUAGE Academy · {languagePrefs.cefrLevel}
            </p>
            <h1 className="font-display text-3xl font-bold text-[var(--tl-primary)]">
              AI Багш, Шалгалт & Дохионы хэл
            </h1>
            <p className="mt-1 text-sm text-[var(--tl-text-secondary)] max-w-2xl">
              Өөрийн хадгалсан үг, үзсэн видеонд суурилсан хувийн AI багш, дасгал шалгалт болон Монгол дохионы хэлний сан.
            </p>
          </div>
        </div>

        {/* Academy Tabs */}
        <div
          role="tablist"
          aria-label="Academy sections"
          className="inline-flex flex-wrap gap-2 p-1.5 rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)]"
        >
          {(
            [
              { id: 'tutor', label: 'AI Багш', icon: MessageSquareText },
              { id: 'quiz', label: 'Шалгалт & Дасгал', icon: Brain },
              { id: 'sign', label: 'Дохионы хэл', icon: Hand },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[var(--tl-primary)] text-white'
                    : 'text-[var(--tl-text-secondary)] hover:bg-[var(--tl-surface-elevated)] hover:text-[var(--tl-primary)]'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: AI Personal Teacher */}
        {activeTab === 'tutor' && (
          <section
            aria-label="AI Language Teacher"
            className="rounded-3xl bg-[var(--tl-surface)] border border-[var(--tl-border)] overflow-hidden flex flex-col"
          >
            <div className="px-5 py-4 bg-gradient-to-r from-[#164631] to-[#0c2a1d] text-white flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#ebd392] inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  Хувийн AI Хэлний Багш
                </p>
                <p className="text-xs text-white/80 mt-0.5">
                  Хадгалсан {savedVocabWords.length} үг · Үзсэн {watchedVideos.length} видео · {languagePrefs.cefrLevel}
                </p>
              </div>
              {tutorMessages.length > 0 && (
                <button
                  type="button"
                  onClick={() => onSaveTutorMessages([])}
                  className="min-h-[34px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white"
                >
                  Чат цэвэрлэх
                </button>
              )}
            </div>

            {/* Messages */}
            <div className="p-4 sm:p-6 space-y-3 max-h-[420px] overflow-y-auto bg-[var(--tl-canvas)]/50">
              {displayMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-[var(--tl-primary)] text-white rounded-br-md'
                        : 'bg-[var(--tl-surface)] border border-[var(--tl-border)] text-[var(--tl-text-primary)] rounded-bl-md'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}

              {tutorLoading && (
                <div className="flex justify-start">
                  <div className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] px-4 py-3 text-sm text-[var(--tl-text-secondary)] inline-flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[var(--tl-primary)]" aria-hidden="true" />
                    <span>AI багш бодож байна…</span>
                  </div>
                </div>
              )}

              {tutorError && (
                <div
                  role="alert"
                  className="rounded-xl bg-[#fdf3f2] border border-[#e7b7b4] px-4 py-3 text-xs sm:text-sm text-[#8b231d]"
                >
                  {tutorError}
                </div>
              )}
            </div>

            {/* Quick prompts + Input */}
            <div className="p-4 sm:p-5 border-t border-[var(--tl-border)] space-y-3 bg-[var(--tl-surface)]">
              <div className="flex flex-wrap gap-2">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={tutorLoading}
                    onClick={() => void handleSendTutor(prompt)}
                    className="min-h-[34px] px-3 py-1 rounded-xl bg-[var(--tl-gold-soft)] border border-[var(--tl-gold-border)] text-[var(--tl-gold-text)] text-xs font-medium hover:opacity-90 disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSendTutor();
                }}
                className="flex gap-2"
              >
                <label htmlFor="ai-tutor-input" className="sr-only">
                  AI багшаас асуух
                </label>
                <input
                  id="ai-tutor-input"
                  type="text"
                  value={tutorInput}
                  onChange={(e) => setTutorInput(e.target.value)}
                  placeholder="Асуулт, дүрэм эсвэл дасгалаа энд бичнэ үү…"
                  className="flex-1 min-h-[46px] px-4 py-2 rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] focus:border-[var(--tl-primary)] text-sm outline-none"
                />
                <button
                  type="submit"
                  disabled={tutorLoading || !tutorInput.trim()}
                  className="min-h-[46px] px-5 rounded-xl bg-[var(--tl-primary)] hover:bg-[var(--tl-primary-hover)] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-1.5 shrink-0"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Илгээх</span>
                </button>
              </form>
            </div>
          </section>
        )}

        {/* Tab 2: AI Quiz & Practice */}
        {activeTab === 'quiz' && (
          <section aria-label="Vocabulary quiz" className="space-y-5">
            <div className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-[var(--tl-primary)]">
                    Мэдлэг шалгах сорил
                  </h2>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--tl-gold-soft)] border border-[var(--tl-gold-border)] text-[var(--tl-gold-text)] uppercase">
                    {quizSource === 'ai' ? 'AI ШАЛГАЛТ' : 'DEMO ШАЛГАЛТ'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[var(--tl-text-muted)] mt-1">
                  {savedVocabWords.length > 0
                    ? `Таны хадгалсан ${savedVocabWords.length} үг болон ${languagePrefs.cefrLevel} түвшинд тулгуурлан шинэ сорил үүсгэнэ.`
                    : 'Одоогоор үг хадгалаагүй байна — жишээ үгсээр дасгал хийх эсвэл AI-аар шинэ сорил үүсгээрэй.'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {quizAnsweredCount > 0 && (
                  <span className="text-xs font-bold text-[var(--tl-primary)] px-3 py-2 rounded-xl bg-[var(--tl-surface-elevated)] tabular-nums">
                    Оноо: {quizScore} / {quizQuestions.length}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => void handleGenerateQuiz()}
                  disabled={quizLoading}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--tl-primary)] hover:bg-[var(--tl-primary-hover)] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap"
                >
                  {quizLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>AI шинэ сорил</span>
                </button>
              </div>
            </div>

            {quizError && (
              <div className="rounded-xl bg-[var(--tl-gold-soft)] border border-[var(--tl-gold-border)] px-4 py-3 text-xs text-[var(--tl-gold-text)]">
                {quizError}
              </div>
            )}

            <div className="space-y-4">
              {quizQuestions.map((q, qIdx) => {
                const chosen = answers[q.id];
                const isAnswered = chosen !== undefined;
                return (
                  <article
                    key={q.id}
                    className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-5 space-y-3"
                  >
                    <p className="font-display text-base font-bold text-[var(--tl-primary)]">
                      {qIdx + 1}. {q.prompt}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, optIdx) => {
                        const isSelected = chosen === optIdx;
                        const isCorrect = optIdx === q.correctIndex;
                        let cls =
                          'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-text-primary)] hover:border-[var(--tl-primary)]';
                        if (isAnswered) {
                          if (isCorrect) {
                            cls =
                              'bg-[#eaf6ee] border-[#2d8a56] text-[#114829] font-semibold';
                          } else if (isSelected) {
                            cls =
                              'bg-[#fdf3f2] border-[#c85a53] text-[#8b231d] font-semibold';
                          } else {
                            cls =
                              'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-text-muted)]';
                          }
                        }
                        return (
                          <button
                            key={`${q.id}_${optIdx}`}
                            type="button"
                            disabled={isAnswered}
                            onClick={() =>
                              setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                            }
                            className={`min-h-[44px] px-4 py-2 rounded-xl border text-left text-sm flex items-center justify-between gap-2 transition-colors ${cls}`}
                          >
                            <span>{opt}</span>
                            {isAnswered && isCorrect && (
                              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2d8a56]" aria-hidden="true" />
                            )}
                            {isAnswered && isSelected && !isCorrect && (
                              <XCircle className="w-4 h-4 shrink-0 text-[#c85a53]" aria-hidden="true" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {isAnswered && (
                      <p className="text-xs text-[var(--tl-text-secondary)] pt-2 border-t border-[var(--tl-border)] leading-relaxed">
                        {q.explanation}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Tab 3: Preserved Sign Language Library */}
        {activeTab === 'sign' && (
          <section aria-label="Mongolian Sign Language Library" className="space-y-6">
            <div className="space-y-3">
              <div className="relative">
                <label htmlFor="academy-search-input" className="sr-only">
                  Search phrases
                </label>
                <Search
                  className="w-4 h-4 text-[var(--tl-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="academy-search-input"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Монгол эсвэл англи хэллэг хайх (ж: баярлалаа, hello)…"
                  className="w-full min-h-[48px] pl-10 pr-10 py-2.5 rounded-xl bg-[var(--tl-surface)] border border-[var(--tl-border)] focus:border-[var(--tl-primary)] text-sm text-[var(--tl-text-primary)] placeholder:text-[var(--tl-text-muted)] outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search text"
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[34px] min-w-[34px] rounded-lg hover:bg-[var(--tl-surface-elevated)] text-[var(--tl-text-muted)] inline-flex items-center justify-center"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div role="group" aria-label="Categories" className="flex flex-wrap gap-2">
                {PHRASE_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={category === cat.id}
                    onClick={() => setCategory(cat.id)}
                    className={`min-h-[38px] px-4 py-1.5 rounded-xl text-xs sm:text-sm font-medium border transition-colors ${
                      category === cat.id
                        ? 'bg-[var(--tl-primary)] border-[var(--tl-primary)] text-white'
                        : 'bg-[var(--tl-surface)] border-[var(--tl-border)] text-[var(--tl-text-secondary)] hover:border-[var(--tl-border-strong)]'
                    }`}
                  >
                    {cat.labelMn}
                  </button>
                ))}
              </div>
            </div>

            {results.length === 0 ? (
              <div className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-10 text-center space-y-3">
                <h2 className="font-display text-lg font-semibold text-[var(--tl-text-primary)]">
                  Тохирох хэллэг олдсонгүй
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setCategory('all');
                  }}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[var(--tl-primary)] text-white text-sm font-semibold"
                >
                  Шүүлт цэвэрлэх
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[var(--tl-border)] rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] overflow-hidden">
                {results.map((phrase) => (
                  <div
                    key={phrase.id}
                    className="p-4 sm:p-5 flex items-center gap-4 hover:bg-[var(--tl-surface-elevated)]/60 transition-colors"
                  >
                    <div className="w-12 h-12 rounded-xl bg-[#164631] flex items-center justify-center shrink-0">
                      <GestureIllustration
                        gestureId={phrase.widgetGestureId}
                        className="w-9 h-9"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenDetail(phrase.id)}
                      className="flex-1 min-w-0 text-left"
                    >
                      <p className="text-xs text-[var(--tl-text-muted)]">
                        {phrase.categoryLabelMn}
                        {phrase.id === activePhraseId ? ' · Виджетэд идэвхтэй' : ''}
                      </p>
                      <p className="text-base font-semibold text-[var(--tl-text-primary)] truncate">
                        {phrase.mongolian}
                      </p>
                      <p className="text-sm text-[var(--tl-text-muted)] truncate">
                        {phrase.english}
                      </p>
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onPlayDemo(phrase.id)}
                        aria-label={`Play 3D sign for ${phrase.english}`}
                        className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[var(--tl-primary)] hover:bg-[var(--tl-primary-hover)] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                        <span className="hidden sm:inline">3D Demo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenDetail(phrase.id)}
                        aria-label={`View steps for ${phrase.english}`}
                        className="min-h-[40px] min-w-[40px] rounded-xl border border-[var(--tl-border)] text-[var(--tl-text-secondary)] hover:bg-[var(--tl-surface-elevated)] inline-flex items-center justify-center"
                      >
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <p className="text-xs text-[var(--tl-text-muted)] leading-relaxed">
              {DATASET_DISCLAIMER}
            </p>

            <section className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-6 space-y-4">
              <div>
                <p className="text-xs font-semibold text-[var(--tl-gold-text)] mb-1">
                  Олон улсын өргөжилт
                </p>
                <h2 className="font-display text-lg font-bold text-[var(--tl-text-primary)]">
                  Төлөвлөгдсөн дохионы хэлнүүд
                </h2>
                <p className="text-sm text-[var(--tl-text-muted)] mt-1">
                  Хараахан нээгдээгүй. Аль хэл хамгийн хэрэгтэй байгааг Профайл доторх судалгаагаар хуваалцаарай.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {FUTURE_SIGN_TRACKS.map((track) => (
                  <div
                    key={track.code}
                    className="rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] p-3.5"
                  >
                    <p className="font-display text-base font-bold text-[var(--tl-primary)]">
                      {track.code}
                    </p>
                    <p className="text-xs text-[var(--tl-text-muted)] mt-0.5">{track.name}</p>
                  </div>
                ))}
              </div>
            </section>
          </section>
        )}
      </main>
    </div>
  );
};
