// 시안 1 「운명의 짝」 화면: 정비 화면의 「합성 공방」 단추 자리에 두는 작은 판(새 자리를 쓰지 않음)
//   [곰 ◆◆]  +  [여우 ◆◇]  →  (그림자 진키메라). 누르면 공방, 오른쪽 그림자를 누르면 다음으로 가까운 짝
import { cardImage, speciesImage, style } from './ui.js';
import { PAL } from './tokens.js';
import { guideOn, destinyOf, nextDestiny, destinyWants, destinyWish } from '../logic/destiny.js';
import { ULT_INK } from './animalUlts.js';
import { faceImage } from './fuseCut.js';
import { sfx } from './sfx.js';

const GOLD = 0xffd84d, X0 = 170, Y0 = 65, W = 308, H = 58;
/** 마름모 한 칸: 0 빈 칸 · 1 크는 중(아래 반) · 2 다 자람 */
function pip(g, x, y, r, v, col) {
  const P = (k) => [{ x, y: y - r * k }, { x: x + r * k, y }, { x, y: y + r * k }, { x: x - r * k, y }];
  g.fillStyle(0x120a18, 1).fillPoints(P(1.45), true); g.fillStyle(v === 2 ? col : 0x4a3a5e, 1).fillPoints(P(1), true);
  if (v === 1) g.fillStyle(col, 1).fillPoints([{ x: x - r, y }, { x: x + r, y }, { x, y: y + r }], true);
  if (v === 2) g.fillStyle(0xffffff, 0.75).fillPoints([{ x, y: y - r * 0.7 }, { x: x + r * 0.45, y: y - r * 0.2 }, { x, y: y + r * 0.1 }, { x: x - r * 0.45, y: y - r * 0.2 }], true);
}
/** 정비 화면에 그림. 그렸으면 true(원래 단추는 안 그림) */
export function destinyCard(sc, openForge) {
  const s = sc.state, D = sc.D; sc.destinyOn = false; if (!guideOn(D) || s.prelude) return false; const d = destinyOf(s, D); if (!d) return false;
  sc.destinyOn = true; destinyWish(s, D); const z = 2003, add = (o) => sc.addUi(o), hot = d.ready;
  add(cardImage(sc, X0, Y0, W, H, { depth: z, sel: hot, rim: PAL.gold })); const g = add(sc.add.graphics().setDepth(z + 1));
  d.halves.forEach((h, i) => {
    const x = X0 + 34 + i * 108, col = ULT_INK[h.id] ?? GOLD; g.fillStyle(col, h.spirit ? 0.5 : 0.2).fillCircle(x, Y0 + 28, 23);
    const im = faceImage(sc, h.id, x, Y0 + 28, 46) ?? speciesImage(sc, h.id, h.spirit ? 'spirit' : 'adult', x, Y0 + 27, 46); if (im) { add(im.setDepth(z + 2)); if (!h.spirit) im.setTint(h.dots || h.kids ? 0xb4acc8 : 0x6e6786); }      // 얼굴은 영물이 된 모습(목표). 아직이면 어둡게
    const v = h.spirit ? [2, 2] : [0, 1].map((k) => (k < h.dots ? 2 : k < h.dots + h.kids ? 1 : 0)); v.forEach((q, k) => pip(g, x + 38, Y0 + 19 + k * 20, 7, q, col));
  });
  add(sc.add.text(X0 + 95, Y0 + 28, '+', style(26, '#ffe6b0')).setOrigin(0.5).setDepth(z + 2)); add(sc.add.text(X0 + 206, Y0 + 28, '▶', style(18, '#ffe6b0')).setOrigin(0.5).setDepth(z + 2));
  const cx = X0 + 260, cy = Y0 + 27, ink = d.ids.map((id) => ULT_INK[id] ?? GOLD); g.fillStyle(ink[0], 0.55).fillEllipse(cx - 13, cy, 46, 50).fillStyle(ink[1], 0.55).fillEllipse(cx + 13, cy, 46, 50);
  sc.rigs?.queue?.([d.recipe.id]); const put = (n = 0) => { if (!g.scene || !g.active) return; const im = speciesImage(sc, d.recipe.id, 'adult', cx, cy, 54); if (!im) { if (n < 20) sc.time.delayedCall(250, () => put(n + 1)); return; } add(im.setDepth(z + 2)); if (!hot) im.setTintFill(0x140b20); else sc.tweens.add({ targets: im, scale: im.scale * 1.12, yoyo: true, repeat: -1, duration: 460 }); }; put();
  if (!hot) add(sc.add.text(cx, cy + 2, '?', style(24, '#fff1c4', { stroke: '#140b20', strokeThickness: 5 })).setOrigin(0.5).setDepth(z + 3));
  add(sc.add.text(sc.phone ? cx - 6 : cx, sc.phone ? Y0 + H : Y0 - 1, hot ? '지금 합쳐요!' : '진키메라', style(sc.phone ? 20 : 14, hot ? '#2a1408' : '#fff1c4', { backgroundColor: hot ? '#ffd84d' : '#6a4f8c', padding: { x: 7, y: 1 } })).setOrigin(0.5).setDepth(z + 4));
  const zone = (x, w, fn) => add(sc.add.zone(x + w / 2, Y0 + H / 2, w, H + 8).setDepth(z + 5).setInteractive({ useHandCursor: true })).on('pointerdown', (_p, _x, _y, ev) => { ev?.stopPropagation?.(); sfx('click'); fn(); });
  zone(X0, 214, openForge); zone(X0 + 214, 94, () => { if (hot) return openForge(); nextDestiny(s, D); sc.showRegroup(); }); return true;
}
/** 지구본 후보 가운데 지금 필요한 종에 다는 표 */
export function destinyMark(sc, id, x, y) {
  if (!guideOn(sc.D) || !destinyWants(sc.state, sc.D).includes(id)) return;
  sc.subUi(sc.add.text(x + 90, sc.phone ? y - 8 : y, '운명의 짝', style(sc.phone ? 22 : 15, '#2a1408', { backgroundColor: '#ffd84d', padding: { x: 8, y: 2 } })).setOrigin(0.5).setDepth(2004));
}
/** 다 자란 다른 두 종을 바로 합치려 할 때 한 줄: 더 나은 길이 있음 */
export const destinyWarn = (sc, a, b) => (guideOn(sc.D) && a.kind === 'base' && b.kind === 'base' && a.stage === 'adult' && b.stage === 'adult' && a.speciesId !== b.speciesId ? '\n영물끼리 또는 키메라끼리 합치면 진키메라가 돼요' : '');
