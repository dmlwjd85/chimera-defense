import { launchCover } from './arrival.js';
import { phoneLayout } from '../logic/reading.js';
import { helpButton } from './systemGuideUi.js';
import { showResource } from './resourceUi.js';
import { play, android, selectedTheme } from '../logic/playThemes.js';
import { loadThemes, renderTheme } from './PlayThemes.js';
import { collectPacks, recordReady } from './playPackUi.js';
import { carryBought } from '../logic/playPacks.js';
import { accountButton, restoreButton, queueToast } from './accountUi.js';
import { activeCover } from '../logic/soulStore.js';
import { coverSparks } from './SoulStoreScene.js';
import { queueArt } from './lazyArt.js';
import Phaser from 'phaser';
import { queueWorld, worldReady } from './worldMap.js';
import { button, tileButton, title, style, titleStyle, panel, badge, dimmer, hideTip } from './ui.js';
import { TYPE, TXT } from './tokens.js';
import { defaultSave, writeSave } from '../logic/meta.js';
import { migrateChimeraGrades } from '../logic/chimeraGrade.js';
import { unlockAudio, sfx } from './sfx.js';
import { showDebug } from './debug.js';
import { buildData } from '../logic/data.js';
import { VIEW, unlocksView, doneLabel } from '../logic/doneState.js';
import { hardUpdate } from '../net/updateClient.js';
import { installedApp } from '../logic/fullscreen.js';
import { isNativeApp } from '../logic/nativeApp.js';

// 로고와 주인공 얼굴이 드러나도록 오른쪽 아래 두 줄에 탐색과 시작 버튼을 둔다.
const MENU = { x: 604, y: 440, w: 652, h: 248 };

export default class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  preload() {
    loadThemes(this);
    const equipped = activeCover(this.registry.get('save'));
    if (equipped) queueArt(this, [equipped.art]);
  }

  create() {
    this.manage = null;
    const save = this.registry.get('save');
    const data = buildData(this.registry.get('raw'));
    if (migrateChimeraGrades(save, data)) writeSave(this.registry.get('storage'), save, {preserveTime:true});   // 옛 키메라 등급 추정은 데이터가 있을 때 한 번만
    const uv = unlocksView(save, data);
    this.cameras.main.setBackgroundColor('#141a21');
    // 제목 배경: B7-C2 맞대결 포스터(제목 화면만). 없으면 예전 배경 → 그것도 없으면 도형 배경
    // (bg-title은 해금·결과·도감·스테이지 선택·덱·재능 화면이 흐린 배경으로 계속 씀)
    const bgKey = [activeCover(save)?.art, 'bg-title-c', 'bg-title'].find((k) => k && this.textures.exists(k));
    const theme = selectedTheme(save);
    if (android) {
      const stop = play.watch(() => {
        if (this.scene.isActive() && selectedTheme(save) !== theme) this.scene.restart();
      });
      this.events.once('shutdown', stop);
      // 앱이 꺼진 사이 끝난 결제: 이어 할 기록이 정해지면 넣고 알려 줌
      this.time.addEvent({ delay: 700, loop: true, callback: () => { if (!recordReady(this)) return; const got = collectPacks(this); if (got) { queueToast(got); this.scene.restart(); } } });
    }
    if (theme) renderTheme(this, theme, 640, 360, 1440, 720);
    else if (bgKey) this.add.image(640, 360, bgKey).setDisplaySize(1280, 720);
    else this.drawBackdrop();
    // 불티: 아래에서 올라가며 사라지는 주황·금빛 작은 불씨(예전 분홍·초록 나뭇잎 대신)
    coverSparks(this, theme || activeCover(save));
    // 제목: 산군 귀와 왕관 사이 틈에 두 줄(불빛 글자 그림). 그림이 없으면 글자로
    if (this.textures.exists('title-logo-c')) this.add.image(591, 122, 'title-logo-c').setDisplaySize(304.5, 244).setDepth(5);
    else { title(this, 591, 64, '키메라', 72).setDepth(5); title(this, 591, 150, '디펜스', 72).setDepth(5); }
    showDebug(this, null);
    helpButton(this, 148, 30, 'start', { width:154 });
    this.time.delayedCall(700, () => { if (!worldReady(this)) { queueWorld(this); this.load.start(); } });      // 지도 그림(341 kB)은 처음 화면에서 미리 받음
    // 부제('지구의 심장을 지켜라…')는 선생님 결정(2026-11-26)으로 제목 화면에서 뺌
    const go = () => { if (this.choosingSave || this.manage || this.scene.get('HomeOverlay')?.guide) return; unlockAudio(); sfx('page'); this.scene.start(save.openingSeen ? 'StageSelect' : 'Opening', { next: 'StageSelect' }); };
    panel(this, MENU.x, MENU.y, MENU.w, MENU.h, { depth: 4, alpha: .97 });
    const tile = (i, icon, label, target, args) => tileButton(this, 679 + 125 * i, 616, 116, 112,
      icon, label, () => this.scene.start(target, args), { variant: 'dock', size: 26, depth: 6, iconSize: 52 });
    tile(0, '📗', '도감', 'Codex');
    tile(1, '🔨', uv === VIEW.DONE ? doneLabel('강화', { mark: false }) : '강화', 'Unlock');
    tile(2, '🍑', '무릉도원', 'Garden');
    tile(3, '📖', '이야기', 'Opening', { next: 'Title' });
    tile(4, '🛒', '상점', 'SoulStore');
    button(this, 1078, 501, 322, 92, '게임 시작   ▶', go, { size: 42, depth: 6, variant: 'primary' });
    const total = this.registry.get('raw')?.achievements?.list?.length ?? 100;
    button(this, 762, 478, 280, 48, `🏆 업적  ${save.achievements.length}/${total}`,
      () => this.scene.start('Achieve'), { size: 23, depth: 6, variant: 'ghost' });
    button(this, 762, 529, 280, 48, `✨ 에센스  ${save.essence}`,
      () => showResource(this, 'essence'), { size: 23, color: TXT.gold, depth: 6, variant: 'ghost' });
    // 크롬에서 설치할 수 있을 때만 보이는 '앱으로 설치' 버튼
    const inst = button(this, 1132, 396, 244, 60, '📲 앱으로 설치', async () => {
      const p = window.__installPrompt; if (!p) return;
      p.prompt(); const r = await p.userChoice.catch(() => null);
      if (r?.outcome === 'accepted') inst.setVisible(false);
    }, { size: TYPE.caption, depth: 6, variant: 'secondary', tip: '바탕화면·홈 화면에 아이콘이 생기고 인터넷 없이도 실행됨' });
    const standalone = installedApp();   // 전체화면 단추로 켠 때는 설치한 앱이 아님
    inst.setVisible(!!window.__installPrompt && !standalone);
    const onAble = () => inst.setVisible(!standalone);
    const onDone = () => inst.setVisible(false);
    this.game.events.on('installable', onAble); this.game.events.on('installed', onDone);
    this.events.once('shutdown', () => { this.game.events.off('installable', onAble); this.game.events.off('installed', onDone); });
    accountButton(this, 988, 31);
    restoreButton(this, 810, 31);
    button(this, 1170, 31, 174, 48, '게임 관리', () => this.manageGame(), { size: 24, variant: 'ghost' });
    this.input.keyboard.on('keydown-ESC', () => this.manage?.close());
    if (!phoneLayout()) badge(this, 16, 62, this.sys.game.device.input.touch ? '정비는 끌어서 배치 · 꾹 눌러 상세 보기' : '⌨ 스페이스 소환 · 1/2 배속 · P 일시정지', { color: TXT.sub, size: TYPE.caption, depth: 7 });
    this.input.keyboard.once('keydown-SPACE', () => { go(); });
    this.input.on('pointerdown', unlockAudio);
    // 최근 오류 기록(멈춤 점검용): 누르면 지움
    let errs = []; try { errs = JSON.parse(localStorage.getItem('chimera-defense-errors') || '[]'); } catch { /* */ }
    if (errs.length) {
      const e = errs[0];
      const t = this.add.text(20, 112, `⚠ 최근 오류 ${errs.length}건 · ${e.at.slice(5, 16).replace('T', ' ')} · ${e.where} · ${e.msg}`, style(TYPE.caption, TXT.danger, { wordWrap: { width: 900 }, stroke: TXT.ink, strokeThickness: 3 })).setOrigin(0, 0.5).setInteractive({ useHandCursor: true });
      t.on('pointerdown', () => { localStorage.removeItem('chimera-defense-errors'); t.destroy(); });
    }
  }

  // 기록 삭제는 일반 메뉴와 떨어뜨리고, 확인 화면에서 별도 위치를 눌러야 실행한다.
  manageGame(confirm = false) {
    this.manage?.close();
    hideTip(this);
    const parts = [], add = o => { parts.push(o); return o; };
    const close = () => { parts.splice(0).forEach(o => o.destroy()); this.manage = null; };
    this.manage = { close };
    add(dimmer(this, 100, .76));
    add(panel(this, 282, 112, 716, 496, { depth: 101, alpha: 1 }));
    const line = (y, msg, size, color = TXT.main) => add(this.add.text(640, y, msg,
      style(size, color, { align: 'center', wordWrap: { width: 630, useAdvancedWrap: true }, lineSpacing: 9 })
    ).setOrigin(.5).setDepth(102));
    add(this.add.text(640, 177, confirm ? '진행 기록을 지울까요?' : '게임 관리',
      titleStyle(40, confirm ? TXT.danger : TXT.gold, { strokeThickness: 0 })).setOrigin(.5).setDepth(102));
    const action = (x, y, w, label, fn, variant = 'secondary') =>
      add(button(this, x, y, w, 76, label, fn, { depth: 103, size: 30, variant }));
    if (confirm) {
      line(300, '이 기기의 스테이지 진행과 동물 수집 기록이 초기화돼요.', 32);
      line(382, '구매한 상품은 유지돼요.', 26, TXT.sub);
      action(482, 502, 288, '취소', close, 'jade');
      action(798, 502, 288, '기록 초기화', () => {
        const fresh = defaultSave();
        carryBought(fresh, this.registry.get('save'));
        this.registry.set('save', fresh);
        writeSave(this.registry.get('storage'), fresh);
        close();
        this.scene.restart();
      }, 'danger');
      return;
    }
    if (!isNativeApp()) {
      action(640, 265, 594, '🔄 게임 업데이트', async () => {
        const cover = launchCover(true);
        try { await hardUpdate({ fetch, caches: window.caches, location, serviceWorker: navigator.serviceWorker, sessionStorage }); }
        catch { cover.close(); }
      }, 'jade');
      line(331, '업데이트해도 진행 기록은 그대로예요.', 23, TXT.sub);
    } else line(268, '앱 업데이트는 스토어에서 할 수 있어요.', 26, TXT.sub);
    action(640, 417, 594, '진행 초기화', () => this.manageGame(true), 'danger');
    action(640, 524, 594, '닫기', close);
  }

  drawBackdrop() {
    const g = this.add.graphics();
    g.fillStyle(0x1c2a1f, 1).fillRect(0, 470, 1280, 250);
    g.fillStyle(0x2c3b2e, 1).fillRect(0, 610, 1280, 110);
    for (let i = 0; i < 14; i++) { const x = 40 + i * 95; g.fillStyle(0x0f1a12, 1).fillTriangle(x, 470, x + 45, 330 + (i % 3) * 30, x + 90, 470); }
  }
}
