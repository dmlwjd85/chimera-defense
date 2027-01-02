import { realmBoard } from './realmBoard.js';
import { WORLDS, WORLD_IDS } from '../logic/worlds.js';
import { fsGap } from './fullscreenBtn.js';
import { phoneLayout } from '../logic/reading.js';
import { readDetails, fitLine } from './readingUi.js';
import { helpButton, showSystemGuide } from './systemGuideUi.js';
import { resourceZone } from './resourceUi.js';
import { PAL, BORDER } from './tokens.js';
import Phaser from 'phaser';
import { cardImage, button, title, style, panel, showTip, hideTip , speciesImage } from './ui.js';
import { buildData } from '../logic/data.js';
import { stageUnlocked, starsOf, totalStars, nextUnlock, gateText, unlockedAnimals, unlockGauge, writeSave } from '../logic/meta.js';
import { drawGauge, showUnlockPicker } from './unlockFx.js';
import { soulGaps, soulSig } from '../logic/soul.js';
import { DAILY_RULES, dailyOf, endlessStages } from '../logic/gauntlet.js';
import { VIEW, talentsView, dailyChallengeAttention, doneLabel } from '../logic/doneState.js';
import { DONE_BTN } from './doneUi.js';
import { sfx, unlockAudio } from './sfx.js';
import { startStage } from './StoryScene.js';
import { storyOf } from '../logic/stageStory.js';
import { STAGE_PAGE, pageCount, pageOfIndex, pageRange, clampPage } from '../logic/paging.js';
import { WorldMap, queueWorld, worldReady } from './worldMap.js';
import { queueReactFx } from './relayStage.js';

const ZONE_NAME = { village: '마을', field: '들판', forest: '숲', plains: '대평원', mountain: '산', wetland: '습지' };
const BOSS_ROLE = {
  boss_boar: '둔화가 없으면 힘들다', boss_bat: '대공이 없으면 힘들다', boss_shadow: '광역이 없으면 힘들다',
  boss_bone: '근접과 땅·빛이 열쇠', boss_frost: '원거리와 불·빛이 열쇠', boss_lich: '넋은 원거리로, 해골은 근접으로',
};
const stars = (n, max = 3) => '★'.repeat(n) + '☆'.repeat(max - n);
const mmss = (t) => `${Math.floor(t / 60)}분 ${String(t % 60).padStart(2, '0')}초`;

/**
 * World map: stage cards (12 to a page, 4 x 3), star totals and the animals stars call in.
 * 2026-12-13: 스테이지가 13개가 되면서 13번째 칸이 아래 설명 판에 가려 안 보였음 → 12칸씩 장으로 나누고 '다음 장'으로 넘김.
 */
export default class StageSelectScene extends Phaser.Scene {
  constructor() { super('StageSelect'); }
  preload() { queueWorld(this); queueReactFx(this); }

  create(d) {
    this.pageLabel = this.prevBtn = this.nextBtn = null;   // 장면을 다시 열면 지난 단추는 이미 없어진 것
    this.chal = null;   // 장면을 다시 열 때 지난 도전 창 표시가 남아 🏆 도전이 먹통이던 문제(2026-12-09)
    const data = this.D = buildData(this.registry.get('raw'));
    const save = this.S = this.registry.get('save');
    const cfg = data.config;
    this.cameras.main.setBackgroundColor('#141a21'); this.phoneMap = phoneLayout(); this.world = null; this.picked = null;
    const atlas=this.registry.get('atlas');
    const world=d?.realm??atlas?.w;
    if (!d?.list && !d?.challenges && WORLDS[world] && world!=='normal') {
      realmBoard(this,world,d?.place??atlas?.id);
      return;
    }
    this.registry.remove('atlas');
    if(d?.realm==='normal' && WORLD_IDS.includes(d.place)) d={...d,at:WORLD_IDS.indexOf(d.place)};
    if (!d?.list && worldReady(this)) { this.world = new WorldMap(this, d ?? {}); if (d?.challenges) { this.world.closeSheet(); this.showChallenges(); } return; }          // 살아 있는 지도(worldMap.js). '목록'을 누르면 예전 칸으로
    if (this.textures.exists('bg-title')) this.add.image(640, 360, 'bg-title').setDisplaySize(1280, 720).setAlpha(0.45);
    title(this, 200 + fsGap(18), 31, '세계 지도', 30); if (worldReady(this)) button(this, 640 + 420, 469, 170, 32, '지도로 보기', () => this.scene.restart({}), { size: 14, variant: 'jade' });
    helpButton(this, 57, 73, 'map', { width:96, height:34, label:'?  안내' });

    // 별과 동물 해금은 별도로 진행된다.
    const total = totalStars(save), max = (data.stages.length + (cfg.roadmap?.length ?? 0)) * 3;
    const starText = this.add.text(290, 30, `⭐ ${total}`, style(26, '#ffd84d', { stroke: '#000', strokeThickness: 4 }));
    resourceZone(this, 'stars', 336, 58, 104, 68, { mark: [starText.x + starText.width + 16, 46] });
    this.add.text(292, 72, `/ ${max}`, style(14, '#aabbcc'));
    const nx = nextUnlock(save, data);
    const track = cfg.roster?.unlocks ?? [];
    const { pending, progress } = unlockGauge(save,data);
    track.forEach((u, i) => {
      const x = 420 + i * 62, got = unlockedAnimals(save, data).includes(u.id), unit = data.unitById[u.id];
      cardImage(this, x - 25, 15, 50, 50, { sunk: !got, sel: got, on: got || nx?.id === u.id, ...(nx?.id === u.id && !got ? { rim: PAL.success } : {}) });
      const im0 = speciesImage(this, u.id, 'young', x, 40, 40); if (im0) { if (!got) im0.setTintFill(PAL.s3).setAlpha(0.9); }
      if (!im0) this.add.text(x, 40, got ? unit.name[0] : '?', style(18)).setOrigin(0.5);
      this.add.text(x, 73, got ? '합류' : '🔒', style(11, got ? '#58d68d' : nx?.id === u.id ? '#9cff6b' : '#8899aa')).setOrigin(0.5);
      const z = this.add.zone(x, 44, 56, 66).setInteractive({useHandCursor:true});
      z.on('pointerdown', (p,lx,ly,ev) => {
        ev?.stopPropagation();
        showSystemGuide(this.scene.get('HomeOverlay'),this,'unlock');
      });
      z.on('pointerover', () => showTip(this, got ? `${unit.name} · 합류함` : '눌러서 해금 조건 보기', x, 14));
      z.on('pointerout', () => hideTip(this));
    });
    const gx = 420 + track.length * 62 - 10, width = 1260 - gx;
    drawGauge(this, gx, 40, width, data, save);
    resourceZone(this, 'gauge', gx + width / 2, 34, width, 44, { depth: 22, mark: [gx + width - 10, 27] });
    if (pending) {
      button(this, gx+width/2, 76, width, 34, '🎁 새 친구 고르기 ×'+pending, () =>
        showUnlockPicker(this, data, save, this.registry.get('storage'), () => this.scene.restart({ page: this.page })),
        { size:16, fill:0x2e5a3a, stroke:PAL.success, depth:30 });
    } else {
      const n = cfg.roster.starter.length;
      const label = !progress.slots && progress.next ? '다음 자리  '+gateText(progress.next) : '동물 해금  '+(n+progress.joined)+'/'+(n+progress.total);
      helpButton(this,gx+width/2,76,'unlock',{label:'?  '+label,width,height:34,depth:30});
    }

    // 한 장에 12칸(4 x 3). 칸 높이를 조금 줄여 설명 판 위에 장 넘기는 줄을 둠
    const W = 294, GX = 12, X0 = 640 - (4 * W + 3 * GX) / 2;
    const cards = this.cards = [
      ...data.stages.map((st, i) => ({ n: i + 1, st })),
      ...(cfg.roadmap ?? []).map((r) => ({ n: r.n, road: r })),
    ];
    const lastOpen = this.lastOpen = cards.reduce((k, c, i) => (c.st && stageUnlocked(save, data, c.st.id) ? i : k), 0);
    this.pageN = pageCount(cards.length, STAGE_PAGE);
    this.page = clampPage(d?.page ?? pageOfIndex(lastOpen, STAGE_PAGE), this.pageN);
    this.sel = this.add.graphics().setDepth(5);
    this.cardPos = [];
    this.pageObjs = [];
    this.drawPage();
    if (this.pageN > 1) {
      const flip = (dir) => { const to = clampPage(this.page + dir, this.pageN); if (to === this.page) return; unlockAudio(); sfx('page'); this.page = to; this.drawPage(); this.pickOnPage(); };
      this.prevBtn = button(this, 640 - 170, 469, 170, 32, '◀ 이전 장', () => flip(-1), { size: 14, variant: 'secondary' });
      this.nextBtn = button(this, 640 + 170, 469, 170, 32, '다음 장 ▶', () => flip(1), { size: 14, variant: 'secondary' });
      this.pageLabel = this.add.text(640, 469, '', style(15, '#ffe2b8', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5);
      this.input.keyboard?.on('keydown-LEFT', () => { if (!this.chal) flip(-1); });
      this.input.keyboard?.on('keydown-RIGHT', () => { if (!this.chal) flip(1); });
      this.paintPager();
    }

    panel(this, X0, 494, 4 * W + 3 * GX, 132, { alpha: 0.95 });
    this.detail = this.add.container(0, 0).setDepth(2);
    this.pickOnPage();

    button(this, 118, 672, 156, phoneLayout() ? 64 : 48, '← 처음', () => this.scene.start('Title'));
    { const attn = dailyChallengeAttention(save, data, Date.now(), this.clearedCount());
      button(this, 896, 672, 208, phoneLayout() ? 64 : 48, attn ? '🏆 도전 ❗' : '🏆 도전', () => this.showChallenges(), { size: 16, variant: 'secondary', tip: '무제한 도전 · 일일 도전 · 덱 대결' }); }
    button(this, 201, 74, 140, 28, save.guideOff ? '💡 자동 팁 꺼짐' : '💡 자동 팁 켜짐', () => { save.guideOff = !save.guideOff; writeSave(this.registry.get('storage'), save); this.scene.restart({ page: this.page }); }, { size: 12, fill: save.guideOff ? PAL.s1 : 0x3a5a2a, tip: '전투·보상 때 추천 행동 안내' });
    const sp = data.unitById[save.soulPet];
    button(this, 312, 672, 208, phoneLayout() ? 64 : 48, '🛒 통합 상점', () => this.scene.start('SoulStore', { back: 'StageSelect' }), { size: 18, variant: 'secondary' });
    button(this, 604, 672, 352, phoneLayout() ? 64 : 48, sp ? `🐾 덱 · 👑${sp.name}` : '🐾 덱', () => this.scene.start('Deck', { stageId: this.picked ?? null }), { variant: 'secondary', size: 16, tip: '주인공 한 마리와 약점을 메울 동료 고르기' });
    { const tv = talentsView(save, data); button(this, 1125, 672, 226, phoneLayout() ? 64 : 48, tv === VIEW.DONE ? doneLabel('✨ 강화') : `✨ 강화 💎${save.shards ?? 0}`, () => this.scene.start('Talent', { back: 'StageSelect' }), { ...(tv === VIEW.DONE ? DONE_BTN : { fill: 0x3a2466, stroke: PAL.magic }), size: 17, tip: '유물 조각으로 특성 찍기' }); }
    if (d?.challenges) this.showChallenges();
  }

  /** 지금 장의 스테이지 칸만 다시 그림(장을 넘길 때마다) */
  drawPage() {
    const data = this.D, save = this.S, cfg = data.config, cards = this.cards;
    const W = 294, H = 112, GX = 12, GY = 8, X0 = 640 - (4 * W + 3 * GX) / 2, Y0 = 92;
    this.pageObjs.forEach((o) => o.destroy());
    const before = new Set(this.children.list);
    const [from, to] = pageRange(cards.length, this.page, STAGE_PAGE);
    this.pageFrom = from; this.pageTo = to;
    this.cardPos = [];
    for (let i = from; i < to; i++) {
      const c = cards[i], k = i - from;
      const x = X0 + (k % 4) * (W + GX), y = Y0 + Math.floor(k / 4) * (H + GY);
      this.cardPos[i] = { x, y, W, H };
      const open = c.st ? stageUnlocked(save, data, c.st.id) : false;
      const clim = cfg.climates?.[(c.st ?? c.road).climate];
      panel(this, x, y, W, H, { alpha: open ? 0.95 : 0.55 });
      const art = c.st ? 'thumb-' + (c.st.art ?? c.st.id) : null;
      if (art && this.textures.exists(art)) {
        const im = this.add.image(x + 62, phoneLayout() ? y + 35 : y + 44, art).setDisplaySize(108, phoneLayout() ? 52 : 64);
        if (!open) im.setTint(PAL.s2);
        if (clim?.tint && open) this.add.rectangle(x + 62, im.y, 108, im.displayHeight, Phaser.Display.Color.GetColor(clim.tint[0], clim.tint[1], clim.tint[2]), clim.tint[3] + 0.12);
      } else {
        this.add.rectangle(x + 62, y + (phoneLayout() ? 35 : 44), 108, phoneLayout() ? 52 : 64, PAL.shade).setStrokeStyle(BORDER.inner, 0x3b4b5e);
        this.add.text(x + 62, y + 44, c.road ? '준비 중' : '🔒', style(c.road ? 13 : 24, '#667788')).setOrigin(0.5);
      }
      if (c.st && !open) this.add.text(x + 62, y + 44, '🔒', style(26)).setOrigin(0.5);
      const name = c.st ? c.st.name : `${c.n} · ${c.road.name}`;
      if (phoneLayout()) {
        fitLine(this.add.text(x+16,y+84,name,style(28,open ? '#fff8ee' : '#d6c4ad')).setOrigin(0,.5), W-32);
        if (open) {
          this.add.text(x+132,y+13,stars(starsOf(save.stages[c.st.id])),style(28,'#ffd95e'));
          fitLine(this.add.text(x+132,y+48,(clim?.icon ?? '')+' '+(clim?.name ?? ''),style(20,'#cfe8ff')),145);
        }
      } else {
        this.add.text(x + 124, y + 10, name, style(15, open ? '#ffe2b8' : '#8a8f96', { wordWrap: { width: W - 132 } }));
        this.add.text(x + 124, y + 36, `${clim?.icon ?? ''} ${clim?.name ?? ''}`, style(13, open ? '#cfe8ff' : '#667788'));
        if (c.st) {
          const rec = save.stages[c.st.id], n = starsOf(rec);
          this.add.text(x + 124, y + 58, stars(n), style(20, n ? '#ffd84d' : '#55606c', { stroke: '#000', strokeThickness: 3 }));
          this.add.text(x + 12, y + 86, open ? `보스 ${data.enemyById[c.st.boss]?.name ?? '-'}` : '앞 스테이지를 깨면 열림', style(12, open ? '#ffb4a8' : '#667788'));
        } else {
          this.add.text(x + 124, y + 68, `보스 ${c.road.boss}`, style(12, '#8a6f6f'));
          this.add.text(x + 12, y + 86, c.road.theme, style(11, '#667788', { wordWrap: { width: W - 24 } }));
        }
      }
      const z = this.add.zone(x + W / 2, y + H / 2, W, H).setInteractive({ useHandCursor: !!c.st });
      z.on('pointerdown', () => { unlockAudio(); sfx('page'); this.pick(i, c); });
    }
    this.pageObjs = this.children.list.filter((o) => !before.has(o));
    this.paintPager();
  }

  /** 장 넘기는 줄: 몇 장째인지, 처음·끝 장에서는 단추 끔 */
  paintPager() {
    if (!this.pageLabel) return;
    this.pageLabel.setText(`${this.page + 1} / ${this.pageN} 장`);
    this.prevBtn.setEnabled(this.page > 0);
    this.nextBtn.setEnabled(this.page < this.pageN - 1);
  }

  /** 지금 장에서 보여 줄 칸: 가장 멀리 열린 스테이지가 이 장에 있으면 그것, 아니면 고르던 칸, 그것도 없으면 첫 칸 */
  pickOnPage() {
    const on = (i) => i >= this.pageFrom && i < this.pageTo;
    const was = this.cards.findIndex((c) => c.st && c.st.id === this.picked);
    const i = on(this.lastOpen) ? this.lastOpen : on(was) ? was : this.pageFrom;
    if (this.cards[i]) this.pick(i, this.cards[i]);
  }

  clearedCount() { return this.D.stages.filter((st) => this.S.stages?.[st.id]?.cleared).length; }

  /** 도전 모음(2026-11-28): ♾ 무제한 도전 · ☀ 일일 도전 · ⚔ 덱 대결 */
  showChallenges() {
    if (this.chal) return;
    const data = this.D, save = this.S, parts = [];
    const add = (o) => { parts.push(o); return o; };
    const close = () => { parts.forEach((o) => o.destroy()); this.chal = null; };
    this.chal = parts;
    const shade = add(this.add.rectangle(640, 360, 1280, 720, PAL.shade, 0.72).setDepth(100).setInteractive());
    shade.on('pointerdown', () => { sfx('menuClose'); close(); });
    const box = add(this.add.graphics().setDepth(101));
    box.fillStyle(0x141a2e, 1).fillRoundedRect(150, 110, 980, 500, 18).lineStyle(BORDER.outline, PAL.rim, 0.9).strokeRoundedRect(150, 110, 980, 500, 18);
    add(this.add.zone(640, 360, 980, 500).setInteractive().setDepth(101));   // 상자 안을 눌러도 안 닫힘
    add(this.add.text(640, 146, '🏆 도전', style(30, '#ffe2b8')).setOrigin(0.5).setDepth(102));
    add(helpButton(this, 1016, 148, 'challenge', {depth:104}));
    const cleared = this.clearedCount(), dy = dailyOf(Date.now(), data, cleared), R = DAILY_RULES[dy.rule], st = data.stageById[dy.stageId];
    const today = save.daily?.day === dy.day ? save.daily : null, open = cleared >= 1;
    const cards = [
      { icon: '♾', name: '무제한 도전', col: 0x1d4a6a, line: PAL.info, lines: ['스테이지 1부터 끝없이 이어 싸움', `스테이지마다 교전 셋(마지막은 보스) · ${endlessStages(data).length}스테이지를 돌면 더 센 다음 바퀴`, `생명 ${data.config.gauntlet?.life ?? 2} · 기록은 이긴 층 수`], rec: `🏆 내 최고 ${save.endless?.best ?? 0}층`, go: () => this.scene.start('Gauntlet', { endless: true }) },
      { icon: '☀', name: '일일 도전', col: 0x5a4a14, line: PAL.gold, lines: [`오늘의 미션 · ${R.name}`, R.desc, `${st?.name ?? ''} · 한 번 지면 끝 · 모두 같은 적`], rec: today?.cleared ? `✔ 오늘 성공${save.dailyStreak?.day === dy.day && save.dailyStreak.n > 1 ? ` · 🔥 ${save.dailyStreak.n}일 연속` : ''}` : `🎁 처음 깨면 💎 ${data.config.gauntlet?.daily?.shards ?? 12}${today ? ` · 오늘 ${today.tries}번 도전` : ''}`, go: () => this.scene.start('Gauntlet', { daily: dy }) },
      { icon: '⚔', name: '덱 대결', col: 0x5a1e1e, line: PAL.danger, lines: ['밴픽 · 한타 · 훈수 · 연습 상대 3팀', '🏅 서버 등수: 내 덱 등록 · 도전', '📡 실시간: 방 번호로 친구와 같이'], rec: `${save.duel?.wins ?? 0}승 ${save.duel?.losses ?? 0}패`, go: () => this.scene.start('Duel') },
    ];
    cards.forEach((c, i) => {
      const x = 180 + i * 312, y = 190, W = 296, H = 330;
      const g = add(this.add.graphics().setDepth(102));
      g.fillStyle(c.col, 0.55).fillRoundedRect(x, y, W, H, 14).lineStyle(BORDER.outline, c.line, 0.9).strokeRoundedRect(x, y, W, H, 14);
      add(this.add.text(x + W / 2, y + 44, c.icon, style(46)).setOrigin(0.5).setDepth(103));
      add(this.add.text(x + W / 2, y + 96, c.name, style(24, '#ffffff')).setOrigin(0.5).setDepth(103));
      add(this.add.text(x + W / 2, y + 132, c.lines[0], style(16, '#ffe2b8', { align: 'center', wordWrap: { width: W - 28 } })).setOrigin(0.5, 0).setDepth(103));
      add(this.add.text(x + W / 2, y + 162, c.lines.slice(1).filter(Boolean).join('\n'), style(13, '#d8d2c2', { align: 'center', wordWrap: { width: W - 28 }, lineSpacing: 5 })).setOrigin(0.5, 0).setDepth(103));
      add(this.add.text(x + W / 2, y + 250, c.rec, style(15, '#9cff6b', { align: 'center', wordWrap: { width: W - 24 } })).setOrigin(0.5).setDepth(103));
      const can = i === 2 || open;
      const b = add(button(this, x + W / 2, y + 294, 200, 46, can ? '▶ 도전' : '🔒 숲 1을 깨면', () => { if (can) c.go(); }, { depth: 104, size: 18, variant: can ? 'primary' : 'off' }));
      b.setEnabled(can);
    });
    add(button(this, 640, 574, 160, 40, '닫기', close, { depth: 104, size: 15 }));
  }

  /** Show one stage in the detail strip. */
  pick(i, c) {
    const data = this.D, save = this.S, cfg = data.config, p = this.cardPos[i];
    this.sel.clear().lineStyle(BORDER.outline, PAL.gold, 1).strokeRoundedRect(p.x - 2, p.y - 2, p.W + 4, p.H + 4, 12);
    this.detail.removeAll(true);
    this.infoBtn?.destroy();
    this.infoBtn = null;
    this.picked = c.st?.id ?? null;
    this.goBtn?.destroy(); this.goBtn = null; this.storyBtn?.destroy(); this.storyBtn = null;
    const add = (o) => { this.detail.add(o); return o; };
    const x = 60, y = 498;
    const info = c.st ?? c.road;
    const clim = cfg.climates?.[info.climate];
    const elem = (ids) => ids.map((e) => cfg.elements.defs[e]?.icon ?? '').join('');
    const phone = phoneLayout(), facts = [];
    const fact = (x, y, msg, options) => {
      if (phone) facts.push(msg);
      else add(this.add.text(x, y, msg, options));
    };
    add(this.add.text(x, y + (phone ? 10 : 0), c.st ? c.st.name : `${c.n} · ${c.road.name}`, style(phone ? 36 : 22, '#ffe2b8')));
    fact(x, y + 34, `${clim?.icon ?? ''} ${clim?.name ?? ''}   ${clim?.strong?.length && clim.strong.length < 8 ? `${elem(clim.strong)} 강해짐` : clim?.strong?.length ? '모든 속성 강해짐' : ''}${clim?.weak?.length ? `   ${elem(clim.weak)} 약해짐` : ''}`, style(15, '#cfe8ff'));
    fact(x, y + 58, `“${clim?.tale ?? ''}”`, style(13, '#9fb3c8', { fontStyle: 'italic' }));
    if (!c.st) {
      if (phone) add(this.add.text(x, y + 65, c.road.theme, style(28,'#fff8ee')));
      fact(x, y + 84, `땅: ${c.road.zones}   보스: ${c.road.boss}   — ${c.road.theme}`, style(13, '#aabbcc'));
      add(this.add.text(1130, y + 50, '준비 중', style(28, '#d6c4ad')).setOrigin(0.5));
      return;
    }
    const st = c.st, open = stageUnlocked(save, data, st.id), rec = save.stages[st.id], boss = data.enemyById[st.boss];
    const kinds = [...new Set(st.waves.flatMap((w) => Object.keys(w.mix)))].filter((id) => data.enemyById[id]?.resist || data.enemyById[id]?.revive).map((id) => data.enemyById[id].name);
    const hz = cfg.gauntlet?.hazards?.[st.id];
    fact(x, y + 84, `땅: ${st.zones.map((z) => ZONE_NAME[z]).join(' → ')}    적 체력 ×${st.mult}${kinds.length ? `    조심: ${kinds.join('·')}` : ''}${hz ? `    지형: ${hz.icon} ${hz.name}` : ''}`, style(13, '#aabbcc'));
    const gaps = save.soulPet ? soulGaps(data, save.soulPet, st).map((g) => g.text) : [];
    fact(x, y + 99, `보스 ${boss?.name ?? '-'} — ${BOSS_ROLE[st.boss] ?? ''}${gaps.length ? `     👑 ${data.unitById[save.soulPet].name}: ${gaps.slice(0, 2).join(' · ')}` : ''}`, style(13, '#f0883e'));
    const carry = save.carry?.[st.id];
    const mid = 760;
    fact(mid, y + 4, `${stars(starsOf(rec))}`, style(26, '#ffd84d', { stroke: '#000', strokeThickness: 4 }));
    fact(mid, y + 42, rec?.cleared ? `클리어 ✔${rec.bestTime ? `  최고 ${mmss(rec.bestTime)}` : ''}` : rec ? `최고 웨이브 ${rec.bestWave}` : '처음', style(14, rec?.cleared ? '#58d68d' : '#cccccc'));
    // 난이도 클리어 표시는 별 조건 줄이 아니라 그 위에(오른쪽 '출발' 단추와 안 겹치게)
    { const marks = [rec?.hard && '👑 하드', rec?.hardcore && '💜 하드코어', rec?.god && '⚡ 신계'].filter(Boolean).join('  ');
      if (marks) fact(mid + 110, y + 10, marks, style(14, '#ffd84d')); }
    fact(mid, y + 64, `★ 클리어 · ★ 생명 ${cfg.stars?.life ?? 60}%↑ · ★ 쓰러짐 ${cfg.gauntlet?.lowStars ?? 5}↓`, style(14, '#aabbcc'));
    // 재도전 동기: 이 스테이지 전리품 유물(여기서만 나옴, 한 번 얻으면 어디서나) · 하드·신계 전용
    { const gc = cfg.gauntlet ?? {}, found = save.codex.relics ?? [];
      const home = Object.entries(gc.relicHome ?? {}).filter(([, sid]) => sid === st.id).map(([id]) => id);
      const hard = home.filter((id) => (gc.relicHard ?? []).includes(id));
      const line = [...home.map((id) => `${found.includes(id) ? data.relicById[id]?.icon ?? '✨' : '❔'}${(gc.relicHard ?? []).includes(id) ? '(하드)' : ''}`)];
      if (home.length) fact(mid, y + 86, `🎁 이 스테이지 유물 ${home.filter((id) => found.includes(id)).length}/${home.length}  ${line.join(' ')}${hard.length ? '' : ''}`, style(13, '#ffd84d')); }
    const sp = (cfg.spells?.list ?? []).find((s) => s.stage === st.id);
    if (sp) fact(mid, y + 99, rec?.cleared ? `🔮 배운 마법: ${sp.icon} ${sp.name} (마력 ${sp.cost})` : `🔮 깨면 배우는 마법: ${sp.icon} ${sp.name} (마력 ${sp.cost})`, style(13, '#d7bde2'));
    if (false && i > 0 && open) fact(mid, y + 86, carry ? `데려갈 동물: ${carry.white ? '흰 ' : ''}${carry.stage === 'teen' ? '성장기' : '어린'} ${data.unitById[carry.speciesId].name}` : `데려갈 동물 없음 → 시작 골드 +${cfg.carry.fallbackGold}`, style(13, carry ? '#9cff6b' : '#aaaaaa'));
    const story = storyOf(data, st.id);
    if (phone) {
      const line = open ? '보스  '+(boss?.name ?? '-')+'   ·   '+(clim?.name ?? '') : '앞 스테이지를 깨면 열려요';
      fitLine(add(this.add.text(x, y+66, line, style(32, open ? '#fff8ee' : '#ffdb87'))), 522);
      if (story) facts.push('사연 친구  '+story.animals.map(id => data.unitById[id].name).join(' · '));
      this.infoBtn = button(this, 692, 556, 196, 80, '자세히', () => readDetails(this, st.name, facts), { variant:'jade' });
    }
    this.goBtn = button(this, 1130, y + 58, 190, phone ? 80 : 60, open ? '▶ 출발' : '🔒', () => startStage(this, st.id), { size: open ? 24 : 16, variant: open ? 'primary' : 'off' });
    this.goBtn.setEnabled(open);
    // 사연 친구(이 판에 꼭 함께 가는 동물) + 📖 사연 다시 보기
    { const sy = story;
      if (sy) {
        if (!phone) add(this.add.text(1130, y + 12, `📖 사연 친구 ${sy.animals.map((id) => data.unitById[id].name).join(' · ')}`, style(13, '#ffe27a', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5));
        if (open && save.storySeen?.[st.id]?.intro) { this.storyBtn?.destroy(); this.storyBtn = button(this, phone ? 912 : 1130, phone ? 556 : y + 108, 190, phone ? 80 : 28, phone ? '이야기' : '📖 사연 다시 보기', () => this.scene.start('Story', { stageId: st.id, parts: rec?.cleared && save.storySeen?.[st.id]?.outro ? ['intro', 'outro'] : ['intro'], replay: true, next: ['StageSelect', {}] }), { size: 13, fill: 0x4a3a1d, stroke: PAL.gold }); }
        else { this.storyBtn?.destroy(); this.storyBtn = null; }
      } else { this.storyBtn?.destroy(); this.storyBtn = null; } }
  }
}
