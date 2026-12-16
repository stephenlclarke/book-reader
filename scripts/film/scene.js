import { loadImage } from '@napi-rs/canvas';
import { ctx, canvas, push, pop, glow, oval, ease, sin, cos } from './paint.js';
import { mayaPose, rabbitPose } from './motion.js';
import { maya, lightPool } from './maya.js';
import { rabbit } from './rabbit.js';
import { tree, road, canopy, rain, framing, nightAir } from './woods.js';
import { crossing, reeds } from './bridge.js';

const [valley, cottage] = await Promise.all(
  ['valley', 'cottage'].map((name) => loadImage(new URL('art/' + name + '.webp', import.meta.url))),
);
const shade = ctx.createRadialGradient(640, 310, 260, 640, 310, 795);
shade.addColorStop(0, '#100f2800');
shade.addColorStop(1, '#080f2b80');

function character(t, p, x, y, size) {
  push(x, y, 0, size);
  oval(3, 1, 77, 10, '#12142a72');
  for (const boot of p.boots) oval(boot.x, 1, 28, 5, '#12112970');
  lightPool(t, p);
  maya(t, p);
  pop();
}

function trail(t) {
  // Let Maya cross the frame while the camera follows only part of her stride.
  const advance = t * 150;
  const x = 300 + advance;
  const travel = t * 0.96 * 168 * 1.38 - advance;
  ctx.drawImage(valley, -t * 14, -150, 1376, 774);
  road(t, travel);
  character(t, mayaPose(t, 'road'), x, 595, 1.38);
  framing(t, travel);
  rain(t, 153);
}

function treetops(t) {
  const u = ease(3.5, 8.25, t);
  ctx.drawImage(valley, -160, -207 + u * 170, 1600, 940);
  canopy(t);
  rain(t, 174, sin(t * 2.65));
}

function camera(t) {
  if (t < 11.5) return [675 - 46 * ease(8.25, 11.5, t), 556, 2.56 + 0.58 * ease(8.35, 11.7, t)];
  if (t < 18.92) {
    if (t >= 14 && t < 16.68) return [274, 331, 1.9];
    const approach = ease(11.5, 14, t);
    return [539 - 52 * approach - 10 * ease(16.68, 18.8, t), 358, 1.14 + 0.13 * approach];
  }
  if (t < 21.75) {
    const creep = ease(19.25, 21.8, t);
    return [600 - 91 * creep, 528 - 70 * creep, 2.32 - 0.34 * creep];
  }
  if (t < 25.5) return [740 + 130 * ease(21.9, 24.9, t), 400, 1.48];
  if (t < 27.46) return [287, 265, 2.84 + 0.22 * ease(25.5, 27.5, t)];
  return [365, 345, 1.53];
}

function bridge(t) {
  const [x, y, zoom] = camera(t);
  const p = mayaPose(t);
  push(640, 360, 0, zoom);
  ctx.translate(-x, -y);
  ctx.drawImage(valley, -60, -101, 1420, 650);
  tree(57, 463, 0.86, t, 0.61 * sin(2.3 * t));
  tree(1223, 472, 0.97, t, 0.51 * sin(2.3 * t));
  crossing(t);
  character(t, p, p.x, 500, 1);
  if (t < 24.88) {
    const pose = rabbitPose(t);
    rabbit(t, pose);
    const shadow = 1 - ease(19.3, 21.6, t);
    if (shadow > 0) {
      push();
      ctx.globalAlpha = shadow;
      glow(682, 554, 189, '#0c25567a', 0.78);
      pop();
    }
  }
  reeds(t);
  framing(t);
  pop();
  rain(t, Math.floor(102 - 60 * ease(13, 25, t)));
}

function home(t) {
  const s = t - 29.46;
  const u = s / 2.54;
  ctx.drawImage(cottage, 0, 0, 1280, 720);
  glow(995, 375, 185 + 6 * sin(t * 6), '#ffa73126');
  for (let i = 0; i < 12; i++) {
    const phase = (s * 0.35 + i / 12) % 1;
    oval(1140 + 70 * phase + 7 * sin(i + phase * 5), 61 - 108 * phase, 7 + 13 * phase, 6 + 9 * phase, '#b1afc11b');
  }
  // Move along the bend in the painted path. Shorten the projected stride with distance.
  const x = 671 + 148 * s - 12 * s * s - 27 * ease(31.4, 32, t);
  const y = 522 - 0.073 * (x - 646) - 36 * ease(775, 956, x);
  const p = mayaPose(t, 'home');
  p.gaze = -0.16 * ease(29.46, 31.65, t);
  character(t, p, x, y, 0.92 - 0.38 * u);
  nightAir(t);
  rain(t, 14);
}

export function drawFrame(t) {
  ctx.fillStyle = '#122438';
  ctx.fillRect(0, 0, 1280, 720);
  if (t < 3.5) trail(t);
  else if (t < 8.25) treetops(t);
  else if (t < 29.46) bridge(t);
  else home(t);
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 1280, 720);
  return canvas;
}
