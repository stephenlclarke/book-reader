import { clamp, ease, mix, sin, cos, tau, PI } from './paint.js';

export const bridgeY = (x) => 500 - 52 * Math.sin(PI * clamp((x - 516) / 544));
export const stoneX = 426;
export const lanternHeight = 88;
const stoneTop = -26;
const stop = 320;
const stride = 168;

// Stance occupies half a stride. A planted boot moves back exactly as far as the hips advance.
function foot(cycle, side, amount, step) {
  const u = (cycle + side * 0.5) % 1;
  const swing = Math.max(0, (u - 0.5) * 2);
  const dx = u < 0.5 ? 0.25 - u : -0.25 + 0.5 * ease(0, 1, swing);
  const sign = side ? 1 : -1;
  const neutral = sign * 15;
  const offset = side ? -80 * (step - ease(0.5, 1, step)) : -80 * (step - ease(0, 0.5, step));
  const lift = sin(PI * ((step * 2 + (side ? 1 : 0)) % 1));
  const moving = side ? step > 0.5 : step < 0.5;
  return {
    x: mix(neutral - offset, dx * stride, amount),
    y: -24 * sin(PI * swing) * amount - (moving ? 13 * lift : 0),
    roll: amount * (0.45 * sin(PI * 2 * swing) + 0.17 * sin(PI * swing)),
  };
}

export function mayaPose(t, scene = 'bridge') {
  const road = scene === 'road',
    home = scene === 'home';
  // Integrate the approach velocity to ease into a stop beside the stone.
  const slowdown = clamp((t - 11.8) / 0.8);
  const travel = road || home ? t : Math.min(t - 11.8, 0) - 0.4 * (1 - slowdown) ** 2;
  const walking = home ? 1 - ease(31.4, 31.93, t) : road ? 1 : 1 - ease(11.9, 12.6, t);
  const cycle = (travel + 40) * 0.96;
  const phase = tau * cycle;
  const step = ease(16.65, 17.95, t) - ease(27.2, 27.93, t);
  const put = ease(14.05, 15.83, t);
  const take = ease(28.4, 29.35, t);
  const crouch = put - ease(16.05, 16.94, t) + ease(27.79, 28.36, t) - take;
  const release = ease(16, 16.86, t) - ease(27.72, 28.33, t);
  // The lantern stays in world space once released, even as Maya steps away.
  const grounded = put - take;
  const sway = cos(phase) * walking;
  const x = stop + travel * stride * 0.96 - 80 * step;
  const hipX = -19 * crouch;
  const hipY = -108 + 36 * crouch - 5 * walking * sin(phase) ** 2 + 4 * sin(2 * PI * step) ** 2;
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
    walking,
    sway,
    phase,
    hipX,
    hipY,
    lean,
    shoulderX,
    shoulderY,
    crouch,
    boots: [foot(cycle, 0, walking, step), foot(cycle, 1, walking, step)],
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
