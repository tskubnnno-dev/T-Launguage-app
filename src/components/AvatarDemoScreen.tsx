import React, { useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  UserCheck,
} from 'lucide-react';
import {
  AvatarId,
  BILINGUAL_PHRASES,
  BilingualPhrase,
  DATASET_DISCLAIMER,
} from '../data/signLibrary';
import { CameraFraming, SignCanvas } from '../three/SignCanvas';

interface AvatarDemoScreenProps {
  avatarId: AvatarId;
  activePhrase: BilingualPhrase;
  onSelectPhrase: (phraseId: string) => void;
  onBackToHome: () => void;
  onSwitchAvatar: () => void;
}

export const AvatarDemoScreen: React.FC<AvatarDemoScreenProps> = ({
  avatarId,
  activePhrase,
  onSelectPhrase,
  onBackToHome,
  onSwitchAvatar,
}) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<number>(1.0);
  const [replayNonce, setReplayNonce] = useState(0);
  const [cameraFraming, setCameraFraming] = useState<CameraFraming>('sign');
  const [activeGloss, setActiveGloss] = useState<string>(
    activePhrase.glossSequence[0] ?? ''
  );
  const [progress, setProgress] = useState(0);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const handleReplay = () => {
    setReplayNonce((n) => n + 1);
    setIsPlaying(true);
  };

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#111926] text-slate-100 select-none">
      {/* Isolated Full-Viewport 3D WebGL Stage */}
      <div className="absolute inset-0">
        <SignCanvas
          avatarId={avatarId}
          phrase={activePhrase}
          isPlaying={isPlaying}
          speed={speed}
          replayNonce={replayNonce}
          cameraFraming={cameraFraming}
          onGlossChange={(gloss, prog) => {
            setActiveGloss(gloss);
            setProgress(prog);
          }}
          onContextLostChange={setContextLost}
        />
      </div>

      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#111926]/95 p-6 text-center">
          <div className="max-w-sm rounded-2xl bg-[#10251b] border border-[#2a4a3a] p-6">
            <h2 className="font-display text-xl font-bold text-white">
              3D дүр түр зогслоо
            </h2>
            <p className="mt-2 text-sm text-slate-200 leading-relaxed">
              Таны төхөөрөмж графикийн дэлгэцийг түр зогсоосон байна. Буцаж
              орж дахин ачаална уу.
            </p>
            <button
              type="button"
              onClick={onBackToHome}
              className="mt-5 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#c19a3e] hover:bg-[#d1aa4e] text-[#0d2218] text-sm font-semibold"
            >
              Нүүр дэлгэц рүү буцах
            </button>
          </div>
        </div>
      )}

      {/* Minimal Top Bar Overlay (solid/rgba without backdrop-blur over WebGL) */}
      <header className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-[#0f241a]/92 border-b border-white/15">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onBackToHome}
            className="min-h-[42px] px-3 py-2 rounded-xl bg-[#164631] hover:bg-[#1e5b40] border border-white/20 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Буцах</span>
          </button>

          <button
            type="button"
            onClick={onSwitchAvatar}
            className="min-h-[42px] px-3 py-2 rounded-xl bg-[#164631] hover:bg-[#1e5b40] border border-white/20 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <UserCheck className="w-4 h-4 text-[#ebd392]" aria-hidden="true" />
            <span>{avatarId === 'male' ? 'Эрэгтэй' : 'Эмэгтэй'}</span>
          </button>
        </div>

        <div className="hidden md:flex items-center gap-2 text-xs text-white/80">
          <span className="font-display font-semibold text-white">
            T LANGUAGE
          </span>
          <span aria-hidden="true">·</span>
          <span>Чирж эргүүлж харна уу</span>
        </div>

        <div
          role="group"
          aria-label="Камерын харагдац"
          className="inline-flex p-1 rounded-xl bg-[#0d2117] border border-white/15 shrink-0"
        >
          <button
            type="button"
            onClick={() => setCameraFraming('sign')}
            aria-pressed={cameraFraming === 'sign'}
            className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              cameraFraming === 'sign'
                ? 'bg-[#c19a3e] text-[#0d2218] font-semibold'
                : 'text-white/80 hover:text-white'
            }`}
          >
            Цээж
          </button>
          <button
            type="button"
            onClick={() => setCameraFraming('full')}
            aria-pressed={cameraFraming === 'full'}
            className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              cameraFraming === 'full'
                ? 'bg-[#c19a3e] text-[#0d2218] font-semibold'
                : 'text-white/80 hover:text-white'
            }`}
          >
            Бүтэн бие
          </button>
        </div>
      </header>

      {/* Collapsible Bottom Control & Bilingual Subtitle Dock */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(920px,94vw)] flex flex-col items-center pointer-events-none">
        <button
          type="button"
          onClick={() => setDockCollapsed((c) => !c)}
          aria-expanded={!dockCollapsed}
          className="pointer-events-auto mb-2 min-h-[36px] px-4 py-1 rounded-full bg-[#0f241a]/95 border border-white/20 text-xs font-medium text-white hover:text-[#ebd392] inline-flex items-center gap-1.5 shadow-lg"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Хадмал ба удирдлага харуулах</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Удирдлага нуух</span>
            </>
          )}
        </button>

        {!dockCollapsed && (
          <section
            aria-label="Хос хэлний дохионы удирдлага"
            className="pointer-events-auto w-full rounded-2xl bg-[#0f241a]/95 border border-white/20 p-4 sm:p-5 shadow-2xl"
          >
            {/* Bilingual Subtitles + Active Gloss */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3.5 border-b border-white/15">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-white/70 mb-1">
                  <span className="text-[#ebd392] font-semibold">
                    {activeGloss || 'Дохио'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Туршилтын хөдөлгөөн</span>
                </div>
                <p className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
                  {activePhrase.mongolian}
                </p>
                <p className="text-sm sm:text-base font-medium text-[#ebd392] mt-0.5">
                  {activePhrase.english}
                </p>
              </div>

              {/* Playback & Speed controls */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  aria-label={isPlaying ? 'Зогсоох' : 'Тоглуулах'}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#c19a3e] hover:bg-[#d1aa4e] text-[#0d2218] font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>Зогсоох</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>Тоглуулах</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleReplay}
                  aria-label="Дахин тоглуулах"
                  className="min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl bg-[#164631] hover:bg-[#1e5b40] text-white border border-white/20 inline-flex items-center justify-center transition-colors"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => setSpeed((s) => (s === 1 ? 0.7 : 1))}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-[#164631] hover:bg-[#1e5b40] text-white border border-white/20 text-xs font-medium tabular-nums transition-colors whitespace-nowrap"
                >
                  {speed === 1 ? '1.0x' : '0.7x Удаан'}
                </button>
              </div>
            </div>

            {/* Progress bar */}
            <div className="w-full h-1 bg-white/15 rounded-full overflow-hidden my-3">
              <div
                className="h-full bg-[#c19a3e] transition-transform duration-75 origin-left"
                style={{ transform: `scaleX(${Math.max(0.02, progress)})` }}
              />
            </div>

            {/* Quick Phrase Switcher */}
            <div className="flex flex-wrap items-center gap-2">
              {BILINGUAL_PHRASES.map((phrase) => {
                const isActive = phrase.id === activePhrase.id;
                return (
                  <button
                    key={phrase.id}
                    type="button"
                    onClick={() => {
                      onSelectPhrase(phrase.id);
                      setIsPlaying(true);
                    }}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#c19a3e]/25 text-[#f4dfaa] border border-[#c19a3e]'
                        : 'bg-[#164631] text-white/85 border border-white/10 hover:bg-[#1e5b40] hover:text-white'
                    }`}
                  >
                    {phrase.shortLabelMn}
                  </button>
                );
              })}
            </div>

            <p className="mt-2.5 text-[11px] text-white/65">
              {DATASET_DISCLAIMER}
            </p>
          </section>
        )}
      </div>
    </main>
  );
};
