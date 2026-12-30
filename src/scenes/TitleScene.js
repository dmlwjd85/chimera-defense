import { phoneLayout } from '../logic/reading.js';
import { helpButton } from './systemGuideUi.js';
import { resourceZone } from './resourceUi.js';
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
import { button, tileButton, title, style, panel, badge } from './ui.js';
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

// UI 2차: 오른쪽 아래 메뉴는 한 장의 뒷판 위 격자(2줄). 시작만 주요(주홍), 나머지는 보통, 초기화는 위험
const MENU = { x: 624, y: 536, w: 648, h: 156, pad: 18, gap: 12 };   // 아래 4px 띄움: 오른쪽 아래 버전 글자 자리
const WOOD = { variant: 'secondary' };
const START = { variant: 'primary' };

export default class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  preload() {
    loadThemes(this);
    const equipped = activeCover(this.registry.get('save'));
    if (equipped) queueArt(this, [equipped.art]);
  }

  create() {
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
    const go = () => { if (this.choosingSave) return; unlockAudio(); sfx('page'); this.scene.start(save.openingSeen ? 'StageSelect' : 'Opening', { next: 'StageSelect' }); };
    // 메뉴 뒷판: 그림 위에서도 글자와 단추가 또렷하게
    panel(this, MENU.x, MENU.y, MENU.w, MENU.h, { depth: 4, alpha: 0.9 });
    // 도트 개편(2026-12-25 "메뉴 UI가 너무 구린데"): 왼쪽 = 에센스·업적 + 큰 시작 단추, 오른쪽 = 큰 그림 칸 다섯
    const rowA = MENU.y + 40, rowB = MENU.y + 100, X0 = MENU.x + MENU.pad;
    const sw = 186, tw = 80, th = 116, tg = 5, ty = MENU.y + MENU.h / 2 + 1;
    const tx = (i) => MENU.x + MENU.w - MENU.pad - tw / 2 - (4 - i) * (tw + tg);
    button(this, X0 + sw / 2, rowB, sw, 66, phoneLayout() ? '게임 시작' : '시작', go, { size: TYPE.h2 + 4, depth: 6, ...START });
    const tile = (i, icon, label, on, o = {}) => tileButton(this, tx(i), ty, tw, th, icon, label, on, { size: TYPE.body, depth: 6, iconSize: 52, ...WOOD, ...o });
    tile(0, '🍑', '무릉도원', () => this.scene.start('Garden'), { variant: 'jade', glow: 0xff9ec4, tip: '도감에서 고른 동물이 복숭아꽃 동산을 거닐어요' });
    tile(1, '📖', '이야기', () => this.scene.start('Opening', { next: 'Title' }), { glow: 0xffc46a, tip: '오프닝 다시 보기' });
    tile(2, '📗', '도감', () => this.scene.start('Codex'), { glow: 0x7fd87a });
    tile(3, '🔨', uv === VIEW.DONE ? doneLabel('강화') : '강화', () => this.scene.start('Unlock'), { glow: 0xb48cff });
    tile(4, '🛒', '상점', () => this.scene.start('SoulStore'), { glow: 0x7ec8ff, tip: '통합 상점' });
    // The short run is opt-in. Its renderer and rules are not part of boot.
    let loadingRun = false;
    const expedition = button(this, 1106, MENU.y - 43, 274, 66, '3분 원정대', async () => {
      if (loadingRun || this.choosingSave) return;
      loadingRun = true;
      expedition.set('준비 중…');
      try {
        const { openExpedition } = await import('../expedition/web.js');
        if (this.sys.isActive() && expedition.zone.scene) openExpedition(this);
        if (expedition.zone.scene) expedition.set('3분 원정대');
      } catch {
        if (expedition.zone.scene) expedition.set('다시 불러오기');
      } finally { loadingRun = false; }
    }, { size: 31, depth: 6, variant: 'jade' });
    // 크롬에서 설치할 수 있을 때만 보이는 '앱으로 설치' 버튼
    const inst = button(this, X0 + sw / 2, MENU.y - 28, sw, 40, '📲 앱으로 설치', async () => {
      const p = window.__installPrompt; if (!p) return;
      p.prompt(); const r = await p.userChoice.catch(() => null);
      if (r?.outcome === 'accepted') inst.setVisible(false);
    }, { size: TYPE.caption, depth: 6, ...WOOD, tip: '바탕화면·홈 화면에 아이콘이 생기고 인터넷 없이도 실행됨' });
    const standalone = installedApp();   // 전체화면 단추로 켠 때는 설치한 앱이 아님
    inst.setVisible(!!window.__installPrompt && !standalone);
    const onAble = () => inst.setVisible(!standalone);
    const onDone = () => inst.setVisible(false);
    this.game.events.on('installable', onAble); this.game.events.on('installed', onDone);
    this.events.once('shutdown', () => { this.game.events.off('installable', onAble); this.game.events.off('installed', onDone); });
    // 에센스·업적: 메뉴 뒷판 위 줄 왼쪽(시작 단추 너비 칸)
    { const et = this.add.text(X0 + sw / 2 - 13, rowA - 14, `✨ 에센스 ${save.essence}`, style(TYPE.body, TXT.gold)).setOrigin(0.5).setDepth(7);
      resourceZone(this, 'essence', X0 + sw / 2, rowA - 18, sw, 38, { depth: 7, mark: [et.x + et.width / 2 + 16, rowA - 14] }); }   // 누르면 모으는 곳. 바로 아래 업적 글자와 누르는 자리가 겹치지 않는 높이
    // 업적: 누르면 업적·안내 화면
    { const total = this.registry.get('raw')?.achievements?.list?.length ?? 100;
      const at = this.add.text(X0 + sw / 2, rowA + 12, `🏆 업적 ${save.achievements.length}/${total} ▸`, style(TYPE.caption, TXT.gold)).setOrigin(0.5).setDepth(7).setInteractive({ useHandCursor: true });
      at.on('pointerup', () => this.scene.start('Achieve')); }
    // 접속 시 자동 확인과 별개로 수동 복구용 단추를 남긴다. 누르면 저장해 둔 옛 파일을 지우고 새로 받아 다시 켬. 진행 기록은 그대로
    const up = button(this, 1018, 28, 164, 42, '🔄 업데이트', () => hardUpdate({
      fetch, caches: window.caches, location, serviceWorker: navigator.serviceWorker, sessionStorage,
      setButton: (label) => { try { up.set(label); } catch { /* */ } },
    }), { size: TYPE.body, variant: 'secondary', tip: '최신 게임으로 바꿔요(진행 기록은 그대로)' });
    // 스토어 앱은 게임 파일이 앱 안에 들어 있어 스토어에서 업데이트함 → 이 단추를 숨김
    if (isNativeApp()) up.setVisible(false);
    accountButton(this, 838, 28);
    restoreButton(this, 654, 28);   // 💾 기록 되살리기(더 진행한 남은 기록이 있을 때만 보임)   // 🔑 로그인(설정값이 있을 때만 보임)
    const reset = button(this, 1198, 28, 164, 42, '진행 초기화', () => {
      if (this.confirmReset) { const fresh = defaultSave(); carryBought(fresh, this.registry.get('save')); this.registry.set('save', fresh); writeSave(this.registry.get('storage'), this.registry.get('save')); this.scene.restart(); }
      else { this.confirmReset = true; reset.set('정말? 한 번 더'); }
    }, { size: TYPE.body, variant: 'danger' });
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

  drawBackdrop() {
    const g = this.add.graphics();
    g.fillStyle(0x1c2a1f, 1).fillRect(0, 470, 1280, 250);
    g.fillStyle(0x2c3b2e, 1).fillRect(0, 610, 1280, 110);
    for (let i = 0; i < 14; i++) { const x = 40 + i * 95; g.fillStyle(0x0f1a12, 1).fillTriangle(x, 470, x + 45, 330 + (i % 3) * 30, x + 90, 470); }
  }
}
