import { activeJobs } from '../logic/professions.js';
import { combatLine } from './professionFx.js';
// 공격대 창(2026-12-29 "체력이 닳는게 안보여서 위기가 전혀 안느껴지는데", "적도 체력 게이지 … 오른쪽 상단에 표시해줘"): 양쪽 체력을 한눈에.
//  왼쪽 위 = 우리 친구들(초상화 · 역할 · 큰 체력 막대 · 가는 필살기 줄), 오른쪽 위 = 적(거울처럼 뒤집어 놓음. 보스는 두 칸 너비)
//  큰 한 방은 뭉텅이로 깎인 자리가 하얗다가 붉게 빠지고, 회복은 밝은 초록이 먼저 차오름. 우리 칸은 35% 아래에서 붉게 두근거림 · 상처는 보라 빗금
//  예고하는 적의 칸은 번쩍이고 아래 줄에 남은 시간(힘 모으기는 끊기까지 남은 만큼). 칸을 누르면 그 친구나 적을 누른 것과 같음(번쩍이면 거들기, 아니면 필살기·표적)
import { roleTaps } from '../logic/roleBeats.js';
import { commandTarget, styleOf } from '../logic/gauntlet.js';
import { LiveMeter } from './meterUi.js';
import { fxCell } from './ultActs.js';
import { dotIcon, style } from './ui.js';

const INK = 0x140c22, ROLE = { bruiser: 0, skirm: 1, ranged: 1, support: 2 }, ICON = ['🛡', '⚔', '✚'], TINT = [0x5cb0f0, 0xff9a5a, 0x7cc85a], CAST = { smash: 0xff6a4a, wave: 0xffc45a, charge: 0xc07aff };
const GAP = 4, SLOTS = 8, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

export class RoleFrame {
  constructor(sc, tap) {
    this.sc = sc; this.tap = tap; this.rows = new Map(); this.shown = false; this.D = 1795; this.foes = []; this.foeRect = null; this.rects = [];
    this.g = sc.add.graphics().setDepth(this.D); this.top = sc.add.graphics().setDepth(this.D + 2); this.hand = sc.add.image(0, 0, '__DEFAULT').setDepth(this.D + 4).setVisible(false);
  }
  /** n줄이 들어갈 칸 크기(네 줄이면 얇게) */
  box(n = 3) { const ph = this.sc.phone; return { y: ph ? 108 : 110, w: ph ? 176 : 156, h: n > 3 ? 34 : ph ? 50 : 46 }; }
  /** 두 창 사이의 빈 가로 자리(안내판·끊기 막대가 창을 가리지 않게) */
  gap() { const { w } = this.box(); return [8 + w * 2 + GAP * 2 + 6, 1280 - 8 - w * 2 - GAP * 2 - 6]; }
  reset() { this.report=null; this.line?.destroy(); this.line=null; for (const r of this.rows.values()) this.drop(r); this.rows.clear(); this.g.clear(); this.top.clear(); this.hand.setVisible(false); this.shown = false; this.foes = []; this.foeRect = null; this.rects = []; }
  drop(r) { r.hp?.destroy(); r.pic?.destroy(); r.ico?.destroy(); r.zone?.destroy(); }
  destroy() { this.reset(); this.g.destroy(); this.top.destroy(); this.hand.destroy(); }
  /** 맞는 순간 칸이 덜컥 */
  jolt(uid, k) { const r = this.rows.get('u' + uid); if (r) { r.jt = this.sc.time.now; r.jk = k; } }
  /** 회복이 닿는 순간 칸이 환해짐. big = 구원 */
  glow(uid, wait, big = false) { const r = this.rows.get('u' + uid); if (r) { r.gt = this.sc.time.now + wait; r.gb = big; } }
  row(key, side, id) {
    let r = this.rows.get(key); if (r) return r; const sc = this.sc, z = sc.add.zone(0, 0, 10, 10).setOrigin(0).setDepth(this.D + 5).setInteractive({ useHandCursor: true });
    z.on('pointerdown', (p, x, y, ev) => { ev?.stopPropagation?.(); if (sc.modalOpen || sc.state?.phase !== 'fight') return; if (side === 'e') sc.tapEnemy?.(id); else if (sc.relay?.r?.open && !sc.relay.r.open.auto) sc.relay.tap(id); else if (!this.tap('u', id) && !sc.relay?.tap(id)) sc.tapUlt?.(id); });
    this.rows.set(key, (r = { zone: z, pic: null, ico: null, f: null, trail: 1, fill: 1, dropAt: -1e9 })); return r;
  }
  update(dt, on) {
    const sc = this.sc, s = sc.state, want = on && !sc.rbMeter && !sc.fightHud?.fin; if (!want) { if (this.shown) this.reset(); return; } this.shown = true;
    this.now = sc.time.now; this.dt = dt; this.point = null; this.g.clear(); this.top.clear(); this.live = new Set(); const taps = roleTaps(s, sc.D, styleOf);
    this.team(s, taps); this.enemy(s, taps); if (activeJobs(s)) combatLine(this,s,this.rects[0]); for (const [k, r] of this.rows) if (!this.live.has(k)) { this.drop(r); this.rows.delete(k); }
    const c = this.point && fxCell(sc.textures, 'hand', this.now / 1000); if (c) this.hand.setVisible(true).setTexture(c.key, c.id).setOrigin(c.ox, c.oy).setPosition(...this.point); else this.hand.setVisible(false);
  }
  back(x, y, w, h, n) { this.g.fillStyle(INK, 0.62).fillRect(x - GAP, y - GAP, w * 2 + GAP * 3, n * (h + GAP) + GAP); return { x0: x - GAP, y0: y - GAP, x1: x + w * 2 + GAP * 2, y1: y + n * (h + GAP) }; }
  team(s, taps) {
    const sc = this.sc, list = s.field.filter((u) => u && !(u.resting && !u.down)).sort((a, b) => ROLE[styleOf(a)] - ROLE[styleOf(b)] || a.uid - b.uid).slice(0, SLOTS), n = Math.ceil(list.length / 2), { y, w, h } = this.box(n), x = 8;
    this.rects[0] = this.back(x, y, w, h, n); this.order = list.map((u) => u.uid); const glow = sc.relay?.frameInk() ?? null;
    list.forEach((u, i) => {
      const dead = !!u.down || u.hp <= 0;
      this.cell('u', u.uid, u, x + (i % 2) * (w + GAP), y + Math.floor(i / 2) * (h + GAP), w, h, { dead, role: ROLE[styleOf(u)], view: sc.uViews.get(u.uid), tap: taps.some((t) => t.side === 'u' && t.id === u.uid), wound: !!s.rb?.wound, shield: (u.shieldT ?? 0) > s.time, line: sc.ultShare?.(u) ?? 0, ink: (v) => (v >= 1 ? 0xffe14d : 0xff9a2e), edge: TINT[ROLE[styleOf(u)]], glow: glow?.get(u.uid) });
    });
  }
  /** 적은 자리를 안 바꿈: 쓰러지면 회색으로 남고, 새로 온 적이 빈자리 → 회색 자리 순서로 들어감 */
  enemy(s, taps) {
    const sc = this.sc, F = this.foes, live = s.enemies.filter((e) => e.hp > 0);
    for (const e of [...live].sort((a, b) => !!b.boss - !!a.boss || a.eid - b.eid)) {
      if (F.some((q) => q?.id === e.eid)) continue; const wide = !!e.boss && !F[0] && !F[1]; let k = -1;
      if (wide) k = 0; else { for (let i = 0; i < SLOTS && k < 0; i++) if (!F[i]) k = i; for (let i = 0; i < SLOTS && k < 0; i++) if (F[i].id != null && !live.some((q) => q.eid === F[i].id)) k = i; }
      if (k < 0) continue; F[k] = { id: e.eid, e, wide }; if (wide) F[1] = { id: null };
    }
    const n = Math.ceil(F.length / 2); if (!n) { this.foeRect = null; return; } const { y, w, h } = this.box(n), x = 1280 - 8 - w * 2 - GAP, c = s.rb?.cast, aim = commandTarget(s)?.eid;
    this.rects[1] = this.foeRect = this.back(x, y, w, h, n);
    F.forEach((q, i) => {
      if (q?.id == null) return; const e = q.e, dead = !live.includes(e), cast = !dead && c?.eid === e.eid ? c : null, W = q.wide ? w * 2 + GAP : w, X = q.wide ? x : x + (1 - (i % 2)) * (w + GAP);
      const left = cast ? (cast.kind === 'charge' ? clamp(1 - cast.sum / cast.need) : clamp((cast.at - s.time) / cast.dur)) : 0;
      this.cell('e', e.eid, e, X, y + Math.floor(i / 2) * (h + GAP), W, h, { foe: true, dead, role: ROLE[e.style] ?? 0, view: sc.eViews.get(e.eid), tap: taps.some((t) => t.side === 'e' && t.id === e.eid), shield: e.shieldLeft > 0, line: left, ink: () => (cast ? CAST[cast.kind] : 0), cast, edge: cast ? CAST[cast.kind] : aim === e.eid ? 0xffd84d : 0x7a4ab0, strong: aim === e.eid });
    });
  }
  cell(side, id, x, X0, Y, w, h, o) {
    const sc = this.sc, G = this.g, T = this.top, now = this.now, key = side + id, r = this.row(key, side, id), ps = h - 10; this.live.add(key);
    const f = o.dead ? 0 : sc.clar ? sc.clar.frac(key, x) : x.hp / x.maxHp; if (r.f == null) r.f = r.trail = r.fill = f;
    if (f < r.f - 0.004) { r.dropAt = now; if (r.f - f > 0.12) { r.jt = now; r.jk = clamp((r.f - f) * 2, 0.4, 1); } } r.f = f;
    if (r.trail > f) { if (now - r.dropAt > 420) r.trail = Math.max(f, r.trail - 0.75 * this.dt); } else r.trail = f; r.fill = r.fill > f ? f : Math.min(f, r.fill + .48 * this.dt);
    const jq = (now - (r.jt ?? -1e9)) / 300, X = X0 + (jq < 1 ? Math.round(6 * r.jk * (1 - jq) * Math.sin(jq * 26)) : 0), low = !o.foe && !o.dead && f < 0.35, M = (a, len) => (o.foe ? X + w - (a - X) - len : a);          // M = 적 칸은 거울처럼
    G.fillStyle(low ? 0x4a1420 : o.cast ? 0x3a2030 : o.foe ? 0x2a1636 : 0x271a3a, 0.96).fillRect(X, Y, w, h).fillStyle(0xffffff, 0.06).fillRect(X, Y, w, 3);
    if ((!r.pic || r.ps !== ps) && o.view) { r.pic?.destroy(); r.pic = LiveMeter.prototype.portrait.call(this, o.view, ps, o.foe); r.ps = ps; r.pic?.setDepth(this.D + 1); r.px = r.pic?.x ?? 0; r.py = r.pic?.y ?? 0; }
    if (r.pic) { r.pic.setPosition(M(X + 5, ps) + r.px, Y + 5 + r.py).setAlpha(o.dead && o.foe ? 0.55 : 1); if (o.dead) r.pic.setTint(0x55505f); else r.pic.clearTint(); }
    if (r.role !== o.role) { r.role = o.role; r.ico?.destroy(); r.ico = dotIcon(sc, ICON[o.role], 0, 0, h < 40 ? 14 : 18)?.setDepth(this.D + 3) ?? null; }
    const bw = w - ps - 18, bh = Math.round(h * 0.42), bx = M(X + ps + 12, bw), by = Y + Math.round(h * 0.2), at = (a, b) => (o.foe ? bx + bw * (1 - b) : bx + bw * a); r.ico?.setPosition(M(X + ps + 1, 0), Y + h - 11).setAlpha(o.dead ? 0.4 : 1);
    const part = (a, b, col, al = 1, top = 0, tall = bh) => G.fillStyle(col, al).fillRect(at(a, b), by + top, bw * (b - a), tall);
    G.fillStyle(INK, 1).fillRect(bx - 3, by - 3, bw + 6, bh + 6).fillStyle(0x3a2f4a, 1).fillRect(bx, by, bw, bh);
    if (r.trail > f + 0.002) part(f, r.trail, now - r.dropAt < 170 ? 0xffffff : o.foe ? 0xffa53a : 0xff4a4a);
    if (r.fill > 0) { part(0, r.fill, o.foe ? 0xb064f4 : f < 0.35 ? 0xff5648 : f < 0.65 ? 0xf0c040 : 0x55d060); part(0, r.fill, 0xffffff, 0.35, 0, Math.max(2, Math.round(bh * 0.22))); part(0, r.fill, 0x000000, 0.18, bh - 3, 3); }
    if (f > r.fill + 0.002) part(r.fill, f, 0xc8ffb8, 0.75 + 0.25 * Math.sin(now / 60));
    if (o.wound && !o.dead) { G.fillStyle(0xa052ee, 0.85); for (let q = 2; q < bw * r.fill - 4; q += 9) G.fillTriangle(bx + q, by + bh, bx + q + 3, by + bh, bx + q + 7, by).fillTriangle(bx + q + 7, by, bx + q + 4, by, bx + q, by + bh); }
    if (!o.foe) {
      // Use the same delayed impact fraction as the green fill. Never show
      // future damage while the projectile is still travelling.
      const value=Math.max(0,Math.ceil(f*x.maxHp-1e-8))+'/'+Math.ceil(x.maxHp);
      r.hp ??= sc.add.text(0,0,'',style(22,'#ffffff',{stroke:'#110e21',strokeThickness:4,fontStyle:'bold'}))
        .setDepth(this.D+3).setOrigin(.5);
      if (r.hp.text!==value) r.hp.setText(value);
      r.hp.setScale(Math.min(1,(bw-3)/r.hp.width,(bh+6)/r.hp.height))
        .setPosition(Math.round(bx+bw/2),Math.round(by+bh/2)).setAlpha(o.dead ? .72 : 1);
    }
    if (!o.foe && !o.dead && activeJobs(sc.state)) {
      const b=sc.state.rb, t=sc.state.time, ward=b.aegis?.[id];
      if (ward?.until>t && ward.size>0) part(0,clamp(ward.size/x.maxHp/.16),0x60ddff,1,-6,4);
      if (b.armor?.[id]?.until>t || b.bulwarks?.[id]>t) T.lineStyle(3,0xffd57a,1).strokeRect(bx-2,by-2,bw+4,bh+4);
    }
    if (o.shield && !o.dead) G.fillStyle(0x8fd3ff, 1).fillRect(bx - 3, by - 5, bw + 6, 3);
    if (!o.foe || o.cast) { G.fillStyle(INK, 1).fillRect(bx - 3, by + bh + 4, bw + 6, 7); if (o.line > 0 && !o.dead) { const L = bw * clamp(o.line); G.fillStyle(o.ink(o.line), 1).fillRect(o.foe ? bx + bw - L : bx, by + bh + 5, L, 5); } }
    T.lineStyle(o.strong || o.cast ? 4 : 2, o.edge, o.dead ? 0.35 : o.cast ? 0.6 + 0.4 * Math.sin(now / 70) : 0.9).strokeRect(X + 1, Y + 1, w - 2, h - 2); if (low) T.lineStyle(4, 0xff3b3b, 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now / 95))).strokeRect(X + 2, Y + 2, w - 4, h - 4);
    const gq = (now - (r.gt ?? -1e9)) / (r.gb ? 620 : 420); if (gq >= 0 && gq < 1) T.fillStyle(r.gb ? 0xffe58a : 0x9cffa8, 0.6 * (1 - gq)).fillRect(X, Y, w, h);
    if (o.glow != null) { T.lineStyle(6, INK, 0.8).strokeRect(X - 2, Y - 2, w + 4, h + 4).lineStyle(4, o.glow, 0.6 + 0.4 * Math.sin(now / 90 + id)).strokeRect(X - 1, Y - 1, w + 2, h + 2); }          // 이어치기: 지금 누를 수 있는 친구
    if (o.tap) { T.lineStyle(5, 0xffd84d, 0.55 + 0.45 * Math.sin(now / 80)).strokeRect(X - 1, Y - 1, w + 2, h + 2); this.point ??= [o.foe ? X + 22 : X + 20, Y + h * 0.36]; }
    r.zone.setPosition(X0, Y).setSize(w, h); r.zone.input?.hitArea?.setSize?.(w, h);
  }
}
