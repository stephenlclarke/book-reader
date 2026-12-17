import { assessedProgress, bookmarkPosition, followWords, recognitionProgress, spokenWords } from './tracking.js';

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

export function createReader(expected, onProgress, onStatus, assess) {
  let session = null;
  let retryAzureAfter = 0;

  function stop(message = '', ended = false) {
    if (session) {
      const { recognition, confirmed, visible, azure } = session;
      session = null;
      if (!ended) recognition.abort();
      // Only browser mode can keep partial matches. Azure previews are unscored.
      // Only a final match (or the manual control) can unlock the quiz.
      const bookmark = azure ? confirmed : bookmarkPosition(confirmed, visible, expected.length);
      onProgress(bookmark, bookmark);
      if (visible === expected.length && bookmark === visible - 1) {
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
    if (assess && Date.now() >= retryAzureAfter) startAssessment(position);
    else startBrowser(position, Boolean(assess));
  }

  function startAssessment(position) {
    const controller = new AbortController();
    const active = { azure: true, recognition: controller, confirmed: position, visible: position };
    session = active;
    onStatus(true, 'Starting pronunciation checks…');
    const readyMessage = 'Listening with pronunciation checks. Read from the highlighted word.';
    function unavailable() {
      if (session !== active) return;
      session = null;
      retryAzureAfter = Date.now() + 60_000;
      controller.abort();
      onProgress(active.confirmed, active.confirmed);
      startBrowser(active.confirmed, true);
    }
    // Bound connection time, silent sessions and the lifetime of a single stream.
    let idle = setTimeout(unavailable, 12000);
    const limit = setTimeout(unavailable, 5 * 60_000);
    controller.signal.addEventListener('abort', () => {
      clearTimeout(idle);
      clearTimeout(limit);
    });
    function refresh() {
      clearTimeout(idle);
      idle = setTimeout(() => {
        if (session === active) stop('Listening paused. Resume at the highlighted word.');
      }, 30000);
    }
    const events = {
      unavailable,
      ready() {
        if (session !== active) return;
        refresh();
        onStatus(true, readyMessage);
      },
      preview(text) {
        if (session !== active) return;
        refresh();
        active.visible = followWords(expected, active.confirmed, spokenWords(text));
        onProgress(active.confirmed, active.visible, true);
      },
      final(words) {
        if (session !== active) return;
        if (words.length) refresh();
        const { position, retry } = assessedProgress(expected, active.confirmed, words);
        active.confirmed = active.visible = position;
        onProgress(position, position);
        if (position === expected.length) return stop('You finished the story!');
        onStatus(true, retry ? retryMessage(expected[position]) : readyMessage, retry);
      },
    };
    assess(expected.slice(position).join(' '), events, controller.signal).catch((error) => {
      if (session !== active) return;
      if (error?.name === 'NotAllowedError') stop(errors['not-allowed']);
      else unavailable();
    });
  }

  function startBrowser(position, fallback = false) {
    const message = fallback ? 'Using browser recognition. Read from the highlighted word.' : listening;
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
      if (session === active) onStatus(true, message);
    };
    function offerHelp(retry) {
      const target = retry ? expected[active.visible] : null;
      if (target === active.retry) return;
      active.retry = target;
      onStatus(true, target ? retryMessage(target) : message, Boolean(target));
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
