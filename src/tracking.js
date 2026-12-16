export function spokenWords(text) {
  return text.toLowerCase().match(/[a-z]+/g) ?? [];
}

export function followWords(expected, start, heard) {
  let position = start;

  for (let index = 0; index < heard.length && position < expected.length; index += 1) {
    const word = heard[index];
    if (word === expected[position]) {
      position += 1;
    } else if (
      word !== expected[position - 1]
      && word === expected[position + 1]
      && heard[index + 1] === expected[position + 2]
      && index + 1 < heard.length
    ) {
      // Recover one missed word only when a pair confirms where the reader is.
      position += 2;
    }
  }
  return position;
}

export function recognitionProgress(expected, start, results) {
  const final = [];
  const interim = [];

  for (const result of results) {
    const words = spokenWords(result[0].transcript);
    (result.isFinal ? final : interim).push(...words);
  }

  return {
    confirmed: followWords(expected, start, final),
    visible: followWords(expected, start, final.concat(interim)),
  };
}
