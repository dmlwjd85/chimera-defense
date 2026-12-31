// Original pixel animation. Each stroke is rasterized in the sprite grid rather
// than sampled from a scaled vector. Run with node tools/combat-atlas.mjs.
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { CELL_W as W, CELL_H as H, CELLS, strips, FX_FILE } from '../src/rig/actionFrames.js';
const width = W * CELLS,
  height = H * strips.length;
const rgba = Buffer.alloc(height * (width * 4 + 1));
const palettes = {
  gold: '411739 9f2d43 e95625 ff9e28 ffe56f fffbd5',
  blue: '2d124c 4131a8 296bde 39cafa 92fbff f0ffff',
  rose: '310f34 75113e ee2355 ff5352 ffb365 fff0cb',
  ice: '241040 5630ad 8e45ff cf87fc 8eeaff fffaff',
  jade: '103441 146065 03ad8e 2befba acff93 ffffde',
  stone: '2d142d 572842 925449 cd8658 f0bc72 ffebbe',
};
const ramps = Object.fromEntries(
  Object.entries(palettes).map(([k, v]) => [k, v.split(' ').map((x) => parseInt(x + 'ff', 16))]),
);
const { sin, cos, PI, round, max, min } = Math;
const sat = (x) => max(0, min(1, x));
function frame(kind, row, i) {
  const t = i / (CELLS - 1),
    decay = 1 - t * 0.85,
    growth = 1 - (1 - t) ** 3;
  const ramp =
    ramps[
      {
        bite: 'ice',
        moon: 'ice',
        ward: 'blue',
        counter: 'blue',
        venom: 'rose',
        quake: 'rose',
        rush: 'blue',
        mend: 'jade',
        dust: 'stone',
      }[kind] || 'gold'
    ];
  function dot(x, y, v, r = ramp) {
    x = round(x) + W / 2;
    y = round(y) + H / 2;
    if (x >= 0 && x < W && y >= 0 && y < H)
      rgba.writeUInt32BE(r[v], (y + row * H) * (width * 4 + 1) + 1 + 4 * (x + W * i));
  }
  function pen(x, y, size, v, r) {
    const rad = round(size);
    for (let j = -rad; j <= rad; j++)
      for (let k = -rad; k <= rad; k++) if (j * j + k * k <= rad * rad + 0.4) dot(x + k, y + j, v, r);
  }
  function line(x, y, X, Y, v, size = 0, r) {
    const n = max(1, Math.ceil(Math.hypot(X - x, Y - y) * 1.25));
    for (let k = 0; k <= n; k++) pen(x + ((X - x) * k) / n, y + ((Y - y) * k) / n, size, v, r);
  }
  function gleam(x, y, r) {
    for (let d = -r; d <= r; d++) {
      dot(x + d, y, 4);
      dot(x, y + d, 4);
    }
    pen(x, y, r * 0.35, 5);
  }
  // Broad moving edge, dark spine, hot bevel and hairline core.
  function arc(fn, w, delay = 0) {
    const h = sat((t - delay + 0.11) * 3.6),
      l = sat((t - delay - 0.24) * 1.36);
    if (l >= h) return;
    for (let j = 0; j < 5; j++)
      for (let k = 0; k <= 85; k++) {
        const u = k / 85,
          p = l + (h - l) * u,
          [x, y] = fn(p);
        const radius = w * Math.pow(sin(PI * u), 0.77) * Math.sqrt(h - l);
        const ratio = [1.18, 1, 0.8, 0.58, 0.24][j];
        if (radius * ratio < 0.38 && j > 1) continue;
        pen(x, y + (2 - j) * radius * 0.28, radius * ratio, [0, 1, 2, 4, 5][j]);
      }
  }
  function sparks(n = 12, spread = 1) {
    for (let k = 0; k < n; k++) {
      const angle = 2.39996 * k + 0.35,
        r = (5 + growth * (20 + ((7 * k) % 18))) * spread;
      const x = cos(angle),
        y = sin(angle) * 0.76;
      const lift = 7 * t * t,
        f = ((k % 4) + 3) * decay;
      const X = r * x,
        Y = r * y + lift;
      line(X, Y, (r - f) * x, (r - f) * y + lift, 1, k % 2 ? 0 : 1);
      line(X, Y, (r - f * 0.7) * x, (r - f * 0.7) * y + lift, i < 6 ? 4 : 3);
      if (i < 6 && k % 4 === 0) gleam(X, Y, 1 + round(2 * decay));
    }
  }
  if (kind === 'dust') {
    for (let k = 0; k < 10; k++) {
      const x = 12 - growth * (k * 4 + 10),
        y = 3 - Math.sin(t * PI) * ((k % 4) * 3 + 2) - t * ((k % 3) * 5);
      const r = max(0, 6 * (1 - t) * (k % 3 === 1 ? 1 : 0.67));
      pen(x, y, r + 1, 1);
      pen(x, y - 1, r, 2);
      pen(x + 1, y - 1, r * 0.7, 3);
      line(x, y - r, x + r * 0.5, y - r, 4);
    }
    return;
  }
  if (kind === 'bolt') {
    const a = 0.85 + 0.15 * sin(t * 2 * PI);
    for (let k = 0; k < 4; k++) {
      const y = (k - 1.5) * 4;
      line(-32 - 7 * sin(k + i), y, 5, y / 2, 2, 1);
      line(-23 + 7 * cos(k + i), y, 9, y / 2, 4);
    }
    for (let k = 0; k < 5; k++) pen(5 + k, 0, (11 - 2 * k) * a, k + 1);
    gleam(10, 0, 6);
    return;
  }
  if (kind === 'mend') {
    for (let k = 0; k < 5; k++) {
      const u = (t + 0.18 * k) % 1,
        x = (k - 2) * 13,
        y = 23 - u * 50,
        r = round(2 + 3 * sin(PI * u));
      for (let j = 0; j < 2; j++) {
        line(x - r, y, x + r, y, 2 + 3 * j, 2 - j);
        line(x, y - r, x, y + r, 2 + 3 * j, 2 - j);
      }
    }
    for (let k = 0; k < 50; k++) {
      const a = (k * PI) / 25;
      dot(cos(a) * (34 - 9 * t), 22 - t * 17 + sin(a) * 6, 4);
    }
    return;
  }
  sparks(kind === 'counter' ? 20 : 11);
  if (kind === 'claw' || kind === 'venom') {
    for (let j = -1; j <= 1; j++)
      arc((u) => [-32 + u * 62 + j * 4, -29 + u * 48 + sin(PI * u) * 7 + j * 8], j === 0 ? 3.5 : 2.1, j * 0.041);
  } else if (kind === 'slash' || kind === 'moon') {
    arc((u) => [-37 + u * 71 + sin(PI * u) * 16, 24 - 55 * u + sin(PI * u) * 8], 5.5);
    arc((u) => [-22 + u * 61 + sin(PI * u) * 9, 26 - 38 * u + sin(PI * u) * 4], 1.4, 0.085);
  } else if (kind === 'bite') {
    const gap = 18 - 16 * sat(t * 5) + 7 * t;
    for (let side of [-1, 1]) {
      const Y = side * gap;
      for (let k = -2; k <= 2; k++) {
        const x = k * 9,
          y = Y + side * (7 - k * k * 0.8),
          h = (k === 0 ? 6 : Math.abs(k) === 1 ? 12 : 9) * decay;
        for (let d = 0; d < h; d++)
          line(x - 3 + (5 * d) / h, y - d * side, x + 4 - (2 * d) / h, y - d * side, d < h * 0.39 ? 2 : 5, 0);
      }
      arc((u) => [-29 + u * 58, Y + side * (3 + 7 * sin(PI * u))], 3);
    }
  } else if (kind === 'rush') {
    for (let k = -1; k <= 1; k++) arc((u) => [-43 + 80 * u, k * (16 - 12 * u)], k ? 2 : 5);
  } else if (kind === 'quake') {
    for (let d of [-1, 1]) {
      arc((u) => [d * 42 * u, 13 + 5 * sin(PI * u)], 2.4);
      for (let k = 0; k < 3; k++) {
        const x = d * (4 + k * 10 + growth * 6),
          r = (1 - 0.22 * k) * (10 + 31 * sin(PI * t ** 0.6));
        for (let j = 0; j < r; j++) {
          const w = (1 - j / r) * 6,
            y = 14 - j,
            X = x + j * (0.12 + k * 0.16) * d;
          line(X - w, y, X + w, y, j < r * 0.6 ? 1 : 2);
          line(X, y, X + w * 0.64, y, j < r * 0.55 ? 3 : 4);
        }
      }
    }
  } else if (kind === 'flare') {
    for (let k = 0; k < 6; k++) {
      const a = (k * PI) / 3 + growth * 1.3;
      arc((u) => [cos(a - 0.87 * u) * u * 30, sin(a - 0.87 * u) * u * 30], 3);
    }
  } else if (kind === 'ward' || kind === 'counter') {
    const q = kind === 'counter' ? 1.16 : 0.9;
    for (let k = 0; k < 6; k++) {
      const a = (k * PI) / 3,
        b = a + PI / 3,
        r = (19 + 8 * growth) * q;
      for (let w = 3; w >= 0; w--) line(r * sin(a), r * cos(a), r * sin(b), r * cos(b), 5 - w, w);
    }
    if (kind === 'ward') {
      for (let j = -1; j <= 1; j += 2) line(0, 10, j * 9, -4, 4, 1);
      gleam(0, -5, 6);
    } else for (const d of [-1, 1]) arc((u) => [u * 74 - 37, d * (u * 44 - 22)], 3.5);
  }
  if (i < 4) {
    for (let k = 0; k < 8; k++) {
      const a = 0.24 + (k * PI) / 4,
        r = (k % 2 ? 11 : 20) * (1 - i * 0.24);
      for (let d = 0; d < r; d++) pen(cos(a) * d, sin(a) * d, (1 - d / r) * 3, d < r * 0.7 ? 5 : 4);
    }
    gleam(0, 0, 6 - i);
  }
}
strips.forEach((k, row) => {
  for (let i = 0; i < CELLS; i++) frame(k, row, i);
});
function chunk(tag, bytes) {
  const b = Buffer.alloc(12 + bytes.length);
  b.writeUInt32BE(bytes.length);
  b.write(tag, 4);
  bytes.copy(b, 8);
  b.writeUInt32BE(crc32(b.subarray(4, -4)), 8 + bytes.length);
  return b;
}
const info = Buffer.alloc(13);
info.writeUInt32BE(width);
info.writeUInt32BE(height, 4);
info[8] = 8;
info[9] = 6;
const png = Buffer.concat([
  Buffer.from('89504e470d0a1a0a', 'hex'),
  chunk('IHDR', info),
  chunk('IDAT', deflateSync(rgba, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);
writeFileSync(new URL('../public/' + FX_FILE, import.meta.url), png);
console.log(width, height, png.length);
