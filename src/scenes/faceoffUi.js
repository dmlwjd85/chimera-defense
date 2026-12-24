// 진영 대치 화면(2026-12-04 선생님 "진영 배치에서부터 전투를 시작하는 느낌으로 자리 안내 강화").
// 정비 때 오른쪽 판을 잠깐 걷고, 다음 적이 설 자리(실루엣)를 우리 3×3 맞은편에 보여 줌.
//  - 위: 우리 진형 vs 적 진형 · 유불리
//  - 가운데: 줄마다 맨 앞끼리 화살표 + 한 줄(💪 힘싸움 · ⚠ 빈 줄 …)
//  - 동물을 끄는 동안엔 놓을 자리로 미리 셈(끌기를 놓으면 판이 돌아옴)
// 계산은 src/logic/gauntlet.js faceoff() · src/logic/faceoff.js — 여기선 그리기만.
import { faceoff, gcfg } from '../logic/gauntlet.js';
import { button, style } from './ui.js';
import { enemyPortraitFlip } from './rigs.js';

const KIND_COL = { good: 0x9cff6b, open: 0x9cff6b, even: 0xffd84d, risk: 0xffa64d, cover: 0x8fd3ff, bad: 0xff6b5a, unknown: 0x9a9aaa, none: 0x000000 };
const ROLE_ICON = { bruiser: '🛡', skirm: '⚔', ranged: '🏹', support: '✚', '?': '❓' };
const hexs = (n) => '#' + n.toString(16).padStart(6, '0');

/** 진형 이름 '🦅학익진'(없으면 '·흩어짐') */
export function shapeName(D, k) { const N = gcfg(D).formation?.names ?? {}; return (N[k ?? 'none'] ?? ['·', '흩어짐']).join(''); }

/** 유불리 한 줄(정비 미리 보기·대치 화면이 같이 씀) */
export function verdictLine(D, fo) {
  const fc = gcfg(D).formation ?? {};
  if (!fo || fo.hidden) return { text: '❓ 적의 대열은 알 수 없어요', col: '#c4a6ff' };
  const how = fo.win && fc.how?.[fo.win] ? `${shapeName(D, fo.win)}: ${fc.how[fo.win]}` : null;
  if (fo.adv > 0) return { text: `👍 ${fc.why?.[fo.u] ?? '유리해요'}: 우리 피해 +${fc.adv ?? 0}%`, col: '#9cff6b', how: null };
  if (fo.adv < 0) return { text: `👎 적이 유리해요 → ${shapeName(D, fo.win)}로!`, col: '#ff9f9f', how };
  if (!fo.u) return { text: `🤔 1열 모양을 만들면 진형이 생겨요`, col: '#d8d2c2', how };
  return { text: fo.win ? `⚖ 비김 · ${shapeName(D, fo.win)}이면 유리` : '⚖ 진형은 비김', col: '#d8d2c2', how };
}

// 단추(button api)는 .scene이 없어서 예전엔 안 지워지고 남았음(2026-12-05 "오른쪽 아래 출발 단추가 안 사라짐") → destroy가 있으면 무조건 부름
function clearObjs(scene, key) { (scene[key] ?? []).forEach((o) => { try { if (o && (o.scene || !('scene' in o)) && o.destroy) o.destroy(); } catch { /* 이미 지운 것 */ } }); scene[key] = []; }

/** 적 자리 실루엣·바닥(대치 화면이 켜졌을 때 한 번) */
function drawEnemyBoard(scene, seatXY, fo) {
  clearObjs(scene, '_foBoard');
  const objs = scene._foBoard, g = scene.add.graphics().setDepth(60); objs.push(g);
  const COLC = [0xff6b5a, 0xff9f6b, 0xc48aff];
  for (let i = 0; i < 9; i++) {
    const at = seatXY('e', i), c = Math.floor(i / 3), w = 128 * at.s, h = 38 * at.s, gy = at.y + 34;
    g.fillStyle(0x000000, 0.28).fillEllipse(at.x, gy + 3, w, h);
    g.fillStyle(COLC[c], 0.1).fillEllipse(at.x, gy, w, h).lineStyle(2, COLC[c], 0.55).strokeEllipse(at.x, gy, w, h);
  }
  (fo?.cells ?? []).forEach((cell, i) => {
    if (!cell) return;
    const at = seatXY('e', i), key = cell.id ? 'enemy-' + cell.id : null, sz = 84 * at.s;
    if (key && scene.textures.exists(key)) { const im = scene.add.image(at.x, at.y, key).setDisplaySize(sz, sz).setFlipX(enemyPortraitFlip(cell.id)).setDepth(62); im.setTintFill?.(0x150c1e); im.setAlpha(0.9); objs.push(im); }
    else objs.push(scene.add.ellipse(at.x, at.y, sz * 0.6, sz * 0.75, 0x150c1e, 0.9).setDepth(62));
    objs.push(scene.add.text(at.x, at.y - 4, ROLE_ICON[cell.role] ?? '?', style(Math.round(24 * at.s), '#ffd84d', { stroke: '#000', strokeThickness: 4 })).setOrigin(0.5).setDepth(63));
  });
  objs.push(scene.add.text(seatXY('e', 0).x, seatXY('e', 0).y - 92, '적 1열', style(14, '#ff9f8a', { stroke: '#000', strokeThickness: 4 })).setOrigin(0.5).setDepth(61));
}

/** 위 띠(진형 대 진형) + 줄 화살표. seats를 주면 그 자리로 놓았다고 치고 그림(끄는 중) */
function drawDuel(scene, seatXY, seats = null) {
  const s = scene.state, D = scene.D;
  const fo = faceoff(s, D, seats ?? s.seats);
  const sig = JSON.stringify([fo?.u, fo?.e, fo?.adv, fo?.duel?.map((d) => d.kind + d.text)]);
  if (scene._foSig === sig) return fo;
  scene._foSig = sig;
  clearObjs(scene, '_foDuel');
  const objs = scene._foDuel;
  if (!fo) return fo;
  // 위 띠
  const g = scene.add.graphics().setDepth(2100); objs.push(g);
  g.fillStyle(0x0d1222, 0.9).fillRoundedRect(700, 96, 540, 64, 14).lineStyle(2, 0xd4b06a, 0.8).strokeRoundedRect(700, 96, 540, 64, 14);
  objs.push(scene.add.text(970, 114, fo.hidden ? '적 대열: ❓' : `우리 ${shapeName(D, fo.u)}   vs   적 ${shapeName(D, fo.e)}`, style(19, '#ffe2b8')).setOrigin(0.5).setDepth(2101));
  const v = verdictLine(D, fo);
  const vt = scene.add.text(970, 142, v.how ? `${v.text}  ·  💡 ${v.how}` : v.text, style(14, v.col)).setOrigin(0.5).setDepth(2101); objs.push(vt);
  if (vt.width > 520) vt.setScale(520 / vt.width);
  if (fo.hidden) return fo;
  // 이기는 진형 안내: 우리 1열에 세울 칸은 노란 고리, 비울 칸은 ✖ (불리하거나 비길 때만)
  if (fo.adv <= 0 && fo.win) {
    const need = { bang: [0, 1, 2], hak: [0, 2], eo: [1] }[fo.win] ?? [], empty = [0, 1, 2].filter((k) => !need.includes(k));
    const h = scene.add.graphics().setDepth(61); objs.push(h);
    for (const k of need) { const at = seatXY('u', k); h.lineStyle(4, 0xffd84d, 0.9).strokeEllipse(at.x, at.y + 34, 140 * at.s, 46 * at.s); }
    for (const k of empty) { const at = seatXY('u', k); objs.push(scene.add.text(at.x, at.y + 34, '✖', style(Math.round(26 * at.s), '#ff9f8a', { stroke: '#000', strokeThickness: 4 })).setOrigin(0.5).setScale(1, 0.6).setDepth(61)); }
  }
  // 줄 화살표: 우리 맨 앞 → 적 맨 앞
  const a = scene.add.graphics().setDepth(64); objs.push(a);
  for (const d of fo.duel) {
    if (d.kind === 'none') continue;
    const y = seatXY('u', d.lane).y + 10, x0 = seatXY('u', d.lane).x + 70, x1 = seatXY('e', d.lane).x - 70, col = KIND_COL[d.kind] ?? 0xffffff;
    a.lineStyle(6, 0x000000, 0.5).lineBetween(x0, y, x1, y);
    a.lineStyle(3.5, col, 0.95).lineBetween(x0, y, x1, y);
    if (d.kind === 'bad') a.fillStyle(col, 1).fillTriangle(x0 - 2, y, x0 + 14, y - 9, x0 + 14, y + 9);   // 적이 밀고 들어옴(우리 쪽으로)
    else a.fillStyle(col, 1).fillTriangle(x1 + 2, y, x1 - 14, y - 9, x1 - 14, y + 9);
    const t = scene.add.text((x0 + x1) / 2, y + 18, d.text, style(13, hexs(col), { stroke: '#000', strokeThickness: 4 })).setOrigin(0.5).setDepth(65);
    if (t.width > 230) t.setScale(230 / t.width);
    objs.push(t);
  }
  return fo;
}

export function faceoffOn(scene) { return !!scene._foOn; }

/** 대치 화면 켜기. auto = 끌기 때문에 잠깐 켠 것(끌기를 놓으면 꺼짐) */
export function enterFaceoff(scene, seatXY, auto = false) {
  const s = scene.state;
  if (!s || s.phase !== 'regroup' || scene.leaving) return;
  if (!scene._foOn) {
    scene._foOn = true; scene._foAuto = auto;
    // 보상 창을 닫은 뒤 ui에 남은 단추와 이미 숨긴 단추는 건드리지 않는다.
    scene._foHidden = (scene.ui ?? []).filter(o => {
      const view = o?.zone ?? o;
      return o?.setVisible && view.scene && view.visible;
    });
    scene._foHidden.forEach((o) => o.setVisible(false));
  } else if (!auto) scene._foAuto = false;
  scene._foSig = null;
  const fo = faceoff(s, scene.D);
  drawEnemyBoard(scene, seatXY, fo);
  drawDuel(scene, seatXY);
  clearObjs(scene, '_foBtns');
  if (!scene._foAuto) {
    scene._foBtns.push(button(scene, 1010, 660, 170, 52, '📋 정비판', () => exitFaceoff(scene), { depth: 2102, size: 18, fill: 0x24303f }));
    scene._foBtns.push(button(scene, 1180, 660, 150, 56, s.prelude ? '▶ 출발' : '다음 ▶', () => { exitFaceoff(scene); scene.goNext(); }, { depth: 2102, fill: 0x8a6a1a, stroke: 0xffd84d, size: 22 }));
  }
}

/** 대치 화면 끄기(오른쪽 판을 다시 보임) */
export function exitFaceoff(scene) {
  if (!scene._foOn) return;
  scene._foOn = false; scene._foAuto = false; scene._foSig = null;
  ['_foBoard', '_foDuel', '_foBtns'].forEach((k) => clearObjs(scene, k));
  (scene._foHidden ?? []).forEach((o) => { try { if ((o.zone ?? o).scene) o.setVisible(true); } catch { /* 이미 지운 것 */ } });
  scene._foHidden = null;
}

/** 끄는 동안: 놓을 자리로 미리 셈 */
export function dragFaceoff(scene, seatXY, seats) { if (scene._foOn) drawDuel(scene, seatXY, seats); }

/** 정비 판을 다시 그린 뒤(자리 바뀜 등) 대치 화면이 켜져 있으면 다시 그림 */
export function refreshFaceoff(scene, seatXY) {
  if (!scene._foOn) return;
  const auto = scene._foAuto;
  scene._foOn = false; ['_foBoard', '_foDuel', '_foBtns'].forEach((k) => clearObjs(scene, k));
  scene._foHidden = null;
  enterFaceoff(scene, seatXY, auto);
}
