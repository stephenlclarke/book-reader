import { ctx, push, pop, path, oval, glow, line, gradient, ease, bend, cos, sin, atan2 } from './paint.js';

const ink = '#522b32',
  light = '#ffdf78';
const skin = '#db784a';
const hair = '#2c1925';

function boot(foot, near) {
  const { ankleX, ankleY, shin, roll } = foot;
  const edge = '#102533';
  push(ankleX, ankleY, roll);
  const rubber = gradient(
    -14, 0, 24, 0,
    near ? '#123137' : '#101f31',
    near ? '#357264' : '#254449',
    near ? '#193d43' : '#132d37',
  );

  // Build one outline across the ankle. The shaft turns with the shin, the toe with the sole.
  ctx.beginPath();
  ctx.moveTo(-12, 11);
  push(0, 0, shin - roll);
  ctx.quadraticCurveTo(-13, 0, -14, -27);
  ctx.lineTo(14, -27);
  ctx.lineTo(13, -16);
  pop();
  ctx.bezierCurveTo(11, 3, 27, -5, 28, 10);
  ctx.quadraticCurveTo(10, 14, -12, 11);
  ctx.closePath();
  ctx.fillStyle = rubber;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.stroke();
  path('M-13 10 Q4 12 28 9 Q29 14 24 15 L-10 15 Q-14 15 -13 10Z', '#111f31');
  path('M14 1 Q22 -1 25 5 Q20 3 14 4Z', '#b6d79188');
  pop();

  push(ankleX, ankleY, shin);
  path('M6 -20 L9 -20 L8 -8 Q5 -10 6 -20Z', '#b6d79188');
  path('M-16 -29 Q0 -25 16 -29 L15 -23 Q0 -19 -15 -23Z', near ? '#e4b75e' : '#a47d46', edge, 1.4);
  path('M-12 -28 Q1 -25 13 -28', null, near ? '#ffe89e' : '#d7a85d', 1.2);
  pop();
}

function leg(p, side) {
  const foot = p.boots[side];
  const { hipX, kneeX, kneeY, ankleX, ankleY, shin } = foot;
  const color = side ? '#81414a' : '#512b40';
  line('#392638', 27, hipX, p.hipY, kneeX, kneeY);
  line(color, 23, hipX, p.hipY, kneeX, kneeY);
  line('#bc6346', 2, hipX + 9, p.hipY, kneeX + 9, kneeY);

  // Taper the trousers into the opening and overlap the cuff from behind.
  push(ankleX, ankleY, shin);
  oval(0, -29, 15.5, 3, '#0e2330');
  pop();
  push(kneeX, kneeY, shin);
  path('M-13 0 Q-12 10 -10 31 L10 31 Q11 12 13 0', color, '#392638', 1.6);
  path('M7 3 L8 18', null, side ? '#b8654c' : '#794044', 1.8);
  pop();
  boot(foot, side);
}

function lantern(t, p) {
  push(p.lampX, p.lampY, p.lampAngle);
  const shine = 1 + 0.05 * sin(t * 14) + 0.04 * cos(t * 22);
  glow(0, 56, 175 * shine, '#ffa52c72');
  path('M-18 40 C-31 -13 31 -13 18 40', null, '#301c27', 4);
  path('M-18 40 C-31 -13 31 -13 18 40', null, '#dd9356', 1.2);
  path(
    'M-16 38 Q-24 59 -16 76 L16 76 Q24 59 16 38Z',
    gradient(0, 38, 0, 76, '#ee8221', '#ffed82', '#ffbe35'),
    '#743421',
    2,
  );
  path('M-22 41 Q-29 60 -19 79 M22 41 Q29 60 19 79', null, '#3c2527', 4);
  path(
    'M-11 24 Q0 21 11 24 L11 29 Q12 33 23 36 L23 40 Q0 43 -23 40 L-23 36 Q-11 33 -11 29Z',
    gradient(-18, 0, 17, 0, '#4e2b2c', '#b96931', '#432327'),
    '#402029',
    2,
  );
  line(light, 1.7, -21, 37, -6, 35, 7, 35);
  for (const x of [-6, 0, 6]) oval(x, 28, 1.4, 2.5, '#ffd550');
  path(
    'M-18 75 L18 75 L24 83 L23 87 L-23 87 L-24 83Z',
    gradient(-20, 0, 20, 0, '#4d2432', '#b76732', '#38202b'),
    '#462129',
    2,
  );
  line('#ffb34c', 2, -17, 76, 17, 76);
  line('#e69849', 1.5, -20, 83, 11, 83);
  glow(0, 57, 54 * shine, '#ffec7799');
  oval(0, 60, 7 * shine, 13 * shine, '#fffedd', 0.12 * cos(t * 12));
  line('#773920', 1.8, -16, 41, 16, 75);
  line('#773920', 1.8, 16, 41, -16, 75);
  pop();
}

function arm(x, y, hx, hy, near) {
  const [a, b] = bend(x, y, hx, hy, 60, 1);
  line('#773723', 34, x, y, a, b, hx, hy);
  line(near ? '#df761d' : '#a44823', 30, x, y, a, b, hx, hy);
  line(near ? '#f9a91d' : '#cf6419', 23, x + 2, y - 1, a + 1, b - 3, hx + 2, hy - 2);
  line(near ? '#ffcc3b' : '#ec841a', 8, x + 3, y - 4, a + 7, b - 5, hx + 4, hy - 6);
  push(hx, hy, atan2(hy - b, hx - a));
  path('M-15 -17 L-4 -18 Q0 0 -4 17 L-16 17Z', near ? '#ffc533' : '#e78c1a', '#95391a', 1.5);
  pop();
}

function fingers(x, y, holding) {
  push(x, y, holding ? 0 : 0.44);
  path(
    'M-10 0 Q-11 -7 -6 -9 Q0 -12 9 -7 Q14 -4 12 4 Q11 10 7 8 Q4 11 1 9 Q-4 10 -7 6Z',
    gradient(0, -10, 2, 9, '#ffb064', skin, '#b34f36'),
    '#743222',
    1.3,
  );
  path('M1 8 L2 2 M7 7 L7 2 M-8 2 Q-6 -2 0 -1', null, '#aa4930', 1.3);
  pop();
}

function coat(p) {
  push(p.hipX, p.hipY, p.lean);
  const flutter = 4 * p.sway;
  ctx.transform(1, 0, -flutter / 100, 1, 0, 0);
  path(
    'M-24 -98 Q6 -114 25 -96 C46 -69 38 -35 60 19 Q5 40 -63 21 C-41 -18 -51 -73 -24 -98Z',
    gradient(-55, -30, 57, -20, '#9a411b', '#e68213', '#ffc52a', '#ffdc56'),
    '#753329',
    2.5,
  );
  path('M-36 -78 Q4 -54 30 -81 L28 -98 L-25 -99Z', '#bf581a');
  path('M-61 21 Q-35 10 -27 -42 Q-13 -17 -31 27Z', '#bc551d9c');
  path('M18 -81 Q24 -30 31 26 M-55 16 Q-6 31 55 14', null, '#ce691d', 2);
  path('M-31 -23 L3 -23 L1 4 Q-21 13 -32 2Z', '#e99119', '#b8571d', 1.6);
  path('M-33 -24 L4 -25 L3 -17 L-33 -15Z', '#ffc438');
  for (const y of [-64, -39, -13, 12]) {
    const x = 19 + (y + 70) * 0.12;
    oval(x, y, 5, 5, ink);
    oval(x + 1, y - 1, 3, 3, '#91502c');
    oval(x + 2, y - 2, 1, 1, '#ffe08a');
  }
  path('M-36 -107 Q1 -88 33 -109 L30 -86 Q1 -75 -39 -89Z', '#942f35');
  path('M-37 -102 Q2 -87 33 -102', null, '#e95733', 7);
  pop();
}

function eye(x, y, size, open, gaze) {
  push(x, y, 0, size);
  if (open > 0.13) {
    push(0, 0, 0, 1, open);
    oval(0, 0, 10.5, 14, '#fff2ce');
    oval(2.25, gaze, 8.6, 12, gradient(0, -9, 0, 13, '#261728', '#613122', '#b46228'));
    oval(3, gaze - 1, 6.7, 9.4, '#241626');
    oval(5, -5 + gaze, 3.2, 3.2, '#fffdf2');
    oval(-1, 3 + gaze, 1.45, 1.45, '#ffcf8c');
    path('M-15 -10 Q-11 -9 -8 -12 Q4 -21 11 -4 Q3 -16 -8 -6 Z', hair);
    pop();
  } else path('M-11 0 Q-1 6 9 -1', null, ink, 3.4);
  pop();
}

function hood(t) {
  path(
    'M-75 11 Q-89 -32 -53 -63 Q-14 -94 29 -70 Q59 -55 64 -22 L53 27 L34 54 Q0 66 -42 53 Q-74 45 -75 11Z',
    gradient(-70, 37, 10, -66, '#943322', '#d56613', '#ffa616', '#ffdc41'),
    '#7e3c25',
    2.3,
  );
  path('M-70 -23 Q-63 -59 -17 -70 Q8 -76 32 -65', null, '#ffe88b', 3);
  path('M-74 -22 Q-74 15 -56 26 L-47 40 Q-55 -20 -29 -42 Q-58 -19 -59 2Z', '#ed8f17');
  path(
    'M-47 31 Q-70 -26 -13 -55 Q37 -76 61 -27 L53 24 Q27 69 -27 51Z',
    gradient(-49, -14, 50, 0, '#542033', '#9b3817', '#f78917'),
  );
  path('M-47 31 Q-70 -26 -13 -55 Q37 -76 61 -27', null, '#ffe279', 3);
  for (let i = 0; i < 7; i++) {
    const y = -44 + ((t * 12 + i * 27) % 58);
    const x = -57 + 6 * sin(i * 8) + (y * y) / 89;
    oval(x, y, 1.2, 2.4, '#fff4bfbb', 0.24);
  }
}

function face(t, p) {
  const blink = [1.8, 4.8, 10.3, 12.81, 14.5, 16.4, 18.7, 22.1, 24.7, 26.12, 27.82, 29.6, 31.6].reduce(
    (open, when) => Math.min(open, ease(0.03, 0.115, Math.abs(t - when))),
    1,
  );
  const smile = p.smile;
  const curious = ease(10.5, 12.6, t) * (1 - ease(23.5, 26.3, t));
  const look = curious * (1 - ease(20, 23, t)) * 2.3;
  hood(t);
  oval(5, 0, 54, 56, hair);
  path(
    'M-27 -31 Q1 -53 44 -34 Q58 -25 57 -2 C62 30 44 48 19 50 Q-14 49 -26 23Z',
    gradient(0, -35, 27, 46, '#ad4835', '#e88a54', '#ffb46c'),
    '#70302a',
    1.2,
  );
  oval(-26, 12, 13, 16, '#df754b');
  path('M-32 13 Q-28 1 -20 13 Q-25 12 -25 18', null, '#a84437', 3);
  glow(-3, 22, 19, '#ed5537b9', 0.74);
  glow(52, 19, 12, '#f04d3ba5');
  for (const [x, y] of [
    [-4, 18],
    [2, 20],
    [7, 17],
    [51, 16],
    [54, 19],
  ])
    oval(x, y, 1.1, 1.1, '#af513a');
  eye(9, 4, 1, blink, look);
  eye(46, 2, 0.81, blink, look);
  push(0, -4 * curious);
  path('M-4 -13 Q5 -22 16 -17 M39 -16 Q46 -22 53 -16', null, '#58212a', 3.4);
  pop();
  path('M32 8 Q45 15 32 18', null, '#b65335', 2);
  oval(37, 12, 2.6, 1.5, '#ffd496');
  push(28, 30);
  if (curious > 0.75) oval(0, 0, 3.2, 3.8, '#803129');
  else {
    ctx.beginPath();
    ctx.moveTo(-10 - 4 * smile, -4 * smile);
    ctx.quadraticCurveTo(1, 5 + 3 * smile, 10 + 3 * smile, -2 - 2 * smile);
    ctx.quadraticCurveTo(2, 6 + 18 * smile, -10 - 4 * smile, -4 * smile);
    ctx.fillStyle = '#752239';
    ctx.fill();
    ctx.strokeStyle = '#802638';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    if (smile > 0.42) oval(1, 6 * smile, 5.6 * smile, 2.4 * smile, '#ff8264');
  }
  pop();
  path(
    'M-26 30 C-25 40 -4 39 -10 22 Q-6 34 -16 33 Q-28 30 -22 14 Q-7 -6 -7 -23 Q10 -13 20 -31 Q30 -16 43 -26 Q64 -12 63 -27 Q59 -47 26 -52 Q-13 -65 -33 -34 Q-45 -18 -26 30Z',
    hair,
  );
  path('M-35 -15 Q-31 -40 -6 -43 M-13 -28 Q-3 -37 9 -37 M24 -42 Q32 -31 43 -32', null, '#67322b', 3);
  push(-32, 14, 0.09 * sin(t * 5) + p.sway * 0.15);
  path(
    'M-8 -7 Q-27 3 -14 16 Q-38 29 -14 40 Q-31 51 -16 58 Q-22 51 -7 45 Q4 38 -8 30 Q-15 28 -11 22 Q-2 23 -1 11Z',
    hair,
  );
  path('M-14 18 Q-27 28 -16 34 M-8 36 Q-3 40 -14 44', null, '#874032', 2);
  pop();
}

export function maya(t, p) {
  leg(p, 0);
  leg(p, 1);
  const x = p.shoulderX,
    y = p.shoulderY;
  arm(x + 19, y, p.handX, p.handY, false);
  coat(p);
  const backHandX = x - 32 + 41 * p.sway - 13 * p.crouch;
  const backHandY = y + 104 - 14 * Math.abs(p.sway) - 20 * p.crouch;
  arm(x - 25, y, backHandX, backHandY, true);
  fingers(backHandX, backHandY, false);
  push(x + 6 + 19 * p.crouch, y - 54 + 4 * p.crouch, p.gaze + 0.025 * sin(t * 4) - 0.04 * p.sway);
  face(t, p);
  pop();
  lantern(t, p);
  fingers(p.handX, p.handY, true);
  glow(p.lampX - 13, p.lampY + 34, 121, '#ffc15535');
}

export function lightPool(t, p) {
  const x = p.lampX - 54 * sin(p.lampAngle);
  const shimmer = cos(13 * t) * 3;
  glow(x, 2, 163 + shimmer, '#ff9e3384', 0.25);
  glow(x, 0, 88 + shimmer, '#ffdc5d97', 0.16);
  for (let i = 0; i < 10; i++) {
    const y = i * 5 + 7;
    oval(x + 9 * sin(t * 4 + i * 4), y, 12 + 10 * cos(i * 7 + t * 3), 1.1, '#ffd47a8e');
  }
}
