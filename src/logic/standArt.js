// 영물 받침대 그림(2026-12-24 꾸미기 방): 도트 한 장을 코드로 그린다. 빛은 영물 스킨과 같은 왼쪽 위, 색 띠도 스킨과 같은 것.
// 순수 코드: 화면(standStage.js)과 시험·미리 보기가 함께 쓴다. standArt(이름) → { w, h, data, top, foot }  (top = 영물 발이 닿는 줄)
import { RAMP } from './skins.js';
import { rampTable, TONES, toLab, toRgb, rgbOf, hash, noise, fbm, cells, lin, gam } from './skinPaint.js';

const W = 132, H = 74, CX = 66, OUT = rgbOf('#291a1f');
const T = {}, table = (name) => (T[name] ??= rampTable(Array.isArray(name) ? name : RAMP[name]));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

class Board {
  constructor() { this.px = new Float32Array(W * H * 4); this.glow = new Float32Array(W * H * 3); }
  /** 점 하나: 색 띠 이름 · 밝기 0~1 · 빛 번짐 */
  dot(x, y, ramp, t, glow = 0) {
    x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return;
    const c = toRgb(table(ramp)[Math.round(clamp(t) * (TONES - 1))]); this.rgb(x, y, c, glow);
  }
  rgb(x, y, c, glow = 0) {
    x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = y * W + x; for (let k = 0; k < 3; k++) { this.px[i * 4 + k] = c[k]; this.glow[i * 3 + k] = glow ? lin(c[k]) * glow : 0; } this.px[i * 4 + 3] = 255;
  }
  line(x, y) { this.rgb(x, y, OUT); }
  has(x, y) { return x >= 0 && y >= 0 && x < W && y < H && this.px[(y * W + x) * 4 + 3] > 0; }
  /** 글자 그림 찍기. pal = { 글자: [색 띠, 밝기, 빛] } */
  art(rows, x, y, pal, flip = false) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const p = pal[r[flip ? r.length - 1 - i : i]]; if (p === 'line') this.line(x + i, y + j); else if (p) this.dot(x + i, y + j, ...p); } }); }
  finish(top, foot) {
    const out = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, o = i * 4; let a = this.px[o + 3];
      let r = this.px[o], g = this.px[o + 1], b = this.px[o + 2];
      if (!a && (this.has(x - 1, y) || this.has(x + 1, y) || this.has(x, y - 1) || this.has(x, y + 1))) { [r, g, b] = OUT; a = 255; }   // 바깥 외곽선 한 점
      if (a) {
        let R = 0, G = 0, B = 0;
        for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const X = x + dx, Y = y + dy, d2 = dx * dx + dy * dy; if (d2 > 17 || X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = (Y * W + X) * 3, k = 0.13 / (1 + d2 * 0.45); R += this.glow[j] * k; G += this.glow[j + 1] * k; B += this.glow[j + 2] * k; }
        if (R + G + B > 0.004) { r = gam(lin(r) + R); g = gam(lin(g) + G); b = gam(lin(b) + B); }
      }
      out[o] = r; out[o + 1] = g; out[o + 2] = b; out[o + 3] = a;
    }
    return { w: W, h: H, data: out, top, foot };
  }
}

/** 둥근 단 하나. side(u, v, light, a) · face(nx, ny, light) → [색 띠, 밝기, 빛] */
function drum(b, y0, rx, ry, h, side, face) {
  for (let x = Math.ceil(CX - rx); x <= CX + rx; x++) {
    const n = (x - CX) / rx, e = Math.sqrt(Math.max(0, 1 - n * n)) * ry, a = Math.asin(clamp(n, -1, 1)), light = clamp(0.5 + 0.5 * Math.cos(a + 0.7) - 0.22 * Math.max(0, n));
    const yb = Math.round(y0 + e), yt = Math.round(y0 - e);
    for (let y = yb; y <= yb + h; y++) { const v = y - yb; if (v === h) { b.line(x, y); continue; } b.dot(x, y, ...side(a * rx, v, light - (v > h - 3 ? 0.12 : 0) + (v === 0 ? 0.22 : 0), a)); }
    for (let y = yt; y <= yb; y++) { const ny = (y - y0) / ry, l = clamp(0.62 - n * 0.16 - ny * 0.12); b.dot(x, y, ...face(n, ny, l)); }
  }
}
const ring = (n, m) => Math.hypot(n, m);
const PETAL = ['.ab', 'abb', 'ab.'], PAL_PETAL = { a: ['sakura', 0.95], b: ['sakura', 0.68] };
const scatter = (b, art, pal, n, seed, rx, ry, y0) => { for (let i = 0; i < n; i++) { const a = hash(i, seed) * 6.283, r = Math.sqrt(hash(i, seed + 9)) * 0.92; b.art(art, Math.round(CX + Math.cos(a) * rx * r) - 1, Math.round(y0 + Math.sin(a) * ry * r) - 1, pal, i % 2 === 0); } };
/** 한 점짜리 풀·고드름 따위 */
const blade = (b, x, y, len, lean, ramp) => { for (let i = 0; i < len; i++) b.dot(x + (lean * i * i) / (len * 2.2), y - i, ramp, 0.35 + 0.6 * i / len); };

const DRAW = {
  stump(b) {
    const bark = (u, v, l) => { const r = Math.sin(u * 0.75 + noise(u * 0.2, v * 0.12) * 5), moss = noise(u * 0.13 + 4, 2) * 13 - v * 0.9 + noise(u * 0.5, v * 0.5) * 4; if (moss > 6.4) return ['moss', l * 0.55 + 0.3 + (noise(u * 0.8, v * 0.8) - 0.5) * 0.5]; return ['chestnut', l * 0.62 + r * 0.13 + (r < -0.82 ? -0.2 : 0) + 0.08]; };
    drum(b, 52, 55, 12, 7, (u, v, l) => bark(u * 1.1, v + 14, l - 0.08), (n, m, l) => ['chestnut', l * 0.5]);
    drum(b, 34, 47, 13, 23, bark, (n, m, l) => { const q = ring(n, m) + (noise(n * 4, m * 4) - 0.5) * 0.08; if (q > 0.93) return ['chestnut', l * 0.7]; if (noise(n * 5 + 3, m * 5) > 0.66 && q > 0.55) return ['moss', l * 0.8 + (hash(Math.round(n * 47), Math.round(m * 13)) - 0.5) * 0.25]; return ['sand', l * 0.75 + (Math.sin(q * 34) > 0.35 ? -0.17 : 0.02) + (q < 0.08 ? -0.2 : 0)]; });
    const M = { r: ['crimson', 0.72], R: ['crimson', 0.5], h: ['crimson', 0.95], w: ['cream', 0.95], s: ['cream', 0.72], S: ['cream', 0.5], o: 'line' };
    b.art(['...ooooo...', '..ohrrwRo..', '.ohwrrrrRo.', '.orrrwrrRo.', '.oooooooo..', '...owsSo...', '...owsSo...', '...oooo....'], 10, 50, M); b.art(['..oooo.', '.ohrwRo', '.orrrRo', '..osSo.', '..oooo.'], 21, 57, M, true);
    b.art(['..oooo..', '.ohrwRo.', 'orwrrrRo', '.ooooooo', '..owso..', '..owso..', '..oooo..'], 108, 54, M);
    for (const [x, k] of [[36, 1], [39, -1], [97, 1], [101, 1], [94, -1], [68, 1], [71, -1]]) blade(b, x, 71, 7 + (x % 4), k * 1.4, 'moss');
  },
  stone(b) {
    const brick = (bw, bh) => (u, v, l) => { const row = Math.floor(v / bh), x = ((u + (row & 1) * bw / 2) % bw + bw) % bw, y = v - row * bh; if (moss(u, v)) return ['moss', l * 0.6 + 0.2 + (noise(u, v) - 0.5) * 0.4]; const e = x < 1 || y < 1 ? -0.3 : x < 2 || y < 2 ? 0.14 : 0; return ['paper', l * 0.52 + 0.08 + e + (hash(Math.floor((u + (row & 1) * bw / 2) / bw), row) - 0.5) * 0.14 + (noise(u * 0.5, v * 0.5) - 0.5) * 0.16]; };
    const moss = (u, v) => noise(u * 0.12 + 7, 1) * 10 - v + noise(u * 0.6, v * 0.6) * 3 > 6;
    const slab = (n, m, l) => { const q = ring(n, m); if (Math.abs(q - 0.82) < 0.035 || Math.abs(q - 0.5) < 0.03) return ['paper', l * 0.36]; const an = Math.atan2(m, n); if (q > 0.5 && q < 0.82 && Math.abs(Math.sin(an * 6)) < 0.13) return ['paper', l * 0.36]; if (noise(n * 6, m * 6 + 5) > 0.7) return ['moss', l * 0.75]; return ['paper', l * 0.78 + (noise(n * 16, m * 9) - 0.5) * 0.18]; };
    drum(b, 56, 60, 11, 6, brick(15, 6), slab); drum(b, 46, 52, 11, 9, brick(13, 5), slab); drum(b, 32, 43, 12, 13, brick(12, 6), slab);
    const J = { a: ['jade', 0.95, 0.6], b: ['jade', 0.7, 0.5], c: ['jade', 0.45, 0.3], o: 'line' };
    for (const x of [28, 60, 92]) b.art(['..ooo..', '.oabbo.', 'oabbbco', 'oabbcco', '.obcco.', '..ooo..'], x + 2, x === 60 ? 50 : 47, J);
    for (const [x, k] of [[8, 1], [11, -1], [120, 1], [123, 1]]) blade(b, x, 71, 8, k * 1.6, 'moss');
  },
  blossom(b) {
    const plank = (ramp) => (u, v, l) => [ramp, l * 0.62 + 0.08 + (((u % 11) + 11) % 11 < 1 ? -0.24 : 0) + (noise(u * 0.2, v * 0.9) - 0.5) * 0.16];
    drum(b, 56, 60, 11, 6, (u, v, l) => (v < 2 ? ['gold', l * 0.9] : plank('crimson')(u, v, l)), (n, m, l) => ['crimson', l * 0.7]);
    drum(b, 38, 50, 13, 15, (u, v, l) => { if (v < 2 || v > 12) return ['gold', l * 0.8 + (Math.sin(u * 0.5) > 0.6 ? 0.2 : 0)]; const x = ((u % 18) + 18) % 18 - 9, d = Math.hypot(x, (v - 7) * 1.1), an = Math.atan2(v - 7, x); if (d < 1.4) return ['gold', 0.95]; if (d < 4.4 * (0.72 + 0.28 * Math.abs(Math.cos(an * 2.5)))) return ['sakura', l * 0.4 + 0.5]; return plank('crimson')(u, v, l); },
      (n, m, l) => { const q = ring(n, m); if (q > 0.94) return ['gold', l]; const x = n * 50, y = m * 13; return ['chestnut', l * 0.82 + 0.1 + (((y * 1.0 + 40) % 4.4) < 0.9 ? -0.2 : 0) + (noise(x * 0.12, y * 1.4) - 0.5) * 0.18]; });
    scatter(b, PETAL, PAL_PETAL, 26, 3, 46, 11, 38); scatter(b, PETAL, PAL_PETAL, 12, 5, 58, 9, 60);
    const F = { p: ['sakura', 0.8], q: ['sakura', 0.98], r: ['sakura', 0.55], y: ['gold', 0.85, 0.3], k: ['chestnut', 0.35], o: 'line' }, big = ['..qq.qq..', '.qppqppq.', '.qpprppq.', '..prypr..', '.qpyyypq.', 'qpprypprq', 'qppr.rppq', '.qq...qq.'];
    for (const [x, y] of [[4, 44], [12, 52], [2, 55], [116, 45], [109, 53], [121, 55]]) b.art(big, x, y, F, x > 60);
  },
  lotus(b) {
    const petal = (cx, cy, len, wid, ang, ramp, k = 0) => { const s = Math.sin(ang), c = Math.cos(ang); for (let y = -len; y <= len; y++) for (let x = -len; x <= len; x++) { const u = x * c + y * s, v = -x * s + y * c, t = u / len; if (t < 0 || t > 1) continue; const w = wid * Math.sin(Math.PI * Math.pow(t, 0.75)) * (1 - t * 0.12); if (Math.abs(v) > w) continue; const e = Math.abs(v) > w - 1.05; if (e) b.line(cx + x, cy + y); else b.dot(cx + x, cy + y, ramp, 0.42 + t * 0.55 - v / wid * 0.16 + (Math.abs(v) < 0.6 ? -0.07 : Math.abs(((v % 3) + 3) % 3) < 0.5 ? -0.04 : 0) + k); } };
    for (let x = 4; x < W - 4; x++) for (let y = 54; y < 73; y++) { const n = (x - CX) / 61, m = (y - 63) / 9, q = ring(n, m); if (q > 1) continue; const an = Math.atan2(m, n), v = Math.abs(Math.sin(an * 7)); b.dot(x, y, 'moss', 0.62 - n * 0.14 - (v < 0.12 ? 0.2 : 0) - (q > 0.93 ? 0.25 : 0) + (noise(x * 0.3, y * 0.5) - 0.5) * 0.18); }   // 연잎
    for (const a of [-2.9, -2.45, -2.0, -1.57, -1.14, -0.69, -0.24]) petal(CX + Math.cos(a) * 24, 44 + Math.sin(a) * 6, 27, 9, a * 0.94 + (a > -1.57 ? -0.05 : -0.13), 'sakura', -0.12);
    for (let x = CX - 40; x <= CX + 40; x++) for (let y = 28; y <= 52; y++) { const n = (x - CX) / 38, m = (y - 40) / 11, q = ring(n, m); if (q > 1) continue; const seed = cells(x / 7, y / 3.4)[0] < 0.3 && q < 0.8; b.dot(x, y, 'lime', 0.66 - n * 0.13 - m * 0.1 - (q > 0.9 ? 0.25 : 0) + (seed ? -0.28 : 0)); if (q > 0.84 && (x + y) % 2 === 0) b.dot(x, y, 'gold', 0.9, 0.25); }
    for (const [a, k] of [[Math.PI + 0.12, -0.05], [-0.12, -0.05], [Math.PI - 0.42, 0], [0.42, 0], [2.3, 0.04], [0.84, 0.04], [1.9, 0.08], [1.24, 0.08], [1.57, 0.12]]) petal(CX + Math.cos(a) * 25, 47 + Math.sin(a) * 3, 30 - Math.abs(Math.sin(a)) * 9, 11, a, 'sakura', k);
  },
  ice(b) {
    const facet = (u, v, l) => { const [, g, id] = cells(u / 9 + 3, v / 11), e = g < 0.07; return ['ice', l * 0.42 + 0.22 + (e ? 0.34 : (id - 0.5) * 0.36) + (noise(u * 0.08, v * 0.05) - 0.5) * 0.2, e ? 0.3 : 0.06]; };
    for (let i = 0; i < 11; i++) { const x = 10 + i * 11.2, h = 9 + hash(i, 4) * 13, w = 3.4 + hash(i, 8) * 2.4; for (let y = 0; y < h; y++) for (let d = -w; d <= w; d++) { const k = 1 - y / h; if (Math.abs(d) > w * k) continue; b.dot(x + d + (i - 5) * y * 0.05, 70 - y, 'ice', 0.45 + (d < 0 ? 0.28 : -0.12) + y / h * 0.25, 0.08); } }
    drum(b, 54, 55, 11, 8, facet, (n, m, l) => ['frost', l * 0.8]);
    drum(b, 36, 47, 13, 17, facet, (n, m, l) => { const q = ring(n, m), [, g, id] = cells(n * 4.4, m * 2.6); if (q > 0.86 + noise(n * 7, m * 7) * 0.1) return ['snow', 0.98]; return ['ice', l * 0.6 + 0.28 + (g < 0.06 ? 0.3 : (id - 0.5) * 0.2), g < 0.06 ? 0.25 : 0]; });
    for (let x = CX - 46; x <= CX + 46; x++) { const n = (x - CX) / 47, e = Math.sqrt(1 - n * n) * 13, d = 2 + noise(x * 0.22, 3) * 7; for (let y = 0; y < d; y++) b.dot(x, 36 + e + y, 'snow', 0.98 - y / d * 0.32 - Math.max(0, n) * 0.12); }
    const S = { a: ['snow', 1, 0.7], b: ['ice', 0.9, 0.5] }; for (const [x, y] of [[20, 47], [107, 44], [64, 59], [88, 61]]) b.art(['..a..', '.bab.', 'aabaa', '.bab.', '..a..'], x, y, S);
  },
  lava(b) {
    const HOT = ['#ff5a14', '#ff9a2a', '#ffd25e', '#fff3b0'], rock = ['#140d10', '#2a1c1e', '#463230', '#6d524b', '#9a7a6c'];
    const crag = (u, v, l) => { const [, g, id] = cells(u / 11 + noise(u * 0.2, v * 0.2) * 0.6, v / 9 + 2); const hot = noise(u * 0.07 + 8, v * 0.09); return g < 0.09 && hot > 0.42 ? [HOT, clamp(0.85 - g * 8 + (hot - 0.5) * 0.8), 0.32] : g < 0.09 ? [rock, 0.06] : [rock, l * 0.7 + 0.06 + (id - 0.5) * 0.34 + (g < 0.17 ? 0.12 : 0) + (noise(u * 0.7, v * 0.7) - 0.5) * 0.14]; };
    drum(b, 56, 60, 11, 6, crag, (n, m, l) => crag(n * 60, m * 22, l)); drum(b, 45, 53, 12, 9, crag, (n, m, l) => crag(n * 53 + 20, m * 22, l));
    drum(b, 32, 43, 12, 13, crag, (n, m, l) => { const q = ring(n, m) + (noise(n * 5, m * 5) - 0.5) * 0.1; if (q > 0.72 && q < 0.86) return [HOT, 0.35 + noise(n * 9, m * 9) * 0.6, 0.4]; return crag(n * 43 + 9, m * 26, l + 0.08); });
    for (const [x, y, r] of [[8, 64, 8], [124, 64, 8], [20, 68, 5], [112, 68, 5]]) for (let dy = -r; dy <= r * 0.6; dy++) for (let dx = -r; dx <= r; dx++) { const k = Math.abs(dx) * 0.9 + Math.abs(dy) * 0.75; if (k > r) continue; b.dot(x + dx, y + dy, rock, 0.55 - dx / r * 0.22 - dy / r * 0.3 + (hash(x + dx, y + dy) - 0.5) * 0.1); }
  },
  cloud(b) {
    const puff = (cx, cy, r, k = 0) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y * 1.1), Y = cy + y; if (d > r || Y > 71) continue; const l = 0.7 - x / r * 0.2 - y / r * 0.42 + k - Math.max(0, Y - 54) * 0.017 + (noise((cx + x) * 0.3, Y * 0.4) - 0.5) * 0.1; if (d > r - 1 && y < r * 0.2) { b.dot(cx + x, Y, 'coral', 0.72); continue; } b.dot(cx + x, Y, l > 0.62 ? 'cream' : l > 0.4 ? 'coral' : 'sakura', l > 0.62 ? 0.74 + (l - 0.62) * 0.6 : l > 0.4 ? 0.82 + (l - 0.4) * 0.7 : 0.42 + l * 0.5); } };
    for (const [x, y, r] of [[30, 46, 13], [102, 45, 13], [16, 57, 13], [116, 56, 14]]) puff(x, y, r, -0.04);
    for (let x = CX - 42; x <= CX + 42; x++) for (let y = 28; y <= 60; y++) { const n = (x - CX) / 42, m = (y - 40) / (y > 40 ? 20 : 11), q = ring(n, m); if (q > 1) continue; b.dot(x, y, 'cream', 0.97 - q * 0.1 - n * 0.07 + (noise(x * 0.13, y * 0.5) - 0.5) * 0.2, 0.03); if (q > 0.95) b.dot(x, y, 'coral', 0.82); }
    for (const [x, y, r] of [[36, 57, 12], [97, 57, 12], [56, 58, 13], [78, 59, 13], [22, 66, 12], [111, 66, 12], [44, 69, 11], [68, 71, 13], [91, 70, 11]]) puff(x, y, r);
    const S = { a: ['sun', 1, 0.9], b: ['sun', 0.75, 0.6] }; for (const [x, y] of [[4, 36], [122, 33], [30, 60], [100, 62]]) b.art(['..a..', '..a..', 'aabaa', '..a..', '..a..'], x, y, S);
  },
  star(b) {
    const sky = (u, v, l) => { const f = fbm(u * 0.07 + 2, v * 0.09), s = hash(Math.round(u) + 5, Math.round(v) + 3); if (s > 0.972) return ['snow', 1, 0.7]; return [f > 0.52 ? 'violet' : 'night', l * 0.5 + 0.12 + (f - 0.4) * 0.9]; };
    const gold = (l, u) => ['gold', l * 0.8 + 0.12 + (Math.sin(u * 0.7) > 0.7 ? 0.2 : 0)];
    drum(b, 56, 60, 11, 6, (u, v, l) => (v < 2 || v > 3 ? gold(l, u) : sky(u, v, l)), (n, m, l) => sky(n * 60, m * 30, l));
    drum(b, 38, 50, 13, 15, (u, v, l) => { if (v < 2 || v > 12) return gold(l, u); const x = ((u % 20) + 20) % 20 - 10, y = v - 7, k = Math.min(Math.abs(x) + Math.abs(y) * 3, Math.abs(x) * 3 + Math.abs(y)); if (k < 5) return ['sun', 1 - k * 0.07, 0.8]; return sky(u, v + 20, l); },
      (n, m, l) => { const q = ring(n, m), an = Math.atan2(m, n); if (q > 0.93 || Math.abs(q - 0.7) < 0.025) return gold(l + 0.1, n * 50); if (q > 0.7 && Math.abs(Math.sin(an * 8)) < 0.12) return gold(l, n * 50); const st = Math.min(Math.abs(n * 50) + Math.abs(m * 50) * 0.24, Math.abs(n * 50) * 0.24 + Math.abs(m * 50)); if (st < 7.4) return ['sun', 1 - st * 0.05, 0.6]; return sky(n * 70 + 30, m * 40, l + 0.12); });
    const S = { a: ['snow', 1, 1], b: ['ice', 0.85, 0.7] }; for (const [x, y] of [[6, 38], [122, 34], [1, 58], [125, 56]]) b.art(['...a...', '...a...', '..bab..', 'aaaaaaa', '..bab..', '...a...', '...a...'], x - 1, y, S);
  },
  throne(b) {
    const gold = (u, v, l) => { const w = Math.sin(u * 0.16 + v * 0.3 + noise(u * 0.08, v * 0.1) * 3); return ['gold', l * 0.78 + 0.02 + w * 0.12 + (w > 0.9 && l > 0.5 ? 0.25 : 0)]; };
    const band = (h) => (u, v, l) => { if (v === 0 || v === h - 2) return ['gold', l * 0.9 + 0.15]; if (v === 1 || v === h - 3) return ['bronze', l * 0.4]; const x = ((u % 14) + 14) % 14 - 7, y = v - (h - 1) / 2, k = Math.abs(x) + Math.abs(y) * 1.15; if (k < 3.1) return [x + y < 0 ? 'crimson' : 'blood', 0.85 - k * 0.1, 0.25]; if (k < 4.3) return ['gold', 0.95]; return gold(u, v, l); };
    drum(b, 57, 61, 10, 6, band(6), (n, m, l) => gold(n * 60, m * 20, l)); drum(b, 47, 53, 11, 8, band(8), (n, m, l) => gold(n * 53, m * 20, l));
    drum(b, 33, 44, 12, 12, band(12), (n, m, l) => { const q = ring(n, m); if (q > 0.9) return ['gold', l + 0.15]; if (q > 0.84) return ['bronze', 0.3]; const x = n * 44, y = m * 24; return ['crimson', l * 0.72 + ((Math.abs(((x + y) % 8 + 8) % 8 - 4) < 0.7 || Math.abs(((x - y) % 8 + 8) % 8 - 4) < 0.7) ? 0.16 : 0) + (noise(x, y) - 0.5) * 0.08]; });
    for (let y = 44; y < 73; y++) { const w = 13 + (y - 44) * 0.24, st = y < 58 ? 0.1 : y < 67 ? 0.02 : -0.06; for (let x = -w; x <= w; x++) { const e = Math.abs(x) > w - 2; b.dot(CX + x, y, e ? 'gold' : 'crimson', e ? 0.85 : 0.6 + st - x / w * 0.12 + ([57, 58, 66, 67].includes(y) ? -0.24 : 0) + (noise(x * 0.8, y * 0.8) - 0.5) * 0.1); } }
    const G = { a: ['ice', 1, 0.9], b: ['ice', 0.7, 0.7], c: ['ice', 0.4, 0.4], g: ['gold', 0.92], h: ['gold', 0.55], o: 'line' }, orb = ['..ooo..', '.oabbo.', 'oaabbco', 'oabbbco', '.obbco.', '.oghho.', 'ogggghh', 'ohhhhho'];
    b.art(orb, 5, 45, G); b.art(orb, 120, 45, G);
  },
};
const TOPS = { stump: 36, stone: 34, blossom: 40, lotus: 42, ice: 38, lava: 34, cloud: 40, star: 40, throne: 35 };

const made = {};
/** 받침대 한 장(한 번 그리면 다시 그리지 않음) */
export function standArt(key) {
  if (!DRAW[key]) return null;
  if (!made[key]) { const b = new Board(); DRAW[key](b); made[key] = b.finish(TOPS[key], H - 1); }
  return made[key];
}
export const STAND_KEYS = Object.keys(DRAW);
