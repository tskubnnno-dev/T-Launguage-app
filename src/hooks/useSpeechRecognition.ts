import { useCallback, useEffect, useRef, useState } from 'react';
import { CaptionLanguage } from '../utils/communication';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

interface UseSpeechRecognitionOptions {
  language: CaptionLanguage;
  onFinalTranscript?: (text: string) => void;
}

export function useSpeechRecognition({
  language,
  onFinalTranscript,
}: UseSpeechRecognitionOptions) {
  const [supported] = useState<boolean>(() => Boolean(getSpeechRecognitionCtor()));
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const shouldKeepListeningRef = useRef(false);
  const onFinalRef = useRef(onFinalTranscript);
  onFinalRef.current = onFinalTranscript;

  const stop = useCallback(() => {
    shouldKeepListeningRef.current = false;
    setListening(false);
    setInterimText('');
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore if already stopped
    }
    recognitionRef.current = null;
  }, []);

  const start = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setErrorMessage(
        'Таны хөтөч шууд яриа таних горимыг дэмжихгүй байна. Дуу бичиж хөрвүүлэх товч эсвэл бичвэрээр оруулна уу.'
      );
      return;
    }

    setErrorMessage(null);
    stop();

    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = language;

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const phrase = res[0]?.transcript?.trim() ?? '';
        if (!phrase) continue;
        if (res.isFinal) {
          onFinalRef.current?.(phrase);
        } else {
          interim = interim ? `${interim} ${phrase}` : phrase;
        }
      }
      setInterimText(interim);
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setErrorMessage(
          'Микрофоны зөвшөөрөл хаалттай байна. Хөтчийн тохиргооноос микрофоноо зөвшөөрнө үү.'
        );
        shouldKeepListeningRef.current = false;
        setListening(false);
      } else if (event.error === 'no-speech') {
        // Silent pause is normal during live captions
      } else if (event.error === 'audio-capture') {
        setErrorMessage('Микрофон төхөөрөмж олдсонгүй. Бичвэр оруулах эсвэл аудио файл сонгоно уу.');
        shouldKeepListeningRef.current = false;
        setListening(false);
      } else if (event.error === 'language-not-supported') {
        setErrorMessage(
          'Энэ хөтөч сонгосон хэлийг шууд танихгүй байна. Дуу бичиж хөрвүүлэх товчийг ашиглаарай.'
        );
        shouldKeepListeningRef.current = false;
        setListening(false);
      } else {
        setErrorMessage('Шууд яриа таних үед түр саатал гарлаа. Дахин эхлүүлж үзнэ үү.');
        shouldKeepListeningRef.current = false;
        setListening(false);
      }
    };

    recognition.onend = () => {
      if (shouldKeepListeningRef.current) {
        try {
          recognition.start();
        } catch {
          shouldKeepListeningRef.current = false;
          setListening(false);
        }
      } else {
        setListening(false);
        setInterimText('');
      }
    };

    try {
      shouldKeepListeningRef.current = true;
      recognitionRef.current = recognition;
      recognition.start();
      setListening(true);
    } catch {
      shouldKeepListeningRef.current = false;
      setListening(false);
      setErrorMessage('Микрофоныг эхлүүлж чадсангүй. Дахин оролдоно уу.');
    }
  }, [language, stop]);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return {
    supported,
    listening,
    interimText,
    errorMessage,
    clearError: () => setErrorMessage(null),
    start,
    stop,
  };
}
