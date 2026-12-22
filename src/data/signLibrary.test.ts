import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BILINGUAL_PHRASES,
  createWidgetSyncPayload,
  evaluateSignPoseAtTime,
  filterPhrases,
  getPhraseById,
  interpolatePose,
  NEUTRAL_POSE,
  OPEN_PALM_FINGERS,
} from './signLibrary';

test('every bilingual phrase contains non-empty English, Mongolian, and valid keyframes', () => {
  assert.ok(BILINGUAL_PHRASES.length >= 5);
  for (const phrase of BILINGUAL_PHRASES) {
    assert.ok(phrase.english.trim().length > 0, `${phrase.id} missing English`);
    assert.ok(phrase.mongolian.trim().length > 0, `${phrase.id} missing Mongolian`);
    assert.ok(phrase.keyframes.length >= 3, `${phrase.id} needs >= 3 keyframes`);
    assert.equal(phrase.verificationStatus, 'demo_unverified');
    assert.ok(phrase.durationSec > 0);
  }
});

test('evaluateSignPoseAtTime wraps smoothly across loop boundaries and clamps finger curl', () => {
  const hello = getPhraseById('hello_how_are_you');
  const start = evaluateSignPoseAtTime(hello, 0);
  const midWave = evaluateSignPoseAtTime(hello, 0.95);
  const wrapped = evaluateSignPoseAtTime(hello, hello.durationSec + 0.95);

  assert.equal(start.normalizedProgress, 0);
  assert.ok(midWave.pose.rightArm.raiseForward > 0.7);
  assert.ok(midWave.pose.rightHand.index <= 0.1);
  assert.ok(Math.abs(midWave.pose.rightArm.wristYaw - wrapped.pose.rightArm.wristYaw) < 1e-6);
});

test('interpolatePose clamps finger curl and smile within [0, 1]', () => {
  const extremePose = {
    ...NEUTRAL_POSE,
    smile: 1.5,
    rightHand: {
      ...OPEN_PALM_FINGERS,
      index: 1.4,
    },
  };
  const blended = interpolatePose(NEUTRAL_POSE, extremePose, 1);
  assert.equal(blended.smile, 1);
  assert.equal(blended.rightHand.index, 1);
});

test('createWidgetSyncPayload generates synchronized bilingual deep-link payload', () => {
  const payload = createWidgetSyncPayload('female', 'thank_you', '2026-12-17T00:00:00.000Z');
  assert.equal(payload.selectedAvatar, 'female');
  assert.equal(payload.activePhraseId, 'thank_you');
  assert.equal(payload.englishText, 'Thank you very much.');
  assert.equal(payload.mongolianText, 'Маш их баярлалаа.');
  assert.equal(payload.widgetGestureId, 'gratitude_chin');
  assert.equal(payload.deepLinkUrl, 'tlanguage://avatar?phrase=thank_you');
  assert.equal(payload.verificationStatus, 'demo_unverified');
});

test('filterPhrases filters accurately by Mongolian text, English text, and category', () => {
  const byMn = filterPhrases('баяр', 'all');
  assert.equal(byMn.length, 1);
  assert.equal(byMn[0].id, 'thank_you');

  const byEn = filterPhrases('morning', 'all');
  assert.equal(byEn.length, 1);
  assert.equal(byEn[0].id, 'good_morning');

  const byCategory = filterPhrases('', 'greeting');
  assert.equal(byCategory.length, 2);

  const empty = filterPhrases('xyznonexistent', 'all');
  assert.equal(empty.length, 0);
});

