// 하늘섬 선수 한 마리의 화면: 도트 리그, 발밑 편 고리, 상태 표시. 규칙 상태(u)를 읽기만 함.
import Phaser from 'phaser';
import { unitRig, playAttack } from '../rigs.js';
import { unitSizeFix } from '../unitSize.js';
import { GAUNTLET_UNIT_SCALE } from '../../logic/bodySize.js';
import { style } from '../ui.js';
import { KIT } from '../../logic/pro/kit.js';
import { up } from '../../logic/pro/sim.js';
import { FXU, INK } from './proFx.js';
export const TEAM = [0x58c4ff, 0xff6f9a], TEAM_TXT = ['#9fe0ff', '#ffb0c8'];

export class ProUnit {
  constructor(sc, u) {
    this.sc = sc; this.u = u; this.i = u.i; this.spot = false; this.top = -64; this.x0 = this.x1 = u.x; this.y0 = this.y1 = u.y; this.face = u.f; this.hop = 0; this.air = KIT[u.sp].fly ? 26 : 0; this.flash = 0; this.down = 0; this.busy = 0;
    const c = this.c = sc.add.container(u.x, u.y); this.shadow = sc.add.ellipse(0, 0, 46, 14, 0x120a1e, 0.42); this.ring = sc.add.graphics(); this.sub = sc.add.container(0, 0); c.add([this.shadow, this.ring, this.sub]);
    this.tag = sc.add.text(-34, -80, '1', style(17, TEAM_TXT[u.side], { stroke: '#120a1e', strokeThickness: 4 })).setOrigin(1, 0.5); this.st = sc.add.text(0, -92, '', style(20)).setOrigin(0.5); c.add([this.tag, this.st]); this.setRig();
  }
  get stage() { return this.u.lv >= 6 ? 'spirit' : 'adult'; }
  setRig() {
    const { sc, u } = this, D = sc.D; { const old = this.rig?.view?.pad; if (old) { (this.pads ??= []).push(old); sc.time.delayedCall(4000, () => this.drop(old)); } } this.sub.removeAll(true); const r = u.mix ? D.recipeById[u.mix.id] : null;
    const unit = r ? { kind: 'chimera', speciesId: r.id, stage: 'adult', parts: r.parts, stats: r, uid: u.i } : { kind: 'base', speciesId: u.sp, stage: this.stage, parts: [u.sp], stats: D.unitById[u.sp], uid: u.i };
    this.unit = unit; this.rig = unitRig(sc, unit, this.sub, GAUNTLET_UNIT_SCALE * FXU * unitSizeFix(sc, unit) * (r ? 1.12 : 1));
    const v = this.rig?.view, tx = v?.pad?.tex ?? v?.sprite?.texture; tx?.setFilter?.(Phaser.Textures.FilterMode.LINEAR);   // 작게 보일 때 자글거리지 않게
    this.top = this.rig?.dot ? Math.max(-120, Math.min(-44, Math.round(v.topY()))) : -64; this.rig?.inst.setFacing(this.face); this.rig?.inst.play('idle', { loop: true }); this.tag.setText(u.lv >= 6 ? '★' : String(u.lv)); const w = Math.max(40, Math.min(76, -this.top * 0.62)); this.shadow.setSize(w, w * 0.3); this.drawRing(w);
  }
  drawRing(w) { const g = this.ring, col = TEAM[this.u.side]; g.clear(); g.lineStyle(3, 0x120a1e, 0.55).strokeEllipse(0, 1, w + 14, (w + 14) * 0.34); g.lineStyle(2, col, 0.95).strokeEllipse(0, 0, w + 14, (w + 14) * 0.34); if (this.u.lv >= 6) g.lineStyle(1, 0xffffff, 0.7).strokeEllipse(0, 0, w + 6, (w + 6) * 0.34); }
  /** 규칙 한 칸이 끝날 때마다: 앞뒤 자리를 기억해 그 사이를 이어 그림 */
  snap(jump = false) { this.x0 = jump ? this.u.x : this.x1; this.y0 = jump ? this.u.y : this.y1; this.x1 = this.u.x; this.y1 = this.u.y; }
  play(k, o) { const r = this.rig?.inst; if (!r) return; if (k === 'atk') { playAttack(r, (this.n = (this.n ?? 0) + 1) % 3 ? 'a1' : 'a2'); r.timeScale = 1.5; this.busy = 0.34; } else if (k === 'cast') { playAttack(r, this.stage === 'spirit' || this.u.mix ? 'el' : 'a2'); r.timeScale = 1.25; this.busy = o?.dur ? o.dur + 0.25 : 0.5; } else if (k === 'ult') { const u = r.ultClip?.(this.u.sp); if (u) { r.play(u); r.timeScale = 1.6; } else playAttack(r, 'ult'); this.busy = 1.1; } else if (r.anims[k]) { r.play(k, o); r.timeScale = 1; } }
  hit(big) { const r = this.rig?.inst; r?.hitFlash?.(big ? 0.13 : 0.08); if (big && this.busy <= 0 && r?.anims.hit) { r.play('hit'); r.timeScale = 1.2; this.busy = 0.22; } this.kick = big ? 1 : 0.4; }
  tick(dt, k, vis) {
    const u = this.u, c = this.c, r = this.rig?.inst; if (this.falling) return; const x = this.x0 + (this.x1 - this.x0) * k, y = this.y0 + (this.y1 - this.y0) * k, alive = up(u);
    c.setPosition(x, y).setDepth(this.spot ? 905 : 100 + y); this.busy = Math.max(0, this.busy - dt); if (u.f !== this.face) { this.face = u.f; r?.setFacing(u.f); }
    // 뜀: 날려감·뛰어들기·날아다님
    const a = u.act; let h = this.air ? this.air + 4 * Math.sin(this.sc.time.now / 260 + u.i) : 0; if (a && (a.k === 'fly' || (a.k === 'dash' && !a.hop))) h += Math.sin(Math.PI * Math.min(1, a.t / a.dur)) * (a.k === 'fly' ? 34 : a.big ? 44 : 20); this.hop += (h - this.hop) * Math.min(1, dt * 18); this.kick = Math.max(0, (this.kick ?? 0) - dt * 6); this.sub.setPosition(this.kick ? -u.f * 5 * this.kick : 0, -this.hop); this.shadow.setAlpha(0.42 - Math.min(0.2, this.hop / 240));
    if (!alive) { if (!this.down) { this.down = 0.01; r?.play('down'); if (r) r.timeScale = 1; } this.down += dt; c.setAlpha(this.down < 0.9 ? 1 : Math.max(0, 1 - (this.down - 0.9) / 0.5)); this.tag.setVisible(false); this.st.setVisible(false); } else {
      if (this.down) { this.down = 0; this.tag.setVisible(true); r?.play('idle', { loop: true }); this.busy = 0; }
      c.setAlpha(u.hide > 0 ? 0.35 : vis ? 1 : 0.62); this.sub.setAlpha(u.inv > 0 ? 0.55 : 1);
      if (r && this.busy <= 0) { const run = a?.k === 'dash' || u.mv > 20, w = u.stun > 0 ? 'idle' : run ? (r.anims.run ? 'run' : 'move') : 'idle'; if (r.motion !== w) r.play(w, { loop: true }); r.timeScale = u.stun > 0 ? 0.25 : run ? 1.15 : 1; }
      const lv = u.lv >= 6 ? '★' : String(u.lv); if (this.tag.text !== lv) this.tag.setText(lv); this.tag.setY(this.top - this.hop - 4);
      const s = (u.stun > 0 ? (u.cc === 'stone' ? '🪨' : u.cc === 'charm' ? '💗' : '💫') : u.root > 0 ? '⛓' : '') + (u.tauntT > 0 ? '💢' : '') + (u.shT > 0 && u.sh > 0 || u.guardT > 0 ? '🛡' : '') + (u.powT > 0 ? '⚔' : '') + (u.dotT > 0 ? '🔥' : ''); if (this.st.text !== s) this.st.setText(s); this.st.setVisible(!!s).setY(this.top - this.hop - 24);
    }
    this.rig?.view.update(dt * (this.sc.fxRate ?? 1));
  }
  fall() { this.falling = true; const sc = this.sc; this.tag.setVisible(false); this.st.setVisible(false); this.shadow.setVisible(false); this.ring.setVisible(false); this.c.setDepth(this.c.y > 520 ? 96 : 20); sc.tweens.add({ targets: this.c, y: this.c.y + 190, scale: 0.35, angle: this.face * 150, alpha: 0, duration: 900, ease: 'Quad.in' }); }
  rise() { this.falling = false; this.down = 0; this.sc.tweens.killTweensOf(this.c); this.c.setScale(1).setAngle(0).setAlpha(1); this.shadow.setVisible(true); this.ring.setVisible(true); this.tag.setVisible(true); this.snap(true); this.x0 = this.x1; this.y0 = this.y1; }
  /** 예전 몸 그림판은 조금 뒤에 지움(분신이 아직 그 그림을 쓰고 있을 수 있음) */
  drop(p) { const k = this.pads?.indexOf(p) ?? -1; if (k < 0) return; this.pads.splice(k, 1); this.sc.pfx?.forget(p.key); p.destroy?.(); }
  destroy() { for (const p of [...(this.pads ?? [])]) this.drop(p); { const p = this.rig?.view?.pad; if (p) { this.sc.pfx?.forget(p.key); p.destroy(); } } this.c.destroy(); }
  get ink() { return INK[this.u.sp]; }
}
