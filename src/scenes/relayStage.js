// 이어치기의 그림과 손맛(2026-12-30). 규칙은 logic/relay.js, 이펙트 도트는 tools/ultfx/react.py
//  ① 기운이 차면 친구들이 제 속성 빛으로 반짝이고 머리 위에 속성 구슬이 뜸 → 누르면 그 친구가 뛰어나감
//  ② 세상이 아주 느려지고 어두워짐. 남은 친구 머리 위에는 "이 친구를 누르면 일어날 반응"이 미리 보임. 고리가 구슬에 겹치는 순간이 딱!
//  ③ 두 속성이 적에게서 차례로 솟고 갈래의 큰 그림이 터짐(색이 곧 뜻). 누를 때마다 한 음씩 올라가 가락이 됨
//  ④ 새 반응·보스의 약점을 처음 알아내면 카드로 알려 줌. 아래 단추만 눌러도 추천하는 친구로 이어짐(움직이는 동물을 누르기 어려운 사람)
import { relayCfg, relayReady, relayOpen, ringOf, aimOf } from '../logic/relay.js';
import { tapRelay, relayChoices, relayAdvice, relayAim } from '../logic/gauntlet.js';
import { bossKnown, tasteWeak } from '../logic/relayInfo.js';
import { fxCell, packKey } from './ultActs.js';
import { dotIcon, style, titleStyle } from './ui.js';
import { sfx, getAudio, isMuted } from './sfx.js';
import { vibe } from './feel.js';
import { josa } from '../logic/josa.js';
import { brushTex, loadBrush } from './brushTitle.js';

export const EL_INK = { fire: 0xff7a3a, water: 0x3fc4e0, wind: 0x9fdcff, earth: 0xc8925a, thunder: 0xffd83a, moon: 0xa9a4ff, light: 0xffe9a0, grass: 0x7cd85a };
export const EL_ICON = { fire: '🔥', water: '💧', wind: '🌪', earth: '⛰', thunder: '⚡', moon: '🌙', light: '☀', grass: '🌿' };
export const FAM_INK = { burst: 0xff8a3a, spread: 0xff5a9e, stun: 0xffd83a, break: 0x7cd8ff, heal: 0x7dee7a, push: 0x8fc4ff, same: 0xffd27a };
const EL_SFX = { fire: 'meteor', water: 'wave', wind: 'gust', earth: 'slam', thunder: 'bolt', moon: 'spirit2', light: 'spirit3', grass: 'snare' }, FAM_SFX = { burst: 'aweBoom', spread: 'bolt', stun: 'chain', break: 'shatter', heal: 'heal', push: 'gust', same: 'done' };
const SHADE = 1478, UP = 1562, HUD = 1806, FOOT = 34, NOTE = [523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7], css = (n) => '#' + n.toString(16).padStart(6, '0');
const ok = (v) => !!v?.c?.scene && v.c.visible && !v.dying && !v.onBench, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export function queueReactFx(sc) { if (!sc.textures.exists(packKey('react'))) sc.load.image(packKey('react'), 'assets/fx/ult/react.webp'); }

/** 실로폰 한 음: 누를 때마다 한 칸씩 높아짐 */
function pluck(f, loud = 0.2, spark = false) {
  const A = getAudio(); if (!A || isMuted()) return; const { ctx } = A, master = A.sfx ?? A.master, t = ctx.currentTime;
  for (const [k, g, len] of spark ? [[1, 1, 0.42], [2, 0.5, 0.5], [3, 0.35, 0.35], [4.02, 0.16, 0.6]] : [[1, 1, 0.34], [2, 0.32, 0.2], [4, 0.1, 0.12]]) {
    const o = ctx.createOscillator(), q = ctx.createGain(); o.type = k > 1 ? 'sine' : 'triangle'; o.frequency.value = f * k; q.gain.setValueAtTime(0.0001, t); q.gain.exponentialRampToValueAtTime(loud * g, t + 0.006); q.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(q).connect(master); o.start(t); o.stop(t + len + 0.02);
  }
}

export class RelayStage {
  constructor(sc) {
    this.sc = sc; const ph = !!sc.phone; this.ph = ph;
    this.glow = sc.add.rectangle(640, 360, 1280, 720, 0xffffff, 1).setDepth(UP + 8).setAlpha(0).setVisible(false);
    this.shade = sc.add.rectangle(640, 360, 1280, 720, 0x090614, 1).setDepth(SHADE).setAlpha(0).setVisible(false);
    this.low = sc.add.graphics().setDepth(38); this.ink = sc.add.graphics().setDepth(UP); this.bar = sc.add.graphics().setDepth(HUD);
    this.how = sc.add.text(640, 0, '', style(ph ? 32 : 26, '#fff6da', { stroke: '#140c22', strokeThickness: 5 })).setOrigin(0.5).setDepth(1817).setVisible(false); this.howG = sc.add.graphics().setDepth(1816);
    this.badges = []; this.orbs = []; this.wait = new Map(); this.links = []; this.cards = []; this.dark = 0; this.rush = 2.4; this.btnX = 452 - (ph ? 126 : 0);
    this.big = sc.add.image(640, 178, '__DEFAULT').setDepth(HUD + 1).setVisible(false); this.names = new Map(); loadBrush();
    this.sub = sc.add.text(640, 178, '', style(ph ? 26 : 21, '#fff3d0', { stroke: '#160c22', strokeThickness: 6 })).setOrigin(0.5).setDepth(HUD + 1).setVisible(false);
    const z = this.zone = sc.add.zone(this.btnX, 668, 104, 96).setDepth(1813).setInteractive({ useHandCursor: true }); z.on('pointerdown', (p, x, y, ev) => { ev?.stopPropagation?.(); this.press(); });
    this.btnG = sc.add.graphics().setDepth(1811); this.btnT = sc.add.text(this.btnX, ph ? 707 : 706, '이어치기', style(ph ? 22 : 17, '#fff3d0', { stroke: '#140c22', strokeThickness: 5 })).setOrigin(0.5).setDepth(1813).setVisible(false);
    this.keys = (e) => { if (e.repeat) return; if (e.code === 'Enter') return this.press(); const i = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY'].indexOf(e.code), u = i < 0 ? null : this.order()[i]; if (u) this.tap(u.uid); }; sc.input.keyboard?.on('keydown', this.keys);
  }
  get s() { return this.sc.state; }
  get r() { return this.s?.phase === 'fight' ? this.s.relay : null; }
  get teach() { return !!this.r && !this.sc.live && this.sc.save && !this.sc.save.relayTaught; }
  u(id) { return this.sc.uViews.get(id); }
  e(id) { return this.sc.eViews.get(id); }
  /** 가운데 위 큰 이름(붓글씨). 같은 이름은 한 번만 그려 두고 씀 */
  word(t, a, b = null, z = 1) { let q = this.names.get(t); if (!q) { if (this.names.size > 11) { const [k, o] = this.names.entries().next().value; this.names.delete(k); if (this.big.texture.key !== o.key) this.sc.textures.remove(o.key); } q = brushTex(this.sc, t, { size: this.ph ? 112 : 104, a, b: b ?? a, glow: 0.8 }); this.names.set(t, q); } this.big.setTexture(q.key); this.bigK = q.k * z * Math.min(1, 600 / (q.w1 * z)); }
  reset() { this.wait.clear(); this.links = []; this.dark = 0; this.shade.setVisible(false); this.glow.setVisible(false); this.glowAt = null; this.low.clear(); this.ink.clear(); this.bar.clear(); this.btnG.clear(); this.big.setVisible(false); this.sub.setVisible(false); this.how.setVisible(false); this.howG.clear(); this.btnT.setVisible(false); this.zone.input.enabled = false; for (const b of this.badges) this.hide(b); for (const o of this.orbs) o.setVisible(false); this.picks = null; this.held = 0; this.bigUntil = 0; }
  destroy() { this.sc.input.keyboard?.off('keydown', this.keys); }
  /** 왼쪽 위 창에서 반짝일 칸과 그 빛깔 */
  frameInk() { if (!this.live() || this.sc.opening) return null; const m = new Map(), on = !!this.r.open; for (const p of this.now()) m.set(p.uid, on && p.react ? FAM_INK[p.react.fam] : EL_INK[p.els[0]] ?? 0xffffff); return m; }
  /** 왼쪽 위 창과 같은 차례(컴퓨터는 Q W E R T Y로도 고름) */
  order() { return (this.sc.roleActs?.frame.order ?? []).map((id) => this.s.field.find((x) => x.uid === id)).filter(Boolean); }

  // ---------- 누르기 ----------
  /** 지금 누를 수 있는가(열려 있거나 기운이 참) */
  live() { return !!this.r && !this.sc.live && !this.sc.modalOpen && !this.r.open?.auto && (relayReady(this.s) || !!relayOpen(this.s)); }
  tap(uid) {
    if (!this.live()) return false; const res = tapRelay(this.s, this.sc.D, uid); if (!res.ok) return false;
    const v = this.u(uid); this.lastAt = this.sc.time.now; this.actor = uid; this.sayPress(v, res); return true;
  }
  /** 아래 단추: 추천하는 친구 */
  press() { if (!this.live()) { if (this.r && !this.r.open) this.sc.hintOnce?.('relayWait', '💡 동그라미가 다 차면 이어칠 수 있어요. 좋은 때에 돌격하면 더 빨리 차요'); return; } const p = relayAdvice(this.s, this.sc.D, !!this.s.knowWeak); if (p) this.tap(p.uid); }
  /** 화면 아무 데나 누름: 가까운 친구(몸이나 머리 위 표)를 찾음. 먹었으면 true */
  touch(px, py) {
    if (!this.live() || py > 604) return false; const sc = this.sc; let best = null, bd = 1e9;
    for (const p of this.now()) { const v = this.u(p.uid); if (!ok(v)) continue; const h = Math.abs(sc.headY?.(v) ?? 80) * (v.c.scaleY || 1), b = this.badges.find((q) => q.uid === p.uid && q.on), dx = Math.abs(px - v.c.x), dy = py < v.c.y - h ? v.c.y - h - py : py > v.c.y + 46 ? py - v.c.y - 46 : 0, d = Math.min(Math.hypot(dx, dy * 1.2), b ? Math.hypot(px - b.x, py - b.y) * 0.9 : 1e9); if (d < bd) { bd = d; best = p.uid; } }
    if (!this.r.open && !this.teach && best != null && bd < 62 && sc.roleActs.wants(best)) return false;          // 번쩍이는 친구 거들기가 먼저
    if (best == null || bd > (this.r.open ? 92 : 62)) { if (this.r.open || relayReady(this.s)) return this.aim(px, py); return false; }
    return this.tap(best);
  }
  /** 적을 누르면 이번 이어치기는 그 적에게 */
  aim(px, py) {
    let best = null, bd = 74; for (const [eid, v] of this.sc.eViews) { if (!ok(v)) continue; const d = Math.hypot(px - v.c.x, (py - v.c.y + 24) * 0.8); if (d < bd) { bd = d; best = eid; } }
    if (best == null || !relayAim(this.s, best)) return false; const v = this.e(best); sfx('click'); v.kick = { t: 0, dur: 0.2, px: 0, hop: 6 }; this.aimAt = this.sc.time.now; return true;
  }
  now() { const s = this.s, key = s.time + '|' + (s.relay?.open?.n ?? 0); if (this.pickKey !== key) { this.pickKey = key; this.picks = relayChoices(s, this.sc.D); } return this.picks ?? []; }
  sayPress(v, res) {
    const n = res.n, sc = this.sc; pluck(NOTE[Math.min(6, n - 1)], res.just ? 0.26 : 0.19, res.just); vibe(res.just ? [16, 12, 26] : 14); if (!ok(v)) return;
    v.kick ??= { t: 0, dur: 0.18, px: 0, hop: 10 }; sc.roleActs.shot('burst', [v.c.x, v.c.y - 30], { s: res.just ? 0.9 : 0.6, d: UP - 2 }); if (res.just) { sc.fx.burst?.('star', v.c.x, v.c.y - 60, 9, 0xffe58a); this.pop('딱!', v.c.x, v.c.y + (sc.headY?.(v) ?? -80) * (v.c.scaleY || 1) - 46, '#ffe14d', this.ph ? 44 : 36); }
  }
  pop(text, x, y, color, size) {
    const sc = this.sc, t = sc.add.text(clamp(x, 70, 1210), Math.max(132, y), text, titleStyle(size, color, { stroke: '#160c22', strokeThickness: 9 })).setOrigin(0.5).setDepth(UP + 6).setScale(1.7).setAngle(-7);
    sc.tweens.add({ targets: t, scale: 1, duration: 120, ease: 'Back.out' }); sc.tweens.add({ targets: t, y: t.y - 22, alpha: 0, delay: 460, duration: 240, onComplete: () => t.destroy() });
  }

  // ---------- 시계 ----------
  /** 손으로 잇는 동안의 전투 시계(초). null이면 보통대로 */
  clock(real) {
    const o = this.r?.open; if (this.teach && this.ready_ && !o) return 0;          // 처음 한 번은 누를 때까지 기다려 줌
    if (!o || o.auto) return null; const R = relayCfg(this.sc.D), d = real * R.wait / R.waitReal; if (this.teach && this.now().length) o.until += d; return d;
  }
  /** 이어 치러 뛰어나간 친구는 훨씬 재빠르게(누르고 0.4초쯤이면 닿게) */
  quick(v) { return (v.hlRelay ?? 0) > this.sc.time.now && v.uid != null && !this.auto; }
  /** 지금 멈칫하는 그림들(이어 치는 친구와 노리는 적만 제 빠르기) */
  dull(v) { const o = this.r?.open; return !!o && !o.auto && v.uid !== this.actor && v.eRef?.eid !== o.eid && !(v.hlRelay > this.sc.time.now); }

  // ---------- 사건 ----------
  on(ev) {
    const sc = this.sc;
    if (ev.type === 'relayReady') { this.ready_ = true; this.readyAt = sc.time.now; pluck(392, 0.12); if (!this.teach) sc.hintOnce?.('relay', '💡 친구들이 빛나면 이어치기! 빛나는 친구를 차례로 눌러요'); }
    else if (ev.type === 'relayOpen') { this.ready_ = false; this.links = []; this.auto = ev.auto; if (!ev.auto) { sfx('gust', -8); sc.cinemaPals?.(); } }
    else if (ev.type === 'relay') {
      this.links.push({ els: ev.els, key: ev.key, fam: ev.fam, just: ev.just }); const v = this.u(ev.uid); if (v) v.hlRelay = sc.time.now + 1500; const t = this.e(ev.eid); if (t) t.hlRelay = sc.time.now + 1700;
      const job = { ev, at: sc.time.now + (ev.auto ? 1100 : 820) }; this.wait.set(ev.seq + '|' + ev.n, job); if (ev.first && sc.save && !sc.prologue) { sc.save.reactSeen = [...new Set([...(sc.save.reactSeen ?? []), ev.key])]; this.cards.push({ kind: 'first', ev, until: 0 }); }
      if (ev.taste && !ev.auto && sc.save && !sc.prologue) { const id = this.s.enemies.find((e) => e.eid === ev.at)?.id ?? this.e(ev.at)?.eRef?.id, k = id + ':' + ev.fam; if (id && !(sc.save.tastes ?? {})[k]) { (sc.save.tastes ??= {})[k] = ev.taste; this.cards.unshift({ kind: 'taste', ev, id, until: 0 }); } }
    } else if (ev.type === 'relayEnd') { if (!ev.auto) this.done = { ev, at: sc.time.now + 520 }; if (!ev.auto && ev.n >= 2 && this.teach) { sc.save.relayTaught = true; sc.keepSave?.(); } }
  }
  /** 그 친구의 한 방이 닿은 순간(GauntletScene.unitActNow) */
  landed(seq) { for (const [k, j] of this.wait) if (j.ev.seq === seq && !j.go) { j.go = true; this.wait.delete(k); this.show(j.ev); } }
  show(ev) {
    this.shownAt = this.sc.time.now; const sc = this.sc, A = sc.roleActs, t = this.e(ev.at ?? ev.eid), at = t?.c?.scene ? [t.c.x, t.c.y] : null; if (!at) return; const auto = ev.auto, k = (auto ? 0.62 : 0.86 + 0.09 * Math.min(4, ev.n)) * (ev.just ? 1.12 : 1);
    const splash = (el, wait, x, y, s) => { const air = ['wind', 'moon', 'light'].includes(el); A.shot('e_' + el, [x, y + (air ? -22 : FOOT + 4)], { s, wait, d: UP - 4 }); };
    if (!ev.key) { splash(ev.els[0], 0, at[0], at[1], k * 0.8); if (!auto) sfx(EL_SFX[ev.els[0]], -5); return; }          // 첫 친구: 자국만 남김
    const ink = FAM_INK[ev.fam], hold = 90; splash(ev.a, 0, at[0], at[1], k * 0.95); if (ev.b !== ev.a) splash(ev.b, 60, at[0], at[1], k); sfx(EL_SFX[ev.b], auto ? -9 : -3);
    sc.time.delayedCall(hold, () => {
      if (!sc.sys.isActive()) return; const x = t.c?.scene ? t.c.x : at[0], y = t.c?.scene ? t.c.y : at[1]; sfx(FAM_SFX[ev.fam], auto ? -8 : 1); this[ev.fam === 'break' ? 'crack' : ev.fam](ev, t, x, y, k, A);
      if (!auto) { sc.cameras.main.shake(130 + ev.n * 34, 0.0035 + ev.n * 0.0013); if (ev.n >= 3) this.glowAt = { t0: sc.time.now, ink }; vibe([22, 16, 20 + ev.n * 10]); sc.hitStop?.(0.05 + 0.012 * ev.n, true); }
      for (const h of ev.hits ?? []) { const q = this.e(h.eid); if (!ok(q)) continue; sc.hitReact(q, ev.fam === 'burst' && !auto, ev.fam !== 'heal' && !auto); if (!q.dash) q.kick = { t: 0, dur: 0.34, px: ev.fam === 'push' ? 46 : ev.fam === 'burst' ? 30 : 12, hop: ev.fam === 'burst' ? 30 : 14 }; if (h.dmg > 0) this.num(q, h.dmg, ink, auto); }
      ev.heals?.forEach((h, i) => { const q = this.u(h.uid); if (!ok(q)) return; q.healFlash = sc.time.now + 420 + i * 30; if (h.amt > 0) sc.time.delayedCall(120 + i * 50, () => ok(q) && this.num(q, h.amt, 0x7dee7a, auto, '+')); });
      this.name(ev, auto, x, y);
    });
  }
  num(v, n, ink, small, pre = '') { const sc = this.sc, t = sc.add.text(v.c.x + (Math.random() - 0.5) * 24, v.c.y - 74, pre + n.toLocaleString(), titleStyle(small ? 24 : this.ph ? 40 : 34, css(ink), { stroke: '#160c22', strokeThickness: small ? 6 : 8 })).setOrigin(0.5).setDepth(UP + 4).setScale(1.5); sc.tweens.add({ targets: t, scale: 1, duration: 110 }); sc.tweens.add({ targets: t, y: t.y - 40, alpha: 0, delay: small ? 300 : 460, duration: 320, onComplete: () => t.destroy() }); }
  // 갈래마다 다른 큰 그림
  burst(ev, t, x, y, k, A) { A.shot('x_burst', [x, y + 6], { s: 1.12 * k, d: UP }); A.shot('shock', [x, y + FOOT], { s: 1.15 * k, d: 41 }); for (const h of ev.hits.slice(1)) { const q = this.e(h.eid); if (ok(q)) A.shot('x_burst', [q.c.x, q.c.y + 4], { s: 0.6 * k, d: UP - 1, wait: 70 }); } }
  spread(ev, t, x, y, k, A) { A.shot('x_spread', [x, y + FOOT], { s: 1.2 * k, d: 42 }); this.webs = { from: [x, y - 14], to: ev.hits.map((h) => this.e(h.eid)).filter((q) => ok(q) && q !== t), t0: this.sc.time.now, a: EL_INK[ev.a], b: FAM_INK.spread }; ev.hits.slice(1).forEach((h, i) => { const q = this.e(h.eid); if (!ok(q)) return; const el = i % 2 ? ev.a : ev.b, air = ['wind', 'moon', 'light'].includes(el); A.shot('e_' + el, [q.c.x, q.c.y + (air ? -22 : FOOT + 4)], { s: 0.66 * k, d: UP - 3, wait: 60 + i * 45 }); A.shot('x_spread', [q.c.x, q.c.y + FOOT], { s: 0.6 * k, d: 42, wait: 90 + i * 45 }); }); }
  stun(ev, t, x, y, k, A) { A.shot('x_stun', [x, y - 18], { s: 1.05 * k, d: UP }); for (const v of this.sc.eViews.values()) if (ok(v) && (v.eRef?.stunLeft ?? 0) > 0.3) v.dizzyFrom ??= this.sc.time.now; }
  crack(ev, t, x, y, k, A) { A.shot('x_break', [x, y - 20], { s: 1.08 * k, d: UP }); if (t) t.crackAt = this.sc.time.now; }
  heal(ev, t, x, y, k, A) { const us = [...this.sc.uViews.values()].filter(ok); if (!us.length) return; const cx = us.reduce((a, v) => a + v.c.x, 0) / us.length, cy = us.reduce((a, v) => a + v.c.y, 0) / us.length; A.shot('bloom', [cx, cy + FOOT], { s: 1.7 * k, d: 41 }); us.forEach((v, i) => A.shot('lift', v, { s: 1.02, wait: 60 + i * 45, d: UP - 2 })); }
  push(ev, t, x, y, k, A) { const es = [...this.sc.eViews.values()].filter(ok), cx = es.length ? es.reduce((a, v) => a + v.c.x, 0) / es.length : x; A.shot('x_push', [cx - 40, y - 24], { s: 1.55 * k, d: UP }); A.shot('x_push', [cx + 30, y + 24], { s: 1.1 * k, d: UP - 1, wait: 80 }); for (const v of es) if (!v.dash) v.kick = { t: 0, dur: 0.42, px: 48, hop: 12 }; for (const v of this.sc.uViews.values()) if (ok(v)) A.shot('gust', [v.c.x - 30, v.c.y], { s: 0.7, d: UP - 3, a: 0.8 }); }
  same(ev, t, x, y, k, A) { A.shot('x_same', [x, y - 18], { s: 1.1 * k, d: UP }); const v = this.u(ev.uid); if (ok(v)) { A.shot('x_same', [v.c.x, v.c.y - 18], { s: 0.9, d: UP }); this.sc.fx.burst?.('star', v.c.x, v.c.y - 50, 8, 0xffe58a); } }
  /** 반응 이름: 손으로 이은 것은 위 가운데에 크게, 저절로 이은 것은 적 머리 위에 작게 */
  name(ev, auto, x, y) {
    if (auto) { this.pop(ev.name, x, y - 120, css(FAM_INK[ev.fam]), this.ph ? 28 : 22); return; }
    const sc = this.sc, fam = sc.D.reactions.fams[ev.fam], b = this.big; this.word(ev.name + (ev.taste > 0 ? '!!' : '!'), EL_INK[ev.a], EL_INK[ev.b]); b.setVisible(true).setAlpha(1); this.bigAt = sc.time.now; this.bigUntil = sc.time.now + 1050;
    this.sub.setText(ev.taste > 0 ? '약점을 찔렀어요!' : ev.taste < 0 ? '잘 버텨요…' : fam.do).setColor(ev.taste > 0 ? '#ffe14d' : ev.taste < 0 ? '#b9b2cc' : '#fff3d0').setVisible(true).setAlpha(1);
  }

  /** 다른 글이 비켜 갈 자리(battleMessages.reserveHud) */
  rects() {
    const L = []; for (const b of this.badges) if (b.on) L.push([b.x, b.y + 8, this.r?.open ? Math.max(70, b.text.width + 20) : 56, this.r?.open ? 96 : 58, !this.r?.open]); const top = this.ph ? 150 : 132;
    if (this.r?.open && !this.r.open.auto) L.push([this.ph ? 752 : 790, top, 330, 52]); if ((this.bigUntil ?? 0) > this.sc.time.now) L.push([640, this.ph ? 226 : 202, 620, 110]); if (this.cards[0]?.until) L.push([640, this.cards[0].y, this.ph ? 770 : 650, this.ph ? 126 : 104]); return L;
  }
  /** 보스 체력 위 '약점 반응' 칸: 모르면 ?, 알아내면 갈래 그림. 여럿이면(파괴의 왕) 지금 통하는 칸이 밝음. BattleMotion.drawBoss가 이름 옆 자리를 줌 */
  taste(boss, x = 0, y = 0, big = false) {
    let T = this.tasteUi; if (!boss || !this.r) { if (T?.on) { T.on = false; T.g.setVisible(false); T.t.setVisible(false); for (const q of T.slots) { q.i.setVisible(false); q.q.setVisible(false); } } return; }
    const sc = this.sc, K = bossKnown(sc.D, boss.id, sc.save?.tastes ?? {}); if (!K) return this.taste(null); if (!T) { T = this.tasteUi = { g: sc.add.graphics().setDepth(1652), t: sc.add.text(0, 0, '약점 반응', style(17, '#ffe14d', { stroke: '#140c22', strokeThickness: 5 })).setOrigin(0, 0.5).setDepth(1653), slots: [0, 1, 2].map(() => ({ i: sc.add.image(0, 0, '__DEFAULT').setDepth(1654).setVisible(false), q: sc.add.text(0, 0, '?', style(19, '#d8c8ff', { stroke: '#140c22', strokeThickness: 4 })).setOrigin(0.5).setDepth(1654).setVisible(false) })) }; }
    const now = tasteWeak(sc.D, boss), r = big ? 17 : 14, sig = `${boss.id}|${K.weak.map((w) => (w.seen ? 1 : 0)).join('')}|${now}|${Math.round(x)}|${Math.round(y)}|${big}`; if (!T.on) { T.on = true; T.g.setVisible(true); T.t.setVisible(true); T.sig = ''; } if (T.sig === sig) return; const gained = T.sig && T.id === boss.id && T.seen < K.weak.filter((w) => w.seen).length; T.sig = sig; T.id = boss.id; T.seen = K.weak.filter((w) => w.seen).length;
    T.t.setFontSize(big ? 23 : 17).setPosition(x, y); T.g.clear(); let X = x + T.t.width + r + 8;
    T.slots.forEach((s, k) => { const w = K.weak[k]; if (!w) { s.i.setVisible(false); s.q.setVisible(false); return; } const on = K.weak.length === 1 || w.fam === now, cell = w.seen ? fxCell(sc.textures, 'i_' + w.fam, 0) : null; T.g.fillStyle(0x140c22, 0.95).fillCircle(X, y, r + 3).fillStyle(w.seen ? FAM_INK[w.fam] : 0x6a5a86, on ? 1 : 0.5).fillCircle(X, y, r).fillStyle(0x1f1433, 1).fillCircle(X, y, r - 3); s.q.setVisible(!cell).setPosition(X, y); if (cell) { s.i.setTexture(cell.key, cell.id).setVisible(true).setPosition(X, y).setAlpha(on ? 1 : 0.5); s.i.setScale((r * 2 - 4) / Math.max(s.i.frame.realWidth, s.i.frame.realHeight)); if (gained) sc.tweens.add({ targets: s.i, scale: { from: s.i.scale * 3, to: s.i.scale }, duration: 320, ease: 'Back.out' }); } else s.i.setVisible(false); X += r * 2 + 10; });
  }
  // ---------- 매 장면 ----------
  update(dt) {
    const sc = this.sc, s = this.s, r = this.r, now = sc.time.now, G = this.ink.clear(), L = this.low.clear(), H = this.bar.clear(); this.btnG.clear();
    { const g = this.glowAt, q = g ? (now - g.t0) / 170 : 1; if (g && q < 1) this.glow.setFillStyle(g.ink, 1).setVisible(true).setAlpha(0.26 * (1 - q)); else if (g) { this.glowAt = null; this.glow.setVisible(false); } }
    for (const [k, j] of this.wait) if (now >= j.at) { this.wait.delete(k); this.show(j.ev); }
    const o = r?.open ?? null, mine = !!o && !o.auto, show = !!r && !sc.live && !sc.opening && !s.charging, ready = show && relayReady(s); this.zone.input.enabled = show;
    this.dark += ((mine ? 0.56 : 0) - this.dark) * Math.min(1, dt * 11); this.shade.setVisible(this.dark > 0.01).setAlpha(this.dark);
    this.teaching(show && this.teach && (ready || mine), mine);
    if (!show) { for (const b of this.badges) this.hide(b); for (const q of this.orbs) q.setVisible(false); this.btnT.setVisible(false); this.fade(now); this.drawCards(now, H); return; }
    const t = now / 1000, picks = mine || ready ? this.now() : [], advice = (mine || ready) && this.hinting() ? this.tip() : null, ring = mine ? ringOf(s, sc.D) : 0, until = now + 70;
    if (mine) { const a = this.e(o.eid); if (ok(a)) { a.hlUntil = Math.max(a.hlUntil ?? 0, until); } for (const id of o.uids) { const v = this.u(id); if (ok(v) && (v.hlRelay ?? 0) > now) v.hlUntil = Math.max(v.hlUntil ?? 0, until); } }
    // 노리는 적: 붉은 조준 고리와 남은 자국(속성 구슬)
    if (mine || ready) { const a = aimOf(s), v = a && this.e(a.eid); if (ok(v)) { const R = 50 * (v.c.scaleX || 1) * (a.boss ? 1.6 : 1), q = 0.5 + 0.5 * Math.sin(t * 6); (mine ? G : L).lineStyle(5, 0x1a0c1c, 0.8).strokeEllipse(v.c.x, v.c.y + FOOT, R * 2 + 8, R * 0.66 + 4).lineStyle(3, 0xff5a4a, 0.55 + 0.45 * q).strokeEllipse(v.c.x, v.c.y + FOOT, R * 2, R * 0.66); if (mine) this.marks(o.els, v, t); } }
    let i = 0; const used = [];
    for (const p of picks) {
      const v = this.u(p.uid); if (!ok(v)) continue; if (mine) v.hlUntil = Math.max(v.hlUntil ?? 0, until); const col = EL_INK[p.els[0]] ?? 0xffffff, c2 = EL_INK[p.els[1] ?? p.els[0]] ?? col, w = 46 * (v.c.scaleX || 1), pulse = 0.5 + 0.5 * Math.sin(t * 5 + p.uid);
      const F = mine ? G : L; F.fillStyle(col, 0.16 + 0.12 * pulse).fillEllipse(v.c.x, v.c.y + FOOT, w * 2.2, w * 0.74).lineStyle(4, col, 0.7 + 0.3 * pulse).strokeEllipse(v.c.x, v.c.y + FOOT, w * 2.2, w * 0.74).lineStyle(2, c2, 0.9).strokeEllipse(v.c.x, v.c.y + FOOT, w * 1.86, w * 0.6);
      this.badge(i++, p, v, G, ring, t, mine, advice?.uid === p.uid, used);
    }
    for (; i < this.badges.length; i++) this.hide(this.badges[i]);
    this.webbing(now); this.dizzy(now); this.button(r, ready, mine, t); this.chain(o, now, H); this.fade(now); this.drawCards(now, H);
    if (this.done && !this.wait.size && now >= Math.max(this.done.at, (this.shownAt ?? 0) + 620)) { const e = this.done.ev; this.done = null; if (e.n >= 2) this.summary(e); }
  }
  /** 처음 한 번: 싸움을 멈추고 한 줄씩 알려 줌(건너뛰려면 그냥 누르면 됨) */
  teaching(on, mine) {
    const text = !on ? '' : !mine ? '빛나는 친구를 눌러 봐요!' : this.links.length < 2 ? '머리 위에 뜬 반응을 보고 다음 친구를 눌러요' : '고리가 구슬에 겹칠 때 누르면 딱! 더 세져요', T = this.how, G = this.howG.clear(); if (T.visible !== !!text) T.setVisible(!!text); if (!text) return;
    if (T.text !== text) { T.setText(text); this.howAt = this.sc.time.now; } const y = this.ph ? 566 : 574, k = clamp((this.sc.time.now - this.howAt) / 140), w = Math.max(600, T.width + 64), h = this.ph ? 60 : 52; T.setPosition(640, y).setScale(0.8 + 0.2 * k); G.fillStyle(0x140c22, 0.96).fillRoundedRect(640 - w / 2, y - h / 2, w, h, 16).lineStyle(3, 0xffd84d, 0.95).strokeRoundedRect(640 - w / 2, y - h / 2, w, h, 16);
  }
  /** 처음 몇 번은 추천하는 친구에 손가락을 붙여 줌 */
  hinting() { return this.teach || (this.sc.save?.relays ?? 0) < 12 || !!this.sc.save?.relayHelp; }
  tip() { const k = this.pickKey + '|tip'; if (this.tipKey !== k) { this.tipKey = k; this.tip_ = relayAdvice(this.s, this.sc.D, !!this.s.knowWeak); } return this.tip_; }
  hide(b) { if (!b.on) return; b.on = false; b.uid = null; for (const q of [b.icon, b.icon2, b.text, b.star, b.hand]) q?.setVisible(false); }
  /** 머리 위 표: 첫 친구를 고를 때는 속성 구슬, 이어질 때는 터질 반응의 갈래와 이름. 고리가 좁혀져 겹치는 순간이 딱! */
  badge(i, p, v, G, ring, t, mine, best, used) {
    const sc = this.sc, ph = this.ph; let b = this.badges[i]; if (!b) { b = this.badges[i] = { on: false }; b.text = sc.add.text(0, 0, '', style(ph ? 27 : 21, '#ffffff', { stroke: '#140c22', strokeThickness: 6 })).setOrigin(0.5).setDepth(UP + 3); b.icon = sc.add.image(0, 0, '__DEFAULT').setDepth(UP + 3); b.icon2 = sc.add.image(0, 0, '__DEFAULT').setDepth(UP + 3); b.hand = sc.add.image(0, 0, '__DEFAULT').setDepth(UP + 5).setVisible(false); }
    const R = mine ? (ph ? 33 : 28) : ph ? 25 : 21, head = v.c.y + (sc.headY?.(v) ?? -80) * (v.c.scaleY || 1), left = v.c.x < 350 ? 246 : 150; let x = clamp(v.c.x, 60, 1220), y = Math.max(left, head - (mine ? R + 30 : R + 8 + 4 * Math.sin(t * 4 + p.uid)));
    const half = mine ? Math.max(R + 6, (b.text.width || 0) / 2 + 4) : R + 4, tall = mine ? R * 2 + 34 : R * 2 + 6; for (let n = 0; n < 6; n++) { const q = used.find((z) => Math.abs(z.x - x) < z.half + half && Math.abs(z.y - y) < (z.tall + tall) / 2); if (!q) break; if (n % 2) y = Math.max(left, q.y - (q.tall + tall) / 2 - 2); else x += (x >= q.x ? 1 : -1) * (q.half + half - Math.abs(q.x - x) + 2); } used.push({ x, y, half, tall });
    const fresh = !b.on || b.uid !== p.uid; if (fresh) { b.x = x; b.y = y; b.born = sc.time.now; b.key = null; } b.on = true; b.uid = p.uid; b.x += (x - b.x) * 0.35; b.y += (y - b.y) * 0.35; const grow = clamp((sc.time.now - b.born) / 130), k = 0.6 + 0.4 * grow, X = b.x, Y = b.y, col = mine && p.react ? FAM_INK[p.react.fam] : EL_INK[p.els[0]] ?? 0xffffff;
    G.fillStyle(0x140c22, 0.94).fillCircle(X, Y, (R + 3) * k).fillStyle(col, 1).fillCircle(X, Y, R * k).fillStyle(0x241536, 1).fillCircle(X, Y, (R - 4) * k); if (!mine && p.els[1]) G.fillStyle(EL_INK[p.els[1]], 1).slice(X, Y, R * k, -Math.PI / 2, Math.PI / 2, false).fillPath().fillStyle(0x241536, 1).fillCircle(X, Y, (R - 4) * k);
    if (mine) {          // 딱! 고리: 바깥에서 좁혀 와 구슬 테두리에 겹침
      const near = ring > 0.82 || ring < 0.18, q = (1 - ring) ** 0.9; G.lineStyle(ph ? 7 : 6, 0x140c22, 0.7).strokeCircle(X, Y, R + R * 1.35 * q).lineStyle(ph ? 4.5 : 3.5, near ? 0xffffff : col, near ? 1 : 0.85).strokeCircle(X, Y, R + R * 1.35 * q); if (near) G.lineStyle(4, 0xffe14d, 1).strokeCircle(X, Y, R + 3);
    }
    const id = mine ? p.react?.id + '|' + p.react?.fam : p.els.join(); if (b.key !== id) {
      b.key = id; if (mine) { const c = fxCell(sc.textures, 'i_' + p.react.fam, 0); if (c) b.icon.setTexture(c.key, c.id).setOrigin(0.5); b.icon2.setVisible(false); b.two = false; b.text.setText(p.react.name).setColor(css(FAM_INK[p.react.fam])); b.iconK = ph ? 1.7 : 1.45; }
      else { b.icon = this.el(b.icon, p.els[0], ph ? 34 : 28); b.two = !!p.els[1]; if (b.two) b.icon2 = this.el(b.icon2, p.els[1], ph ? 24 : 20); b.iconK = null; }
    }
    b.icon.setVisible(true).setPosition(b.two ? X - R * 0.36 : X, Y); if (b.iconK) b.icon.setScale(b.iconK * k); if (b.two) b.icon2.setVisible(true).setPosition(X + R * 0.4, Y + 2); else b.icon2.setVisible(false);
    const tx = clamp(X, half + 6, 1274 - half), ty = Y + R + (ph ? 15 : 12); if (mine) { const w = b.text.width + 16, h = ph ? 34 : 27; G.fillStyle(0x140c22, 0.92).fillRoundedRect(tx - w / 2, ty - h / 2, w, h, 8).lineStyle(2, col, 0.9).strokeRoundedRect(tx - w / 2, ty - h / 2, w, h, 8); } b.text.setVisible(mine).setPosition(tx, ty); if (best) { const c = fxCell(sc.textures, 'hand', t); if (c) b.hand.setVisible(true).setTexture(c.key, c.id).setOrigin(c.ox, c.oy).setScale(ph ? 1.15 : 1)  .setPosition(X + R * 0.8, Y - R * 0.15); } else b.hand.setVisible(false);
  }
  /** 속성 아이콘 한 장으로 바꿈 */
  el(im, el, size) { const q = dotIcon(this.sc, EL_ICON[el], 0, 0, size); if (!q) return im; const d = im.depth; im.destroy(); return q.setDepth(d); }
  marks(els, v, t) { els.forEach((el, i) => { const a = t * 3 + i * Math.PI, x = v.c.x + Math.cos(a) * 34, y = v.c.y - 26 + Math.sin(a) * 12; this.ink.fillStyle(0x140c22, 0.9).fillCircle(x, y, 13).fillStyle(EL_INK[el], 1).fillCircle(x, y, 10).fillStyle(0xffffff, 0.8).fillCircle(x - 3, y - 4, 3); }); }
  /** 번짐: 노린 적에게서 다른 적들로 갈라져 나가는 줄기 */
  webbing(now) { const w = this.webs; if (!w) return; const q = (now - w.t0) / 300; if (q >= 1) { this.webs = null; return; } const G = this.ink; for (const v of w.to) { if (!ok(v)) continue; const x1 = v.c.x, y1 = v.c.y - 14; for (const [c, th] of [[0x3a0c26, 13], [w.b, 8], [0xffffff, 3]]) { G.lineStyle(th * (1 - q * 0.8), c, 1 - q * 0.5).beginPath().moveTo(w.from[0], w.from[1]); for (let i = 1; i <= 6; i++) { const u = i / 6, j = i < 6 ? 15 * Math.sin(i * 7.3 + Math.floor(now / 45) * 2.1 + x1) : 0; G.lineTo(w.from[0] + (x1 - w.from[0]) * u + j * 0.4, w.from[1] + (y1 - w.from[1]) * u + j - 26 * Math.sin(Math.PI * u)); } G.strokePath(); } } }
  dizzy(now) { for (const v of this.sc.eViews.values()) { if (!v.dizzyFrom) continue; if (!ok(v) || !((v.eRef?.stunLeft ?? 0) > 0)) { v.dizzyFrom = null; continue; } this.sc.roleActs.put('x_dizzy', now / 1000, v.c.x, v.c.y + (v.eRef.boss ? -150 : -84), { s: v.eRef.boss ? 1.3 : 0.9, d: UP - 1 }); } }
  /** 아래 단추: 기운이 차는 동그라미. 다 차면 두근거리고, 이어지는 동안은 다음 추천 친구의 반응을 보여 줌 */
  button(r, ready, mine, t) {
    const G = this.btnG, x = this.btnX, y = this.ph ? 650 : 654, hot = ready || mine, R = (this.ph ? 38 : 33) * (hot ? 1 + 0.05 * Math.sin(t * 8) : 1), v = r.open ? 1 : r.v; this.btnT.setVisible(true).setText(hot ? (mine ? '톡!' : '이어치기!') : '이어치기').setColor(hot ? '#ffe14d' : '#cfc4e4').setScale(hot && !mine ? 1.12 : 1);
    if (hot) G.fillStyle(0xffd84d, 0.22 + 0.14 * Math.sin(t * 8)).fillCircle(x, y, R + 10); G.fillStyle(0x140c22, 0.96).fillCircle(x, y, R + 5).fillStyle(hot ? 0x5a2a72 : 0x2c2140, 1).fillCircle(x, y, R);
    G.lineStyle(8, 0x3d2f55, 1).strokeCircle(x, y, R - 3); if (v > 0) { G.lineStyle(8, hot ? 0xffe14d : 0xc07aff, 1).beginPath().arc(x, y, R - 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(0.9999, v)).strokePath(); }
    // 고리 셋이 이어진 표
    for (const [c, w] of [[0x140c22, 9], [hot ? 0xfff3c0 : 0x9a8cc0, 5]]) { G.lineStyle(w, c, 1).strokeCircle(x - 11, y + 5, 7.5).strokeCircle(x + 11, y + 5, 7.5).strokeCircle(x, y - 7, 7.5); }
    if (this.wasHot !== ready) { this.wasHot = ready; if (ready) this.sc.fx.ring?.(x, y, 'gold', 1.4, 420); }
  }
  /** 위 가운데: 지금까지 이은 구슬들. 셋이 바탕이고, 딱!을 맞히면 자리가 하나씩 더 생김 */
  chain(o, now, H) {
    const on = !!o && !o.auto, R = relayCfg(this.sc.D), n = on ? this.links.length : 0, room = on ? Math.max(R.links, Math.min(R.max, n + (this.links[n - 1]?.just && n >= R.links ? 1 : 0))) : 0, gap = this.ph ? 58 : 50, y = this.ph ? 150 : 132, x0 = (this.ph ? 752 : 790) - (room - 1) * gap / 2, q = this.ph ? 21 : 17;
    for (let i = 0; i < room; i++) {
      const x = x0 + i * gap, l = this.links[i]; if (i) H.lineStyle(10, 0x140c22, 0.9).lineBetween(x - gap + q, y, x - q, y).lineStyle(5, l ? FAM_INK[l.fam] ?? 0xffd84d : 0x4a3d62, 1).lineBetween(x - gap + q, y, x - q, y);
      H.fillStyle(0x140c22, 0.95).fillCircle(x, y, q + 4).fillStyle(l ? EL_INK[l.els[0]] : 0x3a2f50, 1).fillCircle(x, y, q); if (l) { H.fillStyle(0xffffff, 0.75).fillCircle(x - q * 0.3, y - q * 0.35, q * 0.24); if (l.just) H.lineStyle(4, 0xffe14d, 1).strokeCircle(x, y, q + 5); } else if (i === n) H.lineStyle(3, 0xffffff, 0.5 + 0.5 * Math.sin(now / 90)).strokeCircle(x, y, q);
      let im = this.orbs[i]; if (l && (!im || im.el !== l.els[0])) { im?.destroy(); im = this.orbs[i] = dotIcon(this.sc, EL_ICON[l.els[0]], 0, 0, this.ph ? 28 : 22)?.setDepth(HUD + 1); if (im) im.el = l.els[0]; } im?.setVisible(!!l).setPosition(x, y);
    }
    for (let i = room; i < this.orbs.length; i++) this.orbs[i]?.setVisible(false);
  }
  fade(now) {
    const left = (this.bigUntil ?? 0) - now, b = this.big, on = left > 0; if (b.visible !== on) { b.setVisible(on); this.sub.setVisible(on); } if (!on) return; const a = (now - this.bigAt) / 130, y = this.ph ? 214 : 190, k = (this.bigK ?? 1) * (a < 1 ? 1.7 - 0.7 * clamp(a) : 1);
    b.setPosition(640, y).setScale(k).setAlpha(clamp(left / 180)); this.sub.setPosition(640, y + (this.ph ? 48 : 42)).setAlpha(clamp(left / 180) * clamp((a - 0.6) * 3));
  }
  summary(e) {
    const sc = this.sc, word = e.n >= 6 ? '모두 이음!!' : e.n >= 5 ? `${e.n}이음! 대단해요` : `${e.n}이음!`; if (sc.save) sc.save.relays = (sc.save.relays ?? 0) + 1; this.word(word, e.n >= 5 ? 0xff9ae0 : e.n >= 4 ? 0xffe14d : 0xdfe6ff, e.n >= 5 ? 0xffe14d : null, 0.84); this.bigAt = sc.time.now; this.bigUntil = sc.time.now + (e.n >= 4 ? 1200 : 760);
    this.sub.setText(`피해 ${e.dmg.toLocaleString()}` + (e.just ? ` · 딱! ${e.just}번` : '')).setColor('#fff3d0'); this.big.setVisible(true); this.sub.setVisible(true); if (e.n >= 4) { [0, 2, 4, 5].slice(0, e.n - 1).forEach((i, k) => sc.time.delayedCall(k * 70, () => pluck(NOTE[i] * 2, 0.12, true))); sc.fx.burst?.('star', 640, 190, 14, 0xffe58a); sfx('crown', -4); }
  }
  // ---------- 알아낸 것 카드 ----------
  drawCards(now, H) {
    const c = this.cards[0], sc = this.sc; if (!c) return; const ban = (sc.fx?._banner ?? []).some((o) => o?.active && o.alpha > 0.05), busy = ban || this.r?.open || this.wait.size || (this.bigUntil ?? 0) > now || sc.stageFx?.busy || sc.state?.bossWarn; if (ban && c.until) { c.at = now; c.until = Math.max(c.until, now + 900); for (const o of c.objs) o.setAlpha(0); return; } if (!c.until) { if (busy) return; this.makeCard(c, now); }
    const left = c.until - now, a = clamp((now - c.at) / 160) * clamp(left / 220); if (left <= 0 || this.r?.open && !this.r.open.auto) { for (const o of c.objs) o.destroy(); this.cards.shift(); return; }
    const y = c.y + (1 - clamp((now - c.at) / 160)) * -26; for (const o of c.objs) o.setAlpha(a).setY(y + o.dy); void H;
  }
  makeCard(c, now) {
    const sc = this.sc, ph = this.ph, D = sc.D, first = c.kind === 'first', r = first ? (c.ev.fam === 'same' ? D.reactions.same : D.reactions.list[c.ev.key]) : null, B = first ? null : D.reactions.bosses[c.id], fam = D.reactions.fams[c.ev.fam], w = ph ? 760 : 640, h = ph ? 118 : 96; c.y = ph ? 214 : 186; c.at = now; c.until = now + (first ? 2700 : 3200);
    const g = sc.add.graphics().setDepth(HUD - 1), col = first ? FAM_INK[c.ev.fam] : c.ev.taste > 0 ? 0xffd84d : 0x9a90b4; g.fillStyle(0x140c22, 0.95).fillRoundedRect(640 - w / 2, -h / 2, w, h, 14).fillStyle(0x2c1f42, 1).fillRoundedRect(640 - w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 11).fillStyle(col, 1).fillRect(640 - w / 2 + 4, -h / 2 + 14, 8, h - 28); g.dy = 0;
    const put = (x, dy, t, size, color, bold) => { const o = sc.add.text(x, 0, t, (bold ? titleStyle : style)(size, color)).setOrigin(0, 0.5).setDepth(HUD); o.dy = dy; if (o.width > w - 120) o.setScale((w - 120) / o.width); return o; }, cell = fxCell(sc.textures, 'i_' + c.ev.fam, 0), ic = cell ? sc.add.image(640 - w / 2 + 50, 0, cell.key, cell.id).setScale(ph ? 2 : 1.7).setDepth(HUD) : null; if (ic) ic.dy = 0;
    c.objs = [g, ic, put(640 - w / 2 + 92, ph ? -26 : -20, first ? `새 반응! ${r.name} · ${fam.name}` : c.ev.taste > 0 ? `약점을 찾았어요! ${D.enemyById[c.id]?.name ?? ''} · ${fam.name}` : josa(`${D.enemyById[c.id]?.name ?? '보스'}은(는) ${fam.name}을(를) 잘 버텨요`), ph ? 32 : 26, css(col), true), put(640 - w / 2 + 92, ph ? 22 : 18, first ? r.line : c.ev.taste > 0 ? B.hint : '다른 갈래로 이어 봐요', ph ? 25 : 20, '#fff3d0')].filter(Boolean); sfx(first ? 'page' : 'crown', -2); sc.keepSave?.();
  }
}
