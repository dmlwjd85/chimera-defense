// UI 도트 찍개(2026-12-25 "메뉴 UI가 너무 구린데… 고해상도 도트로 싹 개편"): 단추·패널·칸·지구본을 한 칸씩 계산해 찍는 순수 함수(화면·Phaser 없음 → node로도 그려 봄).
// 생김새 = 옻칠한 함: 짙은 옻칠 바탕 + 놋쇠 테와 장석(모서리 쇠붙이) + 칠보(주홍·비취) 단추. 빛은 늘 왼쪽 위.
// 크기 단위는 모두 '칸'(도트). 돌려주는 값 = { w, h, d: Uint8ClampedArray(RGBA) }

const hx = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const R = (...c) => c.map(hx);
export const INK = hx('#1a0f1c');
/** 어두운 색 → 밝은 색(색상도 조금씩 돌아감: 어두우면 자줏빛, 밝으면 노란빛) */
export const RAMP = {
  brass: R('#3a1f1c', '#5c3420', '#865022', '#b0752a', '#d49c3c', '#f0c45c', '#ffe594', '#fff8d4'),
  dull: R('#2a1a20', '#43292a', '#5f3d32', '#7d553c', '#9a704a', '#b68d5e', '#d0ae7c', '#e8d0a4'),
  silver: R('#231d2c', '#3b3547', '#5a5568', '#7f7b8c', '#a5a3b0', '#c8c8d0', '#e6e8ea', '#ffffff'),
  verm: R('#4a0f18', '#741a1c', '#a12a1e', '#c94423', '#e8642c', '#f98a42', '#ffb566', '#ffdc9c'),
  wood: R('#24111a', '#3c1c20', '#582c26', '#76402e', '#925538', '#ae6e46', '#c98c5a', '#e2b07c'),
  jade: R('#082c30', '#0e4543', '#156257', '#1f826e', '#33a287', '#5cc3a2', '#92dfc0', '#ccf6e0'),
  blood: R('#2e0814', '#4e0f1c', '#741824', '#9c262c', '#c23a36', '#de5c4a', '#f28a6c', '#ffc0a0'),
  night: R('#140b1e', '#1e122c', '#2a1a3c', '#38244e', '#4a3164', '#61437c', '#7f5c96', '#a683b2'),   // 해 질 녘 하늘(동화풍, 2026-12-25)
  stone: R('#1e1922', '#2e2832', '#403944', '#544c57', '#6a616b', '#827983', '#9c949b', '#bbb4b8'),
};
const cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const mix = (a, b, t) => a + (b - a) * t;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
/** 0~1 밝기 → 색(단계 사이는 살짝 엇갈려 찍음: dith) */
export function tone(ramp, t, x = 0, y = 0, dith = 0) {
  const n = ramp.length, v = cl(t) * n + dith * BAYER[(y & 3) * 4 + (x & 3)];
  return ramp[Math.max(0, Math.min(n - 1, Math.floor(v)))];
}
/** 단계 사이를 곱게 잇는 색(넓은 바탕용: 띠가 지지 않게) */
export function blend(ramp, t, n = 8) { const v = cl(t) * ramp.length - 0.5, i = Math.max(0, Math.min(ramp.length - 2, Math.floor(v))), u = Math.round(cl(v - i) * n) / n, a = ramp[i], b = ramp[i + 1]; return [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]; }
const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return mix(mix(hash(xi, yi, s), hash(xi + 1, yi, s), a), mix(hash(xi, yi + 1, s), hash(xi + 1, yi + 1, s), a), b);
}

export class Dots {
  constructor(w, h) { this.w = Math.max(1, Math.round(w)); this.h = Math.max(1, Math.round(h)); this.d = new Uint8ClampedArray(this.w * this.h * 4); }
  put(x, y, c, a = 255) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 4, d = this.d; if (a >= 255 || d[i + 3] === 0) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = a; return; } const k = a / 255; d[i] = mix(d[i], c[0], k); d[i + 1] = mix(d[i + 1], c[1], k); d[i + 2] = mix(d[i + 2], c[2], k); d[i + 3] = Math.max(d[i + 3], a); }
  each(f) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const r = f(x, y); if (r) this.put(x, y, r, r[3] ?? 255); } return this; }
}

/** 둥근 네모 안쪽 거리(+면 안)와 바깥 방향 */
function box(x, y, w, h, r) {
  const px = x + 0.5 - w / 2, py = y + 0.5 - h / 2, qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r);
  const sx = px < 0 ? -1 : 1, sy = py < 0 ? -1 : 1;
  if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; return [r - l, sx * qx / l, sy * qy / l]; }
  return qx > qy ? [r - qx, sx, 0] : [r - qy, 0, sy];
}
const LX = -0.5, LY = -0.86;   // 빛이 오는 쪽(왼쪽 위)
/** 놋쇠 줄(볼록한 테): u = 0(바깥)~1(안) */
const bead = (u, nx, ny, mid = 0.5, amp = 0.42) => { const s = Math.cos(Math.PI * cl(u)); return mid + amp * s * (nx * LX + ny * LY) + 0.1 * Math.sin(Math.PI * cl(u)); };

/** 못머리 하나 */
function rivet(D, cx, cy, r, ramp = RAMP.brass) {
  for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, q = Math.hypot(dx, dy);
    if (q > r + 0.9) continue;
    if (q > r - 0.1) { D.put(x, y, ramp[0]); continue; }
    const z = Math.sqrt(Math.max(0, 1 - (q / r) ** 2)); D.put(x, y, tone(ramp, 0.42 + 0.5 * ((dx / r) * LX + (dy / r) * LY) + 0.2 * z));
  }
}
/** 마름모 보석(놋쇠 물림) */
function lozenge(D, cx, cy, rx, ry, gem) {
  for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, q = Math.abs(dx) / rx + Math.abs(dy) / ry;
    if (q > 1.16) continue;
    if (q > 0.98) { D.put(x, y, INK); continue; }
    const nx = Math.sign(dx) * 0.7, ny = Math.sign(dy) * 0.7;
    if (q > 0.62) { D.put(x, y, tone(RAMP.brass, 0.52 + 0.4 * (nx * LX + ny * LY))); continue; }
    if (q > 0.52) { D.put(x, y, gem[0]); continue; }
    D.put(x, y, tone(gem, (dx < 0 ? 0.62 : 0.42) + (dy < 0 ? 0.2 : -0.08) + (dx < 0 && dy < 0 && q < 0.3 ? 0.3 : 0)));
  }
}

const FACE = {
  primary: { ramp: RAMP.verm, frame: RAMP.brass, gem: RAMP.verm, lo: 0.36, hi: 0.72, gloss: 0.12, kind: 'enamel', fancy: true },
  secondary: { ramp: RAMP.wood, frame: RAMP.brass, lo: 0.3, hi: 0.56, gloss: 0.06, kind: 'wood' },
  jade: { ramp: RAMP.jade, frame: RAMP.brass, lo: 0.34, hi: 0.66, gloss: 0.12, kind: 'jade' },
  danger: { ramp: RAMP.blood, frame: RAMP.brass, lo: 0.32, hi: 0.62, gloss: 0.1, kind: 'enamel' },
  ghost: { ramp: RAMP.wood, frame: RAMP.dull, lo: 0.2, hi: 0.4, gloss: 0.04, kind: 'wood' },
  tab: { ramp: RAMP.wood, frame: RAMP.dull, lo: 0.16, hi: 0.32, gloss: 0.03, kind: 'wood' },
  off: { ramp: RAMP.stone, frame: RAMP.stone, lo: 0.26, hi: 0.44, gloss: 0.03, kind: 'plain' },
};
export const BTN_PAD = 4;   // 단추 그림 둘레 여백(그림자 자리)

/** 단추 한 장. state: '' | 'hover' | 'down'. 그림 크기 = (w + 2·PAD) × (h + 2·PAD) */
export function dotButton(w, h, variant = 'secondary', state = '') {
  const F = FACE[variant] ?? FACE.secondary, P = BTN_PAD, D = new Dots(w + P * 2, h + P * 2);
  w = D.w - P * 2; h = D.h - P * 2;
  const small = h < 34, lip = small ? 3 : 4, off = state === 'down' ? lip - 1 : 0, B = small ? 3 : 4, r = Math.min(small ? 6 : 8, h / 2 - 1), up = state === 'hover' ? 0.07 : 0;
  const H = h - lip, fy = P + off;      // 윗판 높이·자리
  // 그림자
  D.each((x, y) => { const [d] = box(x - P, y - P - 3, w, h, r + 1); return d > -1.5 && d <= 90 ? [10, 4, 14, d < 0.5 ? 60 : 120] : null; });
  // 아랫단(두께)
  D.each((x, y) => { const [d, , ny] = box(x - P, y - P - off, w, h - off, r); if (d < 0) return null; if (d < 1) return INK; return tone(F.frame, 0.2 + (ny > 0 && d < 2.2 ? -0.06 : 0.08) + 0.06 * noise((x) / 5, y / 2, 3)); });
  const cy = (H - 1) / 2, seed = variant.length * 7;
  D.each((x, y) => {
    const X = x - P, Y = y - fy; if (Y < 0 || Y >= H || X < 0 || X >= w) return null;
    const [d, nx, ny] = box(X, Y, w, H, r); if (d < 0) return null;
    if (d < 1) return INK;
    if (d < 1 + B) { const u = (d - 1) / B; let t = bead(u, nx, ny, 0.52, 0.44) + up * 0.6 + 0.07 * (noise(X / 7, Y / 7, 9) - 0.5); if (Math.abs(X + Y * 0.6 - w * 0.22) < 5 && ny < 0) t += 0.16; return tone(F.frame, t); }
    if (d < 2 + B) return F.ramp[0];
    const v = cl((Y - B - 2) / Math.max(1, H - B * 2 - 5)), e = d - B - 2;
    let t = mix(F.hi, F.lo, v) + up;
    // 윤기: 위쪽 절반에 밝은 띠, 아래 끝에 되비친 빛
    const edge = 0.44 + 0.05 * Math.sin((X / w) * Math.PI);
    if (v < edge) t += F.gloss; if (v > 0.86) t += F.gloss * 0.7;
    if (e < 1 && ny < 0) t += 0.2; else if (e < 1.6) t -= 0.08;
    if (F.kind === 'wood') { const g = noise(X / 26 + noise(X / 40, Y / 6, seed) * 1.4, Y / 1.7, seed + 1); t += (g - 0.5) * 0.17; if (noise(X / 60, Y / 1.2, seed + 5) > 0.82) t -= 0.07; } else if (F.kind === 'jade') { const g = noise(X / 14 + Y / 9, Y / 5 - X / 30, seed); t += (g - 0.5) * 0.13; if (Math.abs(noise(X / 26, Y / 11 + X / 40, seed + 3) - 0.5) < 0.03) t += 0.08; } else if (F.kind === 'enamel') t += (noise(X / 18, Y / 6, seed) - 0.5) * 0.07;
    return tone(F.ramp, t, X, Y, 0.12);
  });
  // 모서리 장석(작은 놋쇠 세모)과 못
  if (!small && w >= 64 && variant !== 'off') {
    const S = Math.min(13, Math.round(H * 0.3)), a = B + 1;
    for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const k = i + j + 0.35 * Math.min(i, j); if (k > S - 1) continue;
      const X = sx ? w - 1 - a - i : a + i, Y = sy ? H - 1 - a - j : a + j, [d] = box(X, Y, w, H, r); if (d < 1 + B) continue;
      D.put(X + P, Y + fy, k > S - 2 ? F.ramp[0] : tone(F.frame, 0.5 + 0.16 * (sy ? -1 : 1) + 0.08 * (sx ? -1 : 1) - 0.012 * k + (k > S - 3.2 ? (sy ? -0.16 : 0.2) : 0)));
    }
    const o = a + Math.max(2.4, S * 0.27); if (S >= 9) for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) rivet(D, P + (sx ? w - o : o), fy + (sy ? H - o : o), 1.5, F.frame);
  }
  // 으뜸 단추: 양옆 마름모 보석
  if (F.fancy && w >= 150 && H >= 40) { const ry = Math.min(12, H * 0.24); lozenge(D, P + 1 + B / 2, fy + cy + 0.5, ry * 0.78, ry, RAMP.jade); lozenge(D, P + w - 1 - B / 2, fy + cy + 0.5, ry * 0.78, ry, RAMP.jade); }
  D.lip = lip; D.off = off;
  return D;
}

// ── 패널 ── 모서리(44칸) 4장 + 테 띠(32칸 되풀이) + 바탕 무늬(64칸 되풀이)를 한 번만 찍어 두고, 크기에 맞춰 이어 붙임(uiSkin.js)
export const PANEL = { corner: 46, band: 9, tile: 64 };
/** 테(바깥 0 → 안쪽): 먹선 · 놋쇠 두 줄 · 먹선. d = 안쪽 거리 */
function panelRim(d, nx, ny, X, Y, frame, thin) {
  if (d < 1) return INK;
  if (thin) { if (d < 3) return tone(frame, bead((d - 1) / 2, nx, ny, 0.5, 0.36)); if (d < 4) return RAMP.night[0]; return null; }
  if (d < 4) return tone(frame, bead((d - 1) / 3, nx, ny, 0.54, 0.44) + 0.08 * (noise(X / 6, Y / 6, 2) - 0.5));
  if (d < 5) return frame[0];
  if (d < 7) return tone(frame, bead((d - 5) / 2, nx, ny, 0.4, 0.32));
  if (d < 8) return INK;
  return null;
}
/** 옻칠 바탕 밝기: v = 위(0)~아래(1) */
export function lacquer(v, e, X, Y, dark = false) {
  let t = mix(dark ? 0.36 : 0.47, dark ? 0.2 : 0.27, Math.pow(cl(v), 0.7));
  if (e < 7) t -= 0.12 * (1 - e / 7);
  return t;
}
/** 구름문(여의두) 되풀이 무늬: 바탕보다 한 단계 밝은 자리만 1 */
export function cloudTile(S = PANEL.tile) {
  const m = new Uint8Array(S * S);
  const ring = (cx, cy, r, a0, a1, w = 0.75) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { const dx = x + 0.5 - cx - ox, dy = y + 0.5 - cy - oy, q = Math.hypot(dx, dy); if (Math.abs(q - r) > w) continue; let a = Math.atan2(dy, dx); if (a < a0) a += Math.PI * 2; if (a >= a0 && a <= a1) m[y * S + x] = 1; } };
  const PI = Math.PI;
  const cloud = (cx, cy, f) => { ring(cx, cy - 4 * f, 7, f > 0 ? PI : 0, f > 0 ? PI * 2 : PI); ring(cx - 9, cy + 1 * f, 5, f > 0 ? PI * 0.5 : PI * 0.6, f > 0 ? PI * 1.75 : PI * 1.5); ring(cx + 9, cy + 1 * f, 5, f > 0 ? -PI * 0.75 : -PI * 0.5, f > 0 ? PI * 0.5 : PI * 0.4); ring(cx - 9, cy + 1 * f, 2, 0, PI * 2, 0.6); ring(cx + 9, cy + 1 * f, 2, 0, PI * 2, 0.6); ring(cx, cy - 3 * f, 3, 0, PI * 2, 0.6); for (let x = -9; x <= 9; x++) { const X = ((cx + x) % S + S) % S, Y = ((cy + 6 * f) % S + S) % S; m[Math.floor(Y) * S + Math.floor(X)] = 1; } };
  cloud(16, 18, 1); cloud(48, 50, 1);
  return { S, m };
}
/** 모서리 한 장(c = 0 왼쪽위 · 1 오른쪽위 · 2 왼쪽아래 · 3 오른쪽아래). 바탕은 비워 둠(테와 장석만) */
export function dotCorner(c, { frame = RAMP.brass, plain = false, thin = false, mini = false, r = 10 } = {}) {
  const C = PANEL.corner, D = new Dots(C, C), W = 400, sx = c & 1, sy = c >> 1;
  const at = (x, y) => [sx ? W - C + x : x, sy ? W - C + y : y];
  D.each((x, y) => { const [X, Y] = at(x, y), [d, nx, ny] = box(X, Y, W, W, r); return d < 0 ? null : panelRim(d, nx, ny, X, Y, frame, thin); });
  if (mini) {      // 낮은 판: 손톱만 한 세모 장석 + 못 하나
    const S = 15; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const k = i + j + 0.45 * Math.min(i, j), x = sx ? C - 1 - i : i, y = sy ? C - 1 - j : j, [X, Y] = at(x, y), [d] = box(X, Y, W, W, r); if (d < 1 || k > S) continue;
      D.put(x, y, k > S - 1.2 ? INK : tone(frame, 0.56 + (sy ? -0.12 : 0.1) + (sx ? -0.08 : 0.06) - 0.014 * k + (k > S - 2.6 ? (sy ? -0.2 : 0.18) : 0) + (d < 2 ? 0.14 : 0)));
    }
    rivet(D, sx ? C - 6 : 6, sy ? C - 6 : 6, 2, frame); return D;
  }
  if (plain) return D;
  // 장석: 둥근 잎 다섯을 이은 구름 모양 쇠판. 높이를 만들어 빛을 받게 함
  const L = [[9, 9, 13], [22, 8, 8.4], [8, 22, 8.4], [32, 6.5, 5], [6.5, 32, 5], [18.5, 18.5, 5]];
  const sd = (i, j) => { let q = 1e9; for (const [a, b, s] of L) { const v = Math.hypot(i - a, j - b) - s, k = 3, h = cl(0.5 + (0.5 * (q - v)) / k); q = q > 1e8 ? v : mix(q, v, h) - k * h * (1 - h); } return -q; };
  const cut = (i, j) => { let e = 1e9; for (const [a, b, s] of [[22, 8, 4.4], [8, 22, 4.4], [11, 11, 7.6]]) e = Math.min(e, Math.abs(Math.hypot(i - a, j - b) - s)); return e; };
  const H = (i, j) => { const q = sd(i, j); return Math.min(1, Math.max(0, q) / 3.2) * 2.4 - (cut(i, j) < 0.8 && q > 2 ? 0.9 : 0); };
  for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
    const i = (sx ? C - 1 - x : x) + 0.5, j = (sy ? C - 1 - y : y) + 0.5, q = sd(i, j), [X, Y] = at(x, y), [d] = box(X, Y, W, W, r);
    if (d < 0) continue;
    if (d < 1) { D.put(x, y, INK); continue; }
    if (q < 0) { if (q > -1.2) D.put(x, y, INK); else if (q > -3 && !D.d[(y * C + x) * 4 + 3] && (sx ? -1 : 1) * 0 + 1) D.put(x, y, [8, 4, 12], 110); continue; }
    const e = 0.6, gx = (H(i + e, j) - H(i - e, j)) * (sx ? -1 : 1), gy = (H(i, j + e) - H(i, j - e)) * (sy ? -1 : 1);
    D.put(x, y, tone(frame, 0.56 - 0.3 * (gx * LX + gy * LY) * -1 * -1 + 0.1 * (noise(X / 4, Y / 4, 6) - 0.5) - (cut(i, j) < 0.7 && q > 2 ? 0.16 : 0)));
  }
  const g = (a, b, s) => rivet(D, sx ? C - a : a, sy ? C - b : b, s, frame);
  g(11, 11, 3.2); g(22, 8, 1.9); g(8, 22, 1.9);
  return D;
}
/** 테 띠 한 장(되풀이). side: 't' 'b'(32×band) · 'l' 'r'(band×32) */
export function dotEdge(side, { frame = RAMP.brass, thin = false } = {}) {
  const N = 32, B = PANEL.band, v = side === 'l' || side === 'r', D = new Dots(v ? B : N, v ? N : B);
  return D.each((x, y) => { const a = v ? x : y, d = (side === 't' || side === 'l' ? a : B - 1 - a) + 0.5, n = side === 't' ? [0, -1] : side === 'b' ? [0, 1] : side === 'l' ? [-1, 0] : [1, 0]; const wx = v ? x : (x < 16 ? x : 31 - x), wy = v ? (y < 16 ? y : 31 - y) : y; return panelRim(d, n[0], n[1], wx, wy, frame, thin); });
}
/** 패널 한 장을 통째로(미리보기·작은 판) */
export function dotPanel(w, h, { frame = RAMP.brass, plain = false, thin = false, dark = false, alpha = 1, r = 10 } = {}) {
  const D = new Dots(w, h), C = PANEL.corner, tile = cloudTile(); w = D.w; h = D.h;
  const inset = thin ? 4 : 8;
  D.each((x, y) => { const [d, nx, ny] = box(x, y, w, h, r); if (d < 0) return null; const c = panelRim(d, nx, ny, Math.min(x, w - x), Math.min(y, h - y), frame, thin); if (c) return c; let t = lacquer(y / h, d - inset, x, y, dark); if (tile.m[(y % tile.S) * tile.S + (x % tile.S)] && d > 14) t += 0.045; const q = tone(RAMP.night, t, x, y, 0.9); return [q[0], q[1], q[2], Math.round(255 * alpha)]; });
  if (!plain && w >= C * 2 && h >= C * 1.5) for (let c = 0; c < 4; c++) { const K = dotCorner(c, { frame, thin, r }); K.each((x, y) => { const i = (y * C + x) * 4; if (K.d[i + 3]) D.put((c & 1 ? w - C : 0) + x, (c >> 1 ? h - C : 0) + y, [K.d[i], K.d[i + 1], K.d[i + 2]], K.d[i + 3]); return null; }); }
  return D;
}
/** 칸(목록 카드·동물 칸): 얇은 테 + 옻칠. rim = 뜻 색(없으면 놋쇠) · sel = 고른 칸(밝은 테) */
export function dotCard(w, h, { rim = null, sel = false, on = true, hover = false, sunk = false } = {}) {
  const D = new Dots(w, h), r = Math.min(7, h / 2 - 1); w = D.w; h = D.h;
  const fr = rim ? [0.24, 0.38, 0.55, 0.75, 1, 1.25, 1.5, 1.8].map((k) => rim.map((v) => Math.min(255, v * k + (k > 1 ? (k - 1) * 46 : 0)))) : sel ? RAMP.brass : RAMP.dull;
  return D.each((x, y) => {
    const [d, nx, ny] = box(x, y, w, h, r); if (d < 0) return null; if (d < 1) return INK;
    const f = sel ? 4 : 3; if (d < f) return tone(fr, bead((d - 1) / (f - 1), nx, ny, on ? 0.5 : 0.3, sunk ? -0.3 : 0.34) + (sel ? 0.12 : 0));
    if (d < f + 1) return RAMP.night[0];
    const e = d - f - 1; let t = mix(0.44, 0.27, y / h) + (hover ? 0.08 : 0) - (on ? 0 : 0.14) - (sunk ? 0.13 : 0);
    if (sunk) { if (e < 4 && ny < 0) t -= 0.07; } else if (e < 1 && ny < 0) t += 0.12;
    return blend(RAMP.night, t);
  });
}
/** 땅 위 자리 원(원근으로 납작한 원): 뜻 색 테 + 안쪽 점선 + 은은한 빛 */
export function dotPad(w, h, rim) {
  const D = new Dots(w, h), cx = D.w / 2, cy = D.h / 2, rx = cx - 1, ry = cy - 2, C = [0.3, 0.46, 0.66, 0.86, 1.06, 1.28].map((k) => rim.map((v) => Math.min(255, v * k + (k > 1 ? 24 : 0))));
  return D.each((x, y) => {
    const X = x + 0.5 - cx, Y = y + 0.5 - cy, at = (dy) => Math.hypot(X / rx, (Y + dy) / ry), q = at(0.8), dq = 1 / ry;
    if (q > 1) return at(-1.2) <= 1 ? [...INK, 150] : null;
    const e = (1 - q) / dq, a = Math.atan2(Y / ry, X / rx);
    if (e < 0.55) return [...INK, 235];
    if (e < 1.75) return [...C[Y < -ry * 0.35 ? 4 : Y > ry * 0.45 ? 5 : 3], 245];
    if (e < 2.4) return [...C[0], 200];
    const s = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 24);
    if (q > 0.6 && q < 0.6 + dq * 1.1 && s % 2) return [...C[3], 170];
    return [...C[1], q > 0.6 ? 74 : 46];
  });
}

/** 그림 자리(메뉴 칸·보상 카드의 아이콘 뒤): 동화책 창문처럼 위가 둥근 창 + 뜻 색 빛 + 별가루 */
export function dotNiche(w, h, rim, { seed = 1, on = true } = {}) {
  const D = new Dots(w, h), cx = D.w / 2, r = D.w / 2, C = [0.1, 0.17, 0.26, 0.37, 0.5, 0.66, 0.84].map((k, i) => { const n = RAMP.night[Math.min(5, i)]; return rim.map((v, j) => v * k * (on ? 1 : 0.45) + n[j] * (on ? 0.62 : 0.8)); });
  const ins = (x, y) => { const X = Math.abs(x - cx), k = r * 0.72; return y < k ? k - Math.hypot(X * (k / r), k - y) : Math.min(r - X, D.h - y, 99); };
  D.each((x, y) => {
    const d = Math.min(ins(x + 0.5, y + 0.5), D.h - y - 0.5); if (d < 0) return null; if (d < 1) return INK;
    const top = y < D.h * 0.5, left = x < cx; if (d < 3) return tone(on ? RAMP.brass : RAMP.dull, (d < 2 ? 0.56 : 0.38) + (top ? 0.16 : -0.12) + (left ? 0.06 : -0.06)); if (d < 4) return INK;
    const q = Math.hypot((x - cx) / (D.w * 0.52), (y - D.h * 0.56) / (D.h * 0.56)); let t = 0.92 - q * 0.78 - (d < 6.5 && top ? 0.1 : 0);
    const a = Math.atan2(y - D.h * 0.56, x - cx); if (on && Math.sin(a * 6 + 0.5) > 0.35 && q > 0.25) t += 0.085;      // 부챗살 빛
    return C[Math.max(0, Math.min(6, Math.floor(t * 7)))];
  });
  if (on) for (let i = 0; i < 7; i++) { const x = Math.floor(6 + hash(i, seed, 3) * (D.w - 12)), y = Math.floor(D.h * 0.12 + hash(i, seed, 4) * D.h * 0.7), c = [255, 244, 210]; if (ins(x, y) < 6) continue; D.put(x, y, c); if (i % 3 === 0) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) D.put(x + a, y + b, c, 130); }
  return D;
}
export { hash };

/** 부드러운 빛 무리(큰 지구본 뒤): 띠로 나눈 빛 + 부챗살. R = 반지름 칸 */
export function dotGlow(R, rgb) {
  const D = new Dots(R * 2, R * 2);
  return D.each((x, y) => { const dx = x + 0.5 - R, dy = y + 0.5 - R, q = Math.hypot(dx, dy) / R; if (q > 1) return null; const ray = 0.72 + 0.28 * Math.sin(Math.atan2(dy, dx) * 14 + 0.6), v = Math.pow(1 - q, 1.5) * ray, k = Math.floor(v * 9 + 0.6 * BAYER[(y & 3) * 4 + (x & 3)]) / 9; return k <= 0 ? null : [...rgb, Math.round(k * 250)]; });
}
