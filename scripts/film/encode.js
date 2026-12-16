import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { drawFrame } from './scene.js';

const fps = 24;

function* frames(duration, directory) {
  for (let n = 0; n < duration * fps; n++) {
    const image = drawFrame(n / fps);
    if (n === 13 * fps) writeFileSync(join(directory, 'poster.webp'), image.toBuffer('image/webp', 92));
    yield Buffer.from(image.data());
  }
}

export async function render(directory, duration, rate) {
  const ffmpeg = spawn(
    'ffmpeg',
    [
      '-nostdin',
      '-v',
      'error',
      '-f',
      'rawvideo',
      '-pixel_format',
      'rgba',
      '-video_size',
      '1280x720',
      '-framerate',
      String(fps),
      '-i',
      'pipe:0',
      '-f',
      's16le',
      '-ar',
      String(rate),
      '-ac',
      '1',
      '-i',
      join(directory, 'voice.pcm'),
      '-c:v',
      'libx264',
      '-crf',
      '19',
      '-preset',
      'medium',
      '-pix_fmt',
      'yuv420p',
      '-vf',
      'scale=out_color_matrix=bt709',
      '-colorspace',
      'bt709',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-af',
      'loudnorm=I=-18:TP=-2:LRA=9',
      '-ar',
      '48000',
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-movflags',
      '+faststart',
      join(directory, 'scene.mp4'),
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  );
  const [[code]] = await Promise.all([
    once(ffmpeg, 'close'),
    pipeline(Readable.from(frames(duration, directory)), ffmpeg.stdin),
  ]);
  if (code !== 0) throw new Error('Video encoding failed.');
}
