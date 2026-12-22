import React, { useState } from 'react';
import { ArrowLeft, Check, Play, Smartphone } from 'lucide-react';
import {
  AvatarId,
  BilingualPhrase,
  DATASET_DISCLAIMER,
} from '../data/signLibrary';
import { AppHeader, NavDestination } from './AppHeader';
import { AvatarPortrait } from './AvatarPortrait';
import { GestureIllustration } from './GestureIllustration';

interface PhraseDetailScreenProps {
  avatarId: AvatarId;
  phrase: BilingualPhrase;
  isPinnedOnWidget: boolean;
  onPinToWidget: (phraseId: string) => void;
  onPlayDemo: (phraseId: string) => void;
  onBack: () => void;
  onNavigate: (dest: NavDestination) => void;
}

export const PhraseDetailScreen: React.FC<PhraseDetailScreenProps> = ({
  avatarId,
  phrase,
  isPinnedOnWidget,
  onPinToWidget,
  onPlayDemo,
  onBack,
  onNavigate,
}) => {
  const [justSaved, setJustSaved] = useState(false);

  const handlePin = () => {
    onPinToWidget(phrase.id);
    setJustSaved(true);
  };

  return (
    <div className="min-h-screen w-full bg-[var(--tl-canvas)] text-[var(--tl-text-primary)] pb-24 md:pb-10">
      <AppHeader
        active="academy"
        selectedAvatar={avatarId}
        onNavigate={onNavigate}
      />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <button
          type="button"
          onClick={onBack}
          className="mb-6 min-h-[44px] px-3 py-2 -ml-3 rounded-lg text-[var(--tl-text-secondary)] hover:text-[var(--tl-primary)] hover:bg-[var(--tl-surface-elevated)] text-sm font-medium inline-flex items-center gap-2 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Хэллэгүүд рүү буцах</span>
        </button>

        <div className="rounded-3xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row gap-6 items-start">
            <AvatarPortrait
              avatarId={avatarId}
              framing="portrait"
              className="w-36 h-48 sm:w-40 sm:h-52 rounded-2xl border border-[var(--tl-border)] shrink-0 mx-auto sm:mx-0"
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 text-xs text-[var(--tl-text-muted)] mb-2">
                <span>{phrase.categoryLabelMn}</span>
                <span aria-hidden="true">·</span>
                <span>Туршилтын дохио</span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--tl-primary)] [text-wrap:balance]">
                {phrase.mongolian}
              </h1>
              <p className="mt-1.5 text-base sm:text-lg text-[var(--tl-gold-text)] font-medium">
                {phrase.english}
              </p>

              <div className="mt-4 flex items-center gap-3 text-sm text-[var(--tl-text-secondary)]">
                <span className="w-11 h-11 rounded-xl bg-[var(--tl-primary)] inline-flex items-center justify-center shrink-0">
                  <GestureIllustration
                    gestureId={phrase.widgetGestureId}
                    className="w-8 h-8"
                  />
                </span>
                <span>{phrase.widgetPostureHint}</span>
              </div>

              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => onPlayDemo(phrase.id)}
                  className="min-h-[48px] px-6 py-3 rounded-xl bg-[var(--tl-primary)] hover:bg-[var(--tl-primary-hover)] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>3D дохиог тоглуулах</span>
                </button>

                <button
                  type="button"
                  onClick={handlePin}
                  disabled={isPinnedOnWidget && !justSaved}
                  className={`min-h-[48px] px-5 py-3 rounded-xl text-sm font-medium border inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                    isPinnedOnWidget || justSaved
                      ? 'bg-[var(--tl-gold-soft)] border-[var(--tl-gold-border)] text-[var(--tl-primary)]'
                      : 'bg-[var(--tl-surface-elevated)] border-[var(--tl-border)] text-[var(--tl-text-primary)] hover:border-[var(--tl-primary)]'
                  }`}
                >
                  {isPinnedOnWidget || justSaved ? (
                    <>
                      <Check className="w-4 h-4 text-[var(--tl-success)]" aria-hidden="true" />
                      <span>
                        {justSaved
                          ? 'Виджет дээр хадгалагдлаа'
                          : 'Виджет дээр идэвхтэй'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Smartphone className="w-4 h-4 text-[var(--tl-primary)]" aria-hidden="true" />
                      <span>Виджет дээр харуулах</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-[var(--tl-border)]">
            <h2 className="font-display text-lg font-semibold text-[var(--tl-primary)] mb-4">
              Дохионы дараалал
            </h2>
            <ol className="space-y-3.5">
              {phrase.stepsMn.map((step, index) => (
                <li key={index} className="flex items-start gap-3.5">
                  <span className="w-7 h-7 rounded-full bg-[var(--tl-gold-soft)] border border-[var(--tl-gold-border)] text-[var(--tl-gold-text)] text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                    {index + 1}
                  </span>
                  <p className="text-sm text-[var(--tl-text-secondary)] leading-relaxed pt-0.5">
                    {step}
                  </p>
                </li>
              ))}
            </ol>

            <p className="mt-6 text-xs text-[var(--tl-text-muted)] leading-relaxed">
              {DATASET_DISCLAIMER}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
