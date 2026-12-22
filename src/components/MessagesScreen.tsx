import React, { useState } from 'react';
import {
  Languages,
  Loader2,
  Mic,
  MicOff,
  Play,
  Send,
  Trash2,
  Volume2,
} from 'lucide-react';
import { AvatarId } from '../data/signLibrary';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import {
  interpretText,
  playBase64Audio,
  speakWithBrowserVoice,
  synthesizeSpeech,
} from '../utils/aiClient';
import {
  ChatMessage,
  createChatMessage,
  formatTimeHm,
  QUICK_COMMUNICATION_PHRASES,
} from '../utils/communication';
import { AppHeader, NavDestination } from './AppHeader';

interface MessagesScreenProps {
  avatarId: AvatarId;
  displayName: string;
  messages: ChatMessage[];
  onAddMessage: (msg: ChatMessage) => void;
  onUpdateMessage: (
    id: string,
    patch: Partial<Pick<ChatMessage, 'englishTranslation' | 'matchedPhraseId'>>
  ) => void;
  onClearMessages: () => void;
  onPlaySignPhrase: (phraseId: string) => void;
  onNavigate: (dest: NavDestination) => void;
}

export const MessagesScreen: React.FC<MessagesScreenProps> = ({
  avatarId,
  displayName,
  messages,
  onAddMessage,
  onUpdateMessage,
  onClearMessages,
  onPlaySignPhrase,
  onNavigate,
}) => {
  const [sender, setSender] = useState<'me' | 'partner'>('me');
  const [draft, setDraft] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [busyMsgId, setBusyMsgId] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<{
    msgId?: string;
    text: string;
    fallbackText?: string;
  } | null>(null);

  const speech = useSpeechRecognition({
    language: 'mn-MN',
    onFinalTranscript: (phrase) => {
      setDraft((prev) => (prev.trim() ? `${prev.trim()} ${phrase}` : phrase));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const msg = createChatMessage({
      sender,
      text: draft,
      source: speech.listening ? 'speech' : 'text',
    });
    if (!msg) return;
    onAddMessage(msg);
    setDraft('');
    setFeedbackError(null);
  };

  const handleQuickSend = (item: (typeof QUICK_COMMUNICATION_PHRASES)[number]) => {
    const msg = createChatMessage({
      sender,
      text: item.mongolian,
      englishTranslation: item.english,
      matchedPhraseId: item.matchedPhraseId,
      source: 'quick',
    });
    if (!msg) return;
    onAddMessage(msg);
  };

  const handleTranslateMessage = async (msg: ChatMessage) => {
    setBusyMsgId(msg.id);
    setFeedbackError(null);
    try {
      const result = await interpretText(msg.text, 'interpret');
      onUpdateMessage(msg.id, {
        englishTranslation: result.english || result.mongolian,
        matchedPhraseId: result.matchedPhraseId,
      });
    } catch (err) {
      setFeedbackError({
        msgId: msg.id,
        text:
          err instanceof Error
            ? err.message
            : 'Мессежийг орчуулж чадсангүй.',
      });
    } finally {
      setBusyMsgId(null);
    }
  };

  const handleSpeakMessage = async (msg: ChatMessage) => {
    setBusyMsgId(msg.id);
    setFeedbackError(null);
    try {
      const audio = await synthesizeSpeech({
        text: msg.text,
        gender: avatarId,
        language: 'mn',
      });
      await playBase64Audio(audio.audioBase64, audio.mimeType);
    } catch (err) {
      setFeedbackError({
        msgId: msg.id,
        text:
          err instanceof Error
            ? err.message
            : 'Дуугаар уншуулж чадсангүй.',
        fallbackText: msg.text,
      });
    } finally {
      setBusyMsgId(null);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[var(--tl-canvas)] text-[var(--tl-text-primary)] pb-24 md:pb-10">
      <AppHeader
        active="profile"
        selectedAvatar={avatarId}
        onNavigate={onNavigate}
      />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Мессеж ба харилцаа
            </h1>
            <p className="mt-1 text-sm text-[var(--tl-text-muted)]">
              Биечлэн уулзахдаа хоёр тал ээлжлэн бичих болон дуугаар уншуулах боломжтой. Бүх мессеж энэ төхөөрөмж дээр хадгалагдана.
            </p>
          </div>

          {messages.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--tl-border)] text-xs font-medium text-[var(--tl-text-muted)] hover:text-red-300 hover:border-red-400/50 inline-flex items-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Цэвэрлэх</span>
            </button>
          )}

          {confirmClear && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearMessages();
                  setConfirmClear(false);
                }}
                className="min-h-[40px] px-3.5 rounded-lg bg-red-500 hover:bg-red-400 text-white text-xs font-semibold"
              >
                Бүгдийг устгах
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[40px] px-3 rounded-lg bg-[var(--tl-surface)] border border-[var(--tl-border)] text-xs text-slate-200"
              >
                Болих
              </button>
            </div>
          )}
        </div>

        {/* Quick One-Tap Accessible Phrases */}
        <section
          aria-label="Түргэн хариу хэллэгүүд"
          className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible"
        >
          {QUICK_COMMUNICATION_PHRASES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleQuickSend(item)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[var(--tl-surface)] hover:bg-[var(--tl-surface-elevated)] border border-[var(--tl-border)] text-xs sm:text-sm font-medium text-[var(--tl-text-primary)] whitespace-nowrap shrink-0 transition-colors"
            >
              {item.mongolian}
            </button>
          ))}
        </section>

        {/* Thread Area */}
        <section
          aria-label="Харилцааны мессежүүд"
          className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-4 sm:p-5 min-h-[240px] max-h-[420px] overflow-y-auto space-y-4"
        >
          {messages.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="font-display text-base font-semibold text-white">
                Одоогоор мессеж алга
              </p>
              <p className="text-sm text-[var(--tl-text-muted)] max-w-sm mx-auto">
                Дээрх түргэн хэллэгүүдээс дарах эсвэл доор өөрийн мессежээ бичиж харилцаагаа эхлүүлээрэй.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMe = msg.sender === 'me';
              const isBusy = busyMsgId === msg.id;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  <p className="text-xs text-[var(--tl-text-muted)] mb-1 tabular-nums px-1">
                    {isMe ? displayName || 'Би' : 'Харилцагч'} · {formatTimeHm(msg.createdAtIso)}
                  </p>
                  <div
                    className={`max-w-[92%] sm:max-w-[78%] rounded-2xl px-4 py-3 border space-y-2 break-words ${
                      isMe
                        ? 'bg-[var(--tl-surface-elevated)] border-[var(--tl-accent)]/45 text-white'
                        : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-white'
                    }`}
                  >
                    <p className="text-base leading-relaxed">{msg.text}</p>
                    {msg.englishTranslation && (
                      <p className="text-xs sm:text-sm text-[var(--tl-text-muted)] pt-1.5 border-t border-[var(--tl-border)]/70">
                        {msg.englishTranslation}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSpeakMessage(msg)}
                        className="min-h-[34px] px-2.5 rounded-lg bg-[var(--tl-canvas)] hover:bg-slate-800 border border-[var(--tl-border)] text-xs font-medium text-[var(--tl-text-secondary)] inline-flex items-center gap-1.5 disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5 text-[var(--tl-accent)]" aria-hidden="true" />
                        )}
                        <span>Сонсох</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleTranslateMessage(msg)}
                        className="min-h-[34px] px-2.5 rounded-lg bg-[var(--tl-canvas)] hover:bg-slate-800 border border-[var(--tl-border)] text-xs font-medium text-[var(--tl-text-secondary)] inline-flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Languages className="w-3.5 h-3.5 text-[var(--tl-accent)]" aria-hidden="true" />
                        <span>Орчуулах</span>
                      </button>

                      {msg.matchedPhraseId && (
                        <button
                          type="button"
                          onClick={() => onPlaySignPhrase(msg.matchedPhraseId!)}
                          className="min-h-[34px] px-2.5 rounded-lg bg-[var(--tl-accent-strong)]/15 hover:bg-[var(--tl-accent-strong)]/25 border border-[var(--tl-accent)]/40 text-xs font-medium text-[var(--tl-accent)] inline-flex items-center gap-1.5"
                        >
                          <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                          <span>Дохиогоор харах</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </section>

        {(feedbackError || speech.errorMessage) && (
          <div
            role="alert"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-amber-500/10 border border-amber-400/35 px-4 py-3 text-sm text-amber-200"
          >
            <span>{feedbackError?.text || speech.errorMessage}</span>
            {feedbackError?.fallbackText && (
              <button
                type="button"
                onClick={() =>
                  speakWithBrowserVoice(feedbackError.fallbackText!, 'mn-MN')
                }
                className="min-h-[38px] px-3 rounded-lg bg-[var(--tl-surface)] border border-[var(--tl-border)] text-xs font-medium text-white whitespace-nowrap shrink-0"
              >
                Төхөөрөмжийн дуугаар унших
              </button>
            )}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-[var(--tl-text-muted)]">
              Бичиж буй хүн:
            </span>
            <div
              role="group"
              aria-label="Бичиж буй хүн"
              className="inline-flex p-1 rounded-lg bg-[var(--tl-canvas)] border border-[var(--tl-border)]"
            >
              <button
                type="button"
                aria-pressed={sender === 'me'}
                onClick={() => setSender('me')}
                className={`min-h-[36px] px-3 rounded-md text-xs font-medium whitespace-nowrap ${
                  sender === 'me'
                    ? 'bg-[var(--tl-surface-elevated)] text-white'
                    : 'text-[var(--tl-text-muted)] hover:text-white'
                }`}
              >
                {displayName || 'Би'}
              </button>
              <button
                type="button"
                aria-pressed={sender === 'partner'}
                onClick={() => setSender('partner')}
                className={`min-h-[36px] px-3 rounded-md text-xs font-medium whitespace-nowrap ${
                  sender === 'partner'
                    ? 'bg-[var(--tl-surface-elevated)] text-white'
                    : 'text-[var(--tl-text-muted)] hover:text-white'
                }`}
              >
                Харилцагч
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={speech.listening ? speech.stop : speech.start}
              aria-label={speech.listening ? 'Микрофон зогсоох' : 'Ярьж бичих'}
              aria-pressed={speech.listening}
              className={`min-h-[48px] min-w-[48px] rounded-xl border inline-flex items-center justify-center shrink-0 transition-colors ${
                speech.listening
                  ? 'bg-red-500 border-red-400 text-white'
                  : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-accent)] hover:border-[var(--tl-border-strong)]'
              }`}
            >
              {speech.listening ? (
                <MicOff className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Mic className="w-5 h-5" aria-hidden="true" />
              )}
            </button>

            <label htmlFor="message-draft-input" className="sr-only">
              Мессеж бичих
            </label>
            <input
              id="message-draft-input"
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={
                speech.listening
                  ? 'Сонсож байна…'
                  : 'Мессеж бичих…'
              }
              className="flex-1 min-w-0 min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] focus:border-[var(--tl-accent)] text-base text-white placeholder:text-slate-500 outline-none"
            />

            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Мессеж илгээх"
              className="min-h-[48px] min-w-[48px] px-4 sm:px-5 py-2.5 rounded-xl bg-[var(--tl-accent-strong)] hover:bg-[var(--tl-accent)] disabled:opacity-50 text-[var(--tl-accent-ink)] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Илгээх</span>
            </button>
          </div>
        </form>
      </main>
    </div>
  );
};
