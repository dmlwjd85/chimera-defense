// 싸우는 동안 누구도 멍하니 서 있지 않게(2026-12-28). 셈은 logic/alert.js, 자세 그림은 rig/alive/poses.js.
//  ① 서 있는 자세: 싸울 때는 낮게 들썩이는 전투 자세(rdy), 기절하면 비틀비틀(dz). 예전에는 기절하면 그 자리에서 그림이 굳었음
//  ② 틈 채우기: 서 있은 지 1초가 되기 전에 잔걸음(눈은 적에게 둔 채 옆걸음·뒷걸음), 땅 긁기, 헛잽, 깡충
//  ③ 반응: 옆에서 친구가 크게 맞거나 쓰러지면 움찔, 적이 쓰러지면 들썩
// 이펙트·소리·글자는 내지 않음(전투가 난잡해지지 않게, 2026-11-28의 '차분한 전투' 그대로)
import { ALERT, TIGHT, Dice, pickStep, pickBit, shockDelay, spacing } from '../logic/alert.js';
const FACE = ['fall', 'toss', 'stagger', 'hit', 'hit2', 'down'], RATE = 1.7;      // 전투 시계가 절반 빠르기라, 몸짓은 그만큼 빨리 돌려야 제 빠르기로 보임
export class Alert {
  constructor(sc) { this.sc = sc; this.dice = new Dice(11); }
  get on() { return this.sc.state?.phase === 'fight' && !this.sc.state.result; }
  /** 얼음에 발이 묶인 것처럼 정말 굳어야 하는가 */
  frozen(v) { return !!this.sc.hantaStage?.ice?.some((q) => q.v === v); }
  /** 자세 정하기(동작을 고르기 전에 매번). 돌려주는 값: 기절해서 비틀거리는 중인가 */
  pose(v, o) {
    const r = v.rig?.inst; if (!r?.stand) return false; const fight = this.on && !v.onBench && !v.dying && !o.down && o.hp > 0, daze = fight && (o.stunLeft ?? 0) > 0.12 && !!r.set?.dz && !v.dive && !this.frozen(v);
    r.stand(!fight ? null : daze ? 'dz' : 'rdy');
    if (daze && r.motion !== 'idle' && !(FACE.includes(r.motion) && !r.finished) && !(v.alphaUntil && r.cur?.clip.alpha && !r.finished)) { v.sumo = null; this.sc.dropGait(v); r.play('idle', { loop: true }); }
    if (fight && r.motion === 'idle' && r.home && !r.gaitLock && r.timeScale !== 1) r.timeScale = 1;
    if (!fight && v.pw) v.pw = null; return daze && r.motion === 'idle';
  }
  /** 서 있는 틈: 다음 몸짓. dt = 전투 시계(멈춤이면 0). 했으면 true */
  fill(v, o, side, dt) {
    const r = v.rig?.inst, sc = this.sc; if (!r?.set?.rdy || !(dt > 0)) return false; if (r.motion !== 'idle') return true;
    const role = side === 'u' ? v.role : o.style, real = (sc.realDt || 0.016) * Math.max(1, sc.speed || 1), foe = this.foe(v, side), near = foe && foe.d < 230;
    if (v.alT == null) v.alT = this.dice.in(ALERT.gap.far) * 0.6; v.alT -= real;
    if (v.bx != null && (v.alC = (v.alC ?? 0.1) - real) <= 0) { v.alC = 0.18; if (spacing(v.bx, v.by, this.others(v), side === 'u' ? sc.big || 1 : 1) < TIGHT && this.step(v, side, role)) { v.alT = this.dice.in(ALERT.gap.far); return true; } }      // 친구와 겹쳐 섰으면 바로 비켜섬
    if (v.alT > 0) return true; v.alT = this.dice.in(role === 'bruiser' ? ALERT.gap.tank : near ? ALERT.gap.near : ALERT.gap.far);
    const touch = foe && foe.d < 165 * (sc.big || 1) && Math.abs(foe.v.c.y - v.c.y) < 64, n = pickBit({ role, touch, last: v.alLast }, (k) => !!r.set[k], this.dice); v.alLast = n;
    if (n === 'step') { if (this.step(v, side, role)) return true; return this.bit(v, r, 'rdy2'); }
    return this.bit(v, r, n, foe);
  }
  bit(v, r, n, foe = null) {
    if (!r.set[n]) return true; v.alBit = n; r.play(n); r.timeScale = n === 'rdy2' || n === 'sh' ? 1 : RATE;      // rdy2·sh·rdy·dz는 그림 쪽에 빠르기가 적혀 있음(aliveData.js)
    if (n === 'jab' && foe) { const dir = Math.sign(foe.v.c.x - v.c.x) || 1; v.lunge = { t: 0, dur: 0.24, reach: dir * 9 }; } return true;
  }
  foe(v, side) { let b = null; for (const f of (side === 'u' ? this.sc.eViews : this.sc.uViews).values()) { if (f.dying || f.onBench || !f.c?.visible || f.c.alpha < 0.6) continue; const d = Math.hypot(f.c.x - v.c.x, (f.c.y - v.c.y) * 1.3); if (!b || d < b.d) b = { v: f, d }; } return b; }
  /** 가까이 있는 이들이 선(또는 가고 있는) 자리 */
  others(v) { const sc = this.sc, L = []; for (const w of [...sc.uViews.values(), ...sc.eViews.values()]) if (w !== v && !w.dying && !w.onBench && w.c?.visible && Math.abs((w.bx ?? w.c.x) - v.bx) < 240) L.push(w.goal ?? [w.bx ?? w.c.x, w.by ?? w.c.y]); return L; }
  /** 잔걸음 한 번: 제자리(baseX·baseY)에서 조금 벗어난 곳을 새 설 자리로 */
  step(v, side, role) {
    const sc = this.sc; if (v.bx == null || v.sneaking || v.tiptoe || v.teamRun) return false; const size = side === 'u' ? sc.big || 1 : 1, hx = (v.wantX ?? v.bx), hy = (v.wantY ?? v.by), others = this.others(v);
    const p = pickStep({ at: [v.bx, v.by], home: [hx, hy], others, face: v.facing || 1, role, size, bounds: sc.laneBounds(v) }, this.dice); if (!p) return false;
    v.pw = [p[0] - hx, p[1] - hy]; return true;
  }
  /** 옆에서 크게 맞았을 때: 서 있던 같은 편이 움찔. kill = 쓰러졌을 때(적은 신나서 들썩) */
  shock(v0, kill = false) {
    if (!this.on || !v0?.c?.scene) return; const sc = this.sc, enemy = !!v0.eRef;
    for (const [L, mate] of [[enemy ? sc.eViews : sc.uViews, true], [enemy ? sc.uViews : sc.eViews, false]]) {
      if (!mate && !kill) continue; for (const v of L.values()) {
        if (v === v0 || v.dying || v.onBench || !v.c?.visible) continue; const ms = shockDelay(Math.hypot(v.c.x - v0.c.x, (v.c.y - v0.c.y) * 1.3)); if (ms == null || (!mate && this.dice.next() > 0.6)) continue;
        sc.time.delayedCall(ms, () => { const r = v.rig?.inst, o = v.eRef ?? v.uRef; if (!this.on || !v.c?.scene || !r?.set?.sh || r.motion !== 'idle' || (o?.stunLeft ?? 0) > 0) return; this.bit(v, r, mate ? 'sh' : this.dice.next() < 0.5 ? 'leap' : 'rdy2'); v.alT = 0.35 + 0.4 * this.dice.next(); });
      }
    }
  }
}
