import { worldStatus } from '../logic/worldBattle.js';
// 싸울 때 화면 비우기(2026-12-28 그래픽 제안 2번 "싸울 때 판 걷어내기"). 지금은 한타 전장에서만 켬.
//  남기는 것: 교전·난이도 · 남은 시간 · 전선 막대 하나(보스 교전은 보스 체력) · 생명과 금화 · 누를 단추. 판(바탕)은 안 그리고 위아래에 옅은 그늘만 둠.
//  성벽·차원문 체력은 문 바로 아래에(gateBars.js), 힘싸움과 전황은 전선 막대의 바늘 하나로. 소리·음악·안내는 ⏸ 안에 있고, 딜 미터는 📊 단추로 켜고 끔.
import { dotIcon, pxBox, style } from './ui.js';

const INK = 0x140c22, GOLD = 0xffc93c, PURPLE = 0xa25cf0, WHITE = '#ffffff', WARM = '#ffe066', RED = '#ff9a8a';
const ease = (a, b, k) => a + (b - a) * k;

export class FightHud {
  constructor(sc) {
    this.sc = sc; this.on = false; const ph = sc.phone; this.F = ph ? { x: 640, y: 71, w: 430, h: 18, ty: 28, wy: 101 } : { x: 640, y: 55, w: 380, h: 14, ty: 24, wy: 80 };
    const key = 'hud-shade'; if (!sc.textures.exists(key)) { const t = sc.textures.createCanvas(key, 5, 63), c = t.getContext(), g = c.createLinearGradient(0, 0, 0, 63);      // 2의 거듭제곱이 아닌 크기: 가장자리가 반대쪽과 이어져 줄이 생기지 않음
      g.addColorStop(0, 'rgba(10,7,22,0)'); g.addColorStop(.45, 'rgba(10,7,22,.42)'); g.addColorStop(1, 'rgba(10,7,22,.9)'); c.fillStyle = g; c.fillRect(0, 0, 5, 63); t.refresh(); t.setFilter(0); }
    this.shade = [sc.add.image(640, 0, key).setOrigin(.5, 0).setDisplaySize(1280, ph ? 108 : 92).setFlipY(true).setAlpha(.8), sc.add.image(640, 720, key).setOrigin(.5, 1).setDisplaySize(1280, 138)].map((o) => o.setDepth(1793).setVisible(false));
    this.g = sc.add.graphics().setDepth(1803); const { x, y, w } = this.F, s = ph ? 30 : 24;
    this.icons = [dotIcon(sc, '🏰', x - w / 2 - s * .72, y - 2, s), dotIcon(sc, '🌀', x + w / 2 + s * .72, y - 1, s)].map((o) => o?.setDepth(1804).setVisible(false));
    this.word = sc.add.text(x, this.F.wy, '', style(ph ? 24 : 17, WHITE, { stroke: '#140c22', strokeThickness: 5 })).setOrigin(.5).setDepth(1804).setVisible(false);
    this.k = .5; this.pace = 0; this.said = '';
  }
  /** 싸우는 동안 안 그리는 판과 글 */
  hidden() { const s = this.sc; return [s.topG, s.statusG, s.timeBg, s.timeBar, s.flowG, s.flowL, s.flowR, s.flowTitle, s.bottom, s.spellG, s.pressureHint, s.hantaStage?.siege.bars, ...(s.relicStrip ?? [])]; }
  /** 판을 걷거나 되돌림 */
  flip(on) {
    const s = this.sc; this.on = on; for (const o of [...this.shade, this.word]) o.setVisible(on); this.g.clear(); for (const b of [s.helpBtn, s.musicBtn, s.muteBtn]) b?.setVisible(!on);
    this.home ??= [s.timeText.x, s.timeText.y]; s.timeText.setPosition(...(on ? [this.F.x, this.F.ty] : this.home)); this.k = .5; this.pace = 0; this.sayAt = 0;
    if (!on) { for (const o of [s.topG, ...(s.relicStrip ?? [])]) o?.setVisible(true); s.pressureKey = null; for (const o of this.icons) o?.setVisible(false); }
  }
  /** 한 장면마다(updateHud의 맨 끝). dt = 실제 초 */
  update(dt) {
    const s = this.sc, st = s.state, h = st?.hanta, fin = this.on && st?.phase !== 'fight' && !!s.finaleOn?.(), on = fin || (st?.phase === 'fight' && !!h); if (on !== this.on) this.flip(on);
    if (fin !== !!this.fin) { this.fin = fin; for (const o of [s.hudEnc, s.hudMode, s.modeBg]) o?.setVisible(!fin); if (fin && s.fx?._banner) { for (const o of s.fx._banner) { s.tweens.killTweensOf(o); o.destroy(); } s.fx._banner = null; } }      // 이긴 순간의 느린 장면: 글자까지 다 비움(다음 교전 이름은 정비 화면에서)
    if (fin) { s.tickQ = []; for (const o of [s.toastT, s.battleTicker]) if (o?.active) o.setVisible(false); }
    if (!on) return; for (const o of this.hidden()) if (o?.visible) o.setVisible(false);
    const g = this.g.clear(), boss = !fin && st.enemies.some((e) => e.hp > 0 && (e.boss || e.eid === st.raidBoss)), show = !fin && !boss && !s.opening; for (const o of [...this.icons, this.word]) if (o && o.visible !== show) o.setVisible(show); if (!show) return;      // 우두머리·보스가 살아 있으면 그 체력 막대가 이 자리에 옴(BattleMotion.drawBoss)
    // 바늘: 전선이 어디까지 밀렸나(−1 성문 ~ 1 차원문) + 지금 힘싸움에서 미는 쪽으로 조금 더
    const L = st.clashes ?? [], push = L.reduce((a, c) => a + c.push, 0) / Math.max(1, L.length), want = Math.max(.04, Math.min(.96, .5 + .43 * (h.line ?? 0) + (L.length ? .07 * push : 0))), was = this.k;
    this.k = ease(this.k, want, 1 - Math.exp(-dt * 5)); this.pace = ease(this.pace, (this.k - was) / Math.max(.001, dt) + push * .02, 1 - Math.exp(-dt * 3));
    const { x, y, w, h: H } = this.F, x0 = x - w / 2, m = Math.round(w * this.k), t = s.time.now / 1000, to = this.pace > .012 ? 1 : this.pace < -.012 ? -1 : 0, X = x0 + m + to * Math.round(1.5 + 1.5 * Math.sin(t * 9));
    g.fillStyle(INK, .92); pxBox(g, x0 - 4, y - H / 2 - 4, w + 8, H + 8, 4);
    g.fillStyle(GOLD, 1).fillRect(x0, y - H / 2, m, H).fillStyle(0xffe79a, 1).fillRect(x0, y - H / 2, m, 4).fillStyle(0xc98a1c, 1).fillRect(x0, y + H / 2 - 4, m, 4);
    g.fillStyle(PURPLE, 1).fillRect(x0 + m, y - H / 2, w - m, H).fillStyle(0xcaa2ff, 1).fillRect(x0 + m, y - H / 2, w - m, 4).fillStyle(0x6a34b4, 1).fillRect(x0 + m, y + H / 2 - 4, w - m, 4);
    g.fillStyle(INK, 1).fillRect(X - 5, y - H / 2 - 7, 10, H + 14).fillStyle(0xffffff, 1).fillRect(X - 3, y - H / 2 - 5, 6, H + 10);
    if (to) for (let i = 0; i < 2; i++) { const a = .4 + .6 * Math.max(0, Math.sin(t * 9 - i * 1.1)), q = X + to * (12 + i * 9); g.fillStyle(0xffffff, a).fillTriangle(q, y - 5, q, y + 5, q + to * 6, y); }
    const [text, col] = this.say(st, h, to); if (text !== this.said && s.time.now > (this.sayAt ?? 0)) { this.said = text; this.sayAt = s.time.now + 700; this.word.setText(text).setColor(col); }
  }
  say(st, h, to) {
    if (h.siegers?.e.size || h.sneak?.e?.phase === 'hit') return ['성문을 막아요!', RED]; if (h.siegers?.u.size) return ['차원문을 쳐요!', WARM];
    if(st.worldFight && st.enemies.some(e=>e.hp>0))return [worldStatus(st,k=>k),WARM];
    if (!st.enemies.some((e) => e.hp > 0)) return ['차원문으로!', WARM]; if (h.beat === 'face') return ['대치 중', WHITE];
    return to > 0 ? ['밀어붙여요!', WARM] : to < 0 ? ['밀려요!', RED] : ['팽팽해요', WHITE];
  }
}
