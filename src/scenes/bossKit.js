// 보스마다 다른 공격 장면(2026-12-25 "다른 보스들도 진행"). 판정·피해는 규칙(gauntlet.js)이 정하고 여기서는 그림만.
// 그림: tools/dotpaint/boss/<보스>_fx.py → public/assets/fx/bossart/<보스>.png(보스마다 한 장), 칸 정보 bossFxMeta.js. 장면은 bossActs.js
import { sfx } from './sfx.js';
import { DOT, fxKey as key, queueFxSheet, fxFrames as frames } from './fxSheet.js';
import { ACTS } from './bossActs.js';
import { TERRAIN } from './terrainUlts.js';
import { bossArts } from '../logic/bossArts.js';
import { queueAwe } from './bossAwe.js';
import { boarWind, boarHit, boarHit2, boarCast, boarRunDust, boarSprite } from './boarFx.js';

/** 그 보스의 지형 필살기 그림 이름들 */
export const terOf = (id) => (bossArts[id] ?? []).filter((a) => TERRAIN[a?.[2]]).map((a) => 'ter_' + a[2]);
export function queueBossKit(scene, ids) {
  const all = [...ids, ...ids.flatMap(terOf)];
  for (const id of all) queueFxSheet(scene, id);
  queueAwe(scene, ids);
}
const FAR = 1e6;
/** 새 디자인(2026-12-30)에서 앞몸이 길어져 상대와 더 떨어져 서는 만큼(px). 이펙트 자리는 예전 몸에서 잰 것이라 그만큼 앞으로 보냄(config.gauntlet.bossMoves.<보스>.ahead) */
export const aheadOf = (scene, id) => scene.D?.config?.gauntlet?.bossMoves?.[id]?.ahead ?? 0;
/** 장면을 짜는 손. dir 1 = 보스가 오른쪽을 봄. x·y는 화면 자리 */
export class Kit {
  constructor(scene, id, v, dir) {
    this.scene = scene; this.id = id; this.v = v; this.dir = dir; this.b = v.c; this.ground = v.c.y + 38; this.z = id.startsWith('ter_') ? 1 : scene.awe?.base(v) ?? 1; this.ahead = id === v.eRef?.id ? aheadOf(scene, id) : 0;
    // 보스가 커진 스테이지(config.gauntlet.awe.size): 몸에서 잰 자리(k.b.x + 104처럼)에는 FAR를 더해 두었다가 그릴 때 알아보고 배율만큼 벌림. 친구에게서 잰 자리는 그대로
    this.far = this.z !== 1 || this.ahead > 0; if (this.far) { const c = v.c; this.b = { get x() { return c.x + FAR; }, get y() { return c.y + FAR; }, get depth() { return c.depth; } }; this.ground += FAR; }
  }
  /** 자리 풀기: [실제 자리, 몸에서 잰 자리인가]. 몸과 친구 사이를 3등분한 자리도 알아봄 */
  at(q, base, x = false) {
    if (!this.far) return [q, false]; const f = Math.round(q / FAR * 12) / 12; if (!f) return [q, false]; q -= f * FAR; if (f !== 1) return [q, false];
    let d = q - base; if (x && this.ahead) d += this.dir * this.ahead * Math.max(0, Math.min(1, (d * this.dir - 30) / 50));      // 몸 앞쪽에서 잰 자리는 길어진 앞몸만큼 더 앞으로
    return [base + d * this.z, true];
  }
  put(x, y) { const [X, a] = this.at(x, this.v.c.x, true), [Y, b] = this.at(y, this.v.c.y); return [X, Y, a && b ? this.z : 1]; }
  /** 이펙트 하나: 장을 차례로 넘기고 사라짐. loop = 그만큼(ms) 되풀이. must = 기기가 버거워도 꼭 냄(예고·보호막처럼 알아야 하는 것) */
  fx(k, x, y, { s = 1, depth = 1300, ox: ax, oy: ay, dir = this.dir, delay = 0, up = 1, angle = 0, pace = 1, loop = 0, alpha = 1, glow = false, on = null, out = 0, tint = null, must = !!on } = {}) {
    const { scene, id } = this, L = scene.stageLoad;
    if (!on) { const p = this.put(x, y); x = p[0]; y = p[1]; s *= p[2]; }
    const go = () => {
      const m = scene.sys?.isActive() && frames(scene, id, k); if (!m) return; const ox = ax ?? m.ox, oy = ay ?? m.oy, name = id + '/' + k, px = m.px * (DOT * s * (m.z / m.g)) ** 2; let end = 0;
      if (L && !L.take(name, px, must)) return;      // 화면 관리: 버거운 기기에서는 되풀이되는 것만 덜 냄
      const o = scene.add.image(x, y, key(id), k + 0).setOrigin(dir < 0 ? 1 - ox : ox, oy).setScale(DOT * s * m.z).setFlip(dir < 0, up < 0).setDepth(depth).setAngle(angle * dir).setAlpha(alpha), t0 = scene.time.now;
      if (glow) o.setBlendMode('ADD'); if (tint != null) o.setTint(tint); L?.hold(name, px, o);
      if (on) { const f = () => (o.scene && on.c?.scene ? o.setPosition(on.c.x + x, on.c.y + y) : null); f(); scene.events.on('postupdate', f); o.once('destroy', () => scene.events.off('postupdate', f)); }   // on = 따라다닐 대상(이때 x·y는 그 자리에서 떨어진 거리)
      let i = 0; const ev = scene.time.addEvent({ delay: m.ms * pace, loop: true, callback: () => { i++; if (!o.scene) return ev.remove(); if (i >= m.n && scene.time.now - t0 >= loop) { if (!out || end > 1) { ev.remove(); return o.destroy(); } if (!end) { end = 1; scene.tweens.add({ targets: o, alpha: 0, duration: out, onComplete: () => { end = 2; } }); } } o.setFrame(k + (i % m.n)); } });   // out = 다 돌고 나서 이만큼(ms) 스러짐
    };
    if (delay > 0) scene.time.delayedCall(delay, go); else go();
  }
  /** 날아가는 것: from → to(화면 자리), ms 동안. arc = 위로 휘는 높이, spin = 도는 빠르기, hit = 닿을 때 */
  fly(k, from, to, ms, { s = 1, depth = 1310, arc = 0, spin = 0, delay = 0, aim = false, fade = false, wave = 0, hit } = {}) {
    const { scene, id } = this, A = this.put(from.x, from.y), B = this.put(to.x, to.y); from = { x: A[0], y: A[1] }; to = { x: B[0], y: B[1] }; s *= A[2];
    scene.time.delayedCall(Math.max(1, delay), () => {
      const m = scene.sys?.isActive() && frames(scene, id, k); if (!m) { hit?.(); return; }
      const o = scene.add.image(from.x, from.y, key(id), k + 0).setScale(DOT * s * m.z).setDepth(depth).setFlipX(!aim && to.x < from.x), q = { u: 0 }, t0 = scene.time.now;
      if (aim) o.setRotation(Math.atan2(to.y - from.y, to.x - from.x));
      scene.tweens.add({ targets: q, u: 1, duration: ms, ease: arc ? 'Linear' : 'Quad.in', onUpdate: () => { if (!o.scene) return; const u = q.u; o.setPosition(from.x + (to.x - from.x) * u, from.y + (to.y - from.y) * u - arc * 4 * u * (1 - u) + wave * Math.sin(u * 14 + delay)).setFrame(k + (Math.floor((scene.time.now - t0) / m.ms) % m.n)); if (spin) o.setAngle(spin * (scene.time.now - t0) / 1000); if (fade && u > 0.7) o.setAlpha((1 - u) / 0.3); }, onComplete: () => { o.destroy(); hit?.(); } });
    });
  }
  /** 보스와 똑같은 그림자 하나가 그 자리에서 달려듦(지금 그림 장을 한 색으로) */
  ghost(x0, y0, x1, y1, ms, { color = 0x4a2496, alpha = 0.75, delay = 0, hit } = {}) {
    const { scene, v } = this; [x0, y0] = this.put(x0, y0); [x1, y1] = this.put(x1, y1);
    this.later(Math.max(1, delay), () => {
      const s = v.rig?.view?.sprite; if (!s?.scene) return hit?.();
      const m = s.getWorldTransformMatrix(), o = scene.add.image(x0, y0, s.texture.key, s.frame.name).setOrigin(s.originX, s.originY).setScale(Math.abs(m.scaleX), Math.abs(m.scaleY)).setFlipX(x1 < x0 ? s.flipX === (this.dir < 0) : s.flipX !== (this.dir < 0)).setTintFill(color).setAlpha(alpha).setDepth(100 + y1);
      scene.tweens.add({ targets: o, x: x1, y: y1, duration: ms, ease: 'Quad.in', onComplete: () => { hit?.(); scene.tweens.add({ targets: o, alpha: 0, duration: 260, onComplete: () => o.destroy() }); } });
    });
  }
  /** 다른 그림 묶음을 쓰는 같은 손 */
  on(id) { return new Kit(this.scene, id, this.v, this.dir); }
  /** 스스로 움직이지 않는 그림(지형 필살기: 나무·파도…). o.show(i) = i번째 장 */
  sprite(k, x, y, { s = 1, depth = 1290, ox: ax, oy: ay, dir = this.dir, alpha = 1 } = {}) {
    const m = frames(this.scene, this.id, k); if (!m) return null; const ox = ax ?? m.ox, oy = ay ?? m.oy, p = this.put(x, y); x = p[0]; y = p[1]; s *= p[2];
    const o = this.scene.add.image(x, y, key(this.id), k + 0).setOrigin(dir < 0 ? 1 - ox : ox, oy).setScale(DOT * s * m.z).setFlipX(dir < 0).setDepth(depth).setAlpha(alpha);
    o.show = (i) => o.scene && o.setFrame(k + Math.max(0, Math.min(m.n - 1, i))); return o;
  }
  /** 싸우는 우리 친구들(보이는 것) */
  party() { return this.scene.state.field.filter((u) => u.seat != null && !u.down && !u.resting).map((u) => this.scene.uViews.get(u.uid)).filter((v) => v?.c?.scene); }
  /** 배경만 물들임(캐릭터 뒤). stop(걸리는 ms, 기다릴 ms) */
  shade(color, a, ms) { const { scene } = this, o = scene.add.rectangle(640, 360, 4000, 3000, color, 0).setDepth(-8); scene.tweens.add({ targets: o, fillAlpha: a, duration: ms }); return { stop: (t = 400, wait = 0) => o.scene && scene.tweens.add({ targets: o, fillAlpha: 0, duration: t, delay: wait, onComplete: () => o.destroy() }) }; }
  /** 빗줄기·바람결: ang 가는 쪽, len 길이, v 빠르기(px/초) */
  streaks(color, n, { ang = 1.4, len = 40, a = 0.4, v = 900 } = {}) {
    const { scene } = this, g = scene.add.graphics().setDepth(1280), P = Array.from({ length: n }, (_, i) => [(i * 397) % 1500 - 100, (i * 211) % 780 - 30, 0.6 + ((i * 53) % 40) / 50]); let k = 0, end = 0, stop = 0;
    const cx = Math.cos(ang), cy = Math.sin(ang), wrap = (q, lo, w) => ((q - lo) % w + w) % w + lo;
    const tick = (_, dt) => {
      if (!g.scene) return; k = stop ? Math.max(0, k - dt / stop) : Math.min(1, k + dt / 500); g.clear(); if (stop && !k) return done();
      g.lineStyle(2, color, a * k); for (const p of P) { p[0] = wrap(p[0] + cx * v * p[2] * dt / 1000, -120, 1520); p[1] = wrap(p[1] + cy * v * p[2] * dt / 1000, -60, 840); g.lineBetween(p[0], p[1], p[0] - cx * len * p[2], p[1] - cy * len * p[2]); }
    };
    const done = () => { if (end++) return; scene.events.off('update', tick); g.destroy(); };
    scene.events.on('update', tick); scene.events.once('shutdown', done); return { stop: (ms = 400) => { stop = ms; } };
  }
  dust(x, y, s = 0.8, delay = 0, dir = 1) { const p = this.put(x, y); x = p[0]; y = p[1]; s *= p[2]; boarSprite(this.scene, 'dust', x, y + 8, { s, oy: 1, depth: 101 + y, delay, dir }); }
  shake(ms, k) { this.scene.cameras.main.shake(ms, k); }
  sfx(k) { sfx(k); }
  later(ms, fn) { this.scene.time.delayedCall(ms, () => this.scene.sys?.isActive() && fn()); }
  /** 맞은 친구를 튕김 */
  toss(p, px, hop, dur = 0.42) { if (p?.c?.scene) { p.kick = { t: 0, dur, px: px * this.dir, hop }; p.tossAt = this.scene.time.now; p.frontUntil = this.scene.time.now + 600; this.scene.hitReact(p, true); } }
  /** 화면을 잠깐 물들임 */
  tint(color, a = 0.3, ms = 500) { const o = this.scene.add.rectangle(640, 360, 4000, 3000, color, 0).setDepth(98); this.scene.tweens.add({ targets: o, fillAlpha: a, duration: ms * 0.3, yoyo: true, hold: ms * 0.4, onComplete: () => o.destroy() }); }
}
const kit = (scene, v, dir) => new Kit(scene, v.eRef?.id, v, dir);
const boar = (v) => v.eRef?.id === 'boss_boar';

/** 동작이 시작될 때 */
export function kitWind(scene, move, v, dir, rate = 1) { if (boar(v)) return boarWind(scene, move, v, dir, rate); ACTS[v.eRef?.id]?.wind?.[move]?.(kit(scene, v, dir), rate); }
/** 기본 공격이 닿는 순간. t 맞은 친구(없을 수 있음), extra 함께 맞은 친구들 */
export function kitHit(scene, move, v, t, extra, dir) {
  if (boar(v)) return boarHit(scene, move, v, t, extra, dir, aheadOf(scene, 'boss_boar'));
  const k = kit(scene, v, dir), A = ACTS[v.eRef?.id], q = t?.c ?? { x: v.c.x + dir * (130 + k.ahead), y: v.c.y };
  A?.hit?.[move]?.(k, q, t, extra);
  for (const p of extra) { const away = p.c.x >= v.c.x ? 1 : -1; if (p.tossAt !== scene.time.now) p.kick = { t: 0, dur: 0.36, px: away * 34, hop: 26 }; p.frontUntil = scene.time.now + 600; scene.hitReact(p, true); scene.fx.hit?.(p.c.x, p.c.y - 10, 'orange', false); }
}
/** 두 번째 타격 */
export function kitHit2(scene, move, v, t, dir) { if (boar(v)) return boarHit2(scene, move, v, t, dir, aheadOf(scene, 'boss_boar')); const q = t?.c?.scene ? t.c : { x: v.c.x + dir * (130 + aheadOf(scene, v.eRef?.id)), y: v.c.y }; ACTS[v.eRef?.id]?.hit2?.[move]?.(kit(scene, v, dir), q, t); }
/** 예고 필살기가 터질 때. targets = [{x, y, d}] */
export function kitCast(scene, fx, v, targets, dir) {
  if (TERRAIN[fx]) { const w = scene.terrainWarn?.kind === fx ? scene.terrainWarn : null, k = w?.k ?? terrainKit(scene, fx, v, dir), st = w?.st ?? {}; if (!w) TERRAIN[fx].warn(k, st, 0); else w.off(); scene.terrainWarn = null; TERRAIN[fx].cast(k, targets, st); return; }
  if (boar(v)) return boarCast(scene, fx, v, targets, dir, aheadOf(scene, 'boss_boar')); ACTS[v.eRef?.id]?.cast?.[fx]?.(kit(scene, v, dir), targets); }
const terrainKit = (scene, fx, v, dir) => { const k = new Kit(scene, 'ter_' + fx, v, dir), S = scene.stage; k.home = (S?.art ?? S?.id) === TERRAIN[fx].home; return k; };
export const isTerrain = (fx) => !!TERRAIN[fx];
/** 지형 필살기 예고: 남은 시간에 맞춰 나무가 기울고 파도가 다가옴. 끊기면 거둠 */
export function kitWarn(scene, ev, v, dir) {
  const T = TERRAIN[ev.fx]; scene.terrainWarn?.off(); scene.terrainWarn = null; if (!T || !v?.c?.scene) return;
  const k = terrainKit(scene, ev.fx, v, dir), st = {}; let miss = 0, gone = false;
  const off = () => { if (gone) return; gone = true; scene.events.off('update', tick); };
  const tick = () => { const w = scene.state?.bossWarn; if (w?.fx === ev.fx) { miss = 0; T.step?.(k, st, Math.max(0, w.at - scene.state.time), scene.time.now, ev.warn); } else if (++miss > 6) { off(); scene.terrainWarn = null; T.cancel?.(k, st); } };
  scene.terrainWarn = { kind: ev.fx, k, st, off }; T.warn(k, st, ev.warn); scene.events.on('update', tick); scene.events.once('shutdown', off);
}
/** 레이드 패턴 장면(부르기·표식·방패·숨기…). 있으면 그림을 냄 */
export function kitRaid(scene, type, v, targets, dir) { if (boar(v)) return; ACTS[v.eRef?.id]?.raid?.[type]?.(kit(scene, v, dir), targets); }
export { boarRunDust };
