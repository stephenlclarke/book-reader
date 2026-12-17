import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bridgeY, lanternHeight, mayaPose, rabbitPose, stoneX } from '../scripts/film/motion.js';
import { maya } from '../scripts/film/maya.js';
import { ctx } from '../scripts/film/paint.js';
import { drawFrame } from '../scripts/film/scene.js';
import { bridgeFerns } from '../scripts/film/bridge.js';
import { canopy, framing, road } from '../scripts/film/woods.js';

const walks = [['road', 0, 84], ['home', 708, 768]];

test('the gold cuff stays centred around the trouser leg through both walks', () => {
  for (const [scene, start, end] of walks) {
    for (let frame = start; frame < end; frame++) {
      const t = frame / 24;
      const p = mayaPose(t, scene);
      const { ankleX, ankleY, kneeX, kneeY } = p.boots[1];
      // Inspect the near boot in shin coordinates, independent of foot rotation.
      ctx.clearRect(0, 0, 80, 100);
      ctx.save();
      ctx.translate(40, 90);
      ctx.scale(2, 2);
      ctx.rotate(-Math.atan2(kneeX - ankleX, ankleY - kneeY));
      ctx.translate(-ankleX, -ankleY);
      maya(t, p);
      ctx.restore();
      for (const side of [-1, 1]) {
        const [, gold] = ctx.getImageData(40 + side * 20, 40, 1, 1).data;
        const [red, green, , alpha] = ctx.getImageData(40 + side * 14, 22, 1, 1).data;
        assert.ok(gold > 150 && red > green && alpha === 255, `Boot gap at frame ${frame}`);
      }
    }
  }
});

test('Maya keeps her footing without stretching her legs on the path or at the bridge', () => {
  for (const [scene, start, end] of [...walks, ['bridge', 276, 708]]) {
    const last = [null, null];
    for (let frame = start; frame < end; frame++) {
      const p = mayaPose(frame / 24, scene);
      assert.ok(p.boots.some(b => b.lift < 0.001), `No support at frame ${frame}`);
      p.boots.forEach((b, i) => {
        const shin = Math.hypot(b.kneeX - b.ankleX, b.kneeY - b.ankleY);
        assert.ok(Math.abs(shin - 50) < 0.001);
        const x = (scene === 'road' ? p.travel : p.x) + b.x * p.scale;
        const y = p.y + b.y * p.scale;
        const planted = b.lift < 0.001;
        if (planted && last[i]) {
          const slip = Math.hypot(x - last[i].x, y - last[i].y);
          assert.ok(slip < 0.1, `Boot slipped at frame ${frame} by ${slip}`);
        }
        last[i] = planted ? { x, y } : null;
      });
    }
  }
});

test('panning the opening shot preserves the shape and sway of each plant', () => {
  function sample(layer, travel, x, y) {
    ctx.clearRect(0, 0, 1280, 720);
    layer(0.5, travel);
    return ctx.getImageData(x, y, 80, 90).data.filter((_, i) => i % 4 === 3);
  }
  // Compare the same plants after a 25 px pan (34 px in the foreground).
  for (const [layer, x, y, offset] of [[road, 96, 355, 25], [framing, 312, 625, 34]]) {
    const before = sample(layer, 0, x, y);
    const after = sample(layer, 25, x - offset, y);
    // Allow small differences in antialiasing along the leaf edges.
    const area = before.reduce((sum, alpha) => sum + alpha, 0);
    const difference = before.reduce((sum, alpha, i) => sum + Math.abs(alpha - after[i]), 0);
    assert.ok(difference < area * 0.01, layer.name);
  }
});

// Compare the foliage alone at quarter resolution so camera moves and rain cannot mask a jump.
function peakFrameChange(layer, start, end, x, y, width, height) {
  let peak = 0;
  let previous;
  for (let frame = start * 24; frame < end * 24; frame++) {
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.scale(0.25, 0.25);
    ctx.translate(-x, -y);
    layer(frame / 24);
    ctx.restore();
    const pixels = ctx.getImageData(0, 0, width, height).data;
    if (previous) {
      let change = 0;
      for (let i = 0; i < pixels.length; i++) change += Math.abs(pixels[i] - previous[i]);
      peak = Math.max(peak, change / pixels.length);
    }
    previous = pixels;
  }
  return peak;
}

test('the canopy sways gently while rain falls from the leaf', () => {
  const peak = peakFrameChange(canopy, 3.5, 8.25, 0, 0, 320, 180);
  assert.ok(peak > 0 && peak < 2, `Peak canopy change: ${peak}`);
});

test('the ferns bend smoothly as the rabbit lands', () => {
  const peak = peakFrameChange(bridgeFerns, 24, 25.5, 1000, 315, 85, 70);
  assert.ok(peak > 0 && peak < 8, `Peak fern change: ${peak}`);
});

test('the lantern stays on the stone while Maya lets go, steps back and reaches for it again', () => {
  for (let frame = 16 * 24; frame <= 28.4 * 24; frame++) {
    const pose = mayaPose(frame / 24);
    assert.equal(pose.x + pose.lampX, stoneX);
    assert.equal(pose.lampY + lanternHeight, -26);
    assert.equal(pose.lampAngle, 0);
  }
  const released = mayaPose(18);
  assert.ok(released.x < mayaPose(16).x);
  assert.ok(released.handX < released.lampX);
  for (const t of [15.8, 28.4, 29.3]) {
    const pose = mayaPose(t);
    assert.equal(pose.lampX, pose.handX);
    assert.equal(pose.lampY, pose.handY);
  }
  assert.ok(mayaPose(29.4).lampY < released.lampY);
});

test('the rabbit waits, climbs the bank and lands on the bridge between hops', () => {
  const waiting = rabbitPose(18);
  assert.equal(waiting.x, rabbitPose(9).x);
  assert.ok(waiting.y > bridgeY(waiting.x));
  const entry = rabbitPose(22);
  assert.ok(entry.x < waiting.x);
  assert.equal(entry.y, bridgeY(entry.x));
  assert.ok(rabbitPose(24.8).x > 1060);
});

test('the rabbit pushes off with its hind paws and lands forepaws first on the arch', () => {
  let previous = rabbitPose(529 / 24);
  let landings = 0;
  let launches = 0;
  const peaks = [];
  let peak = 0;
  for (let frame = 530; frame <= 594; frame++) {
    const p = rabbitPose(frame / 24);
    assert.ok(p.x > previous.x, `Stopped in stride at frame ${frame}`);
    for (const limb of ['front', 'rear']) {
      const paw = p[limb];
      if (paw.planted && frame < 585) {
        assert.equal(paw.y, bridgeY(paw.x));
        if (previous[limb].planted) assert.equal(paw.x, previous[limb].x);
      }
    }
    if (!p.front.planted && previous.front.planted) {
      assert.ok(p.rear.planted);
      launches++;
    }
    peak = Math.max(peak, p.floor - p.y);
    if (p.front.planted && !previous.front.planted) {
      assert.ok(!p.rear.planted);
      assert.ok(peak > 25 && peak < 70);
      peaks.push(Math.round(peak));
      peak = 0;
      landings++;
    }
    previous = p;
  }
  assert.equal(launches, 5);
  assert.equal(landings, 5);
  assert.ok(new Set(peaks).size >= 3);
});

test('each shot restores the camera and a repeated frame renders identically', () => {
  const sample = () => Buffer.from(drawFrame(9).data());
  const first = sample();
  for (const t of [1, 5, 10, 12, 15, 18, 20, 21.65, 22.5, 26, 28, 31]) {
    drawFrame(t);
    const { a, b, c, d, e, f } = ctx.getTransform();
    assert.deepEqual([a, b, c, d, e, f], [1, 0, 0, 1, 0, 0], `Camera moved at ${t}s`);
  }
  assert.ok(first.equals(sample()));
});
