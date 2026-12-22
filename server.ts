import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared Gemini client for text translation, summarization, and sign-phrase mapping
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

// Dedicated v1beta client for audio transcription (gemini-3.5-transcribe) & TTS (gemini-3.8-flash-lite-tts)
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

const KNOWN_PHRASE_IDS = [
  'hello_how_are_you',
  'thank_you',
  'good_morning',
  'nice_to_meet_you',
  'please_help',
] as const;

const ALLOWED_MEDIA_MIME_TYPES = new Set([
  'audio/mp3',
  'audio/mpeg',
  'audio/wav',
  'audio/wave',
  'audio/x-wav',
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/aac',
  'audio/flac',
  'video/mp4',
  'video/webm',
  'video/quicktime',
]);

function normalizeMimeType(raw: string): string {
  const base = raw.split(';')[0].trim().toLowerCase();
  if (base === 'audio/m4a') return 'audio/mp4';
  if (base === 'audio/x-m4a') return 'audio/mp4';
  if (base === 'audio/wave' || base === 'audio/x-wav') return 'audio/wav';
  if (base === 'audio/mpeg') return 'audio/mp3';
  return base;
}

function getApiErrorStatus(err: unknown): number {
  if (typeof err === 'object' && err !== null) {
    const rec = err as { status?: number; statusCode?: number };
    if (typeof rec.status === 'number' && rec.status >= 400 && rec.status < 600) {
      return rec.status;
    }
    if (
      typeof rec.statusCode === 'number' &&
      rec.statusCode >= 400 &&
      rec.statusCode < 600
    ) {
      return rec.statusCode;
    }
  }
  return 500;
}

function toUserFriendlyErrorMessage(err: unknown): string {
  const status = getApiErrorStatus(err);
  if (!process.env.GEMINI_API_KEY) {
    return 'Орчуулга болон дуу боловсруулах үйлчилгээний тохиргоо дутуу байна. Түр хүлээгээд дахин оролдоно уу.';
  }
  if (status === 401 || status === 403) {
    return 'Орчуулгын үйлчилгээнд нэвтрэх эрх баталгаажаагүй байна. Settings > Secrets хэсгээс тохиргоогоо шалгана уу.';
  }
  if (status === 429) {
    return 'Хүсэлтийн хязгаар түр хэтэрсэн байна. Хэдхэн секундийн дараа дахин оролдоно уу.';
  }
  return 'Одоогоор хүсэлтийг боловсруулж чадсангүй. Холболтоо шалгаад дахин оролдоно уу.';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  // Translate Mongolian <-> English, summarize speech/video text, and honestly map to supported sign phrases
  app.post('/api/interpret', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: toUserFriendlyErrorMessage(new Error('missing_key')),
          code: 'SERVICE_UNAVAILABLE',
        });
        return;
      }

      const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const mode =
        req.body?.mode === 'summarize' ? 'summarize' : 'interpret';

      if (!rawText) {
        res.status(400).json({
          error: 'Орчуулах эсвэл тайлбарлах текстээ оруулна уу.',
          code: 'EMPTY_INPUT',
        });
        return;
      }

      if (rawText.length > 6000) {
        res.status(400).json({
          error: 'Нэг удаад 6000 тэмдэгтээс бага текст оруулна уу.',
          code: 'INPUT_TOO_LONG',
        });
        return;
      }

      const systemInstruction = [
        'You are a careful, honest bilingual Mongolian-English communication assistant for deaf, hard-of-hearing, and speech-impaired users.',
        'Always respond with strict JSON matching the requested schema.',
        'Translate accurately between Mongolian and English.',
        'If the input is in Mongolian, keep mongolian natural and provide an accurate english translation.',
        'If the input is in English or another language, translate clearly into natural Mongolian and keep english clean.',
        `Only set matchedPhraseId to one of [${KNOWN_PHRASE_IDS.join(', ')}] when the user text genuinely conveys the SAME core meaning as that phrase:`,
        '- hello_how_are_you: "Hello! How are you?" / "Сайн байна уу? Та сайн байна уу?"',
        '- thank_you: "Thank you very much." / "Маш их баярлалаа."',
        '- good_morning: "Good morning! Have a bright day." / "Өглөөний мэнд! Өдрийг сайхан өнгөрүүлээрэй."',
        '- nice_to_meet_you: "Nice to meet you." / "Тантай танилцсандаа таатай байна."',
        '- please_help: "Can you help me, please?" / "Надад туслаач, гуйж байна?"',
        'If the meaning does NOT closely match any of those 5 phrases, you MUST set matchedPhraseId to null. Never guess an unrelated gesture.',
        'For signGuidanceMn, write 1-2 short, humble Mongolian sentences explaining how to express the key idea clearly in visual/plain communication, explicitly remembering that certified Mongolian Sign Language translation requires a human interpreter.',
        mode === 'summarize'
          ? 'Provide a crisp 1-2 sentence summary in summaryMn highlighting the main takeaway for someone reading captions.'
          : 'Provide a concise 1-sentence summary in summaryMn only if the input is longer than 12 words; otherwise return an empty string.',
      ].join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: rawText,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              detectedLanguage: { type: 'string', description: 'mn, en, or other' },
              mongolian: { type: 'string', description: 'Natural Mongolian text' },
              english: { type: 'string', description: 'Natural English translation' },
              summaryMn: { type: 'string', description: 'Short summary in Mongolian if long' },
              matchedPhraseId: {
                type: 'string',
                nullable: true,
                description: 'One of the 5 curated phrase IDs, or null if no close match',
              },
              signNoteMn: {
                type: 'string',
                description: 'Plain Mongolian note about sign visual representation and limitations',
              },
            },
            required: [
              'detectedLanguage',
              'mongolian',
              'english',
              'summaryMn',
              'matchedPhraseId',
              'signNoteMn',
            ],
          },
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        throw new Error('empty_model_response');
      }

      const parsed = JSON.parse(rawJson) as {
        detectedLanguage?: string;
        mongolian?: string;
        english?: string;
        summaryMn?: string;
        matchedPhraseId?: string | null;
        signNoteMn?: string;
      };

      const matched =
        typeof parsed.matchedPhraseId === 'string' &&
        (KNOWN_PHRASE_IDS as readonly string[]).includes(parsed.matchedPhraseId)
          ? parsed.matchedPhraseId
          : null;

      res.json({
        detectedLanguage: parsed.detectedLanguage || 'mn',
        mongolian: parsed.mongolian?.trim() || rawText,
        english: parsed.english?.trim() || '',
        summaryMn: parsed.summaryMn?.trim() || '',
        matchedPhraseId: matched,
        signNoteMn:
          parsed.signNoteMn?.trim() ||
          'Энэ өгүүлбэрт бүрэн баталгаажсан дохионы бичлэг одоогоор байхгүй тул хадмал текстийг ашиглан харилцана уу.',
        verificationStatus: 'demo_unverified',
      });
    } catch (err) {
      const status = getApiErrorStatus(err);
      res.status(status).json({
        error: toUserFriendlyErrorMessage(err),
        code: 'INTERPRET_FAILED',
      });
    }
  });

  // Transcribe recorded microphone audio or uploaded audio/video clip
  app.post('/api/transcribe', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: toUserFriendlyErrorMessage(new Error('missing_key')),
          code: 'SERVICE_UNAVAILABLE',
        });
        return;
      }

      const rawData = typeof req.body?.data === 'string' ? req.body.data.trim() : '';
      const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType : '';
      const languageHint =
        req.body?.language === 'en'
          ? 'English'
          : req.body?.language === 'mn'
            ? 'Mongolian'
            : 'auto-detect (likely Mongolian or English)';

      if (!rawData || !rawMime) {
        res.status(400).json({
          error: 'Хөрвүүлэх дуу эсвэл видео файлаа сонгоно уу.',
          code: 'EMPTY_MEDIA',
        });
        return;
      }

      const mimeType = normalizeMimeType(rawMime);
      if (!ALLOWED_MEDIA_MIME_TYPES.has(mimeType)) {
        res.status(400).json({
          error: 'Дэмжигдэхгүй файлын төрөл байна. MP3, WAV, M4A, WebM, MP4 эсвэл MOV файл сонгоно уу.',
          code: 'UNSUPPORTED_MEDIA',
        });
        return;
      }

      const isVideo = mimeType.startsWith('video/');
      const blockType = isVideo ? 'video' : 'audio';

      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: blockType,
            data: rawData,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text: `Transcribe the spoken speech verbatim as clear captions. Expected language: ${languageHint}. Return only the spoken transcript without extra commentary.`,
          },
        ],
        store: false,
      });

      const transcript = interaction.output_text?.trim() || '';
      if (!transcript) {
        res.json({
          transcript: '',
          message: 'Энэ бичлэгт тод сонсогдох яриа олдсонгүй.',
        });
        return;
      }

      res.json({ transcript });
    } catch (err) {
      const status = getApiErrorStatus(err);
      res.status(status).json({
        error: toUserFriendlyErrorMessage(err),
        code: 'TRANSCRIBE_FAILED',
      });
    }
  });

  // Synchronized subtitle generation & translation for uploaded media or transcripts
  app.post('/api/translate-video', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: toUserFriendlyErrorMessage(new Error('missing_key')),
          code: 'SERVICE_UNAVAILABLE',
        });
        return;
      }

      const targetLangNames: Record<string, string> = {
        mn: 'Mongolian',
        en: 'English',
        zh: 'Chinese (Simplified)',
        ko: 'Korean',
        ja: 'Japanese',
        ru: 'Russian',
        de: 'German',
        fr: 'French',
        es: 'Spanish',
      };

      const targetCode =
        typeof req.body?.targetLanguage === 'string' &&
        req.body.targetLanguage in targetLangNames
          ? req.body.targetLanguage
          : 'mn';
      const targetName = targetLangNames[targetCode];

      const rawDuration = Number(req.body?.durationSec);
      const durationSec =
        Number.isFinite(rawDuration) && rawDuration > 0
          ? Math.min(3600, rawDuration)
          : 24;

      let sourceTranscript =
        typeof req.body?.transcript === 'string'
          ? req.body.transcript.trim()
          : '';

      const rawData = typeof req.body?.data === 'string' ? req.body.data.trim() : '';
      const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType : '';

      if (!sourceTranscript && rawData && rawMime) {
        const mimeType = normalizeMimeType(rawMime);
        if (!ALLOWED_MEDIA_MIME_TYPES.has(mimeType)) {
          res.status(400).json({
            error: 'Unsupported media format. Please upload MP4, WebM, MOV, MP3, WAV, or M4A.',
            code: 'UNSUPPORTED_MEDIA',
          });
          return;
        }
        const blockType = mimeType.startsWith('video/') ? 'video' : 'audio';
        const transcribeInteraction = await audioAi.interactions.create({
          model: 'gemini-3.5-transcribe',
          input: [
            { type: blockType, data: rawData, mime_type: mimeType },
            {
              type: 'text',
              text: 'Transcribe all spoken speech verbatim as clear subtitle sentences. Return only the spoken transcript.',
            },
          ],
          store: false,
        });
        sourceTranscript = transcribeInteraction.output_text?.trim() || '';
      }

      if (!sourceTranscript) {
        res.status(400).json({
          error: 'No spoken transcript found. Paste a transcript or upload a video with clear speech.',
          code: 'EMPTY_TRANSCRIPT',
        });
        return;
      }

      if (sourceTranscript.length > 8000) {
        res.status(400).json({
          error: 'Please keep transcripts under 8,000 characters per request.',
          code: 'INPUT_TOO_LONG',
        });
        return;
      }

      const systemInstruction = [
        `You are a precise multilingual video subtitle translator. Detect the original language code (e.g., "en", "mn", "ja", "ko", "fr") and split the transcript into concise, readable subtitle segments totaling roughly ${Math.round(durationSec)} seconds.`,
        `Translate every segment accurately into natural ${targetName}.`,
        'Ensure startSec and endSec are strictly increasing numbers starting at 0 with no overlaps.',
        `Only set matchedPhraseId to one of [${KNOWN_PHRASE_IDS.join(', ')}] when a segment genuinely carries the SAME core meaning as that phrase:`,
        '- hello_how_are_you: "Hello! How are you?" / "Сайн байна уу? Та сайн байна уу?"',
        '- thank_you: "Thank you very much." / "Маш их баярлалаа."',
        '- good_morning: "Good morning! Have a bright day." / "Өглөөний мэнд! Өдрийг сайхан өнгөрүүлээрэй."',
        '- nice_to_meet_you: "Nice to meet you." / "Тантай танилцсандаа таатай байна."',
        '- please_help: "Can you help me, please?" / "Надад туслаач, гуйж байна?"',
        'Otherwise set matchedPhraseId to null. Never substitute unrelated sign gestures.',
      ].join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: sourceTranscript,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              detectedLanguage: { type: 'string' },
              segments: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    startSec: { type: 'number' },
                    endSec: { type: 'number' },
                    originalText: { type: 'string' },
                    translatedText: { type: 'string' },
                    matchedPhraseId: { type: 'string', nullable: true },
                  },
                  required: [
                    'startSec',
                    'endSec',
                    'originalText',
                    'translatedText',
                    'matchedPhraseId',
                  ],
                },
              },
            },
            required: ['detectedLanguage', 'segments'],
          },
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) throw new Error('empty_model_response');

      const parsed = JSON.parse(rawJson) as {
        detectedLanguage?: string;
        segments?: Array<{
          startSec?: number;
          endSec?: number;
          originalText?: string;
          translatedText?: string;
          matchedPhraseId?: string | null;
        }>;
      };

      const cleanedSegments = (parsed.segments ?? [])
        .map((seg, idx) => {
          const matched =
            typeof seg.matchedPhraseId === 'string' &&
            (KNOWN_PHRASE_IDS as readonly string[]).includes(seg.matchedPhraseId)
              ? seg.matchedPhraseId
              : null;
          const start = Number.isFinite(seg.startSec) ? Math.max(0, Number(seg.startSec)) : idx * 4;
          const end = Number.isFinite(seg.endSec)
            ? Math.max(start + 1.5, Number(seg.endSec))
            : start + 4;
          return {
            id: `seg_${idx + 1}`,
            startSec: Number(start.toFixed(1)),
            endSec: Number(end.toFixed(1)),
            originalText: (seg.originalText ?? '').trim(),
            translatedText: (seg.translatedText ?? '').trim(),
            matchedPhraseId: matched,
          };
        })
        .filter((s) => s.originalText || s.translatedText);

      res.json({
        detectedLanguage: parsed.detectedLanguage || 'auto',
        targetLanguage: targetCode,
        transcript: sourceTranscript,
        segments: cleanedSegments,
      });
    } catch (err) {
      const status = getApiErrorStatus(err);
      res.status(status).json({
        error: toUserFriendlyErrorMessage(err),
        code: 'TRANSLATE_VIDEO_FAILED',
      });
    }
  });

  // Real Text-to-Speech via Gemini 3.8 Flash Lite TTS (returns WAV base64)
  app.post('/api/tts', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: toUserFriendlyErrorMessage(new Error('missing_key')),
          code: 'SERVICE_UNAVAILABLE',
        });
        return;
      }

      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const voice = req.body?.gender === 'female' ? 'Kore' : 'Puck';
      const langMap: Record<string, string> = {
        mn: 'mn-MN',
        en: 'en-US',
        zh: 'zh-CN',
        ko: 'ko-KR',
        ja: 'ja-JP',
        ru: 'ru-RU',
        de: 'de-DE',
        fr: 'fr-FR',
        es: 'es-ES',
      };
      const language =
        typeof req.body?.language === 'string' && req.body.language in langMap
          ? langMap[req.body.language]
          : 'mn-MN';

      if (!text) {
        res.status(400).json({
          error: 'Уншуулах текстээ оруулна уу.',
          code: 'EMPTY_TEXT',
        });
        return;
      }

      if (text.length > 1200) {
        res.status(400).json({
          error: 'Нэг удаад 1200 тэмдэгтээс бага текст уншуулна уу.',
          code: 'TEXT_TOO_LONG',
        });
        return;
      }

      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text,
            annotations: [
              {
                type: 'speech_metadata',
                style: 'Clear, calm, natural conversational pace for accessibility',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language,
              voice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        throw new Error('empty_audio_response');
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
      });
    } catch (err) {
      const status = getApiErrorStatus(err);
      res.status(status).json({
        error: toUserFriendlyErrorMessage(err),
        code: 'TTS_FAILED',
      });
    }
  });

  // T LANGUAGE 2.0: Interactive word & sentence breakdown tailored to CEFR level
  app.post('/api/explain-word', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: toUserFriendlyErrorMessage(new Error('missing_key')),
          code: 'SERVICE_UNAVAILABLE',
        });
        return;
      }

      const word = typeof req.body?.word === 'string' ? req.body.word.trim().slice(0, 80) : '';
      const sentenceOriginal =
        typeof req.body?.sentenceOriginal === 'string'
          ? req.body.sentenceOriginal.trim().slice(0, 500)
          : '';
      const sentenceTranslation =
        typeof req.body?.sentenceTranslation === 'string'
          ? req.body.sentenceTranslation.trim().slice(0, 500)
          : '';
      const nativeLanguage =
        typeof req.body?.nativeLanguage === 'string' ? req.body.nativeLanguage : 'mn';
      const cefrLevel =
        typeof req.body?.cefrLevel === 'string' ? req.body.cefrLevel : 'A2';

      if (!word || !sentenceOriginal) {
        res.status(400).json({
          error: 'Тайлбарлах үг болон өгүүлбэр шаардлагатай.',
          code: 'EMPTY_WORD',
        });
        return;
      }

      const langLabel =
        nativeLanguage === 'en' ? 'English' : nativeLanguage === 'mn' ? 'Mongolian' : nativeLanguage;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: JSON.stringify({ word, sentenceOriginal, sentenceTranslation, cefrLevel }),
        system_instruction: [
          `You are a clear, encouraging language tutor explaining vocabulary for a learner at CEFR level ${cefrLevel}.`,
          `Write all meanings, partOfSpeech, grammarNote, and dailyExampleTranslation in natural ${langLabel}.`,
          'Provide phonetic pronunciation with a simple phonetic hint.',
          'Break down every main word in sentenceOriginal inside wordBreakdown (max 10 items).',
          'Return strict JSON matching the requested schema.',
        ].join('\n'),
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              meaning: { type: 'string' },
              pronunciation: { type: 'string' },
              partOfSpeech: { type: 'string' },
              sentenceTranslation: { type: 'string' },
              grammarNote: { type: 'string' },
              dailyExample: { type: 'string' },
              dailyExampleTranslation: { type: 'string' },
              wordBreakdown: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    word: { type: 'string' },
                    meaning: { type: 'string' },
                    pronunciation: { type: 'string' },
                  },
                  required: ['word', 'meaning'],
                },
              },
            },
            required: [
              'meaning',
              'pronunciation',
              'partOfSpeech',
              'sentenceTranslation',
              'grammarNote',
              'dailyExample',
              'dailyExampleTranslation',
              'wordBreakdown',
            ],
          },
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) throw new Error('empty_model_response');
      const parsed = JSON.parse(rawJson) as Record<string, unknown>;

      res.json({
        word,
        sentenceOriginal,
        sentenceTranslation:
          typeof parsed.sentenceTranslation === 'string' && parsed.sentenceTranslation.trim()
            ? parsed.sentenceTranslation.trim()
            : sentenceTranslation,
        meaning: typeof parsed.meaning === 'string' ? parsed.meaning.trim() : '',
        pronunciation: typeof parsed.pronunciation === 'string' ? parsed.pronunciation.trim() : '',
        partOfSpeech: typeof parsed.partOfSpeech === 'string' ? parsed.partOfSpeech.trim() : '',
        grammarNote: typeof parsed.grammarNote === 'string' ? parsed.grammarNote.trim() : '',
        dailyExample: typeof parsed.dailyExample === 'string' ? parsed.dailyExample.trim() : '',
        dailyExampleTranslation:
          typeof parsed.dailyExampleTranslation === 'string'
            ? parsed.dailyExampleTranslation.trim()
            : '',
        wordBreakdown: Array.isArray(parsed.wordBreakdown) ? parsed.wordBreakdown.slice(0, 10) : [],
        level: cefrLevel,
        source: 'ai',
      });
    } catch (err) {
      const status = getApiErrorStatus(err);
      res.status(status).json({
        error: toUserFriendlyErrorMessage(err),
        code: 'EXPLAIN_WORD_FAILED',
      });
    }
  });

  // T LANGUAGE 2.0: Personal AI Language Teacher grounded in saved words & level
  app.post('/api/ai-tutor', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: toUserFriendlyErrorMessage(new Error('missing_key')),
          code: 'SERVICE_UNAVAILABLE',
        });
        return;
      }

      const message =
        typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 2000) : '';
      if (!message) {
        res.status(400).json({
          error: 'Багшаас асуух асуултаа бичнэ үү.',
          code: 'EMPTY_MESSAGE',
        });
        return;
      }

      const nativeLanguage =
        typeof req.body?.nativeLanguage === 'string' ? req.body.nativeLanguage : 'mn';
      const learningLanguages = Array.isArray(req.body?.learningLanguages)
        ? req.body.learningLanguages.slice(0, 5).join(', ')
        : 'en';
      const cefrLevel = typeof req.body?.cefrLevel === 'string' ? req.body.cefrLevel : 'A2';
      const savedWords = Array.isArray(req.body?.savedWords)
        ? req.body.savedWords.slice(0, 12).map((w: unknown) => String(w).slice(0, 60)).join(', ')
        : '';
      const watchedTitles = Array.isArray(req.body?.watchedTitles)
        ? req.body.watchedTitles.slice(0, 6).map((t: unknown) => String(t).slice(0, 80)).join(', ')
        : '';

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: message,
        system_instruction: [
          'You are T Language AI Teacher — a warm, concise, practical personal language coach.',
          `Learner native language code: ${nativeLanguage}. Learning languages: ${learningLanguages}. Current CEFR level: ${cefrLevel}.`,
          savedWords ? `Recently saved words: ${savedWords}.` : '',
          watchedTitles ? `Recently watched videos: ${watchedTitles}.` : '',
          `Respond primarily in ${nativeLanguage === 'mn' ? 'natural Mongolian' : nativeLanguage}, weaving in clear target-language examples, pronunciation hints, grammar fixes, or a short daily study step tailored to level ${cefrLevel}.`,
          'Keep replies focused, structured, and easy to read on a phone screen (under 180 words unless asked for a detailed plan).',
        ]
          .filter(Boolean)
          .join('\n'),
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) throw new Error('empty_model_response');

      res.json({ reply });
    } catch (err) {
      const status = getApiErrorStatus(err);
      res.status(status).json({
        error: toUserFriendlyErrorMessage(err),
        code: 'AI_TUTOR_FAILED',
      });
    }
  });

  // T LANGUAGE 2.0: Generate quiz questions from learner vocabulary
  app.post('/api/generate-quiz', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: toUserFriendlyErrorMessage(new Error('missing_key')),
          code: 'SERVICE_UNAVAILABLE',
        });
        return;
      }

      const words = Array.isArray(req.body?.words) ? req.body.words.slice(0, 12) : [];
      const cefrLevel = typeof req.body?.cefrLevel === 'string' ? req.body.cefrLevel : 'A2';
      const nativeLanguage =
        typeof req.body?.nativeLanguage === 'string' ? req.body.nativeLanguage : 'mn';

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: JSON.stringify({ words, cefrLevel, nativeLanguage }),
        system_instruction: [
          `Create 4 concise multiple-choice quiz questions testing vocabulary and practical grammar at CEFR level ${cefrLevel}.`,
          `If words are provided, base questions on them; otherwise use common everyday English greetings and communication phrases.`,
          `Write prompts and explanations in natural ${nativeLanguage === 'mn' ? 'Mongolian' : nativeLanguage}.`,
          'Each question must have exactly 4 short options and correctIndex (0-3). Return strict JSON.',
        ].join('\n'),
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    prompt: { type: 'string' },
                    options: { type: 'array', items: { type: 'string' } },
                    correctIndex: { type: 'number' },
                    explanation: { type: 'string' },
                  },
                  required: ['prompt', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['questions'],
          },
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) throw new Error('empty_model_response');
      const parsed = JSON.parse(rawJson) as {
        questions?: Array<{
          prompt?: string;
          options?: string[];
          correctIndex?: number;
          explanation?: string;
        }>;
      };

      const questions = (parsed.questions ?? [])
        .filter((q) => q.prompt && Array.isArray(q.options) && q.options.length >= 2)
        .slice(0, 5)
        .map((q, idx) => ({
          id: `aiq_${Date.now()}_${idx}`,
          prompt: q.prompt!.trim(),
          options: q.options!.slice(0, 4).map((o) => String(o).trim()),
          correctIndex:
            typeof q.correctIndex === 'number' &&
            q.correctIndex >= 0 &&
            q.correctIndex < Math.min(4, q.options!.length)
              ? Math.floor(q.correctIndex)
              : 0,
          explanation: (q.explanation ?? '').trim(),
        }));

      res.json({ questions });
    } catch (err) {
      const status = getApiErrorStatus(err);
      res.status(status).json({
        error: toUserFriendlyErrorMessage(err),
        code: 'QUIZ_FAILED',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`T LANGUAGE server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start T LANGUAGE server:', err);
  process.exit(1);
});
