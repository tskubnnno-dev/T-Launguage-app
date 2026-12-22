import React, { useState } from 'react';
import { Bell, Check, Eye, RotateCcw, Smartphone, Type } from 'lucide-react';
import {
  AvatarId,
  DATASET_DISCLAIMER,
  WidgetLanguageMode,
} from '../data/signLibrary';
import { ContrastMode, TextScale } from '../utils/communication';
import { AppHeader, NavDestination } from './AppHeader';
import { AvatarPortrait } from './AvatarPortrait';

interface SettingsScreenProps {
  avatarId: AvatarId;
  displayName: string;
  languageMode: WidgetLanguageMode;
  dailyReminderEnabled: boolean;
  textScale: TextScale;
  contrastMode: ContrastMode;
  onSaveAvatar: (avatar: AvatarId) => void;
  onSaveDisplayName: (name: string) => void;
  onSaveLanguageMode: (mode: WidgetLanguageMode) => void;
  onToggleReminder: (enabled: boolean) => void;
  onSaveTextScale: (scale: TextScale) => void;
  onSaveContrastMode: (mode: ContrastMode) => void;
  onResetAll: () => void;
  onNavigate: (dest: NavDestination) => void;
}

const LANGUAGE_MODES: Array<{
  id: WidgetLanguageMode;
  label: string;
  desc: string;
}> = [
  { id: 'bilingual', label: 'Монгол + Англи', desc: 'Хос хэлээр зэрэг харуулна' },
  { id: 'mn', label: 'Зөвхөн монгол', desc: 'Зөвхөн монгол текст харуулна' },
  { id: 'en', label: 'Зөвхөн англи', desc: 'Зөвхөн англи текст харуулна' },
];

const TEXT_SCALE_OPTIONS: Array<{
  id: TextScale;
  label: string;
  sample: string;
}> = [
  { id: 'normal', label: 'Хэвийн', sample: 'А' },
  { id: 'large', label: 'Том', sample: 'А' },
  { id: 'xlarge', label: 'Маш том', sample: 'А' },
];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  avatarId,
  displayName,
  languageMode,
  dailyReminderEnabled,
  textScale,
  contrastMode,
  onSaveAvatar,
  onSaveDisplayName,
  onSaveLanguageMode,
  onToggleReminder,
  onSaveTextScale,
  onSaveContrastMode,
  onResetAll,
  onNavigate,
}) => {
  const [nameInput, setNameInput] = useState(displayName);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const showSaved = (msg: string) => {
    setSavedToast(msg);
  };

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveDisplayName(nameInput.trim());
    showSaved('Нэр амжилттай хадгалагдлаа');
  };

  return (
    <div className="min-h-screen w-full bg-[var(--tl-canvas)] text-[var(--tl-text-primary)] pb-20 md:pb-0">
      <AppHeader
        active="profile"
        selectedAvatar={avatarId}
        onNavigate={onNavigate}
      />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Тохиргоо ба хүртээмж
          </h1>
          <p className="mt-1.5 text-sm text-[var(--tl-text-muted)]">
            Бүх тохиргоо таны энэ төхөөрөмж дээр хадгалагдана. Бүртгэл шаардлагагүй.
          </p>
        </div>

        {savedToast && (
          <div
            role="status"
            className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-500/12 border border-emerald-400/40 text-sm text-emerald-300"
          >
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{savedToast}</span>
          </div>
        )}

        {/* Accessibility: Text size & High contrast */}
        <section className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-5 sm:p-6 space-y-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Type className="w-4 h-4 text-[var(--tl-accent)]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-white">
                Үсгийн хэмжээ
              </h2>
            </div>
            <p className="text-xs text-[var(--tl-text-muted)] mb-3.5">
              Хадмал, мессеж болон бүх дэлгэцийн бичвэрийг уншихад эвтэйхэн хэмжээгээр тохируулна уу.
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {TEXT_SCALE_OPTIONS.map((opt) => {
                const active = textScale === opt.id;
                const sampleClass =
                  opt.id === 'xlarge'
                    ? 'text-xl'
                    : opt.id === 'large'
                      ? 'text-lg'
                      : 'text-base';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      onSaveTextScale(opt.id);
                      showSaved(`Үсгийн хэмжээ: ${opt.label}`);
                    }}
                    className={`min-h-[56px] px-3 py-2.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-colors ${
                      active
                        ? 'bg-[var(--tl-surface-elevated)] border-[var(--tl-accent)] text-white'
                        : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-text-secondary)] hover:border-[var(--tl-border-strong)]'
                    }`}
                  >
                    <span className={`${sampleClass} font-bold leading-none`}>
                      {opt.sample}
                    </span>
                    <span className="text-xs font-medium">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-5 border-t border-[var(--tl-border)] flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Eye className="w-5 h-5 text-[var(--tl-accent)] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Өндөр ялгаралтай горим
                </h2>
                <p className="text-xs text-[var(--tl-text-muted)] mt-1">
                  Хүрээ болон бичвэрийн тодролыг нэмэгдүүлж уншихад илүү хялбар болгоно.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={contrastMode === 'high'}
              aria-label="Өндөр ялгаралтай горим"
              onClick={() => {
                const next: ContrastMode = contrastMode === 'high' ? 'standard' : 'high';
                onSaveContrastMode(next);
                showSaved(
                  next === 'high'
                    ? 'Өндөр ялгаралтай горим аслаа'
                    : 'Энгийн харагдац руу шилжлээ'
                );
              }}
              className={`relative w-12 h-7 rounded-full transition-colors shrink-0 ${
                contrastMode === 'high' ? 'bg-[var(--tl-accent-strong)]' : 'bg-slate-700'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform mx-1 ${
                  contrastMode === 'high' ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Local display name */}
        <section className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-white">
            Таны нэр
          </h2>
          <p className="mt-1 text-xs text-[var(--tl-text-muted)]">
            Нүүр дэлгэцийн мэндчилгээ болон мессеж дээр ашиглагдана.
          </p>
          <form onSubmit={handleNameSubmit} className="mt-4 flex flex-col sm:flex-row gap-3">
            <label htmlFor="display-name-input" className="sr-only">
              Таны нэр
            </label>
            <input
              id="display-name-input"
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              maxLength={40}
              placeholder="Жишээ: Бат-Эрдэнэ"
              className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] focus:border-[var(--tl-accent)] text-sm text-white placeholder:text-slate-500 outline-none"
            />
            <button
              type="submit"
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[var(--tl-accent-strong)] hover:bg-[var(--tl-accent)] text-[var(--tl-accent-ink)] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              Хадгалах
            </button>
          </form>
        </section>

        {/* Default avatar */}
        <section className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-white mb-4">
            Үндсэн 3D дохионы дүр
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {(['male', 'female'] as AvatarId[]).map((id) => {
              const active = avatarId === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    onSaveAvatar(id);
                    showSaved(
                      id === 'male'
                        ? 'Эрэгтэй аватар сонгогдлоо'
                        : 'Эмэгтэй аватар сонгогдлоо'
                    );
                  }}
                  className={`flex items-center gap-3.5 p-3.5 rounded-2xl border text-left transition-colors ${
                    active
                      ? 'bg-[var(--tl-surface-elevated)] border-[var(--tl-accent)]'
                      : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] hover:border-[var(--tl-border-strong)]'
                  }`}
                >
                  <AvatarPortrait
                    avatarId={id}
                    framing="widget"
                    className="w-12 h-14 rounded-xl border border-white/10 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white">
                      {id === 'male' ? 'Эрэгтэй аватар' : 'Эмэгтэй аватар'}
                    </p>
                    <p className="text-xs text-[var(--tl-text-muted)] mt-0.5">
                      {active ? 'Одоо идэвхтэй' : 'Дарж солих'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Widget language mode + direct guide link */}
        <section className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <h2 className="font-display text-base font-semibold text-white">
              Виджетийн хэлний харагдац
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="min-h-[40px] px-3 rounded-lg text-xs font-medium text-[var(--tl-accent)] hover:underline inline-flex items-center gap-1.5"
            >
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Утасны виджет нэмэх заавар</span>
            </button>
          </div>
          <p className="text-xs text-[var(--tl-text-muted)] mb-4">
            Нүүр дэлгэцийн виджет дээр ямар хэлний текст харагдахыг сонгоно уу.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {LANGUAGE_MODES.map((mode) => {
              const active = languageMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    onSaveLanguageMode(mode.id);
                    showSaved(`Виджет: ${mode.label}`);
                  }}
                  className={`p-3.5 rounded-xl border text-left transition-colors ${
                    active
                      ? 'bg-[var(--tl-surface-elevated)] border-[var(--tl-accent)]'
                      : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] hover:border-[var(--tl-border-strong)]'
                  }`}
                >
                  <p className="text-sm font-semibold text-white">
                    {mode.label}
                  </p>
                  <p className="text-xs text-[var(--tl-text-muted)] mt-1">{mode.desc}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Daily reminder preference */}
        <section className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-5 sm:p-6 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Bell className="w-5 h-5 text-[var(--tl-accent)] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Өдрийн хэллэгийн сануулга
              </h2>
              <p className="text-xs text-[var(--tl-text-muted)] mt-1">
                Зөвхөн энэ төхөөрөмжийн сонголт: бодит мэдэгдэл илгээх сервер хараахан холбогдоогүй.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={dailyReminderEnabled}
            aria-label="Өдрийн хэллэгийн сануулга"
            onClick={() => {
              const next = !dailyReminderEnabled;
              onToggleReminder(next);
              showSaved(
                next ? 'Сануулгын сонголт аслаа' : 'Сануулгын сонголт унтарлаа'
              );
            }}
            className={`relative w-12 h-7 rounded-full transition-colors shrink-0 ${
              dailyReminderEnabled ? 'bg-[var(--tl-accent-strong)]' : 'bg-slate-700'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white transition-transform mx-1 ${
                dailyReminderEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </section>

        {/* Honest disclosure & Reset */}
        <section className="rounded-2xl bg-[var(--tl-surface-muted)] border border-[var(--tl-border)] p-5 sm:p-6 space-y-4">
          <p className="text-xs text-[var(--tl-text-secondary)] leading-relaxed">
            {DATASET_DISCLAIMER}
          </p>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--tl-border)] hover:border-red-400/60 text-xs font-medium text-[var(--tl-text-secondary)] hover:text-red-300 inline-flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Бүх тохиргоо ба мессежийг цэвэрлэх</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-[var(--tl-text-secondary)]">
                Энэ төхөөрөмж дээрх хадгалсан сонголт болон мессежийг устгах уу?
              </span>
              <button
                type="button"
                onClick={onResetAll}
                className="min-h-[42px] px-4 py-1.5 rounded-lg bg-red-500 hover:bg-red-400 text-white text-xs font-semibold transition-colors"
              >
                Тийм, цэвэрлэх
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[42px] px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors"
              >
                Болих
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
