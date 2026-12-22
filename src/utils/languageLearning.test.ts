import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDemoWordExplanation,
  buildQuizFromVocab,
  calculateLearningStats,
  DEFAULT_LANGUAGE_PREFS,
  tokenizeSubtitleWords,
} from './languageLearning';
import { parseVideoSource } from './videoTranslator';

test('tokenizeSubtitleWords preserves punctuation and marks letters clickable', () => {
  const tokens = tokenizeSubtitleWords('Hello! How are you doing?');
  const clickable = tokens.filter((t) => t.isClickable).map((t) => t.clean);
  assert.deepEqual(clickable, ['Hello', 'How', 'are', 'you', 'doing']);
});

test('parseVideoSource supports Vimeo and honestly marks Twitch/TikTok/Instagram', () => {
  const vimeo = parseVideoSource('https://vimeo.com/76979871');
  assert.equal(vimeo.platform, 'vimeo');
  assert.equal(vimeo.supportStatus, 'embed');
  assert.equal(vimeo.embedUrl, 'https://player.vimeo.com/video/76979871');

  const twitch = parseVideoSource('https://www.twitch.tv/nasa');
  assert.equal(twitch.platform, 'twitch');
  assert.equal(twitch.supportStatus, 'restricted');
  assert.equal(twitch.supportsOfficialEmbed, false);
});

test('buildDemoWordExplanation returns bilingual breakdown for known words', () => {
  const result = buildDemoWordExplanation({
    word: 'Hello',
    sentenceOriginal: 'Hello! How are you?',
    sentenceTranslation: 'Сайн байна уу?',
    level: 'A2',
  });
  assert.equal(result.source, 'demo');
  assert.match(result.meaning, /Сайн байна уу/);
  assert.ok(result.wordBreakdown.length >= 3);
});

test('buildQuizFromVocab produces valid multiple-choice questions', () => {
  const questions = buildQuizFromVocab([]);
  assert.ok(questions.length >= 3);
  for (const q of questions) {
    assert.ok(q.options.length >= 3);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length);
  }
});

test('calculateLearningStats computes daily goals accurately', () => {
  const stats = calculateLearningStats({
    todayIsoDate: '2026-12-21',
    prefs: { ...DEFAULT_LANGUAGE_PREFS, dailyGoalWords: 4, dailyGoalMinutes: 20 },
    vocabWords: [
      {
        id: 'w1',
        word: 'Hello',
        meaning: 'Сайн уу',
        pronunciation: 'хэ-лоу',
        sourceLanguage: 'en',
        targetLanguage: 'mn',
        exampleSentence: 'Hello!',
        exampleTranslation: 'Сайн уу!',
        grammarNote: '',
        mastery: 'mastered',
        savedAtIso: '2026-12-21T08:00:00.000Z',
      },
      {
        id: 'w2',
        word: 'Thanks',
        meaning: 'Баярлалаа',
        pronunciation: 'тэнкс',
        sourceLanguage: 'en',
        targetLanguage: 'mn',
        exampleSentence: 'Thanks!',
        exampleTranslation: 'Баярлалаа!',
        grammarNote: '',
        mastery: 'new',
        savedAtIso: '2026-12-21T09:00:00.000Z',
      },
    ],
    sentences: [],
    watchedVideos: [
      {
        id: 'v1',
        title: 'Demo',
        platform: 'youtube',
        sourceUrl: '',
        watchedAtIso: '2026-12-21T10:00:00.000Z',
        minutesSpent: 10,
        isDemo: true,
      },
    ],
  });
  assert.equal(stats.totalWords, 2);
  assert.equal(stats.masteredWords, 1);
  assert.equal(stats.wordsSavedToday, 2);
  assert.equal(stats.goalWordsPct, 50);
  assert.equal(stats.goalMinutesPct, 50);
});
