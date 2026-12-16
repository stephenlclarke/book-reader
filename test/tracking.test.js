import assert from 'node:assert/strict';
import { test } from 'node:test';
import { story } from '../src/story.js';
import { followWords, recognitionProgress, spokenWords } from '../src/tracking.js';

const expected = spokenWords('Maya carried a lantern along the path.');
const result = (transcript, isFinal) => Object.assign([{ transcript }], { isFinal });

test('normalises the browser transcript and advances in order', () => {
  assert.equal(followWords(expected, 0, spokenWords('MAYA, carried a lantern.')), 4);
});

test('skips unrelated speech and repeated words', () => {
  assert.equal(followWords(expected, 1, spokenWords('Maya carried carried a lantern')), 4);
  assert.equal(followWords(expected, 1, spokenWords('The path is over there')), 1);
});

test('resumes after one missed word only when the next two words match', () => {
  assert.equal(followWords(expected, 1, spokenWords('a')), 1);
  assert.equal(followWords(expected, 1, spokenWords('a rabbit')), 1);
  assert.equal(followWords(expected, 1, spokenWords('a lantern')), 4);
});

test('previews interim speech and rolls it back if the browser revises it', () => {
  const confirmed = result('Maya carried', true);
  assert.deepEqual(recognitionProgress(expected, 0, [confirmed, result('a lantern', false)]), {
    confirmed: 2, visible: 4,
  });
  assert.deepEqual(recognitionProgress(expected, 0, [confirmed, result('the rabbit', false)]), {
    confirmed: 2, visible: 2,
  });
});

test('accepts final results in multiple segments and starts at the saved position', () => {
  assert.deepEqual(recognitionProgress(expected, 2, [
    result('a lantern', true),
    result('along the path', true),
  ]), { confirmed: 7, visible: 7 });
});

test('every word in the story has an authored definition', () => {
  for (const word of spokenWords(story.paragraphs.join(' '))) {
    assert.ok(Object.hasOwn(story.definitions, word), word);
  }
});
