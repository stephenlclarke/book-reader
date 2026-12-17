import { ctx, path, oval, line, gradient, push, pop, sin, cos, ease, rand } from './paint.js';
import { bridgeY, stoneX } from './motion.js';
import { fern, foxglove, ripples } from './woods.js';

function brook(t) {
  ctx.fillStyle = gradient(0, 389, 0, 740, '#9777a6', '#427499', '#164362', '#376981');
  ctx.fillRect(0, 396, 1280, 324);
  for (let i = 0; i < 240; i++) {
    const v = (i * 87 + t * (12 + 30 * rand(i))) % 368;
    const x = 486 + 540 * rand(i + 10) + 6 * sin(t * 2 + i);
    const y = 386 + v;
    const w = 6 + 16 * rand(i + 4) + 5 * cos(3 * t + i);
    const color = Math.abs(x - 784) < 65 && i % 2 ? '#ffc09080' : ['#9fe8ff78', '#5a84b6aa', '#09294892'][i % 3];
    oval(x, y, w, 0.9 + rand(i * 63) * 2, color, 0.07 * cos(i + t));
  }
  ripples(t, 550, 1024, 555, 162, 23);
  path(
    'M480 468 Q719 378 1086 476 L1073 603 Q789 547 479 608Z',
    gradient(0, 470, 0, 600, '#0a1834fa', '#08122f23'),
  );
}

function boards() {
  const rail = gradient(0, 285, 0, 485, '#955e49', '#51323d', '#282638');
  path('M507 391 Q786 275 1073 391', null, '#2a2133', 19);
  for (const y of [0, -63]) {
    push(0, y * 0.78);
    path('M506 443 Q777 332 1071 443', null, '#442d38', 13);
    path('M506 439 Q777 328 1071 439', null, '#b48265', 2);
    pop();
  }
  for (let i = 0; i <= 6; i++) {
    const x = 516 + (i * 544) / 6,
      y = bridgeY(x) - 8;
    push(x, y, (i - 3) * 0.016);
    path(
      'M-11 0 L-13 -119 L-6 -124 L13 -120 L10 0Z',
      gradient(-12, 0, 8, 0, '#372537', '#845042', '#442e39'),
      '#29223a',
      2,
    );
    path('M-13 -119 L-7 -125 L13 -120 L7 -115Z', '#d29369');
    line('#c28c62', 1.3, 4, -115, 0, -52, 3, -18);
    oval(0, -102, 4, 4, '#332439');
    oval(-1, -103, 2, 1.4, '#d7b181');
    pop();
  }
  path('M491 508 Q786 365 1085 508 L1085 620 L1043 620 Q813 390 548 621 L494 626Z', rail, '#1c2035', 3);
  path('M525 613 Q793 338 1069 619', null, '#241e32', 15);
  path('M527 604 Q793 332 1069 611', null, '#a86c4c', 3.2);
  for (let i = 0; i < 22; i++) {
    const x = 516 + (i * 544) / 22,
      y = bridgeY(x);
    push(x, y, Math.atan2(bridgeY(x + 2) - y, 2));
    path('M-2 0 L0 -17 L26 -17 L27 0Z', i % 2 ? '#b37853' : '#925941');
    path('M-2 0 L27 0 L26 13 L-2 12Z', i % 3 === 1 ? '#492c35' : '#633e3a', '#332335', 1);
    line('#f3b47c', 1.8, 0, 0, 23, 0);
    line('#633933', 1.6, 7, -11, 6, -4);
    pop();
  }
  path('M518 527 Q786 417 1059 527', null, '#392237', 7);
}

function bank(t) {
  path(
    'M-450 433 Q-11 408 356 439 L519 473 Q543 531 613 564 Q685 590 733 626 Q587 662 436 741 H-450Z',
    gradient(0, 440, 0, 697, '#244451', '#4b4557', '#233a4b', '#162838'),
  );
  path(
    'M-300 450 Q159 472 502 473 Q549 548 641 584 L381 548 L-304 612Z',
    gradient(0, 440, 0, 553, '#484053', '#67505b', '#38415b'),
  );
  path(
    'M1043 476 Q1103 415 1589 424 L1516 762 L944 746 Q902 590 1043 476Z',
    gradient(0, 468, 0, 698, '#254955', '#172c3d', '#111f36'),
  );
  for (let i = 0; i < 120; i++) {
    const x = rand(i * 3) * 500,
      y = 468 + rand(i * 11) * 89;
    oval(x, y, 4 + 14 * rand(i * 7), 0.7 + rand(i * 2) * 2.5, i % 2 ? '#89747773' : '#1924405e');
  }
  for (let i = 0; i < 6; i++) {
    fern(92 * i - 43, 455, 0.66 + rand(i) * 0.34, t, 0, true);
    if (i % 2 === 1) foxglove(83 * i - 65, 449, 0.87, t);
  }
  for (let i = 0; i < 6; i++) {
    frond(1120 + i * 49, 490, 0.84 + 0.18 * rand(i), i % 2 ? 0.32 : -0.56, t, 0);
  }
  ripples(t, 20, 410, 478, 65, 9);
  push(stoneX, 500);
  path(
    'M-58 0 L-47 -22 Q-20 -30 38 -25 L57 -8 L48 3 L-33 6Z',
    gradient(0, -25, 0, 4, '#847481', '#475069', '#24273b'),
    '#172837',
    2,
  );
  path('M-48 -21 L-27 -28 L29 -27 L41 -23 L19 -18 L-32 -17Z', '#ab9290');
  line('#ffca76', 1.6, -36, -23, 4, -25, 30, -24);
  pop();
}

function rocks(t) {
  for (let i = 0; i < 15; i++) {
    const x = i < 8 ? 408 + i * 39 : 971 + (i - 8) * 27;
    const y = (i < 8 ? 752 - i * 14 : 634 + i * 2) + sin(i * 14) * 13;
    const w = 17 + 26 * rand(i * 3);
    oval(x, y, w * 1.27, w * 0.18, '#a2dfff91');
    oval(x, y - 0.3 * w, w, 0.52 * w, gradient(x, y - w, x, y, '#788d93', '#323f55', '#0c2739'));
    oval(x - 3, y - 0.68 * w, w * 0.63, 3.2, '#83a6a5');
    oval(x + 3, y + 0.27 * w + cos(3 * t + i) * 2, w * 0.66, 1.8, '#a7e5edb0');
  }
}

export function crossing(t) {
  brook(t);
  boards();
  bank(t);
  rocks(t);
}

// Pairs of tapered leaflets grow from a curved central stem.
function frond(x, y, size, tilt, t, shade, bend = 0) {
  const [dark, light, stem] = [
    ['#103144', '#195150', '#427866'],
    ['#104543', '#277457', '#80ae62'],
    ['#185846', '#459968', '#afcf71'],
  ][shade];
  const side = Math.sign(tilt);
  push(x, y, tilt + bend + 0.022 * sin(t * 2 + x), size * side, size);
  path('M0 0 Q-12 -142 58 -213', null, stem, 2.8);
  for (let i = 0; i < 16; i++) {
    const u = 0.13 + i * 0.055;
    const width = (0.69 + 0.5 * sin(u * Math.PI)) * (1 - u ** 4);
    const angle = Math.atan2(164 * u - 24, 284 - 142 * u);
    push(82 * u * u - 24 * u, 71 * u * u - 284 * u, angle);
    for (const sign of [-1, 1]) {
      push(0, sign * 1.5, -sign * u * 0.27, sign * width, 1 - 0.42 * u);
      path(
        'M0 0 Q5 -11 13 -11 L11 -9 Q20 -17 24 -15 L21 -13 L36 -19 Q31 -9 24 -7 L26 -6 Q18 -2 13 -3 L15 -1 Q6 3 0 0Z',
        sign > 0 ? light : dark,
      );
      line(stem, 0.75, 0, 0, 15, -7, 29, -15);
      pop();
    }
    pop();
  }
  path('M53 -207 Q52 -218 70 -226 Q64 -211 53 -207Z', light);
  pop();
}

export function bridgeFerns(t) {
  fern(493, 617, 0.51, t, 0.19);
  for (let i = 0; i < 3; i++) {
    const hit = 24.14 + i * 0.17;
    const shift = ease(hit, hit + 0.34, t) - ease(hit + 0.34, hit + 1, t);
    const x = 1134 + i * 91;
    const base = 576 + 16 * sin(4 * i);
    const size = 0.81 + i * 0.16;
    oval(x, base, 61, 8, '#071e32aa');
    frond(x, base, size, -0.14 - 0.16 * sin(i * 4), t, 1, 0.12 * shift);
    frond(x, base, size * 0.86, 0.33 + 0.08 * i, t, 1, 0.1 * shift);
    frond(x, base, size * 0.74, -0.67, t, 2, 0.09 * shift);
    frond(x, base, size * 0.62, 0.11, t, 2, 0.08 * shift);
    frond(x - 29, base + 13, 0.54, -0.09 - 0.21 * i, t, 1, 0.06 * shift);
    frond(x + 22, base + 22, 0.47, 0.73, t, 0);
    frond(x + 8, base + 24, 0.42, -0.94, t, 0);
  }
}
