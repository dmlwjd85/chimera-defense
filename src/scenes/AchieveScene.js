import { fsGap } from './fullscreenBtn.js';
import { helpButton } from './systemGuideUi.js';
import Phaser from 'phaser';
import { button, tab, title, style, panel } from './ui.js';
import { buildData } from '../logic/data.js';
import { achList, checkAchievements, journeyGoal, goalGuide } from '../logic/achievements.js';
import { writeSave } from '../logic/meta.js';
import { makeSmoothScroll } from './smoothScroll.js';

// 업적과 안내. 화면 밖 항목은 누를 수 없게 목록 좌표로 선택한다.
export default class AchieveScene extends Phaser.Scene {
  constructor() { super('Achieve'); }

  create(d) {
    const D = buildData(this.registry.get('raw')), save = this.registry.get('save');
    if (checkAchievements(save, D).length) writeSave(this.registry.get('storage'), save);   // 무릉도원 등 판 밖에서 채운 것도 여기서 받음
    const all = achList(save, D), done = all.filter((a) => a.done).length;
    const groups = D.achievements.groups ?? {};
    const tabId = d?.tab ?? 'all';
    this.cameras.main.setBackgroundColor('#141a21');
    if (this.textures.exists('bg-title')) this.add.image(640, 360, 'bg-title').setDisplaySize(1280, 720).setAlpha(0.45);
    helpButton(this, 201 + fsGap(24), 36, 'result');
    title(this, 640, 40, `🏆 업적 ${done} / ${all.length}`, 34);
    const tabs = [['all', '전체'], ...Object.entries(groups)];
    const tw = Math.min(124, 1180 / tabs.length);
    tabs.forEach(([id, label], i) => {
      const n = id === 'all' ? all : all.filter((a) => a.group === id), k = n.filter((a) => a.done).length;
      tab(this, 640 - ((tabs.length - 1) * tw) / 2 + i * tw, 92, tw - 6, 48, `${label}\n${k}/${n.length}`, id === tabId, () => this.scene.restart({ tab: id }), { size: 15 });
    });
    const pool = tabId === 'all' ? all : all.filter(a => a.group === tabId);
    const goal = journeyGoal(save, D, pool);
    const guide = goalGuide(save, D, goal);
    const tracked = goal && goal.id === save.trackedAchievement;
    panel(this, 40, 122, 1200, 90, { stroke: 0xe7ba6a });
    const pinned = all.find(a => !a.done && a.id === save.trackedAchievement);
    const heading = goal ? (tracked ? '내 목표' : '추천 목표') + '    ' + goal.name + '    ' + goal.value + ' / ' + goal.target
      : tabId === 'all' ? '모든 업적 달성!' : '이 분류의 업적을 모두 달성했어요!';
    const otherTab = pinned && !tracked;
    const focus = otherTab ? '내 목표   '+pinned.name+'  '+pinned.value+' / '+pinned.target
      +'      ·      '+heading.replace('추천 목표','이 분류 추천') : heading;
    const headingText = this.add.text(70, 135, focus, style(23, '#ffe09b'));
    if (headingText.width>880) headingText.setScale(880/headingText.width);
    const tip = this.add.text(70, 170, !goal && done !== all.length ? '다른 분류에서 다음 목표를 골라 보세요.' : guide.tip, style(18, '#e2ecf5'));
    if (tip.width > 880) tip.setScale(880 / tip.width);
    button(this, 1098, 167, 228, 56, guide.label, () => this.scene.start(guide.scene, { challenges: !!guide.challenges }), { size: 20, variant: 'jade' });
    panel(this, 40, 222, 1200, 422);
    const before = new Set(this.children.list);
    // 안 끝난 것(많이 한 순) 먼저, 끝난 건 뒤로
    const list = pool
      .map((a, i) => ({ a, i })).sort((x, y) => (x.a.done - y.a.done) || (x.a.done ? x.i - y.i : (y.a.value / y.a.target - x.a.value / x.a.target) || x.i - y.i)).map((x) => x.a);
    list.forEach((a, i) => {
      const x = 60 + (i % 2) * 590, y = 234 + Math.floor(i / 2) * 101;
      const g = this.add.graphics();
      g.fillStyle(a.done ? 0x3b3420 : 0x1e2530, 0.95).fillRoundedRect(x, y, 570, 91, 10);
      g.lineStyle(2, a.done ? 0xd4b06a : a.id === goal?.id ? 0x64dbc1 : 0x3a4656, 1).strokeRoundedRect(x, y, 570, 91, 10);
      this.add.text(x + 34, y + 41, a.icon ?? '🏆', style(30)).setOrigin(0.5).setAlpha(a.done ? 1 : 0.55);
      this.add.text(x + 66, y + 10, (a.id === goal?.id ? '◆ ' : '') + a.name, style(20, a.done ? '#ffd84d' : '#ffffff', { stroke: '#000', strokeThickness: 3 }));
      this.add.text(x + 66, y + 41, a.desc, style(16, a.done ? '#e8d9b0' : '#aab6c4', { wordWrap: { width: 363 } }));
      if (a.done) this.add.text(x + 552, y + 14, '✔ 달성', style(15, '#9cff6b', { stroke: '#000', strokeThickness: 3 })).setOrigin(1, 0);
      else {
        const p = Math.min(1, a.value / a.target), bw = 110;
        g.fillStyle(0x0d1117, 1).fillRoundedRect(x + 446, y + 16, bw, 12, 6);
        if (p > 0) g.fillStyle(0x58b0ff, 1).fillRoundedRect(x + 446, y + 16, Math.max(12, bw * p), 12, 6);
        this.add.text(x + 556, y + 32, `${a.value.toLocaleString()} / ${a.target.toLocaleString()}`, style(15, '#cfd8e3')).setOrigin(1, 0);
      }
    });
    const { page } = makeSmoothScroll(this, this.children.list.filter((o) => !before.has(o)), { x: 40, top: 230, w: 1200, h: 404, barX: 1232 });
    this.input.on('pointerup', p => {
      if (this.scrollDragged || p.getDistance() > 12) return;
      const { x, y } = this.cameras.main.getWorldPoint(p.x, p.y);
      const col = Math.floor((x - 60) / 590), dy = y - 234 - page.y;
      if (y < 230 || y > 634 || dy < 0 || dy % 101 > 91 || col < 0 || col > 1 || (x - 60) % 590 > 570) return;
      const chosen = list[2 * Math.floor(dy / 101) + col];
      if (!chosen || chosen.done) return;
      const trackedAchievement = save.trackedAchievement === chosen.id ? null : chosen.id;
      const next = { ...save, trackedAchievement };
      if (!writeSave(this.registry.get('storage'), next)) return;
      Object.assign(save, next);
      this.scene.restart({ tab: tabId });
    });
    button(this, 120, 685, 160, 44, '← 타이틀', () => this.scene.start('Title'));
    this.add.text(625, 684, '카드를 눌러 목표 지정 · 다시 눌러 해제     |     달성마다 영혼석 +2', style(18, '#eadfc4')).setOrigin(0.5);
    button(this, 1134, 684, 210, 48, '영혼석 상점', () => this.scene.start('SoulStore', { back: 'Achieve' }), { size: 18 });
  }
}
