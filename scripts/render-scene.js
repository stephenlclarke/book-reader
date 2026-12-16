import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { story } from '../src/story.js';

const media = new URL('../public/media/', import.meta.url);
const duration = 32;
const rate = 24000;
const models = process.argv[2];
if (!models) throw new Error('Pass the directory containing the Kokoro model and voices.');
const starts = [500, 3600, 8700, 12200, 14200, 19600, 22000, 26100, 28100];
const sentences = story.paragraphs.flatMap(paragraph => paragraph.split(/(?<=\.) /));
const name = 'maya-and-the-rabbit';

// Each shot starts at the given second. Crops use source image pixels.
const shots = [
  [0, 'lantern', '1008:567:432:120'],
  [3, 'lantern', '704:396:0:0'],
  [8, 'lantern', '832:468:30:202'],
  [11.75, 'lantern'],
  [16.5, 'bridge', '656:369:0:80'],
  [21.5, 'bridge'],
  [25.5, 'bridge', '480:270:48:36'],
  [27.75, 'home'],
];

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

function render(directory) {
  const inputs = [];
  const filters = [];
  const fade = 0.5;
  shots.forEach(([start, image, crop], i) => {
    const end = shots[i + 1]?.[0] ?? duration;
    inputs.push('-i', `${image}.webp`);
    const framing = crop ? `crop=${crop},` : '';
    const hold = end - start + fade;
    filters.push(`[${i}:v]${framing}scale=960:540:flags=lanczos,setsar=1,format=yuv444p,` +
      `tpad=stop_mode=clone:stop_duration=${hold},fps=24,trim=duration=${hold}[shot${i}]`);
    if (i === 0) return;
    const previous = i === 1 ? 'shot0' : `mix${i - 1}`;
    filters.push(`[${previous}][shot${i}]xfade=duration=${fade}:offset=${start}[mix${i}]`);
  });
  execFileSync('ffmpeg', [
    '-nostdin', '-v', 'error', ...inputs, '-f', 's16le', '-ar', String(rate), '-ac', '1',
    '-i', join(directory, 'voice.pcm'), '-filter_complex', filters.join(';'),
    '-map', `[mix${shots.length - 1}]`, '-map', `${shots.length}:a`, '-t', String(duration),
    '-c:v', 'libx264', '-crf', '19', '-pix_fmt', 'yuv420p', '-af', 'loudnorm=I=-18:TP=-2:LRA=9',
    '-ar', '48000', '-c:a', 'aac', '-b:a', '128k',
    '-movflags', '+faststart', join(directory, 'scene.mp4'),
  ], { cwd: media, stdio: 'inherit' });
}

const directory = mkdtempSync(join(tmpdir(), 'storysprout-'));
try {
  narrate(directory);
  render(directory);
  for (const ext of ['vtt', 'mp4']) {
    copyFileSync(join(directory, `scene.${ext}`), new URL(`${name}.${ext}`, media));
  }
} finally {
  rmSync(directory, { recursive: true, force: true });
}
