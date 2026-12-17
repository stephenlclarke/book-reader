// Only the short-lived Speech token reaches this page. Audio goes straight to Azure.
import worklet from 'microsoft-cognitiveservices-speech-sdk/distrib/lib/src/common.browser/speech-processor.js?url&no-inline';

export async function startAzure(url, reference, events, signal) {
  const [response, sdk] = await Promise.all([
    fetch(url, { method: 'POST', credentials: 'omit', cache: 'no-store', redirect: 'error', signal }),
    import('microsoft-cognitiveservices-speech-sdk'),
  ]);
  if (response.status !== 200) throw new Error('Speech unavailable');
  const { token, region } = await response.json();
  if (!token || region !== 'uksouth') throw new Error('Invalid Speech configuration');
  signal.throwIfAborted();

  sdk.Recognizer.enableTelemetry(false);
  const config = sdk.SpeechConfig.fromAuthorizationToken(token, region);
  config.speechRecognitionLanguage = 'en-US';
  config.outputFormat = sdk.OutputFormat.Detailed;
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const release = () => stream.getTracks().forEach((track) => track.stop());
  if (signal.aborted) return release();
  signal.addEventListener('abort', release, { once: true });
  const audio = sdk.AudioConfig.fromStreamInput(stream);
  audio.setProperty('MICROPHONE-WorkletSourceUrl', worklet);
  const recognizer = new sdk.SpeechRecognizer(config, audio);
  signal.addEventListener('abort', () => recognizer.close(), { once: true });
  // Continuous recognition needs local omission/insertion matching. No paid prosody.
  new sdk.PronunciationAssessmentConfig(
    reference, sdk.PronunciationAssessmentGradingSystem.HundredMark,
    sdk.PronunciationAssessmentGranularity.Phoneme, false,
  ).applyTo(recognizer);

  recognizer.recognizing = (_, { result }) => events.preview(result.text);
  recognizer.recognized = (_, { result }) => {
    if (result.reason === sdk.ResultReason.NoMatch) return events.final([]);
    if (result.reason !== sdk.ResultReason.RecognizedSpeech) return;
    try {
      const words = JSON.parse(result.json).NBest[0].Words;
      events.final(words);
    } catch {
      events.unavailable();
    }
  };
  recognizer.canceled = events.unavailable;
  recognizer.sessionStopped = events.unavailable;
  recognizer.startContinuousRecognitionAsync(events.ready, events.unavailable);
}
