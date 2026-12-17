import { oval, line, path, glow, push, pop, gradient, ease, sin, cos, PI } from './paint.js';

const fur = '#b58c75',
  ink = '#452b38',
  cream = '#ffe4bd';

function ear(x, angle, far) {
  push(x, -21, angle);
  path(
    'M-5 6 C-22 -26 -8 -67 2 -63 C17 -57 14 -9 5 5Z',
    gradient(-10, -10, 9, -14, far ? '#63485a' : '#9c6f63', far ? '#9a7165' : '#dcad87', cream),
    ink,
    1.5,
  );
  path('M-2 -1 Q-12 -31 1 -56 Q10 -34 3 -10Z', far ? '#a35850' : '#e88474');
  pop();
}

function paw(x, y, dx, dy, far) {
  line(ink, 12, x, y, x + dx, y + dy, x + dx + 9, y + dy + 1);
  line(far ? '#977066' : cream, 9, x, y, x + dx, y + dy, x + dx + 9, y + dy + 1);
}

function rabbitHead(t, p) {
  const perk = ease(9, 9.7, t) - 0.42 * ease(10.4, 11.3, t) + 0.42 * ease(17.8, 19.4, t);
  const twitch =
    0.13 * sin(t * 13) * (ease(8.7, 9.2, t) - ease(9.5, 10.2, t) + ease(18, 18.5, t) - ease(19.3, 19.8, t));
  const blink = Math.min(...[8.9, 10.77, 19.84, 21.6, 23.26].map((v) => ease(0.01, 0.086, Math.abs(t - v))));
  const flop = p.front
    ? 0.4 * p.launch + 0.7 * p.arc + 0.32 * p.reach + 0.16 * p.gather + 1.14 * p.hide
    : 0.06 * sin(t * 5);
  ear(3, -1.25 + 1.21 * perk - flop + twitch, true);
  ear(-9, -1.47 + 0.96 * perk - flop - twitch, false);
  path(
    'M-26 2 Q-30 -17 -11 -25 Q13 -34 24 -11 L32 2 Q34 19 11 22 Q-19 30 -26 2Z',
    gradient(-17, -22, 16, 20, '#825e62', '#c69a7c', '#f6c993'),
    ink,
    1.6,
  );
  path('M-18 15 Q-8 20 10 7 Q17 -1 31 1 Q35 19 10 22 Q-10 26 -18 15Z', cream);
  glow(0, 9, 11, '#cf665b99');
  if (blink > 0.09) {
    oval(9, -6, 7.8, 10 * blink, '#f2c398');
    oval(9, -6, 6.7, 8.7 * blink, '#231a2c');
    oval(11, -9, 2.6, 2.6 * blink, '#fffce1');
    oval(7, -2, 1.4, 1.3 * blink, '#ffb967');
  } else line(ink, 2, 2, -5, 9, -4, 14, -6);
  push(30, 3 + 0.85 * sin(t * 24));
  path('M-4 -2 Q5 -4 4 0 L0 4Z', '#9d4a49');
  path('M0 4 Q-2 10 -7 7', null, ink, 1.1);
  for (let i = -1; i < 2; i++) line('#ffe5c7ce', 0.85, -7, 3 + i * 2, 17, 5 + i * 7);
  pop();
}

// A head-on pose bridges the left and right profiles as the rabbit pivots.
function turnToBridge(t, p) {
  const facing = p.turn * 2 - 1;
  push(p.x, p.y);
  oval(0, -28, 34, 28, fur);
  for (const side of [-1, 1]) {
    oval(side * 25, -14, 16, 14, '#ae7962');
    oval(side * 13, -5, 10, 5, cream);
  }
  oval(0, -19, 21, 16, cream);
  push(facing * 36, -45 + 3 * cos(t * 10), facing * 0.08);
  ear(-12, -0.37 - facing * 0.45, true);
  ear(12, 0.37 - facing * 0.45, false);
  oval(0, 0, 32, 27, gradient(0, -26, 0, 25, '#9a7065', '#d2a580', '#efd1a7'));
  for (const side of [-1, 1]) {
    oval(17 * side + 8 * facing, -4, 5.6, 7.8, ink);
    oval(17 * side + 2 + 8 * facing, -7, 2.1, 2.1, '#fff');
    oval(8 * side + 17 * facing, 12, 11, 8, cream);
    for (let i = 0; i < 3; i++) line('#fff4db', 0.8, 13 * side, 10 + i * 2, 36 * side, 6 + 6 * i);
  }
  oval(facing * 24, 8, 4, 2.7, '#91443b');
  pop();
  pop();
}

// Draw the legs between moving shoulders/hips and world-space paw contacts.
function limb(x, y, paw, rear, far) {
  const toeX = paw.x + (far ? 6 : 0);
  const toeY = paw.y - 5 - (far ? 2 : 0);
  const jointX = (x + toeX) / 2 - (rear ? 8 : 5);
  const jointY = Math.min(toeY, (y + toeY) / 2 + (rear ? 5 : 2));
  const points = [x, y, jointX, jointY, toeX - 4, toeY, toeX + 5, toeY];
  line(ink, 11, ...points);
  line(far ? '#a97e71' : cream, 8, ...points);
}

function boundingRabbit(t, p) {
  const { x, angle, stretch, gather } = p;
  const y = p.y - 29 + 4 * gather;
  const shoulder = 19 + 8 * stretch;
  const hip = -21 - 7 * stretch;
  const foreY = y + shoulder * sin(angle) + 3;
  const hindY = y + hip * sin(angle) + 5;
  const frontX = x + shoulder * cos(angle);
  const rearX = x + hip * cos(angle);
  limb(frontX, foreY, p.front, false, true);
  limb(rearX, hindY, p.rear, true, true);
  push(x, y, angle);
  const tail = -51 - 11 * stretch;
  const bob = 3 * p.launch - 5 * p.reach + 1.2 * sin(8 * t);
  oval(tail, bob, 13, 12, '#bfa2a0');
  oval(tail - 1, bob - 3, 12, 10, '#fff1d0');
  push(0, 0, 0, 1 + 0.24 * stretch - 0.045 * gather, 1 - 0.17 * stretch - 0.16 * gather);
  oval(0, 0, 46, 26, ink);
  oval(0, 0, 45, 25, gradient(-6, -21, 0, 27, '#765365', fur, '#fdd59f'));
  oval(18, 10, 23, 14, cream);
  pop();
  pop();
  limb(frontX, foreY, p.front, false, false);
  limb(rearX, hindY, p.rear, true, false);
  push(rearX, hindY - 2, angle - 0.35 * p.launch, 1 + 0.1 * stretch, 1 - 0.18 * gather - 0.23 * stretch);
  oval(0, 0, 24, 23, gradient(2, -22, -16, 20, '#ab7d73', '#d7ab8c'));
  path('M-14 -10 Q-9 -18 0 -16 M-12 -6 L-8 -9', null, '#efc595', 1.8);
  pop();
  push(x, y, angle);
  push(29 + 10 * stretch, -16 + 3 * gather - 3 * p.launch, 0.08 - 0.55 * angle + 0.13 * p.reach);
  rabbitHead(t, p);
  pop();
  pop();
}

export function rabbit(t, p) {
  const creepCycle = 4 * PI * p.creep;
  const lift = sin(creepCycle);
  const run = sin(PI * p.creep);
  const watch = ease(8.6, 10.2, t) - ease(10.7, 11.3, t) + ease(18.4, 19.6, t) - ease(20, 21, t);
  const turn = Math.abs(p.turn * 2 - 1);
  const chest = 1 + 0.025 * sin(t * 5.6);
  oval(p.x, p.floor, 55 - 23 * p.arc, 7 - 3 * p.arc, '#12163578', p.front ? p.angle * (1 - p.arc) : 0);
  if (p.front) return boundingRabbit(t, p);
  if (turn < 0.58) return turnToBridge(t, p);
  push(p.x, p.y, p.angle, p.facing * (0.63 + 0.37 * turn), 1);
  const forward = run * lift * 14;
  const rear = -23 - run * lift * 8;
  paw(17, -26, 3 + forward * 0.6 - run * lift * 16, 20, true);
  paw(-23, -22, 10, 16, true);
  oval(-51, -30 + sin(t * 8) * 2, 13, 12, '#bfa2a0');
  oval(-52, -33 + sin(t * 8) * 2, 12, 10, '#fff1d0');
  push(0, -29, 0, 1 + run * lift * 0.075, chest);
  oval(0, 0, 46, 26, ink);
  oval(0, 0, 45, 25, gradient(-6, -21, 0, 27, '#765365', fur, '#fdd59f'));
  oval(18, 10, 23, 14, cream);
  pop();
  paw(19, -23, forward + 1, 17 - 6 * Math.max(0, lift) * run, false);
  oval(-21, -26, 24, 23, gradient(-19, -48, -37, -6, '#ab7d73', '#d7ab8c'));
  path('M-35 -36 Q-30 -44 -21 -42 M-33 -32 L-29 -35', null, '#efc595', 1.8);
  paw(-19, -14, rear + 30 - lift * 6 * run, 8 - 7 * Math.max(0, -lift) * run, false);
  push(
    29 - 6 * (1 - turn) + 5 * run * lift,
    -45 - 6 * watch + 9 * run + lift * 3 + 1.5 * cos(t * 4),
    0.08 - 0.22 * watch + 0.18 * run - p.angle * 0.45,
  );
  rabbitHead(t, p);
  pop();
  pop();
}
