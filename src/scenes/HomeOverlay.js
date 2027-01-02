// 어디서든 집으로(2026-11-27): 맨 위에 늘 떠 있는 작은 🏠 버튼. 처음 화면(Title)·로딩·오프닝에서는 숨김.
// 연전 중이면 한 번 물어보고(이번 판은 진 것으로 정리 — 찾은 도감은 남음) 처음 화면으로.
// ⏸ 잠시 멈춤(2026-12-02 "잠시 멈춤 기능 넣어줘"): 교전 중 🏠 옆 ⏸(또는 P·Esc) → 연전 장면을 통째로 멈춤(규칙·그림·시간 모두).
//   앱이 가려졌다 돌아오면 저절로 멈춘 채로 기다림. 멈춘 동안에는 아무것도 누를 수 없어 난이도에 영향 없음.
import { showSystemGuide } from './systemGuideUi.js';
import { leaveCosts } from '../logic/playTurn.js';
import Phaser from 'phaser';
import { button, panel, style, titleStyle, hideTip } from './ui.js';
import { homeBtnVisible, leaveHome, canPause, musicOverlayVisible, musicOverlayPos, fsOverlayPos } from '../logic/homeBtn.js';
import { fullscreenState, canToggle, everywhere } from '../logic/fullscreen.js';
import { fullscreenButton, fullscreenHelp } from './fullscreenBtn.js';
import { saveHealth } from '../logic/meta.js';
import { sfx, setMuted, unlockAudio, getSfxLevel, setSfxLevel } from './sfx.js';
import { getMusicLevel, setMusicLevel } from './bgm.js';
import { vibe, setVibe, soundMode, soundLabel } from './feel.js';
import { musicToggleButton, musicLabeledButton } from './musicBtn.js';

export default class HomeOverlay extends Phaser.Scene {
  constructor() { super({ key: 'HomeOverlay', active: false }); }

  create() {
    this.btn = button(this, 30, 30, 44, 40, '🏠', () => this.goHome(), { depth: 10, size: 18, variant: 'ghost', tip: '처음 화면으로' });
    // 업데이트 버전: 모든 화면 오른쪽 아래에 늘 작게(빌드 날짜·시각 + 커밋). 누르면 잠깐 크게
    const B = typeof __BUILD__ !== 'undefined' ? __BUILD__ : { at: 'dev', sha: '' };
    this.ver = this.add.text(1274, 716, `v ${B.at}${B.sha ? ' · ' + B.sha : ''}`, style(14, '#c8d2e0', { stroke: '#000', strokeThickness: 3 })).setOrigin(1, 1).setDepth(30).setAlpha(0.85).setInteractive();
    this.ver.on('pointerdown', () => { this.tweens.killTweensOf(this.ver); this.ver.setScale(1.6).setAlpha(1); this.tweens.add({ targets: this.ver, scale: 1, alpha: 0.7, delay: 1800, duration: 300 }); });
    // 기기 저장이 안 될 때(자리 모자람 · 사생활 보호 모드)만 보이는 경고
    this.saveWarn = this.add.text(640, 6, '⚠ 이 기기에 저장이 안 되고 있어요. 저장 공간이나 사생활 보호 모드를 확인해요', style(13, '#ffe0d0', { backgroundColor: '#7a1f1fdd', padding: { x: 10, y: 4 } })).setOrigin(0.5, 0).setDepth(40).setVisible(false);
    this.ask = null;
    // ⏸ 잠시 멈춤: 교전 중에만 보임
    this.pauseBtn = button(this, 80, 30, 44, 40, '❚❚', () => this.pauseGame(), { depth: 10, size: 15, variant: 'ghost' });   // 도움말 풍선은 안 씀(누르면 단추가 숨어 풍선이 남음)
    this.pauseBtn.setVisible(false);
    // 음악 단추: 제목·메뉴 왼쪽 위. 전투(Gauntlet)에서는 숨기고 아래 칸 단추만 씀(웨이브 글자를 가리지 않게)
    this.musicBtn = null;
    this.musicAt = null;
    // 전체화면 단추(2026-12-25): 처음 화면은 글자까지, 나머지 화면은 음악(전투는 ⏸) 옆 아이콘
    this.fsBtn = null; this.fsAt = null; this.fsHelp = null;
    this.pauseUi = null;
    const toggle = () => { if (this.guide) return; if (this.pauseUi) this.resumeGame(); else this.pauseGame(); };
    this.input.keyboard?.on('keydown-P', toggle);
    this.input.keyboard?.on('keydown-ESC', (e) => { if (e.repeat) return; if (this.guide) this.guide.close(); else toggle(); });
    // 앱이 가려지면(다른 앱·화면 꺼짐) 저절로 멈춤 → 돌아와서 '계속하기'
    const onHidden = () => this.pauseGame(true);
    this.game.events.on('hidden', onHidden);
    this.events.once('shutdown', () => this.game.events.off('hidden', onHidden));
  }

  /** 연전 장면(멈춰 있어도 찾음)과 지금 멈출 수 있는지 */
  gauntlet() { const g = this.scene.get(this.fightKey); return g?.sys && (this.scene.isActive(this.fightKey) || this.scene.isPaused(this.fightKey)) ? g : null; }
  /** 지금 켜진 싸움 장면 이름: 연전(Gauntlet) 또는 덱 대결 한 판(Pro) */
  get fightKey() { return this.scene.isActive('Pro') || this.scene.isPaused('Pro') ? 'Pro' : 'Gauntlet'; }
  pausable() { const g = this.gauntlet(); return !!g && !this.scene.isPaused(this.fightKey) && canPause({ phase: g.state?.phase, result: g.state?.result, leaving: g.leaving, modal: g.modalOpen }); }

  pauseGame(auto = false) {
    if (this.guide || this.pauseUi || this.ask || !this.pausable()) return;
    this.scene.pause(this.fightKey); this.pausePending = true;   // 멈춤은 다음 프레임에 걸림 → 그때까지 창을 닫지 않게 표시
    if (!auto) sfx('click');
    this.showPause(auto);
  }
  showPause(auto = false) {
    if (this.pauseUi) return;
    const objs = [];
    objs.push(this.add.rectangle(640, 360, 1280, 720, 0x05080c, 0.62).setInteractive().setDepth(20));
    objs.push(panel(this, 118, 108, 1044, 504, { depth: 21, alpha: 1 }));
    const heading = (x, msg) => objs.push(this.add.text(x, 174, msg,
      titleStyle(36, '#ffe6b0', { strokeThickness: 0 })).setOrigin(.5).setDepth(22));
    heading(374, '잠시 멈춤');
    heading(881, '소리와 화면');
    objs.push(this.add.rectangle(624, 360, 2, 402, 0x7d93b5, .4).setDepth(22));
    objs.push(this.add.text(374, 237, auto ? '자리를 비운 동안 멈춰 뒀어요' : '전투가 그대로 멈춰 있어요',
      style(24, '#d8e6f2')).setOrigin(.5).setDepth(22));
    const go = button(this, 374, 326, 416, 94, '▶  계속하기', () => this.resumeGame(),
      { depth: 23, size: 38, variant: 'primary' });
    const snd = button(this, 881, 259, 436, 72, '', () => {
      const m = soundMode();
      if (m === 'all') setVibe(false); else if (m === 'sound') setMuted(true); else { setMuted(false); setVibe(true); }
      unlockAudio(); paint(); sfx('click'); if (soundMode() === 'all') vibe(20);
    }, { depth: 23, size: 28 });
    const paint = () => { snd.set({ all: '🔊📳 소리 · 진동 켬', sound: '🔊 소리만', off: '🔇 소리 · 진동 끔' }[soundMode()]); this.gauntlet()?.muteBtn?.set(soundLabel()); };
    paint();
    // 음악과 전체화면은 한 줄에 반씩. 전체화면을 켤 수 없는 기기면 음악이 한 줄을 다 씀
    const half = canToggle(fullscreenState());
    const mus = musicLabeledButton(this, half ? 769 : 881, 349, half ? 212 : 436, 72, { depth: 23, size: 26 });
    if (half) objs.push(fullscreenButton(this, 993, 349, 212, 72,
      { depth: 23, size: 26, label: true, onFail: () => this.showFsHelp('other') }));
    objs.push(...this.volumeRow(448, '효과음', getSfxLevel, n => { setSfxLevel(n); unlockAudio(); sfx('coin'); }),
      ...this.volumeRow(532, '음악', getMusicLevel, n => { setMusicLevel(n); sfx('click'); }));
    const home = button(this, 374, 529, 416, 76, '🏠  처음 화면으로', () => {
      this.closePause(); this.goHome(true);
    }, { depth: 23, size: 28, variant: 'ghost' });
    const g = this.gauntlet();
    if (g && !g.live && g.scene.key === 'Gauntlet') objs.push(button(this, 374, 431, 416, 76,
      '?  전투 안내', () => showSystemGuide(this, g), { depth: 23, size: 28, variant: 'jade' }));
    this.pauseUi = [...objs, go, snd, mus, home];
  }

  /** 소리 크기 한 줄: 이름 · 다섯 칸(누르면 그 칸까지) */
  volumeRow(y, name, get, set) {
    const g = this.add.graphics().setDepth(23), t = this.add.text(668, y, name, style(28, '#ffe6b0')).setOrigin(0, 0.5).setDepth(23), X = 780, W = 64, out = [g, t], paint = () => { g.clear(); for (let i = 0; i < 5; i++) { const on = i < get(), h = 14 + i * 5; g.fillStyle(0x140c22, 1).fillRoundedRect(X + i * W, y + 18 - h, W - 8, h, 5).fillStyle(on ? 0xffc93c : 0x4a3d62, 1).fillRoundedRect(X + i * W + 3, y + 21 - h, W - 14, h - 6, 3); } };
    for (let i = 0; i < 5; i++) { const z = this.add.zone(X + i * W + (W - 8) / 2, y, W, 72).setInteractive({ useHandCursor: true }).setDepth(24); z.on('pointerdown', () => { set(i + 1); paint(); }); out.push(z); } paint(); return out;
  }
  closePause() { this.pauseUi?.forEach((o) => o.destroy()); this.pauseUi = null; }
  resumeGame() {
    if (!this.pauseUi) return;
    this.closePause(); sfx('click');
    if (this.scene.isPaused(this.fightKey)) this.scene.resume(this.fightKey);
  }

  activeKeys() {
    const keys = this.scene.manager.getScenes(true).map((s) => s.scene.key).filter((k) => k !== 'HomeOverlay');
    if (this.scene.isPaused(this.fightKey)) keys.push(this.fightKey);   // 잠시 멈춘 연전도 '켜진 화면'으로 침(🏠가 사라지지 않게 · 나갈 때 같이 꺼지게)
    return keys;
  }

  placeMusic() {
    const keys = this.activeKeys();
    const show = musicOverlayVisible(keys);
    const pos = musicOverlayPos(keys);
    if (!show) { this.musicBtn?.setVisible(false); hideTip(this); return; }
    if (this.musicBtn && this.musicAt && this.musicAt.x === pos.x && this.musicAt.y === pos.y) {
      this.musicBtn.setVisible(true); return;
    }
    this.musicBtn?.destroy();
    this.musicBtn = musicToggleButton(this, pos.x, pos.y, { depth: 10, w: 52, h: 48, fill: 0x1c2a3a });
    this.musicAt = pos;
  }

  /** 전체화면 단추: 화면에 맞는 자리에 하나만. 앱에서는 없고, 아이폰은 처음 화면에서만 보임(켤 수 없으면 누를 때 방법 안내) */
  placeFs(keys) {
    const st = fullscreenState();
    const pos = st === 'hide' || (!everywhere(st) && !keys.includes('Title')) ? null : fsOverlayPos(keys);
    if (!pos) { this.fsBtn?.setVisible(false); return; }
    if (this.fsBtn && this.fsAt?.x === pos.x) { this.fsBtn.setVisible(true); return; }
    this.fsBtn?.destroy();
    this.fsBtn = fullscreenButton(this, pos.x, pos.y, pos.w, pos.h, { depth: 10, label: pos.label, variant: pos.label ? 'secondary' : 'ghost', onFail: (why) => this.showFsHelp(why) });
    this.fsAt = pos;
  }
  showFsHelp(why) {
    this.closeFsHelp();
    this.fsHelp = fullscreenHelp(this, why, () => this.closeFsHelp());
  }
  closeFsHelp() { this.fsHelp?.forEach((o) => o.destroy()); this.fsHelp = null; }

  update() {
    if (this.guide) return;
    const keys = this.activeKeys();
    const show = homeBtnVisible(keys);
    if (this.saveWarn.visible !== !saveHealth.ok) this.saveWarn.setVisible(!saveHealth.ok);
    this.btn.setVisible(show);
    // 업데이트 버전 글자: 처음 화면에서만(다른 화면에선 단추·판과 겹쳐서 숨김 — UI 2차 시인성)
    { const tv = keys.includes('Title'); if (this.ver.visible !== tv) this.ver.setVisible(tv); }
    this.placeMusic();
    this.placeFs(keys);
    if (!show) this.closeAsk();
    const pv = !this.pauseUi && !this.ask && this.pausable();
    if (this.pauseShown !== pv) { this.pauseShown = pv; this.pauseBtn.setVisible(pv); }
    // 멈춘 채로 연전이 사라졌으면(다른 길로 꺼짐) 창을 닫음
    if (this.scene.isPaused(this.fightKey)) this.pausePending = false;
    else if (this.pauseUi && !this.pausePending) this.closePause();
    // 다른 장면이 새로 켜져도 늘 맨 위
    if (this.scene.manager.getIndex('HomeOverlay') < this.scene.manager.scenes.length - 1) this.scene.bringToTop();
  }

  goHome(fromPause = false) {
    const g = this.scene.get(this.fightKey), held = this.scene.isPaused(this.fightKey);
    const mid = (this.scene.isActive(this.fightKey) || held) && g?.state && g.state.phase !== 'ended' && !g.leaving;
    if (!mid) return this.leave();
    if (this.ask || this.pauseUi) return;
    // 멈춤 창에서 왔으면: '계속하기'는 멈춤 창으로 돌아감(전투는 멈춘 채)
    const back = () => { this.closeAsk(); if (fromPause && this.scene.isPaused(this.fightKey)) this.showPause(false); };
    // 연전 중: 한 번 물어봄
    const objs = [];
    objs.push(this.add.rectangle(640, 360, 1280, 720, 0x05080c, 0.7).setInteractive().setDepth(20));
    const p = panel(this, 390, 250, 500, 210, { depth: 21, alpha: 1 }); objs.push(p);
    objs.push(this.add.text(640, 300, '🏠 처음 화면으로 갈까요?', style(24, '#ffe6b0')).setOrigin(0.5).setDepth(22));
    objs.push(this.add.text(640, 342, g.state.duel ? '이번 대결은 진 것으로 쳐요.' : leaveCosts(g.state) ? '비춤 별 1개를 써요. 찾은 동물·도감은 남아요.' : '이번 판은 여기서 끝나요. 찾은 동물·도감은 남아요.', style(leaveCosts(g.state) ? 21 : 15, leaveCosts(g.state) ? '#ffd84d' : '#d8d2c2')).setOrigin(0.5).setDepth(22));
    const yes = button(this, 540, 410, 170, 48, '🏠 나가기', () => { this.closeAsk(); if (this.scene.isPaused(this.fightKey)) this.scene.resume(this.fightKey); this.leave(g); }, { depth: 23, size: 18, fill: 0x8a3a14 });
    const no = button(this, 740, 410, 170, 48, fromPause ? '돌아가기' : '계속하기', back, { depth: 23, size: 18, fill: 0x2f4f6f });
    this.ask = [...objs, yes, no];
  }

  closeAsk() { this.ask?.forEach((o) => o.destroy()); this.ask = null; }

  leave(g = null) {
    if (g?.quitHome) { g.quitHome(); return; }
    // start('Title')은 이 장면(🏠 오버레이)까지 꺼서, 다음 판부터 버튼이 사라짐. run은 처음 화면만 켠다.
    leaveHome(this.scene, this.activeKeys());
  }
}
