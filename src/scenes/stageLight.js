// 스테이지 빛을 전투 화면에 붙이는 쪽(2026-12-28 그래픽 A급 ③). 셈은 logic/stageLight.js, 몸 칠하기는 rig/alive/AliveGL.js의 LIT.
//  ① 몸: 살아 있는 도트의 그림판마다 '지금 받는 빛'을 걸어 둠. 그림판은 어차피 장이 바뀔 때마다 다시 찍으므로 따로 드는 일이 거의 없음
//  ② 그림자: 발밑 타원 대신 그 동물의 몸 모양 그대로(같은 그림판을 한 번 더 놓기만 함)
//  ③ 맞는 순간의 빛: 바닥이 잠깐 환해지고, 둘레 동물의 그쪽 가장자리가 세 단계로 밝아졌다가 꺼짐
// 가벼운 화면(window.__light)과 그래픽 칩을 못 쓰는 기기에서는 아무것도 하지 않음 → 예전 모습 그대로
import Phaser from 'phaser';
import { lightAt, shadowAt, stepOf } from '../logic/stageLight.js';
import { lightReady } from '../rig/alive/alive.js';

const MAX_HITS = 4, rgb = (c) => { const q = Phaser.Display.Color.IntegerToColor(c); return [Math.max(0.5, q.redGL), Math.max(0.5, q.greenGL), Math.max(0.45, q.blueGL)]; };
export function stageLight(sc) {
  const L = sc.D?.config?.gauntlet?.light?.[sc.stageId]; if (!L || window.__light || !sc.renderer?.gl) return null;
  try { if (new URLSearchParams(location.search).get('light') === '0') return null; } catch { /* */ }
  return lightReady(sc) ? new StageLight(sc, L) : null;
}
export class StageLight {
  constructor(sc, L) {
    this.sc = sc; this.L = L; this.hits = []; this.shades = new Map(); this.on = true; this.tint = Phaser.Display.Color.GetColor(...L.amb.slice(0, 3).map((v) => Math.min(255, Math.round(v * 236))));
    this.glows = sc.textures.exists('fx-flare') ? Array.from({ length: MAX_HITS }, () => sc.add.image(0, 0, 'fx-flare').setBlendMode('ADD').setDepth(-2.4).setVisible(false)) : [];
    sc.fx.onHit = (x, y, col, p) => this.hit(x, y, col, p);
  }
  /** 맞은 자리에 빛 하나. p = 세기(평타 0.5 ~ 필살기 1.4) */
  hit(x, y, col = 0xffe0a0, p = 1) {
    if (!this.on || !Number.isFinite(x) || (this.sc.stageLoad?.tier ?? 0) > 1) return; const near = this.hits.find((h) => Math.hypot(h.x - x, h.y - y) < 46);
    const r = 130 + 115 * p; if (near) { near.left = 1; near.r = Math.max(near.r, r); near.p = Math.max(near.p, p); near.step = -1; return; }      // 같은 자리에 잇달아 터지면 새로 놓지 않고 되살림
    if (this.hits.length >= MAX_HITS) this.hits.shift(); this.hits.push({ x, y, r, p, left: 1, step: -1, tint: col ?? 0xffe0a0, col: rgb(col ?? 0xffe0a0) });
  }
  /** 이 몸이 지금 받는 빛 */
  shade(v, ally) { if (!this.on || !v.c?.scene) return null; return lightAt(this.L, v.c.x, v.c.y - 34, v.rig?.view?.inst?.getPose?.().facing ?? 1, ally, this.hits); }
  update(dt) {
    if (!this.on) return; const sc = this.sc, all = [];
    for (const v of sc.uViews.values()) all.push([v, true]); for (const v of sc.eViews.values()) all.push([v, false]);
    // ③ 빛 줄이기: 단계가 바뀐 때만 둘레를 다시 칠함
    for (const h of this.hits) { h.left -= dt / 0.3; const n = stepOf(h.left); if (n !== h.step) { h.step = n; for (const [v] of all) if (v.c?.scene && Math.hypot(v.c.x - h.x, v.c.y - 34 - h.y) < h.r) v.rig?.view?.pad?.relight(); } }
    this.hits = this.hits.filter((h) => h.left > 0);
    this.glows.forEach((g, i) => { const h = this.hits[i]; g.setVisible(!!h); if (h) g.setPosition(h.x, h.y + 34).setTint(h.tint).setDisplaySize(420 * h.p, 190 * h.p).setAlpha(0.66 * Math.min(1, h.p) * h.step / 3); });
    const seen = new Set(), few = (sc.stageLoad?.tier ?? 0) > 1;
    for (const [v, ally] of all) {
      const view = v.rig?.view, bench = v.onBench; if (!view?.sprite?.scene) continue;
      if (view.pad) { if (!view.pad.lamp) { view.pad.lamp = true; view.pad.light = () => (v.onBench ? null : this.shade(v, ally)); view.pad.relight(); } if (v.litBench !== !!bench) { v.litBench = !!bench; view.pad.relight(); } }
      else if (!view.tint) view.tint = this.tint;      // 예전 도트는 주변빛만
      if (!few && !bench && !v.away) { this.shadow(v, view.sprite, ally); seen.add(v); }
    }
    for (const [v, S] of this.shades) if (!seen.has(v)) { S.o.destroy(true); this.shades.delete(v); }
  }
  shadow(v, sp, ally) {
    let S = this.shades.get(v); if (!S) { const im = this.sc.add.image(0, 0, sp.texture.key, sp.frame.name); S = { im, o: this.sc.add.container(0, 0, [im]).setDepth(-2.6) }; this.shades.set(v, S); }
    const on = sp.visible && v.c.visible && !v.dying; S.o.setVisible(on); if (!on) return;
    const m = sp.getWorldTransformMatrix(), ground = v.c.y + (ally ? 28 : 33) * v.c.scaleY + (v.arcHeight || 0) + (v.eRef?.flying ? this.sc.BF.flyLift : 0), q = shadowAt(this.L, v.c.x, ground, ground - m.ty);
    if (S.im.texture.key !== sp.texture.key || S.im.frame.name !== sp.frame.name) S.im.setTexture(sp.texture.key, sp.frame.name); S.im.setFrame(sp.frame.name);
    S.o.setPosition(q.x, q.y).setScale(q.scale, q.k * q.scale);
    S.im.setOrigin(sp.originX, sp.originY).setFlipX(sp.flipX).setScale(Math.hypot(m.a, m.b)).setPosition(m.tx - v.c.x, 0).setAngle(q.angle).setTintFill(this.L.shadow.col).setAlpha(q.alpha * (v.c.alpha ?? 1));
  }
  /** 기기가 버거워해서 가벼운 화면으로 바뀔 때 */
  off() {
    if (!this.on) return; this.on = false; for (const S of this.shades.values()) S.o.destroy(true); this.shades.clear(); for (const g of this.glows) g.setVisible(false); this.sc.fx.onHit = null;
    for (const v of [...this.sc.uViews.values(), ...this.sc.eViews.values()]) { const p = v.rig?.view?.pad; if (p) { p.light = null; p.lamp = false; p.relight(); } }
  }
}
