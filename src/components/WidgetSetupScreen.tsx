import React, { useState } from 'react';
import { Smartphone } from 'lucide-react';
import {
  AvatarId,
  BilingualPhrase,
  WidgetLanguageMode,
} from '../data/signLibrary';
import { AppHeader, NavDestination } from './AppHeader';
import { PhoneWidgetPreview } from './PhoneWidgetPreview';

interface WidgetSetupScreenProps {
  avatarId: AvatarId;
  activePhrase: BilingualPhrase;
  languageMode: WidgetLanguageMode;
  onTapWidgetOpenDemo: () => void;
  onNavigate: (dest: NavDestination) => void;
}

type MobilePlatform = 'ios' | 'android';

const PLATFORM_GUIDES: Record<
  MobilePlatform,
  {
    title: string;
    steps: string[];
    note: string;
  }
> = {
  ios: {
    title: 'iPhone дээр нэмэх заавар',
    steps: [
      'Нүүр дэлгэцийн хоосон хэсэгт хуруугаараа удаан дарна уу.',
      'Зүүн дээд буланд гарах (+) нэмэх товчийг дарна уу.',
      'Жагсаалтаас “T LANGUAGE”-ийг хайж сонгоод хүссэн хэмжээгээрээ нэмнэ үү.',
      'Нүүр дэлгэц дээрх виджетээ дарвал бүтэн дэлгэцийн 3D аватар шууд нээгдэнэ.',
    ],
    note: 'iPhone утасны нүүр дэлгэц дээр виджет нь хөдөлгөөнгүй зураг хэлбэрээр харагдана. Бүтэн дохионы хөдөлгөөнийг үзэхийн тулд виджет дээрээ дарж нээнэ үү.',
  },
  android: {
    title: 'Android дээр нэмэх заавар',
    steps: [
      'Нүүр дэлгэцийн хоосон хэсэгт удаан дарж “Widgets” цэсийг сонгоно уу.',
      'Жагсаалтаас “T LANGUAGE” виджетийг олно уу.',
      'Виджетээ дарж чирээд нүүр дэлгэцийнхээ тохиромжтой хэсэгт байрлуулна уу.',
      'Дохионы хөдөлгөөнийг тоглуулахыг хүссэн үедээ виджет дээрээ дарна уу.',
    ],
    note: 'Android утасны нүүр дэлгэц дээрх виджет нь сонгосон аватар, дохионы тэмдэг болон хос хэлний бичвэрийг хөнгөн горимд харуулна. Виджет дээр дарж бүтэн 3D үзүүлбэрийг нээнэ үү.',
  },
};

export const WidgetSetupScreen: React.FC<WidgetSetupScreenProps> = ({
  avatarId,
  activePhrase,
  languageMode,
  onTapWidgetOpenDemo,
  onNavigate,
}) => {
  const [platform, setPlatform] = useState<MobilePlatform>('ios');
  const guide = PLATFORM_GUIDES[platform];

  return (
    <div className="min-h-screen w-full bg-[var(--tl-canvas)] text-[var(--tl-text-primary)] pb-24 md:pb-10">
      <AppHeader
        active="profile"
        selectedAvatar={avatarId}
        onNavigate={onNavigate}
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Interactive Home Screen Widget Preview */}
          <section
            aria-label="Утасны виджетийн урьдчилсан харагдац"
            className="lg:col-span-5 flex flex-col items-center"
          >
            <PhoneWidgetPreview
              avatarId={avatarId}
              phrase={activePhrase}
              languageMode={languageMode}
              onTap={onTapWidgetOpenDemo}
            />
          </section>

          {/* Right: Clean, jargon-free installation steps */}
          <section className="lg:col-span-7">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--tl-primary)] [text-wrap:balance]">
              Нүүр дэлгэцэд виджет нэмэх
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-[var(--tl-text-secondary)] leading-relaxed max-w-2xl">
              Дөрвөн энгийн алхмаар өөрийн сонгосон аватараа утасны нүүр дэлгэц
              дээрээ байрлуулаарай.
            </p>

            {/* Platform switcher */}
            <div
              role="tablist"
              aria-label="Утасны төрөл"
              className="mt-6 inline-flex p-1 rounded-xl bg-[var(--tl-surface-muted)] border border-[var(--tl-border)]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={platform === 'ios'}
                onClick={() => setPlatform('ios')}
                className={`min-h-[44px] px-5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  platform === 'ios'
                    ? 'bg-[var(--tl-primary)] text-white shadow-sm'
                    : 'text-[var(--tl-text-secondary)] hover:text-[var(--tl-primary)]'
                }`}
              >
                iPhone
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={platform === 'android'}
                onClick={() => setPlatform('android')}
                className={`min-h-[44px] px-5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  platform === 'android'
                    ? 'bg-[var(--tl-primary)] text-white shadow-sm'
                    : 'text-[var(--tl-text-secondary)] hover:text-[var(--tl-primary)]'
                }`}
              >
                Android
              </button>
            </div>

            <div className="mt-6 rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-6">
              <div className="flex items-center gap-2.5 pb-4 border-b border-[var(--tl-border)]">
                <Smartphone
                  className="w-5 h-5 text-[var(--tl-primary)] shrink-0"
                  aria-hidden="true"
                />
                <h2 className="font-display text-lg font-semibold text-[var(--tl-primary)]">
                  {guide.title}
                </h2>
              </div>

              <ol className="mt-5 space-y-4">
                {guide.steps.map((stepText, idx) => (
                  <li key={idx} className="flex items-start gap-3.5">
                    <span className="w-7 h-7 rounded-full bg-[var(--tl-gold-soft)] border border-[var(--tl-gold-border)] text-[var(--tl-gold-text)] text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                      {idx + 1}
                    </span>
                    <p className="text-sm text-[var(--tl-text-secondary)] leading-relaxed pt-0.5">
                      {stepText}
                    </p>
                  </li>
                ))}
              </ol>

              <div className="mt-6 pt-5 border-t border-[var(--tl-border)]">
                <p className="text-xs font-semibold text-[var(--tl-primary)] mb-1">
                  Анхаарах зүйл
                </p>
                <p className="text-sm text-[var(--tl-text-muted)] leading-relaxed">
                  {guide.note}
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
