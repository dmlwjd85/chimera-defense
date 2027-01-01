// 성벽과 차원문의 체력(2026-12-27 "성벽이랑 차원문 체력 표시해줘"). 두 문 바로 아래에 이름 · 막대 · 숫자.
import { baseState, orderBase } from '../logic/bases.js';
import { drawGateHit } from './siegeStage.js';
import { LANES } from '../logic/lineup.js';
import { TXT, PAL } from './tokens.js';
import { gateValues } from '../logic/gateView.js';
import { style, pxBox } from './ui.js';

const W = 196, H = 24, AT = { u: { x: 112, y: 463 }, e: { x: 1156, y: 506 } };
const COL = { u: [0xffc93c, 0xff6b4a], e: [0xa25cf0, 0xff7ae0] };

export class GateBars {
  constructor(sc) {
    this.sc = sc; this.g = sc.add.graphics().setDepth(1395); this.on = false; this.end = 0; this.now = { u: null, e: null };
    const ph = sc.phone, mk = (k) => ({ name: sc.add.text(0, 0, k === 'u' ? '성벽' : '차원문', style(ph ? 23 : 20, k === 'u' ? '#ffdf7a' : '#e6ccff', { fontStyle: 'bold', stroke: '#140c22', strokeThickness: 5 })).setOrigin(0, 1).setDepth(1396), num: sc.add.text(0, 0, '', style(ph ? 18 : 16, '#ffffff', { stroke: '#140c22', strokeThickness: 4 })).setOrigin(0.5).setDepth(1396), pct: sc.add.text(0, 0, '', style(ph ? 21 : 18, '#ffffff', { stroke: '#140c22', strokeThickness: 5 })).setOrigin(1, 1).setDepth(1396), lag: 1, f: 1, shake: 0 });
    this.side = { u: mk('u'), e: mk('e') };
    for (const k of ['u','e']) {
      const p=AT[k];
      this.side[k].tap=sc.add.zone(p.x,p.y,W+8,68).setDepth(1397).setInteractive({useHandCursor:true})
        .on('pointerdown',(pointer,x,y,event)=>{
          event?.stopPropagation?.();
          if (!this.on || sc.opening || sc.modalOpen || sc.detailHold || sc.lessonHold) return;
          const s=sc.state;
          if (!orderBase(s,k)) return;
          const b=baseState(s);
          sc.toast(!b.target ? '본진 지시 해제' : k==='u' ? '성벽 방어 · 적의 침투를 막아요' :
            s.hanta ? '차원문 공격 · 전선을 밀어요' : '차원문 공격 · 빈 길을 찾아요', k==='u'?TXT.gold:TXT.magic);
        });
    }
    this.show(false);
  }
  show(on) { this.on = on; this.g.setVisible(on); for (const k of ['u', 'e']) for (const o of [this.side[k].name, this.side[k].num, this.side[k].pct,this.side[k].tap]) o.setVisible(on); }
  onEvent(ev) {
    if (ev.type==='encStart') this.reset();
    const sc=this.sc;
    if (!sc.state.fronts?.bases) return;
    if (ev.type==='baseThreat') sc.ticker(LANES[ev.lane]+' 길 침투! 성벽을 눌러 막아요', TXT.danger);
    if (ev.type==='gateHit') drawGateHit(sc,ev);
    if (ev.type==='gateDown') {
      const {x,y}=AT[ev.side], color=ev.side==='e'?PAL.magic:PAL.gold;
      sc.cameras.main.shake(370,.009);
      for (let i=0;i<5;i++) sc.time.delayedCall(180+i*66,()=>{
        sc.fx.impact?.(x+Math.sin(i*2)*46,y-145+i*38,color,1.4);
        sc.fx.burst?.('shard',x,y-70,6,color);
      });
    }
  }
  /** 다음 교전: 막대를 지금 값에서 바로 시작 */
  reset() { const v = gateValues(this.sc.state); if (v) for (const k of ['u', 'e']) { this.side[k].lag = this.side[k].f = v[k].f; this.side[k].shake = 0; } }
  update(dt) {
    const sc = this.sc, s = sc.state, v = gateValues(s), fight = s?.phase === 'fight'; if (fight) this.end = sc.time.now + 1500;
    const on = !!v && (fight || sc.time.now < this.end && !!sc.closing) && !sc.opening; if (on !== this.on) { if (on && !this.on) this.reset(); this.show(on); } if (!on) return;
    const g = this.g.clear(), b = baseState(s), t = sc.time.now / 1000;
    for (const k of ['u', 'e']) {
      const q = this.side[k], d = v[k]; if (d.f < q.f - 0.0005) q.shake = 1; q.f = d.f; q.lag = Math.max(d.f, q.lag - dt * 0.32); q.shake = Math.max(0, q.shake - dt * 2.6);
      const selected=b.target===k;
      const danger = k==='u' && (b.runners?.e || b.sneak?.e?.seen && b.sneak.e.phase!=='back' || b.siegers?.e.size);
      // Keep the order visible through the whole direct-fire countdown.
      const direct=k==='u' && b.volley?.key==='guard' && !b.volley.enraged;
      const label = direct ? (selected ? '방어 중' : '성벽 방어') :
        k==='u' ? (danger && !selected ? '성벽 위험!' : '성벽 방어') : '차원문 공격';
      const color = danger ? TXT.danger : selected ? TXT.jade : k==='u' ? TXT.gold : TXT.magic;
      if (q.name.style.color!==color) q.name.setColor(color);
      if (q.name.text!==label) q.name.setText(label);
      const low = d.f <= 0.34, jx = q.shake > 0 ? Math.round(Math.sin(t * 60) * 5 * q.shake) : 0, x = AT[k].x - W / 2 + jx, y = AT[k].y, fw = Math.round((W - 6) * d.f), lw = Math.round((W - 6) * q.lag);
      g.fillStyle(selected?PAL.jade:PAL.ink, 0.98); pxBox(g, x - 3, y - 3, W + 6, H + 6, 4); g.fillStyle(low ? 0x8a2a35 : 0x3a2f52, 1).fillRect(x + 3, y + 3, W - 6, H - 6);
      if (lw > fw) g.fillStyle(0xffffff, 0.9).fillRect(x + 3, y + 3, lw, H - 6);
      if (fw > 0) g.fillStyle(low && Math.sin(t * 8) > 0 ? COL[k][1] : low ? 0xffa08a : COL[k][0], 1).fillRect(x + 3, y + 3, fw, H - 6).fillStyle(0xffffff, 0.34).fillRect(x + 3, y + 3, fw, 4).fillStyle(0x000000, 0.18).fillRect(x + 3, y + H - 7, fw, 4);
      g.fillStyle(0x140c22, 0.75); for (const c of d.cuts) g.fillRect(Math.round(x + 3 + (W - 6) * c) - 1, y + 3, 2, H - 6);
      q.name.setPosition(x - 1, y - 1); q.num.setPosition(x + W / 2, y + H / 2); if (q.num.text !== d.text) q.num.setText(d.text);
      // 글자는 필요할 때만(2026-12-30): 이름은 교전 첫머리·위험할 때·지시했을 때, 숫자는 맞고 있을 때, %는 다친 뒤부터
      if (q.shake > 0.9) q.seen = sc.time.now + 2200; q.name.setVisible(direct || selected || !!danger || s.encTime < 2.2); q.num.setVisible((q.seen ?? 0) > sc.time.now); q.pct.setVisible(d.f < 0.995);
      const pc = `${Math.ceil(d.f * 100)}%`; q.pct.setPosition(x + W + 1, y - 1); if (q.pct.text !== pc) q.pct.setText(pc);
    }
  }
}
