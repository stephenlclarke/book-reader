import { createCanvas, Path2D } from '@napi-rs/canvas';

export const canvas = createCanvas(1280, 720);
export const ctx = canvas.getContext('2d');
ctx.lineJoin = 'round';
ctx.lineCap = 'round';

export const { cos, sin, PI, hypot, atan2 } = Math;
export const tau = 2 * PI;
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (x) => Math.max(0, Math.min(1, x));
export function ease(a, b, t) {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
}
export function rand(i) {
  const n = sin(i * 45.128 + 37.93) * 43758.5453;
  return n - Math.floor(n);
}
export function push(x = 0, y = 0, angle = 0, sx = 1, sy = sx) {
  ctx.save();
  ctx.translate(x, y);
  if (angle) ctx.rotate(angle);
  if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
}
export const pop = () => ctx.restore();
export function gradient(x, y, X, Y, ...colors) {
  const g = ctx.createLinearGradient(x, y, X, Y);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
export function glow(x, y, r, color, aspect = 1) {
  push(x, y, 0, 1, aspect);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  ctx.fillStyle = g;
  ctx.fillRect(-r, -r, 2 * r, 2 * r);
  pop();
}
const cache = new Map();
export function path(d, fill, stroke, w = 1) {
  let p = cache.get(d);
  if (!p) {
    p = new Path2D(d);
    if (cache.size < 300) cache.set(d, p);
  }
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(p);
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = w;
    ctx.stroke(p);
  }
}
export function oval(x, y, rx, ry, color, angle = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, tau);
  ctx.fillStyle = color;
  ctx.fill();
}
export function line(color, width, ...points) {
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}
// Solve for the elbow or knee between two equal-length limb segments.
export function bend(a, b, c, d, length, side) {
  const dx = c - a,
    dy = d - b;
  const half = hypot(dx, dy) / 2;
  const offset = (side * Math.sqrt(Math.max(0, length * length - half * half))) / (2 * half || 1);
  return [(a + c) / 2 - dy * offset, (b + d) / 2 + dx * offset];
}
