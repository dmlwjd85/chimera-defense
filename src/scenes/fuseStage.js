// 시안 3 「합체!」 화면: 단추(두 얼굴) · 두 몸이 뛰어올라 부딪혀 하나가 되는 장면 · 발밑 남은 시간 고리 · 풀림
import { button, style, speciesImage } from './ui.js';
import { fusePair, fuseCfg } from '../logic/fuse.js';
import { fuseFight } from '../logic/gauntlet.js';
import { pairKey } from '../logic/data.js';
import { queueTrue } from './trueAura.js';
import { queueMotionSheets } from './rigs.js';
import { ULT_INK } from './animalUlts.js';
import { sfx } from './sfx.js';

const X = 1146, Y = 668;
export class FuseStage {
  constructor(sc) { this.sc = sc; this.ring = sc.add.graphics().setDepth(95); this.num = sc.add.text(0, 0, '', style(20, '#ffe9a8', { stroke: '#1a0f2a', strokeThickness: 5 })).setOrigin(0.5).setDepth(1488).setVisible(false); sc.events.once('shutdown', () => { sc.fuseStage = null; }); }
  press() { const r = fuseFight(this.sc.state, this.sc.D); if (r.ok) this.hide(); return r.ok; }
  hide() { if (!this.btn) return; this.pulse?.remove(); this.btn.b.destroy(); this.btn.faces.forEach((f) => f?.destroy()); this.btn = null; this.key = null; }
  show(p) {
    this.hide(); const sc = this.sc; this.key = p.map((u) => u.uid).join('-'); const r = sc.D.recipeByPair[pairKey(p[0].speciesId, p[1].speciesId)];
    queueTrue(sc, p.map((u) => u.speciesId)); queueMotionSheets(sc, [r.id], false); if (!sc.load.isLoading()) sc.load.start();
    const b = button(sc, X, Y, 232, 86, '합체!', () => this.press(), { depth: 1812, size: 40, variant: 'danger' }), faces = p.map((u, i) => speciesImage(sc, u.speciesId, u.stage, X + (i ? 90 : -90), Y - 18, 72)?.setDepth(1816));
    faces[1]?.setFlipX(!faces[1].flipX); this.btn = { b, faces }; this.pulse = sc.tweens.add({ targets: faces.filter(Boolean), y: '-=8', yoyo: true, repeat: -1, duration: 420, ease: 'Sine.inOut' }); sfx('ready');
  }
  update() {
    const sc = this.sc, s = sc.state, p = s?.phase === 'fight' && !sc.opening ? fusePair(s, sc.D) : null, key = p?.map((u) => u.uid).join('-') ?? null;
    if (key !== this.key) { if (p) this.show(p); else this.hide(); }
    // 날아가는 두 몸은 장부에서 빠졌으므로 여기서 직접 그려 줌(살아 있는 도트는 매 화면 새로 찍힘)
    for (const v of this.fly ?? []) if (v.c.scene) { v.rig?.view?.update?.(sc.realDt || 0.016); v.c.setAlpha(1); }
    // 갓 태어난 몸은 번쩍이는 순간까지 감춰 둠
    if (this.born) {
      const q = this.born, v = sc.uViews.get(q.uid), t = sc.time.now;
      if (v?.c?.scene) {
        if (t < q.at) v.c.setAlpha(0); else { v.c.setAlpha(1).setDepth(1480); if (!q.pop) { q.pop = true; sc.tweens.add({ targets: v.tok, scaleX: { from: v.tok.scaleX * 1.7, to: v.tok.scaleX }, scaleY: { from: v.tok.scaleY * 1.7, to: v.tok.scaleY }, duration: 280, ease: 'Back.out' }); } }
        v.c.setPosition(q.x, q.y); v.footX = q.x; v.footY = q.y; if (t > q.until) this.born = null;
      }
    }
    // 풀려 나온 두 친구: 빛이 땅에 닿을 때까지 감춰 뒀다가 톡 튀어나옴
    if (this.back) {
      const t = sc.time.now, q = this.back;
      q.L.forEach((b) => { const v = sc.uViews.get(b.uid); if (!v?.c?.scene) return; if (t < q.at) v.c.setAlpha(0); else { v.c.setAlpha(1).setDepth(1480); if (!b.pop) { b.pop = true; sfx('merge'); sc.tweens.add({ targets: v.tok, scaleX: { from: v.tok.scaleX * 0.4, to: v.tok.scaleX }, scaleY: { from: v.tok.scaleY * 1.5, to: v.tok.scaleY }, duration: 360, ease: 'Back.out' }); } } v.c.setPosition(b.x, b.y); v.footX = b.x; v.footY = b.y; });
      if (t > q.until) this.back = null;
    }
    if (this.ghost?.c.scene) this.ghost.rig?.view?.update?.(sc.realDt || 0.016);
    const g = this.ring.clear(), q = s?.fuse, v = q && sc.uViews.get(q.uid); this.num.setVisible(!!v && !this.born);
    if (v?.c?.scene && !this.born) { const k = Math.max(0, Math.min(1, (q.until - s.time) / q.dur)), cx = v.c.x, cy = v.c.y + 36, n = 48, col = k > 0.35 ? 0xffd84d : 0xff6a4a; g.setDepth(94).lineStyle(9, 0x160b22, 0.75).strokeEllipse(cx, cy, 168, 50); g.lineStyle(6, col, 1).beginPath(); for (let i = 0; i <= n * k; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI * 2, px = cx + Math.cos(a) * 84, py = cy + Math.sin(a) * 25; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.strokePath(); this.num.setPosition(cx + 100, cy - 4).setText(String(Math.max(0, Math.ceil(q.until - s.time)))); }
  }
  on(ev) { if (ev.type === 'fuse') ev.taste ? this.open(ev) : this.play(ev); else if (ev.type === 'unfuse') this.part(ev); }
  play(ev) {
    const sc = this.sc, V = this.fly = [ev.a, ev.b].map((id) => sc.uViews.get(id)), c = sc.state.field.find((x) => x.uid === ev.uid); if (!V[0]?.c || !V[1]?.c || !c) return; sc.uViews.delete(ev.a); sc.uViews.delete(ev.b);
    const mx = Math.max(300, Math.min(980, (V[0].c.x + V[1].c.x) / 2)), my = (V[0].c.y + V[1].c.y) / 2, ink = c.parts.map((p) => ULT_INK[p] ?? 0xffd84d), T = sc.tweens; this.born = { uid: ev.uid, at: sc.time.now + 560, until: sc.time.now + 1500, x: mx, y: my };
    sc.slow = Math.max(sc.slow ?? 0, 1.2); T.killTweensOf(sc.dim); T.add({ targets: sc.dim, alpha: 0.62, duration: 140 }); T.add({ targets: sc.dim, alpha: 0, delay: 1300, duration: 320 }); sfx('gust');
    V.forEach((v, i) => { for (const o of v.c.list) if (o !== v.tok) o.setVisible?.(false); const d = v.c.x < mx || (v.c.x === mx && !i) ? -1 : 1; v.c.setDepth(1478 + i).setAlpha(1);
      const trail = sc.time.addEvent({ delay: 34, loop: true, callback: () => { if (!v.c.scene) return trail.remove(); const o = sc.add.circle(v.c.x, v.c.y - 26, 26, ink[i], 0.5).setDepth(1470).setBlendMode('ADD'); T.add({ targets: o, scale: 0.2, alpha: 0, duration: 300, onComplete: () => o.destroy() }); } });
      T.chain({ targets: v.c, tweens: [{ x: mx + d * 170, y: my - 70, duration: 340, ease: 'Cubic.out' }, { x: mx, y: my - 20, duration: 220, ease: 'Cubic.in', onComplete: () => { trail.remove(); v.c.destroy(); } }] }); });
    sc.time.delayedCall(560, () => {
      sc.cameras.main.flash(170, 255, 244, 214); sc.cameras.main.shake(320, 0.012); sfx('spirit');
      ink.forEach((col, i) => { for (const [s0, d] of [[3.4, 0], [5, 90]]) { const o = sc.add.ellipse(mx, my + 34, 60, 18).setStrokeStyle(9 - i * 3, col, 1).setDepth(1465).setBlendMode('ADD'); T.add({ targets: o, scaleX: s0 + i * 0.8, scaleY: s0 + i * 0.8, alpha: 0, delay: d + i * 60, duration: 520, ease: 'Quad.out', onComplete: () => o.destroy() }); } });
      for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, o = sc.add.rectangle(mx, my - 40, 5, 26, ink[i % 2]).setRotation(a + Math.PI / 2).setDepth(1482).setBlendMode('ADD'), r = 150 + (i % 4) * 34; T.add({ targets: o, x: mx + Math.cos(a) * r, y: my - 40 + Math.sin(a) * r * 0.7, scaleY: 0.2, alpha: 0, duration: 460 + (i % 3) * 90, ease: 'Quad.out', onComplete: () => o.destroy() }); }
      sc.toastT?.setAlpha(0); sc.midstage?.clearBand?.(100, 330); const nm = sc.add.text(mx, my + 104, `합체!  ${ev.name}`, style(50, '#ffffff', { stroke: '#b3361f', strokeThickness: 12 })).setOrigin(0.5).setDepth(1830).setScale(2.2).setAlpha(0).setAngle(-3); nm.x = Math.max(nm.width / 2 + 20, Math.min(1260 - nm.width / 2, nm.x)); T.add({ targets: nm, scale: 1, alpha: 1, duration: 200, ease: 'Back.out' }); T.add({ targets: nm, alpha: 0, y: nm.y - 26, delay: 1050, duration: 260, onComplete: () => nm.destroy() });
    });
  }
  /** 처음부터 합쳐진 채 시작(맛보기): 두 친구의 그림만 조용히 치움 */
  open(ev) { const sc = this.sc; sc.save.tasted = true; sc.keepSave?.(); queueTrue(sc, sc.state.fuse ? [sc.state.fuse.a.speciesId, sc.state.fuse.b.speciesId] : []); for (const id of [ev.a, ev.b]) { sc.uViews.get(id)?.c.destroy(); sc.uViews.delete(id); } }
  /** 풀림: 몸이 하얗게 빛나 사라지고, 두 부모 빛깔의 빛 두 덩이가 포물선으로 날아가 내려앉은 자리에서 두 친구가 나옴 */
  part(ev) {
    const sc = this.sc, T = sc.tweens, v = sc.uViews.get(ev.uid), F = sc.state.field; if (!v?.c) return; const { x, y } = v.c, two = [ev.a, ev.b].map((id) => F.find((u) => u.uid === id)).filter(Boolean), wide = ev.taste ? 104 : 74;
    const L = two.map((u, i) => ({ uid: u.uid, x: Math.max(90, Math.min(1190, x + (i ? wide : -wide))), y: y + 16, ink: ULT_INK[u.speciesId] ?? 0xffd84d })), ms = ev.taste ? 760 : 460, now = sc.time.now; this.back = { L, at: now + ms, until: now + ms + (ev.taste ? 1000 : 420) };
    sc.uViews.delete(ev.uid); this.ghost = v; for (const o of v.c.list) if (o !== v.tok) o.setVisible?.(false); v.rig?.view?.sprite?.setTintFill?.(0xffffff); v.c.setDepth(1478).setAlpha(1); T.add({ targets: v.c, scaleX: v.c.scaleX * 1.14, scaleY: v.c.scaleY * 1.14, alpha: 0, duration: ms * 0.5, ease: 'Quad.in', onComplete: () => { v.c.destroy(); this.ghost = null; } });
    if (ev.taste) { sc.slow = Math.max(sc.slow ?? 0, 1.4); T.killTweensOf(sc.dim); T.add({ targets: sc.dim, alpha: 0.6, duration: 160 }); T.add({ targets: sc.dim, alpha: 0, delay: 1700, duration: 400 }); } sfx('evolve');
    L.forEach((b, i) => { const o = sc.add.circle(x, y - 40, 20, b.ink, 1).setDepth(1484).setBlendMode('ADD'), h = sc.add.circle(x, y - 40, 34, b.ink, 0.4).setDepth(1483).setBlendMode('ADD'), q = { t: 0 };
      const trail = sc.time.addEvent({ delay: 30, loop: true, callback: () => { const p = sc.add.circle(o.x, o.y, 15, b.ink, 0.55).setDepth(1482).setBlendMode('ADD'); T.add({ targets: p, scale: 0.1, alpha: 0, duration: 380, onComplete: () => p.destroy() }); } });
      T.add({ targets: q, t: 1, delay: ms * 0.22, duration: ms * 0.78, ease: 'Sine.in', onUpdate: () => { o.x = h.x = x + (b.x - x) * q.t; o.y = h.y = y - 40 + (b.y - y + 20) * q.t - Math.sin(q.t * Math.PI) * (ev.taste ? 170 : 90); }, onComplete: () => { trail.remove(); o.destroy(); h.destroy(); sc.fx.shockwave?.(b.x, b.y + 20, b.ink, 1.8, 2); } }); });
    if (ev.taste) { const t = sc.add.text(Math.max(330, Math.min(950, x)), y - 190, '둘을 영물로 키우면 이 모습으로 돌아가요', style(sc.phone ? 34 : 28, '#fff3cf', { stroke: '#1a0f2a', strokeThickness: 7 })).setOrigin(0.5).setDepth(1830).setAlpha(0); t.x = Math.max(345 + t.width / 2, Math.min(935 - t.width / 2, t.x)); T.add({ targets: t, alpha: 1, delay: 420, duration: 220 });      // 양쪽 체력 창과 안 겹치게
      T.add({ targets: t, alpha: 0, delay: 2600, duration: 300, onComplete: () => t.destroy() }); }
  }
}
