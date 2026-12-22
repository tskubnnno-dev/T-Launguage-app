import { AvatarId } from '../data/signLibrary';
import {
  CefrLevel,
  QuizQuestion,
  WordExplanation,
} from './languageLearning';
import { SubtitleSegment, TargetLanguageCode } from './videoTranslator';

export interface InterpretResponse {
  detectedLanguage: string;
  mongolian: string;
  english: string;
  summaryMn: string;
  matchedPhraseId: string | null;
  signNoteMn: string;
  verificationStatus: 'demo_unverified' | 'verified';
}

export interface TranscribeResponse {
  transcript: string;
  message?: string;
}

export interface TranslateVideoResponse {
  detectedLanguage: string;
  targetLanguage: TargetLanguageCode;
  transcript: string;
  segments: SubtitleSegment[];
}

export interface TtsResponse {
  audioBase64: string;
  mimeType: string;
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number = 30000
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('Серверээс хариу ирэх хугацаа хэтэрлээ. Дахин оролдоно уу.');
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

async function parseError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    if (data?.error) return data.error;
  } catch {
    // ignore JSON parse failure
  }
  return 'Одоогоор хүсэлтийг боловсруулж чадсангүй. Дахин оролдоно уу.';
}

export async function interpretText(
  text: string,
  mode: 'interpret' | 'summarize' = 'interpret'
): Promise<InterpretResponse> {
  const res = await fetchWithTimeout('/api/interpret', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, mode }),
  });

  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return (await res.json()) as InterpretResponse;
}

export async function transcribeMediaBase64(params: {
  data: string;
  mimeType: string;
  language: 'auto' | 'mn' | 'en';
}): Promise<TranscribeResponse> {
  const res = await fetchWithTimeout(
    '/api/transcribe',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    },
    45000
  );

  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return (await res.json()) as TranscribeResponse;
}

export async function translateVideoSegments(params: {
  transcript?: string;
  data?: string;
  mimeType?: string;
  durationSec?: number;
  targetLanguage: TargetLanguageCode;
}): Promise<TranslateVideoResponse> {
  const res = await fetchWithTimeout(
    '/api/translate-video',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    },
    45000
  );

  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return (await res.json()) as TranslateVideoResponse;
}

export async function explainWordWithAi(params: {
  word: string;
  sentenceOriginal: string;
  sentenceTranslation: string;
  nativeLanguage: TargetLanguageCode;
  cefrLevel: CefrLevel;
}): Promise<WordExplanation> {
  const res = await fetchWithTimeout('/api/explain-word', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return (await res.json()) as WordExplanation;
}

export async function askAiTutor(params: {
  message: string;
  nativeLanguage: TargetLanguageCode;
  learningLanguages: TargetLanguageCode[];
  cefrLevel: CefrLevel;
  savedWords: string[];
  watchedTitles: string[];
}): Promise<{ reply: string }> {
  const res = await fetchWithTimeout('/api/ai-tutor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return (await res.json()) as { reply: string };
}

export async function generateAiQuiz(params: {
  words: Array<{ word: string; meaning: string }>;
  cefrLevel: CefrLevel;
  nativeLanguage: TargetLanguageCode;
}): Promise<{ questions: QuizQuestion[] }> {
  const res = await fetchWithTimeout('/api/generate-quiz', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return (await res.json()) as { questions: QuizQuestion[] };
}

export async function synthesizeSpeech(params: {
  text: string;
  gender: AvatarId;
  language: TargetLanguageCode;
}): Promise<TtsResponse> {
  const res = await fetchWithTimeout('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return (await res.json()) as TtsResponse;
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Файлыг унших үед алдаа гарлаа.'));
    reader.readAsDataURL(blob);
  });
}

let activeAudioEl: HTMLAudioElement | null = null;

export function stopActiveAudio(): void {
  if (activeAudioEl) {
    activeAudioEl.pause();
    activeAudioEl.src = '';
    activeAudioEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export async function playBase64Audio(
  base64: string,
  mimeType: string = 'audio/wav',
  playbackRate: number = 1,
  onEnded?: () => void
): Promise<void> {
  stopActiveAudio();
  const audio = new Audio(`data:${mimeType};base64,${base64}`);
  audio.playbackRate = Math.max(0.5, Math.min(2, playbackRate));
  activeAudioEl = audio;
  if (onEnded) {
    audio.addEventListener('ended', onEnded, { once: true });
    audio.addEventListener('error', onEnded, { once: true });
  }
  await audio.play();
}

export function speakWithBrowserVoice(
  text: string,
  lang: string = 'mn-MN',
  rate: number = 1,
  onEnded?: () => void
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  stopActiveAudio();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = Math.max(0.6, Math.min(1.8, rate));
  if (onEnded) {
    utterance.onend = onEnded;
    utterance.onerror = onEnded;
  }
  window.speechSynthesis.speak(utterance);
  return true;
}
