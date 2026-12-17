import assert from 'node:assert/strict';
import { test } from 'node:test';
import { story } from '../src/story.js';
import { assessedProgress, followWords, recognitionProgress, spokenWords } from '../src/tracking.js';

const expected = spokenWords('Maya carried a lantern along the path.');
const result = (transcript, isFinal) => Object.assign([{ transcript }], { isFinal });

test('normalises the browser transcript and advances in order', () => {
  assert.equal(followWords(expected, 0, spokenWords('MAYA, carried a lantern.')), 4);
});

test('skips unrelated speech and repeated words', () => {
  assert.equal(followWords(expected, 1, spokenWords('Maya carried carried a lantern')), 4);
  assert.equal(followWords(expected, 1, spokenWords('The path is over there')), 1);
});

test('keeps a missed word highlighted even if the next two words match', () => {
  assert.equal(followWords(expected, 1, spokenWords('a')), 1);
  assert.equal(followWords(expected, 1, spokenWords('a rabbit')), 1);
  assert.equal(followWords(expected, 1, spokenWords('a lantern')), 1);
});

test('previews interim speech and rolls it back if the browser revises it', () => {
  const confirmed = result('Maya carried', true);
  assert.deepEqual(recognitionProgress(expected, 0, [confirmed, result('a lantern', false)]), {
    confirmed: 2, visible: 4, retry: false,
  });
  assert.deepEqual(recognitionProgress(expected, 0, [confirmed, result('the rabbit', false)]), {
    confirmed: 2, visible: 2, retry: true,
  });
});

test('accepts final results in multiple segments and starts at the saved position', () => {
  assert.deepEqual(recognitionProgress(expected, 2, [
    result('a lantern', true),
    result('along the path', true),
  ]), { confirmed: 7, visible: 7, retry: false });
});

test('every word in the story has an authored definition', () => {
  for (const word of spokenWords(story.paragraphs.join(' '))) {
    assert.ok(Object.hasOwn(story.definitions, word), word);
  }
});

test('offers another try for substitutions without grading unfinished speech', () => {
  assert.deepEqual(recognitionProgress(expected, 3, [result('lad', false)]), {
    confirmed: 3, visible: 3, retry: false,
  });
  assert.deepEqual(recognitionProgress(expected, 3, [result('ladder along the path', true)]), {
    confirmed: 3, visible: 3, retry: true,
  });
  assert.deepEqual(recognitionProgress(expected, 3, [result('ladder lantern along', true)]), {
    confirmed: 5, visible: 5, retry: false,
  });
});

test('allows known identical sounds but rejects similar spellings', () => {
  assert.equal(followWords(['maya', 'rain', 'by', 'to'], 0, spokenWords('Maia rein buy too')), 4);
  assert.equal(followWords(['hopped'], 0, ['hoped']), 0);
  assert.equal(followWords(['leaves'], 0, ['lives']), 0);
});

test('unscored Azure words fail closed and an omitted word stays highlighted', () => {
  const expected = ['maya', 'carried'];
  assert.throws(() => assessedProgress(expected, 0, [{ Word: 'maya' }]), /accuracy/);
  assert.throws(() => assessedProgress(expected, 0, undefined), /assessment/);
  assert.deepEqual(assessedProgress(expected, 0, [
    { Word: 'well', PronunciationAssessment: { ErrorType: 'Insertion' } },
    { Word: 'Maya', PronunciationAssessment: { AccuracyScore: 99 } },
    { Word: 'carried', PronunciationAssessment: { ErrorType: 'Omission' } },
  ]), { position: 1, retry: true });
});
