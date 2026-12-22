import React from 'react';
import { ArrowRight } from 'lucide-react';
import {
  AvatarId,
  BilingualPhrase,
  WidgetLanguageMode,
} from '../data/signLibrary';
import { AvatarPortrait } from './AvatarPortrait';
import { GestureIllustration } from './GestureIllustration';

interface PhoneWidgetPreviewProps {
  avatarId: AvatarId;
  phrase: BilingualPhrase;
  languageMode: WidgetLanguageMode;
  onTap: () => void;
  testId?: string;
}

export const PhoneWidgetPreview: React.FC<PhoneWidgetPreviewProps> = ({
  avatarId,
  phrase,
  languageMode,
  onTap,
  testId = 'home-widget-preview',
}) => {
  return (
    <div className="w-full max-w-[360px] rounded-[42px] bg-[#0a0f18] border-[5px] border-slate-800 p-4 shadow-2xl shadow-black/50">
      {/* Status bar */}
      <div className="flex items-center justify-between px-3 pt-1 pb-4 text-xs text-slate-400 tabular-nums">
        <span>9:41</span>
        <div className="w-20 h-4 rounded-full bg-slate-900 border border-slate-800" />
        <span>5G</span>
      </div>

      {/* Clock */}
      <div className="text-center mb-5">
        <p className="text-xs font-medium text-slate-400">
          Нүүр дэлгэцийн харагдац
        </p>
        <p className="font-display text-3xl font-semibold text-white tracking-tight tabular-nums">
          9:41
        </p>
      </div>

      {/* Interactive Home Screen Widget */}
      <button
        type="button"
        onClick={onTap}
        data-testid={testId}
        className="w-full text-left rounded-[22px] bg-gradient-to-br from-[#192438] to-[#121a29] border border-sky-400/35 hover:border-sky-400/80 p-3.5 shadow-lg transition-colors active:scale-[0.985] group"
      >
        <div className="flex items-stretch gap-3">
          <AvatarPortrait
            avatarId={avatarId}
            framing="widget"
            className="w-20 h-28 rounded-2xl border border-white/10 shrink-0"
          />

          <div className="flex-1 min-w-0 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <div className="w-4 h-4 rounded overflow-hidden shrink-0 bg-[#008677]">
                  <img
                    src="/assets/aistudio/IMG_1610_baa5e431.png"
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover scale-[1.62]"
                  />
                </div>
                <span className="text-[10px] font-bold tracking-wide text-slate-300 truncate">
                  T LANGUAGE
                </span>
              </div>

              <GestureIllustration
                gestureId={phrase.widgetGestureId}
                className="w-7 h-7 shrink-0"
              />
            </div>

            <div className="my-1">
              {(languageMode === 'bilingual' || languageMode === 'mn') && (
                <p className="text-sm font-semibold text-white leading-snug line-clamp-2">
                  {phrase.mongolian}
                </p>
              )}
              {(languageMode === 'bilingual' || languageMode === 'en') && (
                <p
                  className={`leading-snug line-clamp-2 ${
                    languageMode === 'en'
                      ? 'text-sm font-semibold text-white'
                      : 'mt-0.5 text-xs font-medium text-sky-300'
                  }`}
                >
                  {phrase.english}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="truncate">Дарж 3D дохиог үзэх</span>
              <ArrowRight
                className="w-3.5 h-3.5 text-sky-400 shrink-0 group-hover:translate-x-0.5 transition-transform"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      </button>

      <p className="mt-3 text-center text-xs text-slate-400">
        Виджет дээр дарж бүтэн дэлгэцийн 3D хөдөлгөөнийг нээнэ
      </p>

      {/* Subtle home screen dock */}
      <div
        aria-hidden="true"
        className="mt-6 pt-4 border-t border-slate-800/70 grid grid-cols-4 gap-3 px-2 opacity-50"
      >
        <div className="h-10 rounded-2xl bg-slate-800/80" />
        <div className="h-10 rounded-2xl bg-slate-800/80" />
        <div className="h-10 rounded-2xl bg-slate-800/80" />
        <div className="h-10 rounded-2xl bg-slate-800/80" />
      </div>
    </div>
  );
};
