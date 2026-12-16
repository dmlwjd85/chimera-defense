import { helpButton } from './systemGuideUi.js';
import Phaser from 'phaser';
import { button, tab, title, style, panel } from './ui.js';
import { buildData } from '../logic/data.js';
import { achList, checkAchievements } from '../logic/achievements.js';
import { writeSave } from '../logic/meta.js';
import { makeSmoothScroll } from './smoothScroll.js';

// 업적 100개 + 안내(2026-12-09 사용자 "업적 100개로 늘리고 안내까지"): 묶음 탭, 업적마다 얻는 법과 진행 막대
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
    helpButton(this, 201, 36, 'result');
    title(this, 640, 40, `🏆 업적 ${done} / ${all.length}`, 34);
    const tabs = [['all', '전체'], ...Object.entries(groups)];
    const tw = Math.min(124, 1180 / tabs.length);
    tabs.forEach(([id, label], i) => {
      const n = id === 'all' ? all : all.filter((a) => a.group === id), k = n.filter((a) => a.done).length;
      tab(this, 640 - ((tabs.length - 1) * tw) / 2 + i * tw, 92, tw - 6, 40, `${label}\n${k}/${n.length}`, id === tabId, () => this.scene.restart({ tab: id }), { size: 12 });
    });
    panel(this, 40, 124, 1200, 526);
    const before = new Set(this.children.list);
    // 안 끝난 것(많이 한 순) 먼저, 끝난 건 뒤로
    const list = (tabId === 'all' ? all : all.filter((a) => a.group === tabId))
      .map((a, i) => ({ a, i })).sort((x, y) => (x.a.done - y.a.done) || (x.a.done ? x.i - y.i : (y.a.value / y.a.target - x.a.value / x.a.target) || x.i - y.i)).map((x) => x.a);
    list.forEach((a, i) => {
      const x = 60 + (i % 2) * 590, y = 136 + Math.floor(i / 2) * 92;
      const g = this.add.graphics();
      g.fillStyle(a.done ? 0x3b3420 : 0x1e2530, 0.95).fillRoundedRect(x, y, 570, 82, 10);
      g.lineStyle(2, a.done ? 0xd4b06a : 0x3a4656, 1).strokeRoundedRect(x, y, 570, 82, 10);
      this.add.text(x + 34, y + 41, a.icon ?? '🏆', style(30)).setOrigin(0.5).setAlpha(a.done ? 1 : 0.55);
      this.add.text(x + 66, y + 10, a.name, style(18, a.done ? '#ffd84d' : '#ffffff', { stroke: '#000', strokeThickness: 3 }));
      this.add.text(x + 66, y + 36, a.desc, style(13, a.done ? '#e8d9b0' : '#aab6c4', { wordWrap: { width: 400 } }));
      if (a.done) this.add.text(x + 552, y + 14, '✔ 달성', style(15, '#9cff6b', { stroke: '#000', strokeThickness: 3 })).setOrigin(1, 0);
      else {
        const p = Math.min(1, a.value / a.target), bw = 110;
        g.fillStyle(0x0d1117, 1).fillRoundedRect(x + 446, y + 16, bw, 12, 6);
        if (p > 0) g.fillStyle(0x58b0ff, 1).fillRoundedRect(x + 446, y + 16, Math.max(12, bw * p), 12, 6);
        this.add.text(x + 556, y + 32, `${a.value.toLocaleString()} / ${a.target.toLocaleString()}`, style(12, '#cfd8e3')).setOrigin(1, 0);
      }
    });
    makeSmoothScroll(this, this.children.list.filter((o) => !before.has(o)), { x: 40, top: 130, w: 1200, h: 514, barX: 1232 });
    button(this, 120, 685, 160, 44, '← 타이틀', () => this.scene.start('Title'));
    this.add.text(1210, 685, '업적은 판이 끝날 때 · 이 화면을 열 때 받아요', style(13, '#8a97a8')).setOrigin(1, 0.5);
  }
}
