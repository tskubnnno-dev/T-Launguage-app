import React, { useState } from 'react';
import { ArrowLeft, Check, Download } from 'lucide-react';
import { AvatarId } from '../data/signLibrary';
import {
  countAnsweredSurveyQuestions,
  SURVEY_QUESTIONS,
  SURVEY_SECTIONS,
  SurveyAnswers,
} from '../data/surveyData';
import { AppHeader, NavDestination } from './AppHeader';

interface SurveyScreenProps {
  avatarId: AvatarId;
  answers: SurveyAnswers;
  completedAt: string | null;
  onChangeAnswers: (next: SurveyAnswers) => void;
  onCompleteSurvey: (iso: string) => void;
  onBack: () => void;
  onNavigate: (dest: NavDestination) => void;
}

export const SurveyScreen: React.FC<SurveyScreenProps> = ({
  avatarId,
  answers,
  completedAt,
  onChangeAnswers,
  onCompleteSurvey,
  onBack,
  onNavigate,
}) => {
  const [downloaded, setDownloaded] = useState(false);
  const answeredCount = countAnsweredSurveyQuestions(answers);
  const totalCount = SURVEY_QUESTIONS.length;
  const progressPct = Math.round((answeredCount / totalCount) * 100);

  const setSingle = (qId: string, option: string) => {
    onChangeAnswers({ ...answers, [qId]: option });
  };

  const toggleMulti = (qId: string, option: string) => {
    const current = Array.isArray(answers[qId]) ? (answers[qId] as string[]) : [];
    const next = current.includes(option)
      ? current.filter((item) => item !== option)
      : [...current, option];
    onChangeAnswers({ ...answers, [qId]: next });
  };

  const setText = (qId: string, text: string) => {
    onChangeAnswers({ ...answers, [qId]: text });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCompleteSurvey(new Date().toISOString());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExportJson = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            survey: 'T LANGUAGE Global Accessible Social Platform Research',
            answeredCount,
            totalCount,
            completedAt: completedAt ?? new Date().toISOString(),
            answers,
          },
          null,
          2
        ),
      ],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 't-language-survey-response.json';
    link.click();
    URL.revokeObjectURL(url);
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2500);
  };

  return (
    <div className="min-h-screen w-full bg-[var(--tl-canvas)] text-[var(--tl-text-primary)] pb-24 md:pb-12">
      <AppHeader active="profile" selectedAvatar={avatarId} onNavigate={onNavigate} />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] px-3 py-1.5 -ml-3 rounded-lg text-sm font-medium text-[var(--tl-text-secondary)] hover:bg-[var(--tl-surface-elevated)] inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Буцах</span>
        </button>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-[var(--tl-gold-text)]">
            T Language · Хэрэглэгчийн судалгаа
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--tl-primary)] [text-wrap:balance]">
            Олон улсын хүртээмжтэй сошиал платформын хэрэглэгчийн судалгаа
          </h1>
          <p className="text-sm text-[var(--tl-text-secondary)] leading-relaxed">
            Сонсголгүй, сонсголын болон хэл ярианы бэрхшээлтэй, дохионы хэл
            суралцагчдын өдөр тутмын хэрэгцээг тодорхойлох зорилготой. Нэр,
            утасны дугаар шаардахгүй. Хариулт одоогоор таны энэ төхөөрөмж дээр
            хадгалагдана (алсын сервер холбогдоогүй).
          </p>
        </div>

        {/* Progress */}
        <div className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="text-[var(--tl-text-secondary)]">Явц</span>
            <span className="text-[var(--tl-primary)] tabular-nums">
              {answeredCount} / {totalCount} ({progressPct}%)
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[var(--tl-surface-elevated)] overflow-hidden">
            <div
              className="h-full bg-[var(--tl-primary)] transition-transform origin-left"
              style={{ transform: `scaleX(${Math.max(0.02, progressPct / 100)})` }}
            />
          </div>
        </div>

        {completedAt && (
          <div
            role="status"
            className="rounded-2xl bg-[var(--tl-gold-soft)] border border-[var(--tl-gold-border)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <p className="inline-flex items-center gap-2 text-sm font-bold text-[var(--tl-primary)]">
                <Check className="w-4 h-4 text-[var(--tl-success)]" aria-hidden="true" />
                <span>Судалгаанд оролцсонд баярлалаа!</span>
              </p>
              <p className="text-xs text-[var(--tl-text-secondary)]">
                Таны хариулт энэ төхөөрөмж дээр хадгалагдлаа. Хүсвэл JSON хэлбэрээр татаж авна уу.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportJson}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--tl-primary)] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{downloaded ? 'Татлаа' : 'Файл татах'}</span>
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {SURVEY_SECTIONS.map((sectionName) => {
            const sectionQuestions = SURVEY_QUESTIONS.filter(
              (q) => q.section === sectionName
            );
            return (
              <section
                key={sectionName}
                className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-5 sm:p-6 space-y-6"
              >
                <h2 className="font-display text-lg font-bold text-[var(--tl-primary)] pb-3 border-b border-[var(--tl-border)]">
                  {sectionName}
                </h2>

                {sectionQuestions.map((q) => {
                  const val = answers[q.id];
                  return (
                    <fieldset key={q.id} className="space-y-3">
                      <legend className="text-sm sm:text-base font-semibold text-[var(--tl-text-primary)] leading-snug">
                        <span className="text-[var(--tl-gold-text)] tabular-nums mr-1.5">
                          {q.number}.
                        </span>
                        {q.prompt}
                        {q.type === 'multi' && (
                          <span className="ml-2 text-xs font-normal text-[var(--tl-text-muted)]">
                            (Олон сонголттой)
                          </span>
                        )}
                      </legend>

                      {q.type === 'single' && q.options && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt) => {
                            const checked = val === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                aria-pressed={checked}
                                onClick={() => setSingle(q.id, opt)}
                                className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left text-sm transition-colors ${
                                  checked
                                    ? 'bg-[var(--tl-primary)] border-[var(--tl-primary)] text-white font-medium'
                                    : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-text-secondary)] hover:border-[var(--tl-border-strong)]'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {q.type === 'multi' && q.options && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt) => {
                            const arr = Array.isArray(val) ? val : [];
                            const checked = arr.includes(opt);
                            return (
                              <button
                                key={opt}
                                type="button"
                                aria-pressed={checked}
                                onClick={() => toggleMulti(q.id, opt)}
                                className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left text-sm flex items-center gap-2 transition-colors ${
                                  checked
                                    ? 'bg-[var(--tl-gold-soft)] border-[var(--tl-gold)] text-[var(--tl-primary)] font-semibold'
                                    : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-text-secondary)] hover:border-[var(--tl-border-strong)]'
                                }`}
                              >
                                <span
                                  className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                    checked
                                      ? 'bg-[var(--tl-primary)] border-[var(--tl-primary)] text-white'
                                      : 'border-[var(--tl-border-strong)]'
                                  }`}
                                  aria-hidden="true"
                                >
                                  {checked && <Check className="w-3 h-3" />}
                                </span>
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {q.type === 'text' && (
                        <textarea
                          rows={3}
                          value={typeof val === 'string' ? val : ''}
                          onChange={(e) => setText(q.id, e.target.value)}
                          placeholder={q.placeholder}
                          className="w-full rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] focus:border-[var(--tl-primary)] px-4 py-3 text-sm text-[var(--tl-text-primary)] placeholder:text-[var(--tl-text-muted)] outline-none resize-y"
                        />
                      )}
                    </fieldset>
                  );
                })}
              </section>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleExportJson}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[var(--tl-surface)] hover:bg-[var(--tl-surface-elevated)] border border-[var(--tl-border)] text-sm font-medium text-[var(--tl-primary)] inline-flex items-center gap-2"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>JSON татах</span>
            </button>

            <button
              type="submit"
              className="min-h-[48px] px-8 py-2.5 rounded-xl bg-[var(--tl-primary)] hover:bg-[var(--tl-primary-hover)] text-white text-sm font-semibold transition-colors"
            >
              Хариултаа хадгалах
            </button>
          </div>
        </form>
      </main>
    </div>
  );
};
