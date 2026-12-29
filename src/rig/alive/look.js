// 변종 졸개의 색(2026-12-25): 그림·동작은 그대로 두고 색판(pal)만 속성 색으로 갈아 끼움 → 도트가 뭉개지지 않고 그림 자료도 늘지 않음.
// 몸에서 가장 넓은 색 갈래만 바꾸고, 무기·옷·눈처럼 색이 다른 자리는 남김. Phaser 없는 순수 코드(시험 tests/enemyKin.test.js)
import { bytes } from './aliveData.js';
/** 속성마다: h 색상(도) · s 채도 · l 밝기 더하기 · hi 밝은 자리의 색상(없으면 h) · pale 흰 몸에 스미는 정도 */
export const LOOKS = {
  fire: { h: 12, s: .62, l: -.02, hi: 40, pale: .62 }, water: { h: 199, s: .5, l: .13, hi: 190, pale: .42 }, grass: { h: 104, s: .29, l: -.03, hi: 80, pale: .5 }, thunder: { h: 224, s: .37, l: -.05, hi: 51, pale: .55 },
  moon: { h: 274, s: .32, l: 0, hi: 300, pale: .5 }, earth: { h: 26, s: .34, l: -.13, hi: 36, pale: .6 }, light: { h: 42, s: .62, l: .04, hi: 50, pale: .7 },
};
const hsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)), h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; };
const rgb = ([h, s, l]) => { const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2, k = Math.floor(h / 60) % 6; return [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][k].map((v) => Math.round((v + m) * 255)); };
const gap = (a, b) => { const d = ((a - b) % 360 + 540) % 360 - 180; return d; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** 색판 → 속성 색판. use = 색마다 그림에서 차지하는 칸 수 */
export function recolor(pal, use, el) {
  const L = LOOKS[el]; if (!L) return pal;
  const H = pal.map(hsl), n = use.reduce((a, b) => a + b, 0) || 1, col = H.map(([, s, l], i) => (s * Math.min(1, 4 * l * (1 - l)) > .13 && l > .1 ? use[i] : 0));
  // 몸 색 갈래: 가까운 색상(±45도)끼리 모았을 때 가장 넓은 쪽
  let main = null, most = 0; H.forEach(([h], i) => { if (!col[i]) return; const w = H.reduce((a, [q], j) => a + (Math.abs(gap(q, h)) <= 45 ? col[j] : 0), 0); if (w > most) { most = w; main = h; } });
  const white = H.reduce((a, [, s, l], i) => a + (i && !col[i] && l > .42 ? use[i] : 0), 0) / n, body = most / n >= .16;      // 흰·잿빛 몸(해골·석상·눈사람)인가
  return pal.map((c, i) => {
    const [h, s, l] = H[i]; if (!i || l < .11) return c;
    const hi = l > .68 ? clamp((l - .68) / .16) : 0, th = Math.abs(gap(L.hi, L.h)) > 90 ? (hi > .45 ? L.hi : L.h) : L.h + gap(L.hi, L.h) * hi;      // 번개처럼 먼 색은 섞지 않고 갈아탐(사이에 초록이 끼지 않게)
    if (col[i]) { const d = gap(h, main); if (Math.abs(d) > 62 && use[i] / n < .2) return c; return rgb([(th + clamp(d, -40, 40) * .3 + 360) % 360, clamp(s * .35 + L.s * .75), clamp(l + L.l * (1 - Math.abs(2 * l - 1)), .1, .95)]); }
    if (l > .92 && use[i] / n < .05 && body) return c;      // 눈·이빨의 흰빛은 그대로
    const p = (white > .25 ? 1 : .45) * L.pale; return rgb([(th + 360) % 360, clamp(L.s * p * 1.15), clamp(l + L.l * .6 * (1 - Math.abs(2 * l - 1)) - (l > .7 ? .13 * white : 0), .1, .96)]);
  });
}
/** 그 졸개의 속성 변종 도트(한 번 만들어 두고 다시 씀) */
export function lookDot(dot, el) {
  const o = dot?.alive; if (!o || !LOOKS[el]) return dot; const M = o._looks ??= {}; if (M[el]) return M[el];
  const at = bytes(o.atlas), use = o.pal.map(() => 0); for (let i = 0; i < at.length; i++) if (at[i] < use.length) use[at[i]]++;
  return M[el] = { ...dot, sheet: dot.sheet + '~' + el, alive: { ...o, id: o.id + '~' + el, pal: recolor(o.pal, use, el), from: o, _dot: null, _looks: null, _ranks: null } };
}
/** 난이도 옷을 입은 보스(1 하드 · 2 하드코어·신계): 그림·동작은 같고 색판만 다름. 옷이 없으면 보통 모습 */
export function wearDot(dot, tier) {
  const o = dot?.alive, pal = o?.wear?.['t' + tier] ?? (tier === 2 ? o?.wear?.t1 : null); if (!pal) return dot; const M = o._wear ??= {};
  return M[tier] ??= { ...dot, sheet: dot.sheet + '_t' + tier, alive: { ...o, id: `${o.id}_t${tier}`, pal, from: o, _dot: null, _wear: null, _ranks: null } };
}
