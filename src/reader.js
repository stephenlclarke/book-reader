import { recognitionProgress } from './tracking.js';

const SpeechRecognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;

const errors = {
  'not-allowed': 'Microphone access was blocked. Check this site’s microphone permission, or read without a mic.',
  'service-not-allowed': 'Speech recognition is unavailable on this device. On iPad, check that Siri is enabled.',
  'audio-capture': 'A microphone could not be found. You can still read without a mic.',
  'no-speech': 'No speech was picked up. Tap Start reading and begin with the highlighted word.',
  network: 'The speech service could not connect. Try again or read without a mic.',
};

export function createReader(expected, onProgress, onStatus) {
  let session = null;

  function stop(message = '') {
    if (session) {
      const { recognition, confirmed } = session;
      session = null;
      recognition.abort();
      onProgress(confirmed, confirmed);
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

    const active = { recognition, confirmed: position };
    session = active;
    recognition.onstart = () => {
      if (session === active) onStatus(true, 'Listening. Read from the highlighted word.');
    };
    recognition.onresult = ({ results }) => {
      if (session !== active) return;

      const { confirmed, visible } = recognitionProgress(expected, position, results);
      active.confirmed = Math.max(active.confirmed, confirmed);
      onProgress(active.confirmed, Math.max(active.confirmed, visible));
      if (active.confirmed === expected.length) stop('You finished the story!');
    };
    recognition.onerror = ({ error }) => {
      if (session === active) stop(errors[error] ?? 'Listening stopped. Try again or read without a mic.');
    };
    recognition.onend = () => {
      if (session !== active) return;
      session = null;
      onProgress(active.confirmed, active.confirmed);
      onStatus(false, 'Listening paused. Tap Start reading to continue.');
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
