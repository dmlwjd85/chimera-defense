// 동물 상세보기 창(2026-11-29): 정비 때 동물 메뉴의 '📖 상세 보기', 전투 중에는 동물을 꾹 누르면 열림(열려 있는 동안 전투는 멈춤).
// 내용은 logic/detail.js 의 animalDetail(u, data) — 기술·필살기·타고난 스킬·패시브·특성·능력치. 글자는 15~17px 이상.
import { helpButton } from './systemGuideUi.js';
import Phaser from 'phaser';
import { button, style, unitToken, hideTip } from './ui.js';
import { animalDetail } from '../logic/detail.js';
import { sfx } from './sfx.js';
import { kitIcon, swapSkill, RANK_INK } from './kitUi.js';
import { DEPTH, PX, PY, PW, PH, TAB_Y, TAB_H, CX, CY, CW, CH } from '../logic/detailLayout.js';

/** u: 전투/정비의 동물. opts.onClose: 닫힐 때 불림 */
export function showAnimalDetail(scene, u, data, opts = {}) {
  sfx('menuOpen');
  if (scene.detailObjs) closeDetail(scene);
  let d = animalDetail(u, data); const phone = scene.phone;
  const objs = [], add = (o) => { objs.push(o); return o; };
  scene.detailObjs = objs;
  scene.detailHold = true;            // 전투 시계 멈춤
  scene.detailPrevModal = !!scene.modalOpen; scene.modalOpen = true;
  hideTip(scene);
  const close = () => { closeDetail(scene); opts.onClose?.(); };
  add(scene.add.rectangle(640, 360, 1280, 720, 0x000000, 0.66).setDepth(DEPTH).setInteractive().on('pointerdown', close));
  const g = add(scene.add.graphics().setDepth(DEPTH + 1));
  g.fillStyle(0x121a2e, 0.98).fillRoundedRect(PX, PY, PW, PH, 18).lineStyle(3, 0xd4b06a, 1).strokeRoundedRect(PX, PY, PW, PH, 18);
  g.fillStyle(0x0d1424, 1).fillRoundedRect(PX + 14, PY + 14, 300, PH - 28, 12);
  // 막이 되어 바깥 클릭으로 안 닫히게
  add(scene.add.zone(PX + PW / 2, PY + PH / 2, PW, PH).setInteractive().setDepth(DEPTH + 1));

  // ── 왼쪽: 그림 · 이름 · 능력치
  const lx = PX + 164;
  const tok = add(unitToken(scene, u, scene.D ?? data)).setDepth(DEPTH + 2).setPosition(lx, PY + 108).setScale(1.9);
  void tok;
  // 신화급 등급 배지(역할 설명 아래 빈 줄): ✦ 햇빛 등급 ◆◆◆◇◇ — 그림 위에 두면 동그란 테두리에 겹쳐서 아래로
  if (d.grade) add(scene.add.text(lx, PY + 296, `${d.grade.kind === 'chimera' ? '🧬' : '✦'} ${d.grade.name} 등급  ${d.grade.pips}`, style(16, d.grade.color, { stroke: '#000', strokeThickness: 4, backgroundColor: '#0b1020cc', padding: { x: 10, y: 3 } })).setOrigin(0.5).setDepth(DEPTH + 3));
  add(scene.add.text(lx, PY + 196, `${d.legend ? '⭐ ' : ''}${d.name}`, style(26, '#ffe9a8', { stroke: '#000', strokeThickness: 4 })).setOrigin(0.5).setDepth(DEPTH + 2));
  add(scene.add.text(lx, PY + 228, `${d.stageLabel}${d.roleLabel ? ' · ' + d.roleLabel : ''}${d.elem ? ' · ' + d.elem : ''}`, style(16, '#cfe8ff')).setOrigin(0.5).setDepth(DEPTH + 2));
  add(scene.add.text(lx, PY + 254, d.styleLabel, style(15, '#9cff6b', { wordWrap: { width: 270 }, align: 'center' })).setOrigin(0.5, 0).setDepth(DEPTH + 2));
  const s = d.stats;
  const lines = [
    ['❤ 체력', `${s.hp} / ${s.maxHp}`], ['⚔ 공격력', `${s.atk}`], ['⚡ 빠르기', `초당 ${s.spd}번`],
    ['🏹 사정거리', `${s.reach}칸 ${s.range > 1 ? '(쏨)' : '(때림)'}`], ['🛡 막기', s.def ? `받는 피해 -${s.def}%` : '없음'], ['💨 피하기', s.dodge ? `${s.dodge}%` : '없음'],
  ];
  lines.forEach(([k, v], i) => {
    const y = PY + 322 + i * 34;
    add(scene.add.text(PX + 34, y, k, style(phone ? 24 : 17, '#cfe8ff')).setDepth(DEPTH + 2));
    add(scene.add.text(PX + 296, y, v, style(phone ? 24 : 17, '#ffffff')).setOrigin(1, 0).setDepth(DEPTH + 2));
  });

  // ── 오른쪽: 탭 + 내용
  add(scene.add.text(CX, PY + 15, `📖 ${d.name} 상세`, style(phone ? 28 : 22, '#ffffff', { stroke: '#000', strokeThickness: 3 })).setDepth(DEPTH + 2));
  if (!scene.live) add(helpButton(scene, PX + PW - 108, PY + 35, u.kind === 'weak' ? 'slime' : d.kit ? 'kit' : 'traits',
    {depth:DEPTH+3, unit:u.kind === 'weak' ? u : undefined}));
  let tabIdx = 0, content = null, scrollY = 0, maxScroll = 0, tabBtns = [];
  const maskG = scene.make.graphics({ x: 0, y: 0, add: false });
  maskG.fillStyle(0xffffff).fillRect(CX - 6, CY - 4, CW + 12, CH + 8);
  const mask = maskG.createGeometryMask();
  const canSwap = u.kind === 'chimera' && scene.state?.phase !== 'fight' && !scene.live;
  const paintTab = () => {
    content?.destroy(true); scrollY = 0;
    const t = d.tabs[tabIdx];
    content = scene.add.container(CX, CY).setDepth(DEPTH + 2); content.setMask(mask);
    let y = 0;
    for (const sec of t.sections) {
      content.add(scene.add.text(0, y, `${sec.icon} ${sec.title}`, style(phone ? 32 : 19, '#ffd84d', { stroke: '#000', strokeThickness: 3 })));
      y += phone ? 48 : 32;
      for (const r of sec.rows) {
        const col = r.locked ? '#7f8a9c' : '#ffe9a8';
        const k = r.kit, ic = k ? kitIcon(scene, data, k, phone ? 40 : 32, y + (phone ? 40 : 30), phone ? 72 : 56) : null, X = ic ? (phone ? 90 : 72) : 8, W = CW - 12 - X;      // 스킬셋은 왼쪽에 아이콘
        const nm = scene.add.text(X, y, `${r.locked ? '🔒 ' : ''}${r.name}`, style(phone ? 28 : 17, k && !r.locked ? RANK_INK[k.rank] : col, {wordWrap:{width:W - (k?.swap && canSwap ? 150 : 0),useAdvancedWrap:true}}));
        const row = phone ? nm.height+8 : 24;
        const ds = scene.add.text(X, y + row, r.desc, style(phone ? 28 : 16, r.locked ? '#7f8a9c' : '#e8ecf4', { wordWrap: { width: W }, lineSpacing: 3 }));
        content.add([nm, ds]); if (ic) content.add(ic);
        let low = row + ds.height;
        if (r.plus) { const pl = scene.add.text(X, y + low + 2, r.plus, style(phone ? 25 : 15, r.plusOn ? '#ff9ae0' : '#76809a', { wordWrap: { width: W } })); content.add(pl); low += pl.height + 2; }
        if (k?.swap && canSwap) {      // 키메라: 이 칸을 다른 부모의 스킬로
          const t = scene.add.text(CW - 8, y - 2, `⇄ ${data.unitById[k.swap]?.name ?? ''} 것으로`, style(phone ? 26 : 16, '#241304', { backgroundColor: '#ffd84d', padding: { x: 10, y: 4 } })).setOrigin(1, 0).setInteractive({ useHandCursor: true });
          t.on('pointerup', (p) => { if (p.y < CY - 4 || p.y > CY + CH + 4 || Math.abs(scrollY - (t.downY ?? scrollY)) > 6) return; swapSkill(u, k.slot); sfx('evolve'); d = animalDetail(u, data); const at = scrollY; paintTab(); setScroll(at); opts.onSwap?.(); }); t.on('pointerdown', () => { t.downY = scrollY; }); content.add(t);
        }
        y += Math.max(low, ic ? (phone ? 80 : 62) : 0) + (phone ? 22 : 12);
      }
      y += 8;
    }
    maxScroll = Math.max(0, y - CH);
    arrow.setVisible(maxScroll > 0);
    tabBtns.forEach((b, i) => b.set(i === tabIdx ? `▶ ${d.tabs[i].title}` : d.tabs[i].title));
  };
  const arrow = add(scene.add.text(CX + CW - 6, CY + CH - 2, phone ? '위로 밀어 보세요' : '▼ 더 있어요 (휠·끌기)', style(phone ? 24 : 14, '#ffd84d', { backgroundColor: '#121a2eee', padding: { x: 6, y: 2 } })).setOrigin(1, 1).setDepth(DEPTH + 4));
  d.tabs.forEach((t, i) => {
    const b = button(scene, CX + 90 + i * 190, TAB_Y, 176, phone ? 56 : TAB_H, t.title, () => { tabIdx = i; sfx('click'); paintTab(); }, { depth: DEPTH + 3, size: 16, fill: 0x1f2a4a });
    tabBtns.push(b); objs.push(b);
  });
  paintTab();
  objs.push({ destroy: () => { content?.destroy(true); mask.destroy(); maskG.destroy(); } });
  function setScroll(v) { scrollY = Phaser.Math.Clamp(v, 0, maxScroll); content?.setY(CY - scrollY); arrow.setVisible(scrollY < maxScroll - 2); };
  const wheel = (p, over, dx, dy) => setScroll(scrollY + dy * 0.6);
  scene.input.on('wheel', wheel);
  let dragY = null;
  const down = (p) => { if (p.x > CX - 10 && p.x < CX + CW + 10 && p.y > CY && p.y < CY + CH) dragY = p.y + scrollY; };
  const move = (p) => { if (dragY != null && p.isDown) setScroll(dragY - p.y); };
  const up = () => { dragY = null; };
  scene.input.on('pointerdown', down); scene.input.on('pointermove', move); scene.input.on('pointerup', up);
  const esc = () => close();
  scene.input.keyboard?.once('keydown-ESC', esc);
  scene.detailOff = () => { scene.input.off('wheel', wheel); scene.input.off('pointerdown', down); scene.input.off('pointermove', move); scene.input.off('pointerup', up); scene.input.keyboard?.off('keydown-ESC', esc); };

  const cb = button(scene, PX + PW - 90, PY + PH - 34, 150, phone ? 58 : 40, '닫기 ✕', close, { depth: DEPTH + 3, size: 18, fill: 0x4a2a2a });
  objs.push(cb);
  add(scene.add.text(CX, PY + PH - 34, scene.state?.phase === 'fight' ? '전투는 멈춰 있어요 · 닫으면 이어져요' : '', style(14, '#9fb0c8')).setOrigin(0, 0.5).setDepth(DEPTH + 2));
  return { close };
}

export function closeDetail(scene) {
  sfx('menuClose');
  scene.detailOff?.(); scene.detailOff = null;
  scene.detailObjs?.forEach((o) => o.destroy?.());
  scene.detailObjs = null; scene.detailHold = false; scene.modalOpen = !!scene.detailPrevModal;
}
