import { startAzure } from './azure.js';
import { setIcon } from './icons.js';
import { createReader } from './reader.js';
import { story } from './story.js';
import { bookmarkPosition, spokenWords } from './tracking.js';

const byId = (id) => document.getElementById(id);
const passage = byId('passage');
const progress = byId('progress');
const wordCount = byId('word-count');
const mic = byId('mic');
const manual = byId('manual');
const nextWord = byId('next-word');
const reset = byId('reset');
const readingStatus = byId('reading-status');
const wordHelp = byId('word-help');
const wordSlot = byId('word-slot');
const wordDialog = byId('word-dialog');
const audioStatus = byId('audio-status');
const quizOpen = byId('quiz-open');
const quizDialog = byId('quiz-dialog');
const quizSubmit = byId('quiz-submit');
const feedback = byId('quiz-feedback');
const videoOpen = byId('video-open');
const videoDialog = byId('video-dialog');
const video = byId('scene-video');
const compact = window.matchMedia('(max-width: 760px)');

const tokens = [];
const expected = spokenWords(story.paragraphs.join(' '));
const speech = window.speechSynthesis;
const tokenUrl = import.meta.env.VITE_SPEECH_TOKEN_URL;
if (tokenUrl) readingStatus.textContent = 'Audio goes to Microsoft Azure for pronunciation checks when available. Otherwise your browser may use its own speech service.';
const speechNotice = readingStatus.textContent;
let selectedWord = 'lantern';
let wordFocus = 0;
let confirmed = 0;
let visible = 0;
let listening = false;
let manualMode = false;
let questionIndex = 0;
let answered = false;
let unlocked = false;
let audioRequest = null;

document.querySelectorAll('[data-icon]').forEach((node) => setIcon(node, node.dataset.icon));

for (const paragraph of story.paragraphs) {
  const line = document.createElement('p');
  for (const part of paragraph.match(/\S+|\s+/g)) {
    if (!part.trim()) {
      line.append(part);
      continue;
    }

    const index = tokens.length;
    const word = document.createElement('button');
    word.type = 'button';
    word.className = 'word';
    word.textContent = part;
    word.tabIndex = index === wordFocus ? 0 : -1;
    word.addEventListener('click', () => chooseWord(index));
    word.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const step = event.key === 'ArrowLeft' ? -1 : 1;
      focusWord(Math.min(Math.max(0, index + step), tokens.length - 1));
      tokens[wordFocus].focus();
    });
    line.append(word);
    tokens.push(word);
  }
  passage.append(line);
}

const reader = createReader(expected, updateProgress, updateListening,
  tokenUrl ? startAzure.bind(null, tokenUrl) : null);
progress.max = expected.length;
const bookmarkKey = 'storysprout.lantern.v1';
let bookmark = 0;
try {
  const saved = Number(sessionStorage.getItem(bookmarkKey));
  if (Number.isInteger(saved) && saved > 0 && saved <= expected.length) bookmark = saved;
} catch {
  // Reading still works in memory when the browser blocks storage.
}
updateProgress(bookmark, bookmark);

function focusWord(index) {
  tokens[wordFocus].tabIndex = -1;
  wordFocus = index;
  tokens[wordFocus].tabIndex = 0;
}

function updateProgress(committed, preview, awaitingScore = false) {
  const changed = preview !== visible;
  confirmed = committed;
  visible = preview;

  const saved = awaitingScore ? confirmed : bookmarkPosition(confirmed, visible, expected.length);
  if (bookmark !== saved) {
    bookmark = saved;
    try {
      if (saved) sessionStorage.setItem(bookmarkKey, String(saved));
      else sessionStorage.removeItem(bookmarkKey);
    } catch {
      // Storage may be unavailable in a restricted browser.
    }
  }
  progress.value = preview;
  wordCount.textContent = `${preview} of ${expected.length} words`;
  for (const [index, word] of tokens.entries()) {
    word.classList.toggle('read', index < confirmed);
    word.classList.toggle('provisional', index >= confirmed && index < visible);
    word.classList.toggle('current', index === visible);
    if (index === visible) word.setAttribute('aria-current', 'true');
    else word.removeAttribute('aria-current');
  }

  if (changed && (listening || manualMode)) {
    const target = tokens[visible] ?? tokens.at(-1);
    target.scrollIntoView({ block: 'nearest' });
  }
  updateControls();
}

function updateListening(active, message, retry = false) {
  passage.classList.toggle('retry', retry);
  if (retry) {
    showDefinition(visible);
    focusWord(visible);
  }
  if (active && !listening) tokens[visible]?.scrollIntoView({ block: 'nearest' });
  listening = active;
  setIcon(mic.querySelector('[data-icon]'), active ? 'pause' : 'mic');
  readingStatus.textContent = message;
  updateControls();
}

function updateControls() {
  const complete = confirmed === expected.length;
  mic.hidden = complete;
  const startLabel = confirmed > 0 ? 'Resume reading' : 'Start reading';
  mic.querySelector('.button-label').textContent = listening ? 'Pause reading' : startLabel;
  manual.hidden = complete || manualMode;
  nextWord.hidden = complete || !manualMode;
  reset.hidden = listening || confirmed === 0;
  quizOpen.disabled = !complete || unlocked;
  videoOpen.disabled = !unlocked;
  quizOpen.querySelector('.button-label').textContent = unlocked ? 'Quiz complete' : 'Take a short quiz';
  setIcon(quizOpen.querySelector('[data-icon]'), unlocked ? 'check' : 'list');
  setIcon(videoOpen.querySelector('[data-icon]'), unlocked ? 'play' : 'lock');
  let note = 'Finish the story to start the quiz.';
  if (complete) note = 'Finish the quiz to unlock the video.';
  if (unlocked) note = 'Your video is ready.';
  byId('activity-note').textContent = note;
}

function stopAudio() {
  audioRequest = null;
  speech?.cancel();
  audioStatus.textContent = '';
}

function showDefinition(index) {
  selectedWord = expected[index];
  byId('selected-word').textContent = selectedWord === 'maya' ? 'Maya' : selectedWord;
  byId('definition').textContent = story.definitions[selectedWord];
}

function chooseWord(index) {
  stopAudio();
  focusWord(index);
  showDefinition(index);
  if (compact.matches && !wordDialog.open) {
    if (listening) reader.stop('Continue from the highlighted word when you are ready.');
    wordDialog.append(wordHelp);
    wordDialog.showModal();
  }
}

function speak(text) {
  if (listening) reader.stop('Continue from the highlighted word when you are ready.');
  stopAudio();

  if (!speech || !window.SpeechSynthesisUtterance) {
    audioStatus.textContent = 'Voice playback is unavailable on this device.';
    return;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.rate = 0.84;
  utterance.onend = () => {
    if (audioRequest === utterance) audioRequest = null;
  };
  utterance.onerror = () => {
    if (audioRequest === utterance) {
      audioRequest = null;
      audioStatus.textContent = 'The word could not play. Try again.';
    }
  };
  audioRequest = utterance;
  speech.speak(utterance);
}

byId('hear-word').addEventListener('click', () => speak(selectedWord === 'maya' ? 'Maya' : selectedWord));
byId('hear-meaning').addEventListener('click', () => speak(story.definitions[selectedWord]));
wordDialog.addEventListener('close', () => {
  if (wordDialog.open) return;
  stopAudio();
  wordSlot.append(wordHelp);
});
compact.addEventListener('change', () => {
  if (!compact.matches && wordDialog.open) wordDialog.close();
});

mic.addEventListener('click', () => {
  if (listening) {
    reader.stop('Reading paused.');
    return;
  }
  stopAudio();
  manualMode = false;
  reader.start(confirmed);
});

manual.addEventListener('click', () => {
  manualMode = true;
  reader.stop('Tap Next word as you read.');
  nextWord.focus();
});

nextWord.addEventListener('click', () => {
  const next = confirmed + 1;
  updateProgress(next, next);
  if (next === expected.length) {
    readingStatus.textContent = 'You finished the story!';
    quizOpen.focus();
  }
});

reset.addEventListener('click', () => {
  stopAudio();
  manualMode = false;
  questionIndex = 0;
  unlocked = false;
  readingStatus.textContent = speechNotice;
  updateProgress(0, 0);
  mic.focus();
});

function showQuestion() {
  const question = story.questions[questionIndex];
  byId('question-number').textContent = `Question ${questionIndex + 1} of ${story.questions.length}`;
  byId('question').textContent = question.prompt;
  feedback.textContent = '';
  feedback.className = 'quiz-feedback';
  answered = false;
  quizSubmit.textContent = 'Check answer';

  byId('options').replaceChildren(...question.options.map((option, index) => {
    const label = document.createElement('label');
    label.className = 'answer';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'answer';
    input.value = index;
    label.append(input, option);
    return label;
  }));
}

quizOpen.addEventListener('click', () => {
  stopAudio();
  showQuestion();
  quizDialog.showModal();
  byId('options').querySelector('input').focus();
});

byId('quiz-form').addEventListener('submit', (event) => {
  event.preventDefault();

  if (answered) {
    questionIndex += 1;
    if (questionIndex < story.questions.length) {
      showQuestion();
      byId('options').querySelector('input').focus();
    } else {
      unlocked = true;
      quizDialog.close();
      updateControls();
      openVideo();
    }
    return;
  }

  const option = byId('options').querySelector('input:checked');
  const question = story.questions[questionIndex];
  if (!option) {
    feedback.textContent = 'Choose an answer first.';
    return;
  }
  if (Number(option.value) !== question.answer) {
    feedback.textContent = `Try again. ${question.hint}`;
    return;
  }

  answered = true;
  byId('options').querySelectorAll('input').forEach((choice) => { choice.disabled = true; });
  feedback.className = 'quiz-feedback correct';
  feedback.textContent = 'That’s right!';
  quizSubmit.textContent = questionIndex + 1 === story.questions.length ? 'Unlock the video' : 'Next question';
});

function openVideo() {
  stopAudio();
  videoDialog.showModal();
}

videoOpen.addEventListener('click', openVideo);
videoDialog.addEventListener('close', () => video.pause());
window.addEventListener('pagehide', () => {
  reader.stop();
  stopAudio();
});
