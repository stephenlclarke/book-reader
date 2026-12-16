import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { render } from './film/encode.js';
import { story } from '../src/story.js';

const media = new URL('../public/media/', import.meta.url);
const duration = 32;
const rate = 24000;
const models = process.argv[2];
if (!models) throw new Error('Pass the directory containing the Kokoro model and voices.');
const starts = [500, 3600, 8700, 12200, 14200, 19600, 22000, 26100, 28100];
const sentences = story.paragraphs.flatMap(paragraph => paragraph.split(/(?<=\.) /));
const name = 'maya-and-the-rabbit';

function timestamp(ms) {
  return new Date(ms).toISOString().slice(11, 23);
}

function narrate(directory) {
  if (sentences.length !== starts.length) throw new Error('Update the scene timings for this story.');
  const narrator = fileURLToPath(new URL('./narrate.py', import.meta.url));
  execFileSync('python3', [narrator, models, directory], { input: JSON.stringify(sentences) });
  const audio = Buffer.alloc(duration * rate * 2);
  const captions = sentences.map((sentence, index) => {
    const speech = readFileSync(join(directory, `${index}.pcm`));
    const start = starts[index];
    const end = start + Math.ceil(speech.length * 1000 / (rate * 2));
    if (!speech.length || end > (starts[index + 1] ?? duration * 1000)) {
      throw new Error(`Check narration timing for "${sentence}"`);
    }
    speech.copy(audio, start * rate * 2 / 1000);
    return `${timestamp(start)} --> ${timestamp(end)}\n${sentence}\n`;
  });
  writeFileSync(join(directory, 'voice.pcm'), audio);
  writeFileSync(join(directory, 'scene.vtt'), `WEBVTT\n\n${captions.join('\n')}`);
}

const directory = mkdtempSync(join(tmpdir(), 'storysprout-'));
try {
  narrate(directory);
  await render(directory, duration, rate);
  copyFileSync(join(directory, 'poster.webp'), new URL('bridge.webp', media));
  for (const ext of ['vtt', 'mp4']) {
    copyFileSync(join(directory, `scene.${ext}`), new URL(`${name}.${ext}`, media));
  }
} finally {
  rmSync(directory, { recursive: true, force: true });
}
