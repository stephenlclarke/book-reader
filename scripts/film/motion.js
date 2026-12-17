import { atan2, bend, clamp, ease, mix, sin, cos, tau, PI } from './paint.js';

export const bridgeY = (x) => 500 - 52 * Math.sin(PI * clamp((x - 516) / 544));
export const stoneX = 426;
export const lanternHeight = 88;
const stoneTop = -26;
const stop = 320;
const stride = 168;
const speed = stride * 0.96;
export const homeStart = 29.46;
const homeEnd = 32;
const legSegment = 50;

// Slow down over the last step. Distances are relative to where Maya stops.
function approach(distance) {
  if (distance < -80) return distance + 40;
  return -(Math.min(distance, 0) ** 2) / 160;
}

// Project the hips and the two footprints separately onto the bend in the path.
function pathPosition(distance) {
  const d = distance - approach((homeStart - homeEnd) * speed);
  const x = 671 + d * (0.92 - 0.0005 * d);
  const y = 522 - 0.073 * (x - 646) - 36 * ease(775, 956, x);
  return { x, y, scale: 0.92 - 0.001 * d };
}

function foot(walk, side, step) {
  const { cycle, distance, road, home, origin, walking } = walk;
  const phase = cycle + side * 0.5;
  const u = phase - Math.floor(phase);
  // Keep each contact fixed on the ground until the toe leaves it.
  const start = distance + (0.25 - u) * stride;
  const pushOff = road || start < -80;
  const swing = pushOff ? ease(home ? 0.5 : 0.54, 1, u) : 0;
  const footprint = (d) => (road ? d : d > 0 ? 15 : approach(d));
  const target = mix(footprint(start), footprint(start + stride), swing);
  const ground = home ? pathPosition(target) : { x: target, y: 0 };
  const move = side ? ease(0.5, 1, step) : ease(0, 0.5, step);
  const x = (ground.x - origin.x) / origin.scale + 80 * (step - move);
  const y = (ground.y - origin.y) / origin.scale;
  const lift = 13 * sin(PI * swing) + 11 * sin(PI * move);
  const toe = pushOff ? 0.42 * (ease(0.36, 0.57, u) - ease(0.57, 0.83, u)) : 0;
  const heel = 0.13 * (1 - ease(0, 0.08, u) + ease(0.8, 0.96, u));
  const roll = toe - heel * walking;

  // Pivot around the contacting edge of the sole, with the ankle 15 units above it.
  const pivot = roll > 0 ? 24 : -10;
  return {
    x,
    y,
    lift,
    roll,
    ankleX: x + pivot * (1 - cos(roll)) + 15 * sin(roll),
    ankleY: y - lift - pivot * sin(roll) - 15 * cos(roll),
  };
}

function legs(walk, hipX, hipY, step) {
  const feet = [0, 1].map((side) => ({
    ...foot(walk, side, step),
    hipX: hipX + (side ? 1 : -1) * (10 - 6 * walk.walking),
  }));
  // Keep the knees slightly flexed, even when the rear foot is downhill.
  for (const foot of feet) {
    const limit = foot.ankleY - Math.sqrt((2 * legSegment - 2) ** 2 - (foot.hipX - foot.ankleX) ** 2);
    hipY = Math.max(hipY, limit) + Math.max(0, 5 - Math.abs(hipY - limit)) ** 2 / 20;
  }
  const boots = feet.map((foot) => {
    const [kneeX, kneeY] = bend(foot.hipX, hipY, foot.ankleX, foot.ankleY, legSegment, -1);
    const shin = atan2(kneeX - foot.ankleX, foot.ankleY - kneeY);
    return { ...foot, kneeX, kneeY, shin };
  });
  return { hipY, boots };
}

export function mayaPose(t, scene = 'bridge') {
  const road = scene === 'road',
    home = scene === 'home';
  const distance = road ? t * speed : Math.min(0, t - (home ? homeEnd : 12.45)) * speed;
  const travel = road ? distance : approach(distance);
  const origin = home ? pathPosition(travel) : { x: travel, y: 0, scale: 1 };
  const walking = road ? 1 : 1 - ease(-80, 0, distance);
  const cycle = distance / stride + (road ? 0.4 : 0.55);
  const walk = { cycle, distance, road, home, origin, walking };
  const phase = tau * cycle;
  const step = ease(16.65, 17.95, t) - ease(27.2, 27.93, t);
  const put = ease(14.05, 15.83, t);
  const take = ease(28.4, 29.35, t);
  const crouch = put - ease(16.05, 16.94, t) + ease(27.79, 28.36, t) - take;
  const release = ease(16, 16.86, t) - ease(27.72, 28.33, t);
  // The lantern stays in world space once released, even as Maya steps away.
  const grounded = put - take;
  const sway = cos(phase) * walking;
  const x = home ? origin.x : stop + travel - 80 * step;
  const hipX = -19 * crouch;
  const height = -108 + 36 * crouch + walking * (2 - 5.5 * sin(phase) ** 2) + 4 * sin(2 * PI * step) ** 2;
  const { hipY, boots } = legs(walk, hipX, height, step);
  const lean = 0.035 + 0.39 * crouch + 0.042 * walking + 0.016 * sin(t * 3);
  const breath = 1.2 * sin(t * 3.1);
  const shoulderX = hipX + 88 * sin(lean);
  const shoulderY = hipY - 88 * cos(lean) + breath;
  const holdX = 95 - 12 * sway;
  const holdY = -145 + 5 * sin(phase) * walking + breath;
  const lampX = mix(holdX, stoneX - x, grounded);
  const lampY = mix(holdY, stoneTop - lanternHeight, grounded);
  const lampAngle =
    (0.156 * sin(phase - 1.1) * walking +
      0.06 * sin(9 * (t - 12.4)) * ease(12, 12.5, t) * (1 - ease(12.5, 13.9, t))) *
    (1 - grounded);
  return {
    x,
    y: origin.y,
    scale: origin.scale,
    travel,
    walking,
    sway,
    phase,
    hipX,
    hipY,
    lean,
    shoulderX,
    shoulderY,
    crouch,
    boots,
    lampX,
    lampY,
    lampAngle,
    handX: mix(lampX, shoulderX + 40, release),
    handY: mix(lampY, shoulderY + 105, release),
    smile: ease(25.88, 26.75, t),
    gaze: home
      ? -0.09
      : road
        ? -0.19 * ease(2.4, 3.65, t)
        : 0.21 + 0.1 * crouch - 0.28 * ease(20.8, 23.8, t) + 0.25 * ease(27.1, 28, t),
  };
}

// Each mark is a gathering of the hind legs. Vary the stride and carry speed over the crest.
const strides = [
  { frame: 529, x: 488, speed: 0 },
  { frame: 544, x: 602, speed: 10 },
  { frame: 557, x: 750, speed: 12.8 },
  { frame: 569, x: 912, speed: 12.6 },
  { frame: 581, x: 1049, speed: 11 },
  { frame: 594, x: 1192, speed: 10 },
];

function slope(x) {
  return atan2(bridgeY(x + 20) - bridgeY(x - 20), 40);
}

// Keep each paw on its own board while the body moves over it.
function contact(x, offset, phase, reach, clearance, front, descent) {
  const planted = front ? [-2.1, 0.2] : [-0.25, 2.4];
  const weight = ease(planted[0] - 2.8, planted[0], phase) - ease(planted[1], planted[1] + 2.8, phase);
  const px = mix(reach, x + offset, weight);
  const ground = bridgeY(px) + descent;
  return { x: px, y: mix(Math.min(ground, clearance), ground, weight), planted: weight === 1 };
}

function bound(t) {
  const frame = t * 24;
  const index = Math.max(0, strides.findLastIndex((mark, i) => i < strides.length - 1 && frame >= mark.frame));
  const a = strides[index];
  const b = strides[index + 1];
  const span = b.frame - a.frame;
  const u = clamp((frame - a.frame) / span);
  const x = mix(a.x, b.x, ease(0, 1, u)) + span * u * (1 - u) * ((1 - u) * a.speed - u * b.speed);
  const hide = ease(585, 596, frame);
  const descent = 51 * hide;
  const floor = bridgeY(x) + descent;
  const takeoff = a.frame + 2.4;
  const landing = b.frame - 2.1;
  const flight = clamp((frame - takeoff) / (landing - takeoff));
  const arc = 4 * flight * (1 - flight);
  const mark = u < 0.5 ? a : b;
  const phase = frame - mark.frame;
  const gather = ease(-2.4, 0, phase) - ease(0, 2.4, phase);
  const launch = ease(0, 2.4, frame - a.frame) * (1 - ease(0, 0.6, flight));
  const reach = ease(0.42, 1, flight) * (1 - ease(-2.1, 0, frame - b.frame));

  // Follow the chord between contacts in flight. Gravity stays constant over the arch.
  const chord = mix(bridgeY(a.x + a.speed * 2.4), bridgeY(b.x - b.speed * 2.1), flight);
  const lift = 11 * (launch + reach) + arc * (9 + 0.41 * (landing - takeoff) ** 2);
  const y = mix(floor, chord + descent, arc) - lift;
  const angle = 0.8 * slope(x) + 0.2 * reach - 0.21 * launch;
  const stretch = 0.62 * (launch + reach) + 0.9 * arc;
  const front = contact(
    mark.x, 24, phase, x + 24 + 26 * reach - 8 * launch,
    y + 22 * sin(angle) - 7 * arc, true, descent,
  );
  const rear = contact(
    mark.x, -9, phase, x - 9 - 40 * launch - 28 * arc + 7 * reach,
    y - 28 * sin(angle) - 2 * arc + 7 * launch, false, descent,
  );
  return {
    x, y, floor, angle, front, rear, arc, stretch, gather, launch, reach, hide,
    creep: 1, turn: 1, facing: 1,
  };
}

export function rabbitPose(t) {
  if (t >= 525 / 24) return bound(t);
  const creep = ease(19.18, 21.42, t);
  const turn = ease(21.16, 525 / 24, t);
  const x = 660 - 172 * creep;
  const floor = 609 - 109 * creep;
  return {
    x, floor, y: floor - 3 * sin(creep * 4 * PI) ** 2, arc: 0, creep, turn,
    angle: 0.22 * sin(creep * PI), facing: turn < 0.5 ? -1 : 1,
  };
}
