import { fsGap } from './fullscreenBtn.js';
import { helpButton } from './systemGuideUi.js';
import Phaser from 'phaser';
import { button, title, style, panel, showTip, hideTip, drawPanel, drawCard, drawBadge } from './ui.js';
import { PAL, BORDER } from './tokens.js';
import { buildData } from '../logic/data.js';
import { talentState, buyTalent, resetTalents, writeSave, talentPoints, talentPointsMax } from '../logic/meta.js';

/** 등급만큼 쌓인 값으로 설명을 바꿈: '브루저 체력 +6%' × 2등급 → '브루저 체력 +12%' */
// UI 2차: 칸에 보이는 짧은 문구(뜻은 같음). 전체 설명은 칸에 마우스를 올리면 풍선으로 그대로 나온다.
export const SHORT_DESC = { f4: '힘싸움 승리 시 기절 +0.3초', f5: '맞으면 근접 적에 6% 되돌림', d4: '날아드는 적 요격 +15%', d5: '근접 딜러 준 피해 3% 회복', m5: '밀릴 때 함성 한 번 더', j4: '승리마다 슬라임 +2% (5번)' };
export const scaledDesc = (desc, rank) => (rank <= 1 ? desc : desc.replace(/\d+(\.\d+)?/, (m) => String(+(parseFloat(m) * rank).toFixed(1))));
import { sfx } from './sfx.js';
import { resourceZone } from './resourceUi.js';
import { VIEW, talentsView, doneLabel } from '../logic/doneState.js';

/** 스킬트리: 판이 끝나면 남는 유물 조각으로 여러 갈래의 특성을 차례로 찍는다. */
export default class TalentScene extends Phaser.Scene {
  constructor() { super('Talent'); }

  create(d) {
    this.back = d?.back ?? 'StageSelect';
    this.D = buildData(this.registry.get('raw'));
    this.save = this.registry.get('save');
    this.cameras.main.setBackgroundColor('#0e141b');
    if (this.textures.exists('bg-title')) this.add.image(640, 360, 'bg-title').setDisplaySize(1280, 720).setAlpha(0.3);
    helpButton(this, 925, 36, 'upgrade');
    title(this, 640, 52, '별자리 나무', 40);
    this.add.text(640, 92, '판이 끝나면 들고 있던 유물이 조각💎으로 돌아와요. 가지마다 아래 별부터, 별마다 3등급까지 밝혀요.', style(14, '#cfd8dc')).setOrigin(0.5);
    this.pointText = this.add.text(210 + fsGap(24), 50, '', style(18, '#ffe9a8', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5);
    if (this.save.talentRefund) { const n = this.save.talentRefund; delete this.save.talentRefund; writeSave(this.registry.get('storage'), this.save); this.time.delayedCall(300, () => { const t = this.add.text(640, 360, `별자리 나무가 새로 짜였어요\n예전에 쓴 조각 💎${n}개를 돌려받았어요`, style(24, '#ffffff', { align: 'center', backgroundColor: '#1f2a4aee', padding: { x: 24, y: 16 }, stroke: '#000', strokeThickness: 3 })).setOrigin(0.5).setDepth(50); this.tweens.add({ targets: t, alpha: 0, delay: 3200, duration: 500, onComplete: () => t.destroy() }); }); }
    panel(this, 1040, 28, 200, 44, { r: 22, plain: true });
    this.shardText = this.add.text(1130, 50, '', style(20, '#e0c3ff', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5);
    resourceZone(this, 'shards', 1140, 50, 200, 48, { mark: [1220, 50] });
    this.layer = this.add.container(0, 0);
    button(this, 120, 670, 180, 46, '← 돌아가기', () => this.scene.start(this.back));
    button(this, 1140, 670, 200, 46, '↺ 전부 되돌리기', () => { const n = resetTalents(this.save, this.D); if (n) { writeSave(this.registry.get('storage'), this.save); sfx('down'); this.paint(); } }, { variant: 'danger', size: 15, tip: '쓴 조각을 모두 돌려받고 다시 찍기' });
    this.input.keyboard.on('keydown-ESC', () => this.scene.start(this.back));
    this.paint();
  }

  paint() {
    hideTip(this);
    this.layer.removeAll(true);
    const { D, save } = this;
    this.shardText.setText(`💎 조각 ${save.shards ?? 0}`);
    this.pointText.setText(`⭐ 밝힌 별 ${talentPoints(save)} / ${talentPointsMax(D)}${talentsView(save, D) === VIEW.DONE ? '  ' + doneLabel() : ''}`);
    const g = this.add.graphics(); this.layer.add(g);
    // 별이 여섯인 가지(성장: 영물의 기품)가 있으면 칸 사이를 조금 좁혀 한 화면에(2026-11-29)
    const rows = Math.max(...D.talents.branches.map((b) => b.nodes.length)), Y0 = rows > 5 ? 600 : 580, STEP = rows > 5 ? 80 : 96;
    D.talents.branches.forEach((b, bi) => {
      const N = D.talents.branches.length, cw = Math.min(290, 1220 / N), x = 640 - (N * cw) / 2 + cw * (bi + 0.5), col = Phaser.Display.Color.HexStringToColor(b.color).color;
      const hw = cw / 2 - 8, nw = hw - 6;
      // 가지가 7개 이상(슬라임 가지, 2026-11-29)이면 칸이 좁음 → 별 동그라미를 작게, 칸을 위아래로 키워 설명이 칸 안에 들어가게
      const tight = N > 6, BH = rows > 5 ? (tight ? 37 : 34) : tight ? 42 : 34,   /* 별 여섯 줄이면 칸 높이를 줄여 겹치지 않게 */ IX = 24;   // UI 2차: 아이콘은 이름 줄 앞으로, 설명은 칸 너비 전체(예전엔 아이콘 칸 때문에 설명이 좁아 잘렸음)
      drawPanel(g, x - hw, 118, hw * 2, 520, { plain: true, alpha: 0.88, stroke: col });   // UI 2차: 공용 패널(갈래 색 안쪽 테)
      this.layer.add(this.add.text(x, 142, `${b.icon} ${b.name}`, style(20, b.color, { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5));
      b.nodes.forEach((n, i) => {
        const y = Y0 - i * STEP, st = talentState(save, D, n.id);
        const rank = st.rank ?? 0, max = st.max ?? 1, full = st.reason === 'owned', owned = rank > 0, open = st.ok || st.reason === 'shards' || owned;
        if (i > 0) { g.lineStyle(5, owned ? col : PAL.s3, owned ? 0.95 : 0.7).lineBetween(x - nw + IX, y + BH, x - nw + IX, y + STEP - BH); }
        drawCard(g, x - nw, y - BH, nw * 2, BH * 2, { on: open, rim: owned || open ? col : null });
        if (owned) g.fillStyle(col, 0.1 + 0.06 * rank).fillRoundedRect(x - nw + 2, y - BH + 2, nw * 2 - 4, BH * 2 - 4, 10);
        if (full) g.lineStyle(BORDER.outline, col, 1).strokeRoundedRect(x - nw + 1, y - BH + 1, nw * 2 - 2, BH * 2 - 2, 11);
        const lines = BH * 2 >= 84 ? 3 : 2;
        const icon = this.add.text(x - nw + 16, y - BH + 15, open ? n.icon : '🔒', style(18)).setOrigin(0.5).setAlpha(open ? 1 : 0.6);
        const nm = this.add.text(x - nw + 30, y - BH + 5, n.name, style(14, owned ? '#ffffff' : open ? '#e8eef2' : '#b9c4d0')).setOrigin(0, 0);
        const ds = this.add.text(x - nw + 8, y - BH + 25, scaledDesc(SHORT_DESC[n.id] ?? n.desc, rank), style(14, owned ? '#eef3f5' : '#c6d2de', { wordWrap: { width: nw * 2 - 16, useAdvancedWrap: true }, lineSpacing: -1, maxLines: lines })).setOrigin(0, 0);
        // 등급 점(●●○)과 다음 등급 값
        // 등급 점: 칸 오른쪽 위 테두리에 걸쳐서(이름과 안 겹치게)
        const pips = this.add.graphics();
        for (let k = 0; k < max; k++) { const px = x + nw - 14 - (max - 1 - k) * 13, py = y - BH; pips.fillStyle(PAL.ink, 1).fillCircle(px, py, 6); pips.fillStyle(k < rank ? col : PAL.s3, 1).fillCircle(px, py, 4.5); pips.lineStyle(BORDER.inner, k < rank ? 0xffffff : 0x55667a, k < rank ? 0.9 : 0.8).strokeCircle(px, py, 4.5); }
        // 비용 알약: 칸 왼쪽 아래 테두리에 걸쳐서(등급 점은 오른쪽 위라 안 겹침)
        { const cl = full ? doneLabel() : `💎${st.cost}`; var cost = this.add.text(x - nw + 4 + 24, y + BH, cl, style(14, full ? '#8ee69c' : st.ok ? '#e0c3ff' : '#c9d3dc', { stroke: '#1c1024', strokeThickness: 3 })).setOrigin(0.5);
          const cw2 = Math.max(46, cost.width + 16); drawBadge(pips, x - nw + 4 + 24 - cw2 / 2, y + BH - 11, cw2, 22, owned ? PAL.s1 : PAL.s0, 0.8, col); cost.setX(x - nw + 28); }
        const z = this.add.zone(x, y, nw * 2, BH * 2).setInteractive({ useHandCursor: st.ok });
        const next = full ? '' : `\n다음 ${rank + 1}등급: ${scaledDesc(n.desc, rank + 1)} · 💎${st.cost}`;
        z.on('pointerover', () => showTip(this, `${n.name}  (${rank}/${max}등급)\n${n.tale}${owned ? `\n· 지금: ${scaledDesc(n.desc, rank)}` : ''}${next}${full ? '\n(끝까지 밝힘)' : st.ok ? '\n(누르면 밝히기)' : st.reason === 'locked' ? '\n(아래 별부터 밝혀야 함)' : '\n(조각 부족)'}`, x, y - 40));
        z.on('pointerout', () => hideTip(this));
        z.on('pointerdown', () => {
          const r = buyTalent(save, D, n.id);
          if (!r.ok) { this.tweens.add({ targets: [icon, nm], x: '+=4', duration: 40, yoyo: true, repeat: 2 }); return; }
          writeSave(this.registry.get('storage'), save); sfx('evolve');
          this.paint();
          const star = this.add.star(x - nw + 16, y - BH + 15, 8, 10, 34, col, 0.9); this.layer.add(star);
          this.tweens.add({ targets: star, scale: 2.2, alpha: 0, angle: 90, duration: 500, onComplete: () => star.destroy() });
        });
        this.layer.add([pips, icon, nm, ds, cost, z]);
      });
    });
  }
}
