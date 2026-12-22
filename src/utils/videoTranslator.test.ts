import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildShareLink,
  buildTimedSegmentsFromTranscript,
  extractYouTubeId,
  findActiveSubtitleSegment,
  formatTimestamp,
  parseVideoSource,
} from './videoTranslator';
import { countAnsweredSurveyQuestions } from '../data/surveyData';

test('parseVideoSource identifies YouTube, Facebook, Instagram, TikTok, and invalid URLs', () => {
  const yt = parseVideoSource('https://youtu.be/dQw4w9WgXcQ');
  assert.equal(yt.platform, 'youtube');
  assert.equal(yt.videoId, 'dQw4w9WgXcQ');
  assert.equal(yt.supportsOfficialEmbed, true);
  assert.ok(yt.embedUrl?.includes('youtube-nocookie.com/embed/dQw4w9WgXcQ'));

  assert.equal(extractYouTubeId('https://www.youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(parseVideoSource('https://www.facebook.com/watch/?v=123').platform, 'facebook');
  assert.equal(parseVideoSource('https://www.instagram.com/reel/abc/').platform, 'instagram');
  assert.equal(parseVideoSource('https://www.instagram.com/reel/abc/').supportsOfficialEmbed, false);
  assert.equal(parseVideoSource('https://www.tiktok.com/@user/video/123').platform, 'tiktok');
  assert.equal(parseVideoSource('not a url').platform, 'unsupported');
});

test('formatTimestamp formats seconds accurately including hours', () => {
  assert.equal(formatTimestamp(0), '0:00');
  assert.equal(formatTimestamp(75.8), '1:15');
  assert.equal(formatTimestamp(3661), '1:01:01');
  assert.equal(formatTimestamp(-5), '0:00');
});

test('findActiveSubtitleSegment and buildTimedSegmentsFromTranscript align segments cleanly', () => {
  const segments = buildTimedSegmentsFromTranscript(
    'Hello! How are you? Thank you very much.',
    12
  );
  assert.equal(segments.length, 3);
  assert.equal(segments[0].matchedPhraseId, 'hello_how_are_you');
  assert.equal(segments[2].matchedPhraseId, 'thank_you');
  assert.equal(findActiveSubtitleSegment(segments, 0.5)?.id, 'seg_1');
  assert.equal(findActiveSubtitleSegment(segments, 12.1), null);
});

test('buildShareLink encodes URLs and countAnsweredSurveyQuestions tallies filled responses', () => {
  const share = buildShareLink('https://youtu.be/dQw4w9WgXcQ', 'https://tlanguage.example');
  assert.equal(
    share,
    'https://tlanguage.example/?share_url=https%3A%2F%2Fyoutu.be%2FdQw4w9WgXcQ'
  );
  assert.equal(
    countAnsweredSurveyQuestions({
      q1: 'Сонсголгүй',
      q3: ['Монгол хэл', 'Англи хэл'],
      q20: '   ',
    }),
    2
  );
});
