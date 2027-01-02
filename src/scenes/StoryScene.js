import { josa } from '../logic/josa.js';
import { phoneLayout } from '../logic/reading.js';
// 스테이지 사연 컷신(2026-11-30): 판을 시작할 때 궁지에 몰린 사연 동물(3장), 이기면 바로잡힌 끝(2장).
// 새 그림 없이 지금 있는 배경·도트 그림·말 띠·표정 딱지를 코드로 움직임. 글과 배정은 public/data/story.json의 stages.
// 누르면 다음, '건너뛰기'로 바로 넘어감. 한 번 본 컷신은 자동으로 안 나오고 지도에서 📖 사연으로 다시 봄.
import { PAL, BORDER } from './tokens.js';
import { fadeBand } from './pixelShapes.js';
import { queueArt, lazyKeys } from './lazyArt.js';
import Phaser from 'phaser';
import { button, style, speciesImage } from './ui.js';
import { buildData } from '../logic/data.js';
import { writeSave, rosterPool } from '../logic/meta.js';
import { storyOf, storyPending, markStory, storyGuests } from '../logic/stageStory.js';
import { enemyPortraitFlip } from './rigs.js';
import { sfx, unlockAudio } from './sfx.js';

/** 출발: 사연 시작 컷신을 아직 안 봤으면 컷신부터, 봤으면 바로 전투 */
export function startStage(scene, stageId) {
  const save = scene.registry.get('save'), data = buildData(scene.registry.get('raw'));
  const atlas=scene.registry.get('atlas');
  if(atlas?.id===stageId) { scene.scene.start('Gauntlet',{stageId,worldPick:atlas.w}); return; }
  if (storyPending(save, data, stageId, 'intro')) scene.scene.start('Story', { stageId, parts: ['intro'], next: ['Gauntlet', { stageId }] });
  else scene.scene.start('Gauntlet', { stageId });
}

const KINDS = { intro: ['peace', 'plot', 'pinch'], outro: ['end', 'joke'] };
const MOOD = { peace: [PAL.shade, 0.12], plot: [0x1a0a2e, 0.45], pinch: [0x12051e, 0.6], end: [PAL.shade, 0.05], joke: [PAL.shade, 0.1] };
const EMOTE = { peace: '♪', plot: '❗', pinch: '💦', end: '✨', joke: '😆' };
const BOSS_EMOTE = { plot: '😈', pinch: '💢', end: '💫', joke: '💧' };

export default class StoryScene extends Phaser.Scene {
  constructor() { super('Story'); }

  // 사연 그림·배경은 이 화면이 열릴 때만 올림(lazyArt.js). preload에는 시작 값이 안 넘어와 init에서 받아 둠
  init(d) { this.d0 = d ?? {}; }
  preload() {
    const id = this.d0.stageId; if (!id) return;
    const parts = this.d0.parts ?? ['intro'];
    queueArt(this, ['bg-' + id, ...parts.flatMap((p) => lazyKeys(`story-${id}-${p}-`))]);
  }

  create(d) {
    this.d = d ?? {};
    this.done = false; this.typing = null; this.i = -1; this.cast = []; this.extra = [];
    this.D = buildData(this.registry.get('raw'));
    this.save = this.registry.get('save');
    const st = this.st = storyOf(this.D, this.d.stageId);
    if (!st) return this.finish();
    const stage = this.D.stageById[this.d.stageId];
    this.boss = this.D.enemyById[stage?.boss] ?? null;
    this.pages = (this.d.parts ?? ['intro']).flatMap((part) => (st[part] ?? []).map((text, k) => ({ part, n: k + 1, kind: KINDS[part]?.[k] ?? 'peace', text })));
    if (!this.pages.length) return this.finish();
    this.cameras.main.setBackgroundColor('#05080c');
    const bg = 'bg-' + this.d.stageId;
    if (this.textures.exists(bg)) { this.bgIm = this.add.image(640, 360, bg).setDisplaySize(1280, 720); this.tweens.add({ targets: this.bgIm, scale: this.bgIm.scale * 1.05, duration: 16000, ease: 'Sine.inOut' }); }
    this.shade = this.add.rectangle(640, 360, 1280, 720, PAL.shade, 0.1).setDepth(5);
    this.layer = this.add.container(0, 0).setDepth(10);
    // 위쪽 이름표: 어느 판의 어떤 이야기인지
    this.add.text(170, 16, `📖 ${stage?.name ?? ''}`, style(18, '#ffe2b8', { stroke: '#000', strokeThickness: 4 })).setDepth(51);
    this.add.text(170, 44, st.tale ?? '', style(14, '#d4b06a', { stroke: '#000', strokeThickness: 3 })).setDepth(51);
    // 아래 말 띠
    const band = this.add.graphics().setDepth(50);
    fadeBand(band, 0, 520, 1280, 200, PAL.shade, 0, 0.88);
    band.lineStyle(BORDER.outline, PAL.rim, 0.7).lineBetween(260, 592, 1020, 592);
    this.caption = this.add.text(640, 650, '', style(phoneLayout() ? 32 : 25, '#fff4dc', { align: 'center', lineSpacing: 10, stroke: '#1a1006', strokeThickness: 4, wordWrap: { width: 1080 } })).setOrigin(0.5).setDepth(51);
    this.pageNo = this.add.text(640, 578, '', style(14, '#ffd95e', { stroke: '#1c1024', strokeThickness: 3 })).setOrigin(0.5).setDepth(51);
    this.hint = this.add.text(1240, phoneLayout() ? 561 : 700, '누르면 다음 ▶', style(phoneLayout() ? 24 : 13, '#fff8ee', { stroke:'#1c1024', strokeThickness:3 })).setOrigin(1, 0.5).setDepth(51);
    if (!phoneLayout()) this.tweens.add({ targets: this.hint, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });
    button(this, 1170, 36, phoneLayout() ? 192 : 140, phoneLayout() ? 58 : 40, '건너뛰기 ⏭', () => this.finish(), { size: 15, depth: 60 });
    this.input.on('pointerdown', (p, objs) => { unlockAudio(); if (!objs.length) this.advance(); });
    this.input.keyboard.on('keydown-SPACE', () => this.advance());
    this.input.keyboard.on('keydown-ENTER', () => this.advance());
    this.input.keyboard.on('keydown-ESC', () => this.finish());
    this.advance();
  }

  advance() {
    if (this.done) return;
    if (this.typing) { this.typing.remove(); this.typing = null; this.caption.setText(this.full); return; }
    this.i += 1;
    if (this.i >= this.pages.length) return this.finish();
    const pg = this.pages[this.i];
    this.pageNo.setText(`— ${this.i + 1} / ${this.pages.length} —`);
    this.stage(pg);
    this.type(pg.text);
    sfx(pg.kind === 'plot' ? 'bossSummon' : pg.kind === 'end' ? 'reveal' : pg.kind === 'joke' ? 'coin' : 'note');
  }

  type(text) {
    this.full = text;
    if (phoneLayout()) {
      const cap = this.caption.setText(text);
      cap.setScale(Math.min(1, 108 / cap.height));
    }
    this.caption.setText('');
    let n = 0;
    this.typing = this.time.addEvent({ delay: 30, repeat: text.length - 1, callback: () => { n += 1; this.caption.setText(text.slice(0, n)); if (n >= text.length) this.typing = null; } });
  }

  clearCast() {
    for (const o of [...this.cast, ...this.extra]) { this.tweens.killTweensOf(o); o.destroy?.(); }
    this.cast = []; this.extra = [];
  }

  emote(x, y, ch, size = 34) {
    const t = this.add.text(x, y, ch, style(size, '#fff8ee', { stroke: '#1c1024', strokeThickness: 5 })).setOrigin(0.5).setDepth(20);
    this.extra.push(t);
    this.tweens.add({ targets: t, y: y - 10, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    return t;
  }

  /** 한 장의 무대: 분위기(어둡기) · 사연 동물 · 보스 자리와 몸짓을 장 종류에 맞게 */
  stage(pg) {
    // 승천을 묘사하는 두 문장이 이어질 때 같은 삽화를 유지한다.
    if (this.d.stageId === 'stage-13' && pg.part === 'outro' && pg.n === 2 &&
        this.textures.exists('story-stage-13-outro-1') && !this.textures.exists('story-stage-13-outro-2')) return;
    this.clearCast();
    // 그림 한 장이 있으면( story-<스테이지>-<intro|outro>-<번호>) 그 그림을 꽉 차게, 없으면 도트 무대
    const art = `story-${this.d.stageId}-${pg.part}-${pg.n}`;
    if (this.textures.exists(art)) {
      const im = this.add.image(640, 360, art).setDisplaySize(1280, 720).setDepth(8).setAlpha(0);
      this.cast.push(im); this.tweens.add({ targets: im, alpha: 1, duration: 320 }); this.tweens.add({ targets: im, scale: im.scale * 1.04, duration: 9000, ease: 'Sine.inOut' });
      this.shade.setAlpha(0);
      if (pg.kind === 'pinch' || pg.kind === 'joke') this.note(pg.kind);
      return;
    }
    const k = pg.kind, [col, a] = MOOD[k];
    this.shade.setFillStyle(col, 1); this.tweens.add({ targets: this.shade, alpha: a, duration: 350 });
    const ids = this.st.animals, n = ids.length, GY = 470;
    const ax = { peace: 600, plot: 390, pinch: 360, end: 560, joke: 600 }[k];
    ids.forEach((id, j) => {
      const x = ax + (j - (n - 1) / 2) * 190, size = 190;
      const im = speciesImage(this, id, 'adult', x, GY - size / 2, size);
      if (!im) return;
      im.setDepth(12); this.cast.push(im);
      const y0 = im.y;
      im.setAlpha(0); this.tweens.add({ targets: im, alpha: 1, duration: 260 });
      if (k === 'peace') this.tweens.add({ targets: im, y: y0 - 8, duration: 700 + j * 90, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      if (k === 'plot') { im.setX(x + 120); this.tweens.add({ targets: im, x, duration: 380, ease: 'Back.out' }); }
      if (k === 'pinch') this.tweens.add({ targets: im, x: x - 5, duration: 55, yoyo: true, repeat: -1 });   // 벌벌
      if (k === 'end') this.tweens.add({ targets: im, y: y0 - 46, duration: 300, yoyo: true, repeat: -1, repeatDelay: 260 + j * 120, ease: 'Quad.out' });   // 폴짝
      if (k === 'joke') this.tweens.add({ targets: im, angle: { from: -5, to: 5 }, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.emote(x + 58, GY - size - 34, EMOTE[k]);
    });
    // 보스: 음모·궁지에서는 크게 다가오고, 끝에서는 나동그라짐, 마지막 장에서는 구석에 작게
    const bk = this.boss && this.textures.exists('enemy-' + this.boss.id) ? 'enemy-' + this.boss.id : null;
    if (bk && k !== 'peace') {
      const P = { plot: [930, 330, 330], pinch: [860, 320, 400], end: [960, 440, 220], joke: [1120, 470, 120] }[k];
      const b = this.add.image(P[0], P[1], bk).setDisplaySize(P[2], P[2]).setFlipX(enemyPortraitFlip(this.boss.id)).setDepth(11);
      this.cast.push(b);
      const s0 = b.scale;
      if (k === 'plot') { b.setX(1400); this.tweens.add({ targets: b, x: P[0], duration: 520, ease: 'Cubic.out' }); this.cameras.main.shake(260, 0.006); }
      if (k === 'pinch') { this.tweens.add({ targets: b, scale: s0 * 1.06, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); b.setTint(0xffc0d0); }
      if (k === 'end') { b.setAngle(90).setAlpha(0.85).setTint(0x9aa0b0); this.tweens.add({ targets: b, y: P[1] + 8, duration: 500, yoyo: true, repeat: -1 }); }
      if (k === 'joke') { b.setAlpha(0.9); this.tweens.add({ targets: b, x: P[0] + 6, duration: 90, yoyo: true, repeat: -1 }); }
      this.emote(P[0] - (k === 'joke' ? 0 : P[2] * 0.34), P[1] - P[2] * 0.5 + (k === 'end' ? 30 : k === 'pinch' ? 50 : -10), BOSS_EMOTE[k], k === 'joke' ? 26 : 40);
    }
    if (k === 'end') { this.cameras.main.flash(260, 255, 244, 200); if (this.textures.exists('fx-spark')) this.extra.push(this.add.particles(0, 0, 'fx-spark', { x: { min: 200, max: 1080 }, y: 500, speedY: { min: -120, max: -40 }, speedX: { min: -20, max: 20 }, lifespan: 2600, frequency: 90, scale: { start: 0.4, end: 0 }, tint: [PAL.gold, 0xfff6c8, PAL.success], blendMode: 'ADD' }).setDepth(15)); }
    this.note(k);
  }

  /** 안내 딱지: 궁지 장 = 함께 갈 사연 친구, 마지막 장(승리) = 정이 든 친구 */
  note(k) {
    const ids = this.st.animals;
    if (k === 'pinch') {
      const unlocked = rosterPool(this.save, this.D) ?? this.D.units.map((u) => u.id);
      const guests = storyGuests(this.D, this.d.stageId, unlocked), names = ids.map((id) => this.D.unitById[id].name).join(' · ');
      const buff = this.D.config.gauntlet?.storyBuff ?? 10;
      // 왼쪽 위 이름표 아래: 가운데에 두면 오른쪽 보스의 왕관·모자를 가림(2026-12-30). 13스테이지는 그 자리에 이무기 머리가 있어 왼쪽 벽에 좁게
      const say = [`🤝 사연 친구 ${names}:`, '이 판에 꼭 함께 가요', `(체력·공격 +${buff}%)`], late = ['아직 못 만난 친구는', '이 판만 손님으로 와요'];
      const slim = this.d.stageId === 'stage-13' && this.textures.exists('story-stage-13-intro-3'), sep = slim ? '\n' : ' ';
      const t = this.add.text(slim ? 28 : 168, slim ? 84 : 70, say.join(sep) + (guests.length ? '\n' + late.join(sep) : ''), style(18, '#0d1222', { align: 'left', backgroundColor: '#ffe27aee', padding: { x: 14, y: 8 } })).setDepth(52);
      this.extra.push(t);
    }
    // 마지막 장(승리): 정이 든 친구
    if (k === 'joke' && this.d.favor?.length) {
      const t = this.add.text(640, 120, josa(`♥ ${this.d.favor.map((id) => this.D.unitById[id]?.name ?? '').join(' · ')}와(과) 정이 들었어요`), style(18, '#0d1222', { backgroundColor: '#ffb3c7ee', padding: { x: 14, y: 8 } })).setOrigin(0.5).setDepth(52);
      this.extra.push(t);
    }
  }

  finish() {
    if (this.done) return;
    this.done = true;
    if (this.st && !this.d.replay) { for (const part of this.d.parts ?? ['intro']) markStory(this.save, this.d.stageId, part); writeSave(this.registry.get('storage'), this.save); }
    const [key, data] = this.d.next ?? ['StageSelect', {}];
    this.cameras.main.fadeOut(200, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(key, data));
  }
}
