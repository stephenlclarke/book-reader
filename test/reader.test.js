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

test('listens on request and rolls interim highlighting back when paused', () => {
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
  assert.deepEqual(progress.at(-1), [2, 2]);
  assert.deepEqual(status.at(-1), [false, 'Reading paused.']);
  recognition.result('Maya carried a lantern', true);
  assert.deepEqual(progress.at(-1), [2, 2]);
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
