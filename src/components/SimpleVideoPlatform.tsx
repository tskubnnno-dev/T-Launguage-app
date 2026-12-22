import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  Check,
  ChevronDown,
  Globe,
  Hand,
  Link2,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  User,
  Volume2,
  X,
} from 'lucide-react';
import { AvatarId, getPhraseById } from '../data/signLibrary';
import {
  blobToBase64,
  explainWordWithAi,
  playBase64Audio,
  speakWithBrowserVoice,
  stopActiveAudio,
  synthesizeSpeech,
  translateVideoSegments,
} from '../utils/aiClient';
import { validateMediaFile } from '../utils/communication';
import {
  buildDemoWordExplanation,
  getLanguageOption,
  SavedVocabWord,
  SUPPORTED_LANGUAGES,
  tokenizeSubtitleWords,
  UserLanguagePrefs,
  WordExplanation,
} from '../utils/languageLearning';
import {
  AudioSourceMode,
  buildShareLink,
  DEMO_VIDEO_SAMPLES,
  findActiveSubtitleSegment,
  formatTimestamp,
  getPlatformLabel,
  getPlatformStatusLabelMn,
  ParsedVideoSource,
  parseVideoSource,
  PLAYBACK_SPEEDS,
  SavedVideoTranslation,
  SubtitleSegment,
  TARGET_LANGUAGES,
  TargetLanguageCode,
  VideoPlatform,
} from '../utils/videoTranslator';
import { SignCanvas } from '../three/SignCanvas';
import { AvatarPortrait } from './AvatarPortrait';

interface SimpleVideoPlatformProps {
  avatarId: AvatarId;
  displayName: string;
  languagePrefs: UserLanguagePrefs;
  savedVocab: SavedVocabWord[];
  savedVideos: SavedVideoTranslation[];
  initialShareUrl?: string;
  onSaveAvatar: (avatar: AvatarId) => void;
  onSaveDisplayName: (name: string) => void;
  onSaveLanguagePrefs: (prefs: UserLanguagePrefs) => void;
  onSaveVocabWord: (word: SavedVocabWord) => void;
  onDeleteVocabWord: (id: string) => void;
  onOpenWidgetGuide: () => void;
  onOpenFull3D: (phraseId: string) => void;
  onResetAll: () => void;
}

const FEED_FILTERS: Array<{ id: 'all' | VideoPlatform; label: string }> = [
  { id: 'all', label: 'Бүгд' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'vimeo', label: 'Vimeo' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'facebook', label: 'Facebook' },
];

export const SimpleVideoPlatform: React.FC<SimpleVideoPlatformProps> = ({
  avatarId,
  displayName,
  languagePrefs,
  savedVocab,
  savedVideos,
  initialShareUrl = '',
  onSaveAvatar,
  onSaveDisplayName,
  onSaveLanguagePrefs,
  onSaveVocabWord,
  onDeleteVocabWord,
  onOpenWidgetGuide,
  onOpenFull3D,
  onResetAll,
}) => {
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastSpokenSegIdRef = useRef<string | null>(null);

  // Active video state
  const [activeVideoId, setActiveVideoId] = useState<string>(DEMO_VIDEO_SAMPLES[0].id);
  const [videoTitle, setVideoTitle] = useState<string>(DEMO_VIDEO_SAMPLES[0].title);
  const [urlInput, setUrlInput] = useState<string>(initialShareUrl);
  const [parsedSource, setParsedSource] = useState<ParsedVideoSource | null>(() =>
    initialShareUrl ? parseVideoSource(initialShareUrl) : null
  );
  const [uploadedObjectUrl, setUploadedObjectUrl] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isDemoSession, setIsDemoSession] = useState<boolean>(!initialShareUrl);
  const [detectedLanguage, setDetectedLanguage] = useState<string>(
    DEMO_VIDEO_SAMPLES[0].detectedLanguage
  );
  const [segments, setSegments] = useState<SubtitleSegment[]>(
    initialShareUrl ? [] : DEMO_VIDEO_SAMPLES[0].segments
  );
  const [durationSec, setDurationSec] = useState<number>(DEMO_VIDEO_SAMPLES[0].durationSec);
  const [transcriptInput, setTranscriptInput] = useState<string>('');
  const [showTranscriptBox, setShowTranscriptBox] = useState<boolean>(false);
  const [translating, setTranslating] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Player controls state (minimal, sleek)
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTimeSec, setCurrentTimeSec] = useState<number>(0);
  const [audioMode, setAudioMode] = useState<AudioSourceMode>('original');
  const [showOriginalSub, setShowOriginalSub] = useState<boolean>(true);
  const [showTranslatedSub, setShowTranslatedSub] = useState<boolean>(true);
  const [showSignAvatar, setShowSignAvatar] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [copiedShare, setCopiedShare] = useState<boolean>(false);

  // Word Popup state
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [selectedSegCtx, setSelectedSegCtx] = useState<SubtitleSegment | null>(null);
  const [wordExplanation, setWordExplanation] = useState<WordExplanation | null>(null);
  const [wordLoading, setWordLoading] = useState<boolean>(false);
  const [wordFallbackUsed, setWordFallbackUsed] = useState<boolean>(false);
  const [wordSavedNotice, setWordSavedNotice] = useState<boolean>(false);
  const [wordAudioLoading, setWordAudioLoading] = useState<boolean>(false);

  // Minimal Modals: Language Picker & Profile Sheet
  const [showLangPicker, setShowLangPicker] = useState<boolean>(false);
  const [showProfileSheet, setShowProfileSheet] = useState<boolean>(false);
  const [nameDraft, setNameDraft] = useState<string>(displayName);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  // Feed filter
  const [feedFilter, setFeedFilter] = useState<'all' | VideoPlatform>('all');

  const nativeLang = getLanguageOption(languagePrefs.nativeLanguage);
  const learningLangCode = languagePrefs.learningLanguages[0] ?? 'en';
  const learningLang = getLanguageOption(learningLangCode);

  const activeSegment = useMemo(
    () => findActiveSubtitleSegment(segments, currentTimeSec) ?? segments[0] ?? null,
    [segments, currentTimeSec]
  );

  const matchedPhrase = activeSegment?.matchedPhraseId
    ? getPhraseById(activeSegment.matchedPhraseId)
    : null;

  const savedWordKeys = useMemo(
    () => new Set(savedVocab.map((w) => w.word.toLowerCase())),
    [savedVocab]
  );

  const feedItems = useMemo(() => {
    const merged = [...savedVideos, ...DEMO_VIDEO_SAMPLES];
    if (feedFilter === 'all') return merged;
    return merged.filter((item) => item.platform === feedFilter);
  }, [savedVideos, feedFilter]);

  useEffect(() => {
    setNameDraft(displayName);
  }, [displayName]);

  useEffect(() => {
    return () => {
      stopActiveAudio();
      if (uploadedObjectUrl) URL.revokeObjectURL(uploadedObjectUrl);
    };
  }, [uploadedObjectUrl]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.playbackRate = playbackSpeed;
    vid.muted = audioMode === 'translated';
  }, [playbackSpeed, audioMode, uploadedObjectUrl]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Simulated clock for demo / text-synced videos
  useEffect(() => {
    if (uploadedObjectUrl || !isPlaying || durationSec <= 0) return;
    const stepMs = 100;
    const timer = window.setInterval(() => {
      setCurrentTimeSec((prev) => {
        const next = prev + (stepMs / 1000) * playbackSpeed;
        if (next >= durationSec) {
          setIsPlaying(false);
          return 0;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [uploadedObjectUrl, isPlaying, playbackSpeed, durationSec]);

  // Automatic AI Voice Translation when audioMode === 'translated'
  useEffect(() => {
    if (!isPlaying || audioMode !== 'translated' || !activeSegment) return;
    if (lastSpokenSegIdRef.current === activeSegment.id) return;
    const text = activeSegment.translatedText || activeSegment.originalText;
    if (!text.trim()) return;
    lastSpokenSegIdRef.current = activeSegment.id;

    let cancelled = false;
    void (async () => {
      try {
        const res = await synthesizeSpeech({
          text,
          gender: avatarId,
          language: languagePrefs.nativeLanguage,
        });
        if (cancelled) return;
        await playBase64Audio(res.audioBase64, res.mimeType, playbackSpeed);
      } catch {
        if (!cancelled) {
          speakWithBrowserVoice(text, nativeLang.ttsLang, playbackSpeed);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isPlaying, audioMode, activeSegment, avatarId, languagePrefs.nativeLanguage, nativeLang.ttsLang, playbackSpeed]);

  const clearWordPopup = () => {
    setSelectedWord(null);
    setSelectedSegCtx(null);
    setWordExplanation(null);
    setWordFallbackUsed(false);
    setWordSavedNotice(false);
  };

  const retranslateCurrentSegments = async (
    nextTargetLang: TargetLanguageCode,
    segs: SubtitleSegment[]
  ) => {
    if (segs.length === 0) return;
    setTranslating(true);
    setErrorMessage(null);
    setStatusMessage(`AI ${getLanguageOption(nextTargetLang).labelMn} хэл рүү орчуулж байна…`);
    try {
      const joined = segs.map((s) => s.originalText).join('\n');
      const result = await translateVideoSegments({
        transcript: joined,
        durationSec,
        targetLanguage: nextTargetLang,
      });
      setDetectedLanguage(result.detectedLanguage);
      setSegments(result.segments);
      if (result.segments.length > 0) {
        setDurationSec(Math.max(...result.segments.map((s) => s.endSec)));
      }
      setStatusMessage(
        `${getLanguageOption(nextTargetLang).labelMn} орчуулга бэлэн боллоо.`
      );
      window.setTimeout(() => setStatusMessage(null), 2600);
    } catch {
      setStatusMessage(null);
      setErrorMessage('AI орчуулга түр ачаалагдсангүй. Дахин оролдоно уу.');
    } finally {
      setTranslating(false);
    }
  };

  const handleLoadFeedVideo = (sample: SavedVideoTranslation) => {
    stopActiveAudio();
    clearWordPopup();
    if (uploadedObjectUrl) {
      URL.revokeObjectURL(uploadedObjectUrl);
      setUploadedObjectUrl(null);
      setUploadedFile(null);
    }
    setActiveVideoId(sample.id);
    setVideoTitle(sample.title);
    setUrlInput(sample.sourceUrl);
    setParsedSource(null);
    setIsDemoSession(sample.isDemo);
    setDetectedLanguage(sample.detectedLanguage);
    setSegments(sample.segments);
    setDurationSec(sample.durationSec);
    setCurrentTimeSec(0);
    setIsPlaying(true);
    lastSpokenSegIdRef.current = null;
    setErrorMessage(null);
    setStatusMessage(null);
    setShowTranscriptBox(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (sample.targetLanguage !== languagePrefs.nativeLanguage) {
      void retranslateCurrentSegments(languagePrefs.nativeLanguage, sample.segments);
    }
  };

  const handleOpenUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = urlInput.trim();
    if (!raw) return;
    stopActiveAudio();
    clearWordPopup();
    if (uploadedObjectUrl) {
      URL.revokeObjectURL(uploadedObjectUrl);
      setUploadedObjectUrl(null);
      setUploadedFile(null);
    }
    const parsed = parseVideoSource(raw);
    setParsedSource(parsed);
    setActiveVideoId(`url_${Date.now()}`);
    setVideoTitle(`${getPlatformLabel(parsed.platform)} видео`);
    setIsDemoSession(false);
    setSegments([]);
    setCurrentTimeSec(0);
    setIsPlaying(false);
    setErrorMessage(parsed.platform === 'unsupported' ? parsed.restrictionNote : null);
    setShowTranscriptBox(parsed.platform !== 'unsupported');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const check = validateMediaFile(file);
    if (!check.ok) {
      setErrorMessage(check.error);
      return;
    }
    stopActiveAudio();
    clearWordPopup();
    if (uploadedObjectUrl) URL.revokeObjectURL(uploadedObjectUrl);
    const nextUrl = URL.createObjectURL(file);
    setUploadedObjectUrl(nextUrl);
    setUploadedFile(file);
    setParsedSource(null);
    setIsDemoSession(false);
    setActiveVideoId(`upload_${Date.now()}`);
    setVideoTitle(file.name.replace(/\.[^/.]+$/, ''));
    setSegments([]);
    setCurrentTimeSec(0);
    setIsPlaying(false);
    setErrorMessage(null);
    setShowTranscriptBox(false);
    void handleAutoTranslateUploaded(file);
  };

  const handleAutoTranslateUploaded = async (file: File) => {
    setTranslating(true);
    setStatusMessage('AI яриаг таньж орчуулж байна…');
    try {
      const data = await blobToBase64(file);
      const res = await translateVideoSegments({
        data,
        mimeType: file.type || 'video/mp4',
        durationSec: durationSec || 24,
        targetLanguage: languagePrefs.nativeLanguage,
      });
      setDetectedLanguage(res.detectedLanguage);
      setSegments(res.segments);
      if (res.segments.length > 0 && !videoRef.current?.duration) {
        setDurationSec(Math.max(...res.segments.map((s) => s.endSec)));
      }
      setStatusMessage('Хадмал болон орчуулга бэлэн боллоо.');
      window.setTimeout(() => setStatusMessage(null), 2600);
    } catch (err) {
      setStatusMessage(null);
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Бичлэгээс хадмал автоматаар гаргаж чадсангүй.'
      );
      setShowTranscriptBox(true);
    } finally {
      setTranslating(false);
    }
  };

  const handleTranslateTranscript = async () => {
    if (!transcriptInput.trim()) {
      setErrorMessage('Орчуулах текст эсвэл хадмалаа оруулна уу.');
      return;
    }
    setTranslating(true);
    setErrorMessage(null);
    setStatusMessage('AI хэл таньж орчуулж байна…');
    try {
      const res = await translateVideoSegments({
        transcript: transcriptInput.trim(),
        durationSec: durationSec || 24,
        targetLanguage: languagePrefs.nativeLanguage,
      });
      setDetectedLanguage(res.detectedLanguage);
      setSegments(res.segments);
      if (res.segments.length > 0) {
        setDurationSec(Math.max(...res.segments.map((s) => s.endSec)));
      }
      setCurrentTimeSec(0);
      setShowTranscriptBox(false);
      setStatusMessage('Автомат орчуулга бэлэн боллоо.');
      window.setTimeout(() => setStatusMessage(null), 2600);
    } catch (err) {
      setStatusMessage(null);
      setErrorMessage(
        err instanceof Error ? err.message : 'Орчуулга үүсгэж чадсангүй.'
      );
    } finally {
      setTranslating(false);
    }
  };

  const handleTogglePlay = () => {
    const vid = videoRef.current;
    if (uploadedObjectUrl && vid) {
      if (vid.paused) {
        void vid.play();
        setIsPlaying(true);
      } else {
        vid.pause();
        stopActiveAudio();
        setIsPlaying(false);
      }
      return;
    }
    if (isPlaying) {
      stopActiveAudio();
      setIsPlaying(false);
    } else {
      lastSpokenSegIdRef.current = null;
      setIsPlaying(true);
    }
  };

  const handleSeek = (sec: number) => {
    const clamped = Math.max(0, Math.min(durationSec || 1, sec));
    lastSpokenSegIdRef.current = null;
    setCurrentTimeSec(clamped);
    if (videoRef.current && uploadedObjectUrl) {
      videoRef.current.currentTime = clamped;
    }
  };

  const handleCycleSpeed = () => {
    const idx = PLAYBACK_SPEEDS.indexOf(playbackSpeed as (typeof PLAYBACK_SPEEDS)[number]);
    const next = PLAYBACK_SPEEDS[(idx + 1) % PLAYBACK_SPEEDS.length];
    setPlaybackSpeed(next);
  };

  const handleToggleFullscreen = async () => {
    const el = playerContainerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      // ignore if unsupported in iframe
    }
  };

  const handleCopyShareLink = async () => {
    const link = buildShareLink(
      urlInput.trim() || DEMO_VIDEO_SAMPLES[0].sourceUrl,
      window.location.origin
    );
    try {
      await navigator.clipboard.writeText(link);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2200);
    } catch {
      setCopiedShare(false);
    }
  };

  const handleWordClick = async (word: string, seg: SubtitleSegment) => {
    if (isPlaying) {
      videoRef.current?.pause();
      stopActiveAudio();
      setIsPlaying(false);
    }
    setSelectedWord(word);
    setSelectedSegCtx(seg);
    setWordLoading(true);
    setWordFallbackUsed(false);
    setWordSavedNotice(false);
    try {
      const info = await explainWordWithAi({
        word,
        sentenceOriginal: seg.originalText,
        sentenceTranslation: seg.translatedText || seg.originalText,
        nativeLanguage: languagePrefs.nativeLanguage,
        cefrLevel: languagePrefs.cefrLevel,
      });
      setWordExplanation(info);
    } catch {
      setWordFallbackUsed(true);
      setWordExplanation(
        buildDemoWordExplanation({
          word,
          sentenceOriginal: seg.originalText,
          sentenceTranslation: seg.translatedText || seg.originalText,
          level: languagePrefs.cefrLevel,
        })
      );
    } finally {
      setWordLoading(false);
    }
  };

  const handleSpeakWord = async (text: string, langCode: string = detectedLanguage) => {
    setWordAudioLoading(true);
    try {
      const safeLang: TargetLanguageCode = TARGET_LANGUAGES.some((l) => l.code === langCode)
        ? (langCode as TargetLanguageCode)
        : 'en';
      const res = await synthesizeSpeech({
        text,
        gender: avatarId,
        language: safeLang,
      });
      await playBase64Audio(res.audioBase64, res.mimeType, playbackSpeed);
    } catch {
      speakWithBrowserVoice(text, getLanguageOption(langCode).ttsLang, playbackSpeed);
    } finally {
      setWordAudioLoading(false);
    }
  };

  const handleSaveWord = () => {
    if (!wordExplanation) return;
    onSaveVocabWord({
      id: `word_${Date.now()}`,
      word: wordExplanation.word,
      meaning: wordExplanation.meaning,
      pronunciation: wordExplanation.pronunciation,
      sourceLanguage: detectedLanguage,
      targetLanguage: languagePrefs.nativeLanguage,
      exampleSentence: wordExplanation.dailyExample,
      exampleTranslation: wordExplanation.dailyExampleTranslation,
      grammarNote: wordExplanation.grammarNote,
      videoTitle,
      mastery: 'new',
      savedAtIso: new Date().toISOString(),
    });
    setWordSavedNotice(true);
  };

  const handleSelectNativeLang = (code: TargetLanguageCode) => {
    const nextPrefs: UserLanguagePrefs = { ...languagePrefs, nativeLanguage: code };
    onSaveLanguagePrefs(nextPrefs);
    if (segments.length > 0 && code !== languagePrefs.nativeLanguage) {
      void retranslateCurrentSegments(code, segments);
    }
  };

  const handleSelectLearningLang = (code: TargetLanguageCode) => {
    onSaveLanguagePrefs({ ...languagePrefs, learningLanguages: [code] });
  };

  const isWordAlreadySaved = selectedWord
    ? savedWordKeys.has(selectedWord.toLowerCase())
    : false;

  return (
    <div className="min-h-screen w-full bg-[var(--tl-canvas)] text-[var(--tl-text-primary)] overflow-x-hidden">
      {/* Minimal Top Bar: Logo · Language Button · Profile Icon */}
      <header className="sticky top-0 z-30 h-14 bg-[var(--tl-surface)]/88 backdrop-blur-md border-b border-[var(--tl-border)]/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 shrink-0 rounded-lg py-1 hover:opacity-90 transition-opacity"
          >
            <span className="w-8 h-8 rounded-lg overflow-hidden shrink-0 border border-[var(--tl-border)] block bg-[#008677]">
              <img
                src="/assets/aistudio/IMG_1610_baa5e431.png"
                alt="T LANGUAGE лого"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-[1.62]"
              />
            </span>
            <span className="font-display text-sm sm:text-base font-bold tracking-tight text-[var(--tl-primary)] whitespace-nowrap">
              T LANGUAGE
            </span>
          </button>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Single Language Selector Button */}
            <button
              type="button"
              onClick={() => setShowLangPicker(true)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[var(--tl-surface-elevated)] hover:bg-[#e1ebe3] border border-[var(--tl-border)] text-xs sm:text-sm font-semibold text-[var(--tl-primary)] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5 text-[var(--tl-gold-text)]" aria-hidden="true" />
              <span>
                {nativeLang.code.toUpperCase()} ↔ {learningLang.labelMn}
              </span>
              <ChevronDown className="w-3.5 h-3.5 opacity-70" aria-hidden="true" />
            </button>

            {/* Small Profile Icon */}
            <button
              type="button"
              onClick={() => setShowProfileSheet(true)}
              aria-label="Профайл ба хадгалсан үгс"
              className="relative w-9 h-9 rounded-full bg-[var(--tl-primary)] hover:bg-[var(--tl-primary-hover)] text-white inline-flex items-center justify-center shrink-0 transition-colors"
            >
              <User className="w-4 h-4" aria-hidden="true" />
              {savedVocab.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[var(--tl-gold)] text-[#10251b] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {savedVocab.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-6">
        {/* Video Player Stage */}
        <section
          ref={playerContainerRef}
          aria-label="Video player"
          className="rounded-3xl overflow-hidden bg-[#081a12] border border-[#193b2c] shadow-lg shadow-[#0b2318]/10"
        >
          <div className="relative w-full aspect-video min-h-[270px] sm:min-h-[340px] max-h-[60vh] bg-gradient-to-br from-[#0e2d20] via-[#091f16] to-[#06150e] flex items-center justify-center overflow-hidden">
            {/* Subtle top-left minimal status label */}
            <div className="pointer-events-none absolute top-3.5 left-3.5 right-3.5 z-10 flex items-center justify-between gap-2">
              <div className="px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/10 text-[11px] font-medium text-white/90 truncate max-w-[75%]">
                {videoTitle}
                {isDemoSession && (
                  <span className="ml-1.5 text-[#ebd392] font-bold">DEMO</span>
                )}
              </div>
              <span className="px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/10 text-[11px] font-semibold text-[#ebd392] shrink-0">
                {detectedLanguage.toUpperCase()} → {nativeLang.code.toUpperCase()}
              </span>
            </div>

            {uploadedObjectUrl ? (
              <video
                ref={videoRef}
                src={uploadedObjectUrl}
                className="w-full h-full object-contain bg-black"
                onLoadedMetadata={(e) => {
                  const d = e.currentTarget.duration;
                  if (Number.isFinite(d) && d > 0) setDurationSec(d);
                }}
                onTimeUpdate={(e) => setCurrentTimeSec(e.currentTarget.currentTime)}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
              />
            ) : parsedSource?.supportsOfficialEmbed && parsedSource.embedUrl ? (
              <iframe
                src={parsedSource.embedUrl}
                title={videoTitle}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : parsedSource && !parsedSource.supportsOfficialEmbed ? (
              <div className="px-6 py-10 text-center max-w-md space-y-3">
                <AlertCircle className="w-8 h-8 text-[#ebd392] mx-auto" aria-hidden="true" />
                <p className="font-display text-lg font-bold text-white">
                  {getPlatformLabel(parsedSource.platform)} · {getPlatformStatusLabelMn(parsedSource.supportStatus)}
                </p>
                <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                  {parsedSource.restrictionNote}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[38px] px-4 rounded-full bg-white text-[#10251b] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    Файл оруулах
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTranscriptBox(true)}
                    className="min-h-[38px] px-4 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold"
                  >
                    Текст оруулж орчуулах
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={handleTogglePlay}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleTogglePlay();
                  }
                }}
                aria-label={isPlaying ? 'Pause video' : 'Play video'}
                className="w-full h-full flex flex-col items-center justify-center px-6 text-center pb-24 pt-12 cursor-pointer select-none"
              >
                <div
                  className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white/12 border border-[#ebd392]/40 flex items-center justify-center text-white mb-4 transition-opacity ${
                    isPlaying ? 'opacity-25 hover:opacity-80' : 'opacity-100'
                  }`}
                >
                  {isPlaying ? (
                    <Pause className="w-6 h-6 fill-current" aria-hidden="true" />
                  ) : (
                    <Play className="w-6 h-6 fill-current ml-0.5" aria-hidden="true" />
                  )}
                </div>
                {!activeSegment && (
                  <p className="text-sm text-white/75">Тоглуулахын тулд дарна уу</p>
                )}
              </div>
            )}

            {/* Interactive Clickable Subtitles Overlay */}
            {(showOriginalSub || showTranslatedSub) && activeSegment && (
              <div
                className={`pointer-events-none absolute left-3 right-3 sm:left-6 sm:right-6 bottom-3 sm:bottom-5 z-10 flex justify-center ${
                  showSignAvatar ? 'sm:pr-44' : ''
                }`}
              >
                <div className="pointer-events-auto max-w-[96%] rounded-2xl bg-[#07150f]/88 backdrop-blur-md border border-white/15 px-4 py-2.5 sm:px-5 sm:py-3 text-center space-y-1">
                  {showTranslatedSub && (
                    <p className="text-sm sm:text-lg font-semibold text-white leading-snug">
                      {activeSegment.translatedText || activeSegment.originalText}
                    </p>
                  )}
                  {showOriginalSub && (
                    <p className="text-xs sm:text-base font-medium text-[#ebd392] leading-snug">
                      {tokenizeSubtitleWords(activeSegment.originalText).map((tok, i) =>
                        tok.isClickable ? (
                          <button
                            key={`${activeSegment.id}_w_${i}`}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleWordClick(tok.clean, activeSegment);
                            }}
                            className="underline decoration-[#ebd392]/50 decoration-dotted underline-offset-4 hover:bg-[#c19a3e]/35 hover:text-white rounded px-0.5 transition-colors"
                          >
                            {tok.raw}
                          </button>
                        ) : (
                          <React.Fragment key={`${activeSegment.id}_w_${i}`}>
                            {tok.raw}
                          </React.Fragment>
                        )
                      )}
                    </p>
                  )}
                  <p className="text-[10px] text-white/55">
                    Үгэн дээр дарж орчуулга, дуудлага харна уу
                  </p>
                </div>
              </div>
            )}

            {/* Optional 3D Sign Language Avatar Overlay */}
            {showSignAvatar && (
              <div className="absolute top-12 right-3 sm:top-auto sm:bottom-3 sm:right-3 z-20 w-24 h-28 sm:w-40 sm:h-44 rounded-2xl overflow-hidden border border-[#e1cf9f]/60 bg-[#0d1d16] shadow-xl">
                {matchedPhrase ? (
                  <>
                    <SignCanvas
                      avatarId={avatarId}
                      phrase={matchedPhrase}
                      isPlaying={true}
                      speed={playbackSpeed}
                      replayNonce={0}
                      cameraFraming="sign"
                    />
                    <span className="pointer-events-none absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/60 text-[9px] font-semibold text-[#ebd392]">
                      MSL DEMO
                    </span>
                  </>
                ) : (
                  <div className="w-full h-full p-2.5 flex items-center justify-center text-center text-[11px] text-white/75 leading-snug">
                    Энэ өгүүлбэрт батлагдсан дохио хараахан алга
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Minimal Player Control Bar */}
          <div className="bg-[#0e2d20] border-t border-white/10 px-3.5 sm:px-5 py-3 flex flex-col gap-2.5">
            {/* Scrubber Row */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="w-9 h-9 rounded-full bg-white text-[#10251b] hover:bg-[#ebf1ec] inline-flex items-center justify-center shrink-0 transition-colors"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
                )}
              </button>

              <span className="text-[11px] font-mono text-white/80 tabular-nums whitespace-nowrap">
                {formatTimestamp(currentTimeSec)} / {formatTimestamp(durationSec)}
              </span>

              <input
                type="range"
                aria-label="Playback timeline"
                min={0}
                max={Math.max(1, durationSec)}
                step={0.1}
                value={Math.min(currentTimeSec, durationSec || 1)}
                onChange={(e) => handleSeek(Number(e.target.value))}
                className="flex-1 min-w-[60px] accent-[#c19a3e]"
              />

              <button
                type="button"
                onClick={() => void handleToggleFullscreen()}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                className="w-8 h-8 rounded-lg hover:bg-white/10 text-white/85 inline-flex items-center justify-center shrink-0"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Maximize2 className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>

            {/* Compact Control Toggles */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs">
              {/* Audio switch */}
              <div className="inline-flex p-0.5 rounded-full bg-black/30 border border-white/10">
                <button
                  type="button"
                  aria-pressed={audioMode === 'original'}
                  onClick={() => {
                    stopActiveAudio();
                    setAudioMode('original');
                  }}
                  className={`min-h-[30px] px-2.5 rounded-full font-medium transition-colors whitespace-nowrap ${
                    audioMode === 'original'
                      ? 'bg-white text-[#10251b]'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  Эх дуу
                </button>
                <button
                  type="button"
                  aria-pressed={audioMode === 'translated'}
                  onClick={() => {
                    setAudioMode('translated');
                    lastSpokenSegIdRef.current = null;
                  }}
                  className={`min-h-[30px] px-2.5 rounded-full font-medium transition-colors whitespace-nowrap ${
                    audioMode === 'translated'
                      ? 'bg-[#c19a3e] text-[#10251b] font-semibold'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  AI дуу
                </button>
              </div>

              {/* Subtitle toggles */}
              <button
                type="button"
                aria-pressed={showOriginalSub}
                onClick={() => setShowOriginalSub((v) => !v)}
                className={`min-h-[32px] px-2.5 rounded-full border font-medium transition-colors whitespace-nowrap ${
                  showOriginalSub
                    ? 'bg-white/15 border-[#ebd392]/60 text-[#ebd392]'
                    : 'bg-transparent border-white/15 text-white/60 hover:text-white'
                }`}
              >
                Эх хадмал
              </button>
              <button
                type="button"
                aria-pressed={showTranslatedSub}
                onClick={() => setShowTranslatedSub((v) => !v)}
                className={`min-h-[32px] px-2.5 rounded-full border font-medium transition-colors whitespace-nowrap ${
                  showTranslatedSub
                    ? 'bg-white/15 border-white/40 text-white'
                    : 'bg-transparent border-white/15 text-white/60 hover:text-white'
                }`}
              >
                Орчуулга
              </button>
              <button
                type="button"
                aria-pressed={showSignAvatar}
                onClick={() => setShowSignAvatar((v) => !v)}
                className={`min-h-[32px] px-2.5 rounded-full border font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                  showSignAvatar
                    ? 'bg-[#c19a3e] border-[#c19a3e] text-[#10251b] font-semibold'
                    : 'bg-transparent border-white/15 text-white/75 hover:text-white'
                }`}
              >
                <Hand className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Дохио</span>
              </button>

              <button
                type="button"
                onClick={handleCycleSpeed}
                aria-label="Playback speed"
                className="sm:ml-auto min-h-[32px] px-3 rounded-full bg-white/10 hover:bg-white/20 text-white font-mono font-semibold tabular-nums whitespace-nowrap"
              >
                {playbackSpeed}x
              </button>
            </div>
          </div>
        </section>

        {/* Live Status / Word Popup Card */}
        {(statusMessage || errorMessage || translating) && (
          <div
            role={errorMessage ? 'alert' : 'status'}
            className={`rounded-2xl px-4 py-3 text-xs sm:text-sm flex items-center gap-2 ${
              errorMessage
                ? 'bg-[#fdf3f2] border border-[#e7b7b4] text-[#8b231d]'
                : 'bg-[var(--tl-gold-soft)] border border-[var(--tl-gold-border)] text-[var(--tl-primary)]'
            }`}
          >
            {translating && <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />}
            <span>{errorMessage || statusMessage}</span>
          </div>
        )}

        {/* Word Translation Popup Modal (compact, focused learning experience) */}
        {selectedWord && (
          <div
            role="dialog"
            aria-modal="false"
            aria-label="Үгийн тайлбар"
            className="fixed inset-x-4 bottom-4 sm:inset-x-auto sm:left-6 sm:bottom-6 sm:w-[360px] z-40 rounded-3xl bg-[var(--tl-surface)] border-2 border-[var(--tl-gold)] shadow-2xl p-5 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--tl-gold-text)]">
                    <Sparkles className="w-3 h-3" aria-hidden="true" />
                    Үгийн орчуулга
                  </span>
                  {wordFallbackUsed && (
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[var(--tl-gold-soft)] text-[var(--tl-gold-text)]">
                      DEMO
                    </span>
                  )}
                </div>
                <h2 className="font-display text-xl font-bold text-[var(--tl-primary)] break-words">
                  {selectedWord}
                </h2>
                {wordExplanation?.pronunciation && (
                  <p className="text-xs font-mono text-[var(--tl-text-muted)]">
                    {wordExplanation.pronunciation}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={clearWordPopup}
                aria-label="Хаах"
                className="w-8 h-8 rounded-full hover:bg-[var(--tl-surface-elevated)] inline-flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {wordLoading ? (
              <div className="py-5 flex items-center justify-center gap-2 text-xs text-[var(--tl-text-muted)]">
                <Loader2 className="w-4 h-4 animate-spin text-[var(--tl-primary)]" aria-hidden="true" />
                <span>AI тайлбар ачаалж байна…</span>
              </div>
            ) : (
              wordExplanation && (
                <div className="space-y-2.5 text-sm">
                  <p className="font-bold text-[var(--tl-primary)] text-base">
                    {wordExplanation.meaning}
                  </p>
                  {wordExplanation.grammarNote && (
                    <p className="text-xs text-[var(--tl-text-secondary)] leading-relaxed">
                      {wordExplanation.grammarNote}
                    </p>
                  )}
                  <div className="rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] p-3 text-xs space-y-0.5">
                    <p className="font-semibold text-[var(--tl-text-primary)]">
                      {wordExplanation.dailyExample}
                    </p>
                    <p className="text-[var(--tl-text-muted)]">
                      {wordExplanation.dailyExampleTranslation}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleSpeakWord(selectedWord, detectedLanguage)}
                      disabled={wordAudioLoading}
                      className="min-h-[38px] px-3.5 rounded-xl bg-[var(--tl-primary)] hover:bg-[var(--tl-primary-hover)] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      {wordAudioLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>Дуудлага</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSaveWord}
                      disabled={isWordAlreadySaved && !wordSavedNotice}
                      className="min-h-[38px] px-3.5 rounded-xl bg-[var(--tl-gold-soft)] border border-[var(--tl-gold-border)] text-[var(--tl-gold-text)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-70"
                    >
                      {wordSavedNotice || isWordAlreadySaved ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Хадгалсан</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Хадгалах</span>
                        </>
                      )}
                    </button>

                    {wordFallbackUsed && selectedSegCtx && (
                      <button
                        type="button"
                        onClick={() => void handleWordClick(selectedWord, selectedSegCtx)}
                        aria-label="Дахин оролдох"
                        className="ml-auto min-h-[38px] w-9 rounded-xl border border-[var(--tl-border)] inline-flex items-center justify-center text-[var(--tl-text-muted)]"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        )}

        {/* Minimal Video URL / Upload / Share Bar */}
        <section className="space-y-3">
          <form
            onSubmit={handleOpenUrl}
            className="flex flex-col sm:flex-row gap-2 p-2 rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)]"
          >
            <div className="relative flex-1 min-w-0">
              <Link2
                className="w-4 h-4 text-[var(--tl-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="YouTube, TikTok, Instagram, Facebook, Twitch, Vimeo линк…"
                aria-label="Видео линк оруулах"
                className="w-full min-h-[42px] pl-10 pr-3 rounded-xl bg-transparent text-sm text-[var(--tl-text-primary)] placeholder:text-[var(--tl-text-muted)] outline-none"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-xl bg-[var(--tl-primary)] hover:bg-[var(--tl-primary-hover)] text-white text-xs sm:text-sm font-semibold whitespace-nowrap"
              >
                Нээх
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="video/*,audio/*"
                onChange={handleUploadFile}
                className="sr-only"
                aria-label="Видео файл оруулах"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[42px] px-3.5 rounded-xl bg-[var(--tl-surface-elevated)] hover:bg-[#dfe9e2] border border-[var(--tl-border)] text-[var(--tl-primary)] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>Файл</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopyShareLink()}
                aria-label="Хуваалцах линк хуулах"
                className="min-h-[42px] w-10 rounded-xl border border-[var(--tl-border)] hover:bg-[var(--tl-surface-elevated)] text-[var(--tl-gold-text)] inline-flex items-center justify-center shrink-0"
              >
                {copiedShare ? (
                  <Check className="w-4 h-4 text-[var(--tl-success)]" aria-hidden="true" />
                ) : (
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </form>

          {/* Optional Auto-Translate Transcript Drawer (shown only for URLs/restricted links) */}
          {showTranscriptBox && (
            <div className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[var(--tl-primary)]">
                  Текст оруулж AI автомат орчуулга үүсгэх ({nativeLang.labelMn})
                </p>
                <button
                  type="button"
                  onClick={() => setShowTranscriptBox(false)}
                  className="text-xs text-[var(--tl-text-muted)] hover:text-[var(--tl-primary)]"
                >
                  Хаах
                </button>
              </div>
              <textarea
                rows={2}
                value={transcriptInput}
                onChange={(e) => setTranscriptInput(e.target.value)}
                placeholder="Бичлэгийн хадмал эсвэл ярианы текстээ энд хуулна уу…"
                className="w-full rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--tl-primary)]"
              />
              <button
                type="button"
                onClick={() => void handleTranslateTranscript()}
                disabled={translating}
                className="min-h-[40px] px-4 rounded-xl bg-[var(--tl-primary)] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {translating && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                <span>AI Орчуулах</span>
              </button>
            </div>
          )}
        </section>

        {/* Video Feed */}
        <section aria-label="Video feed" className="space-y-4 pb-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--tl-primary)]">
              Видео үзээд хэл сурах
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {FEED_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={feedFilter === f.id}
                  onClick={() => setFeedFilter(f.id)}
                  className={`min-h-[32px] px-3 rounded-full text-xs font-medium border transition-colors ${
                    feedFilter === f.id
                      ? 'bg-[var(--tl-primary)] border-[var(--tl-primary)] text-white'
                      : 'bg-[var(--tl-surface)] border-[var(--tl-border)] text-[var(--tl-text-secondary)] hover:border-[var(--tl-primary)]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {feedItems.map((vid) => {
              const isCurrent = vid.id === activeVideoId;
              return (
                <button
                  key={vid.id}
                  type="button"
                  onClick={() => handleLoadFeedVideo(vid)}
                  className={`group text-left rounded-3xl overflow-hidden border bg-[var(--tl-surface)] transition-all ${
                    isCurrent
                      ? 'border-[var(--tl-gold)] ring-2 ring-[var(--tl-gold)]/25'
                      : 'border-[var(--tl-border)] hover:border-[var(--tl-primary)]/60'
                  }`}
                >
                  <div className="p-4 sm:p-5 h-32 bg-gradient-to-br from-[#0e2e20] to-[#1a4e37] text-white flex flex-col justify-between relative">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#ebd392]">
                        {getPlatformLabel(vid.platform)} · {vid.detectedLanguage.toUpperCase()} → {nativeLang.code.toUpperCase()}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white/15 font-medium">
                        {vid.isDemo ? 'DEMO' : formatTimestamp(vid.durationSec)}
                      </span>
                    </div>
                    <div className="flex items-end justify-between gap-3">
                      <p className="font-display text-sm sm:text-base font-bold leading-snug line-clamp-2">
                        {vid.title}
                      </p>
                      <span className="w-8 h-8 rounded-full bg-white/15 group-hover:bg-[#c19a3e] group-hover:text-[#10251b] flex items-center justify-center shrink-0 transition-colors">
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between text-xs text-[var(--tl-text-muted)]">
                    <span>{vid.segments.length} синхрон хадмал</span>
                    <span>{vid.levelTag ?? 'A1–B2'}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <p className="text-[11px] text-[var(--tl-text-muted)] text-center pt-2">
            Нийтийн жишээ бичлэгүүд нь DEMO өгөгдөл. TikTok/Instagram/Twitch нь API хязгаарлалттай тул өөрийн файл эсвэл текстээр орчуулна уу.
          </p>
        </section>
      </main>

      {/* Language Picker Modal */}
      {showLangPicker && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowLangPicker(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Хэл сонгох"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[var(--tl-primary)]">
                Хэлний сонголт
              </h2>
              <button
                type="button"
                onClick={() => setShowLangPicker(false)}
                aria-label="Хаах"
                className="w-8 h-8 rounded-full hover:bg-[var(--tl-surface-elevated)] inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--tl-text-muted)]">
                Үндсэн хэл (орчуулах хэл)
              </p>
              <div className="grid grid-cols-3 gap-2">
                {SUPPORTED_LANGUAGES.map((lang) => {
                  const active = languagePrefs.nativeLanguage === lang.code;
                  return (
                    <button
                      key={`native_${lang.code}`}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSelectNativeLang(lang.code)}
                      className={`min-h-[38px] px-2.5 rounded-xl text-xs font-semibold border transition-colors ${
                        active
                          ? 'bg-[var(--tl-primary)] border-[var(--tl-primary)] text-white'
                          : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-text-primary)] hover:border-[var(--tl-primary)]'
                      }`}
                    >
                      {lang.labelMn}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[var(--tl-border)]">
              <p className="text-xs font-semibold text-[var(--tl-text-muted)]">
                Сурах хэл
              </p>
              <div className="grid grid-cols-3 gap-2">
                {SUPPORTED_LANGUAGES.map((lang) => {
                  const active = learningLangCode === lang.code;
                  return (
                    <button
                      key={`learn_${lang.code}`}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSelectLearningLang(lang.code)}
                      className={`min-h-[38px] px-2.5 rounded-xl text-xs font-semibold border transition-colors ${
                        active
                          ? 'bg-[var(--tl-gold-soft)] border-[var(--tl-gold)] text-[var(--tl-gold-text)]'
                          : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-text-primary)] hover:border-[var(--tl-gold)]'
                      }`}
                    >
                      {lang.labelMn}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="text-[11px] text-[var(--tl-text-muted)] leading-relaxed">
              Сонгосон хэл таны төхөөрөмж дээр автоматаар хадгалагдана. Энэ төсөлд Firebase тохиргоо хараахан холбогдоогүй байна.
            </p>

            <button
              type="button"
              onClick={() => setShowLangPicker(false)}
              className="w-full min-h-[44px] rounded-xl bg-[var(--tl-primary)] hover:bg-[var(--tl-primary-hover)] text-white text-sm font-semibold"
            >
              Болсон
            </button>
          </div>
        </div>
      )}

      {/* Minimal Profile Slide-Over Sheet */}
      {showProfileSheet && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex justify-end"
          onClick={() => setShowProfileSheet(false)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Профайл"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm h-full bg-[var(--tl-surface)] border-l border-[var(--tl-border)] p-6 overflow-y-auto space-y-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[var(--tl-primary)]">
                Профайл
              </h2>
              <button
                type="button"
                onClick={() => setShowProfileSheet(false)}
                aria-label="Хаах"
                className="w-8 h-8 rounded-full hover:bg-[var(--tl-surface-elevated)] inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSaveDisplayName(nameDraft.trim());
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                maxLength={40}
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder="Таны нэр (заавал биш)"
                className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] text-sm outline-none focus:border-[var(--tl-primary)]"
              />
              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-xl bg-[var(--tl-primary)] text-white text-xs font-semibold"
              >
                Хадгалах
              </button>
            </form>

            {/* Sign Avatar Selector */}
            <div className="space-y-2.5 pt-4 border-t border-[var(--tl-border)]">
              <p className="text-xs font-semibold text-[var(--tl-text-muted)]">
                Дохионы хэлний 3D аватар
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {(['male', 'female'] as AvatarId[]).map((id) => {
                  const active = avatarId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSaveAvatar(id)}
                      className={`p-2.5 rounded-2xl border flex items-center gap-2.5 text-left ${
                        active
                          ? 'bg-[var(--tl-surface-elevated)] border-[var(--tl-primary)]'
                          : 'bg-[var(--tl-canvas)] border-[var(--tl-border)]'
                      }`}
                    >
                      <AvatarPortrait
                        avatarId={id}
                        framing="widget"
                        className="w-10 h-12 rounded-xl shrink-0"
                      />
                      <span className="text-xs font-semibold">
                        {id === 'male' ? 'Эрэгтэй' : 'Эмэгтэй'}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileSheet(false);
                    onOpenFull3D('hello_how_are_you');
                  }}
                  className="flex-1 min-h-[36px] rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] text-xs font-medium text-[var(--tl-primary)]"
                >
                  Бүтэн 3D харах
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileSheet(false);
                    onOpenWidgetGuide();
                  }}
                  className="flex-1 min-h-[36px] rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] text-xs font-medium text-[var(--tl-primary)] inline-flex items-center justify-center gap-1"
                >
                  <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Виджет</span>
                </button>
              </div>
            </div>

            {/* Saved Words List */}
            <div className="space-y-2.5 pt-4 border-t border-[var(--tl-border)]">
              <p className="text-xs font-semibold text-[var(--tl-text-muted)]">
                Хадгалсан үгс ({savedVocab.length})
              </p>
              {savedVocab.length === 0 ? (
                <p className="text-xs text-[var(--tl-text-muted)]">
                  Видео үзэхдээ хадмалын үг дээр дарж хадгалаарай.
                </p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {savedVocab.map((w) => (
                    <div
                      key={w.id}
                      className="rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] p-3 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[var(--tl-primary)] truncate">
                          {w.word}
                        </p>
                        <p className="text-xs text-[var(--tl-text-secondary)]">
                          {w.meaning}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleSpeakWord(w.word, w.sourceLanguage)}
                          aria-label={`${w.word} сонсох`}
                          className="w-7 h-7 rounded-lg hover:bg-[var(--tl-surface-elevated)] text-[var(--tl-primary)] inline-flex items-center justify-center"
                        >
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteVocabWord(w.id)}
                          aria-label={`${w.word} устгах`}
                          className="w-7 h-7 rounded-lg hover:text-red-600 text-[var(--tl-text-muted)] inline-flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-[var(--tl-border)] space-y-3 text-[11px] text-[var(--tl-text-muted)]">
              <p>
                Өгөгдөл одоогоор энэ төхөөрөмж дээр (localStorage) хадгалагдаж байна. Firebase холболт нэмэгдсэн үед синк хийгдэхэд бэлэн.
              </p>
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="text-xs font-medium text-red-700 hover:underline"
                >
                  Бүх өгөгдөл цэвэрлэх
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetAll();
                      setShowProfileSheet(false);
                      setConfirmReset(false);
                    }}
                    className="min-h-[34px] px-3 rounded-lg bg-red-600 text-white text-xs font-semibold"
                  >
                    Тийм, устгах
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[34px] px-3 rounded-lg border border-[var(--tl-border)] text-xs"
                  >
                    Болих
                  </button>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
