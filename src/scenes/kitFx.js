// 스킬셋 장면(2026-12-30): 종마다 스킬 1·2·3이 한눈에 다르게. 규칙은 logic/kits.js, 여기는 그림만.
//  - 재료는 필살기와 같은 종별 마법 그림(ult_<종>)을 작은 크기로. 어둡게 하기·느린 화면은 필살기만의 것이라 쓰지 않음
//  - 몸동작의 닿는 순간에 play()가 불리고, 장면이 맞는 때에 k.hit()을 부르면 숫자와 맞는 반응이 나옴
import { UltKit } from './animalUlts.js';
import { fxKey } from './fxSheet.js';
import { sfx } from './sfx.js';
import { kitIcon } from './kitUi.js';

const ok = (v) => !!v?.c?.scene, feet = (v) => v.c.y + 34 * (v.c.scaleY || 1);
const FLOOR = 96, OVER = 1492, UP = 1500;      // 발밑(캐릭터 뒤) · 캐릭터 앞 · 그 위
// 큰 기술일수록 크게(2026-12-30 시각 위계): 필살기를 100으로 스킬 1 · 2 · 3 · 합체기. 등급은 그 안에서 조금만
const SLOT_SIZE = { Q: 0.42, W: 0.58, E: 0.82, X: 1.02 }, RANK_SIZE = [0.93, 1, 1.07];

class SkillKit extends UltKit {
  constructor(sc, sp, v, rank, T, P, slot = 'W') {
    super(sc, sp, v); this.g = Math.min(1.15, this.g) * (SLOT_SIZE[slot] ?? 0.67) * RANK_SIZE[rank - 1]; this.ultScale = Math.min(1, this.ultScale) * 0.86; this.rank = rank; this.T = T; this.P = P;
    const to = T[0]; this.dir = to && to.c.x < v.c.x - 8 ? -1 : 1;
  }
  aims(n = 9) { const t = this.T.filter(ok); return (t.length ? t : this.foes).slice(0, n); }
  /** 여럿을 맞히는 자리: 가운데. 서로 멀리 떨어져 있으면 빈 땅 대신 첫 적의 발밑 */
  mid(list) { const a = super.mid(list), far = list.some((v) => Math.hypot(v.c.x - a.x, feet(v) - a.y) > 150); return far ? { x: list[0].c.x, y: feet(list[0]) } : a; }
  floor(k, x, y, o = {}) { this.fx(k, x, y, { depth: FLOOR, ...o }); }
  front(k, x, y, o = {}) { this.fx(k, x, y, { depth: OVER, ...o }); }
  over(k, x, y, o = {}) { this.fx(k, x, y, { depth: UP, ...o }); }
  thud(x, y, s = 1, shake = 0.005) { this.floor('quake', x, y, { s }); this.shake(this.ms(170), shake); }
  hurt(list, px = 16, hop = 12) { list.forEach((q) => this.blow(q, px * this.dir, hop, 0.28)); }
  bless(list, k = 'heal', s = 0.95) { list.forEach((q, i) => this.after(i * 55, () => { if (ok(q)) this.front(k, q.c.x, feet(q) + 4, { s }); })); }
  /** 보호막을 받은 친구: 발밑 고리만(방울은 전장이 보호막이 있는 동안 늘 그림) */
  shell(list) { list.forEach((q, i) => this.after(i * 55, () => ok(q) && this.floor('ring', q.c.x, feet(q), { s: 0.95 }))); }
  each(T, gap, fn) { T.forEach((q, i) => this.after(i * gap, () => ok(q) && fn(q, i))); }
  /** 몸에서 적에게 날아가는 것(차례로) */
  throwAll(key, T, o = {}) { T.forEach((q, i) => { if (ok(q)) this.fly(key, { x: this.x + this.dir * 22, y: this.y - 26 }, { x: q.c.x, y: q.c.y - 16 }, this.ms(o.ms ?? 210), { s: 0.8, depth: UP, delay: this.ms(i * (o.gap ?? 60)), ...o, hit: () => { if (ok(q)) o.on?.(q, i); if (!i) this.hit(); } }); }); if (!T.length) this.hit(); }
}
const pulse = (k, key = 'wave', s = 1.05, o = {}) => k.front(key, k.x + k.dir * 30, k.y - 40, { s, ...o });

/** 종마다 스킬 1·2·3. T = 맞는 적들, P = 도움받는 친구들 */
const ACTS = {
  bear: {
    Q(k, T) { const m = k.mid(T); k.drop('paw', m.x, m.y + 6, { from: 210, ms: 120, s: 0.95, hold: 120, depth: UP, onLand: () => { k.thud(m.x, m.y, 0.95, 0.008); k.each(T, 40, (q) => k.front('hit', q.c.x, q.c.y - 14, { s: 1 })); k.hurt(T, 20, 14); k.hit(); k.sfx('slam'); } }); },
    W(k, T, P) { k.floor('ring', k.x, k.f, { s: 1.2 }); k.shell(P); k.after(90, () => k.hit()); },
    E(k, T) { const m = k.mid(T); k.v.kick = { t: 0, dur: 0.3, px: 0, hop: 34 }; k.after(130, () => { k.floor('crack', k.x + (m.x - k.x) * 0.5, m.y + 6, { s: 1.15 }); k.thud(k.x, k.f, 1, 0.009); k.sfx('slam'); }); k.after(210, () => { k.thud(m.x, m.y, 1.02); k.each(T, 45, (q) => k.front('dust', q.c.x, feet(q) + 4, { s: 0.9 })); k.hurt(T, 6, 30); k.hit(); }); },
  },
  tiger: {
    Q(k, T) { const q = T[0]; if (!q) return k.hit(); k.front('claw', q.c.x - k.dir * 8, q.c.y - 18, { s: 0.95, angle: -8 }); k.sfx('alphaSwing'); k.after(90, () => { k.hurt([q], 22, 16); k.front('hit', q.c.x, q.c.y - 14, { s: 1.15 }); k.hit(); }); },
    W(k, T) { pulse(k, 'wave', 1.15); k.after(120, () => pulse(k, 'wave', 1.4, { alpha: 0.75 })); k.shake(k.ms(260), 0.005); k.sfx('slam'); k.after(150, () => { k.each(T, 45, (q) => k.floor('mark', q.c.x, feet(q), { s: 1.05 })); k.hurt(T, 26, 6); k.hit(); }); },
    E(k, T) { const q = T[0]; if (!q) return k.hit(); k.over('bolt', q.c.x, feet(q) + 4, { s: 1.05 }); k.after(80, () => { k.front('blast', q.c.x, q.c.y - 10, { s: 1.05 }); k.each(T.slice(1), 70, (r) => k.front('hit', r.c.x, r.c.y - 12, { s: 0.9 })); k.hurt(T, 18, 26); k.shake(k.ms(200), 0.009); k.hit(); k.sfx('slam'); }); },
  },
  fox: {
    Q(k, T) { const L = T.length ? [0, 1, 2].map((i) => T[i % T.length]) : []; k.throwAll('orb', L, { arc: 46, gap: 75, aim: true, s: 0.95, on: (q) => { k.front('hit', q.c.x, q.c.y - 14, { s: 0.85 }); k.hurt([q], 10, 8); } }); },
    W(k, T) { k.each(T, 70, (q) => { k.floor('mark', q.c.x, feet(q), { s: 1.35 }); k.over('orb', q.c.x, q.c.y - 78, { s: 0.7, loop: k.ms(520), out: 160, angle: 90 }); k.skin(q, 0xb48aff, 420, 0.55); }); k.after(120, () => k.hit()); },
    E(k, T) { k.floor('rune', k.x, k.f, { s: 0.8 }); k.each(T, 70, (q, i) => { k.floor('ring', q.c.x, feet(q), { s: 0.9 }); k.front('flame', q.c.x, feet(q) + 6, { s: 0.92, loop: k.ms(360), out: 160, dir: i % 2 ? -1 : 1 }); }); k.after(130, () => { k.hurt(T, 4, 24); k.hit(); }); },
  },
  rabbit: {
    Q(k, T) { const q = T[0]; if (!q) return k.hit(); k.front('hit', q.c.x, q.c.y - 10, { s: 1.15 }); k.front('star', q.c.x, q.c.y - 20, { s: 0.72 }); k.front('dust', q.c.x, feet(q) + 4, { s: 0.75 }); k.hurt(T, 38, 14); k.hit(); },
    W(k, T, P) { P.forEach((q, i) => ok(q) && k.fly('star', { x: k.x, y: k.y - 50 }, { x: q.c.x, y: q.c.y - 30 }, k.ms(240), { s: 0.3, arc: 60, depth: UP, delay: k.ms(i * 70), hit: () => ok(q) && k.front('heal', q.c.x, feet(q) + 4, { s: 1 }) })); k.after(200, () => k.hit()); },
    E(k, T, P) { const m = k.mid(T); k.drop('pestle', m.x, m.y + 6, { from: 230, ms: 130, s: 0.95, hold: 130, depth: UP, angle: 8 * k.dir, onLand: () => { k.thud(m.x, m.y, 0.9, 0.009); k.front('star', m.x, m.y - 40, { s: 0.8 }); k.each(T, 40, (q) => k.front('hit', q.c.x, q.c.y - 14, { s: 0.85 })); k.hurt(T, 6, 30); k.hit(); k.sfx('slam'); if (k.rank > 2) k.bless(P); } }); },
  },
  rooster: {
    Q(k, T, P) { pulse(k, 'wave', 0.8); k.after(90, () => pulse(k, 'wave', 1, { alpha: 0.8 })); k.after(120, () => { k.bless(P.slice(0, 6), 'heal', 0.72); k.hit(); }); },
    W(k, T, P) { k.each(P, 60, (q) => { k.front('column', q.c.x, feet(q) + 4, { s: 0.72, depth: q.c.depth - 1, loop: k.ms(360), out: 220 }); k.front('heal', q.c.x, feet(q) + 4, { s: 0.95 }); }); k.after(150, () => k.hit()); },
    E(k, T) { const m = k.mid(T), s = k.live('sun', k.x, k.y - 40, { s: 0.34, depth: k.v.c.depth - 2, alpha: 0 }); if (s) { k.tw(s, { y: k.y - 96, alpha: 1, duration: 200, ease: 'Back.out' }); k.gone(s, 240, 460); } k.after(170, () => k.fly('wave', { x: k.x + k.dir * 40, y: m.y - 50 }, { x: m.x + k.dir * 130, y: m.y - 50 }, k.ms(260), { s: 1.05, depth: OVER, fade: true })); k.after(320, () => { k.each(T, 35, (q) => k.front('hit', q.c.x, q.c.y - 12, { s: 0.85 })); k.hurt(T, 24, 8); k.hit(); }); },
  },
  crow: {
    Q(k, T) { const q = T[0], L = q ? [q, q, q, T[1] ?? q] : []; k.throwAll('feather', L, { gap: 55, ms: 170, wave: 18, s: 1.05, on: (r) => { k.front('hit', r.c.x + (Math.random() - 0.5) * 26, r.c.y - 14 + (Math.random() - 0.5) * 24, { s: 0.62 }); k.hurt([r], 7, 4); } }); },
    W(k, T) { k.each(T, 80, (q) => { const e = k.live('eye', q.c.x, q.c.y - 100, { s: 0.27, depth: UP, alpha: 0 }); if (e) { k.tw(e, { alpha: 1, angle: 90, duration: 420 }); k.gone(e, 200, 520); } k.floor('mark', q.c.x, feet(q), { s: 1.2 }); }); k.after(170, () => { k.each(T, 40, (q) => k.front('hit', q.c.x, q.c.y - 14, { s: 0.95 })); k.hurt(T, 10, 8); k.hit(); }); },
    E(k, T) { const q = T[0]; if (!q) return k.hit(); const x0 = k.x + k.dir * 18, y0 = k.y - 26; k.over('beam', x0, y0, { s: Math.min(1.25, Math.max(0.6, Math.abs(q.c.x - x0) / 460)), angle: Math.atan2(q.c.y - 16 - y0, Math.abs(q.c.x - x0)) * 180 / Math.PI }); k.sfx('alphaSwing'); k.after(150, () => { k.each(T, 45, (r) => k.front('blast', r.c.x, r.c.y - 12, { s: 0.72 })); k.hurt(T, 22, 12); k.shake(k.ms(180), 0.006); k.hit(); }); },
  },
  bison: {
    Q(k, T) { const q = T[0]; if (!q) return k.hit(); k.front('burst', q.c.x - k.dir * 6, q.c.y - 12, { s: 1.05 }); k.front('dust', q.c.x - k.dir * 40, feet(q) + 4, { s: 0.9 }); k.shake(k.ms(180), 0.009); k.hurt([q], 46, 20); k.hit(); k.sfx('slam'); },
    W(k, T) { const m = k.mid(T), done = new Set(); let hit = false; [[0, -34, 0.62], [-60, 6, 0.74], [-26, 44, 0.66]].forEach(([dx, dy, f], i) => k.after(i * 60, () => { const o = k.spirit(m.x - k.dir * 420 + dx * k.dir, m.y + dy, { f, w: 2, sides: 3, depth: OVER + i, alpha: 0.9, flip: k.dir < 0 }); if (!o) { k.hit(); return; } let n = 0; k.tw(o, { x: m.x + k.dir * 330, duration: 520, ease: 'Quad.in', onUpdate: () => { if (!o.scene) return; if (++n % 8 === 0) k.front('dust', o.x - k.dir * 40, o.y + 6, { s: 0.55, alpha: 0.85, pace: 0.8 }); for (const q of T) if (!done.has(q) && ok(q) && (o.x - q.c.x) * k.dir > -40) { done.add(q); k.blow(q, 34 * k.dir, 34, 0.4); k.front('burst', q.c.x, q.c.y - 10, { s: 0.62 }); if (!hit) { hit = true; k.hit(); k.shake(k.ms(260), 0.007); } } }, onComplete: () => o.destroy() }); })); },
    E(k, T) { const m = k.mid(T); k.floor('crack', m.x - k.dir * 30, m.y + 6, { s: 1.05 }); k.after(80, () => { k.thud(m.x, m.y, 1.1, 0.01); k.each(T, 40, (q) => k.front('dust', q.c.x, feet(q) + 4, { s: 0.85 })); k.hurt(T, 4, 48); k.hit(); k.sfx('slam'); }); },
  },
  wolf: {
    Q(k, T) { const q = T[0]; if (!q) return k.hit(); k.front('slash', q.c.x - k.dir * 6, q.c.y - 16, { s: 0.95 }); k.sfx('alphaSwing'); k.after(80, () => { k.hurt([q], 18, 12); k.each(T, 50, (r) => k.floor('mark', r.c.x, feet(r), { s: 1.15 })); k.hit(); }); },
    W(k, T, P) { const mn = k.sprite('moon', k.x, k.y - 70, { s: 0.42, depth: k.v.c.depth - 2, alpha: 0 }); if (mn) { k.tw(mn, { y: k.y - 112, alpha: 0.95, duration: 220 }); k.gone(mn, 240, 520); } pulse(k, 'wave', 0.95, { angle: -16 }); k.after(130, () => pulse(k, 'wave', 1.15, { angle: -16, alpha: 0.75 })); k.after(160, () => { k.each(P, 40, (q) => k.floor('ring', q.c.x, feet(q), { s: 0.7 })); k.hit(); }); },
    E(k, T) { const q = T[0]; if (!q) return k.hit(); [[0, 1, 24], [95, -1, -20], [200, 1, 0]].forEach(([t, d, a], i) => k.after(t, () => { if (!ok(q)) return; k.front(i === 2 ? 'down' : 'slash', q.c.x, q.c.y - 16, { s: i === 2 ? 0.95 : 0.78, dir: k.dir * d, angle: a }); k.blow(q, (8 + i * 9) * k.dir, 8 + i * 7, 0.2); k.sfx('alphaSwing'); if (!i) k.after(60, () => k.hit()); })); k.after(270, () => { if (ok(q)) k.front('blast', q.c.x, q.c.y - 10, { s: 0.8 }); k.shake(k.ms(180), 0.008); }); },
  },
  eagle: {
    Q(k, T) { const m = k.mid(T); k.front('gust', m.x - k.dir * 40, m.y - 44, { s: 0.95 }); const o = k.spirit(m.x - k.dir * 380, m.y - 170, { f: 0.95, w: 2, sides: 3, depth: UP, alpha: 0.92, flip: k.dir < 0 }); if (o) k.tw(o, { x: m.x + k.dir * 380, duration: 420, ease: 'Sine.inOut', onUpdate: () => { if (o.scene) { const u = (o.x - m.x) * k.dir / 380; o.y = m.y - 10 - 150 * u * u; } }, onComplete: () => o.destroy() }); k.after(200, () => { k.each(T, 45, (q) => k.front('hit', q.c.x, q.c.y - 14, { s: 0.95 })); k.hurt(T, 26, 18); k.hit(); }); },
    W(k, T) { k.each(T, 95, (q, i) => { k.over('bolt', q.c.x, feet(q) + 4, { s: 0.85, dir: i % 2 ? -1 : 1 }); k.floor('quake', q.c.x, feet(q), { s: 0.55 }); k.blow(q, 4, 16, 0.24); if (!i) k.after(50, () => k.hit()); }); },
    E(k, T) { const q = T[0]; if (!q) return k.hit(); const o = k.spirit(q.c.x - k.dir * 210, q.c.y - 330, { f: 1.15, w: 3, depth: UP, flip: k.dir < 0 }); if (o) { o.setAngle(38 * k.dir); k.tw(o, { x: q.c.x, y: feet(q), duration: 190, ease: 'Quad.in', onComplete: () => k.gone(o, 160) }); } k.after(190, () => { if (!ok(q)) return k.hit(); k.front('blast', q.c.x, q.c.y - 14, { s: 1.05 }); k.thud(q.c.x, feet(q), 0.8, 0.01); for (let i = 0; i < 4; i++) k.fly('feather', { x: q.c.x, y: q.c.y - 30 }, { x: q.c.x + (i - 1.5) * 62, y: q.c.y + 14 }, k.ms(620), { s: 0.7, arc: 46, depth: UP, fade: true }); k.hurt([q], 10, 30); k.hit(); k.sfx('slam'); }); },
  },
  bighorn: {
    Q(k, T) { const q = T[0]; if (!q) return k.hit(); k.front('hit', q.c.x - k.dir * 10, q.c.y - 14, { s: 1.35 }); k.thud(q.c.x, feet(q), 0.7, 0.009); k.hurt(T, 34, 16); k.hit(); k.sfx('slam'); },
    W(k, T, P) { k.each(P, 80, (q) => { k.drop('shield', q.c.x + 34, feet(q) + 2, { from: 150, ms: 120, s: 0.62, hold: 420, depth: OVER, onLand: () => { if (!ok(q)) return; k.front('shine', q.c.x + 34, q.c.y - 20, { s: 0.55 }); k.floor('ring', q.c.x, feet(q), { s: 0.9 }); } }); }); k.after(140, () => k.hit()); k.sfx('shield'); },
    E(k, T) { const m = k.mid(T); k.fly('wave', { x: k.x + k.dir * 34, y: m.y - 44 }, { x: m.x + k.dir * 90, y: m.y - 44 }, k.ms(230), { s: 1.05, depth: OVER, fade: true }); k.after(170, () => { k.each(T, 35, (q) => k.front('hit', q.c.x, q.c.y - 12, { s: 0.9 })); k.hurt(T, 40, 14); k.shake(k.ms(180), 0.007); k.hit(); }); },
  },
  frog: {
    Q(k, T) { const q = T[0]; if (!q) return k.hit(); const g = k.scene.add.graphics().setDepth(OVER), p = { u: 0 }; const line = () => { g.clear(); if (!ok(q)) return; const x0 = k.x + k.dir * 20, y0 = k.y - 14, x = x0 + (q.c.x - x0) * p.u, y = y0 + (q.c.y - 10 - y0) * p.u, mx = (x0 + x) / 2, my = (y0 + y) / 2 - 16 * (1 - p.u); for (const [w, c] of [[11, 0x7a1c3a], [7, 0xf0647a], [3, 0xffb4be]]) { g.lineStyle(w, c, 1).beginPath(); g.moveTo(x0, y0); for (let i = 1; i <= 10; i++) { const t = i / 10; g.lineTo((1 - t) ** 2 * x0 + 2 * t * (1 - t) * mx + t * t * x, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * my + t * t * y); } g.strokePath(); } g.fillStyle(0xf0647a).fillCircle(x, y, 9).fillStyle(0xffb4be).fillCircle(x - 2, y - 3, 4); };
      k.tw(p, { u: 1, duration: 150, onUpdate: line, onComplete: () => { if (ok(q)) { k.front('hit', q.c.x, q.c.y - 14, { s: 1.05 }); k.blow(q, -46 * k.dir, 26, 0.36); } k.hit(); k.tw(p, { u: 0, duration: 240, delay: 70, onUpdate: line, onComplete: () => g.destroy() }); } }); },
    W(k, T, P) { k.front('geyser', k.x, k.f + 4, { s: 0.62, depth: k.v.c.depth - 1 }); k.after(170, () => { k.bless(P); k.hit(); }); },
    E(k, T) { const m = k.mid(T); k.v.kick = { t: 0, dur: 0.34, px: 0, hop: 70 }; const o = k.spirit(m.x, m.y - 300, { f: 1.25, w: 3, depth: UP, flip: k.dir < 0 }); if (o) k.tw(o, { y: m.y + 8, duration: 170, ease: 'Quad.in', onComplete: () => { o.squash = 0.7; k.tw(o, { squash: 1, duration: 160 }); k.gone(o, 180, 120); } }); k.after(170, () => { k.floor('splash', m.x, m.y, { s: 0.95 }); k.hurt(T, 16, 34); k.shake(k.ms(220), 0.01); k.hit(); k.sfx('slam'); }); },
  },
  grasshopper: {
    Q(k, T, P) { k.front('song', k.x + k.dir * 90, k.y - 66, { s: 0.72 }); k.after(130, () => { k.each(P, 40, (q) => { k.floor('ring', q.c.x, feet(q), { s: 0.7 }); q.kick = { t: 0, dur: 0.3, px: 0, hop: 16 }; }); k.hit(); }); },
    W(k, T, P) { P.forEach((q) => ok(q) && k.front('song', (k.x + q.c.x) / 2, Math.min(k.y, q.c.y) - 74, { s: 0.5, dir: q.c.x < k.x ? -1 : 1 })); k.after(200, () => { k.bless(P, 'heal', 1.05); k.hit(); }); },
    E(k, T, P) { const a = k.mid(T); [[-70, -120, 'fire'], [40, -156, 'fire2'], [110, -96, 'fire']].forEach(([dx, dy, f], i) => k.after(i * 110, () => { k.over(f, a.x + dx, a.y + dy, { s: 0.72 }); k.sfx('shoot'); })); k.after(140, () => { k.each(T, 40, (q) => k.front('hit', q.c.x, q.c.y - 12, { s: 0.75 })); k.hurt(T, 12, 14); k.each(P, 40, (q) => { k.floor('ring', q.c.x, feet(q), { s: 0.7 }); q.kick = { t: 0, dur: 0.32, px: 0, hop: 20 }; }); k.hit(); }); },
  },
  ant: {
    Q(k, T) { k.each(T.slice(0, 2), 80, (q, i) => { k.front('spear', q.c.x, feet(q) + 4, { s: 0.78 - i * 0.12 }); k.front('hit', q.c.x, q.c.y - 14, { s: 0.85 }); k.blow(q, 14 * k.dir, 14, 0.28); if (!i) k.after(60, () => k.hit()); }); if (!T.length) k.hit(); },
    W(k, T, P) { k.floor('rune', k.x, k.f, { s: 0.9 }); k.each(P, 55, (q) => { k.floor('ring', q.c.x, feet(q), { s: 0.85 }); k.front('dust', q.c.x, feet(q) + 4, { s: 0.5 }); q.kick = { t: 0, dur: 0.26, px: 10 * k.dir, hop: 6 }; }); k.after(130, () => { k.each(T, 40, (q) => k.floor('mark', q.c.x, feet(q), { s: 1 })); k.hurt(T, 22, 4); k.hit(); }); k.sfx('shield'); },
    E(k, T) { const m = k.mid(T); k.floor('crack', m.x, m.y + 6, { s: 0.9 }); k.after(110, () => { k.each(T, 65, (q, i) => { k.front('spear', q.c.x, feet(q) + 4, { s: 0.9 }); k.floor('quake', q.c.x, feet(q), { s: 0.55 }); k.blow(q, 2, 34, 0.36); if (!i) { k.hit(); k.sfx('slam'); } }); k.shake(k.ms(320), 0.006); }); },
  },
  dog: {
    Q(k, T) { const q = T[0]; if (!q) return k.hit(); [0, 110, 220].forEach((t, i) => k.after(t, () => { if (!ok(q)) return; k.front('bite', q.c.x + (i - 1) * 9, q.c.y - 14, { s: 0.62 + i * 0.12, pace: 0.7, dir: i % 2 ? -1 : 1 }); k.after(70, () => { k.blow(q, (i % 2 ? -12 : 14) * k.dir, 8, 0.18); if (!i) k.hit(); }); })); },
    W(k, T, P) { [-1, 0, 1].forEach((i) => { const o = k.spirit(k.x, k.f, { f: 1.16, w: 2, sides: 2, alpha: 0, depth: k.v.c.depth - 3 + i * 0.5, tint: 0xffb070, flip: k.dir < 0 }); if (o) { k.tw(o, { x: k.x + i * 40, alpha: 0.8, duration: 130, ease: 'Back.out' }); k.gone(o, 200, 320); } }); k.after(130, () => { k.each(T, 45, (q) => k.front('blast', q.c.x, q.c.y - 12, { s: 0.62 })); k.hurt(T, 28, 8); k.shell(P); k.shake(k.ms(240), 0.007); k.hit(); k.sfx('slam'); }); },
    E(k, T) { k.each(T, 75, (q, i) => { k.front('flame', q.c.x, feet(q) + 6, { s: 0.88, loop: k.ms(320), out: 160, dir: i % 2 ? -1 : 1 }); if (!i) k.after(80, () => { k.hurt(T, 8, 18); k.hit(); }); }); if (!T.length) k.hit(); },
  },
  monkey: {
    Q(k, T) { const q = T[0]; if (!q) return k.hit(); const o = k.live('staff', k.x + k.dir * 12, k.y - 22, { s: 1, depth: OVER }); if (o) { const w = o.frame.realWidth, d = Math.hypot(q.c.x - k.x, q.c.y - k.y) + 26, sy = Math.abs(o.scaleY); o.setFlipX(false).setOrigin(0.05, 0.5).setRotation(Math.atan2(q.c.y - 16 - o.y, q.c.x - o.x)); o.scaleX = 0.1; o.scaleY = sy * 0.8; k.tw(o, { scaleX: d / w, duration: 110, ease: 'Quad.in', yoyo: true, hold: k.ms(90), onComplete: () => o.destroy() }); } k.after(110, () => { k.each(T, 50, (r) => k.front('hit', r.c.x, r.c.y - 14, { s: 1.05 })); k.hurt(T, 34, 12); k.hit(); }); },
    W(k, T) { k.each(T, 90, (q, i) => { const o = k.sprite('peel', k.x, k.y - 40, { s: 0.8, depth: OVER }), p = { u: 0 }, x1 = q.c.x, y1 = feet(q); if (!o) { if (!i) k.hit(); return; } const x0 = o.x, y0 = o.y; k.tw(p, { u: 1, duration: 230, onUpdate: () => o.scene && o.setPosition(x0 + (x1 - x0) * p.u, y0 + (y1 - y0) * p.u - 260 * p.u * (1 - p.u)).setAngle(500 * p.u), onComplete: () => { o.setAngle(0); k.gone(o, 220, 380); if (ok(q)) { k.blow(q, 10 * k.dir, 40, 0.42); k.front('hit', q.c.x, q.c.y - 6, { s: 0.75 }); } if (!i) k.hit(); } }); }); if (!T.length) k.hit(); },
    E(k, T) { const L = T.length ? [0, 1, 2].map((i) => T[i % T.length]) : []; k.front('smoke', k.x, k.f + 4, { s: 0.7 }); L.forEach((q, i) => k.after(i * 85, () => { if (!ok(q)) return; const o = k.spirit(k.x, k.f, { f: 0.95, w: 2, sides: 2, depth: OVER + i, flip: k.dir < 0 }), p = { u: 0 }, x1 = q.c.x - k.dir * 30 + (i - 1) * 16, y1 = feet(q) - 4; const land = () => { if (ok(q)) { k.front('blast', q.c.x, q.c.y - 12, { s: 0.6 }); k.blow(q, 14 * k.dir, 14, 0.24); } if (!i) k.hit(); }; if (!o) return land(); const x0 = o.x, y0 = o.y; k.tw(p, { u: 1, duration: 200, onUpdate: () => o.scene && o.setPosition(x0 + (x1 - x0) * p.u, y0 + (y1 - y0) * p.u - 300 * p.u * (1 - p.u)), onComplete: () => { land(); k.gone(o, 150, 60); if (ok(q)) k.front('smoke', x1, y1 + 4, { s: 0.42, delay: k.ms(120) }); } }); })); if (!L.length) k.hit(); },
  },
  snake: {
    Q(k, T) { k.each(T, 60, (q, i) => { k.front('mist', q.c.x, feet(q) + 6, { s: 0.85, dir: i % 2 ? -1 : 1 }); k.front('crackle', q.c.x, q.c.y - 10, { s: 0.55, delay: k.ms(90) }); }); k.after(140, () => { k.hurt(T, 6, 6); k.hit(); }); },
    W(k, T) { k.each(T, 90, (q, i) => { const x0 = k.x + k.dir * 18, y0 = k.y - 34, o = k.sprite('ray', x0, y0, { depth: OVER, dir: 1 }); if (o) { const d = Math.hypot(q.c.x - x0, q.c.y - 14 - y0); o.setRotation(Math.atan2(q.c.y - 14 - y0, q.c.x - x0)); o.scaleX = Math.abs(o.scaleX) * Math.max(0.3, d / (o.frame.realWidth * Math.abs(o.scaleX) * 0.94)); o.scaleY *= 0.6; let n = 0; const ev = k.scene.time.addEvent({ delay: k.ms(38), repeat: 10, callback: () => (o.scene ? (++n > 9 ? o.destroy() : o.show(n)) : ev.remove()) }); } k.after(110, () => { if (ok(q)) { k.skin(q, 0xa9a6b2, 620); k.front('stone', q.c.x, feet(q) + 2, { s: 0.95 }); k.blow(q, 0, 5, 0.16); } if (!i) k.hit(); }); }); if (!T.length) k.hit(); },
    E(k, T) { const q = T[0]; if (!q) return k.hit(); const e = k.sprite('eye', q.c.x, q.c.y - 150, { s: 0.3, depth: UP, alpha: 0 }); if (e) { e.show(5); k.tw(e, { alpha: 1, duration: 130 }); k.gone(e, 220, 380); } k.after(150, () => { k.each(T, 60, (r, i) => { k.front('crackle', r.c.x, r.c.y - 12, { s: i ? 0.65 : 1.15 }); k.floor('ring', r.c.x, feet(r), { s: i ? 0.6 : 1 }); }); k.hurt(T, 8, 26); k.shake(k.ms(200), 0.008); k.hit(); k.sfx('slam'); }); },
  },
};
export const hasKitAct = (sp, slot) => !!ACTS[sp]?.[slot];

export class KitStage {
  constructor(sc) { this.sc = sc; this.runs = 0; }
  ready(kit) { return !!kit && [kit.sp, ...(kit.fuse ?? [])].every((sp) => ACTS[sp] && this.sc.textures.exists(fxKey('ult_' + sp))); }
  /** 스킬 한 번. T·P = 화면의 적·친구, impact = 맞는 순간에 한 번 */
  play(v, kit, T, P, impact) {
    const sc = this.sc; let done = false; const hit = () => { if (done) return; done = true; impact(); }; this.runs++;
    const parts = kit.fuse ?? [kit.sp], slot = kit.fuse ? 'E' : kit.slot;
    parts.forEach((sp, i) => { const k = new SkillKit(sc, sp, v, kit.rank, T.filter(ok), P.filter(ok), kit.fuse ? 'X' : slot); k.hit = i ? () => {} : hit; const go = () => { try { ACTS[sp][slot](k, k.aims(), k.P); } catch (e) { console.warn('kitFx', sp, slot, e); hit(); } }; if (i) k.after(230, go); else go(); });      // 합체기: 두 부모의 스킬 3이 잇달아
    // 스킬 3과 합체기는 둘레가 살짝 어두워져 주인공이 보임(필살기가 나오는 중이면 그대로)
    const dim = slot === 'E' && !sc.live ? (kit.fuse ? 0.5 : 0.24) : 0; if (dim && sc.stageFx && !sc.stageFx.busy) { sc.stageFx.shade(dim, 110); v.hlUntil = Math.max(v.hlUntil ?? 0, sc.time.now + 620); for (const q of T) if (ok(q)) q.hlUntil = Math.max(q.hlUntil ?? 0, sc.time.now + 620); sc.time.delayedCall(560, () => { if (!sc.stageFx.busy) sc.stageFx.shade(0, 200); }); }
    sc.time.delayedCall(700 / (sc.stageFx?.rate ?? 1), hit); sfx('gust');
  }
  /** 쓰는 동물 머리 위에 스킬 아이콘이 잠깐 뜸(합체기는 두 부모 것이 나란히). 동물이 움직이면 따라감 */
  badge(v, kit, data) {
    const sc = this.sc, L = kit.fuse ?? [kit.sp], top = (v.top ?? -100) - 38, k = sc.stageFx?.rate ?? 1;
    L.forEach((sp, i) => {
      const dx = (i - (L.length - 1) / 2) * 50, o = kitIcon(sc, data, { sp, slot: kit.slot }, v.c.x + dx, v.c.y + top, 46); if (!o) return;
      const s = o.scaleX, q = { up: 0 }, go = () => { if (o.scene && v.c?.scene) o.setPosition(v.c.x + dx, v.c.y + top - q.up); };
      o.setDepth(1494).setScale(s * 0.3).setAlpha(0); sc.events.on('postupdate', go); o.once('destroy', () => sc.events.off('postupdate', go));
      sc.tweens.add({ targets: o, scale: s, alpha: 1, duration: 150 / k, ease: 'Back.out' }); sc.tweens.add({ targets: q, up: 16, delay: 760 / k, duration: 220 / k }); sc.tweens.add({ targets: o, alpha: 0, delay: 760 / k, duration: 220 / k, onComplete: () => o.destroy() });
    });
  }
  /** 쓰기 시작할 때 발밑에 피는 작은 마법진(패시브 스택 등과 헷갈리지 않게 종 색으로) */
  charge(v, kit) { const k = new SkillKit(this.sc, kit.sp, v, kit.rank, [], [], kit.slot); if (kit.slot !== 'Q') k.fx('rune', 0, feet(v) - v.c.y, { depth: FLOOR, s: kit.slot === 'X' ? 1.05 : 0.72, on: v }); }
}
