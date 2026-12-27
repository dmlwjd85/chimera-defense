// 성벽과 차원문의 체력(2026-12-27 "성벽이랑 차원문 체력 표시해줘"). 두 문 바로 아래에 이름 · 막대 · 숫자.
//  성문 대 차원문(siege.js)이 켜진 스테이지: 진짜 체력. 나머지 스테이지: 성벽 = 남은 생명, 차원문 = 보스까지 남은 교전(이길 때마다 한 칸씩 깎임)
import { siegeOn } from '../logic/siege.js';
import { gateValues } from '../logic/gateView.js';
import { style, pxBox } from './ui.js';

const W = 196, H = 24, AT = { u: { x: 112, y: 463 }, e: { x: 1156, y: 506 } };
const COL = { u: [0xffc93c, 0xff6b4a], e: [0xa25cf0, 0xff7ae0] };

export class GateBars {
  constructor(sc) {
    this.sc = sc; this.g = sc.add.graphics().setDepth(1395); this.on = false; this.end = 0; this.now = { u: null, e: null };
    const ph = sc.phone, mk = (k) => ({ name: sc.add.text(0, 0, k === 'u' ? '성벽' : '차원문', style(ph ? 23 : 20, k === 'u' ? '#ffdf7a' : '#e6ccff', { fontStyle: 'bold', stroke: '#140c22', strokeThickness: 5 })).setOrigin(0, 1).setDepth(1396), num: sc.add.text(0, 0, '', style(ph ? 18 : 16, '#ffffff', { stroke: '#140c22', strokeThickness: 4 })).setOrigin(0.5).setDepth(1396), pct: sc.add.text(0, 0, '', style(ph ? 21 : 18, '#ffffff', { stroke: '#140c22', strokeThickness: 5 })).setOrigin(1, 1).setDepth(1396), lag: 1, f: 1, shake: 0 });
    this.side = { u: mk('u'), e: mk('e') }; this.show(false);
  }
  show(on) { this.on = on; this.g.setVisible(on); for (const k of ['u', 'e']) for (const o of [this.side[k].name, this.side[k].num, this.side[k].pct]) o.setVisible(on); }
  /** 다음 교전: 막대를 지금 값에서 바로 시작 */
  reset() { const v = gateValues(this.sc.state); if (v) for (const k of ['u', 'e']) { this.side[k].lag = this.side[k].f = v[k].f; this.side[k].shake = 0; } }
  update(dt) {
    const sc = this.sc, s = sc.state, v = gateValues(s), fight = s?.phase === 'fight'; if (fight) this.end = sc.time.now + 1500;
    const on = !!v && !sc.tut && (fight || sc.time.now < this.end && !!sc.closing) && !sc.opening; if (on !== this.on) { if (on && !this.on) this.reset(); this.show(on); } if (!on) return;
    const g = this.g.clear(), siege = siegeOn(s), t = sc.time.now / 1000;
    for (const k of ['u', 'e']) {
      const q = this.side[k], d = v[k]; if (d.f < q.f - 0.0005) q.shake = 1; q.f = d.f; q.lag = Math.max(d.f, q.lag - dt * 0.32); q.shake = Math.max(0, q.shake - dt * 2.6);
      const low = d.f <= 0.34 && (siege || k === 'u'), jx = q.shake > 0 ? Math.round(Math.sin(t * 60) * 5 * q.shake) : 0, x = AT[k].x - W / 2 + jx, y = AT[k].y, fw = Math.round((W - 6) * d.f), lw = Math.round((W - 6) * q.lag);
      g.fillStyle(0x140c22, 0.94); pxBox(g, x - 3, y - 3, W + 6, H + 6, 4); g.fillStyle(low ? 0x8a2a35 : 0x3a2f52, 1).fillRect(x + 3, y + 3, W - 6, H - 6);
      if (lw > fw) g.fillStyle(0xffffff, 0.9).fillRect(x + 3, y + 3, lw, H - 6);
      if (fw > 0) g.fillStyle(low && Math.sin(t * 8) > 0 ? COL[k][1] : low ? 0xffa08a : COL[k][0], 1).fillRect(x + 3, y + 3, fw, H - 6).fillStyle(0xffffff, 0.34).fillRect(x + 3, y + 3, fw, 4).fillStyle(0x000000, 0.18).fillRect(x + 3, y + H - 7, fw, 4);
      g.fillStyle(0x140c22, 0.75); for (const c of d.cuts) g.fillRect(Math.round(x + 3 + (W - 6) * c) - 1, y + 3, 2, H - 6);
      q.name.setPosition(x - 1, y - 1); q.num.setPosition(x + W / 2, y + H / 2); if (q.num.text !== d.text) q.num.setText(d.text);
      const pc = siege && !(k === 'e' && s.hanta.bossEid != null) ? `${Math.ceil(d.f * 100)}%` : ''; q.pct.setPosition(x + W + 1, y - 1); if (q.pct.text !== pc) q.pct.setText(pc);
    }
  }
}
