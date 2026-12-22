import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createChatMessage,
  formatTimeHm,
  getTextScaleFontSize,
  matchPhraseFromText,
  validateMediaFile,
} from './communication';

test('matchPhraseFromText matches genuine phrases and returns null when unmapped', () => {
  assert.equal(matchPhraseFromText('Сайн байна уу?')?.id, 'hello_how_are_you');
  assert.equal(matchPhraseFromText('Маш их баярлалаа')?.id, 'thank_you');
  assert.equal(matchPhraseFromText('Good morning')?.id, 'good_morning');
  assert.equal(matchPhraseFromText('Can you help me?')?.id, 'please_help');
  assert.equal(matchPhraseFromText('Тантай танилцсандаа таатай')?.id, 'nice_to_meet_you');

  // Unrelated sentences must return null so the app never plays a random gesture
  assert.equal(matchPhraseFromText('Маргааш 10 цагт эмнэлэгт уулзъя.'), null);
  assert.equal(matchPhraseFromText(''), null);
});

test('createChatMessage trims text, rejects empty messages, and attaches match', () => {
  assert.equal(createChatMessage({ sender: 'me', text: '   ' }), null);

  const msg = createChatMessage({
    sender: 'me',
    text: '  Баярлалаа танд!  ',
    source: 'text',
    nowIso: '2026-12-20T09:05:00.000Z',
  });
  assert.ok(msg);
  assert.equal(msg.text, 'Баярлалаа танд!');
  assert.equal(msg.matchedPhraseId, 'thank_you');
  assert.equal(msg.sender, 'me');
  assert.equal(formatTimeHm(msg.createdAtIso), formatTimeHm('2026-12-20T09:05:00.000Z'));
});

test('getTextScaleFontSize maps accessibility scales accurately', () => {
  assert.equal(getTextScaleFontSize('normal'), '16px');
  assert.equal(getTextScaleFontSize('large'), '17px');
  assert.equal(getTextScaleFontSize('xlarge'), '18.5px');
});

test('validateMediaFile accepts valid media and rejects oversized or invalid types', () => {
  assert.deepEqual(
    validateMediaFile({ type: 'audio/mp3', size: 1024, name: 'clip.mp3' }),
    { ok: true }
  );
  assert.deepEqual(
    validateMediaFile({ type: 'video/mp4', size: 500000, name: 'talk.mp4' }),
    { ok: true }
  );
  assert.equal(
    validateMediaFile({ type: 'application/pdf', size: 1024, name: 'doc.pdf' }).ok,
    false
  );
  assert.equal(
    validateMediaFile({ type: 'audio/wav', size: 20 * 1024 * 1024, name: 'huge.wav' }).ok,
    false
  );
  assert.equal(
    validateMediaFile({ type: 'audio/wav', size: 0, name: 'empty.wav' }).ok,
    false
  );
});
