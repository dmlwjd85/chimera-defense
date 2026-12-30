// 스킬셋 화면 조각(2026-12-30): 아이콘(assets/ui/kit.webp, tools/dotpaint/ult/kiticons.py)과 정비 창의 스킬 칩, 키메라가 고른 부모 기억
import { swapMix, mixOf, ROMAN, SLOT_LABEL } from '../logic/kits.js';
import { chipRows } from '../logic/kitChips.js';
import { style, titleStyle } from './ui.js';
import { TXT } from './tokens.js';

const COL = { P: 0, Q: 1, W: 2, E: 3, X: 3, R: 4 }, KEY = 'kit-icons';
export const RANK_INK = ['#8f97a8', '#cfe8ff', '#ffd84d', '#ff9ae0'];
/** 스킬 아이콘 한 장(그림이 없으면 null) */
export function kitIcon(scene, data, row, x, y, size) {
  const j = Object.keys(data.kits?.species ?? {}).indexOf(row.sp); if (j < 0 || !scene.textures.exists(KEY)) return null;
  const im = scene.add.image(x, y, KEY, j * 5 + COL[row.slot]).setDisplaySize(size, size); if (row.locked) im.setTint(0x4a5066); return im;
}
/** 정비 창: 두 줄로 세 칸씩. 일곱 칸이 넘으면(진키메라) 네 칸씩 낮게. add = 만든 것을 창에 등록하는 함수 */
export function drawChips(scene, data, rows, { x, y, w, h = 59, depth, add }) {
  const L = chipRows(rows), slim = L.length > 6; if (slim) h = (h * 3 + 8 - 9) / 4;
  L.forEach((r, i) => {
    const cw = w / 2, cx = x + (i % 2) * cw, cy = y + Math.floor(i / 2) * (h + (slim ? 3 : 4)), g = add(scene.add.graphics().setDepth(depth)); g.fillStyle(r.locked ? 0x191624 : 0x2a2438, 1).fillRoundedRect(cx, cy, cw - 6, h, 10);
    const ic = kitIcon(scene, data, r, cx + (slim ? 26 : 31), cy + h / 2, slim ? 38 : 48); if (ic) add(ic.setDepth(depth + 1));
    const put = (px, py, t, size, color, max, bold) => { const o = add(scene.add.text(px, py, t, (bold ? titleStyle : style)(size, color)).setOrigin(0, 0.5).setDepth(depth + 1)); if (o.width > max) o.setScale(max / o.width); return o; };
    if (slim) { put(cx + 52, cy + h / 2, r.name, 22, r.locked ? TXT.sub : TXT.main, cw - 150, true); const t = put(0, cy + h / 2, SLOT_LABEL[r.slot], 19, RANK_INK[r.rank], 90); t.setX(cx + cw - 16 - t.displayWidth); return; }
    put(cx + 62, cy + 20, r.name, 23, r.locked ? TXT.sub : TXT.main, cw - 76, true); put(cx + 62, cy + 44, r.locked ? `🔒 ${SLOT_LABEL[r.slot]} · ${r.atName ?? '더 높은'} 등급` : `${SLOT_LABEL[r.slot]} ${ROMAN[r.rank]}`, 19, r.locked ? TXT.sub : RANK_INK[r.rank], cw - 76);
  });
}
// ── 키메라가 칸마다 고른 부모: 레시피마다 이 기기에 기억 ──
const STORE = 'chimera-kit-mix';
const read = () => { try { return JSON.parse(localStorage.getItem(STORE) ?? '{}') ?? {}; } catch { return {}; } };
export function rememberMix(u) { try { const m = read(); m[u.speciesId] = mixOf(u); localStorage.setItem(STORE, JSON.stringify(m)); } catch { /* 기억을 못 쓰는 기기 */ } }
export function recallMix(u) { if (u?.kind !== 'chimera' || u.mix) return; const m = read()[u.speciesId]; if (m) u.mix = { Q: m.Q ? 1 : 0, W: m.W ? 1 : 0, E: m.E ? 1 : 0 }; }
export function swapSkill(u, slot) { const to = swapMix(u, slot); if (to) rememberMix(u); return to; }
