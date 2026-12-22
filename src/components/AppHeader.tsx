import React from 'react';
import {
  BookmarkCheck,
  GraduationCap,
  Home,
  Languages,
  User,
} from 'lucide-react';
import { AvatarId } from '../data/signLibrary';

export type NavDestination =
  | 'home'
  | 'translate'
  | 'academy'
  | 'learning'
  | 'profile';

interface AppHeaderProps {
  active: NavDestination;
  selectedAvatar: AvatarId;
  onNavigate: (dest: NavDestination) => void;
}

const NAV_ITEMS: Array<{
  id: NavDestination;
  label: string;
  mobileLabel: string;
  icon: React.FC<{ className?: string; 'aria-hidden'?: boolean }>;
}> = [
  { id: 'home', label: 'Нүүр', mobileLabel: 'Нүүр', icon: Home },
  { id: 'translate', label: 'Video Translator', mobileLabel: 'Орчуулах', icon: Languages },
  { id: 'academy', label: 'Academy', mobileLabel: 'Академи', icon: GraduationCap },
  { id: 'learning', label: 'My Learning', mobileLabel: 'Сургалт', icon: BookmarkCheck },
  { id: 'profile', label: 'Profile', mobileLabel: 'Профайл', icon: User },
];

export const AppHeader: React.FC<AppHeaderProps> = ({
  active,
  onNavigate,
}) => {
  return (
    <>
      <header className="sticky top-0 z-30 w-full h-14 sm:h-16 bg-[var(--tl-surface)]/85 backdrop-blur-md border-b border-[var(--tl-border)]/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand mark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 rounded-lg py-1 pr-2 hover:opacity-90 transition-opacity"
          >
            <span className="w-8 h-8 rounded-lg overflow-hidden shrink-0 border border-[var(--tl-border)] block bg-[#008677]">
              <img
                src="/assets/aistudio/IMG_1610_baa5e431.png"
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-[1.62]"
              />
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-display text-sm sm:text-base font-bold tracking-tight text-[var(--tl-primary)]">
                T LANGUAGE
              </span>
              <span className="hidden sm:block text-[10px] font-semibold tracking-wider text-[var(--tl-gold-text)] mt-0.5">
                2.0
              </span>
            </span>
          </button>

          {/* Zone 2: Exact 5-item single-line nav (desktop) */}
          <nav
            aria-label="Main navigation"
            className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isCurrent = active === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`relative min-h-[44px] px-1 whitespace-nowrap shrink-0 transition-colors ${
                    isCurrent
                      ? 'text-[var(--tl-primary)] font-semibold'
                      : 'text-[var(--tl-text-muted)] hover:text-[var(--tl-text-primary)]'
                  }`}
                >
                  {item.label}
                  {isCurrent && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[3px] rounded-t-full bg-[var(--tl-gold)]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <button
            type="button"
            onClick={() => onNavigate('translate')}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--tl-primary)] hover:bg-[var(--tl-primary-hover)] text-[var(--tl-primary-ink)] text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            Видео орчуулах
          </button>
        </div>
      </header>

      {/* Mobile bottom tab bar (iPhone-first, 60px with safe spacing) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 flex md:hidden items-center justify-around h-[60px] bg-[var(--tl-surface)]/92 backdrop-blur-md border-t border-[var(--tl-border)] px-1"
      >
        {NAV_ITEMS.map((item) => {
          const isCurrent = active === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isCurrent ? 'page' : undefined}
              className={`min-h-[44px] flex-1 flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                isCurrent
                  ? 'text-[var(--tl-primary)] font-semibold'
                  : 'text-[var(--tl-text-muted)]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden={true} />
              <span>{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
