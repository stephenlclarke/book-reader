import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bridgeY, lanternHeight, mayaPose, rabbitPose, stoneX } from '../scripts/film/motion.js';
import { ctx } from '../scripts/film/paint.js';
import { drawFrame } from '../scripts/film/scene.js';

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
  for (let hop = 0; hop < 4; hop++) {
    const t = 22.03 + 0.56 * hop;
    const raised = rabbitPose(t + 0.28);
    const landed = rabbitPose(t + 0.56);
    assert.ok(raised.y < bridgeY(raised.x) - 60);
    assert.equal(landed.y, bridgeY(landed.x));
    assert.ok(landed.x > raised.x);
  }
  assert.ok(rabbitPose(24.8).x > 1060);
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
