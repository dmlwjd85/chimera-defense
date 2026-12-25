// 시그니처 필살기의 전장판(2026-12-25): 컷 없이 바로 나갈 때(자주 쓰는 필살기)와 컷이 끝난 뒤 전장에서 보여 주는 부분.
// 무대판(ultActs.js)과 같은 그림·같은 시계를 쓰고 크기만 줄임. 규칙(구멍·장판·날려 보내기)은 logic/ultimates.js, 상태 그림은 ultfx.js
import { ACTS, PACK, DOT, packKey, fxCell } from './ultActs.js';
import { ease, clamp, mix } from './stormInk.js';
import { sfx } from './sfx.js';
import { vibe } from './feel.js';
import { facing, toward } from './battleLine.js';

const { sin, cos, PI, max, min, atan2, hypot, floor } = Math;
const T01 = (s, a, b) => clamp((s - a) / (b - a)), E = (s, a, b) => ease((s - a) / (b - a)), back = (p) => { const q = clamp(p) - 1; return 1 + 2.7 * q ** 3 + 1.7 * q ** 2; }, out = (p) => 1 - (1 - clamp(p)) ** 3;
const FOOT = 34, ok = (v) => !!v?.c?.scene;

/** 몸이 옮겨 다니는 필살기의 길: (초, 처음 자리 [x, y], 적 한가운데 [x, y], 방향) → [x, y]. 없으면 제자리 */
const PATH = {
  bison: (s, a, c, d) => { const far = [c[0] + d * 40, mix(a[1], c[1], .5)], go = E(s, .6, 1.36), home = E(s, 1.72, 2.25); return [mix(mix(a[0], far[0], go), a[0], home), mix(mix(a[1], far[1], go), a[1], home)]; },
  frog: (s, a, c) => { const go = E(s, .42, 1.1), up = sin(PI * T01(s, .4, 1.21)) * 150, h = E(s, 1.55, 2.05); return [mix(mix(a[0], c[0], go), a[0], h), mix(mix(a[1], c[1], go), a[1], h) - up - 70 * sin(PI * T01(s, 1.55, 2.05))]; },
  tiger: (s, a, c, d) => { const go = E(s, .32, .6), n = [c[0] - d * 88, c[1]], h = E(s, 1.72, 2.12); return [mix(mix(a[0], n[0], go), a[0], h), mix(mix(a[1], n[1], go), a[1], h)]; },
  wolf: (s, a, c, d) => { const G = [a, [c[0] + d * 120, c[1] - 40], [c[0] - d * 110, c[1] - 74], [c[0] + d * 110, c[1] + 26], [c[0] - d * 120, c[1] + 18], [c[0] + d * 104, c[1]]], q = (s - .36) / .12, i = clamp(floor(q) / 4) * 4; if (s < .36) return a; if (s >= .96) { const h = E(s, 1.55, 1.92); return [mix(G[5][0], a[0], h), mix(G[5][1], a[1], h)]; } const p = ease(q - i); return [mix(G[i][0], G[i + 1][0], p), mix(G[i][1], G[i + 1][1], p)]; },
  eagle: (s, a) => [a[0], a[1] - 46 * E(s, .3, .7) * (1 - E(s, 1.6, 1.95))],
};
const Z = .42 * DOT;      // 전장 크기(무대의 0.42배)

// F = 도구, s = 초, m = { x, y 발밑, d 방향, h 머리 높이 }, f = 적들 [{ x, y }], c = 적 한가운데, p = 우리 편
const FIELD = {
  bear: (F, s, m, f) => { F.shake(.68, 8); F.at(.68, () => { sfx('slam'); vibe(24); }); F.fx('shock', s - .68, m.x, m.y + 2, { s: 1.15, L: 'low' }); F.fx('dust', s - .68, m.x - 40, m.y, {}); F.fx('dust', s - .7, m.x + 46, m.y, { f: 1 }); F.at(.76, () => sfx('alphaHit')); for (let i = 0; i < 4; i++) F.fx('roar', s - .76 - i * .17, m.x + m.d * 48, m.y - 74, { s: 1 + i * .25, f: m.d < 0 }); for (const [i, e] of f.entries()) F.fx('dust', s - .9 - i * .06, e.x - 12 * m.d, e.y, { s: .6 }); },
  dog: (F, s, m) => { [.27, .55, .98].forEach((t, i) => { F.shake(t, [3, 4, 8][i]); F.at(t, () => { sfx(i === 2 ? 'alphaHit' : 'hit'); vibe(i === 2 ? 22 : 8); }); for (let k = 0; k < (i === 2 ? 3 : 1); k++) F.fx('bark', s - t - k * .13, m.x + m.d * 44, m.y - [84, 68, 74][i], { s: (i === 2 ? 1.5 : 1) + k * .2, f: m.d < 0 }); }); },
  bison: (F, s, m, f, c, p, v) => { F.at(.6, () => { sfx('gust'); vibe([12, 20, 12, 20, 20]); }); F.fx('dust', s - .18, m.x - 26 * m.d, m.y, { s: .7 }); F.fx('dust', s - .38, m.x - 26 * m.d, m.y, { s: .7 }); if (s > .56 && s < 1.7) for (const [i, [dx, dy]] of [[-112, -34], [-128, 32]].entries()) F.echo(v, m.d * dx, dy, .5 * min(1, (s - .56) * 6, (1.7 - s) * 5), 0x8fd0ff, i); if (s > .6 && s < 1.5) for (let k = 0; k < 3; k++) { const q = (s * 2.2 + k / 3) % 1; F.fx('dust', q * .48, m.x - m.d * (46 + 46 * q), m.y + (k - 1) * 14, { s: .8 }); } F.shake(1.0, 7); F.fx('burst', s - .95, c.x, c.y - 44, { s: 1.7 }); F.fx('shock', s - 1.41, m.x + 30 * m.d, m.y, { s: 1, L: 'low' }); F.shake(1.41, 8); },
  bighorn: (F, s, m) => { F.shake(.47, 4); F.shake(.95, 9); F.at(.95, () => { sfx('slam'); sfx('shield'); vibe(26); }); F.fx('gring', s - .47, m.x + 12 * m.d, m.y, { s: .8, L: 'low' }); F.fx('shock', s - .95, m.x + 12 * m.d, m.y, { s: 1.2, L: 'low' }); F.fx('gring', s - 1, m.x + 60 * m.d, m.y, { s: 1.4, L: 'low' }); },
  ant: (F, s, m, f, c, p, v) => { if (s > .1 && s < 1.85) for (const [i, [dx, dy]] of [[-62, -26], [-70, 28], [-118, 2]].entries()) F.echo(v, m.d * dx, dy, .85 * min(1, (s - .1) * 7, (1.85 - s) * 6), 0xd8a878, i); for (const t of [.45, .67, .89]) F.at(t, () => { sfx('slash'); vibe(8); }); F.at(1.29, () => { sfx('slam'); vibe(28); }); F.shake(1.29, 9); for (const [i, e] of f.entries()) { [-26, 0, 27].forEach((dx, k) => { const t = 1.3 + i * .05 + k * .03; F.fx('spear', 0, e.x + dx, e.y + 6 + (k === 1) * 8, { s: 1 + .12 * (k === 1), up: back(T01(s, t, t + .12)) * (1 - T01(s, 1.85, 2.02)), L: 'mid', d: e.y + (k === 1 ? 14 : -3), r: (k - 1) * .06 }); }); F.fx('dust', s - 1.3 - i * .05, e.x, e.y + 4, { s: .75 }); } },
  frog: (F, s, m, f, c) => { F.fx('dust', s - .42, m.hx, m.hy, { s: .9 }); if (s > .6 && s < 1.21) F.oval(c.x, c.y, 60 + 110 * T01(s, .6, 1.2), .16 + .24 * T01(s, .6, 1.2)); F.at(1.21, () => { sfx('slam'); vibe(44); }); F.shake(1.21, 13); F.fx('splash', s - 1.21, c.x, c.y, { s: 1.7, L: 'low' }); F.fx('gring', s - 1.21, c.x, c.y, { s: 1.7, L: 'low' }); F.fx('splash', s - 1.28, c.x, c.y + 6, { s: 1.15 }); for (let i = 0; i < 9; i++) { const q = T01(s, 1.22, 1.95), a = -PI / 2 + (i - 4) * .26, w = 230 + (i * 83) % 110; F.fx('coin', s + i * .05, c.x + cos(a) * w * q, c.y - 30 + sin(a) * w * q + 330 * q * q, { s: .8, a: q > 0 && q < 1 ? 1 : 0 }); } },
  tiger: (F, s, m, f, c) => { [[.57, 1.0, 1], [.73, 1.1, 0], [.92, 1.6, 1]].forEach(([t, z, g], i) => { F.at(t, () => { sfx(i === 2 ? 'alphaHit' : 'slash'); vibe(i === 2 ? 30 : 12); }); F.shake(t, i === 2 ? 11 : 5); F.fx('claw', s - t, c.x, c.y - 44, { s: z, f: !g === m.d > 0 }); }); F.at(1.18, () => sfx('alphaSwing')); for (let i = 0; i < 3; i++) F.fx('roar', s - 1.18 - i * .15, m.x + m.d * 48, m.y - 62, { s: 1 + i * .25, f: m.d < 0 }); },
  wolf: (F, s, m, f, c, p, v) => { if (s > .34 && s < 1) for (let k = 0; k < 3; k++) { const w = m.path?.(s - .03 * (k + 1)); if (w) F.echo(v, w[0] - v.c.x, w[1] - v.c.y, .5 - .13 * k, 0x8f9cff, k, true); } if (m.path) for (let k = 0; k < 5; k++) { const t = .36 + k * .12, A = m.path(t + .001), B = m.path(t + .119), r = atan2(B[1] - A[1], B[0] - A[0]); F.at(t, () => { sfx('slash'); vibe(6); }); F.fx('cut', s - t, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - 6, { r, s: hypot(B[0] - A[0], B[1] - A[1]) / 380 }); } F.at(1.45, () => { sfx('alphaHit'); vibe(34); }); F.shake(1.45, 11); for (let k = 0; k < 4; k++) F.fx('slash', s - 1.45 - k * .04, c.x, c.y - 40, { r: k * .9 - 1, s: 1.05, f: k % 2 }); F.fx('mburst', s - 1.46, c.x, c.y - 42, { s: 1.5 }); },
  eagle: (F, s, m, f) => { F.dark(.42 * T01(s, .3, .7) * (1 - T01(s, 1.6, 1.95))); F.fx('gust', s - .33, m.x, m.y - 20, { r: -PI / 2, L: 'low' }); [1.04, 1.28, 1.44].forEach((t, i) => { const e = f[i % max(1, f.length)]; if (!e) return; F.at(t, () => { sfx('slam'); vibe(18); }); F.shake(t, 8); if (i === 2) F.glare(t); F.fx(i % 2 ? 'bolt2' : 'bolt', s - t, e.x, e.y + 4, { s: 1.45, sx: i === 2 ? 1.6 : 1.2 }); F.fx('bburst', s - t, e.x, e.y - 14, { s: i === 2 ? 1.6 : 1.2 }); }); },
  crow: (F, s, m, f, c) => { const on = T01(s, .82, .9) * (1 - T01(s, 1.5, 1.62)), mx = m.x + m.d * 32, my = m.y - 82; F.dark(.3 * T01(s, .2, .6) * (1 - T01(s, 1.6, 1.9))); F.fx('sun', s, m.x, m.y - 62, { s: 1.05 * back(T01(s, .26, .74)) * (1 - T01(s, 1.7, 1.95)), r: s * .7, L: 'low' }); F.at(.82, () => { sfx('alphaSwing'); vibe([30, 15, 30, 15, 30]); }); if (on) { const e = f.reduce((a, q) => (m.d * (q.x - a.x) > 0 ? q : a), c), L = max(140, hypot(e.x - mx, e.y - 40 - my) + 70), r = atan2(e.y - 40 - my, e.x - mx), n = Math.ceil(L / 72); for (let i = 0; i < n; i++) F.fx('beam', s + i * .013, mx + cos(r) * i * (L / n), my + sin(r) * i * (L / n), { sx: L / n / 80.6, sy: .62 * on * (1 + .08 * sin(s * 90)), r }); F.fx('beamhead', s, mx, my, { s: .8 * on }); F.shake(.82, 4, .75); } for (const [i, e] of f.entries()) { F.fx('flame', s - .95 - i * .1, e.x - 14, e.y + 2, { s: .9 }); F.fx('flame', s - 1.05 - i * .1, e.x + 18, e.y + 5, { s: .75 }); F.fx('boom', s - 1.55 - i * .08, e.x, e.y - 18, { s: .85 }); F.at(1.55 + i * .08, () => sfx('slam')); } },
  fox: (F, s, m, f, c) => { F.dark(.3 * T01(s, .1, .5) * (1 - T01(s, 1.75, 2))); for (let i = 0; i < 9; i++) { const t = .32 + i * .055, a = PI * (1.12 - i * .155), g = E(s, 1 + i * .012, 1.16 + i * .012), hx = m.x + cos(a) * 82, hy = m.y - 66 - sin(a) * 60; F.fx('orb', s + i * .07, mix(hx, c.x, g), mix(hy + 3 * sin(s * 6 + i), c.y - 50, g) - 40 * sin(PI * g), { s: .82 * back(T01(s, t, t + .14)), a: g < 1 ? 1 : 0 }); } F.at(1.06, () => { sfx('alphaSwing'); vibe([20, 15, 20, 15, 20]); }); F.fx('tornado', s, c.x + 5 * sin(s * 7), c.y + 8, { s: 1.0 * back(T01(s, 1.06, 1.3)) * (1 - T01(s, 1.8, 1.98)), a: .85 }); for (const [i, e] of f.entries()) F.fx('fflame', s - 1.15 - i * .1, e.x, e.y + 4, { s: .8 }); F.fx('pburst', s - 1.82, c.x, c.y - 50, { s: 1.6 }); F.shake(1.08, 6); F.shake(1.82, 7); },
  snake: (F, s, m, f, c) => { F.dark(.36 * T01(s, .1, .5) * (1 - T01(s, 1.6, 1.9))); F.at(.95, () => { sfx('alphaHit'); vibe(26); }); F.glare(.95); F.fx('gring', s - .95, m.x + 20 * m.d, m.y - 70, { s: .8, tint: 0xc8fff0 }); for (const [i, e] of f.entries()) F.fx('seaspout', s + i * .1, e.x, e.y + 6, { s: .72 * sin(PI * T01(s, 1.05 + i * .07, 1.8 + i * .05)), a: .82 }); F.at(1.62, () => sfx('slam')); F.fx('splash', s - 1.62, c.x, c.y, { s: 1.5 }); F.shake(1.62, 7); },
  rabbit: (F, s, m) => { [[.33, .8, 3], [.63, .9, 4], [1.17, 1.6, 11]].forEach(([t, z, q], i) => { F.at(t, () => { sfx(i === 2 ? 'slam' : 'hit'); vibe(i === 2 ? 34 : 9); }); F.shake(t, q); F.fx('gring', s - t, m.x + 40 * m.d, m.y, { s: z, L: 'low', tint: 0xc8d0ff }); F.fx('mburst', s - t, m.x + 44 * m.d, m.y - 6, { s: z * .8 }); }); },
  monkey: (F, s, m, f, c, p, v) => { F.at(.58, () => { sfx('gust'); vibe(10); }); f.slice(0, 3).forEach((e, i) => { const t = .76 + i * .06, x = e.x - m.d * 82, y = e.y + (i - 1) * 8; if (s > t + .05 && s < 1.86) F.echo(v, x - v.c.x, y - FOOT - v.c.y, 1, null, i); F.fx('poof', s - t, x, y - 16, { s: .85 }); F.fx('poof', s - 1.84 - i * .03, x, y - 16, { s: .75 }); for (let k = 0; k < 2; k++) { const q = T01(s, 1.0 + i * .08 + k * .16, 1.2 + i * .08 + k * .16); if (q > 0 && q < 1) F.fx('gooball', s, mix(x + 20 * m.d, e.x, q), mix(y - 60, e.y - 14, q) - 34 * sin(PI * q), { s: .85, f: m.d < 0 }); F.at(1.2 + i * .08 + k * .16, () => sfx('hit')); } }); },
  rooster: (F, s, m, f, c, p) => { F.at(.5, () => { sfx('alphaSwing'); vibe([24, 20, 40]); }); for (let i = 0; i < 5; i++) F.fx('gring', s - .55 - i * .16, m.x + 36 * m.d, m.y - 86, { s: .55 + i * .07, r: -.35 * m.d, sy: 1.8 }); F.fx('sun', s, m.x - 10 * m.d, m.y - 80, { s: .95 * back(T01(s, .5, .9)) * (1 - T01(s, 1.7, 2)), r: s * .5, L: 'low' }); for (const [i, q] of p.entries()) { F.fx('gring', s - .9 - i * .08, q.x, q.y + 2, { s: .7, L: 'low', tint: 0xc8f08a }); for (let k = 0; k < 3; k++) { const u = T01(s, .95 + i * .08 + k * .12, 1.6 + i * .08 + k * .12); F.fx('cross', k % 2 ? .1 : 0, q.x - 20 + k * 20, q.y - 40 - 56 * u, { s: .85, a: u > 0 && u < 1 ? sin(PI * u) : 0 }); } F.at(.95 + i * .1, () => { if (i < 3) sfx('heal'); }); } for (let i = 0; i < 9; i++) { const u = T01(s, .7 + i * .05, 1.9 + i * .03); F.fx('feather', s + i, m.x - 120 + i * 46 + 12 * sin(s * 3 + i), m.y - 190 + 190 * u, { s: .8, r: sin(s * 2.4 + i) * .8, a: u > 0 && u < 1 ? sin(PI * u) : 0 }); } },
  grasshopper: (F, s, m, f, c, p) => { F.at(.37, () => { sfx('slam'); vibe(18); }); F.shake(.37, 6); F.fx('dust', s - .37, m.x - 52, m.y, { s: .9 }); F.fx('gring', s - .37, m.x - 52, m.y, { s: 1.1, L: 'low', tint: 0xc8f08a }); const e = p.reduce((a, q) => (q.x > a.x ? q : a), { x: m.x + 200, y: m.y }); for (let i = 0; i < 10; i++) { const u = T01(s, .56 + i * .09, 1.25 + i * .09); F.fx('note', (i % 3) * .1, mix(m.x + 20, e.x + 30, u), mix(m.y - 80, e.y - 84, u) + 22 * sin(u * 7 + i % 3), { s: .9, r: .25 * sin(s * 9 + i), a: u > 0 && u < 1 ? min(1, 5 * u, 5 * (1 - u)) : 0 }); } for (const t of [.6, 1.08]) F.at(t, () => sfx('heal')); F.at(1.48, () => { sfx('victory'); vibe(20); }); for (const [k, q] of p.entries()) { F.fx('gring', s - .75 - k * .1, q.x, q.y + 2, { s: .6, L: 'low', tint: 0xffe58a }); for (let i = 0; i < 6; i++) { const u = T01(s, 1.48 + k * .04, 2.1 + k * .04), a = -PI / 2 + (i - 2.5) * .42; F.fx('paper', (i % 4) * .1, q.x + cos(a) * 80 * out(u * 1.4), q.y - 60 + sin(a) * 70 * out(u * 1.4) + 70 * u * u, { s: 1.3, r: s * 9 + i, a: u > 0 ? 1 - u : 0 }); } } },
};

export class UltField {
  /** o.low·o.high = 이펙트를 담을 통(동작 도감처럼 전장이 아닌 곳: 소리·흔들림 없이 통 안의 자리로 그림) */
  constructor(sc, o = null) { this.sc = sc; this.o = o; this.list = []; this.pool = { low: [], high: [] }; this.used = { low: 0, high: 0 }; this.g = sc.add.graphics().setDepth(39); o?.low.add(this.g); this.pow = 0; }
  can(u, kind) { return !!(FIELD[kind] && (u.kind === 'chimera' || u.stage === 'spirit') && this.sc.textures.exists(packKey('base')) && (!PACK[kind] || this.sc.textures.exists(packKey(PACK[kind])))); }
  /** 노릴 적: 규칙이 고른 적(ultFx 사건) → 없으면 맞은 적 → 표적 → 화면의 적. 날아가 있는 적은 빼고 */
  foes(hit, one, all, seq) {
    const on = (q) => ok(q) && !q.away && !((q.eRef?.awayLeft ?? 0) > 0), fx = this.sc.ultfx?.pending?.get?.(seq)?.fx, V = [...this.sc.eViews.values()].filter((q) => on(q) && !q.dying);
    for (const L of [all ? V : [], (fx?.eids ?? fx?.enemies ?? []).map((i) => this.sc.eViews.get(i)).filter(on), hit.filter(on), on(one) ? [one] : [], V]) if (L.length) return L.slice(0, 6); return [];
  }
  /** 필살기 시작. after = 컷을 본 뒤(닿는 순간부터 짧게). 돌려줌 = 닿기까지 몇 ms(그림 시계 기준). own = 몸동작 그림에 닿는 때가 새겨져 있음(뱀처럼 아직 옛 도트면 아님) */
  start(kind, u, v, foes, pals, after) {
    const act = ACTS[kind], s0 = after ? max(0, act.hit - .12) : 0, r = v.rig?.inst, own = r?.ultClip?.(kind), clip = own ?? ['ult', 'skill', 'attack'].find((n) => r?.anims?.[n]) ?? null, home = [v.c.x, v.c.y], n = foes.length;
    const c = n ? [foes.reduce((a, q) => a + q.c.x, 0) / n, foes.reduce((a, q) => a + q.c.y, 0) / n] : [v.c.x + 220 * facing(v), v.c.y], d = toward(v.c.x, c[0], facing(v));
    if (r && clip) { r.timeScale = 1; r.play(clip); if (r.cur && s0) r.cur.t = s0; }
    v.lunge = v.kick = v.dash = v.wind = v.drive = null;
    const P = !after && PATH[kind], q = { kind, uid: u.uid, v, r, clip, foes, pals, s: s0, last: s0, T: act.T + .1, path: P ? (s) => P(s, home, c, d) : null, home, c, d, done: new Set() };
    if (P) v.dive = { segs: [], i: 0, t: 0, path: () => (q.over || q.s > act.T - .1 ? null : q.path(q.s)) };
    this.list = this.list.filter((o) => o.v !== v || (o.over = true, false)); this.list.push(q); this.own = !!own; return (act.hit - s0) * 1000;
  }
  clear() { this.list.length = 0; this.used.low = this.used.high = 0; this.age?.clear(); this.g.clear(); for (const L of ['low', 'high']) for (const im of this.pool[L]) im.setVisible(false); }
  tick(dt) {
    this.used.low = this.used.high = 0; this.g.clear(); this.pow = 0;
    if (this.sc.state?.phase === 'fight') this.marks(this.sc.state, dt);
    for (const q of this.list) {
      const cur = q.r?.cur; q.s = q.clip && cur && (cur.name ?? cur.clip?.name) === q.clip ? max(q.s, cur.t) : q.s + dt; const was = q.last; q.last = q.s; if (!ok(q.v) || q.s >= q.T || this.sc.state?.phase !== 'fight') { q.over = true; continue; } const v = q.v, s = q.s; this.q = q; this.was = was;
      const at = (w) => ({ x: w.c.x, y: w.c.y + FOOT, v: w }), f = q.foes.filter((w) => ok(w) && !w.away).map(at), p = q.pals.filter(ok).map(at), c = f.length ? { x: f.reduce((a, e) => a + e.x, 0) / f.length, y: f.reduce((a, e) => a + e.y, 0) / f.length } : { x: q.c[0], y: q.c[1] + FOOT };
      FIELD[q.kind](this, s, { x: v.c.x, y: v.c.y + FOOT, hx: q.home[0], hy: q.home[1] + FOOT, d: q.d, path: q.path }, f, c, p, v);
    }
    this.list = this.list.filter((q) => !q.over); for (const L of ['low', 'high']) this.pool[L].forEach((im, i) => { if (i >= this.used[L]) im.setVisible(false); });
    if (this.pow > .2 && !this.o) this.sc.cameras.main.shake(50, this.pow * .0009, true);
  }
  /** 그 필살기가 아직 닿기 전인가(구멍·장판·깃발은 닿는 순간부터 보임) */
  before(...kinds) { return this.list.some((q) => !q.over && kinds.includes(q.kind) && q.s < ACTS[q.kind].hit); }
  busy(uid) { return this.list.some((q) => !q.over && q.uid === uid); }
  /** 그 캐릭터의 필살기가 향하는 쪽(1 오른쪽 · -1 왼쪽) */
  dirOf(uid) { return this.list.find((q) => !q.over && q.uid === uid)?.d ?? null; }
  has(name) { return !!fxCell(this.sc.textures, name, 0); }
  /** 규칙이 도는 동안 남아 있는 것: 달 구멍·끈끈이·축제 깃발 */
  marks(s, dt) {
    this.age ??= new Map(); const now = this.sc.time.now / 1000, seen = new Set(), grow = (k) => { seen.add(k); const a = (this.age.get(k) ?? 0) + dt; this.age.set(k, a); return a; };
    if (this.has('hole') && !this.before('rabbit')) for (const e of s.enemies) { const v = this.sc.eViews.get(e.eid); if (!(e.pitLeft > 0) || e.hp <= 0 || !ok(v) || v.away) continue; const a = grow('p' + e.eid); this.fx('hole', a, v.c.x, v.c.y + FOOT + 2, { s: 1.05 * min(1, e.pitLeft / .25), L: 'low' }); }
    for (const z of s.ultZones ?? []) {
      const k = clamp(z.left / .5);
      if (z.kind === 'sticky' && this.has('goo') && !this.before('monkey')) for (const e of s.enemies) { const v = this.sc.eViews.get(e.eid); if (e.hp <= 0 || (e.awayLeft ?? 0) > 0 || !ok(v)) continue; this.fx('goo', grow('g' + e.eid), v.c.x, v.c.y + FOOT + 2, { s: 1.05 * k, L: 'low' }); }
      if (z.kind === 'flag' && this.has('flag') && !this.before('grasshopper')) { const v = this.sc.uViews.get(z.by); if (ok(v)) this.fx('flag', now, v.c.x - 52, v.c.y + FOOT + 2, { s: .95, up: k * back(T01(grow('f'), 0, .22)), L: 'low' }); }
    }
    for (const k of this.age.keys()) if (!seen.has(k)) this.age.delete(k);
  }
  image(L) { const k = this.o && L === 'low' ? 'low' : 'high', P = this.pool[k]; let im = P[this.used[k]++]; if (!im) { im = this.sc.add.image(0, 0, '__DEFAULT'); P.push(im); this.o?.[k].add(im); } return im.setVisible(true); }
  fx(name, age, x, y, o = {}) {
    if (o.a === 0 || o.s === 0) return; const c = fxCell(this.sc.textures, name, age); if (!c) return; const k = Z * (o.s ?? 1), im = this.image(o.L);
    im.setTexture(c.key, c.id).setOrigin(o.f ? 1 - c.ox : c.ox, c.oy).setFlipX(!!o.f).setScale(o.sx != null && o.s == null ? o.sx * Z : k * (o.sx ?? 1), o.sy != null && o.s == null ? o.sy * Z : k * (o.sy ?? 1)).setRotation(o.r ?? 0).setAlpha(o.a ?? 1).setDepth(o.L === 'low' ? 41 : o.L === 'mid' ? o.d : 1602); if (o.tint != null) im.setTint(o.tint); else im.clearTint();
    if (o.up != null) { const h = c.h * clamp(o.up); im.setCrop(0, 0, c.w, h).setPosition(x, y + (c.h - h) * im.scaleY); } else im.setCrop().setPosition(x, y);
  }
  /** 그 캐릭터와 똑같이 움직이는 분신·잔상 */
  echo(v, dx, dy, a, tint, i, fill = false) {
    const sp = v.rig?.view?.sprite; if (!sp || a <= 0) return; const im = this.image('low'), b = v.rig.view.container ?? v.c, w = b.getWorldTransformMatrix(), R = this.o?.low, q = R ? R.scaleX : 1, sx = w.a / q; void i;
    im.setTexture(sp.texture.key, sp.frame.name).setCrop().setOrigin(sp.originX, sp.originY).setFlipX(sp.flipX !== sx < 0).setScale(sp.scaleX * abs1(sx), sp.scaleY * abs1(sx)).setRotation(sp.rotation).setAlpha(a).setPosition((w.tx - (R?.x ?? 0)) / q + sp.x * abs1(sx) + dx, (w.ty - (R?.y ?? 0)) / q + sp.y * abs1(sx) + dy).setDepth((v.c.depth ?? v.c.y) + dy * .9 - 1); if (tint == null) im.clearTint(); else if (fill) im.setTintFill(tint); else im.setTint(tint);
  }
  at(t, fn) { const q = this.q; if (q.s >= t && !q.done.has(t) ) { q.done.add(t); if (this.was <= t + .06 && !this.o) fn(); } }
  shake(t, pow, len = .3) { const p = (this.q.s - t) / len; if (p >= 0 && p < 1) this.pow = max(this.pow, pow * (1 - p)); }
  dark(a) { if (a > 0) this.g.fillStyle(0x060a1e, a).fillRect(-20, 56, 1320, 548); }
  glare(t) { const p = (this.q.s - t) / .1; if (p >= 0 && p < 1) this.g.fillStyle(0xe8f6ff, .5 * (1 - p)).fillRect(-20, 56, 1320, 548); }
  oval(x, y, w, a) { this.g.fillStyle(0x04101a, a).fillEllipse(x, y, w * 2, w * .5); }
}
const abs1 = (n) => Math.abs(n) || 1;
