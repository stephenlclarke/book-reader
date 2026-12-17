import { ctx, gradient, glow, line, path, oval, push, pop, ease, mix, sin, cos, rand, tau } from './paint.js';

export function rain(t, amount) {
  push();
  for (let layer = 0; layer < 3; layer++) {
    ctx.beginPath();
    const length = 7 + layer * 6;
    for (let i = 0; i < amount; i++) {
      const j = i + layer * 539;
      const x = ((rand(j) * 1400 + 1400 - t * (47 + 18 * layer) + 4200) % 1400) - 40;
      const y = ((rand(j + 347) * 810 + t * (310 + 135 * layer)) % 810) - 40;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 2 - layer, y + length);
    }
    ctx.strokeStyle = ['#ccdfff33', '#c4eaff40', '#bdefff2d'][layer];
    ctx.lineWidth = 0.9 + 0.35 * layer;
    ctx.stroke();
  }
  pop();
}

export function ripples(t, left, right, y, d, count) {
  for (let i = 0; i < count; i++) {
    const tick = t * (1.25 + rand(i) * 0.65) + rand(i + 34);
    const cycle = Math.floor(tick);
    const r = tick - cycle;
    const x = mix(left, right, rand(cycle * 84 + i * 8));
    const yy = y + d * rand(cycle * 533 + i * 13);
    ctx.beginPath();
    ctx.ellipse(x, yy, 3 + 19 * r, 0.8 + 4 * r, 0, 0, tau);
    ctx.strokeStyle = 'rgba(196,229,255,' + 0.43 * (1 - r) + ')';
    ctx.lineWidth = 1.3 - r * 0.7;
    ctx.stroke();
    if (r < 0.22) oval(x, yy - 8 * sin(r * 14), 1.9, 3 - r * 9, '#c1edff99');
  }
}

function leaf(x, y, tilt, size, color, detail) {
  push(x, y, tilt, size);
  path('M0 0 Q-3 -15 18 -24 Q21 -6 0 0Z', color);
  if (detail) {
    path('M0 0 Q-3 -15 18 -24 Q4 -10 0 0Z', '#90dbb349');
    line('#a2d8b47d', 0.7, 0, 0, 12, -15);
  }
  pop();
}

export function fern(x, y, size, t, tilt = 0, near = false) {
  push(x, y, tilt + sin(x + 2.6 * t) * 0.045, size);
  for (let branch = -2; branch <= 2; branch++) {
    const length = branch === 0 ? 1.05 : 0.94 - 0.1 * Math.abs(branch);
    push(0, 0, 0.52 * branch + sin(x * 5 + branch) * 0.13, length);
    const palette = near ? ['#071d2d', '#123849', '#0e4a50'] : ['#164648', '#226864', '#459070'];
    path('M0 0 Q-6 -43 7 -104', null, palette[2], 2);
    for (let i = 0; i < 8; i++) {
      const radius = 0.84 - i * 0.074;
      const color = palette[(i + branch + 6) % 3];
      const cx = -2 + i * i * 0.13;
      const cy = -19 - i * 10;
      leaf(cx, cy, 0.67 - i * 0.06, radius, color, true);
      push(cx, cy, 0, -1, 1);
      leaf(0, 0, 0.64 - i * 0.06, radius, color, true);
      pop();
    }
    pop();
  }
  pop();
}

export function foxglove(x, y, size, t) {
  push(x, y, 0.1 * sin(2 * t + x), size);
  path('M0 0 Q-2 -93 19 -151', null, '#528558', 3.7);
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1;
    push(3 + 0.22 * i * i, -62 - 12 * i, 0.56 * side, 1.1 - i * 0.085);
    path('M0 0 Q-9 2 -11 19 Q0 28 12 20 Q10 2 0 0Z', gradient(-8, 0, 10, 0, '#7b3858', '#dc5e91', '#ff96a9'));
    oval(0, 20, 9, 3, '#692f58');
    oval(0, 22, 3, 1.4, '#ffb586');
    pop();
  }
  pop();
}

export function tree(x, y, size, t, wind, near = false) {
  push(x, y, 0.034 * wind + 0.011 * sin(t * 2 + size), size);
  const trunk = near ? '#09182b' : '#0c2941';
  path(
    'M-117 18 Q-9 -34 -47 -324 L-81 -728 L51 -729 C45 -561 11 -441 24 -267 Q4 -22 124 9 L40 0 L14 -8 L-26 15 L-40 -2Z',
    gradient(-60, -40, 27, 0, trunk, near ? '#142138' : '#1f3953', trunk),
  );
  path(
    'M-46 -379 Q-60 -417 -177 -474 L-272 -564 L-143 -483 Q-64 -455 -16 -442 M-4 -266 Q33 -391 139 -447 L215 -536 L164 -450 Q77 -372 3 -178Z',
    trunk,
  );
  path(
    'M-83 -6 Q-7 -31 -26 -270 Q-18 -88 -9 -70 L8 -129 Q-17 -24 -83 -6 M27 -361 Q83 -409 146 -448 L60 -358 L28 -310Z',
    '#46717752',
  );
  path('M-8 -76 L-14 -152 L-11 -319 L2 -379 L-2 -130Z', '#0008195c');
  for (let i = 0; i < 23; i++) {
    const u = rand(i + 54);
    const xx = 350 * (u - 0.5);
    const yy = -475 - 77 * rand(i * 7);
    const a = 0.3 * sin(i + 3 * t) + wind * 0.3;
    oval(xx, yy, 68, 32, trunk, a);
    leaf(xx, yy + 23, a + 2.7, 2, i % 2 ? '#185052' : '#173c48', true);
  }
  pop();
}

function breeze(t) {
  return -0.85 * sin(1.45 * (t - 4.75)) * ease(4.55, 6.1, t);
}

const branchBase = [-36, 76];
const leafBase = [502, 54];
const branchAngle = (t) => 0.14 + 0.026 * breeze(t) + 0.005 * sin(2 * t);
const leafAngle = (t) => 0.012 * sin(2.6 * t) + 0.029 * breeze(t);

// A branch fills the lens as the focus passes from the rain to the treetops.
export function canopy(t) {
  const wind = breeze(t);
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1;
    push(side === 1 ? -46 : 1326, 755, side * (0.32 + 0.075 * i), 1.15 + rand(i) * 0.65);
    // Each tree already bends in the wind. Stagger the smaller motions of the crowns.
    tree(0, 0, 1, t * 0.52 + i * 0.25, wind, i < 2);
    pop();
  }
  push(...branchBase, branchAngle(t));
  path(
    'M-30 -59 Q216 8 495 47 L830 59 Q700 51 490 64 Q230 80 -30 48Z',
    gradient(0, -42, 0, 68, '#0d1e31', '#243952', '#304961'),
  );
  for (let i = 0; i < 11; i++) {
    const rotation = 2.61 + 0.3 * sin(i * 3) + 0.045 * sin(t * 2.2 + i) + wind * 0.08;
    leaf(70 + i * 68, 50 + 14 * sin(i), rotation, 4 + rand(i) * 2, ['#286b64', '#215467', '#418072'][i % 3], true);
  }
  push(...leafBase, leafAngle(t));
  path('M0 0 Q47 122 277 127 Q166 -52 0 0Z', gradient(0, 0, 180, 144, '#13394c', '#328174', '#77ab71'));
  path('M0 0 Q143 55 277 127 Q166 -52 0 0Z', '#90d28850');
  path(
    'M0 0 Q156 47 277 127 M57 19 L149 15 M104 38 L199 43 M71 26 L103 72 M142 53 L178 95',
    null,
    '#a2d294aa',
    2.3,
  );
  for (let i = 0; i < 12; i++) {
    const u = rand(i * 7);
    const x = 35 + 177 * u,
      y = x * 0.42 + 20 * rand(i) - 16;
    oval(x, y, 6, 4, '#154e6399');
    oval(x - 1, y - 2, 2.2, 1.5, '#dbfaff');
  }
  pop();
  pop();
  raindrop(t);
}

function raindrop(t) {
  const age = (t - 3.5) % 1.42;
  const fall = Math.max(0, age - 0.83);
  // Once detached, fall vertically from the tip's position at release.
  const branch = branchAngle(t - fall);
  const leaf = leafAngle(t - fall);
  push(...branchBase, branch);
  push(...leafBase, leaf);
  push(275, 126, -branch - leaf);
  push(0, 1370 * fall * fall, 0, Math.min(1, age * 2.5));
  path('M0 0 Q-23 30 -1 30 Q19 29 0 0Z', '#7fd2e5d4', '#bdeaff', 1.4);
  oval(-4, 19, 2.6, 4, '#fff');
  pop();
  pop();
  pop();
  pop();
}

export function road(t, travel) {
  for (let i = 0; i < 8; i++) {
    const x = 295 * i - 0.6 * travel + 13;
    if (x > -220 && x < 1500) tree(x, 474, 0.86 + 0.37 * rand(i + 7), t, sin(2.5 * t) * 0.62);
  }
  ctx.fillStyle = gradient(0, 445, 0, 746, '#153444', '#36445d', '#594654', '#11223a');
  ctx.fillRect(-5, 451, 1290, 280);
  for (let i = 0; i < 270; i++) {
    const x = ((rand(i) * 1520 + 4560 - travel) % 1520) - 110;
    const y = 457 + rand(i * 7) * 226;
    oval(
      x,
      y,
      3 + rand(i * 3) * 52,
      1 + rand(i * 13) * 5,
      ['#172a4380', '#a6a9bf36', '#8275814a', '#1521377a'][i % 4],
    );
  }
  // The plant's x sets its shape and wind phase. Pan the whole row to keep both stable.
  push(-travel, 0);
  for (let i = 0; i < 13; i++) {
    const x = i * 147 - 162;
    if (x - travel < -115 || x - travel > 1400) continue;
    if (i % 3 === 2) foxglove(x, 482, 0.82, t);
    fern(x, 489, 0.85 + rand(i) * 0.24, t);
  }
  pop();
  ripples(t, 0, 1280, 480, 173, 28);
}

export function framing(t, travel = 0) {
  const pan = 1.36 * travel;
  push(-pan, 0);
  for (let i = 0; i < 11; i++) {
    const x = i * 195 - 210;
    if (x - pan < -220 || x - pan > 1480) continue;
    fern(x, 786, 1.16 + 0.57 * rand(i), t, 0, true);
    if (i % 3 === 0) foxglove(x - 45, 772, 1.04, t);
  }
  pop();
}

export function nightAir(t) {
  for (let i = 0; i < 24; i++) {
    const x = rand(i * 9) * 1280 + 32 * cos(t + i * 5);
    const y = 360 + rand(i + 5) * 303 + 27 * sin(t * 1.1 + i);
    const s = 0.61 + 0.39 * sin(3 * t + i * 1.65);
    glow(x, y, 14 * s, '#ffcb426a');
    oval(x, y, 2 * s, 2 * s, '#fff29d');
  }
}
