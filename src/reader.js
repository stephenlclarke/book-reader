import { bookmarkPosition, recognitionProgress } from './tracking.js';

const SpeechRecognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;

const errors = {
  'not-allowed': 'Microphone access was blocked. Check this site’s microphone permission, or read without a mic.',
  'service-not-allowed': 'Speech recognition is unavailable on this device. On iPad, check that Siri is enabled.',
  'audio-capture': 'A microphone could not be found. You can still read without a mic.',
  'no-speech': 'No speech was picked up. Try again from the highlighted word.',
  network: 'The speech service could not connect. Try again or read without a mic.',
};

function retryMessage(word) {
  const label = word === 'maya' ? 'Maya' : word;
  return `Try “${label}” again. Tap the highlighted word for help.`;
}

const listening = 'Listening. Read from the highlighted word.';

export function createReader(expected, onProgress, onStatus) {
  let session = null;

  function stop(message = '', ended = false) {
    if (session) {
      const { recognition, confirmed, visible } = session;
      session = null;
      if (!ended) recognition.abort();
      // Keep a bookmark even if recognition ended without a final transcript.
      // Only a final match (or the manual control) can unlock the quiz.
      const bookmark = bookmarkPosition(confirmed, visible, expected.length);
      onProgress(bookmark, bookmark);
      if (visible === expected.length && bookmark < visible) {
        message = 'Almost there. Read the last word again to finish.';
      }
    }
    onStatus(false, message);
  }

  function start(position) {
    if (session || position >= expected.length) return;

    if (!window.isSecureContext) {
      onStatus(false, 'The microphone needs a secure HTTPS page on this device.');
      return;
    }
    if (!SpeechRecognition) {
      onStatus(false, 'This browser has no speech recognition. Try Safari on iPad or read without a mic.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.continuous = true;

    const active = { recognition, confirmed: position, visible: position, retry: null };
    session = active;
    recognition.onstart = () => {
      if (session === active) onStatus(true, listening);
    };
    function offerHelp(retry) {
      const target = retry ? expected[active.visible] : null;
      if (target === active.retry) return;
      active.retry = target;
      onStatus(true, target ? retryMessage(target) : listening, Boolean(target));
    }

    recognition.onnomatch = () => {
      if (session === active && active.visible < expected.length) offerHelp(true);
    };
    recognition.onresult = ({ results, resultIndex }) => {
      if (session !== active || !results.length) return;

      // An engine can withdraw its preview before ending the session.
      if (resultIndex === results.length) return;
      const single = results.length === 1 && !resultIndex && active.confirmed > position;
      const base = single ? active.confirmed : position;
      const { confirmed, visible, retry } = recognitionProgress(expected, base, results);
      active.confirmed = Math.max(active.confirmed, confirmed);
      active.visible = Math.max(active.confirmed, visible);
      onProgress(active.confirmed, active.visible);
      if (active.confirmed === expected.length) {
        stop('You finished the story!');
        return;
      }
      offerHelp(retry);
    };
    recognition.onerror = ({ error }) => {
      if (session === active) stop(errors[error] ?? 'Listening stopped. Try again or read without a mic.');
    };
    recognition.onend = () => {
      if (session !== active) return;
      const message = active.retry ? retryMessage(active.retry) : 'Listening paused. Resume at the highlighted word.';
      stop(message, true);
    };

    try {
      onStatus(true, 'Starting the microphone…');
      recognition.start();
    } catch {
      stop('The microphone could not start. Try again or read without a mic.');
    }
  }

  return { start, stop };
}
