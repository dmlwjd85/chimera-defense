// 공격대 창(2026-12-29 "체력이 닳는게 안보여서 위기가 전혀 안느껴지는데"): 우리 친구들의 체력을 한눈에. 왼쪽 위, 딜 미터 자리.
//  한 칸 = 초상화 · 역할 · 큰 체력 막대 · 가는 필살기 줄. 큰 한 방은 뭉텅이로 깎인 자리가 하얗다가 붉게 빠지고, 회복은 밝은 초록이 먼저 차오름
//  35% 아래는 칸이 붉게 두근거림 · 상처가 남아 있으면 보라 빗금 · 누르면 좋은 친구는 금빛 테와 손가락. 칸을 눌러도 그 친구를 누른 것과 같음
import { roleTaps } from '../logic/roleBeats.js';
import { styleOf } from '../logic/gauntlet.js';
import { LiveMeter } from './meterUi.js';
import { fxCell } from './ultActs.js';
import { dotIcon } from './ui.js';

const INK = 0x140c22, ROLE = { bruiser: 0, skirm: 1, ranged: 1, support: 2 }, ICON = ['🛡', '⚔', '✚'], TINT = [0x5cb0f0, 0xff9a5a, 0x7cc85a];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

export class RoleFrame {
  constructor(sc, tap) {
    this.sc = sc; this.tap = tap; this.rows = new Map(); this.shown = false; this.D = 1795;
    this.g = sc.add.graphics().setDepth(this.D); this.top = sc.add.graphics().setDepth(this.D + 2); this.hand = sc.add.image(0, 0, '__DEFAULT').setDepth(this.D + 4).setVisible(false);
  }
  box() { return this.sc.phone ? { x: 8, y: 108, w: 176, h: 50 } : { x: 8, y: 110, w: 156, h: 46 }; }
  reset() { for (const r of this.rows.values()) this.drop(r); this.rows.clear(); this.g.clear(); this.top.clear(); this.hand.setVisible(false); this.shown = false; }
  drop(r) { r.pic?.destroy(); r.ico?.destroy(); r.zone?.destroy(); }
  destroy() { this.reset(); this.g.destroy(); this.top.destroy(); this.hand.destroy(); }
  /** 맞는 순간 칸이 덜컥 */
  jolt(uid, k) { const r = this.rows.get(uid); if (r) { r.jt = this.sc.time.now; r.jk = k; } }
  /** 회복이 닿는 순간 칸이 환해짐. big = 구원 */
  glow(uid, wait, big = false) { const r = this.rows.get(uid); if (r) { r.gt = this.sc.time.now + wait; r.gb = big; } }
  make(u) {
    const sc = this.sc, { w, h } = this.box(), z = sc.add.zone(0, 0, w, h).setOrigin(0).setDepth(this.D + 5).setInteractive({ useHandCursor: true });
    z.on('pointerdown', (p, x, y, ev) => { ev?.stopPropagation?.(); if (sc.modalOpen || sc.state?.phase !== 'fight') return; if (!this.tap('u', u.uid)) sc.tapUlt?.(u.uid); });
    return { uid: u.uid, zone: z, pic: null, ico: null, f: null, trail: 1, fill: 1, dropAt: -1e9 };
  }
  update(dt, on) {
    const sc = this.sc, s = sc.state, want = on && !sc.rbMeter && !sc.fightHud?.fin; if (!want) { if (this.shown) this.reset(); return; } this.shown = true;
    const { x, y, w, h } = this.box(), now = sc.time.now, G = this.g.clear(), T = this.top.clear(), ps = h - 10;
    const list = s.field.filter((u) => u && !(u.resting && !u.down)).sort((a, b) => ROLE[styleOf(a)] - ROLE[styleOf(b)] || a.uid - b.uid).slice(0, 8), taps = roleTaps(s, sc.D, styleOf).filter((t) => t.side === 'u'); let hand = null;
    for (const [id, r] of this.rows) if (!list.some((u) => u.uid === id)) { this.drop(r); this.rows.delete(id); }
    const rowsN = Math.ceil(list.length / 2); G.fillStyle(INK, 0.62).fillRect(x - 4, y - 4, w * 2 + 12, rowsN * (h + 4) + 4);
    list.forEach((u, i) => {
      let r = this.rows.get(u.uid); if (!r) this.rows.set(u.uid, (r = this.make(u)));
      const dead = !!u.down || u.hp <= 0, f = dead ? 0 : sc.clar ? sc.clar.frac('u' + u.uid, u) : u.hp / u.maxHp, role = ROLE[styleOf(u)]; if (r.f == null) { r.f = r.trail = r.fill = f; }
      if (f < r.f - 0.004) { r.dropAt = now; if (r.f - f > 0.12) this.jolt(u.uid, clamp((r.f - f) * 2, 0.4, 1)); } r.f = f;
      if (r.trail > f) { if (now - r.dropAt > 420) r.trail = Math.max(f, r.trail - 0.75 * dt); } else r.trail = f; r.fill = r.fill > f ? f : Math.min(f, r.fill + 1.15 * dt);
      const jq = (now - (r.jt ?? -1e9)) / 300, jx = jq < 1 ? Math.round(6 * r.jk * (1 - jq) * Math.sin(jq * 26)) : 0, X = x + (i % 2) * (w + 4) + jx, Y = y + Math.floor(i / 2) * (h + 4), low = !dead && f < 0.35, beat = low ? 0.5 + 0.5 * Math.sin(now / 95) : 0, tapOn = taps.find((t) => t.id === u.uid);
      G.fillStyle(low ? 0x4a1420 : 0x271a3a, 0.96).fillRect(X, Y, w, h).fillStyle(0xffffff, 0.06).fillRect(X, Y, w, 3);
      if (!r.pic || r.ps !== ps) { r.pic?.destroy(); r.pic = LiveMeter.prototype.portrait.call(this, sc.uViews.get(u.uid), ps); r.ps = ps; r.pic?.setDepth(this.D + 1); r.px = r.pic?.x ?? 0; r.py = r.pic?.y ?? 0; }
      if (r.pic) { r.pic.setPosition(X + 5 + r.px, Y + 5 + r.py); if (dead) r.pic.setTint(0x55505f); else r.pic.clearTint(); }
      if (r.role !== role) { r.role = role; r.ico?.destroy(); r.ico = dotIcon(sc, ICON[role], 0, 0, 18)?.setDepth(this.D + 3) ?? null; }
      const bx = X + ps + 12, bw = w - ps - 18, bh = Math.round(h * 0.42), by = Y + Math.round(h * 0.2); r.ico?.setPosition(X + ps + 1, Y + h - 11);
      G.fillStyle(INK, 1).fillRect(bx - 3, by - 3, bw + 6, bh + 6).fillStyle(0x3a2f4a, 1).fillRect(bx, by, bw, bh);
      if (r.trail > f + 0.002) G.fillStyle(now - r.dropAt < 170 ? 0xffffff : 0xff4a4a, 1).fillRect(bx + bw * f, by, bw * (r.trail - f), bh);
      const col = dead ? 0x6a6476 : f < 0.35 ? 0xff5648 : f < 0.65 ? 0xf0c040 : 0x55d060; G.fillStyle(col, 1).fillRect(bx, by, bw * r.fill, bh).fillStyle(0xffffff, 0.35).fillRect(bx, by, bw * r.fill, Math.max(2, Math.round(bh * 0.22))).fillStyle(0x000000, 0.18).fillRect(bx, by + bh - 3, bw * r.fill, 3);
      if (f > r.fill + 0.002) G.fillStyle(0xc8ffb8, 0.75 + 0.25 * Math.sin(now / 60)).fillRect(bx + bw * r.fill, by, bw * (f - r.fill), bh);
      if (s.rb?.wound && !dead) { G.fillStyle(0xa052ee, 0.85); for (let q = 2; q < bw * r.fill - 4; q += 9) G.fillTriangle(bx + q, by + bh, bx + q + 3, by + bh, bx + q + 7, by).fillTriangle(bx + q + 7, by, bx + q + 4, by, bx + q, by + bh); }
      if ((u.shieldT ?? 0) > s.time && !dead) G.fillStyle(0x8fd3ff, 1).fillRect(bx - 3, by - 5, bw + 6, 3);
      const need = u.stats && sc.ultShare ? sc.ultShare(u) : 0; G.fillStyle(INK, 1).fillRect(bx - 3, by + bh + 4, bw + 6, 7); if (need > 0 && !dead) G.fillStyle(need >= 1 ? 0xffe14d : 0xff9a2e, 1).fillRect(bx, by + bh + 5, bw * clamp(need), 5);
      T.lineStyle(2, TINT[role], dead ? 0.35 : 0.9).strokeRect(X + 1, Y + 1, w - 2, h - 2); if (low) T.lineStyle(4, 0xff3b3b, 0.35 + 0.65 * beat).strokeRect(X + 2, Y + 2, w - 4, h - 4);
      const gq = (now - (r.gt ?? -1e9)) / (r.gb ? 620 : 420); if (gq >= 0 && gq < 1) T.fillStyle(r.gb ? 0xffe58a : 0x9cffa8, 0.6 * (1 - gq)).fillRect(X, Y, w, h);
      if (tapOn) { const q = 0.55 + 0.45 * Math.sin(now / 80); T.lineStyle(5, 0xffd84d, q).strokeRect(X - 1, Y - 1, w + 2, h + 2); hand ??= [X + w - 20, Y + h * 0.36]; }
      r.zone.setPosition(X - jx, Y);
    });
    const c = hand && fxCell(sc.textures, 'hand', now / 1000); if (c) this.hand.setVisible(true).setTexture(c.key, c.id).setOrigin(c.ox, c.oy).setPosition(...hand); else this.hand.setVisible(false);
  }
}
