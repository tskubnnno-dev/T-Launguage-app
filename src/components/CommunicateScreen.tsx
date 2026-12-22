import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  FileAudio,
  Loader2,
  Mic,
  MicOff,
  Play,
  Square,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AvatarId,
  BilingualPhrase,
  DATASET_DISCLAIMER,
  getPhraseById,
} from '../data/signLibrary';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import {
  blobToBase64,
  interpretText,
  InterpretResponse,
  playBase64Audio,
  speakWithBrowserVoice,
  stopActiveAudio,
  transcribeMediaBase64,
} from '../utils/aiClient';
import {
  CaptionEntry,
  CaptionLanguage,
  formatTimeHm,
  matchPhraseFromText,
  validateMediaFile,
} from '../utils/communication';
import { SignCanvas } from '../three/SignCanvas';
import { AppHeader, NavDestination } from './AppHeader';

interface CommunicateScreenProps {
  initialTab?: 'live' | 'media';
  avatarId: AvatarId;
  activePhrase: BilingualPhrase;
  onSelectPhrase: (phraseId: string) => void;
  onOpenFullDemo: (phraseId: string) => void;
  onNavigate: (dest: NavDestination) => void;
}

export const CommunicateScreen: React.FC<CommunicateScreenProps> = ({
  initialTab = 'live',
  avatarId,
  activePhrase,
  onSelectPhrase,
  onOpenFullDemo,
  onNavigate,
}) => {
  const [tab, setTab] = useState<'live' | 'media'>(initialTab);
  const [language, setLanguage] = useState<CaptionLanguage>('mn-MN');
  const [inputText, setInputText] = useState('');
  const [captions, setCaptions] = useState<CaptionEntry[]>([]);

  // Interpretation & translation state
  const [interpretResult, setInterpretResult] = useState<InterpretResponse | null>(null);
  const [interpreting, setInterpreting] = useState(false);
  const [interpretError, setInterpretError] = useState<string | null>(null);

  // Local immediate phrase match (only when genuinely matched)
  const localMatch = matchPhraseFromText(inputText);
  const matchedPhraseId =
    interpretResult !== null
      ? interpretResult.matchedPhraseId
      : inputText.trim()
        ? localMatch?.id ?? null
        : activePhrase.id;
  const matchedPhrase = matchedPhraseId ? getPhraseById(matchedPhraseId) : null;

  // TTS playback state
  const [speaking, setSpeaking] = useState(false);
  const [ttsError, setTtsError] = useState<string | null>(null);

  // Audio recording (for MediaRecorder -> /api/transcribe)
  const [recordingClip, setRecordingClip] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [mediaTranscript, setMediaTranscript] = useState('');
  const [mediaFileName, setMediaFileName] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [showAvatarPanel, setShowAvatarPanel] = useState(true);

  const speech = useSpeechRecognition({
    language,
    onFinalTranscript: (phrase) => {
      const entry: CaptionEntry = {
        id: `cap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        text: phrase,
        language,
        speakerLabel: language === 'mn-MN' ? 'Яриа (MN)' : 'Speech (EN)',
        createdAtIso: new Date().toISOString(),
      };
      setCaptions((prev) => [...prev.slice(-30), entry]);
      setInputText((prev) => (prev.trim() ? `${prev.trim()} ${phrase}` : phrase));
      setInterpretResult(null);
      setInterpretError(null);
    },
  });

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    return () => {
      stopActiveAudio();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const handleInterpret = async (sourceText: string, mode: 'interpret' | 'summarize' = 'interpret') => {
    const cleaned = sourceText.trim();
    if (!cleaned) {
      setInterpretError('Орчуулах эсвэл тайлбарлах текстээ эхлээд оруулна уу.');
      return;
    }

    setInterpreting(true);
    setInterpretError(null);
    try {
      const result = await interpretText(cleaned, mode);
      setInterpretResult(result);
      if (result.matchedPhraseId) {
        onSelectPhrase(result.matchedPhraseId);
      }
    } catch (err) {
      setInterpretError(
        err instanceof Error
          ? err.message
          : 'Орчуулгыг гүйцэтгэж чадсангүй. Дахин оролдоно уу.'
      );
    } finally {
      setInterpreting(false);
    }
  };

  const handleSpeak = async (textToSpeak: string) => {
    const cleaned = textToSpeak.trim();
    if (!cleaned) {
      setTtsError('Уншуулах текстээ оруулна уу.');
      return;
    }

    if (speaking) {
      stopActiveAudio();
      setSpeaking(false);
      return;
    }

    setTtsError(null);
    setSpeaking(true);
    try {
      const audio = await synthesizeSpeechForCurrent();
      await playBase64Audio(audio.audioBase64, audio.mimeType, 1, () => {
        setSpeaking(false);
      });
    } catch (err) {
      setSpeaking(false);
      setTtsError(
        err instanceof Error
          ? err.message
          : 'Дуу үүсгэж чадсангүй. Төхөөрөмжийн дууг ашиглаж болно.'
      );
    }

    async function synthesizeSpeechForCurrent() {
      const { synthesizeSpeech } = await import('../utils/aiClient');
      return synthesizeSpeech({
        text: cleaned,
        gender: avatarId,
        language: language === 'en-US' ? 'en' : 'mn',
      });
    }
  };

  const handleDeviceVoice = (textToSpeak: string) => {
    const cleaned = textToSpeak.trim();
    if (!cleaned) return;
    setTtsError(null);
    setSpeaking(true);
    const ok = speakWithBrowserVoice(cleaned, language, 1, () => setSpeaking(false));
    if (!ok) {
      setSpeaking(false);
      setTtsError('Энэ хөтөч төхөөрөмжийн дуугаар уншихыг дэмжихгүй байна.');
    }
  };

  const handleToggleClipRecord = async () => {
    if (recordingClip) {
      mediaRecorderRef.current?.stop();
      setRecordingClip(false);
      return;
    }

    setMediaError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMediaError('Таны төхөөрөмж дуу бичихийг дэмжихгүй байна. Файл оруулж хөрвүүлнэ үү.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeCandidate = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
      const recorder = mimeCandidate
        ? new MediaRecorder(stream, { mimeType: mimeCandidate })
        : new MediaRecorder(stream);

      recordedChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(recordedChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size === 0) return;

        setTranscribing(true);
        setMediaError(null);
        try {
          const base64 = await blobToBase64(blob);
          const result = await transcribeMediaBase64({
            data: base64,
            mimeType: blob.type || 'audio/webm',
            language: language === 'mn-MN' ? 'mn' : 'en',
          });
          if (result.transcript) {
            setMediaTranscript(result.transcript);
            setInputText(result.transcript);
            setCaptions((prev) => [
              ...prev.slice(-30),
              {
                id: `clip_${Date.now()}`,
                text: result.transcript,
                language,
                speakerLabel: 'Бичсэн яриа',
                createdAtIso: new Date().toISOString(),
              },
            ]);
          } else {
            setMediaError(result.message || 'Бичлэгт тод яриа олдсонгүй.');
          }
        } catch (err) {
          setMediaError(
            err instanceof Error
              ? err.message
              : 'Дуу бичлэгийг текст болгож чадсангүй.'
          );
        } finally {
          setTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordingClip(true);
    } catch {
      setMediaError(
        'Микрофоны зөвшөөрөл хаалттай эсвэл төхөөрөмж олдсонгүй.'
      );
    }
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validation = validateMediaFile(file);
    if (!validation.ok) {
      setMediaError(validation.error);
      return;
    }

    setMediaError(null);
    setMediaFileName(file.name);
    setTranscribing(true);
    try {
      const base64 = await blobToBase64(file);
      const result = await transcribeMediaBase64({
        data: base64,
        mimeType: file.type || 'audio/mp3',
        language: 'auto',
      });
      if (result.transcript) {
        setMediaTranscript(result.transcript);
        setInputText(result.transcript);
        setInterpretResult(null);
      } else {
        setMediaTranscript('');
        setMediaError(result.message || 'Энэ файлд тод яриа олдсонгүй.');
      }
    } catch (err) {
      setMediaError(
        err instanceof Error
          ? err.message
          : 'Файлыг хадмал болгож чадсангүй. Дахин оролдоно уу.'
      );
    } finally {
      setTranscribing(false);
    }
  };

  const activeTextForSpeech = inputText.trim() || interpretResult?.mongolian || '';

  return (
    <div className="min-h-screen w-full bg-[var(--tl-canvas)] text-[var(--tl-text-primary)] pb-24 md:pb-10">
      <AppHeader
        active="translate"
        selectedAvatar={avatarId}
        onNavigate={onNavigate}
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Heading & Clean Mode Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Харилцах ба орчуулах
            </h1>
            <p className="mt-1 text-sm text-[var(--tl-text-muted)]">
              Яриаг хадмал болгох, текстийг дуугаар уншуулах болон дохионы дүрслэл үзэх.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Харилцааны горим"
            className="inline-flex p-1 rounded-xl bg-[var(--tl-surface-muted)] border border-[var(--tl-border)] self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'live'}
              onClick={() => setTab('live')}
              className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                tab === 'live'
                  ? 'bg-[var(--tl-surface-elevated)] text-white'
                  : 'text-[var(--tl-text-muted)] hover:text-white'
              }`}
            >
              Шууд харилцах
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'media'}
              onClick={() => setTab('media')}
              className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                tab === 'media'
                  ? 'bg-[var(--tl-surface-elevated)] text-white'
                  : 'text-[var(--tl-text-muted)] hover:text-white'
              }`}
            >
              Видео / аудио хадмал
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 cols: Speech/Text/Media workspace */}
          <div className="lg:col-span-7 space-y-5">
            {tab === 'live' ? (
              <>
                {/* Live Captions Box */}
                <section
                  aria-label="Бодит цагийн хадмал"
                  className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-display text-base font-semibold text-white">
                      Шууд яриа → хадмал
                    </h2>
                    <div
                      role="group"
                      aria-label="Ярианы хэл"
                      className="inline-flex p-1 rounded-lg bg-[var(--tl-canvas)] border border-[var(--tl-border)]"
                    >
                      <button
                        type="button"
                        aria-pressed={language === 'mn-MN'}
                        onClick={() => {
                          if (speech.listening) speech.stop();
                          setLanguage('mn-MN');
                        }}
                        className={`min-h-[36px] px-3 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                          language === 'mn-MN'
                            ? 'bg-[var(--tl-surface-elevated)] text-white'
                            : 'text-[var(--tl-text-muted)] hover:text-white'
                        }`}
                      >
                        Монгол
                      </button>
                      <button
                        type="button"
                        aria-pressed={language === 'en-US'}
                        onClick={() => {
                          if (speech.listening) speech.stop();
                          setLanguage('en-US');
                        }}
                        className={`min-h-[36px] px-3 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                          language === 'en-US'
                            ? 'bg-[var(--tl-surface-elevated)] text-white'
                            : 'text-[var(--tl-text-muted)] hover:text-white'
                        }`}
                      >
                        Англи
                      </button>
                    </div>
                  </div>

                  {/* Primary microphone actions */}
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={speech.listening ? speech.stop : speech.start}
                      aria-pressed={speech.listening}
                      className={`min-h-[50px] px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                        speech.listening
                          ? 'bg-red-500 hover:bg-red-400 text-white'
                          : 'bg-[var(--tl-accent-strong)] hover:bg-[var(--tl-accent)] text-[var(--tl-accent-ink)]'
                      }`}
                    >
                      {speech.listening ? (
                        <>
                          <MicOff className="w-4 h-4" aria-hidden="true" />
                          <span>Сонсохыг зогсоох</span>
                        </>
                      ) : (
                        <>
                          <Mic className="w-4 h-4" aria-hidden="true" />
                          <span>Шууд хадмал эхлэх</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleClipRecord}
                      disabled={transcribing}
                      className={`min-h-[50px] px-4 py-2.5 rounded-xl border text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap disabled:opacity-60 ${
                        recordingClip
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-text-primary)] hover:border-[var(--tl-border-strong)]'
                      }`}
                    >
                      {transcribing ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          <span>Хөрвүүлж байна…</span>
                        </>
                      ) : recordingClip ? (
                        <>
                          <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                          <span>Бичлэг дуусгах</span>
                        </>
                      ) : (
                        <>
                          <FileAudio className="w-4 h-4 text-[var(--tl-accent)]" aria-hidden="true" />
                          <span>Богино дуу бичиж хөрвүүлэх</span>
                        </>
                      )}
                    </button>
                  </div>

                  {(speech.errorMessage || mediaError) && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl bg-amber-500/10 border border-amber-400/35 px-4 py-3 text-sm text-amber-200"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{speech.errorMessage || mediaError}</span>
                    </div>
                  )}

                  {/* High-legibility caption stream */}
                  <div
                    aria-live="polite"
                    className="min-h-[112px] max-h-52 overflow-y-auto rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] p-4 space-y-2.5"
                  >
                    {captions.length === 0 && !speech.interimText ? (
                      <p className="text-sm text-[var(--tl-text-muted)]">
                        {speech.listening
                          ? 'Сонсож байна. Ярьж эхэлмэгц хадмал энд шууд харагдана.'
                          : '“Шууд хадмал эхлэх” дарж яриагаа бодит цагт унших эсвэл доор текст бичнэ үү.'}
                      </p>
                    ) : (
                      <>
                        {captions.map((entry) => (
                          <div key={entry.id} className="space-y-0.5">
                            <p className="text-xs text-[var(--tl-text-muted)] tabular-nums">
                              {entry.speakerLabel} · {formatTimeHm(entry.createdAtIso)}
                            </p>
                            <p className="text-base sm:text-lg font-medium text-white leading-snug">
                              {entry.text}
                            </p>
                          </div>
                        ))}
                        {speech.interimText && (
                          <p className="text-base sm:text-lg text-[var(--tl-accent)] leading-snug">
                            {speech.interimText}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                </section>

                {/* Text <-> Speech & Sign Interpretation */}
                <section className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="comm-input-text"
                      className="font-display text-base font-semibold text-white"
                    >
                      Текст → яриа ба орчуулга
                    </label>
                    {inputText && (
                      <button
                        type="button"
                        onClick={() => {
                          setInputText('');
                          setInterpretResult(null);
                          setInterpretError(null);
                          setTtsError(null);
                        }}
                        className="text-xs font-medium text-[var(--tl-text-muted)] hover:text-white min-h-[36px] px-2"
                      >
                        Цэвэрлэх
                      </button>
                    )}
                  </div>

                  <textarea
                    id="comm-input-text"
                    rows={3}
                    value={inputText}
                    onChange={(e) => {
                      setInputText(e.target.value);
                      setInterpretResult(null);
                      setInterpretError(null);
                    }}
                    placeholder="Хэлэх эсвэл орчуулах текстээ монгол эсвэл англиар бичнэ үү…"
                    className="w-full rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] focus:border-[var(--tl-accent)] px-4 py-3 text-base text-white placeholder:text-slate-500 outline-none resize-y leading-relaxed"
                  />

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => handleInterpret(inputText, 'interpret')}
                      disabled={interpreting || !inputText.trim()}
                      className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[var(--tl-accent-strong)] hover:bg-[var(--tl-accent)] disabled:opacity-50 text-[var(--tl-accent-ink)] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                    >
                      {interpreting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          <span>Орчуулж байна…</span>
                        </>
                      ) : (
                        <span>Орчуулж тайлбарлах</span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSpeak(activeTextForSpeech)}
                      disabled={!activeTextForSpeech}
                      className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[var(--tl-surface-elevated)] hover:bg-slate-700 disabled:opacity-50 border border-[var(--tl-border)] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                    >
                      {speaking ? (
                        <>
                          <VolumeX className="w-4 h-4 text-[var(--tl-accent)]" aria-hidden="true" />
                          <span>Зогсоох</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-4 h-4 text-[var(--tl-accent)]" aria-hidden="true" />
                          <span>Дуугаар уншуулах</span>
                        </>
                      )}
                    </button>
                  </div>

                  {ttsError && (
                    <div
                      role="alert"
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-amber-500/10 border border-amber-400/35 px-4 py-3 text-sm text-amber-200"
                    >
                      <span>{ttsError}</span>
                      <button
                        type="button"
                        onClick={() => handleDeviceVoice(activeTextForSpeech)}
                        className="min-h-[38px] px-3 rounded-lg bg-[var(--tl-surface)] border border-[var(--tl-border)] text-xs font-medium text-white whitespace-nowrap shrink-0"
                      >
                        Төхөөрөмжийн дуугаар унших
                      </button>
                    </div>
                  )}

                  {interpretError && (
                    <div
                      role="alert"
                      className="rounded-xl bg-red-500/10 border border-red-400/35 px-4 py-3 text-sm text-red-200"
                    >
                      {interpretError}
                    </div>
                  )}

                  {interpretResult && (
                    <div className="rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] p-4 space-y-2.5">
                      <div>
                        <p className="text-xs text-[var(--tl-text-muted)]">Монгол</p>
                        <p className="text-base font-semibold text-white">
                          {interpretResult.mongolian}
                        </p>
                      </div>
                      {interpretResult.english && (
                        <div>
                          <p className="text-xs text-[var(--tl-text-muted)]">Англи</p>
                          <p className="text-base text-[var(--tl-text-secondary)]">
                            {interpretResult.english}
                          </p>
                        </div>
                      )}
                      {interpretResult.summaryMn && (
                        <div className="pt-2 border-t border-[var(--tl-border)]">
                          <p className="text-xs text-[var(--tl-accent)] font-medium">
                            Гол санаа
                          </p>
                          <p className="text-sm text-[var(--tl-text-secondary)] mt-0.5">
                            {interpretResult.summaryMn}
                          </p>
                        </div>
                      )}
                      <p className="pt-2 border-t border-[var(--tl-border)] text-xs text-[var(--tl-text-muted)]">
                        {interpretResult.signNoteMn}
                      </p>
                    </div>
                  )}
                </section>
              </>
            ) : (
              /* Media / Video & Audio Comprehension tab */
              <section className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-5 sm:p-6 space-y-5">
                <div>
                  <h2 className="font-display text-lg font-semibold text-white">
                    Видео болон дууны бичлэгийг ойлгох
                  </h2>
                  <p className="mt-1 text-sm text-[var(--tl-text-muted)] leading-relaxed">
                    Бусад платформоос хадгалсан аудио эсвэл богино видео бичлэг (12 МБ хүртэл) оруулан хадмал текст болон товч утгыг гаргаарай.
                  </p>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*,video/*"
                  onChange={handleUploadFile}
                  className="sr-only"
                  aria-label="Аудио эсвэл видео файл сонгох"
                />

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={transcribing}
                    className="min-h-[50px] px-5 py-2.5 rounded-xl bg-[var(--tl-accent-strong)] hover:bg-[var(--tl-accent)] disabled:opacity-50 text-[var(--tl-accent-ink)] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                  >
                    {transcribing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>Хөрвүүлж байна…</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" aria-hidden="true" />
                        <span>Аудио эсвэл видео сонгох</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleClipRecord}
                    disabled={transcribing}
                    className="min-h-[50px] px-5 py-2.5 rounded-xl bg-[var(--tl-canvas)] hover:bg-[var(--tl-surface-elevated)] border border-[var(--tl-border)] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                  >
                    {recordingClip ? (
                      <>
                        <Square className="w-4 h-4 fill-current text-amber-300" aria-hidden="true" />
                        <span>Бичлэг дуусгах</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-4 h-4 text-[var(--tl-accent)]" aria-hidden="true" />
                        <span>Яриа бичиж оруулах</span>
                      </>
                    )}
                  </button>
                </div>

                {mediaFileName && !mediaError && (
                  <p className="text-xs text-[var(--tl-text-muted)]">
                    Сонгосон файл: {mediaFileName}
                  </p>
                )}

                {mediaError && (
                  <div
                    role="alert"
                    className="rounded-xl bg-amber-500/10 border border-amber-400/35 px-4 py-3 text-sm text-amber-200"
                  >
                    {mediaError}
                  </div>
                )}

                <div className="space-y-2">
                  <label
                    htmlFor="media-transcript-box"
                    className="text-sm font-semibold text-white block"
                  >
                    Хадмал текст (эсвэл шууд хуулж тавина уу)
                  </label>
                  <textarea
                    id="media-transcript-box"
                    rows={5}
                    value={mediaTranscript}
                    onChange={(e) => {
                      setMediaTranscript(e.target.value);
                      setInputText(e.target.value);
                    }}
                    placeholder="Бичлэгээс гаргасан хадмал энд харагдана. Мөн өөр платформын текст, хадмалыг шууд энд буулгаж болно…"
                    className="w-full rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] focus:border-[var(--tl-accent)] px-4 py-3 text-base text-white placeholder:text-slate-500 outline-none resize-y leading-relaxed"
                  />
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={interpreting || !mediaTranscript.trim()}
                    onClick={() => handleInterpret(mediaTranscript, 'summarize')}
                    className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[var(--tl-accent-strong)] hover:bg-[var(--tl-accent)] disabled:opacity-50 text-[var(--tl-accent-ink)] text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    {interpreting ? 'Тайлбарлаж байна…' : 'Орчуулж товчлох'}
                  </button>
                  <button
                    type="button"
                    disabled={!mediaTranscript.trim()}
                    onClick={() => handleSpeak(mediaTranscript)}
                    className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[var(--tl-surface-elevated)] hover:bg-slate-700 disabled:opacity-50 border border-[var(--tl-border)] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                  >
                    <Volume2 className="w-4 h-4 text-[var(--tl-accent)]" aria-hidden="true" />
                    <span>Дуугаар сонсох</span>
                  </button>
                </div>

                {interpretError && (
                  <div
                    role="alert"
                    className="rounded-xl bg-red-500/10 border border-red-400/35 px-4 py-3 text-sm text-red-200"
                  >
                    {interpretError}
                  </div>
                )}

                {interpretResult && (
                  <div className="rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] p-4 space-y-2.5">
                    {interpretResult.summaryMn && (
                      <div>
                        <p className="text-xs font-medium text-[var(--tl-accent)]">
                          Товч утга
                        </p>
                        <p className="text-base font-semibold text-white mt-0.5 leading-relaxed">
                          {interpretResult.summaryMn}
                        </p>
                      </div>
                    )}
                    <div>
                      <p className="text-xs text-[var(--tl-text-muted)]">Монгол орчуулга</p>
                      <p className="text-sm text-[var(--tl-text-secondary)] mt-0.5 leading-relaxed">
                        {interpretResult.mongolian}
                      </p>
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Right 5 cols: Contextual 3D Sign Representation */}
          <aside className="lg:col-span-5 rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[var(--tl-border)]">
              <div className="min-w-0">
                <h2 className="font-display text-base font-semibold text-white truncate">
                  Дохионы хэлний дүрслэл
                </h2>
                <p className="text-xs text-[var(--tl-text-muted)]">
                  {matchedPhrase ? 'Туршилтын дохио · бүрэн баталгаажаагүй' : 'Одоогоор тохирох дохиогүй'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAvatarPanel((v) => !v)}
                className="min-h-[38px] px-3 rounded-lg bg-[var(--tl-canvas)] border border-[var(--tl-border)] text-xs font-medium text-[var(--tl-text-secondary)] hover:text-white whitespace-nowrap shrink-0"
              >
                {showAvatarPanel ? 'Нуух' : 'Харах'}
              </button>
            </div>

            {showAvatarPanel && (
              matchedPhrase ? (
                <div>
                  <div className="h-[320px] w-full bg-[#111926]">
                    <SignCanvas
                      avatarId={avatarId}
                      phrase={matchedPhrase}
                      isPlaying={true}
                      speed={1}
                      replayNonce={0}
                      cameraFraming="sign"
                    />
                  </div>
                  <div className="p-4 sm:p-5 space-y-3 border-t border-[var(--tl-border)]">
                    <div>
                      <p className="text-base font-semibold text-white">
                        {matchedPhrase.mongolian}
                      </p>
                      <p className="text-sm text-[var(--tl-text-muted)] mt-0.5">
                        {matchedPhrase.english}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenFullDemo(matchedPhrase.id)}
                      className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[var(--tl-surface-elevated)] hover:bg-slate-700 border border-[var(--tl-border)] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Play className="w-4 h-4 fill-current text-[var(--tl-accent)]" aria-hidden="true" />
                      <span>Бүтэн дэлгэцээр тоглуулах</span>
                    </button>
                    <p className="text-xs text-[var(--tl-text-muted)] leading-relaxed">
                      {DATASET_DISCLAIMER}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-6 space-y-3">
                  <p className="text-base font-semibold text-white">
                    Энэ өгүүлбэрт баталгаажсан дохио одоогоор алга
                  </p>
                  <p className="text-sm text-[var(--tl-text-secondary)] leading-relaxed">
                    Алдаатай дохио харуулахгүйн тулд та энэ текстийн хадмал болон
                    орчуулгыг шууд уншиж харилцаарай. Одоогоор мэндчилгээ, талархал,
                    өглөөний мэнд, танилцах, тусламж гэсэн 5 үндсэн дохио бэлэн байна.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('academy')}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--tl-canvas)] hover:bg-[var(--tl-surface-elevated)] border border-[var(--tl-border)] text-sm font-medium text-[var(--tl-accent)] transition-colors"
                  >
                    Бэлэн хэллэгүүд үзэх
                  </button>
                </div>
              )
            )}
          </aside>
        </div>
      </main>
    </div>
  );
};
