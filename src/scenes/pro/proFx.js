// 하늘섬 이펙트(2026-12-26): 필살기 그림(반 크기)을 전장 크기에 맞춰 냄. 규칙이 준 사건 하나마다 '무슨 일이 일어났는지' 한눈에 보이는 장면 하나.
// 그림 fxMeta.js(tools/dotpaint/ult/half.py). 여기 숫자는 화면 px, 깊이: 땅 자국 60 · 동물 100+y · 앞 이펙트 900~
import Phaser from 'phaser';
import META from './fxMeta.js';
import { sfx } from '../sfx.js';
import { flyShot, shotOf } from '../shots.js';
import { KIT } from '../../logic/pro/kit.js';
export const FXU = 0.6;   // 연전보다 동물이 작은 만큼
const key = (k) => 'profx-' + k, FLOOR = 60, FRONT = 900, TOP = 960;
export const INK = { bear: 0xf4a832, bison: 0xd6964a, dog: 0xfd8a2c, ant: 0xf08c28, frog: 0x46b4f0, tiger: 0xffd034, fox: 0x3ce0c8, snake: 0x5ae48c, rabbit: 0xb8b4ff, rooster: 0xffc43c, crow: 0xff9c2e, wolf: 0x98ccff, eagle: 0x92dcff, bighorn: 0xf2bc3c, grasshopper: 0xa6ee5e, monkey: 0xfcb434 };
export function queueFx(scene, kinds) { for (const k of kinds) if (META[k] && !scene.textures.exists(key(k))) scene.load.image(key(k), `assets/pro/fx/${k}.webp`); }
export function dropFx(scene) { for (const k of Object.keys(META)) if (scene.textures.exists(key(k))) scene.textures.remove(key(k)); }

export class ProFx {
  constructor(sc) { this.sc = sc; this.live = new Set(); this.ghosts = new Set(); }
  /** 그 그림판을 쓰는 분신을 모두 치움(그림판을 지우기 전에 꼭) */
  forget(k) { for (const g of [...this.ghosts]) if (g.scene && g.texture?.key === k) { this.sc.tweens.killTweensOf(g); g.destroy(); } }
  get rate() { return this.sc.fxRate ?? 1; }
  ms(t) { return Math.max(1, t / this.rate); }
  after(t, fn) { this.sc.time.delayedCall(this.ms(t), () => this.sc.sys?.isActive() && fn()); }
  tw(targets, o) { return this.sc.tweens.add({ targets, ...o, duration: this.ms(o.duration ?? 200), delay: o.delay ? this.ms(o.delay) : 0 }); }
  frames(k, n) {
    const m = META[k]?.[n], T = this.sc.textures; if (!m || !T.exists(key(k))) return null; const tex = T.get(key(k));
    if (!tex.has(n + 0)) { tex.setFilter(Phaser.Textures.FilterMode.NEAREST); m[3].forEach(([x, y, w, h, l, t], i) => tex.add(n + i, 0, x, y, w, h)?.setTrim(m[0], m[1], l, t, w, h)); }
    return { n: m[3].length, ms: m[2], z: (m[4] ?? 1) * 2 * FXU, ox: m[5] ?? 0.5, oy: m[6] ?? 0.5, px: (tex.pxOf ??= {})[n] ??= Math.max(...m[3].map(([, , w, h]) => w * h)) };
  }
  sprite(k, n, x, y, { s = 1, depth = FRONT, dir = 1, alpha = 1, angle = 0, tint = null, glow = false } = {}) {
    const m = this.frames(k, n); if (!m) return null; const o = this.sc.add.image(x, y, key(k), n + 0).setOrigin(dir < 0 ? 1 - m.ox : m.ox, m.oy).setScale(m.z * s).setFlipX(dir < 0).setDepth(depth).setAlpha(alpha).setAngle(angle * dir);
    if (tint != null) o.setTint(tint); if (glow) o.setBlendMode('ADD'); o.m = m; o.show = (i) => o.scene && o.setFrame(n + Math.max(0, Math.min(m.n - 1, i))); return o;
  }
  /** 장을 차례로 넘기고 사라짐. loop(ms) = 되풀이, on = 따라다닐 동물 화면(이때 x·y는 떨어진 거리) */
  play(k, n, x, y, o = {}) {
    const go = () => {
      const L = this.sc.stageLoad, f0 = this.frames(k, n), name = k + '/' + n, px = (f0?.px ?? 0) * ((f0?.z ?? 0) * (o.s ?? 1)) ** 2; if (L && f0 && !L.take(name, px, !!o.on || !!o.must || n === 'mark')) return;   // 화면 관리: 버거운 기기에서는 되풀이되는 것만 덜 냄
      const g = this.sprite(k, n, o.on ? o.on.c.x + x : x, o.on ? o.on.c.y + y : y, o); if (!g) return; L?.hold(name, px, g); const m = g.m; let i = 0, t = 0, end = false; const loop = o.loop ?? 0, total = loop || m.n * m.ms * (o.pace ?? 1); this.live.add(g);
      g.tick = (dt) => { t += dt * this.rate; if (o.on) { if (!o.on.c?.scene) return kill(); g.setPosition(o.on.c.x + x, o.on.c.y + y); } const j = Math.floor(t / (m.ms * (o.pace ?? 1))); if (j !== i) { i = j; if (loop) g.show(i % m.n); else if (i < m.n) g.show(i); } if (loop && o.out && t > total - o.out && !end) { end = true; } if (end) g.setAlpha((o.alpha ?? 1) * Math.max(0, (total - t) / o.out)); if (t >= total) kill(); };
      const kill = () => { this.live.delete(g); if (g.scene) g.destroy(); };
    };
    if (o.delay) this.after(o.delay, go); else go();
  }
  tick(dt) { for (const g of [...this.live]) g.scene ? g.tick(dt) : this.live.delete(g); }
  fly(k, n, a, b, ms, o = {}) { const g = this.sprite(k, n, a.x, a.y, { dir: 1, ...o }); if (!g) return o.hit?.(); if (o.aim) { g.setRotation(Math.atan2(b.y - a.y, b.x - a.x)); } else if (b.x < a.x) g.setFlipX(true); const q = { u: 0 }; let f = 0; this.tw(q, { u: 1, duration: ms, ease: o.ease ?? 'Linear', onUpdate: () => { if (!g.scene) return; g.setPosition(a.x + (b.x - a.x) * q.u, a.y + (b.y - a.y) * q.u - (o.arc ?? 0) * 4 * q.u * (1 - q.u)); if (++f % 3 === 0) g.show((f / 3 | 0) % g.m.n); if (o.spin) g.angle += o.spin; if (o.fade) g.setAlpha((o.alpha ?? 1) * (q.u > 0.7 ? (1 - q.u) / 0.3 : 1)); }, onComplete: () => { g.destroy(); o.hit?.(); } }); }
  drop(k, n, x, y, o = {}) { const g = this.sprite(k, n, x, y - (o.from ?? 240), { ...o, alpha: 0.2 }); if (!g) return o.land?.(); this.tw(g, { y, alpha: 1, duration: o.ms ?? 180, ease: 'Quad.in', onComplete: () => { o.land?.(); this.tw(g, { alpha: 0, duration: 200, delay: o.hold ?? 160, onComplete: () => g.destroy() }); } }); }
  shake(ms, k) { this.sc.quake?.(this.ms(ms), k); }
  boom(k, x, y, s = 1, sh = 0.005) { this.play(k, 'quake', x, y, { s, depth: FLOOR + 2 }); if (META[k].dust) for (const d of [-1, 1]) this.play(k, 'dust', x + d * 34 * s, y + 3, { s: s * 0.7, dir: -d, depth: FRONT }); this.shake(200, sh); }
  /** 큰 분신(혼령): 쓰는 동물과 똑같이 생긴 빛나는 그림 */
  ghost(v, x, y, { f = 2, alpha = 0.75, ms = 600, depth = 95, tint = 0xffffff, dx = 0 } = {}) { const s = v?.rig?.view?.sprite; if (!s?.scene) return; const m = s.getWorldTransformMatrix(), L = this.sc.stageLoad, name = 'mirror/' + s.texture.key, px = s.frame.cutWidth * s.frame.cutHeight * (m.scaleX * f) ** 2; if (L && !L.take(name, px)) return; const o = this.sc.add.image(x, y, s.texture.key, s.frame.name).setOrigin(s.originX, s.originY).setScale(Math.abs(m.scaleX) * f, Math.abs(m.scaleY) * f).setFlipX(s.flipX).setDepth(depth).setAlpha(0).setTint(tint).setBlendMode('ADD'); L?.hold(name, px, o); this.ghosts.add(o); o.once('destroy', () => this.ghosts.delete(o)); this.tw(o, { alpha, x: x + dx, duration: 140, onComplete: () => this.tw(o, { alpha: 0, x: x + dx * 2, duration: 260, delay: ms - 300, onComplete: () => o.destroy() }) }); return o; }
  shot(v, t, sp, stage) { flyShot(this.sc, shotOf({ kind: 'base', speciesId: sp, stage, parts: [sp] }), [v.c.x + v.face * 14, v.c.y - 24], [t.x, t.y - 16], { size: 0.62 }); }
}
const near = (P, x, y, r) => P.filter((q) => Math.hypot(q.c.x - x, (q.c.y - y) * 1.4) < r);
/** 준비 동작이 끝나고 기술·필살기가 벌어지는 순간. A = { fx, v 쓰는 동물, sp, x, y 노린 곳, d 방향, pals, foes 화면 목록 } */
const FIRE = {
  bear: { s: (A) => { A.fx.play('bear', 'wave', A.v.c.x + A.d * 14, A.v.c.y - 26, { s: 0.6, dir: A.d }); A.fx.play('bear', 'quake', A.v.c.x, A.v.c.y, { s: 0.7, depth: FLOOR }); sfx('roar', -6); }, u: (A) => { const { fx, v } = A; fx.ghost(v, v.c.x - A.d * 10, v.c.y + 14, { f: 2.5, ms: 900, tint: 0xffdc9a }); fx.play('bear', 'wave', v.c.x, v.c.y - 30, { s: 1.2, dir: A.d }); fx.after(180, () => fx.play('bear', 'wave', v.c.x, v.c.y - 30, { s: 1.6, dir: A.d, alpha: 0.8 })); fx.drop('bear', 'paw', v.c.x + A.d * 70, v.c.y + 4, { dir: A.d, land: () => { fx.boom('bear', v.c.x + A.d * 70, v.c.y, 1, 0.009); fx.play('bear', 'crack', v.c.x + A.d * 70, v.c.y + 4, { s: 0.9, depth: FLOOR }); sfx('slam'); } }); } },
  bison: { s: (A) => { A.fx.play('bison', 'dust', A.v.c.x - A.d * 16, A.v.c.y + 4, { s: 0.8, dir: A.d }); sfx('stampede', -6); }, u: (A) => { const { fx, v } = A; for (let i = 0; i < 4; i++) fx.after(i * 70, () => fx.ghost(v, v.c.x - A.d * 50, v.c.y + (i - 1.5) * 26, { f: 1.2, alpha: 0.7, ms: 900, tint: 0xffc890, depth: FRONT - 20 + i, dx: A.d * 230 })); for (let i = 0; i < 7; i++) fx.after(60 + i * 80, () => fx.play('bison', 'dust', v.c.x - A.d * 26, v.c.y + ((i * 37) % 40) - 18, { s: 1, dir: A.d })); fx.play('bison', 'crack', v.c.x + A.d * 120, v.c.y + 4, { s: 1.2, depth: FLOOR }); fx.shake(700, 0.007); sfx('stampede'); } },
  bighorn: { s: (A) => { A.fx.play('bighorn', 'shine', A.v.c.x + A.d * 18, A.v.c.y - 20, { s: 0.55, dir: A.d }); sfx('clash', -4); }, u: (A) => { const { fx, v } = A; for (const [i, y] of [-44, 0, 44].entries()) fx.after(i * 90, () => fx.drop('bighorn', 'shield', v.c.x + A.d * (64 - Math.abs(y) * 0.3), v.c.y + y + 10, { s: 0.85, hold: 700, depth: FRONT - 20 + i, dir: A.d, land: () => { fx.boom('bighorn', v.c.x + A.d * 60, v.c.y + y, 0.7, 0.005); sfx('shield'); } })); fx.after(330, () => fx.play('bighorn', 'wave', v.c.x + A.d * 80, v.c.y - 20, { s: 1, dir: A.d })); } },
  dog: { s: (A) => { A.fx.play('dog', 'bite', A.x, A.y - 18, { s: 0.55, delay: 120 }); }, u: (A) => { const { fx } = A; near(A.foes, A.v.c.x, A.v.c.y, 220).slice(0, 3).forEach((q, i) => { fx.after(i * 130, () => { fx.play('dog', 'flame', q.c.x, q.c.y + 3, { s: 0.7 }); fx.play('dog', 'bite', q.c.x, q.c.y - 18, { s: 1 + i * 0.12 }); fx.after(120, () => { fx.play('dog', 'blast', q.c.x, q.c.y - 16, { s: 0.9 }); fx.shake(130, 0.007); sfx('alphaHit'); }); }); }); } },
  ant: { u: (A) => { const { fx, v } = A; for (let i = 0; i < 10; i++) fx.after(i * 30, () => fx.ghost(v, v.c.x - A.d * 30, v.c.y - 50 + (i * 43) % 100, { f: 0.7, alpha: 0.8, ms: 520, tint: 0xffb060, depth: FRONT - 30, dx: A.d * 90 })); sfx('stampede', -4); } },
  frog: { s: (A) => { A.sc.tongue(A.v, A.x, A.y); sfx('tongue'); }, u: () => {} },
  tiger: { s: () => sfx('alphaSwing', -4), u: (A) => { A.fx.ghost(A.v, A.v.c.x - A.d * 6, A.v.c.y + 12, { f: 2.4, ms: 800, tint: 0xffe070 }); A.fx.play('tiger', 'wave', A.v.c.x + A.d * 20, A.v.c.y - 26, { s: 0.9, dir: A.d }); sfx('roar'); } },
  wolf: { s: (A) => { A.fx.play('wolf', 'slash', A.x, A.y - 16, { s: 0.55, dir: A.d, delay: 150 }); sfx('slash', -4); }, u: (A) => { const m = A.fx.sprite('wolf', 'moon', A.x, A.y - 120, { depth: 94, alpha: 0 }); if (m) A.fx.tw(m, { alpha: 0.9, y: A.y - 150, duration: 260, yoyo: true, hold: 800, onComplete: () => m.destroy() }); sfx('howl'); } },
  eagle: { s: (A) => { A.fx.play('eagle', 'gust', A.x, A.y - 10, { s: 0.55, dir: A.d, delay: 200 }); }, u: (A) => { A.fx.ghost(A.v, A.v.c.x, A.v.c.y - 60, { f: 2.4, ms: 900, tint: 0xbfe8ff, depth: TOP, dx: A.d * 160 }); A.fx.play('eagle', 'gust', A.v.c.x + A.d * 60, A.v.c.y - 20, { s: 1.2, dir: A.d }); sfx('gust'); } },
  crow: { s: () => sfx('gust', -6), u: (A) => { const e = A.fx.sprite('crow', 'eye', A.v.c.x, A.v.c.y - 24, { s: 0.3, depth: 94, alpha: 0 }); if (e) A.fx.tw(e, { alpha: 1, scale: e.scale * 3, angle: 60, duration: 420, yoyo: true, hold: 700, onComplete: () => e.destroy() }); for (let i = 0; i < 8; i++) A.fx.after(i * 40, () => A.fx.ghost(A.v, A.v.c.x - A.d * 60, A.v.c.y - 70 + (i * 31) % 90, { f: 0.7, alpha: 0.8, ms: 700, tint: 0xffc070, depth: TOP, dx: A.d * 190 })); } },
  fox: { s: (A) => { A.fx.fly('fox', 'orb', { x: A.v.c.x + A.d * 12, y: A.v.c.y - 26 }, { x: A.x, y: A.y - 8 }, 420, { s: 0.9, aim: true, arc: 0 }); sfx('fire', -4); }, u: (A) => { for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.05 + 0.9 * i / 8); A.fx.after(i * 22, () => A.fx.fly('fox', 'orb', { x: A.v.c.x + Math.cos(a) * 60, y: A.v.c.y - 30 + Math.sin(a) * 46 }, { x: A.x + ((i * 37) % 90) - 45, y: A.y - 6 + ((i * 23) % 40) - 20 }, 330, { s: 0.7, aim: true })); } sfx('fire'); } },
  snake: { s: (A) => { A.fx.play('snake', 'mist', A.x, A.y - 6, { s: 0.6 }); sfx('tongue', -6); }, u: (A) => { const e = A.fx.sprite('snake', 'eye', A.x, A.y - 120, { s: 0.9, depth: TOP, alpha: 0 }); if (e) { e.show(3); const y = e.scaleY; e.scaleY = y * 0.05; A.fx.tw(e, { scaleY: y, alpha: 1, duration: 220, ease: 'Back.out' }); A.fx.tw(e, { alpha: 0, duration: 260, delay: 1100, onComplete: () => e.destroy() }); } sfx('magic'); } },
  monkey: { s: (A) => { A.fx.play('monkey', 'smoke', A.v.c.x, A.v.c.y + 2, { s: 0.8 }); sfx('charm', -4); }, u: (A) => { A.fx.play('monkey', 'smoke', A.v.c.x, A.v.c.y + 2, { s: 1 }); sfx('alphaSwing'); } },
  rabbit: { s: () => sfx('heal', -6), u: (A) => { const m = A.fx.sprite('rabbit', 'moon', A.x, A.y - 40, { depth: 94, alpha: 0 }); if (m) A.fx.tw(m, { alpha: 0.95, y: A.y - 100, duration: 340, yoyo: true, hold: 900, onComplete: () => m.destroy() }); sfx('magic'); } },
  rooster: { s: (A) => { A.fx.play('rooster', 'wave', A.v.c.x + A.d * 14, A.v.c.y - 28, { s: 0.55, dir: A.d }); near(A.pals, A.v.c.x, A.v.c.y, 250).forEach((q) => A.fx.play('rooster', 'heal', 0, 4, { s: 0.7, on: q })); sfx('voice_rooster', -4); }, u: (A) => { const m = A.fx.sprite('rooster', 'sun', A.v.c.x, A.v.c.y - 10, { depth: 94, alpha: 0, s: 0.42 }); if (m) A.fx.tw(m, { alpha: 0.85, y: A.v.c.y - 78, angle: 24, duration: 480, yoyo: true, hold: 1700, onComplete: () => m.destroy() }); sfx('voice_rooster'); } },
  grasshopper: { s: (A) => { A.fx.play('grasshopper', 'song', A.v.c.x, A.v.c.y - 30, { s: 0.7 }); sfx('note', -2); }, u: (A) => { A.fx.drop('grasshopper', 'flag', A.v.c.x + A.d * 26, A.v.c.y + 6, { hold: 3600, land: () => A.fx.boom('grasshopper', A.v.c.x + A.d * 26, A.v.c.y + 4, 0.8, 0.004) }); for (let i = 0; i < 6; i++) A.fx.after(200 + i * 160, () => A.fx.play('grasshopper', i % 2 ? 'fire' : 'fire2', A.v.c.x + ((i * 97) % 240) - 120, A.v.c.y - 120 - (i * 31) % 50, { s: 0.8, depth: TOP })); sfx('hundred'); } },
};
export function fireFx(A, ult) { FIRE[A.sp]?.[ult ? 'u' : 's']?.(A); }
/** 땅에 깔리는 기술(zone 사건): 예고 → 터짐 */
export function zoneFx(fx, z, sp, foes, pals) {
  const D = z.delay * 1000, x = z.x, y = z.y, F = () => near(foes(), x, y, z.r + 30), S = z.r / 82;
  if (z.delay > 0.2 && !z.shot) fx.play(sp, 'mark', x, y, { s: S * 1.5, depth: FLOOR, loop: D + 120, out: 100 });
  switch (z.kind) {
    case 'spear': fx.after(D, () => { for (let i = -1; i < 2; i++) fx.play('ant', 'spear', x + i * 26, y + 6 + Math.abs(i) * 4, { s: 0.42 }); fx.play('ant', 'quake', x, y, { s: 0.6, depth: FLOOR }); sfx('slam', -8); }); break;
    case 'spearRing': fx.after(D, () => { for (let i = 0; i < 10; i++) { const a = i * 0.628; fx.after(i * 24, () => fx.play('ant', 'spear', x + Math.cos(a) * z.r * 0.72, y + Math.sin(a) * z.r * 0.5 + 6, { s: 0.6, depth: FRONT + Math.sin(a) * 20 })); } for (const q of F()) fx.play('ant', 'spear', q.c.x, q.c.y + 6, { s: 0.75 }); fx.play('ant', 'crack', x, y, { s: 1.1, depth: FLOOR }); fx.shake(320, 0.008); sfx('slam'); }); break;
    case 'foxfire': fx.after(D, () => { fx.play('fox', 'flame', x, y + 5, { s: 0.8 }); fx.play('fox', 'ring', x, y, { s: 0.9, depth: FLOOR }); sfx('fire', -3); }); break;
    case 'poison': fx.after(D, () => { for (const [i, dx, dy] of [[0, -34, -6], [1, 32, 4], [2, 0, 14]]) fx.play('snake', 'mist', x + dx, y + dy, { s: 0.6, loop: z.dur * 1000, out: 400, dir: i % 2 ? -1 : 1, depth: FLOOR + 3, alpha: 0.85 }); }); break;
    case 'claw': for (const [t, d, s, a] of [[0, 1, 0.75, -10], [300, -1, 0.75, 8], [600, 1, 1.05, -4]]) fx.after(D + t, () => { fx.play('tiger', 'claw', x, y - 22, { s, dir: d, angle: a, depth: TOP }); fx.shake(120, 0.006); sfx('alphaSwing'); if (t === 600) for (const q of F()) fx.play('tiger', 'bolt', q.c.x, q.c.y + 3, { s: 0.6, depth: TOP }); }); break;
    case 'bolt': fx.after(D, () => { fx.play('eagle', 'bolt', x, y + 3, { s: 0.85, depth: TOP }); fx.play('eagle', 'blast', x, y - 14, { s: 0.7 }); fx.play('eagle', 'quake', x, y, { s: 0.6, depth: FLOOR }); fx.shake(150, 0.008); sfx('bolt'); }); break;
    case 'beam': fx.after(D, () => { const a = Math.atan2(z.uy / 1.4, z.ux); for (let i = 0; i < 3; i++) fx.after(i * 260, () => { const g = fx.sprite('crow', 'beam', x, y - 20, { s: 1, depth: TOP }); if (!g) return; g.setRotation(a); let k = 0; const ev = fx.sc.time.addEvent({ delay: g.m.ms, loop: true, callback: () => { if (!g.scene) return ev.remove(); if (++k >= g.m.n) { ev.remove(); g.destroy(); } else g.show(k); } }); }); fx.shake(800, 0.007); sfx('bolt'); }); break;
    case 'whirl': fx.after(D, () => { for (let i = 0; i < 6; i++) { const a = i * 1.047; fx.play('fox', 'flame', x + Math.cos(a) * z.r * 0.6, y + Math.sin(a) * z.r * 0.42 + 6, { s: 0.75, loop: z.dur * 1000, out: 300, dir: i % 2 ? 1 : -1, depth: FRONT + Math.sin(a) * 20, delay: i * 40 }); } fx.play('fox', 'flame', x, y + 8, { s: 1.15, loop: z.dur * 1000, out: 300, depth: FRONT + 4 }); fx.play('fox', 'ring', x, y, { s: 1.4, depth: FLOOR }); fx.shake(500, 0.005); sfx('fire'); }); break;
    case 'stone': fx.after(D, () => { for (const q of F()) { fx.play('snake', 'stone', q.c.x, q.c.y + 2, { s: 0.75 }); fx.play('snake', 'crackle', q.c.x, q.c.y - 14, { s: 0.8, depth: TOP }); } fx.play('snake', 'ring', x, y, { s: 1.3, depth: FLOOR }); fx.shake(260, 0.007); sfx('shatter'); }); break;
    case 'staff': { const g = fx.sprite('monkey', 'staff', x, y - 14, { depth: TOP }); const a = Math.atan2(z.uy / 1.4, z.ux); if (g) { const w = g.frame.realWidth, sx = g.scaleX, s = z.ux >= 0 ? -1.4 : Math.PI + 1.4; g.scaleX = sx * 0.3; g.scaleY *= 1.3; g.setRotation(s); fx.tw(g, { scaleX: z.len / w, duration: D * 0.6, ease: 'Cubic.out' }); fx.tw(g, { rotation: z.ux >= 0 ? a : a < 0 ? a + Math.PI * 2 : a, duration: D * 0.4, delay: D * 0.6, ease: 'Quad.in', onComplete: () => { for (let i = 1; i < 4; i++) fx.play('monkey', 'quake', x + z.ux * z.len * i / 4, y + z.uy * z.len * i / 4 / 1.4, { s: 0.8, depth: FLOOR }); fx.play('monkey', 'crack', x + z.ux * z.len * 0.6, y + z.uy * z.len * 0.6 / 1.4, { s: 1, depth: FLOOR }); fx.shake(260, 0.01); sfx('slam'); fx.tw(g, { alpha: 0, duration: 220, delay: 160, onComplete: () => g.destroy() }); } }); } break; }
    case 'moonpit': for (const [t, dx, s] of [[D - 160, 0, 0.8], [D + 160, 40, 0.7], [D + 340, -36, 0.9]]) fx.after(Math.max(1, t), () => fx.drop('rabbit', 'pestle', x + dx, y + 6, { s, ms: 160, land: () => { fx.boom('rabbit', x + dx, y, 0.8, 0.006); fx.play('rabbit', 'star', x + dx, y - 26, { s: 0.6, depth: TOP }); sfx('slam', -3); } })); break;
    case 'dawn': for (const q of pals()) fx.play('rooster', 'column', 0, 4, { s: 0.55, loop: z.dur * 1000, out: 400, depth: 96, on: q, alpha: 0.75 }); break;
    default: break;
  }
}
