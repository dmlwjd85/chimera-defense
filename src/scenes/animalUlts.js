// 동물 필살기 무대(2026-12-25 "리그오브레전드 궁극기처럼 직관적이고 파워풀하게. 클로즈업 말고 궁극기 쓰는 동물 하이라이트에 이어서 어떤 일이 일어나는지 딱 보이게").
//  ① 밝히기(0.45초): 전장이 어두워지고 쓰는 동물만 환하게, 발밑 마법진 + 빛기둥, 맞을 적(받을 친구) 발밑에 조준 고리, 싸움은 느린 화면
//  ② 벌어지기: 종마다 한눈에 알아볼 큰 장면이 전장 위에서 그대로 벌어짐(화면 확대 없음) — 맞는 순간에 원래 피해 숫자·상태
//  ③ 다시 밝아짐. 규칙(피해·상태·시간)은 logic이 정하고 여기는 그림만.
// 그림: tools/dotpaint/ult/ults.py → public/assets/fx/bossart/ult_<종>.png(종마다 한 장, 나온 동물 것만 받음)
import { Kit } from './bossKit.js';
import { fxKey, fxFrames, queueFxSheet } from './fxSheet.js';
import { ACTS as SIGNA } from './ultActs.js';   // 영물·키메라 몸동작(tools/alive/signa.py)의 닿는 때
import { sfx } from './sfx.js';
import { vibe } from './feel.js';
import { growFx, ultPictureScale } from '../logic/blowTiers.js';

export const DIM = 968, GROUND = 985, BACK = 1468, FRONT = 1560, TOP = 1592;   // 밝힌 동물은 1486~1487(hlUntil)
export const ULT_INK = { bear: 0xf4a832, bison: 0xd6964a, dog: 0xfd8a2c, ant: 0xf08c28, frog: 0x46b4f0, tiger: 0xffd034, fox: 0x3ce0c8, snake: 0x5ae48c, rabbit: 0xb8b4ff, rooster: 0xffc43c, crow: 0xff9c2e, wolf: 0x98ccff, eagle: 0x92dcff, bighorn: 0xf2bc3c, grasshopper: 0xa6ee5e, monkey: 0xfcb434 };
const HIT = { bear: 570, bison: 620, dog: 370, ant: 400, frog: 440, tiger: 350, fox: 700, snake: 540, rabbit: 490, rooster: 480, crow: 640, wolf: 400, eagle: 400, bighorn: 800, grasshopper: 700, monkey: 960 };   // 무대가 벌어진 뒤 닿기까지(ms)
const HELP = new Set(['bear', 'dog', 'frog', 'rabbit', 'rooster', 'bighorn', 'grasshopper']);      // 우리 편도 함께 밝히는 기술
// 대상의 몸을 감싸는 그림은 대상 크기를 기준으로 하고 필살기 배율만 적용한다.
const WRAP = new Set(['dome', 'mark', 'heal', 'column', 'stone', 'crackle', 'peel']);
const ok = (v) => !!v?.c?.scene;
const feet = (v) => v.c.y + 34 * (v.c.scaleY || 1);

export class UltKit extends Kit {
  constructor(sc, kind, v) {
    super(sc, 'ult_' + kind, v, 1);
    this.ink = ULT_INK[kind]; this.x = v.c.x; this.y = v.c.y; this.f = feet(v);
    this.sp = sc.stageFx.rate; this.mirrors = [];
    const unit = v.uRef ?? v.eRef;
    this.ultScale = ultPictureScale(unit);
    this.g = Math.min(1.1, growFx(unit, sc.D?.config?.gauntlet?.fxGrow)) * this.ultScale;
  }
  size(k, o) {
    const scale = WRAP.has(k) ? this.ultScale : this.g;
    return scale === 1 ? o : { ...o, s: (o?.s ?? 1) * scale };
  }
  fx(k, x, y, o = {}) { super.fx(k, x, y, this.size(k, o)); }
  fly(k, a, b, ms, o = {}) { super.fly(k, a, b, ms, this.size(k, o)); }
  sprite(k, x, y, o = {}) { return super.sprite(k, x, y, this.size(k, o)); }
  shake(ms, a) { super.shake(ms, a * Math.sqrt(this.g)); }
  ms(t) { return t / this.sp; }
  after(t, fn) { this.later(Math.max(1, this.ms(t)), fn); }
  get foes() { return [...this.scene.eViews.values()].filter((q) => ok(q) && !q.dying && !q.away).sort((a, b) => a.c.x - b.c.x); }
  get pals() { return [...this.scene.uViews.values()].filter((q) => ok(q) && !q.uRef?.down && q.c.visible); }
  /** 맞는 적들(없으면 가까운 적 셋) */
  aims(n = 9) { const t = (this.targets ?? []).filter(ok), rest = this.foes.filter((q) => !t.includes(q)); return [...t, ...rest].slice(0, n); }
  mid(list) { const q = list.length ? list : [{ c: { x: this.x + 420, y: this.y, scaleY: 1 } }]; return { x: q.reduce((a, v) => a + v.c.x, 0) / q.length, y: q.reduce((a, v) => a + feet(v), 0) / q.length }; }
  /** 땅 자국·고리: 어두운 막 위, 밝힌 동물 뒤 */
  floor(k, x, y, o = {}) { this.fx(k, x, y, { depth: GROUND, ...o }); }
  front(k, x, y, o = {}) { this.fx(k, x, y, { depth: FRONT, ...o }); }
  boom(x, y, { s = 1, quake = 'quake', dust = 'dust', shake = 0.011 } = {}) { this.floor(quake, x, y, { s }); if (dust) { const w = 74 * s * this.g; this.front(dust, x - w, y + 6, { s: s * 0.85 }); this.front(dust, x + w, y + 6, { s: s * 0.85, dir: -1, delay: 40 }); } this.shake(this.ms(260), shake); }
  /** 쓰는 동물과 똑같이 움직이는 분신(크기 f배, 색 입힘) */
  mirror(x, y, { f = 1, tint = null, fill = null, alpha = 1, depth = FRONT - 10, flip = false, edge = false } = {}) {
    f *= this.ultScale;
    const s = this.v.rig?.view?.sprite; if (!s?.scene) return null; const L = edge ? null : this.scene.stageLoad, name = 'mirror/' + this.id, px = (s.frame.cutWidth * s.frame.cutHeight * (s.scaleX * (this.v.c.scaleX || 1) * f) ** 2) || 0; if (L && !L.take(name, px)) return null;
    const o = this.scene.add.image(x, y, s.texture.key, s.frame.name).setDepth(depth).setAlpha(alpha); L?.hold(name, px, o);
    const sync = () => { if (!o.scene || !s.scene) return; const m = s.getWorldTransformMatrix(), z = this.scene.cameras.main.zoom; void z; if (o.texture.key !== s.texture.key || o.frame.name !== s.frame.name) o.setTexture(s.texture.key, s.frame.name); o.setOrigin(s.originX, s.originY).setScale(Math.abs(m.scaleX) * f * (o.grow ?? 1), Math.abs(m.scaleY) * f * (o.grow ?? 1) * (o.squash ?? 1)).setFlipX(flip ? !s.flipX : s.flipX); };
    if (fill != null) o.setTintFill(fill); else if (tint != null) o.setTint(tint);
    sync(); this.scene.events.on('postupdate', sync); o.once('destroy', () => this.scene.events.off('postupdate', sync)); return o;
  }
  /** 빛나는 테두리를 두른 분신(혼령). ink = 테두리 색, w = 굵기 */
  spirit(x, y, { f = 1, ink = this.ink, tint = 0xffffff, alpha = 0.9, depth = FRONT - 10, flip = false, w = 3, sides = 4 } = {}) {
    const o = this.mirror(x, y, { f, tint, alpha, depth, flip }); if (!o) return null;
    const g0 = this.scene.stageLoad?.T.ghosts ?? 4, edges = g0 ? [[w, 0, 0.55, 1], [-w, 0, 0.55, 1], [0, -w, 0.55, 1], [0, w, 0.55, 1], [0, -w, 0.26, 1.07]].slice(0, 1 + Math.min(sides, g0)) : [[0, -w, 0.5, 1.07]];   // 버거운 기기에서는 테두리를 한 겹으로
    for (const [dx, dy, a, g] of edges) {
      const e = this.mirror(x, y, { f, fill: ink, alpha: alpha * a, depth: depth - 1, flip, edge: true }); if (!e) continue; e.setBlendMode('ADD');
      const follow = () => { if (!o.scene) return e.destroy(); e.setPosition(o.x + dx, o.y + dy).setAlpha(o.alpha * a).setAngle(o.angle); e.grow = (o.grow ?? 1) * g; e.squash = o.squash; };
      this.scene.events.on('postupdate', follow); e.once('destroy', () => this.scene.events.off('postupdate', follow)); o.once('destroy', () => e.scene && e.destroy());
    }
    return o;
  }
  /** 화면 위로 잘리지 않게: 큰 분신이 설 발 자리 */
  stand(f) { const s = this.v.rig?.view?.sprite, h = s ? s.displayHeight * Math.abs(this.v.c.scaleY || 1) * 0.8 * f * this.ultScale : 200; return Math.max(this.f + 6, Math.min(600, h + 96)); }
  tw(targets, o) { return this.scene.tweens.add({ targets, ...o, duration: this.ms(o.duration ?? 200), delay: o.delay ? this.ms(o.delay) : 0 }); }
  gone(o, ms = 220, wait = 0) { if (o?.scene) this.tw(o, { alpha: 0, duration: ms, delay: wait, onComplete: () => o.destroy() }); }
  /** 스스로 일렁이는 큰 그림(장을 되풀이) */
  live(k, x, y, o = {}) { const m = this.sprite(k, x, y, o), n = fxFrames(this.scene, this.id, k); if (!m || !(n?.n > 1)) return m; let i = 0; const ev = this.scene.time.addEvent({ delay: n.ms, loop: true, callback: () => (m.scene ? m.show(++i % n.n) : ev.remove()) }); return m; }
  /** 하늘에서 떨어지는 큰 물건 */
  drop(k, x, y, { from = 420, ms = 190, s = 1, hold = 260, depth = FRONT, angle = 0, still = false, onLand } = {}) {
    const o = this[still ? 'sprite' : 'live'](k, x, y - from, { s, depth }); if (!o) { this.after(ms, () => onLand?.()); return null; } o.setAngle(angle).setAlpha(0.2);
    this.tw(o, { y, alpha: 1, duration: ms, ease: 'Quad.in', onComplete: () => { onLand?.(o); if (hold != null) this.gone(o, 200, hold); } }); return o;
  }
  dome(q, ms = 1100) { if (this.on2('dome')) this.fx('dome', q.c.x, feet(q) + 6, { depth: 1488, s: 1.02 * Math.max(1, q.c.scaleY || 1), pace: ms / 1110, must: true }); }
  on2(k) { return !!this.scene.textures.exists(fxKey(this.id)) && k; }
  skin(q, color, ms, alpha = 0.86) {      // 몸에 색을 입힘(돌로 굳음 등)
    const s = q.rig?.view?.sprite; if (!s?.scene) return; const m = s.getWorldTransformMatrix(), o = this.scene.add.image(m.tx, m.ty, s.texture.key, s.frame.name).setOrigin(s.originX, s.originY).setScale(Math.abs(m.scaleX), Math.abs(m.scaleY)).setFlipX(s.flipX).setTint(color).setAlpha(0).setDepth(1489); this.tw(o, { alpha, duration: 130 }); this.gone(o, 200, ms);
  }
  blow(q, px, hop, dur = 0.4) { if (ok(q)) { q.kick = { t: 0, dur, px, hop }; this.scene.hitReact(q, true); } }
}

/** 종마다 장면. k.hit() = 맞는 순간(숫자·상태). 돌려주는 값 = 걸리는 시간(ms) */
const ACTS = {
  // 곰: 등 뒤로 거대한 곰의 혼이 일어서 포효 → 큰 앞발이 내려찍음 → 우리 편 모두 금빛 보호막
  bear(k) {
    const T = k.aims(5), m = k.mid(T), gy = k.stand(2.4), big = k.spirit(k.x - 24, gy + 40, { f: 2.4, tint: 0xffdc9a, alpha: 0, depth: BACK, w: 5 });
    if (big) { k.tw(big, { alpha: 0.7, y: gy, duration: 200, ease: 'Back.out' }); k.gone(big, 320, 660); }
    k.after(110, () => k.front('wave', k.x + 36, k.y - 46, { s: 1.05 })); k.after(330, () => k.front('wave', k.x + 36, k.y - 46, { s: 1.35, alpha: 0.8 }));
    k.after(150, () => { k.shake(k.ms(360), 0.006); k.sfx('slam'); });
    k.after(400, () => k.drop('paw', m.x, m.y + 6, { from: 460, ms: 170, s: 1, hold: 240, onLand: () => { k.boom(m.x, m.y, { s: 1.05, shake: 0.016 }); k.floor('crack', m.x, m.y + 6, { s: 1 }); k.front('hit', m.x, m.y - 30, { s: 1.5 }); T.forEach((q, i) => k.blow(q, 20 + i * 4, 30)); k.hit(); k.sfx('slam'); } }));
    k.after(640, () => k.pals.forEach((q, i) => k.after(i * 60, () => ok(q) && k.dome(q)))); return 1500;
  },
  // 들소: 들소 떼가 전장을 왼쪽에서 오른쪽까지 휩쓸고 지나감
  bison(k) {
    const T = k.aims(6), m = k.mid(T), r = k.v.ultOwn ? null : k.v.rig?.inst; r?.play?.(r.anims?.run ? 'run' : r.anims?.move ? 'move' : 'attack', { loop: true });
    const L = [[-40, -96, 1.15, 0], [10, 0, 1.5, 60], [-60, 92, 1.3, 130], [-170, -40, 1.1, 190], [-190, 56, 1.2, 240]], done = new Set(); let hit = false;
    L.forEach(([dx, dy, f, wait], i) => k.after(wait, () => {
      const y = Math.max(300, Math.min(560, m.y + dy)), o = k.spirit(-140 + dx, y, { f, alpha: 1, depth: FRONT - 40 + Math.round(dy / 10), w: 3 }); if (!o) return; let n = 0;
      k.tw(o, { x: 1460, duration: 880, ease: 'Quad.in', onUpdate: () => {
        if (!o.scene) return; if (++n % 9 === 0) k.front('dust', o.x - 60, y + 12, { s: 0.66, depth: FRONT - 60, alpha: 0.85, pace: 0.8 });
        for (const q of T) if (!done.has(q) && ok(q) && o.x > q.c.x - 60) { done.add(q); k.blow(q, 70, 120, 0.6); k.front('burst', q.c.x, q.c.y - 10, { s: 0.85 }); if (!hit) { hit = true; k.hit(); k.sfx('slam'); } }
      }, onComplete: () => o.destroy() });
    }));
    k.after(330, () => { k.floor('crack', m.x - 60, m.y + 8, { s: 1.25 }); k.shake(k.ms(620), 0.012); }); k.after(560, () => k.floor('quake', m.x, m.y, { s: 1.15 })); k.after(900, () => r?.play?.('idle', { loop: true })); return 1300;
  },
  // 개: 불타는 큰 턱 셋이 차례로 물어뜯음 → 가장 약한 친구가 회복
  dog(k) {
    const T = k.aims(3); while (T.length && T.length < 3) T.push(T[T.length % Math.max(1, T.length)]);
    [-1, 0, 1].forEach((i) => { const o = k.spirit(k.x - 10, k.stand(1.5), { f: 1.5, tint: 0xffb070, alpha: 0, depth: BACK + i * 2 }); if (o) { k.tw(o, { x: k.x + i * 84, alpha: 0.92, duration: 200, ease: 'Back.out' }); k.gone(o, 260, 520); } });
    T.forEach((q, i) => k.after(200 + i * 190, () => { if (!ok(q)) return; const x = q.c.x, y = q.c.y - 10; k.front('flame', x, feet(q) + 4, { s: 0.82, depth: 1480, out: 160 }); k.front('bite', x, y, { s: 0.95 + i * 0.18, pace: 1.05 }); k.after(170, () => { k.front('blast', x, y, { s: 0.9 + i * 0.15 }); k.blow(q, 18, 26); k.shake(k.ms(160), 0.008 + i * 0.003); k.sfx('alphaHit'); if (i === 0) k.hit(); }); }));
    k.after(760, () => { const w = [...k.pals].sort((a, b) => (a.uRef?.hp ?? 1) / (a.uRef?.maxHp ?? 1) - (b.uRef?.hp ?? 1) / (b.uRef?.maxHp ?? 1))[0]; if (w) { k.front('heal', w.c.x, feet(w) + 4, { s: 1.15 }); k.dome(w); } }); return 1500;
  },
  // 개미: 개미 떼가 땅을 덮으며 달려가고, 적 발밑마다 창이 솟구침
  ant(k) {
    const T = k.aims(6), m = k.mid(T), r = k.v.ultOwn ? null : k.v.rig?.inst; r?.play?.(r.anims?.run ? 'run' : 'move', { loop: true });
    for (let i = 0; i < 18; i++) k.after(i * 26, () => { const y = m.y - 74 + ((i * 53) % 150), o = k.mirror(k.x - 40 - (i % 4) * 26, y, { f: 0.46 + (i % 3) * 0.1, tint: i % 2 ? 0xffb060 : 0xff8a50, depth: FRONT - 60 + y / 20 }); if (o) k.tw(o, { x: m.x + 210 + (i % 5) * 24, duration: 560 + (i % 4) * 50, onComplete: () => k.gone(o, 160) }); });
    k.after(240, () => { k.floor('crack', m.x, m.y + 6, { s: 1 }); k.shake(k.ms(420), 0.006); });
    [...T].sort((a, b) => a.c.x - b.c.x).forEach((q, i) => k.after(400 + i * 85, () => { if (!ok(q)) return; k.front('spear', q.c.x, feet(q) + 4, { s: 0.86 }); k.floor('quake', q.c.x, feet(q), { s: 0.8 }); k.front('dust', q.c.x, feet(q) + 4, { s: 0.85 }); k.blow(q, 4, 46, 0.5); k.shake(k.ms(120), 0.009); if (!i) { k.hit(); k.sfx('slam'); } }));
    k.after(1000, () => r?.play?.('idle', { loop: true })); return 1450;
  },
  // 개구리: 하늘에서 거대한 개구리가 철퍼덕 → 물기둥과 물결 → 단비로 회복
  frog(k) {
    const T = k.aims(6), m = k.mid(T.slice(0, 3)); k.v.kick = { t: 0, dur: 0.5, px: 0, hop: 90 };
    const sh = k.scene.add.ellipse(m.x, m.y + 4, 60*k.ultScale, 18*k.ultScale, 0x06101e, 0.6).setDepth(GROUND); k.tw(sh, { scaleX: 4.4, scaleY: 4.4, duration: 400 }); k.gone(sh, 160, 420);
    k.after(210, () => { const o = k.spirit(m.x, m.y - 640, { f: 2.9, depth: FRONT, w: 4 }); if (!o) return k.hit(); k.tw(o, { y: m.y + 10, duration: 230, ease: 'Quad.in', onComplete: () => { o.squash = 0.72; k.tw(o, { squash: 1, duration: 260, ease: 'Back.out' }); k.gone(o, 260, 340); k.floor('splash', m.x, m.y, { s: 1.05, depth: 1482 }); k.front('splash', m.x, m.y + 10, { s: 0.6, delay: k.ms(150) }); for (const [dx, d] of [[-150, 0], [150, 60], [0, 120]]) k.front('geyser', m.x + dx, m.y + 8, { s: 0.9, delay: k.ms(d), depth: 1480 }); k.shake(k.ms(420), 0.018); T.forEach((q, i) => k.blow(q, (q.c.x >= m.x ? 1 : -1) * 34, 60 + i * 6, 0.5)); k.hit(); k.sfx('slam'); } }); });
    k.after(560, () => { const s = k.streaks(0x9adcff, 46, { ang: 1.45, len: 46, a: 0.5, v: 1000 }); k.after(620, () => s?.stop?.(300)); k.pals.forEach((q, i) => k.after(i * 60, () => ok(q) && k.front('heal', q.c.x, feet(q) + 4, { s: 1.05 }))); }); return 1500;
  },
  // 호랑이: 번개 실은 거대한 발톱이 전장을 세 번 할큄
  tiger(k) {
    const T = k.aims(7), m = k.mid(T), big = k.spirit(k.x + 10, k.stand(2.3), { f: 2.3, alpha: 0, depth: BACK, w: 4 }); if (big) { k.tw(big, { alpha: 0.72, duration: 160 }); k.gone(big, 260, 460); }
    k.after(90, () => { k.front('wave', k.x + 40, k.y - 44, { s: 1.15 }); k.shake(k.ms(200), 0.006); });
    [[0, 1, 0.92, -10], [150, -1, 0.92, 8], [320, 1, 1.22, -4]].forEach(([t, d, s, a], i) => k.after(260 + t, () => { k.front('claw', m.x - d * 24, m.y - 50, { s, dir: d, angle: a }); k.sfx('alphaSwing'); k.after(90, () => { T.forEach((q) => k.blow(q, d * (12 + i * 12), 14 + i * 14, 0.24)); k.shake(k.ms(150), 0.008 + i * 0.005); k.sfx('alphaHit'); if (i === 0) k.hit(); }); }));
    k.after(690, () => T.forEach((q, i) => k.after(i * 50, () => { if (!ok(q)) return; k.front('bolt', q.c.x, feet(q) + 4, { s: 1 }); k.front('blast', q.c.x, q.c.y, { s: 0.7 }); }))); k.after(690, () => k.flash(0xfff3a0, 0.3, 160)); return 1350;
  },
  // 여우: 여우불 아홉이 피어올라 적에게 날아가고, 푸른 불 회오리가 휘감음
  fox(k) {
    const T = k.aims(6), m = k.mid(T), O = []; let hit = false;
    for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.08 + 0.84 * i / 8), o = k.live('orb', k.x, k.y - 20, { s: 0.72, depth: FRONT }); if (!o) continue; o.setAngle(90).setAlpha(0); O.push(o); k.tw(o, { x: k.x + Math.cos(a) * 118, y: Math.max(190, k.y) + Math.sin(a) * 86, alpha: 1, duration: 260, delay: i * 18, ease: 'Back.out' }); }
    O.forEach((o, i) => k.after(400 + i * 34, () => { const q = T[i % Math.max(1, T.length)], x = q?.c?.x ?? m.x, y = (q?.c?.y ?? m.y) - 14, x0 = o.x, y0 = o.y, p = { u: 0 }; let px = x0, py = y0; k.tw(p, { u: 1, duration: 300, ease: 'Quad.in', onUpdate: () => { if (!o.scene) return; const u = p.u, X = x0 + (x - x0) * u, Y = y0 + (y - y0) * u - 120 * 4 * u * (1 - u) * (i % 2 ? 0.8 : 0.35); o.setRotation(Math.atan2(Y - py, X - px || 1)); px = X; py = Y; o.setPosition(X, Y); }, onComplete: () => { o.destroy(); k.front('hit', x, y, { s: 0.8 }); if (!hit) { hit = true; k.hit(); k.sfx('alphaHit'); } } }); }));
    k.after(790, () => { k.floor('ring', m.x, m.y, { s: 1.9, delay: k.ms(90) }); T.forEach((q, i) => ok(q) && k.front('flame', q.c.x, feet(q) + 6, { s: i ? 0.86 : 1, loop: k.ms(620), out: 220, depth: 1489, alpha: 0.95, dir: i % 2 ? -1 : 1, delay: k.ms(i * 50) })); k.floor('ring', m.x, m.y, { s: 1.5 }); T.forEach((q) => k.blow(q, 0, 40, 0.6)); k.shake(k.ms(520), 0.007); k.sfx('slam'); }); return 1700;
  },
  // 뱀: 하늘에 거대한 뱀 눈이 번쩍 뜨이고, 눈빛을 맞은 적이 돌로 굳음
  snake(k) {
    const T = k.aims(5), m = k.mid(T), ey = Math.max(214, m.y - 262), e = k.sprite('eye', m.x, ey, { s: 1, depth: TOP }); if (e) { e.show(5); const s = e.scaleY; e.scaleY = s * 0.04; k.tw(e, { scaleY: s, duration: 230, ease: 'Back.out' }); let i = 0; const ev = k.scene.time.addEvent({ delay: 60, repeat: 14, callback: () => { if (!e.scene) return ev.remove(); e.show([5, 4, 3, 2, 1, 0, 1, 2, 3, 3, 3, 3, 3, 3, 3][i++] ?? 3); } }); k.gone(e, 260, 1050); }
    k.floor('mist', m.x - 90, m.y + 10, { s: 0.95, delay: 100, alpha: 0.8 }); k.floor('mist', m.x + 100, m.y + 10, { s: 0.95, dir: -1, delay: 160, alpha: 0.8 });
    k.after(400, () => { k.flash(0xccffc4, 0.34, 180); k.shake(k.ms(300), 0.01); k.sfx('slam'); T.forEach((q, i) => { if (!ok(q)) return; const x = q.c.x, y = q.c.y - 6, a = Math.atan2(y - ey, x - m.x), d = Math.hypot(y - ey, x - m.x); const o = k.sprite('ray', m.x, ey + 6, { depth: TOP - 2 }); if (o) { o.setRotation(a); o.scaleX = d / o.frame.realWidth * 1.04; let n = 0; const ev = k.scene.time.addEvent({ delay: k.ms(46), loop: true, callback: () => { if (!o.scene) return ev.remove(); if (++n > 10) { ev.remove(); o.destroy(); } else o.show(n); } }); } k.front('hit', x, y, { s: 0.95, depth: TOP - 1, delay: k.ms(210) }); }); });
    k.after(540, () => { k.hit(); T.forEach((q, i) => k.after(i * 40, () => { if (!ok(q)) return; k.skin(q, 0xa9a6b2, 900); k.front('stone', q.c.x, feet(q) + 2, { s: 1, depth: 1491 }); k.front('crackle', q.c.x, q.c.y - 8, { s: 0.9, depth: 1492 }); k.blow(q, 0, 8, 0.2); })); k.sfx('alphaHit'); }); return 1700;
  },
  // 토끼: 큰 보름달이 뜨고, 달토끼의 절굿공이가 쿵덕쿵 적을 찧음
  rabbit(k) {
    const T = k.aims(4), m = k.mid(T.slice(0, 3)), mn = k.sprite('moon', m.x, 470, { s: 1, depth: BACK - 6, alpha: 0 }); if (mn) { k.tw(mn, { y: 250, alpha: 1, duration: 360, ease: 'Cubic.out' }); k.gone(mn, 320, 1150); }
    [[330, 0, 0.95, 0.011], [600, 0.5, 1.08, 0.013], [900, -0.4, 1.4, 0.02]].forEach(([t, side, s, sh], i) => k.after(t, () => k.drop('pestle', m.x + side * 70, m.y + 8, { from: 430, ms: 160, s, hold: i === 2 ? 220 : 40, angle: side * 14, onLand: () => { k.boom(m.x + side * 70, m.y, { s: s * 0.8, shake: sh }); for (let j = 0; j < 2 + i; j++) k.front('star', m.x + (j - 1) * 110 + side * 40, m.y - 40 - (j % 2) * 60, { s: 0.75 + i * 0.12, delay: k.ms(j * 40) }); T.forEach((q) => k.blow(q, 0, 34 + i * 20, 0.3)); if (!i) k.hit(); k.sfx('slam'); } })));
    k.after(700, () => k.pals.forEach((q, i) => k.after(i * 60, () => ok(q) && k.front('heal', q.c.x, feet(q) + 4, { s: 1.1 })))); return 1750;
  },
  // 수탉: 등 뒤로 해가 떠오르고 새벽빛이 전장을 쓸고 지나가며 모두를 살림
  rooster(k) {
    const P = k.pals, a = k.mid(P), T = k.aims(6), m = k.mid(T), s = k.live('sun', a.x + 20, 620, { s: 0.92, depth: BACK - 6, alpha: 0 }); if (s) { k.tw(s, { y: 280, alpha: 1, duration: 420, ease: 'Cubic.out' }); k.tw(s, { angle: 24, duration: 1500 }); k.gone(s, 340, 1150); }
    k.after(300, () => { k.flash(0xfff0a2, 0.3, 260); for (let i = 0; i < 3; i++) k.after(i * 80, () => k.fly('wave', { x: k.x + 30, y: m.y - 60 }, { x: 1260, y: m.y - 60 }, k.ms(460), { s: 0.8 + i * 0.18, depth: FRONT, fade: true })); });
    k.after(480, () => { T.forEach((q, i) => { k.blow(q, 34, 24, 0.4); if (ok(q)) k.front('hit', q.c.x, q.c.y - 10, { s: 0.9, delay: k.ms(i * 30) }); }); k.hit(); k.shake(k.ms(240), 0.01); k.sfx('slam'); });
    k.after(420, () => P.forEach((q, i) => k.after(i * 70, () => { if (!ok(q)) return; k.front('column', q.c.x, feet(q) + 4, { s: 0.82, loop: k.ms(620), out: 260, depth: 1484 }); k.front('heal', q.c.x, feet(q) + 4, { s: 1.15 }); })));
    for (let i = 0; i < 7; i++) k.after(260 + i * 60, () => k.fly('feather', { x: a.x - 170 + i * 58, y: 150 + (i % 3) * 30 }, { x: a.x - 150 + i * 58 + (i % 2 ? 40 : -30), y: a.y + 10 }, k.ms(900), { s: 0.8, depth: TOP, fade: true })); return 1700;
  },
  // 까마귀: 까마귀 떼가 하늘을 뒤덮고 지나간 뒤, 태양 광선이 한 줄을 꿰뚫음
  crow(k) {
    const T = k.aims(6), m = k.mid(T), e = k.live('eye', k.x - 6, k.y - 30, { s: 0.2, depth: BACK, alpha: 0 }); if (e) { const s = e.scaleX; k.tw(e, { alpha: 1, scale: s * 5, duration: 420, ease: 'Back.out' }); k.tw(e, { angle: 60, duration: 1100 }); k.gone(e, 260, 860); }
    for (let i = 0; i < 16; i++) k.after(i * 24, () => { const o = k.spirit(-60, 0, { f: 0.5 + (i % 4) * 0.1, tint: 0xd8c8ff, ink: i % 2 ? 0xff9c2e : 0xffd060, depth: FRONT - 40 + i * 2, w: 2, sides: 3 }); if (!o) return; const y0 = 150 + ((i * 67) % 210), p = { u: 0 }; k.tw(p, { u: 1, duration: 760, onUpdate: () => o.scene && o.setPosition(-60 + 1420 * p.u, y0 + (m.y - 60 - y0) * Math.sin(p.u * Math.PI) + Math.sin(p.u * 16 + i) * 14), onComplete: () => o.destroy() }); });
    k.after(520, () => { const y = m.y - 40, a = Math.atan2(y - (k.y - 24), m.x - k.x); k.front('beam', k.x + 20, k.y - 24, { s: 1.05, angle: a * 180 / Math.PI, depth: TOP }); k.sfx('alphaSwing'); });
    k.after(640, () => { k.flash(0xffe68c, 0.34, 160); k.shake(k.ms(420), 0.014); T.forEach((q, i) => k.after(i * 40, () => { if (!ok(q)) return; k.front('blast', q.c.x, q.c.y - 10, { s: 0.95, depth: TOP + 1 }); k.blow(q, 34, 24, 0.36); })); k.hit(); k.sfx('slam'); }); for (let i = 0; i < 8; i++) k.after(300 + i * 70, () => k.fly('feather', { x: 380 + i * 96, y: 170 }, { x: 350 + i * 96, y: 470 }, k.ms(900), { s: 0.75, depth: TOP, fade: true })); return 1500;
  },
  // 늑대: 달 아래 울부짖자 푸른 늑대 혼들이 번갈아 덮치고, 마지막은 X자 베기
  wolf(k) {
    const T = k.aims(6), q = T[0], x = q?.c?.x ?? k.x + 400, y = q?.c?.y ?? k.y, mn = k.sprite('moon', k.x + 10, k.y - 120, { s: 1, depth: BACK - 6, alpha: 0 }); if (mn) { k.tw(mn, { y: k.y - 190, alpha: 1, duration: 300, ease: 'Cubic.out' }); k.gone(mn, 300, 900); } k.front('wave', k.x + 30, k.y - 66, { s: 0.95, angle: -14 });
    [[-260, -120, 1], [240, -90, -1], [-240, 80, 1], [230, 70, -1]].forEach(([dx, dy, d], i) => k.after(300 + i * 130, () => { const o = k.spirit(x + dx * 1.5, y + dy + 34, { f: 1.3, tint: 0xb8dcff, alpha: 0.92, depth: FRONT - 4, flip: d < 0 }); if (o) { k.tw(o, { x: x - dx * 0.9, y: y - dy * 0.5 + 34, duration: 230, ease: 'Quad.in' }); k.gone(o, 130, 190); } k.after(100, () => { k.front('slash', x, y - 14, { s: 0.84, dir: d, angle: i % 2 ? 16 : -12 }); k.blow(q, d * 14, 12, 0.14); k.shake(k.ms(90), 0.006); k.sfx('alphaHit'); if (!i) k.hit(); }); }));
    k.after(890, () => { k.front('down', x, y - 20, { s: 1.05 }); k.front('down', x, y - 20, { s: 1.05, dir: -1, delay: k.ms(60) }); k.after(110, () => { k.front('blast', x, y - 10, { s: 1.2 }); k.flash(0xe2f4ff, 0.34, 150); k.shake(k.ms(320), 0.017); k.blow(q, 46, 60, 0.5); k.sfx('slam'); }); }); return 1450;
  },
  // 독수리: 거대한 독수리 그림자가 하늘을 가르고, 벼락이 줄줄이 꽂힘
  eagle(k) {
    const T = k.aims(5), m = k.mid(T), r = k.v.ultOwn ? null : k.v.rig?.inst; r?.play?.(r.anims?.run ? 'run' : 'leap', { loop: true }); k.after(1100, () => r?.play?.('idle', { loop: true })); const o = k.spirit(-260, 420, { f: 2.2, alpha: 0.94, depth: TOP, w: 4 }); k.v.kick = { t: 0, dur: 0.6, px: 0, hop: 120 }; if (o) k.tw(o, { x: 1560, y: 330, duration: 860, ease: 'Sine.inOut', onComplete: () => o.destroy() }); k.front('gust', 420, 330, { s: 1.15, delay: k.ms(140) }); k.front('gust', 820, 380, { s: 1.15, delay: k.ms(330) });
    T.forEach((q, i) => k.after(400 + i * 135, () => { if (!ok(q)) return; const x = q.c.x, y = feet(q); k.front('bolt', x, y + 4, { s: 1.08, depth: TOP + 2 }); k.front('bolt', x + 34, y, { s: 0.85, dir: -1, delay: k.ms(50), depth: TOP + 1 }); k.floor('quake', x, y, { s: 0.85 }); k.front('blast', x, y - 40, { s: 0.95 }); k.blow(q, 10, 46, 0.36); k.shake(k.ms(170), 0.014); if (!i) { k.hit(); k.flash(0xd8f0ff, 0.4, 150); } k.sfx('slam'); }));
    for (let i = 0; i < 6; i++) k.after(260 + i * 90, () => k.fly('feather', { x: 300 + i * 150, y: 160 }, { x: 260 + i * 150, y: 470 }, k.ms(1000), { s: 0.9, depth: TOP, fade: true })); return 1600;
  },
  // 큰뿔양: 황금 방패 셋이 쾅쾅쾅 내리꽂혀 벽이 되고, 충격파가 적을 밀어냄
  bighorn(k) {
    const P = k.pals, T = k.aims(6), fx = Math.min(700, Math.max(...P.map((q) => q.c.x), k.x) + 74), ys = [312, 420, 528];
    ys.forEach((y, i) => k.after(170 + i * 110, () => k.drop('shield', fx - i * 26, y + 20, { from: 480, ms: 180, s: 0.92 + i * 0.09, hold: 900 - i * 80, depth: FRONT - 20 + i, onLand: (o) => { k.boom(fx - i * 26, y + 12, { s: 0.85, shake: 0.011 }); k.front('shine', fx - i * 26, y - 66, { s: 0.75, delay: k.ms(170) }); k.sfx('shield'); void o; } })));
    k.after(640, () => { ys.forEach((y, i) => k.fly('wave', { x: fx + 40, y: y - 40 }, { x: fx + 520, y: y - 40 }, k.ms(420), { s: 0.8, delay: k.ms(i * 40), depth: FRONT + 4, fade: true })); k.shake(k.ms(260), 0.012); k.sfx('slam'); }); k.after(800, () => { T.forEach((q) => { k.blow(q, 60, 26, 0.42); if (ok(q)) k.front('hit', q.c.x - 10, q.c.y, { s: 0.8 }); }); k.hit(); }); k.after(520, () => P.forEach((q, i) => k.after(i * 60, () => ok(q) && k.dome(q)))); return 1700;
  },
  // 베짱이: 축제 깃발이 꽂히고 폭죽이 터지며 노래 물결이 우리 편을 북돋움
  grasshopper(k) {
    const P = k.pals, a = k.mid(P), T = k.aims(6), m = k.mid(T); k.after(140, () => k.drop('flag', a.x + 40, a.y + 26, { from: 460, ms: 190, s: 1.1, hold: 1250, depth: 1483, still: true, onLand: (o) => { k.boom(a.x + 10, a.y + 14, { s: 0.95, dust: null, shake: 0.01 }); k.sfx('slam'); let n = 0; const ev = k.scene.time.addEvent({ delay: 80, loop: true, callback: () => (o?.scene ? o.show(++n % 8) : ev.remove()) }); } }));
    k.after(360, () => { for (let i = 0; i < 3; i++) k.after(i * 110, () => { k.front('song', a.x + 90 + i * 210, a.y - 90 + (i % 2) * 50, { s: 0.95, depth: FRONT + 2 }); }); }); for (let i = 0; i < 8; i++) k.after(320 + i * 105, () => { k.front(i % 3 ? 'fire' : 'fire2', 250 + ((i * 173) % 780), 150 + ((i * 71) % 90), { s: 0.85 + (i % 3) * 0.2, depth: TOP }); if (i % 2 === 0) k.sfx('coin'); });
    k.after(700, () => { T.forEach((q) => { k.blow(q, 24, 22, 0.36); if (ok(q)) k.front('hit', q.c.x, q.c.y - 8, { s: 0.85 }); }); k.hit(); k.shake(k.ms(200), 0.007); }); void m; k.after(520, () => P.forEach((q, i) => k.after(i * 60, () => { if (!ok(q)) return; k.front('heal', q.c.x, feet(q) + 4, { s: 1.1 }); q.kick = { t: 0, dur: 0.4, px: 0, hop: 34 }; }))); return 1750;
  },
  // 원숭이: 분신 셋이 덮치고, 끝없이 길어진 여의봉이 전장을 내려침
  monkey(k) {
    const T = k.aims(6), m = k.mid(T), S = T.slice(0, 3); k.front('smoke', k.x, k.f + 2, { s: 0.95 }); S.forEach((q, i) => k.after(90 + i * 70, () => { const o = k.spirit(k.x, k.f, { f: 1.05, depth: FRONT, w: 2 }); if (!o || !ok(q)) return; const x0 = k.x + (i - 1) * 60, y0 = k.f + (i - 1) * 40, x1 = q.c.x - 30, y1 = feet(q) - 6, p = { u: 0 }; k.front('smoke', x0, y0, { s: 0.7 }); k.tw(p, { u: 1, duration: 340, onUpdate: () => o.scene && o.setPosition(x0 + (x1 - x0) * p.u, y0 + (y1 - y0) * p.u - 170 * 4 * p.u * (1 - p.u)).setAngle(p.u * 360), onComplete: () => { k.front('hit', x1 + 24, y1 - 40, { s: 0.8 }); k.blow(q, 10, 14, 0.2); k.front('smoke', x1, y1 + 6, { s: 0.7 }); o.destroy(); if (!i) k.sfx('alphaHit'); } }); }));
    k.after(560, () => { const len = Math.max(560, m.x + 170 - k.x), o = k.live('staff', k.x + 6, k.y - 14, { depth: TOP }); if (!o) return k.hit(); const w = o.frame.realWidth, sx = o.scaleX, a = Math.atan2(m.y - 24 - (k.y - 14), m.x - k.x); o.setRotation(-1.45); o.scaleX = 0.25 * sx; o.scaleY = 1.5 * o.scaleY; k.tw(o, { scaleX: len / w, duration: 190, ease: 'Cubic.out' }); k.sfx('alphaSwing'); k.tw(o, { rotation: a, duration: 170, delay: 230, ease: 'Quad.in', onComplete: () => { const N = 4; for (let i = 1; i <= N; i++) { const u = 0.3 + 0.7 * i / N, X = k.x + Math.cos(a) * len * u, Y = k.y - 14 + Math.sin(a) * len * u + 20; k.front('blast', X, Y - 14, { s: 0.8 + u * 0.35, depth: TOP - 4, delay: k.ms(i * 24) }); } k.floor('crack', m.x - 60, m.y + 8, { s: 1.15 }); k.floor('quake', m.x, m.y, { s: 1.05 }); k.flash(0xffe890, 0.3, 140); k.shake(k.ms(460), 0.02); T.forEach((q) => { k.blow(q, 12, 70, 0.5); k.after(230, () => { const p = ok(q) && k.sprite('peel', q.c.x + 8, feet(q) - 150, { depth: 1490, s: 0.72 }); if (p) { k.tw(p, { y: feet(q) + 12, duration: 260, ease: 'Bounce.out' }); k.tw(p, { angle: 360, duration: 260 }); k.gone(p, 240, 900); } }); }); k.hit(); k.sfx('slam'); k.gone(o, 220, 260); } }); }); return 1650;
  },
};
export const hasUltAct = (kind) => !!ACTS[kind];

UltKit.prototype.flash = function (color, a, ms) { const sc = this.scene, now = sc.time.now; if (now - (sc.stageFx.lastFlash ?? -9999) < 900) return; sc.stageFx.lastFlash = now; const o = sc.add.rectangle(640, 360, 1400, 800, color, a * 0.8).setDepth(TOP + 6).setBlendMode('ADD'); sc.tweens.add({ targets: o, fillAlpha: 0, duration: this.ms(ms), onComplete: () => o.destroy() }); };

export class UltStage {
  constructor(sc) { this.sc = sc; this.n = 0; this.dim = null; this.asked = new Set(); this.stats = { runs: 0, lite: 0 }; }
  /** 이번에 나온 동물(키메라는 부위 동물) 그림만 받아 둠 */
  queue(units) {
    const sc = this.sc, need = new Set((units ?? []).flatMap((u) => (u?.kind === 'chimera' ? u.parts ?? [] : [u?.speciesId]))); let any = false;
    if (!this.n && sc.state?.phase === 'regroup') for (const id of [...this.asked]) if (!need.has(id)) { this.asked.delete(id); sc.textures.exists(fxKey('ult_' + id)) && sc.textures.remove(fxKey('ult_' + id)); }   // 빠진 동물 그림은 치움(휴대폰 그림 기억 아끼기)
    for (const u of units ?? []) for (const id of u?.kind === 'chimera' ? u.parts ?? [] : [u?.speciesId]) if (id && ACTS[id] && !this.asked.has(id)) { this.asked.add(id); if (!sc.textures.exists(fxKey('ult_' + id))) { queueFxSheet(sc, 'ult_' + id); any = true; } }
    if (any && !sc.load.isLoading()) sc.load.start();
  }
  ready(kind) { return !!ACTS[kind] && this.sc.textures.exists(fxKey('ult_' + kind)); }
  /** 무대가 벌어지는 중(말풍선·💡 안내는 잠깐 쉼) */
  get busy() { return this.n > 0; }
  /** 이 동물의 필살기 그림을 무대가 맡고 있음(다른 곳의 줄·고리는 쉼) */
  owns(uid) { return this.n > 0 && this.uid === uid; }
  get rate() { return Math.min(1.6, Math.max(1, Math.sqrt(this.sc.speed || 1))); }
  shade(a, ms) {
    const sc = this.sc; if (!this.dim?.scene) this.dim = sc.add.rectangle(640, 360, 1400, 800, 0x0a0614, 0).setDepth(DIM);
    sc.tweens.killTweensOf(this.dim); sc.tweens.add({ targets: this.dim, fillAlpha: a, duration: ms });
  }
  /** ① 밝히기. 끝나면 go(). 그림이 아직 없으면 false */
  start(v, u, ev, kind, go) {
    const sc = this.sc; if (!this.ready(kind) || !ok(v) || !v.rig) return false;
    this.stats.runs++; this.n++; this.uid = u.uid; const k = new UltKit(sc, kind, v), T = 440 / this.rate, now = sc.time.now, ink = ULT_INK[kind], lite = this.n > 1 || !!sc.live || !!sc.dangerActive?.() || now - (this.fullAt ?? -9999) < 2200; if (lite) this.stats.lite++; else this.fullAt = now;   // 연달아 나오거나 보스 큰 기술·실시간 대결 중이면 어둡게·느리게 하지 않음
    k.targets = (ev.hits ?? []).map((h) => sc.eViews.get(h.eid)); if (!lite) { sc.slow = Math.max(sc.slow ?? 0, T / 1000 + 0.1); this.shade(0.64 * Math.min(1, 0.45 + 0.55 * k.g), 130); } sc.mid?.clearKind?.('guide'); sc.toastT?.destroy(); for (const c of sc.teamPlay?.calls ?? []) c.end = 0;
    v.hlUntil = Math.max(v.hlUntil ?? 0, now + T + 700); const x = v.c.x, f = feet(v);
    k.fx('rune', 0, f - v.c.y, { depth: GROUND, s: 1.05, on: v }); k.fx('aura', 0, f - v.c.y + 6, { depth: BACK - 2, s: 1.05, loop: T - 60, out: 260, on: v }); k.fx('ring', 0, f - v.c.y, { depth: GROUND, s: 1, on: v });
    const r = v.rig.inst, own = r.ultClip?.(kind); v.ultOwn = !!own; r.timeScale = own ? Math.max(0.5, Math.min(1.6, (SIGNA[kind]?.hit ?? 0.9) * 1000 / (T + HIT[kind] / this.rate))) : 1; if (own) r.play(own); else r.play?.(['buff', 'cheer', 'roar', 'skill', 'idle'].find((c) => r.anims?.[c]) ?? 'idle');
    for (const [d, s] of [[0, 1.42], [150, 1.7]]) k.after(d, () => { const g = k.mirror(x, f, { f: 1, fill: ink, alpha: 0.75, depth: BACK }); if (g) { g.setPosition(v.rig.view.sprite.getWorldTransformMatrix().tx, v.rig.view.sprite.getWorldTransformMatrix().ty); g.grow = 1; sc.tweens.add({ targets: g, grow: s, alpha: 0, duration: 300 / this.rate, ease: 'Cubic.out', onComplete: () => g.destroy() }); } });
    // 어디에 벌어지는지: 맞을 적(붉은 작은 마법진)·받을 친구(초록 작은 마법진)
    const pad = (q, col) => k.fx('mark', q.c.x, feet(q), { depth: GROUND + 1, s: 0.86, tint: col, must: true });
    k.aims(6).forEach((q) => pad(q, 0xff6a5a)); if (HELP.has(kind)) k.pals.filter((q) => q !== v).forEach((q) => pad(q, 0x7affa0));
    sc.mid?.ult?.(u.stats.name, ev.name ?? '필살기', x, ink, u.kind === 'base' ? u.speciesId : null, u.stage, null, ev.seq, kind); sfx('spirit'); vibe(14);
    sc.time.delayedCall(T, () => { this.held = { kind, k }; if (sc.sys?.isActive()) go(); }); return true;
  }
  /** ② 벌어지기. impact = 맞는 순간(피해 숫자·상태·타격 반응) */
  release(kind, v, targets, impact) {
    const sc = this.sc, k = new UltKit(sc, kind, v); let done = false; k.targets = targets; k.hit = () => { if (done) return; done = true; impact(); };
    if (this.dim?.scene && this.dim.fillAlpha > 0.05) this.shade(0.46 * Math.min(1, 0.45 + 0.55 * k.g), 160); const now = sc.time.now; let dur = 1400;
    try { dur = ACTS[kind](k) ?? dur; } catch (e) { console.warn('animalUlts', kind, e); }
    const ms = dur / this.rate; v.fillUntil = Math.max(v.fillUntil ?? 0, now + ms * 0.8);   // 무대가 끝날 때까지 제 동작을 이어 감(가만히 선 자세로 돌아가지 않게)
    for (const q of k.aims(9)) q.hlUntil = Math.max(q.hlUntil ?? 0, now + ms * 0.82); v.hlUntil = now + ms * 0.82; if (HELP.has(kind)) for (const q of k.pals) q.hlUntil = Math.max(q.hlUntil ?? 0, now + ms * 0.82);
    sc.time.delayedCall(Math.min(1300, ms), () => k.hit()); sc.time.delayedCall(ms * 0.8, () => { this.n = Math.max(0, this.n - 1); v.ultOwn = false; if (!this.n) this.shade(0, 260); });
  }
  /** 판을 나갈 때 */
  drop() { for (const k of this.sc.textures.getTextureKeys()) if (k.startsWith(fxKey('ult_'))) this.sc.textures.remove(k); this.asked.clear(); }
  reset() { this.n = 0; if (this.dim?.scene) { this.sc.tweens.killTweensOf(this.dim); this.dim.setFillStyle(0x0a0614, 0); } }
}
