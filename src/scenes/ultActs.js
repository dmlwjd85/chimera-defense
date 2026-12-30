// 영물·키메라 시그니처 필살기 무대(2026-12-25 "필살기도 가서 박치기 하는 거밖에 없던데 역할에 따라 시그니처 필살기를 맞게").
// 종마다 한 편의 짧은 장면: 탱커 = 포효·땅 울림·방패 벽으로 우리 편을 지킴 / 딜러 = 베기·낙뢰·광선·회오리 / 서포터 = 구멍·끈끈이·새벽빛·깃발.
// 여기는 그림만(규칙은 logic/ultimates.js). 몸동작은 tools/alive/signa.py, 이펙트 그림은 tools/ultfx/make.py. 때(초)는 셋이 같은 시계를 씀.
import { ULT_FX } from './ultFxMeta.js';
import { ROLE_FX } from './roleFxMeta.js';   // 역할 박자(tools/ultfx/roles.py)
import { REACT_FX } from './reactFxMeta.js';   // 이어치기 자연 반응(tools/ultfx/react.py)
import { ease, clamp, mix } from './stormInk.js';
import { titleStyle } from './ui.js';
import { sfx } from './sfx.js';
import { vibe } from './feel.js';

const { sin, cos, PI, abs, max, min, round, floor, hypot, atan2 } = Math;
const T01 = (s, a, b) => clamp((s - a) / (b - a)), E = (s, a, b) => ease((s - a) / (b - a)), bump = (s, a, b) => (s > a && s < b ? sin(PI * (s - a) / (b - a)) : 0);
const out = (p) => 1 - (1 - clamp(p)) ** 3, back = (p) => { const q = clamp(p) - 1; return 1 + 2.7 * q ** 3 + 1.7 * q ** 2; };
const NIGHT = 0x070a1e, WHITE = 0xffffff;

/** 종 → 이펙트 묶음(public/assets/fx/ult/<묶음>.webp) */
export const PACK = { bear: 'taunt', dog: 'bark', bighorn: 'wall', ant: 'spears', frog: 'quake', tiger: 'roar', wolf: 'slash', eagle: 'thunder', crow: 'beam', fox: 'whirl', snake: 'gaze', rabbit: 'pit', monkey: 'sticky', rooster: 'dawn', grasshopper: 'flag' };
export const packKey = (g) => 'ultfx-' + g;
/** 이 종들의 필살기 이펙트를 불러올 차례에 넣음 / 판이 끝나면 치움 */
export function queueUltFx(sc, ids) { const L = [...new Set(ids.map((k) => PACK[k]).filter(Boolean))]; for (const g of L.length ? ['base', ...L] : []) if (!sc.textures.exists(packKey(g))) sc.load.image(packKey(g), `assets/fx/ult/${g}.webp`); }
export function dropUltFx(sc) { for (const k of sc.textures.getTextureKeys()) if (k.startsWith('ultfx-')) sc.textures.remove(k); }
export const DOT = 2;      // 이펙트 그림 한 점 = 무대에서 두 칸(캐릭터 도트와 같은 굵기)
const STAY = new Set(['hole', 'goo']);      // 다 벌어진 뒤 그대로 남는 것
const FX = {};      // 이름 → { key, ms, loop, at }
for (const [g, M] of Object.entries({ ...ULT_FX, ...ROLE_FX, ...REACT_FX })) for (const [n, m] of Object.entries(M)) (FX[n] ??= []).push({ g, key: packKey(g), ...m });
/** 이펙트 이름·나이(초) → 쓸 그림 칸. 아직 못 받았거나 끝났으면 null */
export function fxCell(textures, name, age) {
  const m = FX[name]?.find((q) => textures.exists(q.key)); if (!m || age < 0) return null;
  let k = floor(age * 1000 / m.ms); if (!m.loop && k >= m.at.length) { if (!STAY.has(name)) return null; k = m.at.length - 1; }
  const j = k % m.at.length, id = name + j, c = m.at[j], t = textures.get(m.key);
  if (!t.has(id)) { t.setFilter(1); t.add(id, 0, c[0], c[1], c[2], c[3]); }
  return { key: m.key, id, ox: -c[4] / c[2], oy: -c[5] / c[3], w: c[2], h: c[3] };
}

/** 무대 도구: 매 장면 다시 놓는 방식(남은 그림은 숨김) */
class Stage {
  constructor(sc, root, cast) {
    this.sc = sc; Object.assign(this, cast); this.s = 0; this.done = new Set(); this.words = [];
    this.world = sc.add.container(0, 0); root.add(this.world);
    const add = (o) => { this.world.add(o); return o; };
    this.bg = cast.bgKey ? add(sc.add.image(640, 360, cast.bgKey).setDisplaySize(1500, 844)) : null;
    this.sky = add(sc.add.graphics()); this.low = add(sc.add.container(0, 0)); this.back = add(sc.add.graphics()); this.actors = add(cast.actors);
    this.high = add(sc.add.container(0, 0)); this.ink = add(sc.add.graphics()); this.talk = add(sc.add.container(0, 0));
    this.pool = { low: [], high: [], mid: [] }; this.used = { low: 0, high: 0, mid: 0 };
    this.view = sc.add.graphics(); root.add(this.view);      // 카메라와 상관없이 화면 전체를 덮는 것(번쩍·어둠)
  }
  begin(s) { this.s = s; this.used.low = this.used.high = this.used.mid = 0; for (const g of [this.sky, this.back, this.ink, this.view]) g.clear(); this.sh = 0; this.cz = 1; this.cx = 640; this.cy = 366; this.cr = 0; this.wi = 0; }
  /** 이펙트 한 장. o = { s 크기, r 기울기, a, f 좌우 뒤집기, L 'low'(뒤)·'high'(앞)·'mid'(캐릭터 사이, d 깊이), tint, add, up 땅에서 솟은 정도 0~1, sx, sy } */
  fx(name, age, x, y, o = {}) {
    const c = fxCell(this.sc.textures, name, age); if (!c || o.a === 0) return false;
    const L = o.L ?? 'high', P = this.pool[L]; let im = P[this.used[L]++];
    if (!im) { im = this.sc.add.image(0, 0, c.key, c.id); (L === 'mid' ? this.actors : this[L]).add(im); P.push(im); }
    const k = (o.s ?? 1) * DOT; im.setVisible(true).setTexture(c.key, c.id).setOrigin(o.f ? 1 - c.ox : c.ox, c.oy).setFlipX(!!o.f).setScale(k * (o.sx ?? 1), k * (o.sy ?? 1)).setRotation(o.r ?? 0).setAlpha(o.a ?? 1).setBlendMode(o.add ? 1 : 0);
    if (o.tint != null) im.setTint(o.tint); else im.clearTint();
    if (o.up != null) { const h = c.h * clamp(o.up); im.setCrop(0, 0, c.w, h); im.setPosition(x, y + (c.h - h) * k * (o.sy ?? 1)); } else { im.setCrop(); im.setPosition(x, y); }
    im.zz = o.d ?? 0; return true;
  }
  end() {
    for (const L of ['low', 'high', 'mid']) this.pool[L].forEach((im, i) => { if (i >= this.used[L]) im.setVisible(false); });
    this.actors.sort('zz'); for (let i = this.wi; i < this.words.length; i++) this.words[i].setVisible(false);
    const s = this.s, j = this.sh, z = this.cz; this.world.setScale(z).setRotation(this.cr).setPosition(640 - this.cx * z + j * sin(s * 97), 366 - this.cy * z + j * cos(s * 83));
  }
  cam(z, x = 640, y = 366, r = 0) { this.cz = z; this.cx = x; this.cy = y; this.cr = r; }
  shake(at, pow, len = .35) { const p = (this.s - at) / len; if (p >= 0 && p < 1) this.sh = max(this.sh, pow * (1 - p) ** 1.6); }
  rumble(a, b, pow) { if (this.s > a && this.s < b) this.sh = max(this.sh, pow); }
  /** 때가 되면 한 번만 */
  at(t, name, fn) { if (this.s >= t && !this.done.has(name)) { this.done.add(name); fn(); } }
  hush(col, a) { if (a > 0) this.sky.fillStyle(col, a).fillRect(-400, -300, 2080, 1320); }
  flash(at, col = WHITE, len = .16, a = .85) { const p = (this.s - at) / len; if (p >= 0 && p < 1) this.view.fillStyle(col, a * (1 - p)).fillRect(0, 0, 1280, 720); }
  shade(x, y, w, a = .42) { this.back.fillStyle(0x0a0a18, a).fillEllipse(x, y + 4, w, w * .17, 32); }
  /** 앞으로 쏠리는 속도선 */
  rush(col, a, dir = 1) { if (a <= 0) return; for (let i = 0; i < 34; i++) { const x = (((i * 337 + dir * this.s * (2300 + i % 5 * 400)) % 1700) + 1700) % 1700 - 210, y = 130 + (i * 107) % 470; this.back.lineStyle(i % 3 + 1.5, i % 4 ? col : WHITE, a * (.25 + (i % 3) * .2)).lineBetween(x, y, x + 110 + i % 6 * 40, y); } }
  /** 한가운데로 모이는 집중선 */
  focus(x, y, col, a, r = 300) { if (a <= 0) return; const j = floor(this.s * 24); for (let i = 0; i < 46; i++) { const q = i * .1366 * 1 + ((i * 7 + j * 3) % 5) * .02, r0 = r + ((i * 53 + j * 31) % 90), w = 5 + (i * 13 + j) % 9; this.ink.fillStyle(col, a * (.35 + (i % 3) * .2)).fillTriangle(x + cos(q) * r0, y + sin(q) * r0 * .8, x + cos(q) * 1100 - sin(q) * w, y + sin(q) * 1100 + cos(q) * w, x + cos(q) * 1100 + sin(q) * w, y + sin(q) * 1100 - cos(q) * w); } }
  /** 만화 글자: 톡 튀어나와 떨다가 사라짐 */
  word(at, len, text, x, y, size, col, r = -.08) {
    const p = (this.s - at) / len; if (p < 0 || p >= 1) return; let t = this.words[this.wi++];
    if (!t) { t = this.sc.add.text(0, 0, '', titleStyle(64, '#ffffff', { stroke: '#1c1024', strokeThickness: 12 })).setOrigin(.5); this.talk.add(t); this.words.push(t); }
    if (t._w !== text) { t.setText(text); t._w = text; } if (t._c !== col) { t.setColor(col); t._c = col; }
    const k = size / 64 * (p < .14 ? .5 + .75 * p / .14 : p < .24 ? 1.25 - .25 * (p - .14) / .1 : 1); t.setVisible(true).setPosition(x + 2 * sin(this.s * 71), y + 2 * cos(this.s * 63)).setScale(k).setRotation(r).setAlpha(p > .78 ? (1 - p) / .22 : 1);
  }
  /** 캐릭터 놓기. o = { k 크기, a, r 몸 가운데를 축으로 돌기, sx, sy, f 왼쪽 보기, fill 한 색으로, tint, crop 아래를 땅에 묻은 정도 0~1, t 흐르는 빠르기, d 깊이 } */
  put(A, x, y, dt, o = {}) {
    if (!A) return; const k = o.k ?? 1; A.rig.view.update(dt * (o.t ?? 1)); const sp = A.rig.view.sprite, r = o.r ?? 0, H = A.size * k * .5, F = o.f ? -1 : 1;
    A.box.setVisible((o.a ?? 1) > 0).setAlpha(o.a ?? 1).setScale(A.base * k * (o.sx ?? 1) * F, A.base * k * (o.sy ?? 1)).setRotation(r).setPosition(x + sin(r) * H, y - H + cos(r) * H + (o.crop ? o.crop * H * 2 : 0)); A.box.zz = o.d ?? y;
    if (sp && !!o.add !== !!A.lit) { A.lit = !!o.add; sp.setBlendMode(o.add ? 1 : 0); }
    if (sp) { if (o.fill != null) sp.setTintFill(o.fill); else if (o.tint != null) sp.setTint(o.tint); else if (A.dyed) sp.clearTint(); A.dyed = o.fill != null || o.tint != null; if (o.crop > 0) { const h = sp.frame.height; const up = max(4, h * min(1, sp.originY) - o.crop * H * 2 / max(.01, A.base * k * sp.scaleY)), pad = A.rig.view.pad; if (pad?.bury) pad.bury(up); else sp.setCrop(0, 0, sp.frame.width, up); A.cropped = true; } else if (A.cropped) { const pad = A.rig.view.pad; if (pad?.bury) pad.bury(0); else sp.setCrop(); A.cropped = false; } }
  }
  /** 뒤에 어리는 커다란 넋: 주인공과 똑같이 움직이는 큰 그림자 */
  soul(A, x, y, dt, k, col, a) { if (A) this.put(A, x, y, dt, { k, a, tint: col, add: true, d: -900 }); }
}

const FOE = [[905, 508], [1012, 556], [1108, 500]], PAL = [[250, 500], [150, 552], [70, 498]];
const foes = (S) => S.foes.map((A, i) => ({ A, i, x: FOE[i][0] + (S.foes.length === 1 ? 45 : 0), y: FOE[i][1] }));
const pals = (S) => S.pals.map((A, i) => ({ A, i, x: PAL[i][0], y: PAL[i][1] }));
const hurt = (S, f, t) => S.at(t, 'hurt' + f.i + t, () => f.A.play('hit'));

// ── 한 종에 한 편. T = 길이(초), hit = 규칙의 타격이 나가는 때, stop = [멈칫하는 때, 길이], cast = 부르는 배우 수, night = 어둡게 시작
export const ACTS = {
  // 곰: 우뚝 서서 땅을 울리고 포효. 뒤에 거대한 곰의 넋이 함께 울부짖음 — 적은 모두 곰만 노려보고, 우리 편은 막 안에서 안전
  bear: { T: 2.2, hit: .78, stop: [.68, .09], cast: { foes: 3, pals: 2, ghosts: 1 }, paint(S, s, dt) {
    const roar = T01(s, .72, .8) * (1 - T01(s, 1.6, 1.8)), x = 470, y = 566, z = E(s, .3, .5); S.cam(mix(mix(1.2, 1.34, E(s, 0, .3)), 1, z), mix(470, 640, z), mix(446, 366, z), roar * .006 * sin(s * 60)); S.hush(0x2a1408, .5 * T01(s, 0, .3)); S.shake(.68, 24, .4); S.rumble(.76, 1.6, 6);
    S.soul(S.ghosts[0], 400, 640, dt, 1.2 + .85 * out(T01(s, .4, .9)), 0xffa040, .62 * T01(s, .44, .7) * (1 - T01(s, 1.65, 1.95)));
    for (const p of pals(S)) { S.shade(p.x, p.y, 120); S.put(p.A, p.x, p.y, dt, { t: 1 }); } S.fx('dome', s, 160, 580, { s: .9 * back(T01(s, .95, 1.2)), a: .95 * T01(s, .95, 1.05) * (1 - T01(s, 2, 2.2)), L: 'high' });
    S.shade(x, y, 250); S.put(S.hero, x, y, dt, { k: 1.06 }); S.at(.68, 'slam', () => { sfx('slam'); vibe(30); }); S.at(.76, 'roar', () => sfx('alphaHit')); S.fx('shock', s - .68, x + 30, y + 10, { s: 1.25, L: 'low' }); S.fx('dust', s - .68, x - 120, y + 8, { s: 1 }); S.fx('dust', s - .7, x + 170, y + 12, { s: 1.1, f: 1 });
    for (let i = 0; i < 5; i++) S.fx('roar', s - .76 - i * .17, x + 125, y - 175, { s: 1 + i * .15 }); S.focus(x + 60, y - 170, 0xffd27a, .5 * roar, 420); S.word(.76, .95, '크아아아앙!!', 640, 200, 78, '#ffd84d');
    for (const f of foes(S)) { const h = T01(s, .82 + f.i * .05, 1.05 + f.i * .05), d = 78 * out(h) + roar * 5 * sin(s * 50 + f.i); hurt(S, f, .82 + f.i * .05); S.shade(f.x + d, f.y, 130); S.put(f.A, f.x + d, f.y, dt, { r: .13 * h * (1 - T01(s, 1.6, 1.85)), t: s > 1.05 && s < 1.6 ? .25 : 1 }); if (h > 0 && s < 1.6) S.fx('dust', (s * 1.3 + f.i * .15) % .48, f.x + d - 40, f.y + 6, { s: .5, a: .8 }); const m = back(T01(s, 1.2 + f.i * .08, 1.42 + f.i * .08)); S.fx('mark', 0, f.x + d + 34, f.y - f.A.size * 1.02, { s: .62 * m, r: .1 * sin(s * 20) }); }
  } },
  // 개(케르베로스): 세 머리가 차례로 왕! 왕! 크아앙! — 짖을 때마다 적이 펄쩍 뛰고, 약한 친구에게 방패와 회복
  dog: { T: 2.2, hit: .98, stop: [.98, .08], cast: { foes: 3, pals: 2, ghosts: 0 }, paint(S, s, dt) {
    const B = [[.27, -205, 62, '왕!'], [.55, -165, 78, '왕!!'], [.98, -165, 104, '크르르왕!!!']], x = 450, y = 572; S.hush(0x2c0810, .55 * T01(s, 0, .25)); let z = 1.14; for (const [t] of B) { S.shake(t, t > .9 ? 22 : 11, .3); z += .05 * bump(s, t - .02, t + .2); } S.cam(z - .14 * E(s, .7, .9), mix(560, 640, E(s, .7, .9)), mix(400, 366, E(s, .7, .9))); S.rumble(1, 1.55, 5);
    for (const p of pals(S)) { S.shade(p.x, p.y, 120); S.put(p.A, p.x, p.y - 26 * abs(sin(6 * T01(s, 1.35, 1.95) * PI / 2)) * (p.i === 0), dt); } if (s > 1.25) { S.fx('dome', s, pals(S)[0]?.x ?? 250, 540, { s: .5 * back(T01(s, 1.25, 1.45)), a: 1 - T01(s, 2, 2.2) }); for (let i = 0; i < 4; i++) S.fx('cross', 0, 215 + i * 26, 470 - 90 * T01(s, 1.3 + i * .08, 1.95 + i * .08) - i % 2 * 26, { s: .75, a: bump(s, 1.3 + i * .08, 2.02 + i * .05) }); }
    S.shade(x, y, 230); S.put(S.hero, x, y, dt, { k: .98 });
    B.forEach(([t, h, w, word], i) => { S.at(t, 'b' + i, () => { sfx(i === 2 ? 'alphaHit' : 'hit'); vibe(i === 2 ? 28 : 12); }); for (let k = 0; k < (i === 2 ? 4 : 1); k++) S.fx('bark', s - t - k * .13, x + 105, y + h, { s: (i === 2 ? 1.35 : .85) + k * .2, r: (i - 1) * -.1 }); S.word(t, i === 2 ? .85 : .42, word, i === 2 ? 850 : 690 - 20 * i, i === 2 ? 200 : 270 - i * 40, w, ['#ffd0a0', '#ffb070', '#ff6a5a'][i], [-.14, .1, -.05][i]); S.flash(t, 0xff3a2a, .12, i === 2 ? .5 : .25); });
    S.focus(x + 60, y - 180, 0xff6a4a, .5 * bump(s, .98, 1.6), 430);
    for (const f of foes(S)) { let hop = 0, d = 0; B.forEach(([t], i) => { hop += [46, 60, 34][i] * bump(s, t + .04 + f.i * .02, t + .27 + f.i * .02); d += [16, 20, 62][i] * out(T01(s, t + .04, t + .3)); hurt(S, f, t + .04); }); S.shade(f.x + d, f.y, 130 - hop); S.put(f.A, f.x + d + (s > 1 && s < 1.5 ? 4 * sin(s * 60 + f.i) : 0), f.y - hop, dt, { r: .1 * T01(s, 1, 1.15) * (1 - T01(s, 1.5, 1.7)), t: s > 1.15 && s < 1.5 ? .3 : 1 }); S.fx('mark', 0, f.x + d + 30, f.y - f.A.size * 1.02 - hop, { s: .62 * back(T01(s, 1.3 + f.i * .07, 1.5 + f.i * .07)), r: .1 * sin(s * 20) }); }
  } },
  // 들소: 땅을 긁다가 — 푸른 들소 떼와 함께 화면을 가로질러 적을 하늘로 날려 버림
  bison: { T: 2.35, hit: .95, stop: [1.41, .08], cast: { foes: 3, pals: 0, ghosts: 4 }, paint(S, s, dt) {
    const run = E(s, .58, 1.36), x = mix(300, 900, run) + 50 * E(s, 1.36, 1.7), y = 548; S.cam(mix(1.22, 1, E(s, .55, .8)), mix(400, 640, E(s, .55, .8)), mix(440, 366, E(s, .55, .8))); S.hush(0x10203c, .35 * T01(s, 0, .3)); S.rumble(.62, 1.4, 7); S.shake(1.41, 24, .45); S.rush(0x9fd8ff, .55 * bump(s, .55, 1.6)); S.word(.68, .72, '두두두두두두!', 560, 205, 74, '#9fe4ff', -.05);
    for (const t of [.12, .32]) { S.at(t + .06, 'paw' + t, () => sfx('gust')); S.fx('dust', s - t - .06, x - 60, y + 10, { s: .7, f: 1 }); }
    S.at(.6, 'go', () => { sfx('slam'); vibe([20, 40, 20, 40, 30]); }); S.ghosts.forEach((G, i) => { const t = .62 + i * .1, gx = mix(-260, 1620, T01(s, t, t + 1.02)), gy = [470, 590, 500, 620][i]; S.at(0, 'g' + i, () => G.play('run', 'move')); S.shade(gx, gy, 190, .3 * (gx > -200)); S.put(G, gx, gy, dt, { k: [.86, 1.12, .94, 1.2][i], a: gx > -240 && gx < 1600 ? .8 : 0, tint: 0x8fd0ff, t: 1.25 }); for (let k = 0; k < 3; k++) { const q = (s * 1.7 + k * .33 + i * .2) % 1; if (gx > -200 && gx < 1650) S.fx('dust', q * .48, gx - 120 - q * 130, gy + 8, { s: .62, a: .9, L: i % 2 ? 'high' : 'low' }); } });
    S.shade(x, y, 240); S.put(S.hero, x, y, dt, { k: 1.16 }); if (s > .6 && s < 1.5) for (let k = 0; k < 4; k++) { const q = (s * 2 + k * .25) % 1; S.fx('dust', q * .48, x - 130 - q * 110, y + 8, { s: .8 }); } S.fx('shock', s - 1.41, x + 110, y + 6, { s: 1.1, L: 'low' }); S.fx('burst', s - 1.41, x + 150, y - 150, { s: 1.5 });
    for (const f of foes(S)) { const t = .98 + f.i * .13, p = T01(s, t, t + .95), a = f.i % 2 ? 1 : .55; hurt(S, f, t); if (!p) S.shade(f.x, f.y, 130); const fx = f.x + 330 * a * p + 40, fy = f.y - 900 * p + 260 * p * p; S.at(t, 'hitb' + f.i, () => sfx('hit')); S.fx('burst', s - t, f.x + 10, f.y - 80, { s: 1.05 }); if (p < 1) S.put(f.A, p ? fx : f.x, p ? fy : f.y, dt, { r: p * (13 + f.i * 2), k: 1 - .62 * p, d: 900, t: .4 }); else S.put(f.A, 0, 0, 0, { a: 0 }); S.fx('mark', .2, 860 + f.i * 170, 178 + f.i % 2 * 34, { s: 1.2 * bump(s, t + .9, t + 1.2), r: s * 3 }); }
  } },
  // 큰뿔양: 쿵, 쿠웅 — 땅에서 황금 방패가 줄줄이 솟고, 달려든 적은 부딪혀 튕겨 나감
  bighorn: { T: 2.2, hit: .96, stop: [.95, .08], cast: { foes: 2, pals: 2, ghosts: 0 }, paint(S, s, dt) {
    const x = 450, y = 572, W = [[640, 494], [672, 552], [704, 610]]; S.cam(mix(1.2, 1, E(s, .1, .3)), mix(480, 640, E(s, .1, .3)), mix(440, 366, E(s, .1, .3))); S.hush(0x2c1c04, .42 * T01(s, 0, .3)); S.shake(.47, 11, .3); S.shake(.95, 24, .45); S.shake(1.28, 12, .25); S.shake(1.47, 14, .25);
    S.at(.47, 's1', () => { sfx('hit'); vibe(12); }); S.at(.95, 's2', () => { sfx('slam'); vibe(34); }); S.at(1.0, 'sh', () => sfx('shield')); S.fx('gring', s - .47, x + 40, y + 8, { s: .8, L: 'low' }); S.fx('shock', s - .95, x + 40, y + 8, { s: 1.35, L: 'low' }); S.fx('gring', s - 1, x + 200, y + 8, { s: 1.5, L: 'low' }); S.word(.47, .34, '쿵!', 640, 270, 62, '#ffe58a', .08); S.word(.95, .5, '쿠우웅!!', 830, 205, 86, '#ffd84d');
    for (const p of pals(S)) { S.shade(p.x + 20, p.y, 120); S.put(p.A, p.x + 20, p.y, dt); } S.shade(x, y, 220); S.put(S.hero, x, y, dt, { k: .96 });
    W.forEach(([wx, wy], i) => { const t = .97 + i * .07, up = back(T01(s, t, t + .17)), j = 7 * (bump(s, 1.28, 1.42) * (i === 0) + bump(s, 1.47, 1.62) * (i > 0)); S.fx('dust', s - t, wx, wy + 4, { s: .75, L: 'mid', d: wy + 1 }); S.fx('rampart', 0, wx - j, wy, { s: .78, up, L: 'mid', d: wy }); const g = T01(s, 1.12 + i * .08, 1.4 + i * .08); if (g > 0 && g < 1) S.ink.fillStyle(WHITE, .7 * sin(PI * g)).fillTriangle(wx - 62 + 124 * g, wy - 300, wx - 34 + 124 * g, wy - 300, wx - 84 + 124 * g, wy - 40); });
    foes(S).slice(0, 2).forEach((f, i) => { const t = [1.28, 1.47][i], go = E(s, t - .34, t), p = T01(s, t, t + .55), wy = [508, 588][i], wx = [786, 836][i], fx = p ? wx + 300 * out(p) : mix(1140 + i * 70, wx, go); S.at(.6, 'r' + i, () => f.A.play('run', 'move', 'walk')); S.at(t, 'cl' + i, () => { f.A.play('hit'); sfx('guard'); vibe(18); }); S.shade(fx, wy, 130); S.put(f.A, fx, wy - 130 * sin(PI * min(1, p * 1.05)), dt, { r: p * 6.6 * (p < 1), t: s < t ? 1.5 : .6 }); S.fx('burst', s - t, wx - 48, wy - 105, { s: 1.1 }); S.word(t, .45, ['챙!', '까앙!'][i], wx + 10, wy - 235, 58, '#fffbe0', [.12, -.1][i]); });
  } },
  // 개미: 창 든 병사들이 발맞춰 하나! 둘! 셋! — 창을 땅에 꽂으면 적 발밑에서 창 숲이 솟음
  ant: { T: 2.1, hit: 1.3, stop: [1.29, .09], cast: { foes: 3, pals: 0, ghosts: 5 }, paint(S, s, dt) {
    const x = 520, y = 552, H = [.45, .67, .89]; S.cam(mix(1.08, 1, E(s, .9, 1.2)), mix(560, 640, E(s, .9, 1.2)), mix(388, 366, E(s, .9, 1.2))); S.hush(0x2a1204, .45 * T01(s, 0, .3)); for (const t of H) S.shake(t, 8, .2); S.shake(1.29, 24, .45);
    S.ghosts.forEach((G, i) => { const gx = x - 130 - 105 * (i % 3) - (i > 2 ? 52 : 0), gy = i < 3 ? 484 : 588; S.shade(gx, gy, 110); S.put(G, gx, gy, dt, { k: i < 3 ? .8 : .92, tint: 0xd8a878, a: T01(s, .02 * i, .1 + .02 * i) }); }); S.shade(x, y, 180); S.put(S.hero, x, y, dt, { k: 1.14 });
    H.forEach((t, i) => { S.at(t, 'j' + i, () => { sfx('slash'); vibe(12); }); S.word(t - .02, .22, ['하나!', '둘!', '셋!'][i], 700 + i * 30, 290 - i * 14, 58 + i * 8, '#ffd84d', [-.1, .08, -.06][i]); const p = T01(s, t, t + .16); if (p > 0 && p < 1) for (let k = 0; k < 6; k++) { const gx = k ? x - 60 - 105 * ((k - 1) % 3) : x + 90, gy = k ? (k < 4 ? 430 : 530) : 448; S.ink.fillStyle(k ? 0xffc870 : 0xfff4c8, (1 - p) * (k ? .7 : 1)).fillTriangle(gx, gy - 5, gx, gy + 5, gx + 150 + 170 * out(p), gy); } });
    S.at(1.29, 'pl', () => { sfx('slam'); vibe(36); }); S.word(1.3, .7, '창진!!', 700, 196, 92, '#ffb648'); S.fx('shock', s - 1.29, x + 60, y + 8, { s: .9, L: 'low' });
    for (let i = 0; i < 11; i++) { const sx = 640 + i * 52, sy = [486, 560, 610, 524][i % 4], t = 1.31 + i * .024, up = back(T01(s, t, t + .13)) * (1 - T01(s, 1.95, 2.1)); S.fx('spear', 0, sx, sy, { s: .72 + .14 * (i % 3), up, r: .05 * ((i * 7) % 5 - 2), L: 'mid', d: sy }); if (i % 2 === 0) S.fx('dust', s - t, sx, sy + 4, { s: .5, L: 'mid', d: sy + 1 }); }
    for (const f of foes(S)) { let d = 0; H.forEach((t) => { d += 15 * out(T01(s, t, t + .14)); hurt(S, f, t + .01); }); const p = T01(s, 1.33 + f.i * .05, 1.6 + f.i * .05), lift = 118 * out(p) * (1 - .3 * T01(s, 1.6, 1.8)); hurt(S, f, 1.33 + f.i * .05); S.shade(f.x + d, f.y, 120); S.put(f.A, f.x + d, f.y - lift, dt, { r: -.22 * out(p) + .05 * sin(s * 30) * p, t: p ? .3 : 1 }); }
  } },
  // 개구리: 하늘로 뛰어올라 사라졌다가 — 집채만 해져서 방석처럼 철퍼덕. 납작해진 적이 뿅 펴짐, 금화가 와르르
  frog: { T: 2.5, hit: 1.22, stop: [1.21, .1], cast: { foes: 3, pals: 0, ghosts: 0 }, paint(S, s, dt) {
    const up = E(s, .38, .66), dn = T01(s, 1.02, 1.21) ** 2, off = E(s, 1.4, 1.66), x = mix(360, 985, E(s, .5, 1)) - 520 * off, k = 1.1 + 1.25 * T01(s, .8, 1.02) - 1.25 * off, y = 566 - 820 * up * (1 - dn) - 150 * sin(PI * off); S.cam(1, 640, 366 - 26 * bump(s, .38, 1.1)); S.hush(0x062430, .4 * T01(s, 0, .3)); S.shake(1.21, 34, .55); S.at(.4, 'up', () => { sfx('gust'); }); S.at(1.21, 'dn', () => { sfx('slam'); vibe(60); }); S.fx('dust', s - .4, 360, 562, { s: 1 }); S.word(.4, .4, '폴짝!', 400, 250, 58, '#c8f08a', .1);
    if (s > .55 && s < 1.21) S.back.fillStyle(0x04101a, .2 + .4 * T01(s, .55, 1.2)).fillEllipse(1000, 560, 120 + 420 * T01(s, .55, 1.2), 26 + 78 * T01(s, .55, 1.2), 40); S.fx('mark', .1, 1000, 300, { s: 1.3 * bump(s, .75, 1.1) });
    for (const f of foes(S)) { const fl = T01(s, 1.19, 1.23), re = T01(s, 1.86 + f.i * .08, 2.2 + f.i * .08), sq = re ? 1 + .5 * (1 - re) * sin(re * 13) : 1 - .84 * fl; hurt(S, f, 1.19); S.at(1.86 + f.i * .08, 'pop' + f.i, () => sfx('click')); S.word(1.86 + f.i * .08, .4, '뿅!', f.x + 10, f.y - 210, 44, '#ffe58a', f.i % 2 ? .12 : -.12); S.shade(f.x, f.y, 130); S.put(f.A, f.x + (s > .7 && s < 1.19 ? 3 * sin(s * 55 + f.i) : 0), f.y + 4 * fl, dt, { sy: max(.12, sq), sx: 1 + .75 * fl * (1 - re), t: fl && !re ? 0 : 1, d: fl && !re ? f.y : f.y }); if (re) S.fx('mark', .2, f.x + 40 * cos(s * 9 + f.i), f.y - f.A.size * 1.05 + 9 * sin(s * 9), { s: .42, a: re }); }
    S.fx('splash', s - 1.21, 1000, 566, { s: 1.75, L: 'low' }); S.fx('splash', s - 1.3, 1000, 580, { s: 1.25, L: 'high', a: .9 }); S.fx('gring', s - 1.21, 1000, 566, { s: 1.7, L: 'low' }); if (s < .8) S.shade(360, 566, 200 * (1 - up)); if (s > 1.5) S.shade(x, 566, 200 * off); S.put(S.hero, x, y, dt, { k, d: s > 1 ? 950 : 552 });
    for (let i = 0; i < 16; i++) { const p = T01(s, 1.22, 2.15), a = -PI / 2 + (i - 7.5) * .17, v = 520 + (i * 83) % 260; S.fx('coin', s + i * .05, 1000 + cos(a) * v * p, 470 + sin(a) * v * p * 1.15 + 860 * p * p, { s: .62 + (i % 3) * .14, a: p > 0 && p < 1 ? 1 : 0 }); } S.word(1.23, .62, '철퍼덕!!!', 470, 230, 96, '#8ef0e4', -.06);
  } },
  // 호랑이: 어둠 속에서 덮쳐 화면을 세 번 찢고 — 산이 울리게 포효
  tiger: { T: 2.3, hit: .92, stop: [.92, .1], cast: { foes: 3, pals: 0, ghosts: 1 }, paint(S, s, dt) {
    const x = mix(300, 650, E(s, .34, .92)), y = 574, C = [[.57, 1, 1.5, -.12], [.73, 0, 1.6, .14], [.92, 1, 2.3, -.02]]; S.cam(mix(1.24, 1, E(s, .22, .42)), mix(400, 640, E(s, .22, .42)), mix(450, 366, E(s, .22, .42))); S.hush(0x0a0410, .72 * T01(s, 0, .2) * (1 - .4 * T01(s, 1.1, 1.4))); S.shake(.57, 12, .22); S.shake(.73, 14, .22); S.shake(.92, 28, .45); S.rumble(1.18, 1.68, 7); S.rush(0xffa040, .5 * bump(s, .32, .95));
    S.soul(S.ghosts[0], 560, 640, dt, 1.3 + .8 * out(T01(s, 1.05, 1.35)), 0xff7a20, .66 * T01(s, 1.05, 1.25) * (1 - T01(s, 1.8, 2.1)));
    for (const f of foes(S)) { const p = T01(s, .92, 1.25), d = 20 * T01(s, .57, .7) + 24 * T01(s, .73, .86) + 80 * out(p); for (const c of C) hurt(S, f, c[0]); S.shade(f.x + d, f.y, 130); S.put(f.A, f.x + d + (s > 1.18 && s < 1.7 ? 4 * sin(s * 60 + f.i) : 0), f.y - 90 * sin(PI * p), dt, { r: p * .5 * (1 - T01(s, 1.5, 1.8)), t: s > .92 ? .4 : 1, fill: C.some((c) => s >= c[0] && s < c[0] + .05) ? 0xfff0d8 : null }); }
    S.shade(x, y, 220); S.put(S.hero, x, y, dt, { k: 1.06, d: 700 }); C.forEach(([t, f, z, r], i) => { S.at(t, 'c' + i, () => { sfx(i === 2 ? 'alphaHit' : 'slash'); vibe(i === 2 ? 40 : 18); }); S.fx('claw', s - t, 960, 420, { s: z, f: !f, r }); const p = T01(s, t, t + .3); if (p > 0 && p < 1) for (const o of [-1, 0, 1]) { const a = (f ? 1 : -1) * (.95 - .06 * o) + r, L = (i === 2 ? 900 : 560) * out(p * 3), w = (i === 2 ? 26 : 14) * (1 - p), cx = 940 + o * 84, cy = 370; S.ink.fillStyle(0xff5a2a, (1 - p) * .9).fillTriangle(cx - cos(a) * L, cy - sin(a) * L, cx + cos(a) * L, cy + sin(a) * L, cx - sin(a) * w * 1.7, cy + cos(a) * w * 1.7).fillStyle(0xfffbe8, 1 - p).fillTriangle(cx - cos(a) * L, cy - sin(a) * L, cx + cos(a) * L, cy + sin(a) * L, cx - sin(a) * w * .7, cy + cos(a) * w * .7); } S.flash(t, 0xffe0c0, .08, i === 2 ? .8 : .35); });
    S.at(1.18, 'ro', () => sfx('alphaSwing')); for (let i = 0; i < 4; i++) S.fx('roar', s - 1.18 - i * .13, x + 120, y - 150, { s: 1.1 + i * .22 }); S.word(1.18, .75, '어흐으으응!!', 820, 200, 84, '#ffb04a');
  } },
  // 늑대: 달밤, 번개처럼 다섯 번 가로지르고 등 뒤에 내려앉아 눈을 감으면 — 그제야 상대가 베임
  wolf: { T: 2.15, hit: 1.45, stop: [1.45, .1], cast: { foes: 1, pals: 0, ghosts: 3 }, paint(S, s, dt) {
    const cx = 800, cy = 500, G = [[330, 552], [1120, 420], [470, 300], [1090, 596], [560, 610], [1130, 552]], n = 5, t0 = .36, dt1 = .12, q = (s - t0) / dt1, i = max(0, min(n - 1, floor(q))), p = s < t0 ? 0 : s >= t0 + n * dt1 ? 1 : ease(q - i), a = s < t0 ? G[0] : G[i], b = s < t0 ? G[0] : G[i + 1], x = mix(a[0], b[0], p), y = mix(a[1], b[1], p), F = b[0] < a[0], still = s > .98 && s < 1.45; const f = S.foes[0];
    S.cam(mix(1.16, 1, E(s, .3, .42)) + (still ? .05 * T01(s, 1, 1.45) : 0), mix(430, 660, E(s, .3, .42)), mix(430, 366, E(s, .3, .42))); S.hush(NIGHT, .8 * T01(s, 0, .2)); S.fx('moon', 0, 860, 250, { s: 1.15, a: T01(s, .05, .25), L: 'low' }); S.shake(1.45, 26, .45);
    const pos = (u) => { const w = (u - t0) / dt1, j = max(0, min(n - 1, floor(w))), v = u < t0 ? 0 : w >= n ? 1 : ease(w - j), A = u < t0 ? G[0] : G[j], B = u < t0 ? G[0] : G[j + 1]; return [mix(A[0], B[0], v), mix(A[1], B[1], v), B[0] < A[0]]; }; S.ghosts.forEach((H, k) => { const [gx, gy, gf] = pos(s - .024 * (k + 1)); S.put(H, gx, gy, dt, { k: 1.06, f: gf, a: s > t0 && s < .99 ? .55 - .15 * k : 0, fill: 0x8f9cff, d: 600 }); });
    if (f) { const p1 = T01(s, 1.45, 1.9); S.at(1.45, 'fall', () => { f.play('hit'); sfx('alphaHit'); vibe(46); }); S.shade(cx, cy + 40, 160); S.put(f, cx - 120 * out(p1), cy + 40 - 150 * sin(PI * p1), dt, { k: 1.25, r: -.7 * out(p1) * (1 - .4 * T01(s, 1.7, 2)), t: s < t0 ? 1 : s < 1.45 ? 0 : .5, tint: still ? 0x8f98d8 : null, d: 560 }); }
    for (let k = 0; k < n; k++) { const t = t0 + k * dt1, A = G[k], B = G[k + 1], r = atan2(B[1] - A[1], B[0] - A[0]), L = hypot(B[0] - A[0], B[1] - A[1]); S.at(t, 'd' + k, () => { sfx('slash'); vibe(10); }); S.fx('cut', s - t, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - 80, { r, s: L / 940, sy: 1.1 }); if (s > t + .1 && s < 1.45) S.ink.lineStyle(2, 0xdce2ff, .75).lineBetween(cx - cos(r) * 130, cy - 50 - sin(r) * 130, cx + cos(r) * 130, cy - 50 + sin(r) * 130); S.fx('slash', s - 1.45 - k * .035, cx + 10, cy - 50, { r: r + k * .5, s: 1.35 + .1 * k, f: k % 2 }); }
    S.fx('mburst', s - 1.47, cx, cy - 60, { s: 2 }); S.flash(1.45, 0xeef0ff, .16, .9); S.word(1.08, .34, '…', 1090, 330, 90, '#dce2ff', 0); S.word(1.47, .6, '촤아악!!', 640, 200, 92, '#c8d0ff'); if (s < .36 || s > .95) S.shade(x, y, 190); S.put(S.hero, x, y, dt, { k: 1.12, f: s > t0 && s < .97 && F, r: s > t0 && s < .96 ? clamp((b[1] - a[1]) / 600 + .5) * .5 - .25 : 0, d: 700, fill: s > t0 && s < t0 + n * dt1 && floor(q * 3) % 3 === 0 ? 0xe8ecff : null });
  } },
  // 독수리: 구름 위로 솟구쳐 — 날개를 내리칠 때마다 벼락. 번쩍이는 순간 온 세상이 검은 그림자가 됨
  eagle: { T: 2.25, hit: 1.04, stop: [1.04, .06], cast: { foes: 3, pals: 0, ghosts: 0 }, paint(S, s, dt) {
    const Z = [[1.04, 0], [1.28, 1], [1.44, 2]], lift = E(s, .3, .75) * (1 - E(s, 1.62, 1.95)), x = 330 + 60 * lift, y = 572 - 6 * lift, dark = .74 * T01(s, .1, .4) * (1 - .8 * T01(s, 1.75, 2.1)); S.cam(mix(1.12, 1, E(s, .3, .6)), mix(480, 640, E(s, .3, .6)), mix(410, 366, E(s, .3, .6))); S.hush(0x060c22, dark); let lit = null; Z.forEach(([t], i) => { S.shake(t, 20, .3); if (i === 2 && s >= t && s < t + .055) lit = i; });      // 온 화면 번쩍은 마지막 한 번만(눈 보호)
    for (let i = 0; i < 13; i++) S.fx('poof', .1 + .055 * (i % 3), -40 + i * 116 + 40 * sin(s * .8 + i * 1.7), 186 + 34 * ((i * 5) % 4) / 3, { s: .8 + .36 * ((i * 7) % 5) / 4, sy: .72, f: i % 2, L: 'low', tint: lit != null ? 0xbfe6ff : [0x2c3560, 0x3a4678, 0x222a4e][i % 3], a: T01(s, .1, .45) * (1 - T01(s, 1.8, 2.1)) }); if (lit != null) S.hush(0xd8f2ff, .95);
    for (const f of foes(S)) { const t = Z[f.i]?.[0] ?? 1.44, p = T01(s, t, t + .5); hurt(S, f, t); S.shade(f.x, f.y, 130); S.put(f.A, f.x + (p > 0 && p < 1 ? 5 * sin(s * 90) : 0), f.y - 34 * sin(PI * p), dt, { t: p > 0 && p < 1 ? 0 : 1, fill: lit != null ? 0x0b0e22 : p > 0 && p < .8 ? (floor(s * 10) % 2 ? 0xfff27a : 0x1a1c3c) : null }); }
    S.shade(x, 572, 200 * (1 - .5 * lift)); S.put(S.hero, x, y, dt, { k: 1.04, d: 700, fill: lit != null ? 0x0b0e22 : null }); S.at(.33, 'fly', () => sfx('gust')); S.fx('gust', s - .33, 250, 470, { s: 1.2, L: 'low', r: -1.2 }); Z.forEach(([t, i], n) => { const f = foes(S)[i] ?? foes(S)[0]; S.at(t, 'z' + n, () => { sfx(n === 2 ? 'alphaHit' : 'slam'); vibe(n === 2 ? 44 : 26); }); if (!f) return; S.fx(n % 2 ? 'bolt2' : 'bolt', s - t, f.x, f.y + 8, { s: 1.02, sx: n === 2 ? 1.9 : 1.35 }); S.fx('bburst', s - t, f.x, f.y - 20, { s: n === 2 ? 1.9 : 1.35 }); S.fx('gring', s - t, f.x, f.y + 6, { s: .7, L: 'low', tint: 0x9fe4ff }); });
    S.word(1.04, .3, '우르릉', 470, 230, 62, '#c4f2ff', -.1); S.word(1.44, .6, '콰과광!!!', 560, 214, 96, '#ffffff', -.04);
  } },
  // 까마귀: 등 뒤로 해가 떠오르고 — 삼킨 햇빛을 한 줄기 광선으로 쏟아냄. 뒤로 밀릴 만큼 셈
  crow: { T: 2.3, hit: .84, stop: [.82, .07], cast: { foes: 3, pals: 0, ghosts: 0 }, paint(S, s, dt) {
    const on = T01(s, .82, .9) * (1 - T01(s, 1.52, 1.64)), x = 340 - 46 * E(s, .82, 1.6), y = 572, mx = x + 78, my = y - 208; S.cam(mix(1.2, 1, E(s, .7, .9)), mix(400, 640, E(s, .7, .9)), mix(380, 366, E(s, .7, .9))); S.hush(0x1c0806, .66 * T01(s, 0, .3) * (1 - .5 * T01(s, 1.7, 2.1))); S.rumble(.82, 1.56, 8); S.shake(1.6, 22, .4);
    const sun = back(T01(s, .26, .74)) * (1 - T01(s, 1.8, 2.15)); S.fx('sun', s, x - 6, y - 172, { s: 1.08 * sun, L: 'low', r: s * .7 }); for (let i = 0; i < 16; i++) { const p = (s * 1.9 + i * .37) % 1; if (s > .2 && s < .82) { const a = i * 2.4, r = 330 * (1 - p); S.back.fillStyle(i % 2 ? 0xffc24a : 0xfff4c4, p).fillRect(mx + cos(a) * r - 4, my + sin(a) * r * .7 - 4, 5 + 5 * p, 5 + 5 * p); } }
    S.shade(x, 572, 170); S.put(S.hero, x, y, dt, { k: 1, d: 640 }); S.at(.3, 'ch', () => sfx('hold')); S.at(.82, 'bm', () => { sfx('alphaSwing'); vibe([60, 20, 60, 20, 60]); });
    if (on > 0) { const r = mix(.055, .115, T01(s, .9, 1.5)) + .006 * sin(s * 70), th = .62 * on * (1 + .08 * sin(s * 90)); for (let i = 0; i < 7; i++) { const d = i * 190 * .82; S.fx('beam', s + i * .013, mx + cos(r) * d, my + sin(r) * d, { s: 1, sx: .83, sy: th, r }); } S.fx('beamhead', s, mx + 8, my, { s: .72 * on }); }
    for (const f of foes(S)) { const t = .86 + f.i * .07, p = T01(s, t, 1.6), d = 95 * p; hurt(S, f, t); S.shade(f.x + d, f.y, 130); S.put(f.A, f.x + d + 5 * sin(s * 80 + f.i) * on, f.y - 60 * bump(s, 1.6 + f.i * .06, 1.95 + f.i * .06), dt, { r: .2 * p * (1 - T01(s, 1.7, 1.95)), t: p && s < 1.6 ? 0 : 1, fill: on && floor(s * 30 + f.i) % 3 === 0 ? 0xfff4c4 : null, tint: on ? 0xffb070 : s > 1.6 && s < 2 ? 0x8a5a4a : null }); S.fx('boom', s - 1.58 - f.i * .07, f.x + d, f.y - 40, { s: .85 }); S.at(1.58 + f.i * .07, 'bo' + f.i, () => { sfx('slam'); vibe(20); }); }
    for (let i = 0; i < 8; i++) { const t = .98 + i * .07; S.fx('flame', s - t, 700 + i * 74, [520, 580, 600][i % 3], { s: .62 + .16 * (i % 3), L: i % 2 ? 'high' : 'low' }); } S.word(.84, .74, '화아아아악!!', 560, 196, 80, '#ffd84d'); S.flash(.82, 0xfff0c0, .12, .8);
  } },
  // 여우: 한 바퀴 돌아 앉으면 아홉 불꽃이 피고 — 가리킨 곳에 여우불 회오리. 적은 휘말려 빙글빙글
  fox: { T: 2.25, hit: 1.06, stop: [0, 0], cast: { foes: 3, pals: 0, ghosts: 0 }, paint(S, s, dt) {
    const x = 360, y = 574, cx = 970, cy = 584, w = back(T01(s, 1.06, 1.3)) * (1 - T01(s, 1.8, 2)); S.cam(mix(1.2, 1, E(s, .2, .38)), mix(430, 640, E(s, .2, .38)), mix(440, 366, E(s, .2, .38))); S.hush(0x1c0a30, .7 * T01(s, 0, .3)); S.rumble(1.1, 1.8, 6); S.shake(1.08, 14, .3);
    S.fx('tornado', s, cx + 10 * sin(s * 7), cy, { s: 1.0 * w, L: 'mid', d: 560, a: .96 }); S.fx('gring', s - 1.08, cx, cy, { s: 1.4, L: 'low', tint: 0xffa0dc }); if (w > .2) for (let i = 0; i < 6; i++) S.fx('fflame', (s * .8 + i * .11) % .6, cx - 190 + i * 76, 566 + (i % 2) * 44, { s: .6, L: i % 2 ? 'high' : 'low' });
    for (const f of foes(S)) { const p = E(s, 1.1, 1.35) * (1 - E(s, 1.8, 2.02)), a = s * 8.5 + f.i * 2.1; hurt(S, f, 1.1); if (p < 1) S.shade(f.x, f.y, 130 * (1 - p)); S.put(f.A, mix(f.x, cx + cos(a) * 165, p), mix(f.y, 470 - f.i * 62 + sin(a) * 26, p), dt, { r: p * (s - 1.1) * 9, k: 1 - .2 * p, d: p > .3 ? (sin(a) > 0 ? 700 : 500) : f.y, t: p ? .2 : 1, tint: p > .5 ? 0xffc0e8 : null }); }
    S.shade(x, y, 200); S.put(S.hero, x, y, dt, { k: .98, d: 620 }); S.at(.3, 'sp', () => sfx('gust')); for (let i = 0; i < 9; i++) { const t = .32 + i * .055, a = PI * (1.12 - i * .155), hx = x - 10 + cos(a) * 205, hy = y - 175 - sin(a) * 150, g = E(s, 1 + i * .012, 1.16 + i * .012), bx = mix(hx, cx, g), by = mix(hy + 7 * sin(s * 6 + i), cy - 150, g) - 90 * sin(PI * g); S.at(t, 'o' + i, () => { if (i % 3 === 0) sfx('hold'); }); S.fx('orb', s + i * .07, bx, by, { s: .86 * back(T01(s, t, t + .14)), a: g < 1 ? 1 : 0 }); }
    S.at(1.06, 'wh', () => { sfx('alphaSwing'); vibe([40, 20, 40, 20, 40]); }); S.word(1.1, .7, '휘이이잉~!!', 620, 200, 82, '#ffb8e0'); S.fx('pburst', s - 1.82, cx, cy - 150, { s: 2.1 }); S.at(1.82, 'en', () => sfx('alphaHit')); S.shake(1.82, 18, .35);
  } },
  // 뱀이 섞인 키메라: 어둠 속에 커다란 뱀 눈이 번쩍 — 눈이 마주친 적은 돌이 되고, 물기둥이 휩씀
  snake: { T: 2.2, hit: .97, stop: [.95, .1], cast: { foes: 3, pals: 0, ghosts: 0 }, paint(S, s, dt) {
    const x = 360, y = 552, o = back(T01(s, .82, .96)) * (1 - T01(s, 1.55, 1.8)); S.cam(mix(1.16, 1, E(s, .75, .95)), mix(430, 640, E(s, .75, .95)), mix(410, 366, E(s, .75, .95))); S.hush(0x04161c, .74 * T01(s, 0, .3)); S.shake(.95, 18, .4); if (o > .02) for (const d of [-1, 1]) { const ex = 640 + d * 190, ey = 238; S.sky.fillStyle(0x1f86a4, .35).fillEllipse(ex, ey, 300, 150 * o, 40).fillStyle(0xb4f6ea, 1).fillEllipse(ex, ey, 236, 104 * o, 40).fillStyle(0xf2c33a, 1).fillEllipse(ex, ey, 150, 98 * o, 40).fillStyle(0xfff4a0, 1).fillEllipse(ex - 18, ey - 12, 60, 40 * o, 24).fillStyle(0x0a1418, 1).fillEllipse(ex + 8, ey, 30, 92 * o, 24); }
    for (const f of foes(S)) { const st = s > .97 + f.i * .05, br = T01(s, 1.62 + f.i * .05, 1.95); hurt(S, f, 1.62 + f.i * .05); S.shade(f.x, f.y, 130); S.put(f.A, f.x + (br && br < 1 ? 5 * sin(s * 80) : 0), f.y - 40 * sin(PI * br), dt, { t: st && !br ? 0 : 1, tint: st && !br ? 0x7c7a86 : null, fill: st && s < 1.03 + f.i * .05 ? 0xecebf0 : null }); S.fx('seaspout', s + f.i * .1, f.x, f.y + 14, { s: .72 * bump(s, 1.15 + f.i * .07, 1.8 + f.i * .05), a: .82, L: 'mid', d: f.y + 1 }); }
    S.shade(x, y, 200); S.put(S.hero, x, y, dt, { k: 1.12, d: 620 }); S.at(.95, 'ey', () => { sfx('alphaHit'); vibe(40); }); S.at(1.18, 'wa', () => sfx('gust')); S.fx('splash', s - 1.62, 1000, 570, { s: 1.6 }); S.at(1.62, 'br', () => { sfx('slam'); vibe(24); }); S.shake(1.62, 16, .3); S.word(.97, .5, '번쩍!', 640, 330, 74, '#fff4a0', 0); S.flash(.95, 0xc8fff0, .14, .8);
  } },
  // 토끼: 보름달 아래 쿵! 덕! 쿠웅!! — 찧을 때마다 적 발밑에 달 구멍이 뚫려 쏙 빠짐
  rabbit: { T: 2.2, hit: 1.18, stop: [1.17, .09], cast: { foes: 3, pals: 0, ghosts: 0 }, paint(S, s, dt) {
    const x = 390, y = 552, M = [[.33, '쿵!', 66], [.63, '덕!', 74], [1.17, '쿠우웅!!', 100]]; S.cam(mix(1.14, 1, E(s, .3, .6)), mix(480, 640, E(s, .3, .6)), mix(400, 366, E(s, .3, .6))); S.hush(0x0a0c2c, .7 * T01(s, 0, .25)); S.fx('moon', 0, 400, 300, { s: 1.5 * out(T01(s, 0, .35)), L: 'low', a: .95 }); S.shake(.33, 11, .22); S.shake(.63, 14, .24); S.shake(1.17, 28, .45);
    S.shade(x, y, 190); S.put(S.hero, x, y, dt, { k: 1.18, d: 640 }); M.forEach(([t, w, z], i) => { S.at(t, 'm' + i, () => { sfx(i === 2 ? 'slam' : 'hit'); vibe(i === 2 ? 46 : 16); }); S.fx('gring', s - t, x + 110, y + 8, { s: i === 2 ? 1.7 : .8, L: 'low', tint: 0xc8d0ff }); S.fx('mburst', s - t, x + 125, y - 10, { s: i === 2 ? 1.5 : .8 }); S.word(t, i === 2 ? .65 : .3, w, [560, 640, 640][i], [280, 250, 200][i], z, '#e6e2f6', [-.12, .1, -.04][i]); });
    for (const f of foes(S)) { const t = [.36, .66, 1.2][f.i], p = T01(s, t, t + .2), dp = .52 * back(p) + .12 * T01(s, 1.2, 1.35) * (f.i < 2), wob = p >= 1 ? sin(s * 15 + f.i * 2) : 0; hurt(S, f, t); S.fx('hole', max(0, s - t), f.x, f.y + 4, { s: s > t ? .74 * (1 - T01(s, 2.02, 2.2)) : 0, L: 'mid', d: f.y - 1 }); if (!p) S.shade(f.x, f.y, 130); S.put(f.A, f.x + 7 * wob, f.y - 46 * bump(s, t, t + .1), dt, { r: .1 * wob, crop: dp * (1 - T01(s, 2.05, 2.2)), t: 1 }); if (p >= 1) { S.fx('mark', .2, f.x + 46 * cos(s * 8 + f.i), f.y - f.A.size * .62 + 10 * sin(s * 8), { s: .42 }); if (floor(s * 5 + f.i) % 2) S.fx('mark', .1, f.x + 66, f.y - 130, { s: .4 }); } }
  } },
  // 원숭이: 털을 후우~ 불면 분신이 우르르 — 사방에서 끈끈이를 던져 적을 땅에 붙여 버림
  monkey: { T: 2.2, hit: 1.05, stop: [0, 0], cast: { foes: 3, pals: 0, ghosts: 4 }, paint(S, s, dt) {
    const x = 330, y = 552, P = [[520, 470], [610, 612], [700, 452], [470, 636]]; S.cam(mix(1.22, 1, E(s, .6, .85)), mix(400, 640, E(s, .6, .85)), mix(410, 366, E(s, .6, .85))); S.hush(0x1e1604, .4 * T01(s, 0, .3)); S.shade(x, y, 180); S.put(S.hero, x, y, dt, { k: 1.14 }); S.at(.58, 'bl', () => { sfx('gust'); vibe(16); }); S.word(.58, .4, '후우~', 480, 270, 62, '#fff4c4', -.1);
    for (let i = 0; i < 12; i++) { const p = T01(s, .58 + i * .015, .86 + i * .015), q = P[i % 4]; if (p > 0 && p < 1) S.back.lineStyle(3, 0xf2c33a, 1).lineBetween(mix(x + 90, q[0], p), mix(y - 130, q[1] - 70, p) - 40 * sin(PI * p) + (i % 3) * 14, mix(x + 90, q[0], p) + 16, mix(y - 130, q[1] - 70, p) - 40 * sin(PI * p) + (i % 3) * 14 + 5); }
    S.ghosts.forEach((G, i) => { const t = .76 + i * .05, [gx, gy] = P[i], end = 1.98 + i * .03; S.at(t, 'po' + i, () => { G.play('shot', 'attack'); sfx('click'); }); S.at(1.44 + i * .05, 'dn' + i, () => G.play('victory', 'cheer', 'idle')); if (s > t) S.shade(gx, gy, 140); S.put(G, gx, gy, dt, { k: .86, a: s > t + .05 && s < end ? 1 : 0 }); S.fx('poof', s - t, gx, gy - 40, { s: .8, L: 'mid', d: gy + 1 }); S.fx('poof', s - end, gx, gy - 40, { s: .7, L: 'mid', d: gy + 1 }); });
    const L = foes(S); for (let i = 0; i < 9; i++) { const f = L[i % L.length]; if (!f) break; const [gx, gy] = P[i % 4], t = 1.06 + i * .055, p = T01(s, t, t + .2); if (p > 0 && p < 1) { const bx = mix(gx + 60, f.x, p), by = mix(gy - 110, f.y - 60, p) - 100 * sin(PI * p); S.fx('gooball', s, bx, by, { s: .85, r: atan2((f.y - gy + 50) + 100 * cos(PI * p) * -3.1, f.x - gx) }); } S.at(t + .2, 'sp' + i, () => { if (i < L.length * 2) sfx('hit'); f.A.play('hit'); }); S.fx('goo', s - t - .2, f.x + [-24, 30, 4][floor(i / 3)], f.y + [6, 14, -4][floor(i / 3)], { s: [.7, .6, .85][floor(i / 3)], L: 'mid', d: f.y - 1 }); }
    for (const f of L) { const g = T01(s, 1.3 + f.i * .055, 1.42 + f.i * .055), st = g * sin(s * 11 + f.i * 1.7); S.shade(f.x, f.y, 130); S.put(f.A, f.x + 9 * st, f.y, dt, { sy: 1 + .1 * st, sx: 1 - .07 * st, r: .07 * st, tint: g > .5 ? 0xffe08a : null, t: g ? .5 : 1 }); if (g > .5) for (let k = 0; k < 3; k++) { const gx = f.x - 34 + k * 34; S.ink.fillStyle(0xf2b226, .92).fillTriangle(gx - 7, f.y + 4, gx + 7, f.y + 4, gx + 9 * st, f.y - 58 - 16 * st); } } S.word(1.28, .32, '찰싹!', 880, 250, 66, '#ffe070', .1); S.word(1.55, .55, '끈적끈적~', 960, 215, 66, '#ffe070', -.05);
  } },
  // 수탉: 캄캄한 밤, 목을 빼고 꼬끼오 — 해가 솟고 빛이 번지며 쓰러진 친구까지 벌떡
  rooster: { T: 2.35, hit: .52, stop: [0, 0], cast: { foes: 0, pals: 3, ghosts: 0 }, paint(S, s, dt) {
    const x = 380, y = 556, d = E(s, .55, 1.35), A = [[760, 520], [900, 580], [1040, 512]]; S.cam(mix(1.18, 1, E(s, .28, .5)), mix(430, 640, E(s, .28, .5)), mix(410, 366, E(s, .28, .5))); S.hush(NIGHT, .82 * (1 - d)); S.hush(0xff9a4a, .4 * bump(s, .6, 1.9)); S.rumble(.5, 1.45, 3);
    const sy = mix(700, 262, back(T01(s, .55, 1.4))); if (d > 0) { for (let i = 0; i < 14; i++) { const a = i * PI / 7 + s * .5; S.sky.fillStyle(0xffe9a0, .2 * d).fillTriangle(720, sy, 720 + cos(a) * 1300, sy + sin(a) * 1300, 720 + cos(a + .17) * 1300, sy + sin(a + .17) * 1300); } S.fx('sun', s, 720, sy, { s: 1.05, L: 'low', r: s * .4 }); }
    S.shade(x, y, 200); S.put(S.hero, x, y, dt, { k: 1.18, d: 640 }); S.at(.5, 'cr', () => { sfx('alphaSwing'); vibe([50, 30, 70]); }); S.word(.5, 1.0, '꼬끼오오오~~~!!', 600, 200, 82, '#ffe58a', -.05); for (let i = 0; i < 6; i++) S.fx('gring', s - .55 - i * .15, x + 95, y - 205, { s: .55 + i * .06, r: -.35, sy: 1.9, a: .8 });
    S.pals.forEach((P, i) => { const [px, py] = A[i], t = 1.0 + i * .13, low = i === 1, p = T01(s, t, t + .3); if (low) S.at(0, 'dn', () => { P.play('down', 'hit'); P.rig.view.update(1.2); }); S.at(t, 'up' + i, () => { P.play('leap', 'victory', 'cheer'); sfx('heal'); }); S.at(t + .42, 'jo' + i, () => P.play('victory', 'cheer', 'idle')); S.shade(px, py, 130); S.put(P, px, py - 60 * sin(PI * p), dt, { tint: s < t ? 0x7a80b0 : null }); S.fx('gring', s - t, px, py + 4, { s: .75, L: 'low', tint: 0xc8f08a }); for (let k = 0; k < 4; k++) { const q = T01(s, t + k * .1, t + .75 + k * .1); S.fx('cross', k % 2 ? .1 : 0, px - 48 + k * 32, py - 40 - 130 * q, { s: .8, a: q > 0 && q < 1 ? sin(PI * q) ** .5 : 0 }); } });
    S.fx('gdome', s, 900, 612, { s: 1.32 * back(T01(s, 1.15, 1.4)), a: .9 * (1 - T01(s, 2.1, 2.35)) }); for (let i = 0; i < 16; i++) { const q = (s * .55 + i * .163) % 1; if (s > .6) S.fx('feather', s + i, 250 + (i * 173) % 900 + 36 * sin(s * 3 + i), 120 + 480 * q, { s: .72, r: sin(s * 2.4 + i) * .8, a: T01(s, .6, .9) * sin(PI * q) }); }
  } },
  // 베짱이: 깃발을 콱! 꽂고 신나게 연주 — 음표가 흐르고 우리 편은 덩실덩실, 종이 꽃이 펑
  grasshopper: { T: 2.3, hit: .4, stop: [0, 0], cast: { foes: 0, pals: 3, ghosts: 0 }, paint(S, s, dt) {
    const x = 400, y = 556, A = [[790, 510], [920, 582], [1060, 516]], fy = mix(-80, 566, T01(s, .2, .37) ** 2), beat = abs(sin(s * 8.8)); S.cam(mix(1.12, 1, E(s, .35, .6)) + .012 * beat * T01(s, .6, .8), mix(480, 640, E(s, .35, .6)), 366); S.hush(0x12082c, .66 * T01(s, 0, .25)); S.shake(.37, 18, .35); S.shake(1.48, 14, .3);
    if (s > .45) [[0xff8fb6, 0], [0x62c4f4, 2], [0xffd84d, 4], [0x7cc85a, 5.4]].forEach(([c, o], i) => { const bx = 420 + i * 200, tx = bx + 150 * sin(s * 3 + o); S.sky.fillStyle(c, .2 * T01(s, .45, .65)).fillTriangle(bx, 100, tx - 100, 630, tx + 100, 630); S.sky.fillStyle(c, .22 * T01(s, .45, .65)).fillEllipse(tx, 612, 200, 36, 32); });
    S.fx('flag', s, 590, fy, { s: .98, L: 'mid', d: 500, r: .09 * sin(26 * (s - .37)) * (1 - T01(s, .37, .75)) * (s > .37) }); S.fx('dust', s - .37, 596, 572, { s: 1 }); S.fx('gring', s - .37, 590, 570, { s: 1.25, L: 'low', tint: 0xc8f08a }); S.at(.37, 'fl', () => { sfx('slam'); vibe(26); }); S.word(.38, .34, '콱!', 700, 300, 72, '#c8f08a', .1);
    S.shade(x, y, 190); S.put(S.hero, x, y, dt, { k: 1.16, d: 640 }); for (const [i, t] of [.6, .84, 1.08, 1.32].entries()) S.at(t, 'n' + i, () => { sfx('heal'); vibe(8); }); S.at(1.48, 'fin', () => { sfx('victory'); sfx('alphaSwing'); vibe(30); });
    for (let i = 0; i < 14; i++) { const p = T01(s, .56 + i * .07, 1.3 + i * .07), nx = mix(x + 70, 1180, p), ny = 330 + 62 * sin(p * 7 + i % 3) - (i % 3) * 34; S.fx('note', (i % 3) * .1, nx, ny, { s: .92, r: .25 * sin(s * 9 + i), a: p > 0 && p < 1 ? min(1, 5 * p, 5 * (1 - p)) : 0 }); } for (let k = 0; k < 4; k++) if (s > .56 && s < 1.9) { S.back.lineStyle(2, 0xc8f08a, .4 * T01(s, .56, .8) * (1 - T01(s, 1.6, 1.9))); let px = x + 70, py = 330 + 62 * sin(0) - k * 17 + 20; for (let j = 1; j <= 22; j++) { const u = j / 22, ax = mix(x + 70, 1180, u), ay = 330 + 62 * sin(u * 7 - s * 2) - k * 17 + 20; S.back.lineBetween(px, py, ax, ay); px = ax; py = ay; } }
    S.pals.forEach((P, i) => { const [px, py] = A[i], h = abs(sin(s * 8.8 + i * .5)); S.at(.6 + i * .06, 'da' + i, () => P.play('victory', 'cheer')); S.shade(px, py, 130 - 20 * h); S.put(P, px + 12 * sin(s * 4.4 + i), py - 30 * h * T01(s, .6, .8), dt, { r: .1 * sin(s * 4.4 + i) * T01(s, .6, .8), t: 1.15 }); S.fx('gring', s - .75 - i * .1, px, py + 4, { s: .6, L: 'low', tint: 0xffe58a }); });
    for (let i = 0; i < 40; i++) { const p = T01(s, 1.48, 2.3), a = -PI / 2 + (i - 19.5) * .075, v = 520 + (i * 97) % 380; S.fx('paper', (i % 4) * .1, 640 + cos(a) * v * out(p * 1.4) * 1.15, 560 + sin(a) * v * out(p * 1.5) + 330 * p * p, { s: 1.3 + (i % 3) * .3, r: s * 9 + i, a: p > 0 ? 1 - T01(p, .75, 1) : 0 }); } S.fx('burst', s - 1.48, 640, 330, { s: 1.9 }); S.word(1.48, .7, '얼쑤!!', 960, 206, 100, '#ffe58a', -.06);
  } },
};
export const actOf = (kind) => ACTS[kind] ?? null;

/** 무대 열기. make(unit, enemy, size) = 배우 하나(SignatureCut의 actor). 돌려줌 = { T, paint(s, dt) } */
export function openAct(sc, root, make, { kind, unit, target, foes: F, pals: L, bgKey }) {
  const act = ACTS[kind]; if (!act || !sc.textures.exists(packKey('base')) || (PACK[kind] && !sc.textures.exists(packKey(PACK[kind])))) return null;
  const actors = sc.add.container(0, 0), hero = make(actors, unit, false, 236); if (!hero) { actors.destroy(); return null; }
  const need = act.cast, rate = (A, size) => { if (A) A.size = size; return A; }; hero.size = 236;
  const foes_ = need.foes ? [target, ...F.filter((e) => e !== target)].slice(0, need.foes).map((e) => rate(make(actors, e, true, e.boss ? 236 : 172), e.boss ? 236 : 172)).filter(Boolean) : [];
  const pals_ = L.slice(0, need.pals).map((u) => rate(make(actors, u, false, 164), 164)).filter(Boolean), ghosts = Array.from({ length: need.ghosts }, () => rate(make(actors, unit, false, 236), 236)).filter(Boolean);
  if (need.foes && !foes_.length) { actors.destroy(); return null; }
  const S = new Stage(sc, root, { bgKey, actors, hero, foes: foes_, pals: pals_, ghosts, kind }), clip = hero.rig.inst.ultClip?.(kind) ?? 'ult';
  const play = (A) => A.play(clip, 'ult', 'skill', 'attack'); let started = false, prev = 0;
  const paint = (s, dt) => { if (!started && s > 0) { started = true; play(hero); if (['bear', 'tiger', 'ant', 'wolf'].includes(kind)) ghosts.forEach(play); } S.begin(s); act.paint(S, s, s > 0 ? max(0, s - prev) : dt); S.end(); prev = max(prev, s); };
  return { T: act.T, stop: act.stop, stage: S, paint };
}
