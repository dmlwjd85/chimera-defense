// 싸우며 크기 화면(2026-12-26): 교전이 끝나면 누가 무슨 일을 해서 얼마나 컸는지 한 장으로 보여 주고(경험치 막대가 차오름 → 다 차면 그 자리에서 자람),
// 정비 때는 발밑에 경험치 막대를 둠. 규칙은 logic/growth.js, 줄 정보는 state.xpLast.
import { button, panel, cardImage, speciesImage, style, titleStyle, pxBox, twinkle } from './ui.js';
import { PAL, TXT } from './tokens.js';
import { JOBS, xpCfg } from '../logic/growth.js';
import { phoneLayout } from '../logic/reading.js';
import { sfx } from './sfx.js';

const NEXT_NAME = { teen: '성장기', adult: '성체' }, JOB_COL = { tank: 0x6fb8ff, deal: 0xff9a4a, aid: 0x6fe08a }, JOB_TXT = { tank: '#9fd0ff', deal: '#ffbe85', aid: '#9cf0ae' };
const fmt = (n) => Math.round(n).toLocaleString('ko-KR');

/** 도트 경험치 막대. set(0~1, 글자, 색) */
export function xpBar(scene, w = 84, h = 16, size = 14) {
  const g = scene.add.graphics(), t = scene.add.text(0, 0, '', style(size, '#ffffff', { stroke: '#1a1020', strokeThickness: 3 })).setOrigin(0.5), c = scene.add.container(0, 0, [g, t]); let was = '';
  c.set = (p, label = '', col = 0xffc24a) => {
    const q = Math.max(0, Math.min(1, p)), key = `${Math.round(q * w)}|${col}`; if (t.text !== label) t.setText(label); if (key === was) return c; was = key;
    const x = -w / 2, y = -h / 2, f = Math.round((w - 4) * q); g.clear(); g.fillStyle(0x120c1c, 0.95); pxBox(g, x, y, w, h, 3); g.fillStyle(0x3a2c4a, 1).fillRect(x + 2, y + 2, w - 4, h - 4);
    if (f > 0) { g.fillStyle(col, 1).fillRect(x + 2, y + 2, f, h - 4); g.fillStyle(0xffffff, 0.45).fillRect(x + 2, y + 2, f, Math.max(2, Math.round(h * 0.18))); g.fillStyle(0x000000, 0.22).fillRect(x + 2, y + h - 2 - Math.max(2, Math.round(h * 0.2)), f, Math.max(2, Math.round(h * 0.2))); if (q < 1) g.fillStyle(0xffffff, 0.9).fillRect(x + 1 + f, y + 2, 2, h - 4); }
    return c;
  };
  return c.set(0);
}

/** 성장 카드. rows = state.xpLast, more() = 자세한 기록 열기. 닫는 함수를 돌려줌 */
export function showGrowthCard(sc, rows, { win = true, depth = 3300, auto = null, more = null, onClose = null, seen = false } = {}) {
  const list = rows.slice(0, 7); if (!list.length) return null;
  const objs = [], tws = [], add = (o) => { objs.push(o); return o; }; let open = true;
  const ph = phoneLayout(), RH = Math.min(ph ? 84 : 76, 470 / list.length), W = 820, H = 176 + RH * list.length, X = 640 - W / 2, Y = Math.max(20, 360 - H / 2);
  const close = () => { if (!open) return; open = false; tws.forEach((t) => t?.remove?.()); objs.forEach((o) => o.destroy()); onClose?.(); };
  const later = (ms, fn) => tws.push(sc.time.delayedCall(ms, () => open && fn()));
  add(sc.add.rectangle(640, 360, 1280, 720, PAL.shade, 0.62).setDepth(depth).setInteractive()).on('pointerup', close);
  add(panel(sc, X, Y, W, H, { depth: depth + 1, alpha: 1 })); add(sc.add.zone(640, Y + H / 2, W, H).setDepth(depth + 1).setInteractive());
  add(sc.add.text(640, Y + 42, win ? '싸우며 자랐어요!' : '졌지만 배운 게 있어요', titleStyle(ph ? 36 : 32, win ? TXT.gold : '#ffca8b')).setOrigin(0.5).setDepth(depth + 3));
  if (auto) {
    const label = () => auto.get() ? '자동 열기 켬' : '자동 열기 끔';
    const toggle = add(button(sc, X + W - 118, Y + 41, 190, 54, label(), () => {
      auto.set(!auto.get());
      toggle.set(label());
    }, { depth: depth + 4, size: 23, variant: 'secondary' }));
  }
  const D = sc.D, C = xpCfg(D), done = list.filter((r) => r.done).length;
  list.forEach((r, i) => {
    const y = Y + 78 + RH * i, cy = y + RH / 2, col = JOB_COL[r.job], J = JOBS[r.job], d = depth + 3, big = ph ? 24 : 21, sm = ph ? 20 : 17, t0 = 260 + i * 170;
    add(cardImage(sc, X + 26, y + 3, W - 52, RH - 8, { rim: i === 0 && !r.done ? PAL.gold : null, on: !r.done })).setDepth(depth + 2);
    const base = !r.done || ['young', 'teen', 'adult'].includes(r.stage), im = (st) => speciesImage(sc, r.sp, st, X + 74, cy - 2, Math.min(66, RH - 14)); const grown = seen && r.grew; let pic = base ? im(grown ? r.now : r.stage) : null; if (pic) add(pic).setDepth(d);
    const nm = add(sc.add.text(X + 118, cy, grown ? r.to : r.from, style(big, grown ? '#ffe27a' : '#ffffff')).setOrigin(0, 0.5).setDepth(d)); if (nm.width > 168) nm.setScale(168 / nm.width);
    add(sc.add.text(X + 300, cy, `${J.icon} ${J.unit} ${fmt(r.amount)}`, style(sm, JOB_TXT[r.job])).setOrigin(0, 0.5).setDepth(d));
    if (r.done) { add(sc.add.text(X + W - 48, cy, r.stage === 'adult' ? '다 자랐어요 · 이제 합쳐 봐요' : '다 자랐어요', style(sm, '#c9b8e8')).setOrigin(1, 0.5).setDepth(d)); return; }
    const bar = add(xpBar(sc, 196, ph ? 26 : 22, ph ? 17 : 15)); bar.setPosition(X + W - 204, cy).setDepth(d); if (grown) bar.set(0, '', 0xffe27a); else bar.set(r.before / r.need, `${r.before}/${r.need}`, col);
    const plus = add(sc.add.text(X + W - 42, cy, `+${r.gain}`, style(big, '#ffe27a')).setOrigin(1, 0.5).setDepth(d).setAlpha(0).setScale(0.6));
    later(t0, () => { tws.push(sc.tweens.add({ targets: plus, alpha: 1, scale: 1, duration: 200, ease: 'Back.out' })); sfx('coin', -8); });
    // 자라는 장면을 이미 본 친구: 자란 모습 그대로, 다음 단계 막대만 채움
    if (grown) { if (!r.needNow) bar.set(1, '성체가 됐어요!', 0xffe27a); else { const w = { v: 0 }; tws.push(sc.tweens.add({ targets: w, v: r.after, duration: 520, delay: t0, onUpdate: () => bar.scene && bar.set(w.v / r.needNow, `${NEXT_NAME[r.now]}! ${Math.round(w.v)}/${r.needNow}`, 0xffe27a) })); if (!r.after) bar.set(0, `${NEXT_NAME[r.now]}! 0/${r.needNow}`, 0xffe27a); } return; }
    // 막대: 지금 → 다 참(자람) → 남은 만큼
    const q = { v: r.before }, end = r.grew ? r.need : r.after; tws.push(sc.tweens.add({ targets: q, v: end, duration: 620, delay: t0, ease: 'Cubic.out', onUpdate: () => bar.scene && bar.set(q.v / r.need, `${Math.round(q.v)}/${r.need}`, col), onComplete: () => {
      if (!open || !r.grew) return; sfx('evolve');
      const p2 = im(r.now), s0 = p2?.scaleX ?? 1; if (p2) { pic?.setVisible(false); add(p2).setDepth(d + 1).setTintFill(0xffffff).setScale(s0 * 0.6); tws.push(sc.tweens.add({ targets: p2, scaleX: s0, scaleY: s0, duration: 340, ease: 'Back.out' })); later(150, () => p2.scene && p2.clearTint()); }
      twinkle(sc, X + 74, cy, 34, d + 2, 4).forEach(add);
      nm.setText(r.to).setColor('#ffe27a').setScale(1); if (nm.width > 168) nm.setScale(168 / nm.width);
      if (r.needNow) { const w2 = { v: 0 }; bar.set(0, '', 0xffe27a); tws.push(sc.tweens.add({ targets: w2, v: r.after, duration: 380, delay: 240, onUpdate: () => bar.scene && bar.set(w2.v / r.needNow, `${NEXT_NAME[r.now]}! ${Math.round(w2.v)}/${r.needNow}`, 0xffe27a) })); if (!r.after) bar.set(0, `${NEXT_NAME[r.now]}!`, 0xffe27a); }
      else bar.set(1, '성체가 됐어요!', 0xffe27a);
    } }));
  });
  const tip = done >= 2 ? '다 자란 친구는 더 크지 않아요. 어린 친구를 내보내 키워 봐요' : done === 1 ? '성체 둘을 합치면 영물이나 키메라가 태어나요' : `제 할 일을 많이 할수록 빨리 커요 · 고기 하나는 +${C.meat}`;
  const ty = Y + H - 54; add(sc.add.text(X + 34, ty, tip, style(ph ? 19 : 17, '#d8d2c2', { wordWrap: { width: 470 } })).setOrigin(0, 0.5).setDepth(depth + 3));
  if (more) add(button(sc, X + W - 262, ty, 152, 48, '자세한 기록', () => { close(); more(); }, { depth: depth + 4, size: 18, variant: 'secondary' }));
  add(button(sc, X + W - 100, ty, 132, 52, '좋아요', close, { depth: depth + 4, size: 22, variant: 'primary' }));
  return close;
}
