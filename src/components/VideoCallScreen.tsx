import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Captions,
  CaptionsOff,
  Mic,
  MicOff,
  PhoneOff,
  UserCheck,
} from 'lucide-react';
import {
  AvatarId,
  BILINGUAL_PHRASES,
  BilingualPhrase,
  DATASET_DISCLAIMER,
  getPhraseById,
} from '../data/signLibrary';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import {
  CaptionEntry,
  CaptionLanguage,
  formatTimeHm,
  matchPhraseFromText,
} from '../utils/communication';
import { SignCanvas } from '../three/SignCanvas';
import { AppHeader, NavDestination } from './AppHeader';
import { AvatarPortrait } from './AvatarPortrait';

interface VideoCallScreenProps {
  avatarId: AvatarId;
  activePhrase: BilingualPhrase;
  onSelectPhrase: (phraseId: string) => void;
  onEndCall: () => void;
  onNavigate: (dest: NavDestination) => void;
}

export const VideoCallScreen: React.FC<VideoCallScreenProps> = ({
  avatarId,
  activePhrase,
  onSelectPhrase,
  onEndCall,
  onNavigate,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [inCall, setInCall] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [micEnabled, setMicEnabled] = useState(false);
  const [captionsEnabled, setCaptionsEnabled] = useState(true);
  const [showSignPane, setShowSignPane] = useState(true);
  const [captionLanguage, setCaptionLanguage] = useState<CaptionLanguage>('mn-MN');
  const [captions, setCaptions] = useState<CaptionEntry[]>([]);
  const [manualCaption, setManualCaption] = useState('');
  const [matchedPhraseId, setMatchedPhraseId] = useState<string | null>(activePhrase.id);

  const speech = useSpeechRecognition({
    language: captionLanguage,
    onFinalTranscript: (text) => {
      setCaptions((prev) => [
        ...prev.slice(-20),
        {
          id: `vcap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          text,
          language: captionLanguage,
          speakerLabel: captionLanguage === 'mn-MN' ? 'Яриа' : 'Speech',
          createdAtIso: new Date().toISOString(),
        },
      ]);
      const match = matchPhraseFromText(text);
      if (match) {
        setMatchedPhraseId(match.id);
        onSelectPhrase(match.id);
      }
    },
  });

  const stopCameraTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'Энэ төхөөрөмж эсвэл хөтөч камер ашиглахыг дэмжихгүй байна. Хадмал болон дохионы хэсгийг үргэлжлүүлэн ашиглаж болно.'
      );
      setCameraEnabled(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraEnabled(true);
    } catch {
      setCameraEnabled(false);
      setCameraError(
        'Камер олдсонгүй эсвэл зөвшөөрөл хаалттай байна. Хөтчийн тохиргооноос камераа зөвшөөрөөд дахин оролдоно уу.'
      );
    }
  }, []);

  useEffect(() => {
    return () => {
      stopCameraTracks();
    };
  }, [stopCameraTracks]);

  const handleToggleCamera = () => {
    if (cameraEnabled) {
      stopCameraTracks();
      setCameraEnabled(false);
      setCameraError(null);
    } else {
      void startCamera();
    }
  };

  const handleToggleMic = () => {
    if (micEnabled || speech.listening) {
      speech.stop();
      setMicEnabled(false);
    } else {
      speech.start();
      setMicEnabled(true);
      setCaptionsEnabled(true);
    }
  };

  const handleSendManualCaption = (e: React.FormEvent) => {
    e.preventDefault();
    const text = manualCaption.trim();
    if (!text) return;
    setCaptions((prev) => [
      ...prev.slice(-20),
      {
        id: `mcap_${Date.now()}`,
        text,
        language: captionLanguage,
        speakerLabel: 'Бичсэн хадмал',
        createdAtIso: new Date().toISOString(),
      },
    ]);
    const match = matchPhraseFromText(text);
    if (match) {
      setMatchedPhraseId(match.id);
      onSelectPhrase(match.id);
    }
    setManualCaption('');
  };

  const handleEndCall = () => {
    stopCameraTracks();
    speech.stop();
    setCameraEnabled(false);
    setMicEnabled(false);
    setInCall(false);
  };

  const latestCaption = captions[captions.length - 1];
  const displayPhrase = matchedPhraseId ? getPhraseById(matchedPhraseId) : activePhrase;

  if (!inCall) {
    return (
      <div className="min-h-screen w-full bg-[var(--tl-canvas)] text-[var(--tl-text-primary)] pb-24 md:pb-10">
        <AppHeader active="translate" selectedAvatar={avatarId} onNavigate={onNavigate} />
        <main className="max-w-xl mx-auto px-4 sm:px-6 py-16 text-center space-y-5">
          <h1 className="font-display text-3xl font-bold text-white">
            Видео дуудлага дууслаа
          </h1>
          <p className="text-base text-[var(--tl-text-secondary)]">
            Камер болон микрофон унтарсан байна. Хадгалсан хадмал текст байвал
            харилцах хэсгээс үргэлжлүүлэн ашиглаж болно.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setInCall(true)}
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[var(--tl-accent-strong)] hover:bg-[var(--tl-accent)] text-[var(--tl-accent-ink)] text-sm font-semibold transition-colors"
            >
              Дахин нээх
            </button>
            <button
              type="button"
              onClick={onEndCall}
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[var(--tl-surface)] hover:bg-[var(--tl-surface-elevated)] border border-[var(--tl-border)] text-white text-sm font-medium transition-colors"
            >
              Нүүр рүү буцах
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[var(--tl-canvas)] text-[var(--tl-text-primary)] pb-24 md:pb-10">
      <AppHeader active="translate" selectedAvatar={avatarId} onNavigate={onNavigate} />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Heading */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Видео дуудлага ба шууд хадмал
            </h1>
            <p className="mt-1 text-sm text-[var(--tl-text-muted)]">
              Одоогоор өөрийн камер, микрофон, хадмал болон дохионы дүрслэлийг энэ
              төхөөрөмж дээр туршин ашиглах горим. Алсын хоёр талын дуудлага
              холбох сервер хараахан холбогдоогүй байна.
            </p>
          </div>

          <div
            role="group"
            aria-label="Хадмалын хэл"
            className="inline-flex p-1 rounded-xl bg-[var(--tl-surface-muted)] border border-[var(--tl-border)] self-start shrink-0"
          >
            <button
              type="button"
              aria-pressed={captionLanguage === 'mn-MN'}
              onClick={() => {
                if (speech.listening) speech.stop();
                setCaptionLanguage('mn-MN');
                setMicEnabled(false);
              }}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                captionLanguage === 'mn-MN'
                  ? 'bg-[var(--tl-surface-elevated)] text-white'
                  : 'text-[var(--tl-text-muted)] hover:text-white'
              }`}
            >
              Монгол
            </button>
            <button
              type="button"
              aria-pressed={captionLanguage === 'en-US'}
              onClick={() => {
                if (speech.listening) speech.stop();
                setCaptionLanguage('en-US');
                setMicEnabled(false);
              }}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                captionLanguage === 'en-US'
                  ? 'bg-[var(--tl-surface-elevated)] text-white'
                  : 'text-[var(--tl-text-muted)] hover:text-white'
              }`}
            >
              Англи
            </button>
          </div>
        </div>

        {/* Main Video + Sign Interpreter Grid */}
        <div
          className={`grid grid-cols-1 gap-5 items-stretch ${
            showSignPane ? 'lg:grid-cols-12' : ''
          }`}
        >
          {/* Camera Stage */}
          <section
            aria-label="Таны камер"
            className={`${
              showSignPane ? 'lg:col-span-7' : 'w-full'
            } relative min-h-[340px] sm:min-h-[420px] rounded-2xl overflow-hidden bg-[#111926] border border-[var(--tl-border)] flex flex-col justify-between`}
          >
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`absolute inset-0 w-full h-full object-cover ${
                cameraEnabled ? 'block' : 'hidden'
              }`}
            />

            {!cameraEnabled && (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-4">
                <AvatarPortrait
                  avatarId={avatarId}
                  framing="widget"
                  className="w-24 h-28 rounded-2xl border border-white/10"
                />
                <div className="max-w-sm space-y-2">
                  <p className="font-display text-lg font-semibold text-white">
                    {cameraError ? 'Камер асаах боломжгүй байна' : 'Камер унтарсан байна'}
                  </p>
                  <p className="text-sm text-[var(--tl-text-muted)] leading-relaxed">
                    {cameraError ??
                      'Доорх “Камер асаах” товчийг дарж өөрийн дүрсээ харуулна уу.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleToggleCamera}
                  className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[var(--tl-accent-strong)] hover:bg-[var(--tl-accent)] text-[var(--tl-accent-ink)] text-sm font-semibold transition-colors"
                >
                  Камер асаах
                </button>
              </div>
            )}

            {/* Measured contrast caption scrim overlay */}
            {captionsEnabled && (latestCaption || speech.interimText) && (
              <div className="relative z-10 mt-auto bg-gradient-to-t from-black/90 via-black/75 to-transparent px-5 pt-8 pb-5">
                <p className="text-xs text-slate-300 mb-1 tabular-nums">
                  {speech.interimText
                    ? 'Шууд яриа…'
                    : `${latestCaption.speakerLabel} · ${formatTimeHm(latestCaption.createdAtIso)}`}
                </p>
                <p className="font-display text-lg sm:text-xl font-semibold text-white leading-snug">
                  {speech.interimText || latestCaption.text}
                </p>
              </div>
            )}
          </section>

          {/* Contextual 3D Sign Language Pane */}
          {showSignPane && (
            <aside
              aria-label="Дохионы хэлний дүрслэл"
              className="lg:col-span-5 rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] overflow-hidden flex flex-col"
            >
              <div className="px-4 py-3 border-b border-[var(--tl-border)] flex items-center justify-between gap-2">
                <span className="font-display text-sm font-semibold text-white">
                  Дохионы дүрслэл
                </span>
                <span className="text-xs text-[var(--tl-text-muted)]">
                  Туршилтын дохио
                </span>
              </div>

              <div className="h-[270px] sm:h-[300px] w-full bg-[#111926]">
                <SignCanvas
                  avatarId={avatarId}
                  phrase={displayPhrase}
                  isPlaying={true}
                  speed={1}
                  replayNonce={0}
                  cameraFraming="sign"
                />
              </div>

              <div className="p-4 border-t border-[var(--tl-border)] space-y-2.5">
                <p className="text-sm font-semibold text-white">
                  {displayPhrase.mongolian}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {BILINGUAL_PHRASES.map((phrase) => (
                    <button
                      key={phrase.id}
                      type="button"
                      onClick={() => {
                        setMatchedPhraseId(phrase.id);
                        onSelectPhrase(phrase.id);
                      }}
                      className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                        displayPhrase.id === phrase.id
                          ? 'bg-[var(--tl-accent-strong)] text-[var(--tl-accent-ink)]'
                          : 'bg-[var(--tl-canvas)] text-[var(--tl-text-secondary)] border border-[var(--tl-border)] hover:text-white'
                      }`}
                    >
                      {phrase.shortLabelMn}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[var(--tl-text-muted)] leading-relaxed">
                  {DATASET_DISCLAIMER}
                </p>
              </div>
            </aside>
          )}
        </div>

        {/* Simple, Large Accessible Call Controls */}
        <section
          aria-label="Дуудлагын удирдлага"
          className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-4 flex flex-wrap items-center justify-center gap-3"
        >
          <button
            type="button"
            onClick={handleToggleCamera}
            aria-pressed={cameraEnabled}
            className={`min-h-[50px] px-4 py-2.5 rounded-xl border text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
              cameraEnabled
                ? 'bg-[var(--tl-surface-elevated)] border-[var(--tl-accent)] text-white'
                : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-text-secondary)]'
            }`}
          >
            {cameraEnabled ? (
              <>
                <Camera className="w-4 h-4 text-[var(--tl-accent)]" aria-hidden="true" />
                <span>Камер хаах</span>
              </>
            ) : (
              <>
                <CameraOff className="w-4 h-4" aria-hidden="true" />
                <span>Камер асаах</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleMic}
            aria-pressed={micEnabled || speech.listening}
            className={`min-h-[50px] px-4 py-2.5 rounded-xl border text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
              micEnabled || speech.listening
                ? 'bg-[var(--tl-surface-elevated)] border-[var(--tl-accent)] text-white'
                : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-text-secondary)]'
            }`}
          >
            {micEnabled || speech.listening ? (
              <>
                <Mic className="w-4 h-4 text-[var(--tl-accent)]" aria-hidden="true" />
                <span>Микрофон хаах</span>
              </>
            ) : (
              <>
                <MicOff className="w-4 h-4" aria-hidden="true" />
                <span>Микрофон асаах</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCaptionsEnabled((v) => !v)}
            aria-pressed={captionsEnabled}
            className={`min-h-[50px] px-4 py-2.5 rounded-xl border text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
              captionsEnabled
                ? 'bg-[var(--tl-surface-elevated)] border-[var(--tl-accent)] text-white'
                : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-text-secondary)]'
            }`}
          >
            {captionsEnabled ? (
              <>
                <Captions className="w-4 h-4 text-[var(--tl-accent)]" aria-hidden="true" />
                <span>Хадмал асаалттай</span>
              </>
            ) : (
              <>
                <CaptionsOff className="w-4 h-4" aria-hidden="true" />
                <span>Хадмал хаасан</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowSignPane((v) => !v)}
            aria-pressed={showSignPane}
            className={`min-h-[50px] px-4 py-2.5 rounded-xl border text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
              showSignPane
                ? 'bg-[var(--tl-surface-elevated)] border-[var(--tl-accent)] text-white'
                : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-text-secondary)]'
            }`}
          >
            <UserCheck className="w-4 h-4 text-[var(--tl-accent)]" aria-hidden="true" />
            <span>{showSignPane ? 'Дохио нуух' : 'Дохио харуулах'}</span>
          </button>

          <button
            type="button"
            onClick={handleEndCall}
            className="min-h-[50px] px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <PhoneOff className="w-4 h-4" aria-hidden="true" />
            <span>Дуусгах</span>
          </button>
        </section>

        {speech.errorMessage && (
          <div
            role="alert"
            className="rounded-xl bg-amber-500/10 border border-amber-400/35 px-4 py-3 text-sm text-amber-200"
          >
            {speech.errorMessage}
          </div>
        )}

        {/* Quick text caption bar for typing during the call */}
        <form
          onSubmit={handleSendManualCaption}
          className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-4 flex flex-col sm:flex-row gap-3"
        >
          <label htmlFor="video-caption-input" className="sr-only">
            Дуудлагын үеэр хадмал бичих
          </label>
          <input
            id="video-caption-input"
            type="text"
            value={manualCaption}
            onChange={(e) => setManualCaption(e.target.value)}
            placeholder="Дуудлагын үеэр хэлэх үгээ бичиж хадмал дээр харуулах…"
            className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] focus:border-[var(--tl-accent)] text-sm text-white placeholder:text-slate-500 outline-none"
          />
          <button
            type="submit"
            className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[var(--tl-accent-strong)] hover:bg-[var(--tl-accent)] text-[var(--tl-accent-ink)] text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            Хадмалд оруулах
          </button>
        </form>
      </main>
    </div>
  );
};
