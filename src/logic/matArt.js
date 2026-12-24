// 진형 깔개 그림(2026-12-24 꾸미기 방 · 전투 준비): 정비 화면 땅의 사다리꼴 진형 판을 채우는 그림. 도트 한 칸 = 2px.
// 순수 코드. matArt(이름, 네 모서리[왼위 · 오른위 · 오른아래 · 왼아래]) → { x, y, w, h, px, data } (x·y = 화면 왼쪽 위, px = 한 칸 크기)
import { RAMP } from './skins.js';
import { rampTable, TONES, toRgb, rgbOf, hash, noise, fbm, cells, lin, gam } from './skinPaint.js';

const T = {}, table = (n) => (T[n] ??= rampTable(RAMP[n] ?? n)), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mod = (a, n) => ((a % n) + n) % n;
const HOT = ['#ff5a14', '#ff9a2a', '#ffd25e', '#fff3b0']; T.hot = rampTable(HOT);
export const MW = 260, MH = 150;   // 깔개를 똑바로 폈을 때 칸 수
const weave = (u, v) => ((Math.floor(u) + Math.floor(v)) & 1 ? 0.035 : -0.035) + (noise(u * 0.5, v * 0.5) - 0.5) * 0.07;
const flower = (x, y, r) => { const d = Math.hypot(x, y), a = Math.atan2(y, x); return d < r * 0.24 ? 2 : d < r * (0.62 + 0.38 * Math.abs(Math.cos(a * 2.5))) ? 1 : 0; };
const edge = (u, v) => Math.min(u, v, MW - 1 - u, MH - 1 - v);   // 가장자리에서 몇 칸

// 이름 → (u, v) → [색 띠, 밝기, 빛]
const MAT = {
  sakura(u, v) {
    const e = edge(u, v);
    if (e < 3) return ['gold', 0.62 + (mod(u + v, 6) < 3 ? 0.18 : 0)];
    if (e < 15) { const along = u < 15 || u > MW - 16 ? v : u, f = flower(mod(along, 16) - 8, e - 9, 5.4); return f === 2 ? ['gold', 0.9] : f ? ['snow', 0.86] : ['rose', 0.42 + weave(u, v)]; }
    if (e < 17) return ['gold', 0.7];
    const row = Math.floor(v / 30), f = flower(mod(u + (row & 1) * 22, 44) - 22, mod(v, 30) - 15, 8);
    return f === 2 ? ['gold', 0.85] : f ? ['sakura', 0.86 + weave(u, v)] : ['sakura', 0.5 + weave(u, v) * 1.3 + (mod(v, 6) < 1 ? -0.05 : 0)];
  },
  wave(u, v) {
    const e = edge(u, v);
    if (e < 4) return ['cream', 0.8 + (mod(u + v, 8) < 4 ? -0.24 : 0)];
    if (e < 6) return ['navy', 0.5];
    const R = 24; let best = null;
    for (let k = 3; k >= 0 && !best; k--) { const row = Math.floor(v / 12) + k, cy = row * 12 + 12, cx = Math.round((u - (row & 1) * R) / (R * 2)) * R * 2 + (row & 1) * R, d = Math.hypot(u - cx, v - cy); if (d < R && v <= cy) best = d; }
    const d = best ?? 0; return mod(d, 8) < 1.6 ? ['cream', 0.84] : ['teal', 0.3 + d / 56 + weave(u, v)];
  },
  quilt(u, v) {
    const e = edge(u, v); if (e < 5) return ['chestnut', 0.5 + (mod(u + v, 4) < 1 ? 0.26 : 0) + weave(u, v)];
    const S = 25, i = Math.floor((u - 5) / S), j = Math.floor((v - 5) / 23.4), x = mod(u - 5, S), y = mod(v - 5, 23.4), id = hash(i * 7 + 1, j * 13 + 2);
    if (x < 1 || y < 1) return ['cream', mod(u + v, 4) < 2 ? 0.7 : 0.38];
    const r = ['coral', 'mint', 'amber', 'sky', 'sakura', 'cream', 'moss'][Math.floor(id * 7)], X = x - S / 2, Y = y - 11.7, kind = Math.floor(hash(i, j + 5) * 5);
    const on = kind === 0 ? mod(X + Y, 7) < 2 : kind === 1 ? Math.hypot(mod(X, 8) - 4, mod(Y, 8) - 4) < 1.9 : kind === 2 ? mod(X, 7) < 2 || mod(Y, 7) < 2 : kind === 3 ? flower(X, Y, 7) : Math.abs(X) + Math.abs(Y) < 7;
    return [r, 0.6 + (on ? 0.24 : 0) + weave(u, v) - (Math.min(x, y, S - x, 23.4 - y) < 3 ? 0.09 : 0)];
  },
  carpet(u, v) {
    const e = edge(u, v), x = Math.abs(u - MW / 2), y = Math.abs(v - MH / 2);
    if (e < 3) return ['gold', 0.66 + (mod(u + v, 4) < 2 ? 0.14 : 0)];
    if (e < 18) { const along = u < 18 || u > MW - 19 ? v : u, X = mod(along, 18) - 9, Y = e - 10.5, k = Math.abs(X) + Math.abs(Y) * 1.1; return k < 2 ? ['sun', 0.85] : k < 5 ? ['crimson', 0.62] : k < 6.2 ? ['gold', 0.82] : ['navy', 0.42 + weave(u, v) + (Math.hypot(Math.abs(X) - 9, Y) < 2.4 ? 0.4 : 0)]; }
    if (e < 21) return ['gold', 0.74];
    const m = x / 78 + y / 44, w = 0.045 * Math.sin(Math.atan2(y * 1.7, x) * 12);
    if (m + w < 0.2) { const f = flower(u - MW / 2, (v - MH / 2) * 1.6, 13); return f ? [f === 2 ? 'sun' : 'cream', 0.84] : ['navy', 0.5]; }
    if (m + w < 0.24) return ['gold', 0.85]; if (m + w < 0.62) return Math.abs(Math.sin(x * 0.16) * Math.cos(y * 0.23)) > 0.86 ? ['sun', 0.8] : ['navy', 0.42 + weave(u, v)]; if (m + w < 0.68) return ['gold', 0.8];
    const X = mod(u + 13, 26) - 13, Y = mod(v + 11 + (Math.floor((u + 13) / 26) & 1) * 11, 22) - 11, k = Math.abs(X) / 13 + Math.abs(Y) / 11, f = flower(X, Y * 1.15, 5.6);
    return f ? [f === 2 ? 'sun' : 'cream', 0.8] : Math.abs(k - 0.98) < 0.055 ? ['gold', 0.62] : Math.abs(k - 0.72) < 0.05 ? ['navy', 0.5] : ['crimson', 0.44 + weave(u, v)];
  },
  moon(u, v) {
    const e = edge(u, v); if (e < 4) return ['silver', 0.6 + (mod(u + v, 8) < 4 ? 0.2 : 0)]; if (e < 6) return ['night', 0.2];
    const X = u - MW / 2, Y = (v - MH / 2) * 1.15; let best = null;
    for (let i = -2; i <= 2; i++) { const r = i ? 13 : 20, x = X - i * 47, d = Math.hypot(x, Y); if (d < r) { const lit = i === 0 || Math.hypot(x - i * 6.5, Y) > r - 0.5; best = lit ? ['sun', 0.93 - d / r * 0.12 - (noise(x * 0.25 + 9, Y * 0.25) > 0.62 ? 0.14 : 0), 0.16] : ['midnight', 0.42]; } else if (d < r + 1.6) best = ['gold', 0.66]; }
    if (best) return best;
    if (Math.abs(Math.hypot(X / 1.55, Y) - 62) < 0.8) return ['silver', 0.55];
    const s = hash(u, v); if (s > 0.994) return ['snow', 1, 0.5]; if (s > 0.988) return ['sky', 0.8];
    return ['midnight', 0.27 + (fbm(u * 0.03, v * 0.04) - 0.45) * 0.5 + weave(u, v) * 0.7];
  },
  ice(u, v) {
    const e = edge(u, v) + (noise(u * 0.13, v * 0.13) - 0.5) * 9; if (e < 7) return ['snow', 0.94 - (7 - e) * 0.02];
    const [, g, id] = cells(u / 25, v / 21); if (g < 0.045) return ['snow', 0.95, 0.16];
    return ['ice', 0.52 + (id - 0.5) * 0.24 + (noise(u * 0.05, v * 0.08) - 0.5) * 0.3];
  },
  crystal(u, v) {
    const e = edge(u, v), [, g, id] = cells(u / 19, v / 16); if (e < 3) return ['steel', 0.62];
    const X = mod(u, 52) - 26, Y = mod(v + (Math.floor(u / 52) & 1) * 25, 50) - 25, k = Math.abs(X) * 1.7 + Math.abs(Y); if (k < 14) return ['ice', X < 0 ? 0.86 - k * 0.015 : 0.6 - k * 0.012, 0.42]; if (k < 16) return ['steel', 0.75];
    if (g < 0.05) return noise(u * 0.06, v * 0.06) > 0.5 ? ['ice', 0.7, 0.4] : ['obsidian', 0.12]; return ['obsidian', 0.42 + (id - 0.5) * 0.3 + (g < 0.11 ? 0.12 : 0) + (noise(u * 0.6, v * 0.6) - 0.5) * 0.12];
  },
  lava(u, v) {
    const e = edge(u, v), [, g, id] = cells(u / 21 + noise(u * 0.08, v * 0.08), v / 17), h = noise(u * 0.035 + 5, v * 0.045);
    if (e < 4) return ['umber', 0.4 + (mod(u + v, 10) < 5 ? 0.12 : 0)];
    const d = Math.abs(Math.hypot(u - MW / 2, (v - MH / 2) * 1.6) - 74); if (d < 1.6) return ['hot', 0.6 + noise(u * 0.2, v * 0.2) * 0.4, 0.36];
    if (g < 0.055) return h > 0.4 ? ['hot', 0.75 - g * 6, 0.36] : ['char', 0.08]; return ['char', 0.5 + (id - 0.5) * 0.36 + (g < 0.12 ? 0.13 : 0) + (noise(u * 0.7, v * 0.7) - 0.5) * 0.14];
  },
  rune(u, v) {
    const e = edge(u, v), X = u - MW / 2, Y = (v - MH / 2) * 1.55, d = Math.hypot(X, Y), a = Math.atan2(Y, X);
    if (e < 3) return ['gold', 0.7]; if (e < 5) return ['violet', 0.2];
    for (const r of [104, 88, 44]) if (Math.abs(d - r) < 1.2) return ['amethyst', 0.9, 0.42];
    if (d > 90 && d < 102) { const k = mod(a / (Math.PI * 2) * 28, 1), seg = Math.floor(a / (Math.PI * 2) * 28), x = (k - 0.5) * 12, y = d - 96, b = [Math.abs(x) < 0.9, Math.abs(y - x) < 1, Math.abs(y + x) < 1, Math.abs(y) < 0.9]; if (Math.abs(x) < 4 && Math.abs(y) < 4.5 && (b[Math.floor(hash(seg, 1) * 4)] || b[Math.floor(hash(seg, 2) * 4)])) return ['magenta', 1, 0.4]; }
    if (d < 44) for (const [x, y, q, k] of [[0, 9, 13, 10.5], [-17, -7, 5.4, 7], [-6.4, -16, 5.4, 7.6], [6.4, -16, 5.4, 7.6], [17, -7, 5.4, 7]]) { const z = Math.hypot((X - x) / q, (Y - y) / k); if (z < 1) return ['amethyst', 1 - z * 0.12, 0.3]; }   // 가운데는 발바닥
    if (d < 88 && d > 44) { const k = mod(a / (Math.PI * 2) * 8, 1) - 0.5, z = Math.abs(k) * d * 0.79 + Math.abs(d - 66) * 0.62; if (z < 7) return ['magenta', 0.98 - z * 0.05, 0.3]; if (z > 9 && z < 10.4) return ['amethyst', 0.9, 0.36]; }
    const [, g, id] = cells(u / 27, v / 20); return g < 0.04 ? ['violet', 0.1] : ['violet', 0.34 + (id - 0.5) * 0.2 + (d < 104 ? 0.05 : 0) + (noise(u * 0.4, v * 0.4) - 0.5) * 0.12];
  },
};
export const MAT_KEYS = Object.keys(MAT);

export function matArt(key, poly, px = 2) {
  const f = MAT[key]; if (!f) return null;
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), x0 = Math.floor(Math.min(...xs) / px) * px - px * 2, y0 = Math.floor(Math.min(...ys) / px) * px - px * 2;
  const w = Math.ceil((Math.max(...xs) - x0) / px) + 3, h = Math.ceil((Math.max(...ys) - y0) / px) + 7, N = w * h, col = new Uint8ClampedArray(N * 4), glow = new Float32Array(N * 3); let lit = false;
  const [A, B, C, D] = poly, out = rgbOf('#291a1f'), at = (a, b, k) => a + (b - a) * k;
  const inside = new Uint8Array(N);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const X = x0 + (i + 0.5) * px, Y = y0 + (j + 0.5) * px, yt = (A[1] + B[1]) / 2, yb = (C[1] + D[1]) / 2, k = (Y - yt) / (yb - yt); if (k < 0 || k > 1) continue;
    const l = at(A[0], D[0], k), r = at(B[0], C[0], k), s = (X - l) / (r - l); if (s < 0 || s >= 1) continue;
    const top = B[0] - A[0], bot = C[0] - D[0], v = top > 0 && bot > 0 ? k * top / (bot + k * (top - bot)) : k;   // 먼 쪽일수록 촘촘(원근)
    const [ramp, t, g = 0] = f(Math.min(MW - 1, s * MW), Math.min(MH - 1, v * MH)), c = toRgb(table(ramp)[Math.round(clamp(t - 0.05 + v * 0.05) * (TONES - 1))]), q = j * w + i;
    inside[q] = 1; for (let z = 0; z < 3; z++) { col[q * 4 + z] = c[z]; if (g) glow[q * 3 + z] = lin(c[z]) * g; } col[q * 4 + 3] = 255; if (g) lit = true;
  }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {   // 두께(아래 세 칸) · 외곽선
    const q = j * w + i; if (inside[q]) continue; const up = (n) => j >= n && inside[q - w * n];
    if (up(1) || up(2) || up(3)) { const n = up(1) ? 1 : up(2) ? 2 : 3; for (let z = 0; z < 3; z++) col[q * 4 + z] = n === 3 ? out[z] : col[(q - w * n) * 4 + z] * 0.45; col[q * 4 + 3] = 255; } else if ((i && inside[q - 1]) || (i < w - 1 && inside[q + 1]) || (j < h - 1 && inside[q + w])) { for (let z = 0; z < 3; z++) col[q * 4 + z] = out[z]; col[q * 4 + 3] = 255; } else if (up(4) || up(5)) { col[q * 4 + 3] = up(4) ? 90 : 45; }
  }
  if (lit) { const add = new Float32Array(N * 3); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = (j * w + i) * 3; if (!(glow[p] + glow[p + 1] + glow[p + 2])) continue; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const X = i + a, Y = j + b, d2 = a * a + b * b; if (d2 > 10 || X < 0 || Y < 0 || X >= w || Y >= h) continue; const o = (Y * w + X) * 3, k = 0.12 / (1 + d2 * 0.5); for (let z = 0; z < 3; z++) add[o + z] += glow[p + z] * k; } } for (let q = 0; q < N; q++) if (inside[q]) for (let z = 0; z < 3; z++) if (add[q * 3 + z] > 0.002) col[q * 4 + z] = gam(lin(col[q * 4 + z]) + add[q * 3 + z]); }
  return { x: x0, y: y0, w, h, px, data: col };
}
