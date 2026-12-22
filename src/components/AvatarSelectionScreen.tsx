import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { AvatarId } from '../data/signLibrary';
import { AvatarPortrait } from './AvatarPortrait';

interface AvatarSelectionScreenProps {
  initialAvatar: AvatarId | null;
  onConfirmSave: (avatar: AvatarId) => void;
  onProceedToHome: () => void;
  onBack: () => void;
}

const AVATAR_CHOICES: Array<{
  id: AvatarId;
  title: string;
  subtitle: string;
}> = [
  {
    id: 'male',
    title: 'Эрэгтэй аватар',
    subtitle: 'Хөх цамц, жинсэн өмдтэй 3D дүр',
  },
  {
    id: 'female',
    title: 'Эмэгтэй аватар',
    subtitle: 'Улаан хүрэн ноосон цамцтай 3D дүр',
  },
];

export const AvatarSelectionScreen: React.FC<AvatarSelectionScreenProps> = ({
  initialAvatar,
  onConfirmSave,
  onProceedToHome,
  onBack,
}) => {
  const [selected, setSelected] = useState<AvatarId>(initialAvatar ?? 'male');
  const [confirmed, setConfirmed] = useState(false);

  const handleConfirm = () => {
    onConfirmSave(selected);
    setConfirmed(true);
  };

  if (confirmed) {
    const activeChoice = AVATAR_CHOICES.find((c) => c.id === selected)!;
    return (
      <main className="min-h-screen w-full bg-[var(--tl-canvas)] text-[var(--tl-text-primary)] flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] rounded-3xl p-6 sm:p-10 shadow-2xl">
          <div className="flex flex-col sm:flex-row items-center gap-7">
            <AvatarPortrait
              avatarId={selected}
              framing="portrait"
              className="w-40 h-52 sm:w-44 sm:h-56 rounded-2xl border border-white/10 shrink-0"
            />
            <div className="flex-1 text-center sm:text-left">
              <div className="inline-flex items-center gap-2 text-emerald-400 text-xs font-semibold mb-2">
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Амжилттай хадгалагдлаа</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white [text-wrap:balance]">
                {activeChoice.title} бэлэн боллоо
              </h1>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                Таны сонгосон аватар утасны нүүр дэлгэцийн виджет болон бүтэн
                дэлгэцийн 3D үзүүлбэрт үндсэн дүрээр ашиглагдана.
              </p>

              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={onProceedToHome}
                  className="min-h-[48px] px-6 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Нүүр дэлгэц рүү орох</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmed(false)}
                  className="min-h-[48px] px-5 py-3 rounded-xl bg-[var(--tl-surface-elevated)] hover:bg-slate-700 text-slate-200 font-medium text-sm border border-[var(--tl-border)] transition-colors whitespace-nowrap shrink-0"
                >
                  Өөр дүр сонгох
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen w-full bg-[var(--tl-canvas)] text-[var(--tl-text-primary)] flex flex-col justify-between px-6 py-8 sm:py-10">
      <div className="w-full max-w-5xl mx-auto">
        <header className="flex items-center justify-between gap-4 mb-8">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] px-3 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/70 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Буцах</span>
          </button>

          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg overflow-hidden shrink-0 bg-[#008677]">
              <img
                src="/assets/aistudio/IMG_1610_baa5e431.png"
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-[1.62]"
              />
            </div>
            <span className="font-display text-sm font-bold tracking-tight text-white whitespace-nowrap">
              T LANGUAGE
            </span>
          </div>
        </header>

        <div className="max-w-2xl mb-8">
          <p className="text-xs font-medium text-sky-300 mb-2">
            Алхам 1 / 2 · Анхны тохиргоо
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white [text-wrap:balance]">
            Дохионы аватараа сонгоно уу
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-300">
            Та дараа нь Тохиргоо хэсгээс хүссэн үедээ сольж болно.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {AVATAR_CHOICES.map((choice) => {
            const isSelected = selected === choice.id;
            return (
              <button
                key={choice.id}
                type="button"
                onClick={() => setSelected(choice.id)}
                aria-pressed={isSelected}
                className={`text-left rounded-3xl p-5 sm:p-6 border ${
                  isSelected
                    ? 'bg-[var(--tl-surface-elevated)] border-sky-400 shadow-xl shadow-sky-950/35'
                    : 'bg-[var(--tl-surface)] border-[var(--tl-border)] hover:border-[var(--tl-border-strong)]'
                }`}
              >
                <div className="flex flex-col sm:flex-row items-center gap-5">
                  <AvatarPortrait
                    avatarId={choice.id}
                    framing="full"
                    className="w-44 h-60 sm:w-44 sm:h-64 rounded-2xl border border-white/10 shrink-0"
                  />
                  <div className="flex-1 w-full">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-xl font-bold text-white">
                        {choice.title}
                      </h2>
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center border shrink-0 ${
                          isSelected
                            ? 'bg-sky-500 border-sky-400 text-slate-950'
                            : 'border-slate-600 text-transparent'
                        }`}
                        aria-hidden="true"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
                      {choice.subtitle}
                    </p>
                    <p className="mt-4 text-xs text-slate-400">
                      {isSelected ? 'Сонгогдсон' : 'Дарж сонгоно уу'}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-8 flex justify-end">
          <button
            type="button"
            onClick={handleConfirm}
            className="w-full sm:w-auto min-h-[48px] px-8 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 active:scale-[0.98] text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <span>
              {selected === 'male' ? 'Эрэгтэй аватарыг хадгалах' : 'Эмэгтэй аватарыг хадгалах'}
            </span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </main>
  );
};
