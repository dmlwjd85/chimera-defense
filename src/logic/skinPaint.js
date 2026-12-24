// 영물·키메라 스킨 색칠(2026-12-24 "영물이랑 키메라 스킨 추가해줘 · 그림 퀄리티 완전 멋지게" → "디테일 좀 높여줘. 빈틈이 보여서 좀 이상해").
// 원화의 모양·동작은 그대로 두고 도트 한 장마다 다시 칠한다:
//   1) 팔레트 16색을 재질(털·옷·금속·얼굴·보석…)로 나누고, 어느 재질에도 안 든 점과 외곽선 색으로 뭉친 어두운 덩어리(발·먼 쪽 다리)도 둘레 재질로 채운다 → 빈틈 0
//   2) 재질마다 볼록한 정도를 셈해 빛을 다시 비추고(왼쪽 위 빛 · 가장자리 그늘), 털결·비늘·금속 광택·얼음 면·용암 틈·성운 같은 결을 새긴다
//   3) 안쪽 먹선은 그 재질의 짙은 색으로, 빛나는 곳은 둘레로 번지게. 바깥 외곽선(#291a1f)은 그대로
// Phaser 없는 순수 코드라 화면 뒤 일꾼(skinWorker.js)과 시험(tests/skins.test.js)이 함께 쓴다.
import { OUTLINE } from '../rig/dotData.js';

// ---- 색 계산(OKLab: 섞어도 탁해지지 않음) ----
export const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export const gam = (v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
export const rgbOf = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export function toLab([r, g, b]) {
  const R = lin(r), G = lin(g), B = lin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export function toRgb([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [gam(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), gam(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), gam(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)];
}
export const TONES = 24, BANDS = 8;   // 색 띠를 스물네 단으로 미리 셈(도트다운 단은 유지하면서 명암은 원화보다 촘촘히)
/** 색 띠(어두운 색 → 밝은 색)를 TONES단 표로 */
export function rampTable(ramp) {
  const labs = ramp.map((h) => toLab(rgbOf(h))), n = labs.length - 1;
  return Array.from({ length: TONES }, (_, i) => { const x = (i / (TONES - 1)) * n, j = Math.min(Math.max(0, n - 1), Math.floor(x)), k = x - j, a = labs[j], b = labs[Math.min(n, j + 1)]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; });
}

// ---- 무늬에 쓰는 난수(자리만으로 정해져 언제 칠해도 같은 그림) ----
export const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sm = (t) => t * t * (3 - 2 * t);
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j); const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v; }
export const fbm = (x, y) => noise(x, y) * 0.6 + noise(x * 2.1 + 7, y * 2.1 + 3) * 0.28 + noise(x * 4.3 + 1, y * 4.3 + 9) * 0.12;
/** 조각 무늬: [가장 가까운 조각까지, 둘째까지의 차이(틈이면 0에 가까움), 조각 번호 난수] */
export function cells(x, y) {
  const i = Math.floor(x), j = Math.floor(y); let d1 = 9, d2 = 9, id = 0;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const cx = i + a, cy = j + b, px = cx + 0.15 + 0.7 * hash(cx, cy), py = cy + 0.15 + 0.7 * hash(cx + 57, cy - 31), d = Math.hypot(px - x, py - y); if (d < d1) { d2 = d1; d1 = d; id = hash(cx * 3 + 1, cy * 5 + 2); } else if (d < d2) d2 = d; }
  return [d1, d2 - d1, id];
}

// ---- 재질 ----
// A 몸 · B 옷(망토·꼬리 끝) · C 금속·장신구 · D 얼굴·배 · E 보석·붉은 장식 · F 잎 · S 줄무늬. 숫자는 그 시트 팔레트의 몇 번째 색인지.
// dark: 외곽선처럼 쓰인 아주 어두운 색(먹선으로 다룸) · keep: 원래 색 그대로(눈·이빨) · stripe: 외곽선 색 덩어리가 줄무늬인 호랑이 · eyes: 검은 큰 눈이라 덩어리를 채우지 않음
export const SPIRIT_PARTS = {
  bear: { A: [1, 2, 4], B: [3, 5, 6, 7, 9, 10], C: [14], D: [11, 13, 15], E: [12], F: [8], move: [{ from: 'B', max: 500, touch: 'F', alone: 0.5, to: 'F' }, { from: 'F', max: 14, touch: 'BC', to: 'C' }, { from: 'D', dim: 0.3, touch: 'BC', to: 'C' }], bridge: 'E' },
  tiger: { A: [1, 2, 4, 7, 9, 11], C: [13, 14, 15], D: [3, 5, 8, 12], E: [6, 10], stripe: true },
  fox: { A: [3, 4, 6, 7, 10, 12, 15], B: [5, 9, 11, 13, 14], S: [1, 2], E: [8], move: [{ from: 'B', with: 'E', mark: 5, share: 0.12, right: 0.3, gem: true, to: 'C' }], prefer: 'S', cap: { S: 0.5 } },
  rabbit: { A: [8, 11, 15], B: [2, 4, 6, 9], C: [1, 3, 5, 7, 10, 13, 14], E: [12] },
  rooster: { A: [2, 3, 4, 6, 8, 9, 11, 14, 15, 13], C: [7], E: [5, 10, 12], F: [1] },
  crow: { A: [2, 3, 4, 5], C: [6, 7, 9, 10, 13, 14, 15], E: [8, 11, 12], dark: [0], fill: 'A' },
  bison: { A: [8, 7, 10], B: [1, 3, 5], C: [6, 9, 11, 12, 13, 14, 15], E: [4], dark: [0] },
  wolf: { A: [4, 5, 6, 7, 9, 11], C: [10, 13, 14], E: [8, 12, 15], dark: [0, 1, 2] },
  eagle: { A: [3, 4, 5, 7, 8, 9, 11, 13, 14, 15], C: [10, 12], S: [2, 6], E: [0], floor: { C: 0.55 } },
  bighorn: { A: [4, 6, 7, 8, 9, 10, 12, 13], B: [2, 3, 5], D: [11, 14, 15], dark: [0], move: [{ from: 'B', thin: 0.3, to: 'A' }] },
  frog: { orb: 15, A: [2, 3, 5, 8], B: [4, 7, 9, 10], C: [6, 12, 14], D: [11, 13], dark: [0], keep: [15], eyes: true },
  grasshopper: { A: [1, 2, 4, 6, 8, 11, 14], C: [5, 10, 13], D: [7, 9, 12, 15], dark: [0] },
  ant: { A: [2, 3, 4, 5, 6, 7, 8, 10, 12, 13], C: [9, 11, 14, 15], dark: [0] },
  dog: { A: [2, 3, 5, 7, 9, 11, 14, 13], C: [4, 6, 8, 10], D: [12, 15], dark: [1] },
  monkey: { A: [5, 7, 8, 11, 14, 15], B: [2, 4, 6, 10], D: [9, 13, 12], E: [0, 3] },
  snake: { A: [1, 2, 6, 12], B: [4, 3, 7], C: [10, 13, 15], E: [8, 9, 11], dark: [0], keep: [14], fill: 'B' },
};

/** 키메라 시트는 100장이 넘어 손으로 나누지 않고 비슷한 색끼리 묶는다: 가장 넓은 묶음 = A(몸), 나머지 = B(다른 부모), 아주 밝고 옅은 색 = D(배·얼굴). 어느 색도 빠지지 않는다 */
export function autoParts(palette, count = () => 1) {
  const cs = palette.map((h, i) => { const [L, a, b] = toLab(rgbOf(h)); return { i, h, L, C: Math.hypot(a, b), H: Math.atan2(b, a), n: count(h) }; }).filter((c) => c.h !== OUTLINE);
  const dark = cs.filter((c) => c.L <= 0.24), light = cs.filter((c) => c.L > 0.8 && c.C < 0.085), rest = cs.filter((c) => !light.includes(c) && !dark.includes(c));
  const near = (a, b) => { const d = Math.abs(a.H - b.H) % (2 * Math.PI), h = Math.min(d, 2 * Math.PI - d); return (a.C < 0.035 && b.C < 0.035) || (Math.min(a.C, b.C) >= 0.035 && h < 0.62); };
  const seed = rest.reduce((best, c) => { const w = rest.filter((x) => near(c, x)).reduce((s, x) => s + x.n, 0); return !best || w > best.w ? { c, w } : best; }, null)?.c;
  const byL = (l) => l.sort((x, y) => x.L - y.L).map((c) => c.i);
  const out = { A: byL(rest.filter((c) => c === seed || near(seed, c))), B: byL(rest.filter((c) => c !== seed && !near(seed, c))), D: byL(light), dark: dark.map((c) => c.i), auto: true };
  for (const k of ['B', 'D', 'dark']) if (!out[k].length) delete out[k];
  return out;
}

const key = (r, g, b) => (r << 16) | (g << 8) | b;
const NAMES = 'ABCDEFS', LINE = 8, KEEP = 9;   // 점마다 재질 번호: 0 = 바깥, 1~7 = NAMES, 8 = 먹선, 9 = 그대로

/** 스킨 하나를 칠할 준비(색 표·재질 표). 한 번 만들어 여러 장에 씀 */
export function skinKit(palette, parts, look) {
  const at = new Map(), kit = { at, palette, lum: palette.map((h) => toLab(rgbOf(h))[0]), parts, look, tab: {}, tex: {}, out: toLab(rgbOf(OUTLINE)) };
  const named = Object.entries(parts).filter(([m, v]) => NAMES.includes(m) && Array.isArray(v) && v.length);
  for (const [m, idx] of named) place(kit, NAMES.indexOf(m) + 1, idx);
  at.set(key(...rgbOf(OUTLINE)), [LINE, 0]);
  for (const i of parts.dark ?? []) at.set(key(...rgbOf(palette[i])), parts.auto ? [LINE, 0, i] : [LINE, 0]);   // 자동으로 나눈 시트는 외곽선 색과 더 검은 먹색을 가려 둠
  for (const i of parts.keep ?? []) at.set(key(...rgbOf(palette[i])), [KEEP, 1, i]);
  for (const m of NAMES) {
    const own = look[m] ?? (m === 'S' ? look.A : m === 'F' ? look.E ?? look.B : m === 'D' ? look.A : m === 'E' ? look.C : look.B) ?? look.A;
    kit.tab[m] = [rampTable(own), look[m + '2'] ? rampTable(look[m + '2']) : null];
    kit.tex[m] = look.tex?.[m] ?? { A: 'fur', B: 'cloth', C: 'metal', D: 'soft', E: 'gem', F: 'soft', S: 'soft' }[m];
  }
  return kit;
}

/** 키메라: 어두운 덩어리(검은 몸·날개·발)를 어느 재질로 채울지 앞의 몇 장에서 한 번 정해 모든 장에 똑같이 씀(장마다 색이 바뀌어 깜빡이지 않게). frames = [[rgba, w, h], …] */
export function settleFill(kit, frames) {
  kit.votes = new Uint32Array(10);
  for (const [px, w, h] of frames) paintFrame(px, w, h, kit, 0, 0);
  let q = 0; for (let k = 1; k < LINE; k++) if (kit.votes[k] > kit.votes[q]) q = k;
  const filled = kit.votes[q]; delete kit.votes;
  // 까맣거나 흰 몸의 키메라: 가장 넓은 덩어리가 스킨의 으뜸 색을 갖게 한다
  const area = new Uint32Array(10); for (const [px] of frames) for (let i = 0; i < px.length; i += 4) if (px[i + 3]) area[kit.at.get(key(px[i], px[i + 1], px[i + 2]))?.[0] ?? 0]++;
  const swap = (m) => { for (const t of [kit.tab, kit.tex]) [t.A, t[m]] = [t[m], t.A]; kit.main = m; };
  if (area[4] > area[1] + filled && area[4] > area[2]) swap('D');   // 흰 몸(토끼·양): 흰 털에 으뜸 색, 본래 A 자리에 배 색
  else if (q > 1 && filled + (q === 2 ? area[q] : 0) > area[1]) { if (q === 2) swap('B'); else q = 1; }
  if (q) kit.fill = q;
  if (kit.parts.auto) regroup(kit, frames);
  return kit;
}

/** 얼룩 없애기: 어떤 색이 제 묶음보다 이웃 묶음과 훨씬 많이 맞닿고 빛깔도 가까우면(곰 털의 갈색 얼룩, 갈기 그늘) 그 묶음으로 옮긴다. 시트마다 한 번만 정하므로 장마다 흔들리지 않는다 */
function regroup(kit, frames) {
  const pal = kit.palette, L = pal.map((h) => toLab(rgbOf(h))), line = toLab(rgbOf(OUTLINE)), of = pal.map((h) => kit.at.get(key(...rgbOf(h)))?.[0] ?? 0), was = of.slice();
  for (let turn = 0; turn < 2; turn++) {
    const touch = pal.map(() => new Float64Array(10)), far = pal.map(() => new Float64Array(10)), size = new Float64Array(pal.length);
    kit.probe = (mat, pi, ink, w) => { for (let i = w; i < mat.length - w; i++) { const c = pi[i]; if (c < 0 || !mat[i] || mat[i] >= LINE) continue; size[c]++; for (const j of [i - 1, i + 1, i - w, i + w]) { const q = mat[j]; if (!q || q >= LINE || pi[j] === c) continue; const o = pi[j] >= 0 && L[pi[j]] ? L[pi[j]] : line; touch[c][q]++; far[c][q] += Math.hypot(L[c][1] - o[1], L[c][2] - o[2]); } } };
    for (const [px, w, h] of frames) paintFrame(px, w, h, kit, 0, 0);
    delete kit.probe;
    const all = size.reduce((a, b) => a + b, 0), head = kit.main === 'D' ? 4 : kit.main === 'B' ? 2 : 1;
    let moved = false;
    for (let c = 0; c < pal.length; c++) {
      const own = of[c]; if (!own || own >= LINE || !size[c] || (own === head && size[c] > all * 0.1)) continue;   // 몸을 이루는 큰 색은 으뜸 묶음에 둠
      let to = 0; for (let q = 1; q < LINE; q++) if (q !== own && touch[c][q] > touch[c][to]) to = q;
      if (to && touch[c][to] > touch[c][own] * (to === 4 && L[c][0] > 0.64 ? 0.55 : 1.6) && far[c][to] / touch[c][to] < 0.052) { of[c] = to; moved = true; }
    }
    if (!moved) break;
    for (let q = 1; q < LINE; q++) place(kit, q, pal.map((_, i) => i).filter((i) => of[i] === q));
  }
  // 원래 아주 어두운 몸(들소·까마귀)은 밝기를 조금 올려, 짙은 스킨에서도 명암과 얼굴이 묻히지 않게
  const sum = new Float64Array(10), n = new Float64Array(10);
  kit.probe = (mat, pi, ink, w, h, tone) => { for (let i = 0; i < mat.length; i++) if (mat[i] && mat[i] < LINE) { sum[mat[i]] += tone[i]; n[mat[i]]++; } };
  for (const [px, w, h] of frames) paintFrame(px, w, h, kit, 0, 0);
  delete kit.probe;
  kit.raise = Array.from(sum, (v, q) => (n[q] ? Math.min(0.24, Math.max(0, 0.5 - v / n[q])) : 0));
  kit.moved = of.map((q, i) => [i, was[i], q]).filter(([, a, b]) => a !== b);
}
/** 색 번호 묶음을 재질 q에 두고 밝기 단을 다시 셈 */
function place(kit, q, idx) {
  if (!idx.length) return;
  const { palette, parts } = kit, m = NAMES[q - 1], ls = idx.map((i) => toLab(rgbOf(palette[i]))[0]), lo = Math.min(...ls), hi = Math.max(...ls);
  idx.forEach((i, n) => kit.at.set(key(...rgbOf(palette[i])), [q, Math.max(parts.floor?.[m] ?? 0, Math.min(parts.cap?.[m] ?? 1, idx.length === 1 ? 0.62 : parts.auto ? 0.96 - (hi - ls[n]) / Math.max(hi - lo, 0.4) * 0.96 : (ls[n] - lo) / (hi - lo || 1))), i]));
}

/** 재질 결: 밝기를 얼마나 바꿀지(d)와 빛나는 색(e, 0~1 세기·색). u·v = 그 재질 덩어리 가운데 기준 자리, t = 밝기, r = 가장자리에서 안쪽으로 몇 점 */
export const TEX = {
  plain: () => [0],
  soft: (u, v) => [(noise(u * 0.5, v * 0.5) - 0.5) * 0.08],
  // 털: 뒤쪽 아래로 눕는 가는 결 + 군데군데 밝은 털뭉치
  fur: (u, v, t, r) => { const a = u * 0.42 + v * 0.9, b = u * 0.95 - v * 0.38, n = noise(b * 0.8, a * 0.42), c = noise(b * 0.3 + 9, a * 0.13); const k = r < 1.2 ? 0 : 1 - 0.55 * t; return [k * ((n > 0.68 ? 0.12 : n < 0.3 ? -0.12 : 0) + (c - 0.5) * 0.16)]; },
  feather: (u, v, t, r) => { const a = u * 0.8 + v * 0.6, b = v * 0.8 - u * 0.6, q = ((b % 5) + 5) % 5, s = noise(a * 0.6, Math.floor(b / 5) * 3); return [r < 1.2 ? 0 : (q < 1 ? -0.08 : q > 3.6 ? 0.07 : 0) + (s - 0.5) * 0.14]; },
  // 비늘: 엇갈려 쌓인 반달
  scale: (u, v, t, r) => { const row = Math.floor(v / 4), x = ((u + (row & 1) * 2.5) % 5 + 5) % 5 - 2.5, y = v - row * 4, e = Math.hypot(x, (y - 0.4) * 0.8); return [r < 1 ? 0 : e > 2.3 ? -0.2 : y < 1.6 && Math.abs(x) < 1 ? 0.2 : 0.02]; },
  // 금속: 명암 차이를 키우고 비스듬한 반사 띠 + 흰 반짝임
  metal: (u, v, t, r) => { const w = Math.sin((u * 0.55 + v * 0.95) * 0.52 + noise(u * 0.12, v * 0.12) * 3), k = (t - 0.5) * 0.42 + w * 0.13; return [k + (t > 0.62 && w > 0.86 ? 0.4 : 0)]; },
  gold: (u, v, t, r) => { const w = Math.sin((u * 0.4 + v * 0.8) * 0.4 + noise(u * 0.09 + 4, v * 0.09) * 4), k = (t - 0.55) * 0.4 + w * 0.2 + (r > 1 && r < 2.5 ? -0.07 : 0); return [k + (w > 0.9 && t > 0.45 ? 0.32 : 0)]; },
  // 옷감: 결 + 마름모 자수
  cloth: (u, v, t, r) => { const x = ((u % 8) + 8) % 8 - 4, y = (((v + (Math.floor(u / 8) & 1) * 4) % 8) + 8) % 8 - 4, m = Math.abs(x) + Math.abs(y); return [(noise(u * 0.7, v * 0.16) - 0.5) * 0.14 + (r > 1.5 && m === 1 ? 0.13 : 0)]; },
  gem: (u, v, t) => [(t - 0.4) * 0.3, t > 0.5 ? 0.35 : 0.12],
  flame: (u, v, t, r) => [(noise(u * 0.5, v * 0.22) - 0.5) * 0.3 + Math.min(r, 2) * 0.13 - 0.13, 0.25 + t * 0.35],
  // 얼음: 깎인 면마다 밝기가 다르고 모서리가 희게
  ice: (u, v, t, r) => { const [, g, id] = cells(u / 7, v / 8); return [r < 1 ? 0 : g < 0.1 ? 0.26 : (id - 0.5) * 0.34]; },
  // 용암: 식은 바위 조각 사이 틈에서 불빛
  lava: (u, v, t, r) => { const [, g, id] = cells(u / 8 + noise(u * 0.2, v * 0.2) * 0.5, v / 8), hot = r >= 1 && g < 0.13 && noise(u * 0.11 + 5, v * 0.11) > 0.3; return [(id - 0.5) * 0.22, hot ? 1 - g * 3 : 0, true]; },
  // 성운: 구름결 + 크기가 다른 별
  nebula: (u, v, t, r) => { const f = fbm(u * 0.075 + 3, v * 0.075), s = hash(Math.round(u) + 11, Math.round(v) - 7); return [(f - 0.5) * 0.8, r > 1 && s > 0.985 ? 1 : r > 1 && s > 0.965 ? 0.4 : 0, true, f]; },
};

/**
 * 한 장 칠하기. src = 원화 RGBA(w×h), kit = skinKit, lx·ly = 그 장 왼쪽 위의 자리(발밑 가운데 기준), pad = 둘레 여백.
 * 돌려줌 = (w+2pad)×(h+2pad) RGBA. 여백에는 빛무리만 들어간다.
 */
export function paintFrame(src, w, h, kit, lx, ly, pad = 0) {
  const { at, look, parts, tab, tex } = kit, N = w * h, mat = new Uint8Array(N), tone = new Float32Array(N), pi = new Int8Array(N).fill(-1), un = [];
  for (let i = 0; i < N; i++) { if (!src[i * 4 + 3]) continue; const hit = at.get(key(src[i * 4], src[i * 4 + 1], src[i * 4 + 2])); if (hit) { mat[i] = hit[0]; tone[i] = hit[1]; pi[i] = hit[2] ?? -1; } else { mat[i] = KEEP; un.push(i); } }
  const m = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : mat[y * w + x]);
  // 바깥과 닿은 먹선 = 외곽선(그대로). 안쪽 먹선은 나중에 그 재질의 짙은 색으로
  const rimLine = new Uint8Array(N);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mat[y * w + x] === LINE && (!m(x - 1, y) || !m(x + 1, y) || !m(x, y - 1) || !m(x, y + 1))) rimLine[y * w + x] = 1;
  const nearest = (x, y, R) => {   // 둘레에서 가장 많은 재질
    const n = new Uint16Array(10);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const q = m(x + dx, y + dy); if (q && q < LINE) n[q] += 1 + R - Math.max(Math.abs(dx), Math.abs(dy)); }
    let b = 0; for (let q = 1; q < LINE; q++) if (n[q] > n[b]) b = q; return b;
  };
  // 몸을 외곽선 색으로 칠한 키메라(곰·까마귀): 팔다리·얼굴의 선은 그보다 더 검은 먹색이다. 넓게 뭉치지 않은 먹색은 선으로 남겨 생김새를 지킨다
  const ink = new Uint8Array(N);
  if (kit.main && kit.fill) for (let i = 0; i < N; i++) if (mat[i] === kit.fill) tone[i] = 0.44 + tone[i] * 0.56;   // 몸 색(외곽선 색)이 이 묶음의 가장 어두운 단: 원래 밝던 털이 거꾸로 어두워지지 않게
  if (parts.auto) {
    const black = (x, y) => { const i = y * w + x; return m(x, y) === LINE && pi[i] >= 0; };
    const thick = new Uint8Array(N);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (black(x + dx, y + dy)) n++; if (n === 9) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) thick[(y + dy) * w + x + dx] = 1; }
    for (let i = 0; i < N; i++) if (mat[i] === LINE && pi[i] >= 0 && !thick[i]) ink[i] = 1;
  }
  // 외곽선 색 덩어리(검은 발·먼 다리·까마귀 몸): 안쪽이 다 먹선인 점에서 한 점 넓힌 곳까지 채움
  if (!parts.eyes) {
    const core = new Uint8Array(N);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (mat[i] !== LINE || rimLine[i] || ink[i]) continue; let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (m(x + dx, y + dy) === LINE) n++; if (n >= (parts.stripe ? 6 : 8) && !(parts.stripe && (rimLine[i - 1] || rimLine[i + 1] || rimLine[i - w] || rimLine[i + w]))) core[i] = 1; }
    const fill = [];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (mat[i] !== LINE || rimLine[i] || ink[i]) continue; if (core[i] || (!parts.stripe && (core[i - 1] || core[i + 1] || core[i - w] || core[i + w]))) fill.push(i); }
    // 이어진 덩어리는 한 재질로(반만 다른 색이 되지 않게): 덩어리 전체 둘레에서 가장 많이 맞닿은 재질
    const inF = new Uint8Array(N), fixed = parts.stripe ? 7 : parts.fill ? NAMES.indexOf(parts.fill) + 1 : kit.fill ?? 0;
    for (const i of fill) inF[i] = 1;
    for (const i0 of fill) {
      if (inF[i0] !== 1) continue;
      const st = [i0], all = [], n = new Uint32Array(10); inF[i0] = 2;
      while (st.length) { const i = st.pop(), x = i % w, y = (i - x) / w; all.push(i); for (const j of [i - 1, i + 1, i - w, i + w]) if (inF[j] === 1) { inF[j] = 2; st.push(j); } for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) { const q = m(x + a, y + b); if (q && q < LINE) n[q]++; } }
      if (parts.stripe && i0 % w > w * 0.35 && n[4] > n[1] * 0.8) continue;   // 얼굴 흰 털에 둘러싸인 덩어리 = 눈·눈썹: 줄무늬로 칠하지 않음
      let q = fixed; if (!q && parts.prefer) { const p = NAMES.indexOf(parts.prefer) + 1; if (n[p] * 4 >= n.reduce((a, b) => a + b, 0)) q = p; }
      if (!q) { for (let k = 1; k < LINE; k++) if (n[k] > n[q]) q = k; if (kit.votes && q) kit.votes[q] += all.length; if (!q) q = nearest(i0 % w, Math.floor(i0 / w), 12) || 1; }
      for (const i of all) { mat[i] = q; tone[i] = parts.stripe ? 0.5 : parts.prefer === NAMES[q - 1] ? (parts.cap ? 0.4 : 0.2) : kit.main && q === kit.fill ? 0.33 : 0.18; }
    }
  }
  // 한 색이 두 곳에 쓰인 그림(곰 치마 금무늬의 그늘 = 주둥이 색, 구미호 목걸이 = 꼬리 끝 색): 덩어리마다 생김새를 보고 재질을 옮김
  for (const R of parts.move ?? []) {
    const from = NAMES.indexOf(R.from) + 1, set = new Set([R.from, ...(R.with ?? '')].map((c) => NAMES.indexOf(c) + 1)), to = NAMES.indexOf(R.to) + 1, seen = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      if (!set.has(mat[i]) || seen[i]) continue;
      const st = [i], all = [], touch = new Uint16Array(10); let mark = 0, top = 0, sx = 0, sy = 0; seen[i] = 1;
      while (st.length) {
        const j = st.pop(), x = j % w; all.push(j); sx += x; sy += (j - x) / w; if (pi[j] === R.mark) mark++; if (mat[j] === from) top = Math.max(top, tone[j]);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, k = j + dy * w + dx; if (X < 0 || X >= w || k < 0 || k >= N) continue; if (set.has(mat[k])) { if (!seen[k]) { seen[k] = 1; st.push(k); } } else touch[mat[k]]++; }
      }
      let best = 0; for (let q = 1; q < LINE; q++) if (touch[q] > touch[best]) best = q;
      if (R.thin && all.length > 24) { let k = 0; for (const j of all) if (set.has(mat[j - 1]) && set.has(mat[j + 1]) && set.has(mat[j - w]) && set.has(mat[j + w])) k++; if (k > all.length * R.thin) continue; }   // 넓게 뭉친 곳(망토 안감)은 그대로, 갑옷 주름 같은 가는 그늘만 옮김
      if ((R.max && all.length > R.max) || (R.mark != null && mark < all.length * (R.share ?? 0.1)) || (R.dim && top > R.dim) || (R.gem && !all.some((j) => mat[j] !== from)) || (R.right && sx < all.length * w * R.right) || (R.touch && !(best ? R.touch.includes(NAMES[best - 1]) : R.alone && all.length > 3 && sy < all.length * h * R.alone))) continue;
      // 보석이 박힌 장신구에 이어 붙은 귀·꼬리 끝은 빼고: 장신구 색(mark)이 둘레에 드문 점은(보석보다 위쪽이면 더 엄하게) 그대로 둠
      let gy = -1; if (R.gem) for (const j of all) if (mat[j] !== from) { const y = Math.floor(j / w); if (gy < 0 || y < gy) gy = y; }
      const skip = R.gem ? new Set(all.filter((j) => { const x = j % w, y = Math.floor(j / w); let n = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const k = Y * w + X; if (pi[k] === R.mark || (set.has(mat[k]) && mat[k] !== from)) n++; } return n < (y < gy - 4 ? 6 : 3); })) : null;
      for (const j of all) if (mat[j] === from && !skip?.has(j)) { mat[j] = to; if (R.to === 'A') tone[j] *= 0.5; if (R.to === 'C') tone[j] = 0.45 + tone[j] * 0.55; }   // 그늘에 든 금무늬도 금으로 읽히게
    }
  }
  // 곰 머리띠: 원화는 매듭이 외곽선 색이라 끈이 머리띠에서 떨어져 보임 → 가장 가까운 두 점을 같은 천으로 이어 줌
  if (parts.bridge) {
    const q = NAMES.indexOf(parts.bridge) + 1, seen = new Uint8Array(N), blobs = [];
    for (let i = 0; i < N; i++) { if (mat[i] !== q || seen[i]) continue; const st = [i], all = []; seen[i] = 1; while (st.length) { const j = st.pop(), x = j % w; all.push(j); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const k = j + dy * w + dx; if (x + dx >= 0 && x + dx < w && k >= 0 && k < N && mat[k] === q && !seen[k]) { seen[k] = 1; st.push(k); } } } blobs.push(all); }
    blobs.sort((a, b) => b.length - a.length);
    for (const b of blobs.slice(1)) {
      if (b.length < 5) continue;
      let best = 24 * 24, p = null;
      for (const i of b) for (const j of blobs[0]) { const dx = i % w - j % w, dy = Math.floor(i / w) - Math.floor(j / w), d = dx * dx + dy * dy; if (d < best) { best = d; p = [i, j]; } }
      if (!p) continue;
      const [x0, y0, x1, y1] = [p[0] % w, Math.floor(p[0] / w), p[1] % w, Math.floor(p[1] / w)], n = Math.ceil(Math.sqrt(best)) * 2;
      for (let k = 0; k <= n; k++) for (const o of [0, 1]) { const x = Math.round(x0 + (x1 - x0) * k / n), y = Math.round(y0 + (y1 - y0) * k / n) + o, i = y * w + x; if (y < h && mat[i] && !rimLine[i] && mat[i] !== q) { mat[i] = q; tone[i] = o ? 0.2 : 0.45; } }
    }
  }
  // 다른 묶음 한가운데 떨어진 서너 점짜리 티: 둘레 색으로. 먹선에 닿은 점(눈·코·부리)은 생김새라서 그대로 둠
  if (parts.auto) {
    const seen = new Uint8Array(N);
    for (let i0 = 0; i0 < N; i0++) {
      const q = mat[i0]; if (!q || q >= LINE || seen[i0]) continue;
      const st = [i0], all = [], n = new Uint16Array(10); seen[i0] = 1; let line = 0;
      while (st.length) { const i = st.pop(), x = i % w; all.push(i); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = i + dy * w + dx; if (x + dx < 0 || x + dx >= w || j < 0 || j >= N || j === i) continue; if (mat[j] === q) { if (!seen[j]) { seen[j] = 1; st.push(j); } } else if (!mat[j] || mat[j] >= LINE) line++; else n[mat[j]]++; } }
      if (all.length > 7) continue;
      let b = 0; for (let k = 1; k < LINE; k++) if (n[k] > n[b]) b = k;
      const dim = all.every((i) => pi[i] >= 0 && kit.lum[pi[i]] < 0.4);   // 원래 어두운 그늘 점은 눈이 아니라 털의 그늘
      if (b && n[b] > line * (dim ? 0.5 : 6)) for (const i of all) { mat[i] = b; tone[i] = tone[i] * 0.5 + 0.2; }
    }
  }
  for (const i of un) { const x = i % w; mat[i] = nearest(x, (i - x) / w, 3) || 1; tone[i] = 0.5; }
  // 가장자리에서 안쪽으로 몇 점인지(먹선·바깥까지의 거리)
  const dist = new Float32Array(N);
  for (let i = 0; i < N; i++) dist[i] = mat[i] && mat[i] !== LINE ? 99 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!dist[i]) continue; dist[i] = Math.min(dist[i], (x ? dist[i - 1] : 0) + 1, (y ? dist[i - w] : 0) + 1, (x && y ? dist[i - w - 1] : 0) + 1.4, (y && x < w - 1 ? dist[i - w + 1] : 0) + 1.4); }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!dist[i]) continue; dist[i] = Math.min(dist[i], (x < w - 1 ? dist[i + 1] : 0) + 1, (y < h - 1 ? dist[i + w] : 0) + 1, (x < w - 1 && y < h - 1 ? dist[i + w + 1] : 0) + 1.4, (y < h - 1 && x ? dist[i + w - 1] : 0) + 1.4); }
  // 볼록함: 가장자리 거리(둥글게) + 원화 밝기. 3×3으로 한 번 고르게
  const H0 = new Float32Array(N), H = new Float32Array(N);
  for (let i = 0; i < N; i++) if (dist[i]) H0[i] = Math.sqrt(Math.min(dist[i], 7)) * 1.5 + tone[i] * 2.2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; s += H0[Y * w + X]; n++; } H[y * w + x] = s / n; }
  // 재질 덩어리마다 가운데 자리: 무늬를 몸에 붙여, 움직여도 무늬가 흘러가지 않게
  const cx = new Float32Array(10), cy = new Float32Array(10), cn = new Uint32Array(10);
  for (let i = 0; i < N; i++) if (mat[i] && mat[i] < LINE) { const x = i % w; cx[mat[i]] += x; cy[mat[i]] += (i - x) / w; cn[mat[i]]++; }
  for (let q = 1; q < LINE; q++) if (cn[q]) { cx[q] = Math.round(cx[q] / cn[q]); cy[q] = Math.round(cy[q] / cn[q]); }
  if (kit.probe) { kit.probe(mat, pi, ink, w, h, tone); return null; }
  // 자동으로 나눈 시트: 선과 명암이 촘촘한 곳(얼굴·발)은 무늬를 가라앉히고, 넓은 곳의 무늬는 몸의 볼록함을 따라 휘게 함
  let calm = null, bx = null, by = null;
  if (parts.auto) {
    const E = new Float32Array(N), B = new Float32Array(N);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!mat[i] || rimLine[i]) continue; if (mat[i] === LINE) E[i] = 1; else for (const j of [x + 1 < w ? i + 1 : i, y + 1 < h ? i + w : i]) if (mat[j] && mat[j] !== LINE && Math.abs(tone[i] - tone[j]) + (mat[i] !== mat[j] ? 0.5 : 0) > 0.3) E[i] = 0.8; B[i] = Math.sqrt(Math.min(dist[i], 12)) * 3; }
    const blur = (S, R) => { const T = new Float32Array(N), O = new Float32Array(N), n = R * 2 + 1; for (let y = 0; y < h; y++) { let a = 0; for (let x = -R; x < w; x++) { if (x + R < w) a += S[y * w + x + R]; if (x - R - 1 >= 0) a -= S[y * w + x - R - 1]; if (x >= 0) T[y * w + x] = a / n; } } for (let x = 0; x < w; x++) { let a = 0; for (let y = -R; y < h; y++) { if (y + R < h) a += T[(y + R) * w + x]; if (y - R - 1 >= 0) a -= T[(y - R - 1) * w + x]; if (y >= 0) O[y * w + x] = a / n; } } return O; };
    const D = blur(blur(E, 2), 2), F = blur(blur(B, 3), 3);
    calm = new Float32Array(N); bx = new Float32Array(N); by = new Float32Array(N);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; const face = Math.min(1, Math.max(0, (x / w - 0.52) * 10)) * Math.min(1, Math.max(0, (0.52 - y / h) * 12)); calm[i] = Math.min(1, Math.max(0.12, 1.25 - D[i] * 4.2)) * (1 - face * 0.5); bx[i] = (F[y * w + Math.min(w - 1, x + 1)] - F[y * w + Math.max(0, x - 1)]) / 2; by[i] = (F[Math.min(h - 1, y + 1) * w + x] - F[Math.max(0, y - 1) * w + x]) / 2; }
  }
  const lab = new Float32Array(N * 3), glow = new Float32Array(N * 3);
  let lit = false;
  const tall = look.tall ?? 96, hot = (look.hot ?? ['#fff3b0', '#ffb02e', '#ff5a14']).map((c) => toLab(rgbOf(c))), star = (look.stars ?? ['#ffffff', '#bfe9ff', '#ffe9a6', '#ffc4ee']).map((c) => toLab(rgbOf(c)));
  const rim = look.rim && toLab(rgbOf(look.rim)), back = look.back && toLab(rgbOf(look.back)), trim = look.trim;
  const put = (i, L, k = 1) => { for (let c = 0; c < 3; c++) lab[i * 3 + c] += (L[c] - lab[i * 3 + c]) * k; };
  const shine = (i, L, k) => { const c = toRgb(L); for (let q = 0; q < 3; q++) glow[i * 3 + q] = Math.max(glow[i * 3 + q], lin(c[q]) * k); lit = true; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, q = mat[i];
    if (!q) continue;
    if (q === KEEP) { put(i, toLab([src[i * 4], src[i * 4 + 1], src[i * 4 + 2]])); continue; }
    if (q === LINE) continue;
    const M = NAMES[q - 1], X = x + lx, Y = y + ly, u = x - cx[q], v = y - cy[q], r = dist[i] - 1;
    const gx = (H[y * w + Math.min(w - 1, x + 1)] - H[y * w + Math.max(0, x - 1)]) / 2, gy = (H[Math.min(h - 1, y + 1) * w + x] - H[Math.max(0, y - 1) * w + x]) / 2;
    const nl = 1 / Math.hypot(gx, gy, 1.15), light = (gx * 0.5 + gy * 0.72 + 1.15 * 0.48) * nl;   // 빛은 왼쪽 위 앞
    const t0 = tone[i], K = calm ? calm[i] : 1, W0 = calm ? 5 : 0, Z = calm && tex[M] === 'lava' ? 0.72 : 1;
    let [d, e = 0, special, f = 0] = (TEX[tex[M]] ?? TEX.plain)(W0 ? (u - bx[i] * W0) * Z : u, W0 ? (v - by[i] * W0) * Z : v, t0, r);
    if (calm) { d *= K * (0.55 + Math.min(1, Math.max(0, light)) * 0.6); if (e && K < 0.72) e = 0; d += Math.max(-0.2, Math.min(0.2, -(bx[i] * 0.55 + by[i] * 0.85) * -0.32)); }
    let t = t0 * 0.8 + 0.12 + (kit.raise?.[q] ?? 0) * (1 - t0 * 0.6) + (look.lift?.[M] ?? 0) + (light - 0.48) * 0.34 + d;
    const [T1, T2] = tab[M];
    t = Math.min(1, Math.max(0, t));
    const ti = Math.round(t * (TONES - 1));
    put(i, T1[ti]);
    if (T2) { const k = special && f ? Math.min(1, Math.max(0, (f - 0.36) * 3.2)) : Math.min(1, Math.max(0, (1 + Y / tall) * 1.2 - 0.1)); put(i, T2[ti], Math.round(k * BANDS) / BANDS); }
    if (e) {
      if (tex[M] === 'lava') { const c = hot[e > 0.85 ? 0 : e > 0.7 ? 1 : 2]; put(i, c); shine(i, c, 0.5); }
      else if (tex[M] === 'nebula') { const c = star[Math.floor(hash(X + 5, Y) * star.length)]; put(i, c, e); if (e === 1) shine(i, c, 0.4); }
      else shine(i, T1[Math.min(TONES - 1, ti + 4)], e * 0.42);
    }
    // 옷자락 끝단: 먹선 바로 위 두 점에 금실 무늬
    if (trim && trim.on === M && r < 2 && (m(x, y + 1) === LINE || m(x, y + 2) === LINE) && m(x, y - 3) === q) put(i, tab[trim.by ?? 'C'][0][m(x, y + 1) === LINE ? 13 : ((X % 4) + 4) % 4 < 2 ? 21 : 9]);
    // 위쪽 가장자리 빛 · 아래 오른쪽 되비침
    if (rim && r < 1 && rimAt(x, y - 1) && !m(x, y - 2)) put(i, rim, 0.85); else if (rim && r < 1 && rimAt(x - 1, y) && !m(x - 2, y)) put(i, rim, 0.4);
    if (back && r < 1 && ((rimAt(x + 1, y) && !m(x + 2, y)) || (rimAt(x, y + 1) && !m(x, y + 2)))) put(i, back, 0.5);
  }
  // 개구리 임금의 물방울: 원화는 희기만 한 덩어리 → 빛나는 물 구슬로(넓게 뭉친 흰 점만)
  if (parts.orb != null) {
    const seen = new Uint8Array(N), water = ['#1f5fa8', '#2f8fd8', '#63c4f2', '#b4ecff', '#ffffff'].map((c) => toLab(rgbOf(c)));
    for (let i0 = 0; i0 < N; i0++) {
      if (pi[i0] !== parts.orb || seen[i0] || !mat[i0]) continue;
      const st = [i0], all = []; seen[i0] = 1; let x0 = w, x1 = 0, y0 = h;
      while (st.length) { const i = st.pop(), x = i % w, y = (i - x) / w; all.push(i); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < N && !seen[j] && pi[j] === parts.orb && mat[j]) { seen[j] = 1; st.push(j); } }
      if (all.length < 60) continue;
      const R = (x1 - x0 + 1) / 2, ox = x0 + R - 0.5, oy = y0 + R - 0.5;
      for (const i of all) { const x = (i % w - ox) / R, y = (Math.floor(i / w) - oy) / R, r = Math.hypot(x, y), g = Math.hypot(x + 0.38, y + 0.42); put(i, water[g < 0.26 ? 4 : r > 0.86 ? 3 : g < 0.62 ? 2 : g < 1.12 ? 1 : 0]); }
    }
  }
  function rimAt(x, y) { return x >= 0 && y >= 0 && x < w && y < h && rimLine[y * w + x]; }
  // 먹선: 바깥은 원화 외곽선, 안쪽은 맞닿은 재질의 가장 짙은 색과 섞어 부드럽게
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (mat[i] !== LINE) continue;
    put(i, kit.out);
    if (rimLine[i]) continue;
    const q = nearest(x, y, 1); if (q) { const D = tab[NAMES[q - 1]][0][0]; put(i, [Math.min(D[0], 0.3) * 0.92, D[1], D[2]], 0.62); }
  }
  const W = w + pad * 2, out = new Uint8ClampedArray(W * (h + pad * 2) * 4);
  for (let i = 0; i < N; i++) { if (!mat[i]) continue; const x = i % w, y = (i - x) / w, o = ((y + pad) * W + x + pad) * 4, c = toRgb([lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2]]); out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = 255; }
  // 빛 번짐: 빛나는 점 둘레 3점까지 더하기
  if (lit) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!mat[i]) continue; let a = 0, b = 0, c = 0;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const X = x + dx, Y = y + dy, d2 = dx * dx + dy * dy; if (d2 > 10 || X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = (Y * w + X) * 3; if (!(glow[j] || glow[j + 1] || glow[j + 2])) continue; const k = 0.17 / (1 + d2 * 0.55); a += glow[j] * k; b += glow[j + 1] * k; c += glow[j + 2] * k; }
    if (a + b + c < 0.004) continue;
    const o = ((y + pad) * W + x + pad) * 4, z = mat[i] === LINE ? 0.7 : 1; out[o] = gam(lin(out[o]) + a * z); out[o + 1] = gam(lin(out[o + 1]) + b * z); out[o + 2] = gam(lin(out[o + 2]) + c * z);
  }
  // 전설 스킨: 외곽선 밖 두 점의 옅은 빛무리
  if (pad && look.halo) { const c = rgbOf(look.halo); for (let y = 0; y < h + pad * 2; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4; if (out[o + 3]) continue; let best = 9; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (m(x - pad + dx, y - pad + dy)) best = Math.min(best, dx * dx + dy * dy); if (best > 5) continue; out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = best <= 1 ? 120 : best <= 2 ? 70 : 30; } }
  return out;
}

/** 칠해지지 않고 원래 색으로 남은 점 수(시험용): 먹선·keep을 뺀 원화 점 가운데 재질이 없는 것 */
export const leftoverColors = (palette, parts) => palette.map((h, i) => i).filter((i) => palette[i] !== OUTLINE && !Object.values(parts).some((v) => Array.isArray(v) && v.includes(i)));
