// 하늘섬 화면 위 판(2026-12-26): 점수판(초상화 다섯씩·체력·성장·돌아오는 시간) · 이길 확률 줄 · 처치 소식 · 중계석 · 훈수 창.
// 모두 카메라 확대와 상관없이 제자리(ProScene.ui로 만든 것만 uiCam에 보임).
import { button, panel, cardImage, speciesImage, style, titleStyle, dotIcon, pxBox, drawPanel } from '../ui.js';
import { unitToken } from '../ui.js';
import { sfx } from '../sfx.js';
import { vibe } from '../feel.js';
import { phoneLayout } from '../../logic/reading.js';
import { TEAM, TEAM_TXT } from './proUnit.js';
import { up } from '../../logic/pro/sim.js';
import { T } from '../../logic/pro/kit.js';
const D0 = 2000, PW = 58, INKT = { stroke: '#120a18', strokeThickness: 4 };
export const GRADE = [{ t: '아쉬운 수', c: '#ff9c8a', i: '😣' }, { t: '괜찮은 수', c: '#d8e4f0', i: '👍' }, { t: '좋은 훈수', c: '#9cff6b', i: '⭐' }, { t: '신의 한 수!', c: '#ffd84d', i: '👑' }];
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export class ProHud {
  constructor(sc) {
    this.sc = sc; this.feed = []; const S = sc.S;
    // 점수판
    this.back = panel(sc, 176, 4, 928, 82, { depth: D0, alpha: 0.9, plain: true }); this.g = sc.add.graphics().setDepth(D0 + 3);
    this.time = sc.add.text(640, 24, '0:00', titleStyle(28)).setOrigin(0.5).setDepth(D0 + 4);
    this.kill = [0, 1].map((s) => sc.add.text(640 + (s ? 62 : -62), 25, '0', titleStyle(32, TEAM_TXT[s])).setOrigin(0.5).setDepth(D0 + 4));
    this.pc = [0, 1].map((s) => sc.add.text(640 + (s ? 78 : -78), 66, '', style(18, TEAM_TXT[s], INKT)).setOrigin(s ? 1 : 0, 0.5).setDepth(D0 + 5));
    this.nm = [0, 1].map((s) => sc.add.text(s ? 1100 : 180, 99, sc.names[s], style(18, TEAM_TXT[s], { ...INKT, backgroundColor: '#1c1024cc', padding: { x: 8, y: 1 } })).setOrigin(s ? 1 : 0, 0.5).setDepth(D0 + 4));
    this.port = S.u.map((u) => this.portrait(u));
    // 중계석
    this.bar = panel(sc, 214, 664, 852, 50, { depth: D0, alpha: 0.86, plain: true }); this.face = null; this.line = sc.add.text(276, 689, '', style(phoneLayout() ? 25 : 22, '#fff8ee', INKT)).setOrigin(0, 0.5).setDepth(D0 + 2);
    this.speedBtn = null; this.bar.setAlpha(0);
  }
  px(u) { const k = u.i % 5; return u.side ? 758 + k * (PW + 10) + PW / 2 : 522 - k * (PW + 10) - PW / 2; }
  portrait(u) {
    const sc = this.sc, x = this.px(u), y = 34, card = cardImage(sc, x - PW / 2, y - 27, PW, 54, { depth: D0 + 1, rim: TEAM[u.side] });
    const p = { u, x, y, card, im: null, lv: sc.add.text(x - PW / 2 + 3, y - 28, '1', style(16, '#ffffff', INKT)).setDepth(D0 + 6), t: sc.add.text(x, y - 2, '', titleStyle(24, '#ffffff')).setOrigin(0.5).setDepth(D0 + 6) }; this.paintPort(p); return p;
  }
  paintPort(p) {
    const sc = this.sc, u = p.u; p.im?.destroy(); const v = sc.V[u.i]?.unit; const im = u.mix && v ? unitToken(sc, { ...v, stats: v.stats ?? {} }, sc.D).setPosition(p.x, p.y - 2).setScale(0.62) : speciesImage(sc, u.sp, u.lv >= 6 ? 'spirit' : 'adult', p.x, p.y - 2, 48);
    p.im = im?.setDepth(D0 + 2) ?? null; if (p.im && u.side && p.im.setFlipX) p.im.setFlipX(true);
  }
  refresh(u) { sc_ui(this.sc, () => this.paintPort(this.port[u.i])); }
  /** 매 장면: 숫자와 막대 */
  tick(p) {
    const { sc } = this, S = sc.S, g = this.g; g.clear(); const tt = mmss(S.t); if (this.time.text !== tt) this.time.setText(tt); S.team.forEach((t, s) => { const k = String(t.kills); if (this.kill[s].text !== k) this.kill[s].setText(k); });
    // 이길 확률 줄
    this.wp = (this.wp ?? 0.5) + (p - (this.wp ?? 0.5)) * 0.06; const X = 556, W = 168, Y = 48; g.fillStyle(0x120a18, 1); pxBox(g, X - 2, Y - 2, W + 4, 12, 3); g.fillStyle(TEAM[1], 1).fillRect(X, Y, W, 8); g.fillStyle(TEAM[0], 1).fillRect(X, Y, Math.round(W * this.wp), 8); g.fillStyle(0xffffff, 0.35).fillRect(X, Y, W, 2); g.fillStyle(0xffffff, 1).fillRect(X + Math.round(W * this.wp) - 1, Y - 3, 3, 14);
    const a = Math.round(this.wp * 100); [`${a}%`, `${100 - a}%`].forEach((t, s) => { if (this.pc[s].text !== t) this.pc[s].setText(t); });
    for (const q of this.port) {
      const u = q.u, on = up(u), x = q.x - PW / 2 + 4, w = PW - 8, h = on ? Math.max(0, u.hp / u.mhp) : 0, gone = u.dead > 1e5; g.fillStyle(0x120a18, 1).fillRect(x - 1, 64, w + 2, 8); g.fillStyle(h > 0.5 ? 0x5fdc6a : h > 0.25 ? 0xffc23c : 0xff5a4a, 1).fillRect(x, 65, Math.round(w * h), 6); g.fillStyle(0xffffff, 0.35).fillRect(x, 65, Math.round(w * h), 2);
      if (u.lv >= 6) { g.fillStyle(0x120a18, 1).fillRect(x - 1, 73, w + 2, 6); g.fillStyle(u.ult >= 1 ? 0xffe066 : 0x8a7ad0, 1).fillRect(x, 74, Math.round(w * Math.min(1, u.ult)), 4); if (u.ult >= 1 && on) { g.lineStyle(2, 0xffe066, 0.65 + 0.35 * Math.sin(sc.time.now / 140)).strokeRect(q.x - PW / 2 + 1, q.y - 26, PW - 2, 52); } } else { const a0 = T.lv[u.lv - 1], a1 = T.lv[u.lv]; g.fillStyle(0x120a18, 1).fillRect(x - 1, 73, w + 2, 6); g.fillStyle(0x7ac8ff, 1).fillRect(x, 74, Math.round(w * Math.max(0, Math.min(1, (u.xp - a0) / (a1 - a0)))), 4); }
      const lv = u.lv >= 6 ? '★' : String(u.lv); if (q.lvT !== lv) { q.lvT = lv; q.lv.setText(lv); } const t = on ? '' : gone ? '🧬' : u.gone > 0 ? '💨' : u.dead > 0 ? String(Math.ceil(u.dead)) : ''; if (q.t.text !== t) q.t.setText(t); q.im?.setAlpha(on ? 1 : 0.32);
    }
  }
  /** 처치 소식: 점수판 바로 아래 가운데에 셋까지 나란히 */
  killFeed(by, u) {
    const sc = this.sc, y = 112, c = sc.add.container(640, y).setDepth(D0 + 6), face = (v, x) => { const im = speciesImage(sc, v.sp, v.lv >= 6 ? 'spirit' : 'adult', x, -1, 34); if (im) c.add(im); }, ic = (k, x, z) => { const i = dotIcon(sc, k, x, 0, z); if (i) c.add(i); };
    c.add(cardImage(sc, -70, -20, 140, 40, { rim: by ? TEAM[by.side] : 0x8a8a9a })); if (by) face(by, -42); else ic('🏰', -42, 28); ic('⚔', 0, 22); face(u, 42); c.setAlpha(0); this.feed.push({ c, t: 4 }); if (this.feed.length > 3) this.dropFeed(); this.layFeed(); sc.tweens.add({ targets: c, alpha: 1, duration: 160 });
  }
  layFeed() { const n = this.feed.length; this.feed.forEach((f, i) => { f.c.x = 640 + (i - (n - 1) / 2) * 148; }); }
  dropFeed() { this.feed.shift()?.c.destroy(); this.layFeed(); }
  feedTick(dt) { for (const f of this.feed) f.t -= dt; if (this.feed[0]?.t <= 0) this.dropFeed(); }
  say(l) { this.talk = !!l; if (this.ask && l) return; this.sc.tweens.killTweensOf(this.bar); this.sc.tweens.add({ targets: this.bar, alpha: l ? 1 : 0, duration: 140 }); if (!l) { this.line.setText(''); this.face?.setVisible(false); return; } if (this.who !== l.who) { this.who = l.who; this.face?.destroy(); this.face = dotIcon(this.sc, l.who === 'owl' ? '🦉' : '🐿', 246, 688, 40)?.setDepth(D0 + 2) ?? null; } this.face?.setVisible(true).setY(688); if (this.face) this.sc.tweens.add({ targets: this.face, y: 682, duration: 90, yoyo: true }); this.line.setText(l.text).setScale(1).setColor(l.pri >= 5 ? '#ffe066' : l.pri >= 4 ? '#ffeccc' : '#fff8ee'); const k = Math.min(1, 776 / Math.max(1, this.line.width)); this.line.setScale(k); }
  /** 화면 가운데 큰 글자 */
  banner(text, sub = '', col = '#ffe9b8', hold = 1100) {
    const sc = this.sc; this.bn?.forEach((o) => o.destroy()); const a = sc.add.text(640, 176, text, titleStyle(46, col, { strokeThickness: 8 })).setOrigin(0.5).setDepth(D0 + 30).setScale(1.5).setAlpha(0), b = sub ? sc.add.text(640, 218, sub, style(22, '#fff8ee', INKT)).setOrigin(0.5).setDepth(D0 + 30).setAlpha(0) : null; this.bn = [a, b].filter(Boolean);
    sc.tweens.add({ targets: a, scale: 1, alpha: 1, duration: 170, ease: 'Back.out' }); if (b) sc.tweens.add({ targets: b, alpha: 1, duration: 160, delay: 120 }); sc.tweens.add({ targets: this.bn, alpha: 0, y: '-=14', duration: 260, delay: hold, onComplete: (_, T) => T.forEach((o) => o.destroy()) });
  }
  /** 필살기 이름표: 쓰는 편 쪽 옆에서 미끄러져 들어옴(가운데 싸움은 안 가림) */
  ultCard(u, name, who) {
    const sc = this.sc, L = (this.ults ??= []); const s = u.side, y = 144 + L.filter((q) => q.s === s).length * 74, x = s ? 1280 : 0, d = s ? -1 : 1, c = sc.add.container(x - d * 330, y).setDepth(D0 + 20), g = sc.add.graphics(); drawPanel(g, s ? -300 : -10, -32, 310, 64, { stroke: TEAM[s] }); c.add(g); const im = speciesImage(sc, u.sp, 'spirit', d * 44, 0, 62); if (im) c.add(im.setFlipX(!!s)); c.add([sc.add.text(d * 84, -15, who, style(18, TEAM_TXT[s], INKT)).setOrigin(s ? 1 : 0, 0.5), sc.add.text(d * 84, 11, name, titleStyle(26, '#ffe066')).setOrigin(s ? 1 : 0, 0.5)]); { const t = c.list.at(-1); t.setScale(Math.min(1, 206 / t.width)); }
    const row = { s, c }; L.push(row); sc.tweens.add({ targets: c, x, duration: 160, ease: 'Cubic.out' }); sc.tweens.add({ targets: c, x: x - d * 330, duration: 200, delay: 1500, onComplete: () => { c.destroy(); L.splice(L.indexOf(row), 1); } });
  }
  // ---------- 훈수 ----------
  /** 훈수 창 열기. onPick(번호) */
  openAsk(a, me, onPick, sec, note = null) {
    const sc = this.sc, o = [], ph = phoneLayout() ? 3 : 0, n = a.opts[me].length, w = 392, gap = 14, x0 = 640 - (n * w + (n - 1) * gap) / 2; this.closeAsk(); this.bn?.forEach((q) => q.destroy()); this.bn = null; [this.bar, this.line, this.face].forEach((q) => { if (q?.scene) { sc.tweens.killTweensOf(q); q.setAlpha(0); } }); const A = (this.ask = { a, me, o, cards: [], sec, left: sec, done: false });
    o.push(sc.add.rectangle(640, 560, 1280, 330, 0x120a18, 0.5).setDepth(D0 + 40)); o.push(sc.add.rectangle(640, 360, 1280, 720, 0, 0.001).setDepth(D0 + 39).setInteractive());
    o.push(sc.add.text(640, 418, `📣 훈수 타임!  ${a.title[me]}`, titleStyle(32, '#ffe066')).setOrigin(0.5).setDepth(D0 + 42)); if (note) o.push(sc.add.text(640, 452, note, style(20 + ph, '#bfe6ff', INKT)).setOrigin(0.5).setDepth(D0 + 42));
    A.g = sc.add.graphics().setDepth(D0 + 42); o.push(A.g);
    a.opts[me].forEach((q, i) => {
      const x = x0 + i * (w + gap) + w / 2, y = 572, C = { x, y, w, h: 176, o: [] }, add = (z) => { C.o.push(z); o.push(z); return z; }; C.card = add(cardImage(sc, x - w / 2, y - 88, w, 176, { depth: D0 + 41, rim: 0xffd35a }));
      const ic = dotIcon(sc, q.icon, x - w / 2 + 42, y - 48, 52); if (ic) add(ic.setDepth(D0 + 42)); const t = add(sc.add.text(x - w / 2 + 78, y - 48, q.name, titleStyle(28, '#fff3d6')).setOrigin(0, 0.5).setDepth(D0 + 42)); t.setScale(Math.min(1, (w - 92) / t.width));
      add(sc.add.text(x, y + 18, q.line, style(21 + ph, '#f0e2cc', { align: 'center', wordWrap: { width: w - 34, useAdvancedWrap: true } })).setOrigin(0.5).setDepth(D0 + 42)); C.pc = add(sc.add.text(x, y + 68, '', style(20 + ph, '#9fe0ff', INKT)).setOrigin(0.5).setDepth(D0 + 42));
      const z = add(sc.add.zone(x, y, w, 176).setDepth(D0 + 43).setInteractive({ useHandCursor: true })); z.on('pointerdown', () => { if (A.done) return; A.done = true; A.pick = i; sfx('click'); vibe(15); this.mark(i); onPick(i); }); A.cards.push(C);
      for (const q2 of C.o) if (q2.setY) { const y1 = q2.y; q2.y = y1 + 60; sc.tweens.add({ targets: q2, y: y1, duration: 220, delay: i * 50, ease: 'Back.out' }); }
    }); sfx('levelup', -4);
  }
  mark(i) { this.ask?.cards.forEach((C, k) => C.o.forEach((q) => q.setAlpha && this.sc.tweens.add({ targets: q, alpha: k === i ? 1 : 0.38, duration: 140 }))); }
  askTick(dt) { const A = this.ask; if (!A) return false; if (!A.done) A.left = Math.max(0, A.left - dt); const k = A.left / A.sec; A.g.clear(); if (A.done) return false; A.g.fillStyle(0x120a18, 0.9); pxBox(A.g, 380, 466, 520, 12, 3); A.g.fillStyle(k > 0.3 ? 0xffd35a : 0xff6a4a, 1).fillRect(383, 469, Math.round(514 * k), 6); return A.left <= 0; }
  /** 고른 뒤: 수마다 이길 확률과 내 수의 등급 */
  reveal(v, i, gr, foeName) {
    const A = this.ask, sc = this.sc; if (!A) return; const G = GRADE[gr], b = v.indexOf(Math.max(...v)); A.cards.forEach((C, k) => C.pc.setText(`이길 확률 ${Math.round(v[k] * 100)}%${k === b ? ' 👑' : ''}`).setColor(k === b ? '#ffe066' : '#9fe0ff').setAlpha(1));
    const C = A.cards[i], t = sc.add.text(C.x, C.y - 112, `${G.i} ${G.t}`, titleStyle(gr === 3 ? 44 : 34, G.c, { strokeThickness: 7 })).setOrigin(0.5).setDepth(D0 + 45).setScale(1.7).setAlpha(0); A.o.push(t); sc.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 190, ease: 'Back.out' }); if (foeName) A.o.push(sc.add.text(640, 676, `상대의 훈수: ${foeName}`, style(20, TEAM_TXT[1 - A.me], INKT)).setOrigin(0.5).setDepth(D0 + 45)); sfx(gr >= 2 ? 'evolve' : gr === 1 ? 'click' : 'down'); if (gr === 3) vibe([20, 40, 60]);
  }
  wait(text) { const A = this.ask; if (A && !A.w) { A.w = this.sc.add.text(640, 676, text, style(20, '#ffe6b0', INKT)).setOrigin(0.5).setDepth(D0 + 45); A.o.push(A.w); } }
  closeAsk() { this.line.setText('').setAlpha(1); this.face?.setVisible(false).setAlpha(1); this.talk = false; this.ask?.o.forEach((q) => { this.sc.tweens.killTweensOf(q); q.destroy(); }); this.ask = null; }
  speed(label, on) { this.speedBtn?.destroy?.(); this.speedBtn = button(this.sc, 1220, 34, 96, 48, label, on, { depth: D0 + 5, size: 20, variant: 'secondary' }); return this.speedBtn; }
}
/** 이 안에서 만든 그림은 화면 위 판(카메라 확대와 상관없음) */
export function sc_ui(sc, fn) { const was = sc.uiOn; sc.uiOn = true; try { return fn(); } finally { sc.uiOn = was; } }
