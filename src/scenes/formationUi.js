// 정비 화면의 배치·역할 보너스 표시(2026-11-29): 왼쪽 위에 지금 적용되는 보너스·감소를 짧은 알약 모양으로, 잘못 선 동물 발밑에 작은 ⚠.
// 계산은 src/logic/formation.js(state.formation) — 여기선 그리기만. 자리가 바뀔 때만 다시 그림.
// 자리: 안내(💡) 줄(y 116~140)과 열 이름(🛡 1열 막기…, y≈188) 사이 띠(y 144~186)에 두 줄까지. 왼쪽 ❓ 합치기 단추(가운데 64,128 · 104×32 → 오른쪽 끝 116)와 안 겹치게 122부터. 동물·오른쪽 판은 안 가림.
import { PAL, BORDER } from './tokens.js';
import { drawBadge } from './ui.js';

const FONT = { fontFamily: 'sans-serif', fontStyle: 'bold' };
const ROW_Y = [143, 166], PILL_H = 22, MAX_X = 624, START_X = 122;

const ROLE_ICON = { bruiser: '🛡', dealer: '⚔', support: '✚' };
/** 하이브리드(영물·키메라)면 두 역할 아이콘('🛡✚'), 아니면 null → 이름표가 예전 아이콘을 그대로 씀 */
export const hybridIcons = (state, uid) => { const r = state?.formation?.on ? state.formation.roles?.[uid] : null; return r && r.length > 1 ? r.map((x) => ROLE_ICON[x] ?? '').join('') : null; };

function clear(scene) {
  const f = scene._fmUi;
  if (!f) return;
  f.objs.forEach((o) => { if (o.scene) o.destroy(); });
  scene._fmUi = null;
}

/** sync()에서 매 프레임 불러도 됨 — 서명(자리·줄 글자)이 같으면 아무것도 안 함. seatXY(side, seat) = 장면의 자리 좌표 */
export function updateFormationUi(scene, seatXY) {
  const s = scene.state;
  const fm = s?.formation;
  const on = s && s.phase === 'regroup' && !scene.leaving && !scene.finaleOn?.() && fm?.on && !s.duel;
  if (!on) { clear(scene); return; }
  const mis = fm.misplaced.map((uid) => `${uid}:${s.field.find((u) => u.uid === uid)?.seat}`).join(',');
  // 휴대폰 정비 알림이 같은 띠에 떠 있는 동안에는 배치 문구만 접고 느낌표는 유지한다.
  const notice = (scene.phone && scene.toastT?.visible && scene.toastT.alpha > 0) ||
    (scene.destinyOn && scene.regroupHint?.visible);
  const endX=s.spellBook&&!s.prelude?481:MAX_X;
  const sig = `${endX}#${notice ? 1 : 0}#${fm.lines.map((l) => l.text).join('|')}#${mis}`;
  if (scene._fmUi?.sig === sig) return;
  clear(scene);
  const objs = [];
  const g = scene.add.graphics().setDepth(63);
  objs.push(g);
  // 감소 먼저, 그다음 이점(3마리), 줄 버프. 두 줄에 안 들어가면 나머지는 "+n"
  const order = { misplace: 0, vanguard: 1, brace: 1, trio: 2, lane: 3 };
  const lines = notice ? [] : [...fm.lines].sort((a, b) => order[a.kind] - order[b.kind]);
  let x = START_X, row = 0, shown = 0, ex = START_X, er = 0;
  for (const l of lines) {
    const t = scene.add.text(0, 0, (l.good ? '✔ ' : '⚠ ') + l.text, { ...FONT, fontSize: '14px', color: l.good ? '#c8f5a0' : '#ffc0a8', stroke: '#1c1024', strokeThickness: 3 }).setDepth(64);
    const w = t.width + 16;
    if (x + w > endX && x > START_X) { row += 1; x = START_X; }
    if (row >= ROW_Y.length) { t.destroy(); break; }
    const y = ROW_Y[row];
    drawBadge(g, x, y, w, PILL_H, PAL.s1, 0.95, l.good ? PAL.success : PAL.danger);   // UI 2차: 공용 알약
    t.setPosition(x + 8, y + (PILL_H - t.height) / 2);
    objs.push(t); shown += 1; x += w + 6; ex = x; er = row;
  }
  if (shown < lines.length) objs.push(scene.add.text(ex, ROW_Y[er] + 3, `+${lines.length - shown}`, { ...FONT, fontSize: '12px', color: '#d8d2c2', stroke: '#000', strokeThickness: 3 }).setDepth(64));
  // 잘못 선 동물 발밑에 작은 느낌표(머리 위는 윗줄 동물에 겹쳐서 피함). 누르면 이유를 알려 줌
  const mline = fm.lines.find((l) => l.kind === 'misplace');
  for (const uid of fm.misplaced) {
    const u = s.field.find((x2) => x2.uid === uid);
    if (!u || u.seat == null) continue;
    const at = seatXY('u', u.seat);
    const bx = at.x + 56 * at.s, by = at.y + 34, r = Math.max(9, 12 * at.s);
    g.fillStyle(0x3a1208, 0.95).fillCircle(bx, by, r).lineStyle(BORDER.outline, 0xff7a4a, 1).strokeCircle(bx, by, r);
    objs.push(scene.add.text(bx, by, '!', { ...FONT, fontSize: `${Math.round(r * 1.5)}px`, color: '#ffd0a0' }).setOrigin(0.5).setDepth(64));
    const z = scene.add.zone(bx, by, r * 2.4, r * 2.4).setDepth(65).setInteractive({ useHandCursor: true });
    z.on('pointerdown', (p, lx, ly, ev) => { ev?.stopPropagation?.(); scene.toast?.(`⚠ ${u.stats.name}: ${mline?.detail ?? '자리를 바꿔 봐요'} (${mline?.text.split(': ')[1] ?? ''})`, '#ffb09a'); });
    objs.push(z);
  }
  scene._fmUi = { sig, objs };
}
