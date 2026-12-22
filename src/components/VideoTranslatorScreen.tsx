import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  BookOpen,
  Check,
  Copy,
  Link2,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Subtitles,
  Upload,
  UserCheck,
  Volume2,
  VolumeX,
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
  SavedSentence,
  SavedVocabWord,
  SIGN_LANGUAGE_OPTIONS,
  tokenizeSubtitleWords,
  UserLanguagePrefs,
  WatchedVideoEntry,
  WordExplanation,
} from '../utils/languageLearning';
import {
  AudioSourceMode,
  AvatarOverlayPosition,
  AvatarOverlaySize,
  buildShareLink,
  DEMO_VIDEO_SAMPLES,
  findActiveSubtitleSegment,
  formatTimestamp,
  getPlatformLabel,
  getPlatformStatusLabelMn,
  getTargetLanguageOption,
  ParsedVideoSource,
  parseVideoSource,
  PLAYBACK_SPEEDS,
  SavedVideoTranslation,
  SubtitleColor,
  SubtitleDisplayMode,
  SubtitlePosition,
  SubtitleSegment,
  SubtitleSize,
  TARGET_LANGUAGES,
  TargetLanguageCode,
  VoiceGender,
} from '../utils/videoTranslator';
import { SignCanvas } from '../three/SignCanvas';
import { AppHeader, NavDestination } from './AppHeader';

interface VideoTranslatorScreenProps {
  avatarId: AvatarId;
  preferredTargetLanguage: TargetLanguageCode;
  languagePrefs: UserLanguagePrefs;
  savedVocabWords?: SavedVocabWord[];
  initialUrl?: string;
  initialVideo?: SavedVideoTranslation | null;
  onSaveVideo: (video: SavedVideoTranslation) => void;
  onSaveVocabWord: (word: SavedVocabWord) => void;
  onSaveSentence: (sentence: SavedSentence) => void;
  onRecordWatchedVideo: (entry: WatchedVideoEntry) => void;
  onTargetLanguageChange: (lang: TargetLanguageCode) => void;
  onOpenFullAvatar: (phraseId: string) => void;
  onNavigate: (dest: NavDestination) => void;
}

type ProcessingState = 'idle' | 'processing' | 'completed' | 'error';

interface BrowserSpeechRecognitionResult {
  results?: ArrayLike<ArrayLike<{ transcript?: string }>>;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: BrowserSpeechRecognitionResult) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

export const VideoTranslatorScreen: React.FC<VideoTranslatorScreenProps> = ({
  avatarId,
  preferredTargetLanguage,
  languagePrefs,
  savedVocabWords = [],
  initialUrl = '',
  initialVideo = null,
  onSaveVideo,
  onSaveVocabWord,
  onSaveSentence,
  onRecordWatchedVideo,
  onTargetLanguageChange,
  onOpenFullAvatar,
  onNavigate,
}) => {
  const defaultSession = initialVideo ?? DEMO_VIDEO_SAMPLES[0];

  // Video source state
  const [urlInput, setUrlInput] = useState(initialUrl || defaultSession.sourceUrl);
  const [parsedSource, setParsedSource] = useState<ParsedVideoSource | null>(() =>
    initialUrl ? parseVideoSource(initialUrl) : null
  );
  const [uploadedObjectUrl, setUploadedObjectUrl] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [videoTitle, setVideoTitle] = useState(defaultSession.title);
  const [isDemoSession, setIsDemoSession] = useState(
    initialUrl ? false : defaultSession.isDemo
  );

  // Translation state
  const [detectedLanguage, setDetectedLanguage] = useState(defaultSession.detectedLanguage);
  const [targetLanguage, setTargetLanguage] = useState<TargetLanguageCode>(
    initialVideo?.targetLanguage ?? languagePrefs.nativeLanguage ?? preferredTargetLanguage
  );
  const [transcriptInput, setTranscriptInput] = useState('');
  const [segments, setSegments] = useState(defaultSession.segments);
  const [durationSec, setDurationSec] = useState(defaultSession.durationSec);
  const [processingState, setProcessingState] = useState<ProcessingState>(
    initialUrl ? 'idle' : 'completed'
  );
  const [processingError, setProcessingError] = useState<string | null>(null);

  // Playback & synchronization state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recordedKeyRef = useRef<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const lastSpokenSegIdRef = useRef<string | null>(null);

  // Controls state
  const [subtitlesOn, setSubtitlesOn] = useState(true);
  const [subtitleMode, setSubtitleMode] = useState<SubtitleDisplayMode>('bilingual');
  const [subtitleSize, setSubtitleSize] = useState<SubtitleSize>('md');
  const [subtitleColor, setSubtitleColor] = useState<SubtitleColor>('white');
  const [subtitlePosition, setSubtitlePosition] = useState<SubtitlePosition>('bottom');

  // Learning Mode (Суралцах горим)
  const [learningModeOn, setLearningModeOn] = useState(true);
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [selectedSegmentCtx, setSelectedSegmentCtx] = useState<SubtitleSegment | null>(null);
  const [wordExplanation, setWordExplanation] = useState<WordExplanation | null>(null);
  const [wordLoading, setWordLoading] = useState(false);
  const [wordError, setWordError] = useState<string | null>(null);
  const [wordSavedMsg, setWordSavedMsg] = useState<string | null>(null);
  const [sentenceSavedMsg, setSentenceSavedMsg] = useState<string | null>(null);
  const [speakingPracticeStatus, setSpeakingPracticeStatus] = useState<string | null>(null);
  const [isListeningSpeech, setIsListeningSpeech] = useState(false);
  const [wordAudioLoading, setWordAudioLoading] = useState(false);

  const [aiVoiceOn, setAiVoiceOn] = useState(false);
  const [voiceGender, setVoiceGender] = useState<VoiceGender>(avatarId);
  const [audioSourceMode, setAudioSourceMode] = useState<AudioSourceMode>('original');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [speakingSegmentId, setSpeakingSegmentId] = useState<string | null>(null);

  const [signAvatarOn, setSignAvatarOn] = useState(true);
  const [avatarSize, setAvatarSize] = useState<AvatarOverlaySize>('md');
  const [avatarPosition, setAvatarPosition] = useState<AvatarOverlayPosition>('side');

  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);

  const activeSegment = useMemo(
    () => findActiveSubtitleSegment(segments, currentTimeSec) ?? null,
    [segments, currentTimeSec]
  );

  const signTrackOption = useMemo(
    () =>
      SIGN_LANGUAGE_OPTIONS.find((s) => s.code === languagePrefs.signLanguage) ??
      SIGN_LANGUAGE_OPTIONS[0],
    [languagePrefs.signLanguage]
  );

  const savedWordKeySet = useMemo(
    () => new Set(savedVocabWords.map((w) => w.word.toLowerCase())),
    [savedVocabWords]
  );

  const matchedPhrase = activeSegment?.matchedPhraseId
    ? getPhraseById(activeSegment.matchedPhraseId)
    : null;

  const isOverlayAvatar =
    signAvatarOn && (avatarPosition === 'bottom-right' || avatarPosition === 'bottom-left');

  // Cleanup object URLs, recognition & active audio on unmount
  useEffect(() => {
    return () => {
      stopActiveAudio();
      recognitionRef.current?.stop();
      if (uploadedObjectUrl) {
        URL.revokeObjectURL(uploadedObjectUrl);
      }
    };
  }, [uploadedObjectUrl]);

  // Apply playback speed & mute state to native <video> element
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.playbackRate = playbackSpeed;
    vid.muted = audioSourceMode === 'translated' || aiVoiceOn;
  }, [playbackSpeed, audioSourceMode, aiVoiceOn, uploadedObjectUrl]);

  // Demo / transcript simulated clock when no uploaded <video> element drives playback
  useEffect(() => {
    if (uploadedObjectUrl || !isPlaying) return;
    const intervalMs = 100;
    const timer = window.setInterval(() => {
      setCurrentTimeSec((prev) => {
        const next = prev + (intervalMs / 1000) * playbackSpeed;
        if (next >= durationSec) {
          setIsPlaying(false);
          return 0;
        }
        return next;
      });
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [uploadedObjectUrl, isPlaying, playbackSpeed, durationSec]);

  // Trigger real Gemini TTS when AI Voice + Translated audio plays across segments
  useEffect(() => {
    if (!isPlaying || !aiVoiceOn || !activeSegment) return;
    if (lastSpokenSegIdRef.current === activeSegment.id) return;

    const textToSpeak =
      subtitleMode === 'original'
        ? activeSegment.originalText
        : activeSegment.translatedText || activeSegment.originalText;
    if (!textToSpeak.trim()) return;

    lastSpokenSegIdRef.current = activeSegment.id;
    let cancelled = false;

    const run = async () => {
      setVoiceError(null);
      setSpeakingSegmentId(activeSegment.id);
      try {
        const res = await synthesizeSpeech({
          text: textToSpeak,
          gender: voiceGender,
          language: subtitleMode === 'original' ? 'en' : targetLanguage,
        });
        if (cancelled) return;
        await playBase64Audio(res.audioBase64, res.mimeType, playbackSpeed, () => {
          if (!cancelled) setSpeakingSegmentId(null);
        });
      } catch (err) {
        if (!cancelled) {
          setSpeakingSegmentId(null);
          setVoiceError(
            err instanceof Error
              ? err.message
              : 'Translated voice service is temporarily unavailable.'
          );
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [
    isPlaying,
    aiVoiceOn,
    activeSegment?.id,
    subtitleMode,
    voiceGender,
    targetLanguage,
    playbackSpeed,
  ]);

  const handleLoadUrl = (e: React.FormEvent) => {
    e.preventDefault();
    stopActiveAudio();
    setIsPlaying(false);
    setCurrentTimeSec(0);
    setSavedNotice(false);
    if (uploadedObjectUrl) {
      URL.revokeObjectURL(uploadedObjectUrl);
      setUploadedObjectUrl(null);
      setUploadedFile(null);
    }

    const parsed = parseVideoSource(urlInput);
    setParsedSource(parsed);
    setIsDemoSession(false);
    setVideoTitle(`${getPlatformLabel(parsed.platform)} Video`);
    setProcessingState(parsed.platform === 'unsupported' ? 'error' : 'idle');
    setProcessingError(
      parsed.platform === 'unsupported' ? parsed.restrictionNote : null
    );
  };

  const handleUploadVideo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const check = validateMediaFile(file);
    if (!check.ok) {
      setProcessingState('error');
      setProcessingError(check.error);
      return;
    }

    stopActiveAudio();
    if (uploadedObjectUrl) {
      URL.revokeObjectURL(uploadedObjectUrl);
    }
    const nextUrl = URL.createObjectURL(file);
    setUploadedObjectUrl(nextUrl);
    setUploadedFile(file);
    setParsedSource(null);
    setIsDemoSession(false);
    setVideoTitle(file.name.replace(/\.[^/.]+$/, ''));
    setCurrentTimeSec(0);
    setIsPlaying(false);
    setProcessingState('idle');
    setProcessingError(null);
    setSavedNotice(false);
  };

  const handleGenerateTranslation = async () => {
    setProcessingState('processing');
    setProcessingError(null);
    setSavedNotice(false);

    try {
      if (uploadedFile && !transcriptInput.trim()) {
        const base64 = await blobToBase64(uploadedFile);
        const result = await translateVideoSegments({
          data: base64,
          mimeType: uploadedFile.type || 'video/mp4',
          durationSec: durationSec || 24,
          targetLanguage,
        });
        setDetectedLanguage(result.detectedLanguage);
        setSegments(result.segments);
        setTranscriptInput(result.transcript);
        if (result.segments.length > 0) {
          const maxEnd = Math.max(...result.segments.map((s) => s.endSec));
          if (!uploadedObjectUrl) setDurationSec(maxEnd);
        }
        setProcessingState('completed');
        return;
      }

      if (!transcriptInput.trim()) {
        setProcessingState('error');
        setProcessingError(
          'Paste a transcript below, upload an authorized video file, or load a clearly labeled Demo sample.'
        );
        return;
      }

      const result = await translateVideoSegments({
        transcript: transcriptInput.trim(),
        durationSec: durationSec || 24,
        targetLanguage,
      });
      setDetectedLanguage(result.detectedLanguage);
      setSegments(result.segments);
      if (result.segments.length > 0) {
        setDurationSec(Math.max(...result.segments.map((s) => s.endSec)));
      }
      setProcessingState('completed');
    } catch (err) {
      setProcessingState('error');
      setProcessingError(
        err instanceof Error
          ? err.message
          : 'Translation could not be completed. Please try again.'
      );
    }
  };

  const recordWatchOnce = (title: string, platform: string, url: string, demo: boolean) => {
    const key = `${title}|${url}`;
    if (recordedKeyRef.current === key) return;
    recordedKeyRef.current = key;
    onRecordWatchedVideo({
      id: `watch_${Date.now()}`,
      title: title || 'Translated Video',
      platform,
      sourceUrl: url,
      watchedAtIso: new Date().toISOString(),
      minutesSpent: Math.max(1, Math.round(Math.max(60, durationSec) / 60)),
      isDemo: demo,
    });
  };

  const handleLoadDemo = (sample: SavedVideoTranslation) => {
    stopActiveAudio();
    if (uploadedObjectUrl) {
      URL.revokeObjectURL(uploadedObjectUrl);
      setUploadedObjectUrl(null);
      setUploadedFile(null);
    }
    setParsedSource(null);
    setIsDemoSession(true);
    setUrlInput(sample.sourceUrl);
    setVideoTitle(sample.title);
    setDetectedLanguage(sample.detectedLanguage);
    setTargetLanguage(sample.targetLanguage);
    setSegments(sample.segments);
    setDurationSec(sample.durationSec);
    setCurrentTimeSec(0);
    setIsPlaying(false);
    setProcessingState('completed');
    setProcessingError(null);
    setSavedNotice(false);
    setSelectedWord(null);
    setWordExplanation(null);
    recordedKeyRef.current = null;
  };

  const handleTogglePlay = () => {
    const vid = videoRef.current;
    if (uploadedObjectUrl && vid) {
      if (vid.paused) {
        void vid.play();
        setIsPlaying(true);
        recordWatchOnce(videoTitle, 'uploaded', '', false);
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
      recordWatchOnce(
        videoTitle,
        parsedSource?.platform ?? (isDemoSession ? 'youtube' : 'unsupported'),
        urlInput.trim(),
        isDemoSession
      );
    }
  };

  const handleSeek = (sec: number) => {
    const clamped = Math.max(0, Math.min(durationSec, sec));
    lastSpokenSegIdRef.current = null;
    setCurrentTimeSec(clamped);
    if (videoRef.current && uploadedObjectUrl) {
      videoRef.current.currentTime = clamped;
    }
  };

  const handlePreviewVoice = async (text: string) => {
    setVoiceError(null);
    try {
      const res = await synthesizeSpeech({
        text,
        gender: voiceGender,
        language: targetLanguage,
      });
      await playBase64Audio(res.audioBase64, res.mimeType, playbackSpeed);
    } catch (err) {
      setVoiceError(
        err instanceof Error
          ? err.message
          : 'Could not generate translated voice audio.'
      );
    }
  };

  const handleCopyShareLink = async () => {
    const targetUrl = urlInput.trim() || DEMO_VIDEO_SAMPLES[0].sourceUrl;
    const shareUrl = buildShareLink(targetUrl, window.location.origin);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShareLink(true);
      window.setTimeout(() => setCopiedShareLink(false), 2400);
    } catch {
      setCopiedShareLink(false);
    }
  };

  const handleSaveSession = () => {
    const session: SavedVideoTranslation = {
      id: `vid_${Date.now()}`,
      title: videoTitle || 'Translated Video',
      platform: uploadedFile
        ? 'uploaded'
        : parsedSource?.platform ?? (isDemoSession ? 'youtube' : 'unsupported'),
      sourceUrl: uploadedFile ? '' : urlInput.trim(),
      embedUrl: parsedSource?.embedUrl ?? null,
      detectedLanguage,
      targetLanguage,
      durationSec,
      segments,
      isDemo: isDemoSession,
      createdAtIso: new Date().toISOString(),
    };
    onSaveVideo(session);
    setSavedNotice(true);
  };

  const fetchWordExplanation = async (word: string, seg: SubtitleSegment) => {
    setSelectedWord(word);
    setSelectedSegmentCtx(seg);
    setWordLoading(true);
    setWordError(null);
    setWordSavedMsg(null);
    setSentenceSavedMsg(null);
    setSpeakingPracticeStatus(null);
    try {
      const result = await explainWordWithAi({
        word,
        sentenceOriginal: seg.originalText,
        sentenceTranslation: seg.translatedText || seg.originalText,
        nativeLanguage: languagePrefs.nativeLanguage,
        cefrLevel: languagePrefs.cefrLevel,
      });
      setWordExplanation(result);
    } catch (err) {
      setWordError(
        err instanceof Error
          ? err.message
          : 'AI тайлбар түр ачаалагдсангүй.'
      );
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

  const handleWordClick = (word: string, seg: SubtitleSegment) => {
    if (!learningModeOn) return;
    if (isPlaying) {
      videoRef.current?.pause();
      stopActiveAudio();
      setIsPlaying(false);
    }
    void fetchWordExplanation(word, seg);
  };

  const handlePlayWordAudio = async (text: string, langCode: string = detectedLanguage) => {
    setWordAudioLoading(true);
    try {
      const resolvedLang = TARGET_LANGUAGES.some((l) => l.code === langCode)
        ? (langCode as TargetLanguageCode)
        : 'en';
      const res = await synthesizeSpeech({
        text,
        gender: voiceGender,
        language: resolvedLang,
      });
      await playBase64Audio(res.audioBase64, res.mimeType, playbackSpeed);
    } catch {
      const opt = getLanguageOption(langCode);
      speakWithBrowserVoice(text, opt.ttsLang, playbackSpeed);
    } finally {
      setWordAudioLoading(false);
    }
  };

  const handlePracticeSpeaking = (targetWord: string) => {
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Ctor) {
      setSpeakingPracticeStatus(
        'Энэ хөтөч дуу таних горимыг дэмжихгүй байна. AI дуудлагыг сонсоод давтаж хэлээрэй.'
      );
      return;
    }

    if (isListeningSpeech) {
      recognitionRef.current?.stop();
      setIsListeningSpeech(false);
      return;
    }

    const recognition = new Ctor();
    const langOpt = getLanguageOption(detectedLanguage);
    recognition.lang = langOpt.speechLang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;
    setIsListeningSpeech(true);
    setSpeakingPracticeStatus(`“${targetWord}” гэж тод хэлээрэй…`);

    recognition.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript?.trim() ?? '';
      if (!spoken) {
        setSpeakingPracticeStatus('Дуу сайн сонсогдсонгүй. Дахин оролдоорой.');
        return;
      }
      const normTarget = targetWord.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
      const normSpoken = spoken.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
      if (normSpoken.includes(normTarget) || normTarget.includes(normSpoken)) {
        setSpeakingPracticeStatus(`Сайн байна! Та “${spoken}” гэж зөв хэллээ.`);
      } else {
        setSpeakingPracticeStatus(
          `Та “${spoken}” гэж хэллээ. Дахин “${targetWord}” гэж давтаарай.`
        );
      }
    };
    recognition.onerror = () => {
      setSpeakingPracticeStatus('Микрофонд хандаж чадсангүй. Зөвшөөрлөө шалгана уу.');
      setIsListeningSpeech(false);
    };
    recognition.onend = () => {
      setIsListeningSpeech(false);
    };

    try {
      recognition.start();
    } catch {
      setIsListeningSpeech(false);
      setSpeakingPracticeStatus('Дуу танилтыг эхлүүлж чадсангүй.');
    }
  };

  const handleSaveCurrentWord = () => {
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
    setWordSavedMsg('My Learning үгийн санд хадгалагдлаа.');
  };

  const handleSaveCurrentSentence = () => {
    if (!selectedSegmentCtx) return;
    onSaveSentence({
      id: `sent_${Date.now()}`,
      original: selectedSegmentCtx.originalText,
      translation: selectedSegmentCtx.translatedText || selectedSegmentCtx.originalText,
      language: detectedLanguage,
      videoTitle,
      grammarNote: wordExplanation?.grammarNote,
      savedAtIso: new Date().toISOString(),
    });
    setSentenceSavedMsg('Өгүүлбэр хадгалагдлаа.');
  };

  const subtitleFontClass =
    subtitleSize === 'lg'
      ? 'text-lg sm:text-xl'
      : subtitleSize === 'sm'
        ? 'text-xs sm:text-sm'
        : 'text-sm sm:text-base';

  const subtitleColorClass =
    subtitleColor === 'gold'
      ? 'text-[#f1d27f]'
      : subtitleColor === 'mint'
        ? 'text-[#9be7be]'
        : 'text-white';

  const avatarOverlaySizeClass =
    avatarSize === 'lg'
      ? 'w-52 h-56'
      : avatarSize === 'sm'
        ? 'w-32 h-36'
        : 'w-40 h-44';

  const activeTargetLang = getTargetLanguageOption(targetLanguage);
  const isWordAlreadySaved = selectedWord
    ? savedWordKeySet.has(selectedWord.toLowerCase())
    : false;

  return (
    <div className="min-h-screen w-full bg-[var(--tl-canvas)] text-[var(--tl-text-primary)] pb-24 md:pb-10 overflow-x-hidden">
      <AppHeader active="translate" selectedAvatar={avatarId} onNavigate={onNavigate} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Heading + Demo / Share actions */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <p className="text-xs font-semibold text-[var(--tl-gold-text)]">
                Universal Video Translator · {languagePrefs.cefrLevel}
              </p>
              {parsedSource && (
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                    parsedSource.supportStatus === 'embed'
                      ? 'bg-[#eaf6ee] border-[#9fd3b3] text-[#145534]'
                      : 'bg-[var(--tl-gold-soft)] border-[var(--tl-gold-border)] text-[var(--tl-gold-text)]'
                  }`}
                >
                  {getPlatformLabel(parsedSource.platform)} · {getPlatformStatusLabelMn(parsedSource.supportStatus)}
                </span>
              )}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--tl-text-primary)] [text-wrap:balance]">
              {videoTitle}
            </h1>
            <p className="mt-1 text-sm text-[var(--tl-text-muted)]">
              YouTube, Vimeo, Facebook, TikTok, Instagram, Twitch ·{' '}
              {isDemoSession
                ? 'DEMO жишээ — дурын үг дээр дарж суралцаарай'
                : `Эх хэл: ${detectedLanguage.toUpperCase()} → ${targetLanguage.toUpperCase()}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[var(--tl-surface)] hover:bg-[var(--tl-surface-elevated)] border border-[var(--tl-border)] text-xs sm:text-sm font-medium text-[var(--tl-text-secondary)] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              {copiedShareLink ? (
                <>
                  <Check className="w-4 h-4 text-[var(--tl-success)]" aria-hidden="true" />
                  <span>Share Link Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4 text-[var(--tl-gold-text)]" aria-hidden="true" />
                  <span>Share to T Language</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleSaveSession}
              disabled={segments.length === 0}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[var(--tl-surface)] hover:bg-[var(--tl-surface-elevated)] disabled:opacity-50 border border-[var(--tl-border)] text-xs sm:text-sm font-medium text-[var(--tl-primary)] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              {savedNotice ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Saved to Videos</span>
                </>
              ) : (
                <>
                  <Bookmark className="w-4 h-4" aria-hidden="true" />
                  <span>Save Session</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Source Intake Bar: URL + Upload + Demo Samples */}
        <section
          aria-label="Video source input"
          className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-4 space-y-3"
        >
          <form onSubmit={handleLoadUrl} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1 min-w-0">
              <label htmlFor="video-url-input" className="sr-only">
                Paste YouTube, Vimeo, Facebook, TikTok, Instagram, or Twitch URL
              </label>
              <Link2
                className="w-4 h-4 text-[var(--tl-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="video-url-input"
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="YouTube, Vimeo, Facebook, TikTok, Instagram, Twitch URL…"
                className="w-full min-h-[46px] pl-10 pr-4 py-2 rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] focus:border-[var(--tl-primary)] text-sm text-[var(--tl-text-primary)] placeholder:text-[var(--tl-text-muted)] outline-none"
              />
            </div>

            <div className="flex flex-wrap sm:flex-nowrap gap-2 shrink-0">
              <button
                type="submit"
                className="min-h-[46px] px-4 py-2 rounded-xl bg-[var(--tl-primary)] hover:bg-[var(--tl-primary-hover)] text-[var(--tl-primary-ink)] text-sm font-semibold whitespace-nowrap transition-colors"
              >
                Load URL
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="video/*,audio/*"
                onChange={handleUploadVideo}
                className="sr-only"
                aria-label="Upload authorized video or audio file"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[46px] px-4 py-2 rounded-xl bg-[var(--tl-surface-elevated)] hover:bg-[#e1eae3] border border-[var(--tl-border)] text-[var(--tl-primary)] text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>Upload Video</span>
              </button>
            </div>
          </form>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--tl-text-muted)]">
            <span className="font-medium">Try labeled demo:</span>
            {DEMO_VIDEO_SAMPLES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleLoadDemo(sample)}
                className="min-h-[34px] px-3 rounded-lg bg-[var(--tl-gold-soft)] border border-[var(--tl-gold-border)] text-[var(--tl-gold-text)] font-medium hover:opacity-90 transition-opacity"
              >
                {sample.title}
              </button>
            ))}
          </div>
        </section>

        {/* Main Workspace Grid: Central Player + Translation Settings Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 cols: Video Stage + Controls + Synchronized Timeline */}
          <div className="lg:col-span-8 space-y-5">
            {/* Central Video Stage */}
            <section
              aria-label="Video translation player"
              className="rounded-2xl overflow-hidden border border-[var(--tl-border)] bg-[#0f1f18]"
            >
              <div className="relative w-full aspect-video min-h-[240px] sm:min-h-0 bg-[#0d1c15] flex items-center justify-center overflow-hidden">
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
                    title={`${getPlatformLabel(parsedSource.platform)} official embed`}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <div
                    className={`px-5 sm:px-8 pt-6 text-center max-w-lg space-y-2 sm:space-y-3 ${
                      subtitlesOn && activeSegment ? 'pb-20 sm:pb-24' : 'pb-6'
                    }`}
                  >
                    {isDemoSession ? (
                      <>
                        <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-[#e5c97a]">
                          Interactive Demo Timeline
                        </p>
                        <p className="font-display text-lg sm:text-2xl font-semibold text-white leading-snug">
                          {activeSegment
                            ? activeSegment.originalText
                            : 'Press Play to preview synchronized subtitles, AI voice, and curated sign gestures.'}
                        </p>
                        <p className="hidden sm:block text-xs text-slate-300 leading-relaxed">
                          No external video stream is scraped. Upload your own video file or paste a transcript for live translation.
                        </p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-7 h-7 sm:w-8 sm:h-8 text-[#e5c97a] mx-auto" aria-hidden="true" />
                        <p className="font-display text-base sm:text-lg font-semibold text-white">
                          {parsedSource
                            ? `${getPlatformLabel(parsedSource.platform)} platform restriction`
                            : 'No video loaded yet'}
                        </p>
                        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                          {parsedSource?.restrictionNote ??
                            'Paste a video URL, upload an authorized video clip, or start a Demo sample above.'}
                        </p>
                      </>
                    )}
                  </div>
                )}

                {/* Synchronized Subtitle Overlay */}
                {subtitlesOn && activeSegment && (
                  <div
                    className={`pointer-events-none absolute left-3 right-3 sm:left-4 sm:right-4 z-10 flex justify-center ${
                      subtitlePosition === 'top' ? 'top-3 sm:top-4' : 'bottom-3 sm:bottom-4'
                    } ${
                      isOverlayAvatar && subtitlePosition === 'bottom'
                        ? avatarPosition === 'bottom-right'
                          ? 'sm:pr-44'
                          : 'sm:pl-44'
                        : ''
                    }`}
                  >
                    <div className="pointer-events-auto max-w-[94%] rounded-xl bg-[#0a1812]/90 backdrop-blur-md border border-white/15 px-3.5 sm:px-4 py-2 sm:py-2.5 text-center">
                      {(subtitleMode === 'translated' || subtitleMode === 'bilingual') && (
                        <p className={`${subtitleFontClass} font-semibold ${subtitleColorClass} leading-snug`}>
                          {activeSegment.translatedText || activeSegment.originalText}
                        </p>
                      )}
                      {subtitleMode === 'bilingual' && (
                        <p className="text-[11px] sm:text-sm text-[#ebd392] mt-0.5 leading-snug">
                          {learningModeOn
                            ? tokenizeSubtitleWords(activeSegment.originalText).map((tok, i) =>
                                tok.isClickable ? (
                                  <button
                                    key={`${activeSegment.id}_ov_${i}`}
                                    type="button"
                                    onClick={() => handleWordClick(tok.clean, activeSegment)}
                                    className="underline decoration-[#e1cf9f]/60 decoration-dotted underline-offset-4 hover:bg-[#c19a3e]/35 hover:text-white rounded px-0.5 transition-colors"
                                  >
                                    {tok.raw}
                                  </button>
                                ) : (
                                  <React.Fragment key={`${activeSegment.id}_ov_${i}`}>
                                    {tok.raw}
                                  </React.Fragment>
                                )
                              )
                            : activeSegment.originalText}
                        </p>
                      )}
                      {subtitleMode === 'original' && (
                        <p className={`${subtitleFontClass} font-semibold ${subtitleColorClass} leading-snug`}>
                          {learningModeOn
                            ? tokenizeSubtitleWords(activeSegment.originalText).map((tok, i) =>
                                tok.isClickable ? (
                                  <button
                                    key={`${activeSegment.id}_or_${i}`}
                                    type="button"
                                    onClick={() => handleWordClick(tok.clean, activeSegment)}
                                    className="underline decoration-white/60 decoration-dotted underline-offset-4 hover:bg-[#c19a3e]/35 rounded px-0.5 transition-colors"
                                  >
                                    {tok.raw}
                                  </button>
                                ) : (
                                  <React.Fragment key={`${activeSegment.id}_or_${i}`}>
                                    {tok.raw}
                                  </React.Fragment>
                                )
                              )
                            : activeSegment.originalText}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Optional Picture-in-Picture 3D Sign Avatar Overlay */}
                {isOverlayAvatar && (
                  <div
                    className={`absolute z-20 ${avatarOverlaySizeClass} rounded-xl overflow-hidden border border-[#e1cf9f]/60 bg-[#111926] shadow-lg ${
                      avatarPosition === 'bottom-left' ? 'bottom-3 left-3' : 'bottom-3 right-3'
                    }`}
                  >
                    {matchedPhrase ? (
                      <SignCanvas
                        avatarId={avatarId}
                        phrase={matchedPhrase}
                        isPlaying={isPlaying}
                        speed={playbackSpeed}
                        replayNonce={0}
                        cameraFraming="sign"
                      />
                    ) : (
                      <div className="w-full h-full p-2.5 flex items-center justify-center text-center bg-[#0f1f18] text-[11px] text-slate-200 leading-snug">
                        No verified MSL gesture for this line
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Player Transport Bar */}
              <div className="bg-[var(--tl-primary)] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-1 min-w-[220px]">
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                    className="min-h-[42px] min-w-[42px] rounded-xl bg-white text-[var(--tl-primary)] hover:bg-[#edf2ee] inline-flex items-center justify-center shrink-0 transition-colors"
                  >
                    {isPlaying ? (
                      <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
                    ) : (
                      <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                    )}
                  </button>

                  <span className="text-xs font-mono tabular-nums whitespace-nowrap">
                    {formatTimestamp(currentTimeSec)} / {formatTimestamp(durationSec)}
                  </span>

                  <label htmlFor="video-scrubber" className="sr-only">
                    Playback timeline
                  </label>
                  <input
                    id="video-scrubber"
                    type="range"
                    min={0}
                    max={Math.max(1, durationSec)}
                    step={0.1}
                    value={Math.min(currentTimeSec, durationSec)}
                    onChange={(e) => handleSeek(Number(e.target.value))}
                    className="flex-1 min-w-[80px] accent-[#d7b563]"
                  />
                </div>

                {/* Audio source quick switch */}
                <div
                  role="group"
                  aria-label="Audio track"
                  className="inline-flex p-0.5 rounded-lg bg-[#0d2d1f] border border-white/15 shrink-0"
                >
                  <button
                    type="button"
                    aria-pressed={audioSourceMode === 'original'}
                    onClick={() => {
                      stopActiveAudio();
                      setAudioSourceMode('original');
                      setAiVoiceOn(false);
                    }}
                    className={`min-h-[34px] px-3 rounded-md text-xs font-medium whitespace-nowrap ${
                      audioSourceMode === 'original'
                        ? 'bg-white text-[var(--tl-primary)]'
                        : 'text-white/80 hover:text-white'
                    }`}
                  >
                    Original Audio
                  </button>
                  <button
                    type="button"
                    aria-pressed={audioSourceMode === 'translated'}
                    onClick={() => {
                      setAudioSourceMode('translated');
                      setAiVoiceOn(true);
                      lastSpokenSegIdRef.current = null;
                    }}
                    className={`min-h-[34px] px-3 rounded-md text-xs font-medium whitespace-nowrap ${
                      audioSourceMode === 'translated'
                        ? 'bg-[#c19a3e] text-[#10251b] font-semibold'
                        : 'text-white/80 hover:text-white'
                    }`}
                  >
                    Translated Audio
                  </button>
                </div>
              </div>
            </section>

            {/* Interactive Word Explanation Drawer (Learning Mode) */}
            {learningModeOn && selectedWord && (
              <section
                aria-label="Word explanation panel"
                className="rounded-2xl bg-[var(--tl-surface)] border-2 border-[var(--tl-gold)]/70 p-5 sm:p-6 space-y-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-[var(--tl-gold-text)]">
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        Суралцах горим · {languagePrefs.cefrLevel}
                      </span>
                      {wordExplanation?.source === 'demo' && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--tl-gold-soft)] border border-[var(--tl-gold-border)] text-[var(--tl-gold-text)]">
                          DEMO ТАЙЛБАР
                        </span>
                      )}
                    </div>
                    <h2 className="font-display text-2xl font-bold text-[var(--tl-primary)] break-words">
                      {selectedWord}
                      {wordExplanation?.partOfSpeech && (
                        <span className="ml-2 text-sm font-medium text-[var(--tl-text-muted)]">
                          ({wordExplanation.partOfSpeech})
                        </span>
                      )}
                    </h2>
                    {wordExplanation?.pronunciation && (
                      <p className="text-xs font-mono text-[var(--tl-text-secondary)]">
                        Дуудлага: {wordExplanation.pronunciation}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      recognitionRef.current?.stop();
                      setIsListeningSpeech(false);
                      setSelectedWord(null);
                      setWordExplanation(null);
                      setWordError(null);
                    }}
                    aria-label="Close word explanation"
                    className="min-h-[38px] min-w-[38px] rounded-xl border border-[var(--tl-border)] hover:bg-[var(--tl-surface-elevated)] inline-flex items-center justify-center shrink-0"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {wordLoading ? (
                  <div className="py-6 flex items-center justify-center gap-2 text-sm text-[var(--tl-text-secondary)]">
                    <Loader2 className="w-4 h-4 animate-spin text-[var(--tl-primary)]" aria-hidden="true" />
                    <span>AI үг, дуудлага, дүрмийн тайлбар бэлдэж байна…</span>
                  </div>
                ) : (
                  wordExplanation && (
                    <div className="space-y-4">
                      {wordError && (
                        <div className="rounded-xl bg-[var(--tl-gold-soft)] border border-[var(--tl-gold-border)] px-3.5 py-2.5 text-xs text-[var(--tl-gold-text)] flex items-center justify-between gap-2">
                          <span>{wordError} Дотоод DEMO тайлбар харуулж байна.</span>
                          {selectedSegmentCtx && (
                            <button
                              type="button"
                              onClick={() => void fetchWordExplanation(selectedWord, selectedSegmentCtx)}
                              className="inline-flex items-center gap-1 font-semibold underline shrink-0"
                            >
                              <RotateCcw className="w-3 h-3" aria-hidden="true" />
                              Дахин
                            </button>
                          )}
                        </div>
                      )}

                      <div className="rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] p-4 space-y-1">
                        <p className="text-xs font-semibold text-[var(--tl-text-muted)]">Утга</p>
                        <p className="text-base font-bold text-[var(--tl-primary)]">
                          {wordExplanation.meaning}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] p-3.5 space-y-1">
                          <p className="text-[11px] font-semibold text-[var(--tl-text-muted)]">
                            Өгүүлбэрийн тайлбар
                          </p>
                          <p className="text-sm font-medium text-[var(--tl-text-primary)]">
                            {wordExplanation.sentenceOriginal}
                          </p>
                          <p className="text-xs text-[var(--tl-text-secondary)]">
                            {wordExplanation.sentenceTranslation}
                          </p>
                        </div>

                        <div className="rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] p-3.5 space-y-1">
                          <p className="text-[11px] font-semibold text-[var(--tl-text-muted)]">
                            Өдөр тутмын жишээ
                          </p>
                          <p className="text-sm font-medium text-[var(--tl-text-primary)]">
                            {wordExplanation.dailyExample}
                          </p>
                          <p className="text-xs text-[var(--tl-text-secondary)]">
                            {wordExplanation.dailyExampleTranslation}
                          </p>
                        </div>
                      </div>

                      {wordExplanation.grammarNote && (
                        <div className="rounded-xl bg-[#f1f6f2] border border-[#cde0d3] p-3.5">
                          <p className="text-[11px] font-semibold text-[var(--tl-primary)] mb-0.5">
                            Дүрмийн тайлбар ({wordExplanation.level})
                          </p>
                          <p className="text-xs sm:text-sm text-[var(--tl-text-secondary)] leading-relaxed">
                            {wordExplanation.grammarNote}
                          </p>
                        </div>
                      )}

                      {wordExplanation.wordBreakdown.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-xs font-semibold text-[var(--tl-text-muted)]">
                            Үг бүрээр задлах
                          </p>
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                            {wordExplanation.wordBreakdown.map((item, idx) => (
                              <div
                                key={`${item.word}_${idx}`}
                                className="rounded-lg bg-[var(--tl-canvas)] border border-[var(--tl-border)] px-2.5 py-2"
                              >
                                <p className="text-xs font-bold text-[var(--tl-primary)] truncate">
                                  {item.word}
                                </p>
                                <p className="text-[11px] text-[var(--tl-text-muted)] truncate">
                                  {item.meaning}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--tl-border)]">
                        <button
                          type="button"
                          onClick={() => void handlePlayWordAudio(selectedWord, detectedLanguage)}
                          disabled={wordAudioLoading}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[var(--tl-primary)] hover:bg-[var(--tl-primary-hover)] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          {wordAudioLoading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>AI-аар сонсох</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handlePracticeSpeaking(selectedWord)}
                          className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                            isListeningSpeech
                              ? 'bg-[#c19a3e] border-[#c19a3e] text-[#10251b]'
                              : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-primary)] hover:bg-[var(--tl-surface-elevated)]'
                          }`}
                        >
                          <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isListeningSpeech ? 'Сонсож байна…' : 'Давтаж хэлэх'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleSaveCurrentWord}
                          disabled={isWordAlreadySaved && !wordSavedMsg}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[var(--tl-gold-soft)] border border-[var(--tl-gold-border)] text-[var(--tl-gold-text)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                        >
                          {wordSavedMsg || isWordAlreadySaved ? (
                            <>
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Хадгалсан</span>
                            </>
                          ) : (
                            <>
                              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Үгийн санд хадгалах</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={handleSaveCurrentSentence}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] text-[var(--tl-text-secondary)] hover:text-[var(--tl-primary)] text-xs font-medium inline-flex items-center gap-1.5"
                        >
                          {sentenceSavedMsg ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[var(--tl-success)]" aria-hidden="true" />
                              <span>{sentenceSavedMsg}</span>
                            </>
                          ) : (
                            <>
                              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Өгүүлбэр хадгалах</span>
                            </>
                          )}
                        </button>
                      </div>

                      {speakingPracticeStatus && (
                        <p
                          role="status"
                          className="text-xs text-[var(--tl-primary)] bg-[var(--tl-surface-elevated)] rounded-xl px-3.5 py-2"
                        >
                          {speakingPracticeStatus}
                        </p>
                      )}
                      {wordSavedMsg && (
                        <p role="status" className="text-xs font-medium text-[var(--tl-success)]">
                          {wordSavedMsg}
                        </p>
                      )}
                    </div>
                  )
                )}
              </section>
            )}

            {/* Side-Panel 3D Sign Language Interpreter (when position === 'side') */}
            {signAvatarOn && avatarPosition === 'side' && (
              <section
                aria-label="Sign Language Interpreter"
                className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] overflow-hidden"
              >
                <div className="px-5 py-3 border-b border-[var(--tl-border)] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-semibold text-[var(--tl-primary)]">
                      Дохионы хэлний орчуулагч · {signTrackOption.labelMn}
                    </h2>
                    <p className="text-xs text-[var(--tl-text-muted)]">
                      {signTrackOption.status === 'planned'
                        ? `${signTrackOption.code} төлөвлөгдсөн — одоогоор зөвхөн MSL демо жишээ ажиллана`
                        : matchedPhrase
                          ? 'DEMO дохио (мэргэжлийн MSL орчуулагчаар хараахан баталгаажаагүй)'
                          : 'Энэ өгүүлбэрт батлагдсан дохио хараахан байхгүй тул текстийг хуурамч дохио болгож харуулахгүй'}
                    </p>
                  </div>
                  {matchedPhrase && (
                    <button
                      type="button"
                      onClick={() => onOpenFullAvatar(matchedPhrase.id)}
                      className="min-h-[36px] px-3 rounded-lg bg-[var(--tl-surface-elevated)] text-xs font-medium text-[var(--tl-primary)] hover:underline whitespace-nowrap"
                    >
                      Open Full 3D View
                    </button>
                  )}
                </div>

                {matchedPhrase ? (
                  <div className="grid grid-cols-1 sm:grid-cols-12 items-stretch">
                    <div
                      className={`sm:col-span-5 bg-[#111926] ${
                        avatarSize === 'lg'
                          ? 'h-[300px]'
                          : avatarSize === 'sm'
                            ? 'h-[200px]'
                            : 'h-[240px]'
                      }`}
                    >
                      <SignCanvas
                        avatarId={avatarId}
                        phrase={matchedPhrase}
                        isPlaying={true}
                        speed={playbackSpeed}
                        replayNonce={0}
                        cameraFraming="sign"
                      />
                    </div>
                    <div className="sm:col-span-7 p-5 flex flex-col justify-center space-y-2">
                      <p className="text-xs font-semibold text-[var(--tl-gold-text)]">
                        Matched Gesture · Demo
                      </p>
                      <p className="font-display text-lg font-bold text-[var(--tl-text-primary)]">
                        {matchedPhrase.mongolian}
                      </p>
                      <p className="text-sm text-[var(--tl-text-muted)]">
                        {matchedPhrase.english}
                      </p>
                      <p className="text-xs text-[var(--tl-text-secondary)] pt-2 border-t border-[var(--tl-border)]">
                        {matchedPhrase.widgetPostureHint}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-5 text-sm text-[var(--tl-text-secondary)]">
                    No certified Mongolian Sign Language animation exists for the current sentence yet. Follow the synchronized subtitles above, or select a curated phrase inside Academy.
                  </div>
                )}
              </section>
            )}

            {/* Transcript Input + Translate Action */}
            <section className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="transcript-source-input"
                  className="font-display text-base font-semibold text-[var(--tl-text-primary)]"
                >
                  Generate AI Subtitles & Translation
                </label>
                <span className="text-xs text-[var(--tl-text-muted)]">
                  Target: {activeTargetLang.label} ({activeTargetLang.nativeLabel})
                </span>
              </div>
              <textarea
                id="transcript-source-input"
                rows={3}
                value={transcriptInput}
                onChange={(e) => setTranscriptInput(e.target.value)}
                placeholder="Paste a video transcript here, or leave blank if you uploaded a video file to transcribe and translate automatically…"
                className="w-full rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] focus:border-[var(--tl-primary)] px-4 py-3 text-sm text-[var(--tl-text-primary)] placeholder:text-[var(--tl-text-muted)] outline-none resize-y"
              />
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleGenerateTranslation}
                  disabled={processingState === 'processing'}
                  className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[var(--tl-primary)] hover:bg-[var(--tl-primary-hover)] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  {processingState === 'processing' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Translating…</span>
                    </>
                  ) : (
                    <span>Translate with AI</span>
                  )}
                </button>

                {processingState === 'completed' && !processingError && (
                  <span className="text-xs font-medium text-[var(--tl-success)]">
                    {isDemoSession
                      ? 'Demo subtitles ready'
                      : `Completed · ${segments.length} synced lines`}
                  </span>
                )}
              </div>

              {(processingError || voiceError) && (
                <div
                  role="alert"
                  className="rounded-xl bg-[#fdf3f2] border border-[#e7b7b4] px-4 py-3 text-sm text-[#8b231d] flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="flex-1 space-y-1">
                    <p>{processingError || voiceError}</p>
                    {voiceError && activeSegment && (
                      <button
                        type="button"
                        onClick={() =>
                          speakWithBrowserVoice(
                            activeSegment.translatedText || activeSegment.originalText,
                            activeTargetLang.ttsLang,
                            playbackSpeed
                          )
                        }
                        className="text-xs font-semibold underline text-[var(--tl-primary)]"
                      >
                        Try device voice instead
                      </button>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* Synchronized Clickable Subtitle Timeline */}
            <section
              aria-label="Synchronized subtitle timeline"
              className="rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] overflow-hidden"
            >
              <div className="px-5 py-3.5 border-b border-[var(--tl-border)] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold text-[var(--tl-text-primary)]">
                    Синхрон хадмал
                  </h2>
                  {learningModeOn && (
                    <p className="text-[11px] text-[var(--tl-gold-text)] font-medium">
                      Суралцах горим идэвхтэй: доорх дурын үг дээр дарж утга, дуудлага, дүрэм харна уу
                    </p>
                  )}
                </div>
                <span className="text-xs text-[var(--tl-text-muted)] tabular-nums">
                  {segments.length} мөр
                </span>
              </div>

              {segments.length === 0 ? (
                <p className="p-6 text-sm text-[var(--tl-text-muted)] text-center">
                  Хадмал хараахан үүсээгүй байна. Дээрээс DEMO жишээ сонгох эсвэл видео/текстээ оруулаарай.
                </p>
              ) : (
                <div className="divide-y divide-[var(--tl-border)] max-h-[380px] overflow-y-auto">
                  {segments.map((seg) => {
                    const isActive = activeSegment?.id === seg.id;
                    return (
                      <div
                        key={seg.id}
                        className={`px-5 py-3.5 flex items-start justify-between gap-3 transition-colors ${
                          isActive ? 'bg-[var(--tl-gold-soft)]' : 'hover:bg-[var(--tl-surface-elevated)]'
                        }`}
                      >
                        <div className="flex-1 min-w-0 space-y-1">
                          <button
                            type="button"
                            onClick={() => handleSeek(seg.startSec)}
                            className="flex items-center gap-2 text-xs text-[var(--tl-text-muted)] tabular-nums hover:text-[var(--tl-primary)]"
                          >
                            <span className={isActive ? 'text-[var(--tl-gold-text)] font-semibold' : ''}>
                              {formatTimestamp(seg.startSec)} – {formatTimestamp(seg.endSec)}
                            </span>
                            {seg.matchedPhraseId && (
                              <span className="text-[var(--tl-primary)] font-medium">
                                · Дохионы DEMO
                              </span>
                            )}
                          </button>
                          <p className="text-sm font-semibold text-[var(--tl-text-primary)]">
                            {seg.translatedText || seg.originalText}
                          </p>
                          <p className="text-xs text-[var(--tl-text-secondary)] leading-relaxed">
                            {learningModeOn
                              ? tokenizeSubtitleWords(seg.originalText).map((tok, idx) =>
                                  tok.isClickable ? (
                                    <button
                                      key={`${seg.id}_tl_${idx}`}
                                      type="button"
                                      onClick={() => handleWordClick(tok.clean, seg)}
                                      className={`inline underline decoration-dotted underline-offset-2 rounded px-0.5 transition-colors ${
                                        selectedWord?.toLowerCase() === tok.clean.toLowerCase()
                                          ? 'bg-[var(--tl-primary)] text-white decoration-transparent'
                                          : 'text-[var(--tl-primary)] decoration-[var(--tl-gold)] hover:bg-[var(--tl-gold-soft)]'
                                      }`}
                                    >
                                      {tok.raw}
                                    </button>
                                  ) : (
                                    <React.Fragment key={`${seg.id}_tl_${idx}`}>
                                      {tok.raw}
                                    </React.Fragment>
                                  )
                                )
                              : seg.originalText}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            handlePreviewVoice(seg.translatedText || seg.originalText)
                          }
                          aria-label={`Play translated voice for ${formatTimestamp(seg.startSec)}`}
                          className="min-h-[38px] min-w-[38px] rounded-lg bg-[var(--tl-canvas)] hover:bg-[var(--tl-surface-elevated)] border border-[var(--tl-border)] text-[var(--tl-primary)] inline-flex items-center justify-center shrink-0"
                        >
                          {speakingSegmentId === seg.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Volume2 className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Right 4 cols: Translation Settings Panel */}
          <aside
            aria-label="Translation settings"
            className="lg:col-span-4 rounded-2xl bg-[var(--tl-surface)] border border-[var(--tl-border)] p-5 space-y-6"
          >
            <h2 className="font-display text-lg font-bold text-[var(--tl-primary)] pb-3 border-b border-[var(--tl-border)]">
              Translation Settings
            </h2>

            {/* Languages */}
            <div className="space-y-3">
              <div>
                <p className="text-xs font-semibold text-[var(--tl-text-muted)] mb-1">
                  Original Language
                </p>
                <div className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[var(--tl-surface-muted)] border border-[var(--tl-border)] text-sm font-medium text-[var(--tl-text-primary)]">
                  Auto detect ({detectedLanguage.toUpperCase()})
                </div>
              </div>

              <div>
                <label
                  htmlFor="target-lang-select"
                  className="block text-xs font-semibold text-[var(--tl-text-muted)] mb-1"
                >
                  Target Language
                </label>
                <select
                  id="target-lang-select"
                  value={targetLanguage}
                  onChange={(e) => {
                    const next = e.target.value as TargetLanguageCode;
                    setTargetLanguage(next);
                    onTargetLanguageChange(next);
                  }}
                  className="w-full min-h-[44px] pl-3.5 pr-9 py-2 rounded-xl bg-[var(--tl-canvas)] border border-[var(--tl-border)] focus:border-[var(--tl-primary)] text-sm font-medium text-[var(--tl-text-primary)] outline-none"
                >
                  {TARGET_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label} ({lang.nativeLabel})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Subtitle Controls */}
            <div className="pt-4 border-t border-[var(--tl-border)] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--tl-text-primary)]">
                  <Subtitles className="w-4 h-4 text-[var(--tl-primary)]" aria-hidden="true" />
                  Subtitles
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={subtitlesOn}
                  aria-label="Subtitles"
                  onClick={() => setSubtitlesOn((v) => !v)}
                  className={`relative w-12 h-7 rounded-full transition-colors ${
                    subtitlesOn ? 'bg-[var(--tl-primary)]' : 'bg-[#c5cfc8]'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white transition-transform mx-1 ${
                      subtitlesOn ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {subtitlesOn && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['bilingual', 'translated', 'original'] as SubtitleDisplayMode[]).map(
                      (mode) => (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={subtitleMode === mode}
                          onClick={() => setSubtitleMode(mode)}
                          className={`min-h-[36px] px-2 rounded-lg text-xs font-medium capitalize border transition-colors ${
                            subtitleMode === mode
                              ? 'bg-[var(--tl-primary)] text-white border-[var(--tl-primary)]'
                              : 'bg-[var(--tl-canvas)] text-[var(--tl-text-secondary)] border-[var(--tl-border)]'
                          }`}
                        >
                          {mode}
                        </button>
                      )
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[var(--tl-text-muted)]">Size</span>
                    <div className="inline-flex gap-1">
                      {(['sm', 'md', 'lg'] as SubtitleSize[]).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          aria-pressed={subtitleSize === sz}
                          onClick={() => setSubtitleSize(sz)}
                          className={`min-h-[32px] px-2.5 rounded-md font-medium uppercase border ${
                            subtitleSize === sz
                              ? 'bg-[var(--tl-gold-soft)] border-[var(--tl-gold)] text-[var(--tl-gold-text)]'
                              : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-text-muted)]'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[var(--tl-text-muted)]">Color</span>
                    <div className="inline-flex gap-1">
                      {(
                        [
                          { id: 'white', label: 'White' },
                          { id: 'gold', label: 'Gold' },
                          { id: 'mint', label: 'Mint' },
                        ] as Array<{ id: SubtitleColor; label: string }>
                      ).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          aria-pressed={subtitleColor === c.id}
                          onClick={() => setSubtitleColor(c.id)}
                          className={`min-h-[32px] px-2.5 rounded-md font-medium border ${
                            subtitleColor === c.id
                              ? 'bg-[var(--tl-gold-soft)] border-[var(--tl-gold)] text-[var(--tl-gold-text)]'
                              : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-text-muted)]'
                          }`}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[var(--tl-text-muted)]">Position</span>
                    <div className="inline-flex gap-1">
                      {(['bottom', 'top'] as SubtitlePosition[]).map((pos) => (
                        <button
                          key={pos}
                          type="button"
                          aria-pressed={subtitlePosition === pos}
                          onClick={() => setSubtitlePosition(pos)}
                          className={`min-h-[32px] px-2.5 rounded-md font-medium capitalize border ${
                            subtitlePosition === pos
                              ? 'bg-[var(--tl-gold-soft)] border-[var(--tl-gold)] text-[var(--tl-gold-text)]'
                              : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-text-muted)]'
                          }`}
                        >
                          {pos}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Learning Mode Toggle */}
            <div className="pt-4 border-t border-[var(--tl-border)] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--tl-text-primary)]">
                  <BookOpen className="w-4 h-4 text-[var(--tl-gold-text)]" aria-hidden="true" />
                  Суралцах горим
                </span>
                <p className="text-[11px] text-[var(--tl-text-muted)] mt-0.5">
                  Хадмалын үг дээр дарж утга, дуудлага сурах
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={learningModeOn}
                aria-label="Суралцах горим"
                onClick={() => setLearningModeOn((v) => !v)}
                className={`relative w-12 h-7 rounded-full transition-colors shrink-0 ${
                  learningModeOn ? 'bg-[var(--tl-gold)]' : 'bg-[#c5cfc8]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform mx-1 ${
                    learningModeOn ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* AI Voice Translation Controls */}
            <div className="pt-4 border-t border-[var(--tl-border)] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--tl-text-primary)]">
                  {aiVoiceOn ? (
                    <Volume2 className="w-4 h-4 text-[var(--tl-primary)]" aria-hidden="true" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[var(--tl-text-muted)]" aria-hidden="true" />
                  )}
                  AI Voice Translation
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={aiVoiceOn}
                  aria-label="AI Voice"
                  onClick={() => {
                    const next = !aiVoiceOn;
                    setAiVoiceOn(next);
                    setAudioSourceMode(next ? 'translated' : 'original');
                    if (!next) stopActiveAudio();
                    lastSpokenSegIdRef.current = null;
                  }}
                  className={`relative w-12 h-7 rounded-full transition-colors ${
                    aiVoiceOn ? 'bg-[var(--tl-primary)]' : 'bg-[#c5cfc8]'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white transition-transform mx-1 ${
                      aiVoiceOn ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(['female', 'male'] as VoiceGender[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={voiceGender === g}
                    onClick={() => setVoiceGender(g)}
                    className={`min-h-[38px] px-3 rounded-lg text-xs font-medium capitalize border transition-colors ${
                      voiceGender === g
                        ? 'bg-[var(--tl-primary)] text-white border-[var(--tl-primary)]'
                        : 'bg-[var(--tl-canvas)] text-[var(--tl-text-secondary)] border-[var(--tl-border)]'
                    }`}
                  >
                    {g} Voice
                  </button>
                ))}
              </div>
            </div>

            {/* Sign Language Avatar Controls */}
            <div className="pt-4 border-t border-[var(--tl-border)] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--tl-text-primary)]">
                  <UserCheck className="w-4 h-4 text-[var(--tl-primary)]" aria-hidden="true" />
                  Sign Avatar (MSL)
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={signAvatarOn}
                  aria-label="Sign Avatar"
                  onClick={() => setSignAvatarOn((v) => !v)}
                  className={`relative w-12 h-7 rounded-full transition-colors ${
                    signAvatarOn ? 'bg-[var(--tl-primary)]' : 'bg-[#c5cfc8]'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white transition-transform mx-1 ${
                      signAvatarOn ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {signAvatarOn && (
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--tl-text-muted)]">Size</span>
                    <div className="inline-flex gap-1">
                      {(['sm', 'md', 'lg'] as AvatarOverlaySize[]).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          aria-pressed={avatarSize === sz}
                          onClick={() => setAvatarSize(sz)}
                          className={`min-h-[32px] px-2.5 rounded-md font-medium uppercase border ${
                            avatarSize === sz
                              ? 'bg-[var(--tl-gold-soft)] border-[var(--tl-gold)] text-[var(--tl-gold-text)]'
                              : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-text-muted)]'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <span className="text-[var(--tl-text-muted)] block">Position</span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'side', label: 'Side' },
                          { id: 'bottom-left', label: 'Left' },
                          { id: 'bottom-right', label: 'Right' },
                        ] as Array<{ id: AvatarOverlayPosition; label: string }>
                      ).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          aria-pressed={avatarPosition === p.id}
                          onClick={() => setAvatarPosition(p.id)}
                          className={`min-h-[34px] px-2 rounded-md font-medium border ${
                            avatarPosition === p.id
                              ? 'bg-[var(--tl-gold-soft)] border-[var(--tl-gold)] text-[var(--tl-gold-text)]'
                              : 'bg-[var(--tl-canvas)] border-[var(--tl-border)] text-[var(--tl-text-muted)]'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Playback Speed */}
            <div className="pt-4 border-t border-[var(--tl-border)] space-y-2.5">
              <p className="text-sm font-semibold text-[var(--tl-text-primary)]">
                Playback Speed
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                {PLAYBACK_SPEEDS.map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    aria-pressed={playbackSpeed === spd}
                    onClick={() => setPlaybackSpeed(spd)}
                    className={`min-h-[38px] rounded-lg text-xs font-medium tabular-nums border transition-colors ${
                      playbackSpeed === spd
                        ? 'bg-[var(--tl-primary)] text-white border-[var(--tl-primary)]'
                        : 'bg-[var(--tl-canvas)] text-[var(--tl-text-secondary)] border-[var(--tl-border)]'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--tl-border)] flex items-start gap-2 text-xs text-[var(--tl-text-muted)] leading-relaxed">
              <Copy className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--tl-gold-text)]" aria-hidden="true" />
              <span>
                Respects platform copyrights & API policies. Only authorized embeds, user uploads, and user-provided transcripts are translated.
              </span>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};
