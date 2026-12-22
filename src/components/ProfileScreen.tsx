import React, { useState } from 'react';
import {
  Check,
  ClipboardList,
  Eye,
  Globe,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Type,
} from 'lucide-react';
import { AvatarId, DATASET_DISCLAIMER } from '../data/signLibrary';
import { ContrastMode, TextScale } from '../utils/communication';
import {
  CEFR_LEVELS,
  CefrLevel,
  SIGN_LANGUAGE_OPTIONS,
  SignLanguageCode,
  SUPPORTED_LANGUAGES,
  UserLanguagePrefs,
} from '../utils/languageLearning';
import { TargetLanguageCode } from '../utils/videoTranslator';
import { AppHeader, NavDestination } from './AppHeader';
import { AvatarPortrait } from './AvatarPortrait';

interface ProfileScreenProps {
  avatarId: AvatarId;
  displayName: string;
  languagePrefs: UserLanguagePrefs;
  preferredTargetLanguage: TargetLanguageCode;
  textScale: TextScale;
  contrastMode: ContrastMode;
  surveyAnsweredCount: number;
  onSaveAvatar: (avatar: AvatarId) => void;
  onSaveDisplayName: (name: string) => void;
  onSaveLanguagePrefs: (prefs: UserLanguagePrefs) => void;
  onSaveTargetLanguage: (lang: TargetLanguageCode) => void;
  onSaveTextScale: (scale: TextScale) => void;
  onSaveContrastMode: (mode: ContrastMode) => void;
  onOpenSurvey: () => void;
  onOpenWidgetGuide: () => void;
  onResetAll: () => void;
  onNavigate: (dest: NavDestination) => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  avatarId,
  displayName,
  languagePrefs,
  textScale,
  contrastMode,
  surveyAnsweredCount,
  onSaveAvatar,
  onSaveDisplayName,
  onSaveLanguagePrefs,
  onSaveTargetLanguage,
  onSaveTextScale,
  onSaveContrastMode,
  onOpenSurvey,
  onOpenWidgetGuide,
  onResetAll,
  onNavigate,
}) => {
  const [nameInput, setNameInput] = useState(displayName);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const toggleLearningLanguage = (code: TargetLanguageCode) => {
    const exists = languagePrefs.learningLanguages.includes(code);
    let next = exists
      ? languagePrefs.learningLanguages.filter((c) => c !== code)
      : [...languagePrefs.learningLanguages, code];
    if (next.length === 0) next = [code];
    onSaveLanguagePrefs({ ...languagePrefs, learningLanguages: next });
    setNotice('Сурах хэлний жагсаалт шинэчлэгдлээ.');
  };

  return (
    <div className="min-h-screen w-full bg-[var(--tl-canvas)] text-[var(--tl-text-primary)] pb-24 md:pb-12">
      <AppHeader active="profile" selectedAvatar={avatarId} onNavigate={onNavigate} />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-6">
        <div>
          <p className="text-xs font-semibold text-[var(--tl-gold-text)] mb-1">
            Профайл ба хэлний тохиргоо
          </p>
          <h1 className="font-display text-3xl font-bold text-[var(--tl-primary)]">
            Таны хэл, түвшин, орчуулгын тохиргоо
          </h1>
          <p className="mt-1 text-sm text-[var(--tl-text-muted)]">
            Тохиргоонууд таны төхөөрөмж дээр хадгалагдана. Firebase холболт нэмэгдсэн үед олон төхөөрөмжид синк хийгдэхэд бэлэн.
          </p>
        </div>

        {notice && (
          <div
            role="status"
            className="rounded-xl bg-[var(--tl-gold-soft)] border border-[var(--tl-gold-border)] px-4 py-3 text-sm text-[var(--tl-primary)] inline-flex items-center gap-2 w-full"
          >
            <Check className="w-4 h-4 text-[var(--tl-success)] shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        {/* Language Preferences: Native, Learning (multi), CEFR Level */}
        <section className="rounded-3xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-[var(--tl-primary)]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[var(--tl-primary)]">
              Хэлний тохиргоо
            </h2>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="profile-native-lang"
              className="text-sm font-semibold text-[var(--tl-text-primary)] block"
            >
              Үндсэн хэл (орчуулах зорилтот хэл)
            </label>
            <select
              id="profile-native-lang"
              value={languagePrefs.nativeLanguage}
              onChange={(e) => {
                const next = e.target.value as TargetLanguageCode;
                onSaveLanguagePrefs({ ...languagePrefs, nativeLanguage: next });
                onSaveTargetLanguage(next);
                setNotice('Үндсэн хэл хадгалагдлаа.');
              }}
              className="w-full min-h-[46px] pl-4 pr-9 py-2 rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] focus:border-[var(--tl-primary)] text-sm outline-none"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.labelMn} — {lang.nativeLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-[var(--tl-border)]">
            <p className="text-sm font-semibold text-[var(--tl-text-primary)]">
              Сурах хэл (нэг эсвэл хэд хэдэн хэл сонгоно уу)
            </p>
            <div className="flex flex-wrap gap-2">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const selected = languagePrefs.learningLanguages.includes(lang.code);
                return (
                  <button
                    key={lang.code}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleLearningLanguage(lang.code)}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-medium border transition-colors ${
                      selected
                        ? 'bg-[var(--tl-primary)] border-[var(--tl-primary)] text-white'
                        : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-text-secondary)] hover:border-[var(--tl-primary)]'
                    }`}
                  >
                    {lang.labelMn} ({lang.nativeLabel})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-[var(--tl-border)]">
            <p className="text-sm font-semibold text-[var(--tl-text-primary)]">
              Хэлний түвшин (CEFR)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CEFR_LEVELS.map((lvl) => {
                const active = languagePrefs.cefrLevel === lvl.code;
                return (
                  <button
                    key={lvl.code}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      onSaveLanguagePrefs({
                        ...languagePrefs,
                        cefrLevel: lvl.code as CefrLevel,
                      });
                      setNotice(`Хэлний түвшин: ${lvl.labelMn}`);
                    }}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-[var(--tl-gold-soft)] border-[var(--tl-gold)] text-[var(--tl-primary)]'
                        : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-text-secondary)] hover:border-[var(--tl-primary)]'
                    }`}
                  >
                    <p className="text-sm font-semibold">{lvl.labelMn}</p>
                    <p className="text-xs text-[var(--tl-text-muted)] mt-0.5">
                      {lvl.descMn}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Display Name & Daily Goal */}
        <section className="rounded-3xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-5 sm:p-6 space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveDisplayName(nameInput.trim());
              setNotice('Нэр хадгалагдлаа.');
            }}
            className="space-y-2.5"
          >
            <label
              htmlFor="profile-name"
              className="font-display text-base font-semibold text-[var(--tl-text-primary)] block"
            >
              Хэрэглэгчийн нэр
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="profile-name"
                type="text"
                maxLength={40}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Таны нэр (заавал биш)"
                className="flex-1 min-h-[46px] px-4 py-2 rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] focus:border-[var(--tl-primary)] text-sm outline-none"
              />
              <button
                type="submit"
                className="min-h-[46px] px-5 py-2 rounded-xl bg-[var(--tl-primary)] text-white text-sm font-semibold whitespace-nowrap shrink-0"
              >
                Хадгалах
              </button>
            </div>
          </form>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[var(--tl-border)]">
            <label className="text-xs text-[var(--tl-text-muted)] space-y-1">
              <span className="font-semibold text-[var(--tl-text-secondary)] block">
                Өдрийн үгийн зорилго
              </span>
              <input
                type="number"
                min={1}
                max={100}
                value={languagePrefs.dailyGoalWords}
                onChange={(e) =>
                  onSaveLanguagePrefs({
                    ...languagePrefs,
                    dailyGoalWords: Math.max(1, Math.min(100, Number(e.target.value) || 5)),
                  })
                }
                className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] text-sm text-[var(--tl-text-primary)]"
              />
            </label>
            <label className="text-xs text-[var(--tl-text-muted)] space-y-1">
              <span className="font-semibold text-[var(--tl-text-secondary)] block">
                Өдрийн минут зорилго
              </span>
              <input
                type="number"
                min={5}
                max={180}
                value={languagePrefs.dailyGoalMinutes}
                onChange={(e) =>
                  onSaveLanguagePrefs({
                    ...languagePrefs,
                    dailyGoalMinutes: Math.max(5, Math.min(180, Number(e.target.value) || 15)),
                  })
                }
                className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] text-sm text-[var(--tl-text-primary)]"
              />
            </label>
          </div>
        </section>

        {/* Sign Language Avatar & Track */}
        <section className="rounded-3xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[var(--tl-text-primary)]">
              Дохионы хэлний тохиргоо & 3D аватар
            </h2>
            <button
              type="button"
              onClick={onOpenWidgetGuide}
              className="text-xs font-semibold text-[var(--tl-primary)] hover:underline inline-flex items-center gap-1.5"
            >
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Утасны виджет заавар</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {SIGN_LANGUAGE_OPTIONS.map((opt) => {
              const active = languagePrefs.signLanguage === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    onSaveLanguagePrefs({
                      ...languagePrefs,
                      signLanguage: opt.code as SignLanguageCode,
                    });
                    setNotice(`${opt.labelMn} сонгогдлоо.`);
                  }}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium border ${
                    active
                      ? 'bg-[var(--tl-primary)] border-[var(--tl-primary)] text-white'
                      : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-text-secondary)]'
                  }`}
                >
                  {opt.code} {opt.status === 'planned' ? '(төлөвлөгдсөн)' : '(DEMO)'}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(['male', 'female'] as AvatarId[]).map((id) => {
              const active = avatarId === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    onSaveAvatar(id);
                    setNotice(`${id === 'male' ? 'Эрэгтэй' : 'Эмэгтэй'} 3D аватар сонгогдлоо.`);
                  }}
                  className={`flex items-center gap-3.5 p-3.5 rounded-2xl border text-left transition-colors ${
                    active
                      ? 'bg-[var(--tl-surface-elevated)] border-[var(--tl-primary)]'
                      : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] hover:border-[var(--tl-border-strong)]'
                  }`}
                >
                  <AvatarPortrait
                    avatarId={id}
                    framing="widget"
                    className="w-12 h-14 rounded-xl border border-[var(--tl-border)] shrink-0"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[var(--tl-text-primary)]">
                      {id === 'male' ? 'Эрэгтэй 3D аватар' : 'Эмэгтэй 3D аватар'}
                    </p>
                    <p className="text-xs text-[var(--tl-text-muted)]">
                      {active ? 'Идэвхтэй' : 'Сонгох'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Accessibility */}
        <section className="rounded-3xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-5 sm:p-6 space-y-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Type className="w-4 h-4 text-[var(--tl-primary)]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[var(--tl-text-primary)]">
                Үсгийн хэмжээ
              </h2>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'normal', label: 'Хэвийн' },
                  { id: 'large', label: 'Том' },
                  { id: 'xlarge', label: 'Маш том' },
                ] as Array<{ id: TextScale; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={textScale === opt.id}
                  onClick={() => {
                    onSaveTextScale(opt.id);
                    setNotice(`Үсгийн хэмжээ: ${opt.label}`);
                  }}
                  className={`min-h-[44px] px-3 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
                    textScale === opt.id
                      ? 'bg-[var(--tl-primary)] border-[var(--tl-primary)] text-white'
                      : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-text-secondary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--tl-border)] flex items-center justify-between gap-4">
            <div className="flex items-start gap-2.5">
              <Eye className="w-5 h-5 text-[var(--tl-primary)] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="font-display text-base font-semibold text-[var(--tl-text-primary)]">
                  Өндөр тодосголтой горим
                </h2>
                <p className="text-xs text-[var(--tl-text-muted)]">
                  Хүрээ болон үсгийн тодосголыг нэмэгдүүлнэ.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={contrastMode === 'high'}
              aria-label="Өндөр тодосголтой горим"
              onClick={() => {
                const next: ContrastMode = contrastMode === 'high' ? 'standard' : 'high';
                onSaveContrastMode(next);
                setNotice(next === 'high' ? 'Өндөр тодосгол идэвхжлээ.' : 'Хэвийн тодосгол сэргээгдлээ.');
              }}
              className={`relative w-12 h-7 rounded-full transition-colors shrink-0 ${
                contrastMode === 'high' ? 'bg-[var(--tl-primary)]' : 'bg-[#c5cfc8]'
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

        {/* Preserved Survey Card */}
        <section className="rounded-3xl bg-[var(--tl-gold-soft)] border border-[var(--tl-gold-border)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--tl-gold-text)]">
              <ClipboardList className="w-4 h-4" aria-hidden="true" />
              <span>Хэрэглэгчийн судалгаа · {surveyAnsweredCount} / 22</span>
            </p>
            <h2 className="font-display text-lg font-bold text-[var(--tl-primary)]">
              Олон улсын хүртээмжтэй сошиал платформын судалгаа
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenSurvey}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--tl-primary)] hover:bg-[var(--tl-primary-hover)] text-white text-sm font-semibold whitespace-nowrap shrink-0"
          >
            {surveyAnsweredCount > 0 ? 'Үргэлжлүүлэх' : 'Судалгаа нээх'}
          </button>
        </section>

        {/* Privacy & Reset */}
        <section className="rounded-3xl bg-[var(--tl-surface-muted)] border border-[var(--tl-border)] p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-2.5 text-xs text-[var(--tl-text-secondary)] leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-[var(--tl-primary)] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p>
                <strong>Нууцлал:</strong> Бүх API түлхүүр зөвхөн сервер талд хадгалагдана. Энэ төсөлд Firebase тохиргоо хараахан байхгүй тул таны үгийн сан, хэлний тохиргоо, үзсэн видеоны түүх зөвхөн энэ төхөөрөмж дээр хадгалагдаж байна.
              </p>
              <p>{DATASET_DISCLAIMER}</p>
            </div>
          </div>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--tl-border)] hover:border-red-400 text-xs font-medium text-[var(--tl-text-secondary)] hover:text-red-700 inline-flex items-center gap-2"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Бүх дотоод өгөгдөл цэвэрлэх</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-[var(--tl-text-secondary)]">
                Үгийн сан, видео түүх, судалгаа болон тохиргоог устгах уу?
              </span>
              <button
                type="button"
                onClick={onResetAll}
                className="min-h-[40px] px-4 rounded-lg bg-red-600 text-white text-xs font-semibold"
              >
                Тийм, цэвэрлэх
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] px-4 rounded-lg bg-[var(--tl-surface)] border border-[var(--tl-border)] text-xs text-[var(--tl-text-secondary)]"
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
