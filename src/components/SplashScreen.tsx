import React from 'react';
import { ArrowRight } from 'lucide-react';
import { AvatarId } from '../data/signLibrary';

interface SplashScreenProps {
  savedAvatar: AvatarId | null;
  onStart: () => void;
  onJumpToHome: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  savedAvatar,
  onStart,
  onJumpToHome,
}) => {
  return (
    <main className="min-h-screen w-full bg-[var(--tl-canvas)] text-[var(--tl-text-primary)] flex items-center justify-center px-6 py-10">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <div className="lg:col-span-5 flex justify-center">
          <div className="w-48 h-48 sm:w-56 sm:h-56 rounded-[44px] overflow-hidden border border-white/10 bg-[#008677]">
            <img
              src="/assets/aistudio/IMG_1610_baa5e431.png"
              alt="T LANGUAGE албан ёсны лого"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover scale-[1.62]"
            />
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-left">
          <p className="text-sm font-medium text-[var(--tl-accent)] mb-3">
            Яриа · Текст · Хадмал · Дохионы хэл
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white [text-wrap:balance]">
            T LANGUAGE
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[var(--tl-text-secondary)] max-w-xl leading-relaxed">
            Сонсголын болон хэл ярианы бэрхшээлтэй хүмүүс бусадтай чөлөөтэй,
            ойлгомжтой харилцахад зориулсан хүртээмжтэй харилцааны платформ.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center gap-3.5 w-full sm:w-auto">
            {savedAvatar ? (
              <>
                <button
                  type="button"
                  onClick={onJumpToHome}
                  className="w-full sm:w-auto min-h-[52px] px-7 py-3 rounded-xl bg-[var(--tl-accent-strong)] hover:bg-[var(--tl-accent)] text-[var(--tl-accent-ink)] font-semibold text-base flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Үргэлжлүүлэх</span>
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onStart}
                  className="w-full sm:w-auto min-h-[52px] px-6 py-3 rounded-xl bg-[var(--tl-surface)] hover:bg-[var(--tl-surface-elevated)] text-[var(--tl-text-primary)] font-medium text-base border border-[var(--tl-border)] transition-colors whitespace-nowrap shrink-0"
                >
                  Аватар солих
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onStart}
                className="w-full sm:w-auto min-h-[52px] px-8 py-3 rounded-xl bg-[var(--tl-accent-strong)] hover:bg-[var(--tl-accent)] text-[var(--tl-accent-ink)] font-semibold text-base flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Эхлэх</span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
};
