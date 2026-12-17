export function spokenWords(text) {
  return text.toLowerCase().match(/[a-z]+/g) ?? [];
}

// Only accept known sound-alike spellings. Fuzzy spelling can hide a different spoken word.
const spellings = new Map([
  ['maya', ['maia', 'mya']],
  ['rain', ['reign', 'rein']],
  ['by', ['buy', 'bye']],
  ['to', ['too', 'two']],
]);

function matches(expected, heard) {
  return expected === heard || spellings.get(expected)?.includes(heard);
}

function align(expected, start, heard) {
  let position = start;
  let unmatched = 0;
  for (const word of heard) {
    if (position === expected.length) break;
    if (matches(expected[position], word)) {
      position++;
      unmatched = 0;
    } else if (!matches(expected[position - 1], word)) {
      // Allow repetitions and self-correction, but never give credit for a skipped word.
      unmatched++;
    }
  }
  return { position, unmatched };
}

// A partial transcript may move the bookmark, but cannot finish the story.
export function bookmarkPosition(confirmed, visible, length) {
  return Math.max(confirmed, Math.min(visible, length - 1));
}

export function followWords(expected, start, heard) {
  return align(expected, start, heard).position;
}

export function recognitionProgress(expected, start, results) {
  const final = [];
  const interim = [];
  for (const result of results) {
    const words = spokenWords(result[0].transcript);
    (result.isFinal ? final : interim).push(...words);
  }

  const committed = align(expected, start, final);
  const preview = align(expected, committed.position, interim);
  // Give the speech engine time to revise a partial word before offering help.
  const retry = preview.unmatched >= 2 ||
    (committed.unmatched > 0 && preview.position === committed.position);
  return { confirmed: committed.position, visible: preview.position, retry };
}

// A correct transcript alone is insufficient for assessed reading.
export function assessedProgress(expected, start, words) {
  if (!Array.isArray(words)) throw new Error('Missing word assessment');
  let position = start;
  let retry = true;
  for (const { Word, PronunciationAssessment: score } of words) {
    if (position === expected.length) break;
    if (score?.ErrorType === 'Insertion') continue;
    if (score?.ErrorType === 'Omission') return { position, retry: true };
    if (!Number.isFinite(score?.AccuracyScore)) throw new Error('Missing accuracy');
    const heard = Word.toLowerCase();
    if (!matches(expected[position], heard)) {
      if (!matches(expected[position - 1], heard)) retry = true;
      continue;
    }
    if (score.ErrorType === 'Mispronunciation' || score.AccuracyScore < 60) {
      return { position, retry: true };
    }
    position++;
    retry = false;
  }
  return { position, retry: position < expected.length && retry };
}
