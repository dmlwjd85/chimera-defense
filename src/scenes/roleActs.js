// 역할 박자의 그림(2026-12-29 "와우 공격대같은 느낌"). 규칙은 logic/roleBeats.js, 이펙트 도트는 tools/ultfx/roles.py
//  내려찍기: 노린 친구 발밑 붉은 톱니 고리, 막아 설 탱커 머리 위 방패 → 뛰어들어 막음(guardActs) + 땅울림
//  휩쓸기: 적 뒤에서 모래 물결이 일어섬 → 우리를 덮치고 지나감, 상처 → 응원의 꽃 마법진이 지움
//  힘 모으기: 보랏빛 소용돌이와 끊기 막대 → 끊으면 산산조각, 못 끊으면 폭발
//  구원: 금빛 기둥과 하트. 누르면 좋은 친구·적은 금빛 고리와 손가락(글자는 예고 이름 한 마디뿐)
import { roleTaps, roleCfg } from '../logic/roleBeats.js';
import { styleOf, tapRole } from '../logic/gauntlet.js';
import { fxCell, packKey } from './ultActs.js';
import { RoleFrame } from './roleFrame.js';
import { waveSkin, waveDust } from './roleWave.js';
import { sfx } from './sfx.js';
import { vibe } from './feel.js';
import { PAL } from './tokens.js';

const FOOT = 34, DOT = 0.9;          // 발밑 · 전장 도트 한 점의 크기(캐릭터 도트와 같은 굵기)
const NAME = { smash: '내려찍기!', wave: '휩쓸기!', charge: '힘을 모아요!' }, INK = { smash: 0xff8a6a, wave: 0xffd88a, charge: 0xd9a8ff };
const SAVED = ['살았다!', '고마워!', '다시 간다!', '든든해!'];
const ok = (v) => !!v?.c?.scene && v.c.visible && !v.dying && !v.onBench, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (x) => { const q = clamp(x); return q * q * (3 - 2 * q); };
/** preload: 이 스테이지에서 쓰면 이펙트 그림을 받아 둠 */
export function queueRoleFx(sc) { for (const g of ['base', 'roles']) if (!sc.textures.exists(packKey(g))) sc.load.image(packKey(g), `assets/fx/ult/${g}.webp`); }

export class RoleActs {
  constructor(sc) {
    this.sc = sc; this.pool = []; this.used = 0; this.shots = []; this.said = 0; this.swell = null;
    this.bar = sc.add.graphics().setDepth(1604); this.frame = new RoleFrame(sc, (side, id) => this.tap(side, id));
    const key = 'rb-vig'; if (!sc.textures.exists(key)) { const t = sc.textures.createCanvas(key, 161, 91), c = t.getContext(), g = c.createRadialGradient(80, 45, 34, 80, 45, 92); g.addColorStop(0, 'rgba(190,20,30,0)'); g.addColorStop(.55, 'rgba(190,20,30,.16)'); g.addColorStop(1, 'rgba(150,8,24,.9)'); c.fillStyle = g; c.fillRect(0, 0, 161, 91); t.refresh(); }
    this.vig = sc.add.image(640, 328, key).setDisplaySize(1280, 552).setDepth(1692).setAlpha(0).setVisible(false);
  }
  get on() { return !!this.sc.state?.rb && this.sc.state.phase === 'fight'; }
  reset() { this.shots = []; this.swell = null; this.bar.clear(); this.vig.setVisible(false).setAlpha(0); for (const im of this.pool) im.setVisible(false); this.frame.reset(); }
  u(id) { return this.sc.uViews.get(id); }
  e(id) { return this.sc.eViews.get(id); }

  // ---------- 도장 찍기: 이름·나이(초) → 그 칸. 매 장면 다시 놓고 남은 것은 숨김 ----------
  put(name, age, x, y, o = {}) {
    const c = fxCell(this.sc.textures, name, age); if (!c || o.a === 0) return; const key = (name === 'surge' && waveSkin(this.sc, this.sc.state?.stage?.id)) || c.key; let im = this.pool[this.used++]; if (!im) this.pool.push(im = this.sc.add.image(0, 0, '__DEFAULT'));
    const k = DOT * (o.s ?? 1); im.setVisible(true).setTexture(key, c.id).setOrigin(o.f ? 1 - c.ox : c.ox, c.oy).setFlipX(!!o.f).setScale(k * (o.sx ?? 1), k * (o.sy ?? 1)).setAlpha(o.a ?? 1).setPosition(x, y).setDepth(o.d ?? 40); if (o.tint != null) im.setTint(o.tint); else im.clearTint();
  }
  /** 한 번 나오고 끝나는 것. at = 그림(v)이나 [x, y] */
  shot(name, at, o = {}) { this.shots.push({ name, at, t0: this.sc.time.now + (o.wait ?? 0), o }); }
  shake(ms, k) { this.sc.cameras.main.shake(ms, k); }

  // ---------- 사건 ----------
  on_(ev) { const f = this[ev.type]; if (f) f.call(this, ev); }
  rbCast(ev) {
    const sc = this.sc, v = this.e(ev.eid); if (!ok(v)) return; const real = ev.dur / this.rate();
    if (sc.landDash && v.dash) sc.landDash(v); v.cu = { t: 0, dur: real, z: 0.13, ox: 0, oy: 0 }; sc.playAny?.(v, ['roar', 'skill', 'cheer', 'attack2', 'attack']);
    sc.say(v.c.x, v.c.y - (v.eRef?.boss ? 190 : 138), NAME[ev.kind], INK[ev.kind], { force: true, size: sc.phone ? 28 : 24, hold: 900 }); sfx(ev.kind === 'smash' ? 'roar' : ev.kind === 'wave' ? 'gust' : 'aweRise', -4); vibe(14);
    if (ev.kind === 'wave') this.swell = { eid: ev.eid, x: null, hit: null };
    if (ev.kind === 'smash' && ev.uid != null && ev.guard !== ev.uid) { const t = this.u(ev.uid); if (ok(t) && !t.dash && !t.dive) t.kick = { t: 0, dur: 0.34, px: -10, hop: 10 }; }
  }
  /** 막아 낸 큰 한 방(또는 그대로 맞은 한 방)이 닿는 순간. enemyAct가 부름 */
  smashed(ev, v, t) {
    const sc = this.sc; if (!ok(t)) return; this.shot('shock', [t.c.x, t.c.y + FOOT], { s: ev.cover != null ? 1.05 : 1.25 }); this.shot('dust', [t.c.x - 44, t.c.y + FOOT], {}); this.shot('dust', [t.c.x + 44, t.c.y + FOOT], { f: true });
    this.shake(ev.brace ? 140 : 240, ev.brace ? 0.005 : 0.0095); sfx('slam', 2); vibe([30, 20, 24]); this.frame.jolt(ev.uid, 1);
    if (ev.cover == null) { sc.knockDown?.(t); sfx('hurt'); } else if (ok(v)) { this.shot('burst', [v.c.x, v.c.y - 20], { s: 0.8, d: 1500, wait: 90 }); sc.hitReact(v, true); }
  }
  rbHit(ev) {
    const sc = this.sc, wave = ev.kind === 'wave', v = this.e(ev.eid);
    if (wave && this.swell) this.swell.hit = sc.time.now;
    if (!wave) { const at = ok(v) ? [v.c.x, v.c.y] : [820, 380]; this.shot('vboom', [at[0], at[1] + 10], { s: 1.9, d: 1560 }); this.shot('vshock', [at[0], at[1] + FOOT], { s: 2.4, d: 41 }); this.shot('vshock', [at[0], at[1] + FOOT], { s: 3.2, d: 41, wait: 120 }); sc.cameras.main.flash(160, 226, 190, 255); sfx('aweBoom', 2); }
    else sfx('stampede', 2);
    if (ok(v)) sc.playAny?.(v, ['attack2', 'skill', 'attack']); this.shake(wave ? 320 : 460, wave ? 0.008 : 0.014); vibe(wave ? [24, 18, 30] : [40, 20, 60]);
    ev.hits.forEach(({ uid, dmg }, i) => { const t = this.u(uid); this.frame.jolt(uid, dmg > 0 ? 1 : 0.4); if (!ok(t)) return; if (!t.dash && !t.dive) t.kick = { t: 0, dur: 0.42, px: wave ? -26 : -44, hop: wave ? 8 : 26 }; sc.time.delayedCall(i * 22, () => ok(t) && sc.hitReact(t, !wave, !wave)); this.shot(wave ? 'dust' : 'burst', [t.c.x, t.c.y + (wave ? FOOT : -18)], { s: wave ? 0.9 : 0.7, d: wave ? null : 1500, wait: i * 26, tint: wave ? waveDust(sc.state?.stage?.id) : null }); });
  }
  rbGroup(ev) {
    const sc = this.sc, a = this.u(ev.uid); if (!ok(a)) return; const at = [a.c.x, a.c.y + FOOT]; if (sc.playAny) { if (a.dash) sc.landDash(a); sc.playAny(a, ['cheer', 'buff', 'skill', 'attack2', 'attack']); } a.kick = { t: 0, dur: 0.5, px: 0, hop: 34 };
    this.shot('bloom', at, { s: ev.tap ? 1.7 : 1.4 }); sfx('heal'); sfx('bond', -2); vibe(20);
    ev.to.forEach((uid,i) => { const t = this.u(uid); if (!ok(t)) return; if(ev.amts?.[i]>0) sc.healFx(t,ev.amts[i],true); const wait = 90 + Math.hypot(t.c.x - at[0], t.c.y + FOOT - at[1]) * 0.75; this.shot('lift', t, { s: 1.05, wait, d: 1545 }); t.healFlash = sc.time.now + wait + 380; sc.time.delayedCall(wait, () => { if (ok(t) && t !== a && !t.dash && !t.dive && !t.kick) t.kick = { t: 0, dur: 0.36, px: 0, hop: 14 }; }); this.frame.glow(uid, wait); });
  }
  rbRescue(ev) {
    const sc = this.sc, t = this.u(ev.uid), a = ev.by != null ? this.u(ev.by) : null; if (!ok(t)) return;
    const land = () => { if (!ok(t)) return; this.shot('save', t, { s: 1, d: 1548 }); if(ev.amt>0) sc.healFx(t,ev.amt,true); t.healFlash = sc.time.now + 520; this.frame.glow(ev.uid, 0, true); sfx('heal', 2); sfx('spirit', -10); vibe(26); if (this.said++ % 2 === 0 || ev.was < 0.2) sc.teamPlay.speak(t, SAVED[(this.said >> 1) % SAVED.length], 0x76ffc1, 0.12, 0.6, true); };
    if (ev.was < 0.22) sc.spot([t, a].filter(Boolean), 520);          // 아슬아슬하게 살린 순간: 둘만 남기고 잠깐 느리게
    if (ok(a)) { if (!a.dash && !a.dive) { sc.playAny?.(a, ['cheer', 'buff', 'skill', 'attack']); a.kick = { t: 0, dur: 0.36, px: 0, hop: 20 }; } sc.aidLink(a, t, 0x7dff9a, land, true); } else land();
  }
  rbBreak(ev) {
    const sc = this.sc, v = this.e(ev.eid); if (!ok(v)) return; const x = v.c.x, y = v.c.y - 30; v.cu = null;
    this.shot('burst', [x, y], { s: 1.5, d: 1560 }); this.shot('vshock', [x, v.c.y + FOOT], { s: 1.3 }); sc.fx.burst?.('shard', x, y, 10, 0xd9a8ff); sc.fx.burst?.('star', x, y - 40, 8, 0xffe58a); this.shake(200, 0.007); sfx('shatter', 2); sfx('alphaHit'); vibe([20, 14, 34]); sc.freeze?.(v, 110); sc.knockDown?.(v);
    sc.say(x, y - 100, '끊었다!', 0xffe58a, { force: true, size: sc.phone ? 34 : 30, hold: 700 });
    for (const t of sc.uViews.values()) if (ok(t) && !t.dash && !t.dive && !t.kick) t.kick = { t: 0, dur: 0.38, px: 0, hop: 16 };
  }
  rbEnd(ev) { const v = this.e(ev.eid); if (v?.c?.scene) { v.cu = null; this.shot('poof', [v.c.x, v.c.y], { s: 0.9, d: 1500 }); } this.swell = null; }
  rbTap(ev) {
    const v = ev.side === 'u' ? this.u(ev.id) : this.e(ev.id); if (ok(v)) { this.shot('burst', [v.c.x, v.c.y - 26], { s: 0.62, d: 1600 }); this.sc.fx.burst?.('star', v.c.x, v.c.y - 60, 6, 0xffe58a); if (ev.why === 'brace') { v.kick = { t: 0, dur: 0.3, px: 0, hop: 12 }; this.sc.teamPlay.speak(v, '버틸게!', 0x7deaff, 0, 0.5, true); } }
    sfx('done', -2); vibe(18); this.frame.jolt(ev.side === 'u' ? ev.id : null, 0.3);
  }
  /** 지금 거들 일이 있는 친구인가 */
  wants(uid) { const s = this.sc.state; return !!s?.rb && roleTaps(s, this.sc.D, styleOf).some((t) => t.side === 'u' && t.id === uid); }
  /** 누름(몸이나 공격대 창). 번쩍이지 않으면 false */
  tap(side, id) { const r = tapRole(this.sc.state, this.sc.D, side, id); return r.ok; }

  // ---------- 매 장면 ----------
  /** 전투 시계 1초가 실제로 몇 초인지의 거꾸로(예고 길이를 화면 시간으로) */
  rate() { return Math.max(0.1, this.sc.speed * (this.sc.D.config.gauntlet.viewTempo ?? 1)); }
  update(dt) {
    this.used = 0; this.bar.clear(); const sc = this.sc, s = sc.state, on = this.on; this.frame.update(dt, sc.hpFrames && s?.phase === 'fight');
    if (on && !sc.stageFx?.busy) this.draw(s); else if (!on) { this.swell = null; this.vig.setVisible(false); }
    const now = sc.time.now; this.shots = this.shots.filter(({ name, at, t0, o }) => { const age = (now - t0) / 1000; if (age < 0) return true; const v = Array.isArray(at) ? null : at; if (v && !v.c?.scene) return false; if (!fxCell(sc.textures, name, age)) return false; this.put(name, age, v ? v.c.x : at[0], v ? v.c.y + FOOT : at[1], o); return true; });
    for (let i = this.used; i < this.pool.length; i++) this.pool[i].setVisible(false);
  }
  draw(s) {
    const sc = this.sc, B = roleCfg(sc.D), b = s.rb, c = b.cast, now = sc.time.now / 1000, taps = roleTaps(s, sc.D, styleOf); let worst = 1;
    if (c) { const v = this.e(c.eid), k = clamp(1 - (c.at - s.time) / c.dur); if (ok(v)) this[c.kind](s, B, c, v, k, now); }
    if (this.swell) this.wash(c, s);
    for (const u of s.field) {
      const v = this.u(u.uid); if (u.resting || u.down || !ok(v)) continue; const f = u.hp / u.maxHp; worst = Math.min(worst, f);
      if (f < 0.35) this.put('peril', now + u.uid * 0.13, v.c.x, v.c.y + FOOT, { d: 41, a: 0.95 });
      if (b.wound) this.put('wound', now + u.uid * 0.21, v.c.x + 14, v.c.y - 22, { d: 1498, a: clamp(b.wound.left * 2) });
    }
    if (!sc.relay?.r?.open) for (const t of taps) {
      const v = t.side === 'u' ? this.u(t.id) : this.e(t.id); if (!ok(v)) continue; this.put('halo', now, v.c.x, v.c.y + FOOT, { d: 42, s: t.side === 'e' ? 1.15 : 1 });
      if (t.why !== 'cheer' || t === taps.find((o) => o.why === 'cheer')) this.put('hand', now, v.c.x + 26, v.c.y - 30, { d: 1602 });          // 손가락은 한 가지에 하나만
    }
    const want = worst < 0.25 ? 0.34 + 0.2 * Math.max(0, Math.sin(now * 5.2)) : 0; this.vigA = (this.vigA ?? 0) + (want - (this.vigA ?? 0)) * 0.12; this.vig.setVisible(this.vigA > 0.01).setAlpha(this.vigA);
  }
  smash(s, B, c, v, k, now) {
    const t = this.u(c.uid), g = c.guard != null ? this.u(c.guard) : null;
    if (ok(t)) this.put('aim', now, t.c.x, t.c.y + FOOT, { d: 41, s: 1.25 - 0.4 * ease(k), a: clamp(k * 6) });
    if (ok(g)) this.put('crest', now, g.c.x - 4, g.c.y - 92 + 4 * Math.sin(now * 5), { d: 1600, s: 0.95 * (0.3 + 0.7 * ease(k * 7)) * (c.tap ? 1.25 : 1) });
    if (ok(v)) this.put('aim', now * 1.6, v.c.x, v.c.y + FOOT, { d: 40, s: 0.7 + 0.25 * k, a: 0.7 });
  }
  wave(s, B, c, v) { for (const u of s.field) { const t = this.u(u.uid); if (!u.down && !u.resting && ok(t) && !(c.tap && styleOf(u) === 'support')) this.put('aim', this.sc.time.now / 1000 + u.uid * 0.1, t.c.x, t.c.y + FOOT, { d: 41, s: 0.62, a: 0.8, tint: 0xffd9a0 }); } void v; void s; void B; }
  /** 모래 물결: 적 뒤에서 일어나 → 맞는 순간 우리를 덮치고 → 왼쪽으로 빠져나감 */
  wash(c, s) {
    const sc = this.sc, w = this.swell, now = sc.time.now, us = [...sc.uViews.values()].filter(ok), v = this.e(w.eid), mid = us.length ? us.reduce((a, t) => a + t.c.x, 0) / us.length : 420, from = Math.min(1130, (ok(v) ? v.c.x : 820) + 210);
    let x, up, a = 1; if (w.hit == null) { if (c?.kind !== 'wave') { this.swell = null; return; } const k = clamp(1 - (c.at - s.time) / c.dur); up = ease(k / 0.5); x = from + (mid + 60 - from) * clamp((k - 0.62) / 0.38) ** 1.7; w.x = x; }
    else { const q = (now - w.hit) / 620; if (q >= 1) { this.swell = null; return; } x = w.x - (w.x + 60) * q; up = 1 - 0.25 * q; a = clamp((1 - q) * 2.4); }
    [[250, 0], [360, 46], [470, -14]].forEach(([y, dx], i) => { this.put('surge', now / 1000 + i * 0.17, x + dx, y + FOOT + 6, { d: 100 + y + 40, s: 1.2, sy: Math.max(0.05, up), a }); if (up > 0.6) this.put('surge', now / 1000 + i * 0.31 + 0.2, x + dx + 128, y + FOOT + 2, { d: 100 + y + 20, s: 1, sy: up * 0.85, a: a * 0.92 }); });
  }
  charge(s, B, c, v, k, now) {
    const x = v.c.x, y = v.c.y, h = v.eRef?.boss ? 214 : 146, q = clamp(1 - c.sum / c.need), g = this.bar, w = 150, X = Math.round(clamp(x - w / 2, 250, 1010)), Y = Math.round(Math.max(118, y - h));
    this.put('vortex', now, x, y - 18, { d: 100 + y - 3, s: 1.25 + 0.6 * ease(k), a: 0.95 });
    // 끊기 막대: 남은 만큼(보라). 아래 가는 줄 = 남은 시간
    g.fillStyle(0x140c22, 0.95).fillRect(X - 4, Y - 4, w + 8, 26).fillStyle(0x3a2458, 1).fillRect(X, Y, w, 12).fillStyle(q < 0.3 ? 0xffd84d : 0xa052ee, 1).fillRect(X, Y, Math.round(w * q), 12).fillStyle(0xffffff, 0.35).fillRect(X, Y, Math.round(w * q), 3).fillStyle(k > 0.7 && Math.floor(now * 8) % 2 ? PAL.danger : 0xffffff, 1).fillRect(X, Y + 15, Math.round(w * (1 - k)), 3);
    this.put('swords', now, X - 16, Y + 8, { d: 1605, s: 0.62 + 0.05 * Math.sin(now * 9) });
  }
  destroy() { this.frame.destroy(); this.bar.destroy(); this.vig.destroy(); for (const im of this.pool) im.destroy(); }
}
