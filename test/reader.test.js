import assert from 'node:assert/strict';
import { test } from 'node:test';

class TestRecognition {
  static instance;

  constructor() {
    TestRecognition.instance = this;
  }

  start() {
    this.onstart();
  }

  abort() {
    this.aborted = true;
    this.onend();
  }

  result(transcript, isFinal) {
    this.onresult({ results: [Object.assign([{ transcript }], { isFinal })] });
  }
}

globalThis.window = { SpeechRecognition: TestRecognition, isSecureContext: true };
const { createReader } = await import('../src/reader.js');
const expected = ['maya', 'carried', 'a', 'lantern'];

function readerEvents() {
  const progress = [];
  const status = [];
  const reader = createReader(expected, (...event) => progress.push(event), (...event) => status.push(event));
  return { reader, progress, status };
}

test('pausing keeps the highlighted word and ignores results from the closed microphone', () => {
  const { reader, progress, status } = readerEvents();
  reader.start(0);
  const recognition = TestRecognition.instance;

  assert.equal(recognition.continuous, true);
  assert.equal(recognition.interimResults, true);
  assert.deepEqual(status.at(-1), [true, 'Listening. Read from the highlighted word.']);

  recognition.result('Maya carried', true);
  recognition.result('Maya carried a', false);
  assert.deepEqual(progress, [[2, 2], [2, 3]]);

  reader.stop('Reading paused.');
  assert.equal(recognition.aborted, true);
  assert.deepEqual(progress.at(-1), [3, 3]);
  assert.deepEqual(status.at(-1), [false, 'Reading paused.']);
  recognition.result('Maya carried a lantern', true);
  assert.deepEqual(progress.at(-1), [3, 3]);
});

test('resumes from confirmed progress and stops after a final match', () => {
  const { reader, progress, status } = readerEvents();
  reader.start(2);
  const recognition = TestRecognition.instance;
  recognition.result('a lantern', false);
  assert.deepEqual(progress.at(-1), [2, 4]);
  assert.equal(recognition.aborted, undefined);

  recognition.result('a lantern', true);
  assert.deepEqual(progress.at(-1), [4, 4]);
  assert.equal(recognition.aborted, true);
  assert.deepEqual(status.at(-1), [false, 'You finished the story!']);
});

test('handles blocked permissions and insecure pages', () => {
  const { reader, status } = readerEvents();
  reader.start(0);
  TestRecognition.instance.onerror({ error: 'not-allowed' });
  assert.equal(status.at(-1)[0], false);
  assert.match(status.at(-1)[1], /blocked/);

  try {
    window.isSecureContext = false;
    reader.start(0);
    assert.deepEqual(status.at(-1), [false, 'The microphone needs a secure HTTPS page on this device.']);
  } finally {
    window.isSecureContext = true;
  }
});

test('retains a partial reading across automatic stops, errors and a fresh start', () => {
  const { reader, progress } = readerEvents();
  reader.start(0);
  const first = TestRecognition.instance;
  first.result('Maya carried', false);
  first.onresult({ results: [], resultIndex: 0 });
  first.onend();
  assert.deepEqual(progress.at(-1), [2, 2]);

  reader.start(2);
  first.result('Maya carried a lantern', true);
  assert.deepEqual(progress.at(-1), [2, 2]);
  const second = TestRecognition.instance;
  second.result('a', false);
  second.onerror({ error: 'network' });
  assert.deepEqual(progress.at(-1), [3, 3]);
});

test('the last word needs a final match even after an interruption', () => {
  const { reader, progress, status } = readerEvents();
  reader.start(0);
  const recognition = TestRecognition.instance;
  recognition.result('Maya carried a lantern', false);
  recognition.onend();
  assert.deepEqual(progress.at(-1), [3, 3]);
  assert.match(status.at(-1)[1], /last word/);
  reader.start(3);
  TestRecognition.instance.result('lantern', true);
  assert.deepEqual(progress.at(-1), [4, 4]);
});

test('a substitution shows the target and clears when the reader tries again', () => {
  const { reader, progress, status } = readerEvents();
  reader.start(0);
  const recognition = TestRecognition.instance;
  recognition.result('Maya carried a ladder', true);
  assert.deepEqual(progress.at(-1), [3, 3]);
  assert.match(status.at(-1)[1], /lantern/);
  assert.equal(status.at(-1)[2], true);
  recognition.result('lantern', true);
  assert.deepEqual(progress.at(-1), [4, 4]);
});

test('cumulative final segments and withdrawn previews preserve the bookmark', () => {
  const { reader, progress } = readerEvents();
  reader.start(0);
  const recognition = TestRecognition.instance;
  const first = Object.assign([{ transcript: 'Maya' }], { isFinal: true });
  const next = Object.assign([{ transcript: 'carried a' }], { isFinal: false });
  recognition.onresult({ results: [first], resultIndex: 0 });
  recognition.onresult({ results: [first, next], resultIndex: 1 });
  recognition.onresult({ results: [first], resultIndex: 1 });
  reader.stop();
  assert.deepEqual(progress.at(-1), [3, 3]);
});

test('an unrecognised utterance offers help without moving the highlight', () => {
  const { reader, progress, status } = readerEvents();
  reader.start(1);
  const recognition = TestRecognition.instance;
  recognition.onnomatch();
  assert.match(status.at(-1)[1], /carried/);
  assert.equal(progress.length, 0);
  recognition.result('carried', true);
  assert.deepEqual(progress.at(-1), [2, 2]);
  assert.equal(status.at(-1)[2], false);
  reader.stop();
  recognition.onnomatch();
  assert.equal(status.at(-1)[0], false);
});
