// 도감 '자연 반응' 쪽(2026-12-30 이어치기): 여덟 속성이 만나는 표. 찾은 칸은 갈래 그림, 못 찾은 칸은 ?.
//  칸을 누르면 오른쪽에 이름·까닭·효과·누구와 누구로 내는지. 많이 쓸수록 별이 차고(1·12·40번) 조금 세짐
import { reactBook } from '../logic/relayInfo.js';
import { relayCfg, FAMS } from '../logic/relay.js';
import { fxCell } from './ultActs.js';
import { FAM_INK, EL_INK } from './relayStage.js';
import { brushTitle, loadBrush } from './brushTitle.js';
import { dotIcon, style, titleStyle } from './ui.js';
import { sfx } from './sfx.js';

const ELS = ['fire', 'water', 'grass', 'earth', 'wind', 'thunder', 'moon', 'light'], CW = 62, CH = 50, X0 = 126, Y0 = 186, css = (n) => '#' + n.toString(16).padStart(6, '0');
export function reactPage(sc) {
  const D = sc.data2, S = sc.save, E = D.config.elements.defs, book = reactBook(D, S.reacts ?? {}), by = Object.fromEntries(book.map((r) => [r.id, r])), found = book.filter((r) => r.n > 0).length, stars = book.reduce((a, r) => a + r.stars, 0), C = relayCfg(D), put = (o) => o;
  const icon = (f, x, y, s, a = 1) => { const c = fxCell(sc.textures, 'i_' + f, 0); if (!c) return null; const o = sc.add.image(x, y, c.key, c.id).setAlpha(a); return o.setScale(s / Math.max(o.frame.realWidth, o.frame.realHeight)); };
  put(sc.add.text(70, 150, `자연 반응 ${found} / ${book.length}`, titleStyle(24, '#ffe7b0', { stroke: '#140c22', strokeThickness: 6 })).setOrigin(0, 0.5)); put(sc.add.text(300, 151, `별 ${stars} / ${book.length * C.stars.length}`, style(17, '#ffd95e')).setOrigin(0, 0.5));
  const g = sc.add.graphics(), sel = sc.add.graphics(); let box = [], cur = null, last = null;
  ELS.forEach((e, i) => { const x = X0 + i * CW, y = Y0 + i * CH; if (i < 7) dotIcon(sc, E[e].icon, x + CW / 2, Y0 + CH * (i + 1) - 15, 24); if (i > 0) { dotIcon(sc, E[e].icon, X0 - 44, y + CH / 2, 24); sc.add.text(X0 - 26, y + CH / 2, E[e].name, style(13, css(EL_INK[e]))).setOrigin(0, 0.5); } });
  const show = (r, a, b) => {
    cur = r.id; last = [r, a, b]; box.forEach((o) => o.destroy()); box = []; const add = (o) => { if (o) box.push(o); return o; }, X = 690, W = 520, p = add(sc.add.graphics()), on = r.n > 0, F = D.reactions.fams[r.fam], who = (el) => D.units.filter((u) => u.element === el).map((u) => u.name).join(' · ');
    p.fillStyle(0x140c22, 0.82).fillRoundedRect(X, 156, W, 478, 16).lineStyle(3, on ? FAM_INK[r.fam] : 0x6a5a86, 1).strokeRoundedRect(X + 1, 157, W - 2, 476, 15);
    add(dotIcon(sc, E[a].icon, X + W / 2 - 54, 196, 46)); add(sc.add.text(X + W / 2, 196, '+', titleStyle(34, '#ffffff')).setOrigin(0.5)); add(dotIcon(sc, E[b].icon, X + W / 2 + 54, 196, 46));
    if (on) { const t = add(brushTitle(sc, r.name, { size: 104, a: EL_INK[a], b: EL_INK[b], x: X + W / 2, y: 276, glow: 0.7 })); if (t.w1 > 480) t.setScale(t.k * 480 / t.w1); add(sc.add.text(X + W / 2, 350, r.line, style(18, '#fff3d0', { wordWrap: { width: W - 60, useAdvancedWrap: true }, align: 'center', lineSpacing: 5 })).setOrigin(0.5, 0)); } else { add(sc.add.text(X + W / 2, 276, '? ? ?', titleStyle(58, '#8a7ab0')).setOrigin(0.5)); add(sc.add.text(X + W / 2, 350, `${E[a].name} 친구 다음에 ${E[b].name} 친구를 이어 누르면 알 수 있어요`, style(18, '#cfc4e4', { wordWrap: { width: W - 60, useAdvancedWrap: true }, align: 'center' })).setOrigin(0.5, 0)); }
    p.lineStyle(2, 0x4a3d62, 1).lineBetween(X + 30, 432, X + W - 30, 432); if (on) { add(icon(r.fam, X + 56, 466, 40)); add(sc.add.text(X + 88, 455, F.name, style(20, css(FAM_INK[r.fam]))).setOrigin(0, 0.5)); add(sc.add.text(X + 88, 479, F.do, style(16, '#ffffff')).setOrigin(0, 0.5)); for (let i = 0; i < C.stars.length; i++) add(sc.add.text(X + W - 150 + i * 36, 456, '★', style(28, '#ffd95e')).setOrigin(0.5).setAlpha(i < r.stars ? 1 : 0.18)); add(sc.add.text(X + W - 114, 484, r.next ? `${r.n} / ${r.next}번` : `${r.n}번 · 다 모았어요`, style(14, '#d8c8ff')).setOrigin(0.5)); }
    [a, b].forEach((el, i) => { const y = 530 + i * 46; add(dotIcon(sc, E[el].icon, X + 50, y, 26)); add(sc.add.text(X + 74, y, `${E[el].name}: ${who(el) || '아직 없어요'}`, style(17, css(EL_INK[el]), { wordWrap: { width: W - 100, useAdvancedWrap: true } })).setOrigin(0, 0.5)); });
    const [i, j] = [ELS.indexOf(a), ELS.indexOf(b)].sort((p1, q) => p1 - q); sel.clear().lineStyle(4, 0xffe14d, 1).strokeRoundedRect(X0 + i * CW + 1, Y0 + j * CH + 1, CW - 2, CH - 2, 8);
  };
  let first = null; for (let j = 1; j < ELS.length; j++) for (let i = 0; i < j; i++) {
    const a = ELS[i], b = ELS[j], r = by[[a, b].sort().join('+')], x = X0 + i * CW, y = Y0 + j * CH; if (!r) continue; const on = r.n > 0; g.fillStyle(0x140c22, 0.9).fillRoundedRect(x + 2, y + 2, CW - 4, CH - 4, 8).fillStyle(on ? FAM_INK[r.fam] : 0x3a2f50, on ? 0.34 : 1).fillRoundedRect(x + 4, y + 4, CW - 8, CH - 8, 6);
    if (on) { icon(r.fam, x + CW / 2, y + CH / 2 - (r.stars ? 4 : 0), 30); for (let k = 0; k < r.stars; k++) g.fillStyle(0xffd95e, 1).fillCircle(x + CW / 2 + (k - (r.stars - 1) / 2) * 10, y + CH - 11, 3); } else sc.add.text(x + CW / 2, y + CH / 2, '?', style(18, '#8a7ab0')).setOrigin(0.5);
    const z = sc.add.zone(x + CW / 2, y + CH / 2, CW, CH).setInteractive({ useHandCursor: true }); z.on('pointerdown', () => { if (cur !== r.id) sfx('click'); show(r, a, b); }); if (!first || (on && !(first[0].n > 0))) first = [r, a, b];
  }
  sel.setDepth(2);
  // 갈래 여섯 가지 설명
  FAMS.forEach((f, i) => { const x = 400 + (i % 2) * 126, y = 200 + Math.floor(i / 2) * 34; icon(f, x, y, 24); sc.add.text(x + 18, y, D.reactions.fams[f].name, style(15, css(FAM_INK[f]))).setOrigin(0, 0.5); });
  sc.add.text(70, 622, '싸울 때 「이어치기」 기운이 차면 친구를 차례로 눌러 봐요. 많이 쓴 반응은 별이 차고 조금 더 세져요', style(14, '#d8c8ff')).setOrigin(0, 0.5); if (first) show(...first);
  loadBrush()?.then(() => { if (sc.sys.isActive() && last) show(...last); });          // 붓글씨를 늦게 받으면 그때 다시 그림
}
