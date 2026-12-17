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

export function rabbitPose(t) {
  const creep = ease(19.18, 21.5, t);
  const turn = ease(21.27, 21.99, t);
  const j = clamp((t - 22.03) / 2.8) * 5;
  const u = j % 1;
  const airborne = clamp((u - 0.12) / 0.76);
  const arc = 4 * airborne * (1 - airborne);
  // The first and last frames of each hop are reserved for push-off and landing.
  const bound = Math.floor(j) + airborne;
  const x = 660 - 172 * creep + 140 * bound;
  const floor = creep < 1 ? 609 - 109 * creep : bridgeY(x);
  const hide = ease(24.45, 24.86, t);
  const crouch = 1 - 0.16 * sin(PI * clamp(u / 0.16)) - 0.18 * sin(PI * clamp((u - 0.84) / 0.16));
  return {
    x,
    floor,
    y: floor - 78 * arc - 4 * sin(creep * 4 * PI) ** 2 + 72 * hide,
    arc,
    airborne,
    creep,
    turn,
    crouch,
    angle: arc * (airborne - 0.5) * 1.16 + 0.22 * sin(creep * PI),
    facing: turn < 0.5 ? -1 : 1,
  };
}
