import React, { useMemo, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import {
  AvatarId,
  filterPhrases,
  PHRASE_CATEGORIES,
  PhraseCategory,
} from '../data/signLibrary';
import { AppHeader, NavDestination } from './AppHeader';
import { GestureIllustration } from './GestureIllustration';

interface PhraseLibraryScreenProps {
  avatarId: AvatarId;
  activePhraseId: string;
  onOpenDetail: (phraseId: string) => void;
  onSelectForWidget: (phraseId: string) => void;
  onNavigate: (dest: NavDestination) => void;
}

export const PhraseLibraryScreen: React.FC<PhraseLibraryScreenProps> = ({
  avatarId,
  activePhraseId,
  onOpenDetail,
  onSelectForWidget,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | PhraseCategory>('all');

  const results = useMemo(
    () => filterPhrases(query, category),
    [query, category]
  );

  const clearFilters = () => {
    setQuery('');
    setCategory('all');
  };

  return (
    <div className="min-h-screen w-full bg-[var(--tl-canvas)] text-[var(--tl-text-primary)] pb-24 md:pb-10">
      <AppHeader
        active="academy"
        selectedAvatar={avatarId}
        onNavigate={onNavigate}
      />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="mb-6">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white [text-wrap:balance]">
            Хэллэгүүд
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-300">
            Монгол болон англи үгээр хайж, дохионы зааврыг дэлгэрэнгүй үзээрэй.
          </p>
        </div>

        {/* Search input */}
        <div className="relative mb-4">
          <label htmlFor="phrase-search-input" className="sr-only">
            Хэллэг хайх
          </label>
          <Search
            className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="phrase-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Жишээ: баярлалаа, өглөө, hello..."
            className="w-full min-h-[48px] pl-11 pr-11 py-3 rounded-xl bg-[var(--tl-surface)] border border-[var(--tl-border)] focus:border-sky-400 text-sm text-white placeholder:text-slate-400 outline-none transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Бичсэн үг арилгах"
              className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white inline-flex items-center justify-center"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Category segmented buttons */}
        <div
          role="group"
          aria-label="Ангилал"
          className="flex flex-wrap gap-2 mb-6"
        >
          {PHRASE_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(cat.id)}
                className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'bg-[var(--tl-surface)] border border-[var(--tl-border)] text-slate-300 hover:text-white hover:border-[var(--tl-border-strong)]'
                }`}
              >
                {cat.labelMn}
              </button>
            );
          })}
        </div>

        {/* Results list or clean Empty State */}
        {results.length === 0 ? (
          <div className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-10 text-center">
            <h2 className="font-display text-lg font-semibold text-white">
              Тохирох хэллэг олдсонгүй
            </h2>
            <p className="mt-2 text-sm text-slate-400 max-w-sm mx-auto">
              Өөр үгээр хайх эсвэл сонгосон ангиллыг цэвэрлэж бүх хэллэгийг
              харна уу.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 min-h-[44px] px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-semibold transition-colors"
            >
              Хайлтыг цэвэрлэх
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-slate-400 tabular-nums">
              Нийт {results.length} хэллэг
            </p>
            <div className="divide-y divide-[var(--tl-border)] rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] overflow-hidden">
              {results.map((phrase) => {
                const isPinned = phrase.id === activePhraseId;
                return (
                  <div
                    key={phrase.id}
                    className="flex items-center gap-4 p-4 hover:bg-[var(--tl-surface-elevated)]/60 transition-colors"
                  >
                    <GestureIllustration
                      gestureId={phrase.widgetGestureId}
                      className="w-11 h-11 shrink-0"
                    />

                    <button
                      type="button"
                      onClick={() => onOpenDetail(phrase.id)}
                      className="flex-1 min-w-0 text-left"
                    >
                      <div className="text-xs text-slate-400 mb-0.5">
                        {phrase.categoryLabelMn}
                        {isPinned && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="text-sky-300">Виджет дээр идэвхтэй</span>
                          </>
                        )}
                      </div>
                      <p className="text-sm sm:text-base font-semibold text-white truncate">
                        {phrase.mongolian}
                      </p>
                      <p className="text-xs sm:text-sm text-slate-300 truncate">
                        {phrase.english}
                      </p>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      {!isPinned && (
                        <button
                          type="button"
                          onClick={() => onSelectForWidget(phrase.id)}
                          className="hidden sm:inline-flex min-h-[40px] px-3.5 py-2 rounded-lg bg-[var(--tl-canvas)] hover:bg-slate-800 border border-[var(--tl-border)] text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
                        >
                          Сонгох
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenDetail(phrase.id)}
                        aria-label={`${phrase.shortLabelMn} дэлгэрэнгүй үзэх`}
                        className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-slate-700/60 text-slate-300 hover:text-white inline-flex items-center justify-center transition-colors"
                      >
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
