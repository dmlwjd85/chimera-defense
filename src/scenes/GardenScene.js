// 무릉도원(2026-11-27): 도감에서 고른 동물이 복숭아꽃 동산을 거닐고 어울림. 처음 1마리, 별을 모으면 10마리까지.
// 쓰다듬기(하트 + 그 종 경험 조금) · 소품 꾸미기(끌어 놓기) · 사진 찍기.
import { fsGap } from './fullscreenBtn.js';
import { helpButton } from './systemGuideUi.js';
import { resourceText } from './resourceUi.js';
import Phaser from 'phaser';
import { button, tab, style, speciesImage } from './ui.js';
import { unitRig, queueMotionSheets, dropMotionSheets } from './rigs.js';
import { buildData } from '../logic/data.js';
import { bfOf } from '../logic/battlefield.js';
import { unitSizeFix } from './unitSize.js';
import { GAUNTLET_UNIT_SCALE } from '../logic/bodySize.js';
import { writeSave, totalStars } from '../logic/meta.js';
import * as G from '../logic/garden.js';
import { sfx } from './sfx.js';
import { queueArt } from './lazyArt.js';
import { playBgm, BGM_TRACKS } from './bgm.js';
import { pickGait, gaitPlan, noteTravel, lockClip, clearGait, bodyPxOf } from '../logic/gait.js';

const GROUND = { x0: 80, x1: 1200, y0: 450, y1: 650 };   // 동물이 걷는 풀밭(발 기준). x1은 넓힌 땅만큼 늘어남
const PAGE = 1280;   // 땅 한 칸 너비(2026-12-06 사용자 "화면을 확장해서 옆으로 넘길 수 있게 · 3칸 정도")
const SKY_Y = 90;   // 꾸미기는 화면 전체(2026-12-06 "알 둥지를 나무 위에 올릴 수가 없네"): 이 높이부터 놓을 수 있음
const persp = (y) => 0.9 + 0.14 * Math.max(0, Math.min(1, (y - GROUND.y0) / (GROUND.y1 - GROUND.y0)));   // 원근 살짝
const BASE = GAUNTLET_UNIT_SCALE;                         // 연전과 같은 동물 배율(2026-12-25, 예전 0.34에서 10% 키움)
const PROP_SCALE = { pavilion: 2, peach: 2, pond: 2, lantern: 1.5, flowers: 1.5, bridge: 2, drum: 2, bell: 2, fountain: 2.4, nest: 2, feed: 2 };
const NEW_H = { pine: 330, rock: 90, bench: 110, swing: 230, mushroom: 80, bamboo: 300, stump: 80, hay: 110, palm: 340, parasol: 230, sandcastle: 120, beachball: 56, surfboard: 170, sunbed: 90, shell: 44, float: 70, dogbed: 80, sofa: 130, ball: 44, bowl: 40, bone: 36, tower: 240, tunnel: 100, plant: 140, bookshelf: 290, armchair: 150, beanbag: 105, cushions: 90, rug: 70, lamp: 210, books: 70, desk: 140 };   // 새 소품: 화면에 보일 높이(그림 크기와 상관없이)
// 높은 데 앉는 자리(소품 그림 안에서: 가운데 기준 가로 비율, 바닥 기준 세로 비율) — 새·원숭이
const PERCH = { peach: [[-0.27, 0.72], [0.25, 0.76], [0, 0.9]], pavilion: [[-0.05, 0.9]], lantern: [[0, 0.93]], bridge: [[0.33, 0.86]], fountain: [[0, 0.88]],
  pine: [[-0.3, 0.55], [0.28, 0.62], [0, 0.93]], rock: [[0, 0.92]], bench: [[0.3, 0.9]], bamboo: [[-0.15, 0.7], [0.18, 0.82]], stump: [[0, 0.95]], palm: [[-0.25, 0.85], [0.1, 0.88]],
  sandcastle: [[0, 0.95]], surfboard: [[0, 0.97]], sofa: [[0.38, 0.92]], tower: [[-0.05, 0.97], [0.3, 0.72]], plant: [[0, 0.92]],
  bookshelf: [[-0.22, 0.98], [0.22, 0.98]], books: [[0, 0.95]], desk: [[0.2, 0.95]] };
const SEAT = { brood: { nest: [[0, 0.42]] },
  rest: { pavilion: [[0.05, 0.24]], rock: [[0, 0.85]], bench: [[-0.2, 0.5], [0.2, 0.5]], stump: [[0, 0.9]], surfboard: [[0, 0.3]], sunbed: [[0, 0.55]], float: [[0, 0.45]], dogbed: [[0, 0.4]], sofa: [[-0.2, 0.42], [0.2, 0.42]], tower: [[0, 0.3]], armchair: [[0, 0.42]], beanbag: [[0, 0.5]], cushions: [[0, 0.6]] },
  swing: { swing: [[0, 0.3]] } };
const FOOT = 30;   // 동물 묶음(c)의 y에서 발까지
const PROP_CAP = { peach: 4, pavilion: 2, bridge: 2 };   // 한 소품에 한꺼번에 어울리는 동물 수(기본 2) — 작은 연못에 여럿이 몰리지 않게
const rnd = (a, b) => a + Math.random() * (b - a);
// 깊이(2026-11-28 사용자 "소품들이 캐릭터 앞으로 나와 있는데 캐릭터가 앞에 있게"): 소품은 늘 동물 뒤(0~), 동물은 그 위(PET_Z~)에서 발 높이 순
const PROP_Z = (y) => y * 0.1, PET_Z = 200;
// 하늘에 띄운 소품(풀밭보다 높이): 땅 소품(나무 등) 앞, 동물 뒤
const isAir = (y) => y < GROUND.y0 - 40;
const propZ = (y) => (isAir(y) ? 100 + y * 0.01 : PROP_Z(y));
const zOf = (id, y) => (id === 'rug' ? -5 : propZ(y));   // 카펫은 늘 바닥(다른 소품·동물 아래)
const STAGE_NAME = { young: '어린', teen: '성장기', adult: '성체', spirit: '신화급' };

export default class GardenScene extends Phaser.Scene {
  constructor() { super('Garden'); }

  preload() {
    try { queueMotionSheets(this, G.gardenOf(this.registry.get('save')).animals.map((a) => a.id)); } catch (e) { console.warn('garden sheets', e); }
    queueArt(this, Object.values(G.THEME_BG));   // 테마 배경(상점 미리보기에도 씀)
  }

  create({ shop = false } = {}) {
    this.shop = null;
    this.events.once('shutdown', () => dropMotionSheets(this));
    this.D = buildData(this.registry.get('raw'));
    this.BF = bfOf(this.D.battlefield);
    this.save = this.registry.get('save');
    this.g = G.gardenOf(this.save);
    this.pets = []; this.propObjs = []; this.ui = []; this.decor = false;
    // 도트 그림은 또렷하게(늘려도 번지지 않게)
    for (const k of [...Object.values(G.THEME_BG), ...G.GARDEN_PROPS.map((id) => G.PROP_ART[id])]) if (this.textures.exists(k)) this.textures.get(k).setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.makeFxTextures();
    this.bgObjs = []; this.weather = [];
    // 화면에 고정된 UI는 따로 카메라(고해상도 K배 확대에서도 제자리, 2026-12-06 "UI가 왼쪽 위로 쏠림" 고침)
    const K = this.cameras.main.zoom || 1;
    this.uiCam = this.cameras.add(0, 0, this.scale.width, this.scale.height).setZoom(K);
    this.uiCam.centerOn(640, 360);
    this.events.on(Phaser.Scenes.Events.ADDED_TO_SCENE, (o) => { if (!o.__ui) o.cameraFilter |= this.uiCam.id; });
    this.children.list.forEach((o) => { o.cameraFilter |= this.uiCam.id; });
    this.setupWorld();
    this.playMusic();
    this.g.props.forEach((p, i) => this.makeProp(p, i));
    this.g.animals.forEach((a) => this.spawn(a));
    this.drawUi();
    if (shop) this.openShop();
    // 꾸미기는 화면 전체(하늘까지): 나무 위에 둥지를 얹을 수 있음
    this.input.on('drag', (pointer, obj, x, y) => { if (!this.decor || obj.propIndex == null) return; this.kickOff(obj); this.selX?.destroy(); this.selX = null; const px = Phaser.Math.Clamp(x, 40, this.worldW - 40), py = Phaser.Math.Clamp(y, SKY_Y, GROUND.y1 + 40); obj.setPosition(px, py).setDepth(zOf(obj.propId, py)); obj.aerial = isAir(py); });
    this.input.dragDistanceThreshold = 10;   // 손가락이 살짝 떨려도 끌기로 보지 않음(✖가 바로 사라지던 것, 2026-12-06)
    this.input.on('dragstart', () => { this.swipe = null; });
    // 옆으로 넘기기: 빈 곳을 끌면 땅이 넘어감(놓으면 가까운 칸에 맞춤)
    this.input.on('pointerdown', (pointer, over) => { if (!over.length && !this.pk && !this.shop) this.swipe = { x: pointer.x, sx: this.viewX, moved: false }; });
    this.input.on('pointermove', (pointer) => { const w = this.swipe; if (!w || !pointer.isDown) return; if (Math.abs(pointer.x - w.x) > 8) w.moved = true; if (w.moved) { this.tweens.killTweensOf(this.cameras.main); this.viewX = Phaser.Math.Clamp(w.sx - (pointer.x - w.x) / this.cameras.main.zoom, 0, this.worldW - PAGE); } });
    this.input.on('pointerup', (pointer) => { const w = this.swipe; this.swipe = null; if (!w?.moved) return; const vx = this.viewX, d = vx - w.sx; let pg = Math.round(vx / PAGE); if (Math.abs(d) > 120) pg = d > 0 ? Math.ceil(vx / PAGE) : Math.floor(vx / PAGE); this.goPage(pg); });
    this.input.on('dragend', (pointer, obj) => { if (obj.propIndex == null) return; G.moveProp(this.save, obj.propIndex, obj.x, obj.y); this.persist(); if (this.decor) this.selectProp(obj); });   // 옮긴 다음에도 ✖가 다시 뜸
    if (!this.g.animals.length) this.time.delayedCall(500, () => this.openPicker());
  }

  persist() { writeSave(this.registry.get('storage'), this.save); }

  // ---------- 넓은 땅 · 테마 · 계절(2026-12-06) ----------
  /** 테마 노래 틀기(곡 파일이 없으면 무릉도원 곡) */
  playMusic() { try { const m = G.gardenMusic(this.g); playBgm(BGM_TRACKS[m] ? m : 'garden'); } catch { /* 음악은 덤 */ } }

  /** 화면에 고정(카메라가 넘어가도 제자리): 단추 묶음(api)·그림 둘 다 */
  fix(o) {
    if (!o) return o;
    const one = (g) => { if (!g || g.cameraFilter == null) return; g.__ui = true; g.cameraFilter = (g.cameraFilter | this.cameras.main.id) & ~this.uiCam.id; };
    if (o.zone) { one(o.bg); one(o.text); one(o.zone); } else one(o);
    return o;
  }
  /** 화면 왼쪽 끝의 땅 x(카메라 확대 K와 상관없이) */
  get viewX() { const c = this.cameras.main; return c.scrollX + (c.width - c.width / c.zoom) / 2; }
  set viewX(v) { const c = this.cameras.main; c.scrollX = v - (c.width - c.width / c.zoom) / 2; }
  get worldW() { return PAGE * this.g.pages; }
  get page() { return Math.round(this.viewX / PAGE); }

  /** 땅 넓이·배경·카메라·계절을 지금 저장대로 맞춤 */
  setupWorld() {
    GROUND.x1 = this.worldW - 80;
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.worldW, 720);
    this.bgObjs.forEach((o) => o.destroy()); this.bgObjs = [];
    const key = G.THEME_BG[this.g.theme];
    for (let i = 0; i < this.g.pages; i++) {
      // 칸마다 좌우를 뒤집어 이어 붙임(이음매가 맞게)
      if (this.textures.exists(key)) this.bgObjs.push(this.add.image(PAGE * i + 640, 360, key).setDisplaySize(PAGE, 720).setFlipX(i % 2 === 1).setDepth(-10));
      else { this.bgObjs.push(this.add.rectangle(PAGE * i + 640, 200, PAGE, 400, 0xbfe3f0).setDepth(-10), this.add.rectangle(PAGE * i + 640, 560, PAGE, 320, 0x8cc56a).setDepth(-10)); }
    }
    this.applySeason();
    if (this.viewX > this.worldW - PAGE) this.viewX = this.worldW - PAGE;
  }

  goPage(pg) {
    pg = Phaser.Math.Clamp(pg, 0, this.g.pages - 1);
    const cam = this.cameras.main;
    this.tweens.killTweensOf(cam);
    this.tweens.add({ targets: cam, scrollX: pg * PAGE - (cam.width - cam.width / cam.zoom) / 2, duration: 380, ease: 'Cubic.out', onComplete: () => this.drawArrows() });
  }

  /** 계절 알갱이 그림(한 번만 만듦) */
  makeFxTextures() {
    const mk = (key, fn) => { if (this.textures.exists(key)) return; const g = this.make.graphics({ add: false }); fn(g); g.destroy(); };
    mk('gp-snow', (g) => { g.fillStyle(0xffffff, 1).fillCircle(6, 6, 6); g.generateTexture('gp-snow', 12, 12); });
    mk('gp-leaf', (g) => { g.fillStyle(0xffffff, 1).fillEllipse(8, 5, 16, 9); g.generateTexture('gp-leaf', 16, 10); });
    mk('gp-glow', (g) => { for (let r = 8; r > 0; r--) { g.fillStyle(0xffffff, 0.14); g.fillCircle(8, 8, r); } g.generateTexture('gp-glow', 16, 16); });
  }

  /** 계절: 배경 색 + 날리는 알갱이(봄 꽃잎 · 여름 반딧불·햇살 · 가을 낙엽 · 겨울 눈) — 화면에 고정 */
  applySeason() {
    this.weather.forEach((o) => o.destroy()); this.weather = [];
    const se = this.g.season, indoor = this.g.theme === 'cafe';
    const tint = indoor ? { spring: 0xffffff, summer: 0xffffff, autumn: 0xfff0dc, winter: 0xf0f4ff }[se] : { spring: 0xffffff, summer: 0xffffff, autumn: 0xfff0e0, winter: 0xe4eeff }[se];
    // 색 바꾸기(WebGL 색 행렬): 가을은 꽃나무가 단풍빛(색상 +40°)으로, 겨울은 빛바랜 흰빛, 여름은 더 쨍하게
    this.bgObjs.forEach((o) => {
      o.setTint?.(tint);
      const fx = o.preFX; if (!fx) return;
      fx.clear();
      if (indoor || se === 'spring') return;
      const cm = fx.addColorMatrix();
      if (se === 'autumn') { cm.hue(40); cm.saturate(0.1, true); }
      else if (se === 'winter') { cm.saturate(-0.6); cm.brightness(1.12, true); }
      else if (se === 'summer') { cm.saturate(0.3); }
    });
    const W = (o) => { this.weather.push(this.fix(o)); return o; };
    if (se === 'summer') W(this.add.rectangle(640, 360, 1280, 720, 0xfff2b0, indoor ? 0.05 : 0.08).setBlendMode('ADD').setDepth(890));
    if (se === 'winter' && !indoor) { W(this.add.rectangle(640, 360, 1280, 720, 0xeaf2ff, 0.16).setDepth(890)); }
    if (se === 'autumn' && !indoor) W(this.add.rectangle(640, 360, 1280, 720, 0xffa040, 0.05).setBlendMode('ADD').setDepth(890));
    if (indoor) return;   // 애견카페는 실내: 날씨 알갱이 없이 빛깔만
    const P = (key, cfg) => { if (this.textures.exists(key)) W(this.add.particles(0, 0, key, cfg).setDepth(900)); };
    if (se === 'spring') P('fx-spark', { x: { min: -40, max: 1280 }, y: -20, speedY: { min: 18, max: 46 }, speedX: { min: 12, max: 50 }, lifespan: 16000, scale: { min: 0.12, max: 0.22 }, tint: [0xffc0d8, 0xffd6e6, 0xffffff], alpha: { start: 0.9, end: 0.4 }, rotate: { min: 0, max: 360 }, frequency: 420 });
    if (se === 'summer') P('gp-glow', { x: { min: 0, max: 1280 }, y: { min: 260, max: 700 }, speedX: { min: -14, max: 14 }, speedY: { min: -18, max: 6 }, lifespan: 4200, scale: { start: 0.4, end: 0.9 }, tint: [0xfff27a, 0xd8ff7a], alpha: { start: 0, end: 0, ease: (t) => Math.sin(t * Math.PI) }, blendMode: 'ADD', frequency: 260 });
    if (se === 'autumn') P('gp-leaf', { x: { min: -40, max: 1280 }, y: -20, speedY: { min: 30, max: 70 }, speedX: { min: -20, max: 50 }, lifespan: 14000, scale: { min: 0.7, max: 1.2 }, tint: [0xe8732a, 0xd9452b, 0xf2b134, 0xb85c1e], rotate: { start: 0, end: 540 }, alpha: { start: 1, end: 0.6 }, frequency: 300 });
    if (se === 'winter') P('gp-snow', { x: { min: -40, max: 1320 }, y: -20, speedY: { min: 30, max: 80 }, speedX: { min: -16, max: 16 }, lifespan: 12000, scale: { min: 0.35, max: 1 }, alpha: { start: 1, end: 0.7 }, frequency: 45 });
  }

  /** 양옆 화살표: 다음 칸으로. 마지막 칸이면 🔒(상점에서 땅 넓히기) */
  drawArrows() {
    this.arrows?.forEach((o) => o.destroy()); this.arrows = [];
    if (this.pk || this.shop) return;
    const pg = this.page, more = G.nextPageCost(this.save, this.D) > 0;
    const A = (o) => { this.arrows.push(this.fix(o)); return o; };
    if (pg > 0) A(button(this, 44, 360, 60, 90, '◀', () => this.goPage(pg - 1), { size: 26, depth: 1900 }));
    if (pg < this.g.pages - 1) A(button(this, 1236, 360, 60, 90, '▶', () => this.goPage(pg + 1), { size: 26, depth: 1900 }));
    else if (more) A(button(this, 1226, 360, 80, 90, '🔒\n땅', () => this.openShop(), { size: 18, depth: 1900, fill: 0x8a6a1a }));
    if (this.g.pages > 1) A(this.add.text(640, 84, Array.from({ length: this.g.pages }, (_, i) => (i === pg ? '◆' : '◇')).join(' '), style(16, '#ffffff', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5).setDepth(1900));
  }

  // ---------- 화면 위 단추 ----------
  drawUi() {
    this.ui.forEach((o) => o.destroy()); this.ui = [];
    this.palette?.forEach((o) => o.destroy()); this.palette = null;
    const slots = G.gardenSlots(this.save, this.D), next = G.starsToNextSlot(this.save, this.D);
    const bar = this.add.rectangle(640, 34, 1280, 68, 0x1a1420, 0.55).setDepth(2000);
    const t = this.add.text(170 + fsGap(40), 16, '🍑 무릉도원', style(28, '#ffe3ef', { stroke: '#5a2040', strokeThickness: 5 })).setDepth(2001);
    const s = this.add.text(380, 14, `🐾 ${this.g.animals.length} / ${slots}마리  ·  ✨ ${this.save.essence ?? 0}`, style(18, '#ffffff', { stroke: '#000', strokeThickness: 3 })).setDepth(2001);
    const tap = resourceText(this, s, 'essence', { depth: 2002, height: 30 });   // 누르면 에센스 모으는 곳
    const s2 = this.add.text(380, 40, next ? `⭐ 별 ${next}개 더 모으면 한 마리 더 (지금 ${totalStars(this.save)}개)` : '🌸 동산이 가득 열렸어요', style(13, '#ffd84d', { stroke: '#000', strokeThickness: 3 })).setDepth(2001);
    const b1 = button(this, 680, 34, 140, 44, '🐾 데려오기', () => this.openPicker(), { size: 17, depth: 2002 });
    const b2 = button(this, 828, 34, 140, 44, this.decor ? '✔ 다 꾸몄어요' : '🏮 꾸미기', () => this.toggleDecor(), { size: 17, depth: 2002, fill: this.decor ? 0x8a6a1a : undefined });
    const b5 = button(this, 962, 34, 112, 44, '🛒 상점', () => this.openShop(), { size: 17, depth: 2002 });
    const b3 = button(this, 1076, 34, 100, 44, '📸 사진', () => this.photo(), { size: 17, depth: 2002 });
    const b4 = button(this, 1202, 34, 140, 44, '← 처음으로', () => this.scene.start('Title'), { size: 17, depth: 2002 });
    const help = helpButton(this, 135 + fsGap(46), 34, 'garden', {depth:2002, width:44, label:'?'});
    this.ui.push(bar, t, s, s2, b1, b2, b5, b3, b4, help, ...tap);
    this.ui.forEach((o) => this.fix(o));
    if (this.decor) this.drawPalette();
    this.drawArrows();
  }

  // ---------- 동물 ----------
  spawn(a, at = null) {
    const unit = { kind: a.kind ?? 'base', speciesId: a.id, stage: a.stage, parts: a.parts ?? null, uid: Math.floor(Math.random() * 1e6), stats: {} };
    const c = this.add.container(at?.x ?? rnd(GROUND.x0 + 60, GROUND.x1 - 60), at?.y ?? rnd(GROUND.y0 + 20, GROUND.y1 - 20));
    const shadow = this.add.ellipse(0, 34, 66, 14, 0x000000, 0.28);
    const sub = this.add.container(0, 30);
    let fix = 1; try { fix = unitSizeFix(this, unit, BASE); } catch { /* 크기 맞춤 없이 */ }
    const rig = unitRig(this, unit, sub, BASE * fix);
    if (!rig) { c.destroy(); return null; }
    rig.inst.play('idle', { loop: true });
    c.add([shadow, sub]);
    const p = { a, unit, c, sub, rig, shadow, state: 'idle', t: rnd(0.5, 2.5), face: Math.random() < 0.5 ? -1 : 1, meetCd: rnd(2, 5), hop: 0 };
    c.setSize(110 * fix, 120 * fix).setInteractive(new Phaser.Geom.Rectangle(-55 * fix, -70 * fix, 110 * fix, 120 * fix), Phaser.Geom.Rectangle.Contains);
    c.on('pointerdown', () => { if (!this.decor) this.pet(p); });
    this.pets.push(p);
    return p;
  }

  setState(p, st, t, extra = {}) {
    Object.assign(p, { state: st, t }, extra);
    const r = p.rig.inst;
    if (st === 'walk' || st === 'goto' || st === 'chase' || st === 'flee' || st === 'rally') {
      const run = st === 'chase' || st === 'flee' || st === 'rally';
      const gait = pickGait(r.anims, { run, dist: run ? 200 : 40, speed: run ? 180 : 50 });
      if (gait) { r.play(gait, { loop: true }); p.gait = gait; p.gaitDist = 0; }
      else r.play(r.anims.move ? 'move' : 'idle', { loop: true });
    }
    else if (st === 'nap') { clearGait(p); r.play(r.anims.down ? 'down' : 'idle'); }
    else { clearGait(p); r.play('idle', { loop: true }); }
    if (r.timeScale != null && !r.gaitLock) r.timeScale = st === 'chase' || st === 'flee' || st === 'rally' ? 1.5 : 1;
  }

  bubble(p, text, color = '#ffffff', size = 20) {
    const o = this.add.text(p.c.x, p.c.y - 90 * (p.c.scale || 1), text, style(size, color, { stroke: '#000', strokeThickness: 4 })).setOrigin(0.5).setDepth(1500);
    this.tweens.add({ targets: o, y: o.y - 34, alpha: 0, delay: 650, duration: 650, onComplete: () => o.destroy() });
  }

  brain(p, dt) {
    p.t -= dt; p.meetCd -= dt;
    const c = p.c, sp = 46 * (p.unit.stage === 'young' ? 0.8 : 1);
    if (p.state === 'act') this.updateAct(p, dt);
    else if (p.state === 'walk' || p.state === 'goto' || p.state === 'chase' || p.state === 'flee' || p.state === 'rally') {
      let tx = p.tx, ty = p.ty;
      if (p.state === 'chase' && p.other) { tx = p.other.c.x; ty = p.other.c.y; }
      if (p.state === 'flee' && p.other) { tx = c.x + (c.x - p.other.c.x); ty = c.y + (c.y - p.other.c.y) * 0.5; }
      tx = Phaser.Math.Clamp(tx, GROUND.x0, GROUND.x1); ty = Phaser.Math.Clamp(ty, GROUND.y0, GROUND.y1);
      const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
      const run = p.state === 'chase' || p.state === 'flee' || p.state === 'rally';
      const want = p.state === 'rally' ? p.rsp : sp * (p.state === 'walk' ? 1 : p.state === 'goto' ? 1.5 : 2.4);
      const gait = pickGait(p.rig.inst.anims, { run, dist: d, speed: want });
      const plan = gait ? gaitPlan(gait, p.rig.inst.anims[gait], bodyPxOf(p), want) : null;
      const v = (plan ? plan.speed : want) * dt;
      if (Math.abs(dx) > 4) p.face = dx < 0 ? -1 : 1;
      if (p.state === 'goto' && d <= v) { c.setPosition(tx, ty); this.beginAct(p); }
      else if (p.state === 'goto' && p.t <= 0) this.dropPlan(p);
      else if (p.state === 'rally' && (d <= v || p.t <= 0)) { if (d <= v) c.setPosition(tx, ty); this.rallied(p); }
      else if (d <= v || p.t <= 0) { if (p.state === 'walk' && d <= v) c.setPosition(tx, ty); this.setState(p, 'idle', rnd(1.5, 4)); }
      else {
        c.setPosition(c.x + (dx / d) * v, c.y + (dy / d) * v);
        if (plan) noteTravel(p, v, plan);
      }
    } else if (p.state === 'nap') {
      if (Math.random() < dt * 0.6) this.bubble(p, 'z', '#cfe6ff', 16);
      if (p.t <= 0) { this.setState(p, 'idle', rnd(1, 2)); this.bubble(p, '🥱', '#fff', 18); }
    } else if (p.state === 'idle' && p.t <= 0) {
      const k = Math.random();
      // 소품이 있으면 가끔 가서 어울림(새는 나무에 앉고, 개구리는 연못에 퐁당…)
      if (this.propObjs.length && Math.random() < G.gcfgGarden(this.D).propChance && this.tryPropAct(p)) { /* 가는 중 */ }
      else if (k < 0.62) { const [tx, ty] = this.freeSpot(); this.setState(p, 'walk', 9, { tx, ty }); }
      else if (k < 0.72) this.setState(p, 'nap', rnd(5, 9));
      else if (k < 0.86) { p.face *= -1; this.setState(p, 'idle', rnd(1.2, 2.5)); }
      else { this.hop(p, 2); this.bubble(p, ['♪', '🎵', '✨'][Math.floor(Math.random() * 3)], '#ffe066'); this.setState(p, 'idle', rnd(1.5, 3)); }
    }
    // 만남: 가까이 지나가면 어울림(같은 종 장난 · 술래잡기 · 인사)
    if (p.meetCd <= 0 && (p.state === 'walk' || p.state === 'idle')) {
      const o = this.pets.find((q) => q !== p && q.meetCd <= 0 && (q.state === 'walk' || q.state === 'idle') && Math.abs(q.c.x - c.x) < 90 && Math.abs(q.c.y - c.y) < 50);
      if (o) this.meet(p, o);
    }
    // 그리기: 방향·원근·깊이·폴짝
    if (p.hop > 0) { p.hop = Math.max(0, p.hop - dt); }
    const hy = p.hop > 0 ? -Math.abs(Math.sin(p.hop * Math.PI * 3)) * 14 : 0;
    p.sub.y = 30 + hy;
    p.rig.inst.setFacing(p.face);
    const going = p.state === 'walk' || p.state === 'goto' || p.state === 'chase' || p.state === 'flee' || p.state === 'rally';
    if (going && p.gait) {
      lockClip(p.rig.inst, p.gait, p.gaitDist || 0, p.gaitStride, p.gaitCycle);
    } else if (!going) clearGait(p);
    const A = p.state === 'act' ? p.act : null;
    c.setScale(A?.s ?? persp(c.y)).setDepth(PET_Z + (A?.gy ?? c.y));   // 높은 데·물속에서는 땅에 있을 때 크기·깊이 그대로
    p.shadow.setVisible(!A?.air);
    p.rig.view.update(dt);
  }

  hop(p, n = 1) { p.hop = n / 3; }

  /** 걸어갈 곳: 소품(연못·정자·다리 등) 밑동을 피해서 */
  freeSpot() {
    for (let k = 0; k < 12; k++) {
      const x = rnd(GROUND.x0 + 30, GROUND.x1 - 30), y = rnd(GROUND.y0, GROUND.y1);
      const hit = this.propObjs.some((o) => !o.aerial && Math.abs(x - o.x) < o.displayWidth * 0.5 + 20 && y > o.y - Math.min(70, o.displayHeight * 0.45) && y < o.y + 18);
      if (!hit) return [x, y];
    }
    return [rnd(GROUND.x0 + 30, GROUND.x1 - 30), rnd(GROUND.y0, GROUND.y1)];
  }

  meet(p, o) {
    const kind = G.meetKind(p.a, o.a, this.D);
    p.meetCd = o.meetCd = rnd(8, 14);
    const face = () => { p.face = o.c.x >= p.c.x ? 1 : -1; o.face = -p.face; };
    if (kind === 'same') { face(); this.setState(p, 'idle', 1.6); this.setState(o, 'idle', 1.6); this.hop(p, 2); this.hop(o, 2); this.bubble(p, '♥', '#ff8fb0'); this.bubble(o, '♪', '#ffe066'); }
    else if (kind === 'chase' || kind === 'flee') {
      const [hunter, prey] = kind === 'chase' ? [p, o] : [o, p];
      this.bubble(hunter, '!', '#ffd84d', 24); this.bubble(prey, '💦', '#8fd3ff', 20);
      this.setState(hunter, 'chase', 2.6, { other: prey }); this.setState(prey, 'flee', 2.6, { other: hunter });
    } else { face(); this.setState(p, 'idle', 1.4); this.setState(o, 'idle', 1.4); this.bubble(p, '👋', '#fff', 20); this.time.delayedCall(260, () => this.bubble(o, '😊', '#fff', 20)); }
  }

  pet(p) {
    const r = G.petAnimal(this.save, this.D, p.a);
    this.hop(p, 2);
    for (let i = 0; i < 4; i++) this.time.delayedCall(i * 90, () => { const h = this.add.text(p.c.x + rnd(-26, 26), p.c.y - 60, '♥', style(22, '#ff7aa8', { stroke: '#fff', strokeThickness: 3 })).setOrigin(0.5).setDepth(1600); this.tweens.add({ targets: h, y: h.y - 60, alpha: 0, duration: 900, onComplete: () => h.destroy() }); });
    if (r.gained) { this.bubble(p, `정 +${r.gained} (오늘 ${r.left}번 더)`, '#ffd6e6', 14); this.persist(); }
    else this.bubble(p, '😊', '#fff', 20);
    if (p.state === 'nap') this.setState(p, 'idle', 1.5);
    if (p.state === 'act' && p.act?.nap) p.act.t = Math.max(p.act.t, (p.act.dur ?? 0) - 0.3);   // 자다가 쓰다듬으면 곧 일어남
    try { sfx('click'); } catch { /* 소리 없음 */ }
  }

  // ---------- 소품과 어울리기(2026-11-28): 가서 → 그 소품에 맞는 행동 → 돌아옴 ----------
  /** 그 행동을 지금 더 할 자리가 있는가 */
  actFree(o, a) {
    let n = 0; for (const q of o.users) if ((q.act?.kind ?? q.plan?.act) === a.act) n++;
    return n < (a.max ?? 2);
  }

  /** 다가갈 곳(stand, 땅)과 행동할 발 자리(at) */
  actSpot(p, o, act) {
    const W = o.displayWidth, H = o.displayHeight, x = o.x, y = o.y;
    const side = p.c.x < x ? -1 : 1, gy = (v) => Phaser.Math.Clamp(v, GROUND.y0, GROUND.y1), gx = (v) => Phaser.Math.Clamp(v, GROUND.x0, GROUND.x1);
    const seats = act === 'perch' ? (PERCH[o.propId] ?? [[0, 0.95]]) : SEAT[act]?.[o.propId];
    if (seats) {
      const taken = new Set([...o.users].map((q) => (q.act?.kind ?? q.plan?.act) === act ? (q.act?.spot ?? q.plan?.spot)?.idx : null));
      const free = seats.map((_, i) => i).filter((i) => !taken.has(i));
      if (!free.length) return null;
      const idx = free[Math.floor(Math.random() * free.length)], [fx, fy] = seats[idx];
      return { stand: [gx(x + fx * W + side * 44), gy(y + 8)], at: [x + fx * W, y - fy * H], face: -side, idx };
    }
    if (act === 'swim') return { stand: [gx(x + side * (W * 0.5 + 8)), gy(y - H * 0.2)], at: [x + side * W * 0.1, y - H * 0.47], face: -side };
    if (act === 'cross') return { stand: [gx(x + side * (W * 0.5 + 26)), gy(y - 2)], at: [gx(x - side * (W * 0.5 + 26)), gy(y - 2)], face: -side };
    if (act === 'nap') return { stand: [gx(x + side * W * 0.36), gy(y + 12)], at: [gx(x + side * W * 0.36), gy(y + 12)], face: side };
    // 소품이 동물 몸에 가리지 않게 몸 반쯤(half) 떨어져 섬. 마시기·들이받기는 바짝
    const half = 40 * persp(y);
    const pad = { drink: 6, warm: 20 + half, play: 6 + half, ring: 6 + half, eat: 4 + half, peek: 6 + half, shake: -8, graze: half - 6, sniff: half - 4, kick: half - 10, read: 10 + half }[act] ?? half;
    const sx = gx(x + side * (W * 0.5 + pad)), sy = gy(y + (act === 'drink' && o.propId === 'pond' ? -H * 0.18 : 2));
    return { stand: [sx, sy], at: [sx, sy], face: -side };
  }

  /** 소품 하나 골라 어울리러 감(only = 그 소품만). 할 게 없으면 false */
  tryPropAct(p, only = null) {
    const list = only ? [only] : Phaser.Utils.Array.Shuffle([...this.propObjs]);
    for (const o of list) {
      if (!o.active || o.users.size >= (PROP_CAP[o.propId] ?? 2)) continue;
      const a = G.pickPropAct(p.a, o.propId, Math.random, (x) => this.actFree(o, x), o.aerial);
      if (!a) continue;
      const spot = this.actSpot(p, o, a.act);
      if (!spot) continue;
      o.users.add(p);
      this.setState(p, 'goto', 14, { tx: spot.stand[0], ty: spot.stand[1], plan: { o, act: a.act, spot } });
      return true;
    }
    return false;
  }

  dropPlan(p) { p.plan?.o?.users?.delete(p); p.plan = null; this.setState(p, 'idle', rnd(1, 2.5)); }

  play(p, names, opts = {}) { const r = p.rig.inst, n = names.find((x) => r.anims[x]) ?? 'idle'; r.play(n, opts); r.timeScale = opts.ts ?? 1; return n; }

  beginAct(p) {
    const plan = p.plan; p.plan = null;
    if (!plan?.o?.active) { plan?.o?.users?.delete(p); return this.setState(p, 'idle', rnd(1, 2)); }
    const { o, act, spot } = plan, s = persp(p.c.y);
    p.face = spot.face;
    p.act = { kind: act, o, spot, t: 0, ph: 0, from: [p.c.x, p.c.y], gy: p.c.y, s, beat: 0.3, n: 0, air: false };
    p.state = 'act'; p.t = 999;
    const A = p.act;
    if (act === 'perch' || act === 'brood' || act === 'rest' || act === 'swing') { A.to = [spot.at[0], spot.at[1] - FOOT * s]; A.air = true; A.nap = act === 'rest' && Math.random() < 0.6; this.play(p, ['leap', 'move'], { loop: true, ts: 1.5 }); }
    else if (act === 'swim') { A.wl = spot.at[1] + 4; A.to = [spot.at[0], A.wl - 8 * s]; A.air = true; this.play(p, ['leap', 'move'], { loop: true, ts: 1.5 }); this.bubble(p, '!', '#8fd3ff', 20); }
    else if (act === 'cross') { A.dur = Math.max(2.4, Math.abs(spot.at[0] - p.c.x) / 62); A.pause = Math.random() < 0.6; this.play(p, ['move'], { loop: true }); }
    else if (act === 'nap') { A.dur = rnd(6, 10); A.nap = true; this.play(p, ['down', 'idle']); }
    else { A.dur = { drink: 3.6, warm: rnd(5, 8), graze: 4.2, sniff: 3.4, play: 3.6, ring: 2.4, eat: 3.8, peek: 3, shake: 3.2, kick: 3.4, read: rnd(6, 10) }[act] ?? 3; this.play(p, ['idle'], { loop: true }); }
    if (act === 'warm') this.lamp(o, true);
  }

  /** 끝내기: 물·기울기·그림자·소품 자리 정리하고 땅으로. quiet = 사라지는 중(상태를 바꾸지 않음) */
  endAct(p, quiet = false) {
    const A = p.act;
    p.plan?.o?.users?.delete(p); p.plan = null;
    if (!A) return;
    if (p.mask) { p.c.clearMask(); p.maskG?.destroy(); p.mask = p.maskG = null; }
    p.sub.setAngle(0); p.c.setAlpha(1);
    A.o?.users?.delete(p);
    if (A.kind === 'warm' && A.o?.active && ![...A.o.users].some((q) => q.act?.kind === 'warm')) this.lamp(A.o, false);
    if (A.air || A.kind === 'cross') p.c.setPosition(A.kind === 'cross' && A.done ? A.spot.at[0] : A.from[0], A.kind === 'cross' && A.done ? A.spot.at[1] : A.from[1]);
    p.act = null; p.rig.inst.timeScale = 1;
    if (quiet) return;
    if (p.rallyTo) this.startRally(p);   // 종소리에 내려온 참이면 곧장 모이러 감
    else { this.setState(p, 'idle', rnd(1, 3)); p.meetCd = rnd(3, 6); }
  }

  /** 그 소품을 쓰던 동물을 모두 내려보냄(소품을 옮기거나 치울 때) */
  kickOff(o) { for (const q of [...(o.users ?? [])]) { if (q.state === 'act') this.endAct(q); else if (q.plan?.o === o) this.dropPlan(q); } }

  updateAct(p, dt) {
    const A = p.act, o = A.o, c = p.c;
    if (!o.active) return this.endAct(p);
    A.t += dt * (A.fast ?? 1);
    const arc = (k, h) => Math.sin(Math.min(1, k) * Math.PI) * h, ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
    const fly = (from, to, k, h) => { const e = ease(Math.min(1, k)); c.setPosition(from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e - arc(k, h)); };
    const beat = (every, fn) => { A.beat -= dt; if (A.beat <= 0) { A.beat = every; A.n++; fn(A.n); } };
    const W = o.displayWidth, H = o.displayHeight;
    switch (A.kind) {
      case 'perch': case 'brood': case 'rest': case 'swing': {
        // 날아오르기(뛰어오르기) → 앉아 있기 → 내려오기
        if (A.ph === 0) { fly(A.from, A.to, A.t / 0.7, A.kind === 'rest' ? 30 : 44); if (A.t >= 0.7) { A.ph = 1; A.t = 0; A.dur = rnd(6, 10); A.beat = 0.4; this.play(p, A.nap ? ['down', 'idle'] : ['idle'], { loop: !A.nap }); if (Math.random() < 0.5) p.face *= -1; } }
        else if (A.ph === 1) {
          if (A.kind === 'swing') { const k = Math.sin(A.t * 2.6) * 12; p.sub.setAngle(-k * 0.8); c.setPosition(A.to[0] + k * 2.2, A.to[1] - Math.abs(k) * 0.6); beat(1.2, () => this.pop(c.x, c.y - 70 * A.s, ['♪', '야호~', '🎵'][Math.floor(Math.random() * 3)], 16, '#ffe066')); }
          else c.setPosition(A.to[0], A.to[1]);
          if (A.kind !== 'swing') beat(rnd(1.8, 3), () => this.bubble(p, A.kind === 'brood' ? '♥' : A.nap ? 'z' : ['♪', '🎵', '♬'][Math.floor(Math.random() * 3)], A.kind === 'brood' ? '#ff8fb0' : A.nap ? '#cfe6ff' : '#ffe066', A.nap ? 16 : 20));
          if (A.t >= A.dur || A.leave) { A.ph = 2; A.t = 0; p.sub.setAngle(0); this.play(p, ['leap', 'move'], { loop: true, ts: 1.5 }); }
        } else { fly(A.to, A.from, A.t / 0.6, 26); if (A.t >= 0.6) this.endAct(p); }
        break;
      }
      case 'swim': {
        if (A.ph === 0) {
          fly(A.from, A.to, A.t / 0.45, 46);
          if (A.t >= 0.45) {
            A.ph = 1; A.t = 0; A.dur = rnd(6, 9); A.beat = 0.2;
            // 물에 잠긴 아랫몸은 안 보이게(물금 아래를 가림) + 첨벙
            p.maskG = this.make.graphics(); p.maskG.fillStyle(0xffffff).fillRect(0, 0, this.worldW, A.wl); p.mask = p.maskG.createGeometryMask(); c.setMask(p.mask);
            this.splash(A.to[0], A.wl, o); this.bubble(p, '퐁당!', '#8fd3ff', 20);
            this.play(p, ['move'], { loop: true, ts: 0.6 });
            try { sfx('dodge'); } catch { /* */ }
          }
        } else if (A.ph === 1) {
          const x = o.x + Math.sin(A.t * 0.7 + (A.spot.at[0] < o.x ? Math.PI : 0)) * W * 0.16;
          if (Math.abs(x - c.x) > 0.05) p.face = x < c.x ? -1 : 1;
          c.setPosition(x, A.to[1] + Math.sin(A.t * 3.2) * 3 * A.s);
          beat(0.9, (n) => { this.ripple(c.x, A.wl + 2, o); if (n % 4 === 0) this.bubble(p, ['♪', '😊', '💦'][Math.floor(Math.random() * 3)], '#cfefff', 18); });
          if (A.t >= A.dur || A.leave) { A.ph = 2; A.t = 0; A.out = [c.x, c.y]; c.clearMask(); p.maskG?.destroy(); p.mask = p.maskG = null; this.splash(c.x, A.wl, o); this.play(p, ['leap', 'move'], { loop: true, ts: 1.5 }); p.face = A.from[0] < c.x ? -1 : 1; }
        } else { fly(A.out, A.from, A.t / 0.45, 40); if (A.t >= 0.45) { this.endAct(p); this.hop(p, 2); this.bubble(p, '💦', '#8fd3ff', 20); } }
        break;
      }
      case 'cross': {
        // 다리 위로 건너감: 다리 모양을 따라 올라갔다 내려옴. 가끔 꼭대기에서 잠깐 구경
        const k = Math.min(1, A.t / A.dur), x = A.from[0] + (A.spot.at[0] - A.from[0]) * k, u = (x - (o.x - W / 2)) / W, r = 0.14;
        const tun = o.propId === 'tunnel';   // 터널은 넘지 않고 속으로 쏙 지나감(가운데에서는 몸이 가려짐)
        const lift = tun ? 0 : (u < 0 ? Math.max(0, 1 + u / r) * 0.34 : u > 1 ? Math.max(0, 1 - (u - 1) / r) * 0.34 : 0.34 + 0.34 * Math.sin(Math.PI * u)) * H;
        if (tun) { p.c.setAlpha(u > 0.12 && u < 0.88 ? 0 : 1); if (u > 0.12 && u < 0.88 && Math.random() < dt * 2) this.pop(o.x + rnd(-W * 0.3, W * 0.3), o.y - H - 4, '부스럭', 13, '#fff'); }
        A.air = lift > 6;
        c.setPosition(x, A.from[1] - lift);
        if (A.pause && k >= 0.5 && !tun) { A.pause = false; A.hold = 2.2; this.play(p, ['idle'], { loop: true }); this.hop(p, 2); this.bubble(p, ['✨', '🌸', '♪'][Math.floor(Math.random() * 3)], '#ffe066'); }
        if (A.hold > 0) { A.hold -= dt; A.t -= dt; if (A.hold <= 0) this.play(p, ['move'], { loop: true }); }
        if (k >= 1) { A.done = true; p.c.setAlpha(1); this.endAct(p); if (tun) { this.hop(p, 2); this.bubble(p, '짠!', '#ffe066'); } }
        break;
      }
      case 'nap': {
        beat(rnd(1.6, 2.6), () => this.bubble(p, 'z', '#cfe6ff', 16));
        if (A.t >= A.dur) { this.endAct(p); this.bubble(p, '🥱', '#fff', 18); }
        break;
      }
      case 'drink': {
        p.sub.setAngle(p.face * 13 * Math.min(1, A.t / 0.3) * (A.t > A.dur - 0.4 ? Math.max(0, (A.dur - A.t) / 0.4) : 1));   // 고개 숙여 마심
        beat(0.8, () => { this.pop(c.x + p.face * 30 * A.s, c.y + 6, '💧', 16); if (o.propId === 'pond') this.ripple(o.x + (c.x < o.x ? -1 : 1) * W * 0.3, o.y - H * 0.45, o); });
        if (A.t >= A.dur) { this.endAct(p); this.bubble(p, '😋', '#fff', 20); }
        break;
      }
      case 'warm': {
        beat(rnd(1.6, 2.4), (n) => { if (n === 1) this.bubble(p, '😊', '#fff', 20); this.pop(o.x + rnd(-50, 50), o.y - H * rnd(0.4, 1), '✦', 12, '#ffe9a0'); });
        if (A.t >= A.dur) this.endAct(p);
        break;
      }
      case 'graze': case 'eat': {
        beat(0.85, () => { this.play(p, ['attack']); this.pop(c.x + p.face * 26 * A.s, c.y - 30 * A.s, '냠', 15, '#ffe9a8'); if (A.kind === 'graze') this.puff(o.x + rnd(-W * 0.2, W * 0.2), o.y - H * 0.5, 3, [0xff9ec4, 0xffe066, 0x8fd66a]); this.wobble(o); });
        if (A.t >= A.dur) { this.endAct(p); this.hop(p, 2); this.bubble(p, '♥', '#ff8fb0'); }
        break;
      }
      case 'sniff': {
        p.sub.setAngle(p.face * 11 * Math.min(1, A.t / 0.3) * (A.t > A.dur - 0.4 ? Math.max(0, (A.dur - A.t) / 0.4) : 1));
        beat(1.2, (n) => { if (n === 1) this.bubble(p, '🌸', '#ffd6e6', 20); else this.butterfly(o.x + rnd(-W * 0.25, W * 0.25), o.y - H * 0.7); });
        if (A.t >= A.dur) this.endAct(p);
        break;
      }
      case 'play': {
        // 북 치기: 둥! 둥! — 가까이 있는 친구들이 들썩
        beat(0.6, (n) => { if (n > 5) return; this.play(p, ['attack']); this.drum(o); });
        if (A.t >= A.dur) { this.endAct(p); this.bubble(p, '♪', '#ffe066'); }
        break;
      }
      case 'kick': {
        // 공 차기(2026-12-06): 톡 차면 통통 굴러가고, 쫓아가서 또 참
        beat(1.1, (n) => { if (n > 3) return; this.play(p, ['attack']); this.time.delayedCall(160, () => { if (o.active) this.roll(o, p.face); }); });
        if (A.t >= A.dur) { this.endAct(p); this.hop(p, 2); this.bubble(p, ['⚽', '♪', '😆'][Math.floor(Math.random() * 3)], '#ffe066'); }
        break;
      }
      case 'read': {
        // 책 읽기(도서관): 📖 넘기고 가끔 꾸벅
        beat(rnd(1.4, 2.2), (n) => this.bubble(p, n % 3 === 0 ? 'z' : ['📖', '📚', '…', '💡'][Math.floor(Math.random() * 4)], n % 3 === 0 ? '#cfe6ff' : '#ffffff', n % 3 === 0 ? 16 : 18));
        if (A.t >= A.dur) { this.endAct(p); this.bubble(p, '😊', '#fff', 18); }
        break;
      }
      case 'ring': {
        beat(9, () => { this.play(p, ['attack']); this.time.delayedCall(180, () => { if (o.active) this.bell(o); }); });
        if (A.t >= A.dur) this.endAct(p);
        break;
      }
      case 'peek': {
        beat(1.3, (n) => this.bubble(p, n === 1 ? '?' : '🥚', '#fff', 20));
        if (A.t >= A.dur) this.endAct(p);
        break;
      }
      case 'shake': {
        // 나무 들이받기: 쿵 → 꽃잎이 날리고 복숭아가 톡 → 냠
        const palm = o.propId === 'palm';
        beat(9, () => { this.play(p, ['attack']); this.time.delayedCall(200, () => { if (!o.active) return; this.wobble(o, 4); this.puff(o.x, o.y - H * 0.7, 10, palm ? [0x7fc46a, 0x5fa64a, 0xffffff] : [0xffb6cf, 0xffd6e6, 0xffffff], 90); this.peach(o, p, palm ? '🥥' : '🍑'); try { sfx('hold'); } catch { /* */ } }); });
        if (A.t >= A.dur) { this.endAct(p); this.hop(p, 2); this.bubble(p, palm ? '🥥 냠' : '🍑 냠', '#ffd6e6', 18); }
        break;
      }
      default: if (A.t >= (A.dur ?? 2)) this.endAct(p);
    }
  }

  // ----- 소품 효과(그림은 그대로, 움직임·빛·글자만) -----
  pop(x, y, text, size = 16, color = '#ffffff', hold = 250) {
    const o = this.add.text(x, y, text, style(size, color, { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5).setDepth(1500);
    this.tweens.add({ targets: o, y: y - 26, alpha: 0, delay: hold, duration: 500, onComplete: () => o.destroy() });
  }
  /** 작은 알갱이(꽃잎·풀잎)가 흩날림 */
  puff(x, y, n, colors, spread = 40) {
    for (let i = 0; i < n; i++) {
      const d = this.add.ellipse(x + rnd(-10, 10), y + rnd(-10, 10), 7, 5, colors[i % colors.length], 1).setDepth(1400).setAngle(rnd(0, 180));
      this.tweens.add({ targets: d, x: d.x + rnd(-spread, spread), y: d.y + rnd(20, 90), angle: d.angle + rnd(-200, 200), alpha: 0, duration: rnd(700, 1300), ease: 'Sine.in', onComplete: () => d.destroy() });
    }
  }
  wobble(o, deg = 2) { if (this.tweens.isTweening(o)) return; this.tweens.add({ targets: o, angle: { from: -deg, to: deg }, duration: 70, yoyo: true, repeat: 2, onComplete: () => o.setAngle(0) }); }
  bounce(o) { if (this.tweens.isTweening(o)) return; const s = o.baseScale; this.tweens.add({ targets: o, scaleY: s * 0.92, scaleX: s * 1.05, duration: 80, yoyo: true, onComplete: () => o.setScale(s) }); }
  /** 물결 고리(소품 바로 위, 동물 아래) */
  ripple(x, y, o) {
    const e = this.add.ellipse(x, y, 20, 8).setStrokeStyle(2, 0xffffff, 0.9).setDepth(PROP_Z(o.y) + 1);
    this.tweens.add({ targets: e, scaleX: 3.4, scaleY: 3, alpha: 0, duration: 900, onComplete: () => e.destroy() });
  }
  splash(x, y, o) {
    this.ripple(x, y, o); this.time.delayedCall(160, () => { if (o.active) this.ripple(x, y, o); });
    for (let i = 0; i < 7; i++) { const d = this.add.circle(x, y, rnd(2.5, 4.5), 0xbfeaff, 1).setDepth(1400); this.tweens.add({ targets: d, x: x + rnd(-46, 46), y: { value: y - rnd(26, 60), ease: 'Quad.out', duration: 260, yoyo: true }, alpha: { value: 0, delay: 380, duration: 160 }, duration: 520, onComplete: () => d.destroy() }); }
  }
  butterfly(x, y) {
    const b = this.add.text(x, y, '🦋', style(16)).setOrigin(0.5).setDepth(1500), tx = x + rnd(-120, 120);
    this.tweens.add({ targets: b, x: tx, y: y - rnd(90, 150), duration: 2600, ease: 'Sine.inOut', onComplete: () => b.destroy() });
    this.tweens.add({ targets: b, scaleX: 0.3, duration: 140, yoyo: true, repeat: 8 });
    this.tweens.add({ targets: b, alpha: 0, delay: 2100, duration: 500 });
  }
  /** 석등 불빛 켜고 끄기 */
  lamp(o, on) {
    if (on && !o.glow) { o.glow = this.add.circle(o.x, o.y - o.displayHeight * 0.58, 52, 0xffd27a, 0.3).setBlendMode('ADD').setDepth(PROP_Z(o.y) + 0.5); this.tweens.add({ targets: o.glow, alpha: { from: 0.22, to: 0.4 }, scale: { from: 0.95, to: 1.08 }, duration: 700, yoyo: true, repeat: -1 }); }
    else if (!on && o.glow) { this.tweens.killTweensOf(o.glow); o.glow.destroy(); o.glow = null; }
  }
  /** 북: 둥! + 음표 + 가까운 친구들이 들썩 */
  drum(o) {
    this.bounce(o); this.pop(o.x + rnd(-10, 10), o.y - o.displayHeight - 6, '둥!', 20, '#ffe066'); this.pop(o.x + rnd(-40, 40), o.y - o.displayHeight - 24, '♪', 18, '#ffe066');
    try { sfx('slam'); } catch { /* */ }
    for (const q of this.pets) if ((q.state === 'idle' || q.state === 'walk') && Math.hypot(q.c.x - o.x, q.c.y - o.y) < 300) this.hop(q, 1);
  }
  /** 종: 댕~ + 퍼지는 고리 + 자던 친구가 깸 */
  bell(o) {
    this.wobble(o, 14); this.pop(o.x, o.y - o.displayHeight - 8, '댕~', 22, '#ffe9a0');
    const e = this.add.circle(o.x, o.y - o.displayHeight * 0.5, 24).setStrokeStyle(3, 0xffe9a0, 0.9).setDepth(1400);
    this.tweens.add({ targets: e, scale: 9, alpha: 0, duration: 900, onComplete: () => e.destroy() });
    try { sfx('clang'); } catch { /* */ }
    for (const q of this.pets) {
      if (q.state === 'nap') { this.setState(q, 'idle', 1.5); this.bubble(q, '!', '#ffd84d', 22); this.hop(q, 1); }
      else if (q.state === 'act' && q.act?.nap) q.act.t = Math.max(q.act.t, (q.act.dur ?? 0) - 0.2);
      else if (q.state === 'idle') q.face = o.x < q.c.x ? -1 : 1;
    }
  }
  /** 종을 톡 치면: 모두 하던 일을 멈추고 종 둘레로 달려와 모임 → 다 모이면 함께 폴짝 → 잠깐 머물다 흩어짐 */
  gather(o) {
    if (!this.pets.length || this.time.now < (o.gatherCd ?? 0)) return;
    const GO = 2.4, STAY = 4, now = this.time.now;   // 달려오는 시간(초) · 모여서 머무는 시간(초)
    o.gatherCd = now + 1500;
    const slots = G.gatherSlots(this.pets.length, o.x, o.y, GROUND);
    const order = [...this.pets].sort((a, b) => Math.hypot(a.c.x - o.x, a.c.y - o.y) - Math.hypot(b.c.x - o.x, b.c.y - o.y));
    for (const q of order) {
      // 높은 데·물속·다리 위에 있으면 서둘러 내려온 다음 달려옴(순간 이동 없이)
      const A = q.state === 'act' ? q.act : null, high = !!A && (A.air || A.kind === 'cross');
      const from = high ? (A.kind === 'cross' ? [q.c.x, A.from[1]] : A.from) : [q.c.x, q.c.y];
      let bi = 0, bd = Infinity;
      slots.forEach((s, i) => { const d = Math.hypot(s[0] - from[0], s[1] - from[1]); if (d < bd) { bd = d; bi = i; } });
      const [tx, ty] = slots.splice(bi, 1)[0];
      q.rallyTo = { tx, ty, o, by: now + GO * 1000, end: now + (GO + STAY) * 1000 };
      q.other = null; q.meetCd = GO + STAY + 2;
      if (high) { A.fast = 3; A.leave = true; if (A.kind === 'cross') { A.pause = false; A.hold = 0; this.play(q, ['move'], { loop: true, ts: 1.5 }); } }
      else {
        if (A) this.endAct(q, true); else if (q.plan) { q.plan.o?.users?.delete(q); q.plan = null; }
        this.startRally(q);
      }
      this.time.delayedCall(rnd(0, 260), () => { if (q.rallyTo?.o === o) this.bubble(q, '!', '#ffd84d', 22); });
    }
    this.pop(o.x, o.y - o.displayHeight - 34, '모여라~', 26, '#fff3c4', 1100);
    this.time.delayedCall(GO * 1000 + 350, () => {
      if (!o.active) return;
      const here = this.pets.filter((q) => q.rallied === o && q.state === 'idle');
      if (here.length < 2) return;
      here.forEach((q, i) => { this.hop(q, 2); if (i % 2 === 0) this.bubble(q, ['♪', '♥', '🎵'][i % 3], '#ffe066'); });
      this.pop(o.x, o.y - o.displayHeight - 34, '다 모였다!', 28, '#ffe066', 1200);
      this.puff(o.x, o.y - o.displayHeight * 0.6, 8, [0xffe9a0, 0xffffff, 0xffc6dc], 110);
    });
  }
  /** 모일 자리로 출발: 제때 닿도록 먼 동물일수록 빨리 달림 */
  startRally(p) {
    const R = p.rallyTo, left = Math.max(0.7, (R.by - this.time.now) / 1000), d = Math.hypot(R.tx - p.c.x, R.ty - p.c.y);
    this.setState(p, 'rally', left + 1.5, { tx: R.tx, ty: R.ty, rsp: Math.max(110, d / left) });
  }
  /** 모이는 자리에 닿음: 종 쪽을 보고 기다림 */
  rallied(p) {
    const R = p.rallyTo; p.rallyTo = null;
    if (!R) return this.setState(p, 'idle', rnd(1, 2));
    if (R.o?.active) p.face = R.o.x < p.c.x ? -1 : 1;
    p.rallied = R.o;
    this.setState(p, 'idle', Math.max(1.2, (R.end - this.time.now) / 1000) + rnd(0, 1.6));
    this.hop(p, 1);
  }
  /** 복숭아가 톡 떨어짐 */
  /** 소품에 가장 가까운 한가한 동물 n마리를 불러 그 소품에서 놀게 함 */
  callPets(o, n = 1) {
    try { sfx('click'); } catch { /* */ }
    const free = this.pets.filter((q) => q.state === 'idle' || q.state === 'walk').sort((a, b) => Math.hypot(a.c.x - o.x, a.c.y - o.y) - Math.hypot(b.c.x - o.x, b.c.y - o.y));
    let k = 0;
    for (const q of free) { if (k >= n) break; if (this.tryPropAct(q, o)) { this.bubble(q, '!', '#ffd84d', 22); k++; } }
  }
  /** 공을 차면 가까운 동물이 쫓아가서 또 참 */
  chaseBall(o) { this.time.delayedCall(750, () => { if (o.active) this.callPets(o, 1); }); }
  /** 소품이 통 튀어 오름 */
  hopProp(o, h) { const y = o.y; this.tweens.add({ targets: o, y: y - h, duration: 220, yoyo: true, ease: 'Quad.out', onComplete: () => o.setY(y) }); }
  /** 소품 위에서 열매(🌰 등)가 톡 떨어져 굴러감 */
  drop(o, emoji) {
    const x = o.x + rnd(-o.displayWidth * 0.3, o.displayWidth * 0.3), y1 = Math.min(GROUND.y1, Math.max(GROUND.y0, o.y + rnd(0, 14)));
    const f = this.add.text(x, o.y - o.displayHeight * 0.65, emoji, style(18)).setOrigin(0.5).setDepth(PET_Z + y1 - 1);
    this.tweens.add({ targets: f, y: y1, duration: 520, ease: 'Bounce.out', onComplete: () => this.tweens.add({ targets: f, x: f.x + rnd(-40, 40), alpha: 0, delay: 1200, duration: 600, onComplete: () => f.destroy() }) });
  }
  /** 숨어 있던 작은 친구(🐞·🐿️·🦀·🐭)가 고개를 내밀거나 옆으로 쪼르르 */
  critter(o, emoji, hy = 0.5, peek = false) {
    const x = o.x + rnd(-o.displayWidth * 0.2, o.displayWidth * 0.2), y = o.y - o.displayHeight * hy;
    const c = this.add.text(x, y + (peek ? 14 : 0), emoji, style(22)).setOrigin(0.5, 1).setDepth(PET_Z + o.y + 1).setAlpha(0);
    if (peek) this.tweens.add({ targets: c, y, alpha: 1, duration: 220, yoyo: true, hold: 900, onComplete: () => c.destroy() });
    else { const dir = Math.random() < 0.5 ? -1 : 1; c.setAlpha(1).setScale(0.3); this.tweens.add({ targets: c, scale: 1, duration: 180 }); this.tweens.add({ targets: c, x: x + dir * rnd(140, 220), y: Math.min(GROUND.y1, o.y + 10), duration: 1400, ease: 'Sine.inOut', delay: 300, onComplete: () => this.tweens.add({ targets: c, alpha: 0, duration: 300, onComplete: () => c.destroy() }) }); }
    this.pop(o.x, o.y - o.displayHeight - 6, '!', 18, '#ffd84d');
  }
  /** 공이 통통 굴러감(땅 안에서), 자리 저장 */
  roll(o, dir = 1) {
    if (this.tweens.isTweening(o)) return;
    const tx = Phaser.Math.Clamp(o.x + dir * rnd(70, 140), GROUND.x0, GROUND.x1), ty = Phaser.Math.Clamp(o.y + rnd(-20, 20), GROUND.y0, GROUND.y1), s = o.baseScale;
    this.tweens.add({ targets: o, x: tx, y: ty, angle: o.angle + dir * 360, duration: 700, ease: 'Cubic.out', onUpdate: () => o.setDepth(zOf(o.propId, o.y)), onComplete: () => { o.setAngle(0); G.moveProp(this.save, o.propIndex, o.x, o.y); this.persist(); } });
    this.tweens.add({ targets: o, scaleY: s * 0.85, duration: 90, yoyo: true, repeat: 2, onComplete: () => o.setScale(s) });
    try { sfx('click'); } catch { /* */ }
  }
  peach(o, p = null, fruit = '🍑') {
    const x = o.x + rnd(-o.displayWidth * 0.25, o.displayWidth * 0.25), y0 = o.y - o.displayHeight * 0.6, y1 = Math.min(GROUND.y1, o.y + rnd(4, 16));
    const f = this.add.text(x, y0, fruit, style(20)).setOrigin(0.5).setDepth(PET_Z + y1 - 1);
    this.tweens.add({ targets: f, y: y1, duration: 520, ease: 'Bounce.out', onComplete: () => this.tweens.add({ targets: f, alpha: 0, delay: p ? 900 : 2200, duration: 400, onComplete: () => f.destroy() }) });
  }

  /** 소품을 톡 누르면: 그 소품이 반응하고, 가까운 한가한 동물이 와서 어울림 */
  tapProp(o) {
    const H = o.displayHeight, W = o.displayWidth;
    this.bounce(o);
    switch (o.propId) {
      case 'peach': this.wobble(o, 3); this.puff(o.x, o.y - H * 0.7, 8, [0xffb6cf, 0xffd6e6, 0xffffff], 90); if (Math.random() < 0.5) this.peach(o); break;
      case 'pond': this.ripple(o.x + rnd(-W * 0.2, W * 0.2), o.y - H * 0.47, o); break;
      case 'fountain': this.splash(o.x, o.y - H * 0.7, o); break;
      case 'lantern': this.lamp(o, !o.glow); break;
      case 'flowers': this.puff(o.x, o.y - H * 0.5, 6, [0xff9ec4, 0xffe066, 0xffffff]); this.butterfly(o.x, o.y - H * 0.7); break;
      case 'drum': this.drum(o); break;
      case 'bell': this.bell(o); try { sfx('click'); } catch { /* */ } this.gather(o); return;   // 종은 모두 불러 모음
      case 'nest': this.pop(o.x, o.y - H - 4, '♥', 18, '#ff8fb0'); break;
      case 'feed': this.puff(o.x, o.y - H * 0.8, 5, [0xf2d16b, 0xe6b84a]); break;
      // 2026-12-06 사용자 "오브젝트마다 기믹이 있어야 해": 새 소품도 누르면 저마다 다르게 반응
      case 'pine': this.wobble(o, 3); this.puff(o.x, o.y - H * 0.75, 6, [0x6f9a4a, 0x557a38], 80); this.drop(o, '🌰'); break;
      case 'rock': this.wobble(o, 1); this.critter(o, '🐞', 0.85); break;
      case 'bench': this.pop(o.x, o.y - H - 6, '쉬어 가요~', 18, '#ffe9a0', 600); this.callPets(o, 2); return;
      case 'swing': this.wobble(o, 2); this.pop(o.x, o.y - H - 6, '삐걱~ 타 볼 사람?', 16, '#fff', 500); this.callPets(o, 1); return;
      case 'mushroom': { const sc = o.baseScale; this.tweens.add({ targets: o, scale: sc * 1.25, duration: 160, yoyo: true, ease: 'Back.out', onComplete: () => o.setScale(sc) }); this.pop(o.x, o.y - H - 8, '뿅!', 20, '#ff9ec4'); this.puff(o.x, o.y - H * 0.8, 8, [0xfff3c4, 0xffffff, 0xffd6e6], 60); break; }
      case 'bamboo': this.wobble(o, 5); this.pop(o.x, o.y - H - 6, '솨아~', 16, '#cfefb0'); this.puff(o.x, o.y - H * 0.7, 8, [0x8fc46a, 0xbfe39a], 100); break;
      case 'stump': this.critter(o, '🐿️', 0.9, true); break;
      case 'hay': this.puff(o.x, o.y - H * 0.6, 8, [0xf2d16b, 0xe6b84a, 0xd9a23a], 70); this.critter(o, '🐭', 0.2); break;
      case 'palm': this.wobble(o, 3); this.puff(o.x, o.y - H * 0.75, 6, [0x7fc46a, 0x5fa64a, 0xbfe39a], 80); this.peach(o, null, '🥥'); break;
      case 'parasol': { const sc = o.baseScale; this.tweens.add({ targets: o, scaleX: sc * 0.2, duration: 160, yoyo: true, ease: 'Sine.inOut', onComplete: () => o.setScale(sc) }); this.pop(o.x, o.y - H - 6, '☀️ 그늘!', 18, '#ffe066'); this.callPets(o, 1); return; }
      case 'sandcastle': this.wobble(o, 2); this.critter(o, '🦀', 0.15); break;
      case 'beachball': this.hopProp(o, 70); this.roll(o, Math.random() < 0.5 ? -1 : 1); break;
      case 'surfboard': this.wobble(o, 8); this.pop(o.x, o.y - H - 6, '🌊', 26); this.splash(o.x, o.y - 6, o); break;
      case 'sunbed': this.pop(o.x, o.y - H - 10, '😎', 26); this.callPets(o, 1); return;
      case 'shell': { const sc = o.baseScale; this.tweens.add({ targets: o, scaleY: sc * 0.7, duration: 140, yoyo: true, onComplete: () => o.setScale(sc) }); this.pop(o.x, o.y - H - 6, Math.random() < 0.3 ? '⚪ 진주!' : '🫧', 20, '#ffffff', 500); break; }
      case 'float': this.hopProp(o, 26); for (let i = 0; i < 4; i++) this.time.delayedCall(i * 120, () => this.pop(o.x + rnd(-20, 20), o.y - H * 0.5, '🫧', 14)); break;
      case 'dogbed': { const sc = o.baseScale; this.tweens.add({ targets: o, scaleY: sc * 0.75, scaleX: sc * 1.1, duration: 120, yoyo: true, onComplete: () => o.setScale(sc) }); this.pop(o.x, o.y - H - 4, '💤 폭신', 18, '#cfe6ff'); this.callPets(o, 1); return; }
      case 'sofa': this.bounce(o); this.pop(o.x, o.y - H - 4, '폭신폭신', 16, '#ffd6e6'); for (const q of this.pets) if ((q.state === 'idle' || q.state === 'walk') && Math.hypot(q.c.x - o.x, q.c.y - o.y) < 260) this.hop(q, 2); this.callPets(o, 2); return;
      case 'ball': this.hopProp(o, 40); this.roll(o, Math.random() < 0.5 ? -1 : 1); this.chaseBall(o); return;
      case 'bowl': this.puff(o.x, o.y - H, 6, [0x8a5a2a, 0xb07a3a]); this.pop(o.x, o.y - H - 8, '밥이다!', 20, '#ffe066', 600); this.callPets(o, 3); return;
      case 'bone': this.wobble(o, 10); this.pop(o.x, o.y - H - 6, '🦴?', 18); this.callPets(o, 1); return;
      case 'tower': this.wobble(o, 3); this.pop(o.x - o.displayWidth * 0.05, o.y - H - 6, '🧶', 22); this.callPets(o, 2); return;
      case 'tunnel': this.pop(o.x, o.y - H - 4, '부스럭?', 16, '#fff'); this.callPets(o, 1); return;
      case 'plant': this.wobble(o, 4); this.butterfly(o.x, o.y - H * 0.8); break;
      // 도서관(2026-12-06)
      case 'bookshelf': this.wobble(o, 1); this.drop(o, ['📕', '📗', '📘', '📙'][Math.floor(Math.random() * 4)]); this.pop(o.x, o.y - H - 6, '툭!', 18, '#fff'); this.callPets(o, 1); return;
      case 'armchair': this.tweens.add({ targets: o, angle: { from: -4, to: 4 }, duration: 380, yoyo: true, repeat: 2, ease: 'Sine.inOut', onComplete: () => o.setAngle(0) }); this.pop(o.x, o.y - H - 6, '흔들~', 16, '#ffe9a0'); this.callPets(o, 1); return;
      case 'beanbag': case 'cushions': { const sc = o.baseScale; this.tweens.add({ targets: o, scaleY: sc * 0.78, scaleX: sc * 1.1, duration: 130, yoyo: true, onComplete: () => o.setScale(sc) }); this.puff(o.x, o.y - H * 0.6, 6, [0xffffff, 0xffe6f0, 0xfff3c4], 60); this.pop(o.x, o.y - H - 4, '푹신~', 18, '#ffd6e6'); this.callPets(o, 1); return; }
      case 'rug': this.puff(o.x, o.y - H * 0.5, 6, [0xffe9a0, 0xffffff], 90); this.pop(o.x, o.y - H - 4, '✨ 뒹굴뒹굴', 16, '#ffe9a0'); this.callPets(o, 2); return;
      case 'lamp': this.lamp(o, !o.glow); this.pop(o.x, o.y - H - 6, o.glow ? '딸깍 💡' : '딸깍', 16, '#ffe9a0'); this.callPets(o, 1); return;
      case 'books': for (let i = 0; i < 3; i++) this.time.delayedCall(i * 140, () => this.pop(o.x + rnd(-20, 20), o.y - H - 4, '📄', 14)); this.pop(o.x, o.y - H - 20, '팔랑팔랑', 15, '#fff'); this.callPets(o, 1); return;
      case 'desk': this.pop(o.x, o.y - H - 8, '📖 펼쳤다!', 18, '#fff'); this.callPets(o, 1); return;
      default: break;
    }
    try { sfx('click'); } catch { /* */ }
    const free = this.pets.filter((q) => q.state === 'idle' || q.state === 'walk').sort((a, b) => Math.hypot(a.c.x - o.x, a.c.y - o.y) - Math.hypot(b.c.x - o.x, b.c.y - o.y));
    for (const q of free.slice(0, 3)) if (this.tryPropAct(q, o)) { this.bubble(q, '!', '#ffd84d', 22); break; }
  }

  // ---------- 도감에서 데려오기 ----------
  openPicker(page = 0) {
    this.closePicker();
    const have = new Set(this.cache.json.get('dotmIndex')?.species ?? []);
    const hasArt = (id, stage) => have.has(stage === 'spirit' ? id + '_spirit' : id);
    const list = G.gardenChoices(this.save, this.D, hasArt);
    const objs = (this.pk = []);
    const add = (o) => { objs.push(o); return o; };
    this.arrows?.forEach((o) => o.destroy()); this.arrows = [];
    add(this.add.rectangle(640, 360, 1280, 720, 0x000000, 0.6).setDepth(3000).setInteractive());
    add(this.add.rectangle(640, 380, 1180, 590, 0x2a1f2e, 0.97).setStrokeStyle(3, 0xffb6cf).setDepth(3001));
    const slots = G.gardenSlots(this.save, this.D);
    add(this.add.text(640, 110, `🐾 도감에서 데려오기 · ${this.g.animals.length} / ${slots}마리`, style(24, '#ffe3ef', { stroke: '#000', strokeThickness: 4 })).setOrigin(0.5).setDepth(3002));
    add(this.add.text(640, 142, '누르면 동산에 데려오고, 다시 누르면 돌려보내요', style(14, '#d8c8d8')).setOrigin(0.5).setDepth(3002));
    if (!list.length) add(this.add.text(640, 360, '아직 만난 동물이 없어요. 연전에서 동물을 만나 봐요!', style(18, '#fff')).setOrigin(0.5).setDepth(3002));
    const PER = 24, pages = Math.max(1, Math.ceil(list.length / PER));
    page = Math.max(0, Math.min(pages - 1, page));
    list.slice(page * PER, page * PER + PER).forEach((ch, i) => {
      const x = 130 + (i % 8) * 146, y = 230 + Math.floor(i / 8) * 150;
      const inG = this.g.animals.filter((a) => a.id === ch.id && a.stage === ch.stage);
      const card = add(this.add.rectangle(x, y + 10, 134, 138, inG.length ? 0x3d5a2e : 0x3a2f40, 1).setStrokeStyle(2, inG.length ? 0x9cff6b : 0x7a6a80).setDepth(3002).setInteractive({ useHandCursor: true }));
      const img = speciesImage(this, ch.id, ch.stage === 'spirit' ? 'spirit' : ch.stage, x, y - 6, 84);
      if (img) add(img.setDepth(3003)); else add(this.add.text(x, y - 6, ch.kind === 'chimera' ? '🧬' : '🐾', style(40)).setOrigin(0.5).setDepth(3003));
      add(this.add.text(x, y + 62, ch.name, style(13, '#ffffff', { stroke: '#000', strokeThickness: 3, align: 'center', wordWrap: { width: 128 } })).setOrigin(0.5).setDepth(3003));
      if (inG.length) add(this.add.text(x + 56, y - 50, '✔', style(20, '#9cff6b', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5).setDepth(3003));
      card.on('pointerdown', () => this.pick(ch, page));
    });
    if (pages > 1) {
      add(button(this, 470, 640, 120, 40, '◀ 앞', () => this.openPicker(page - 1), { size: 16, depth: 3003 }));
      add(this.add.text(640, 640, `${page + 1} / ${pages}`, style(16, '#fff')).setOrigin(0.5).setDepth(3003));
      add(button(this, 810, 640, 120, 40, '뒤 ▶', () => this.openPicker(page + 1), { size: 16, depth: 3003 }));
    }
    add(helpButton(this, 160, 115, 'garden', {depth:3003}));
    add(button(this, 1150, 110, 110, 40, '닫기', () => this.closePicker(), { size: 16, depth: 3003 }));
    objs.forEach((o) => this.fix(o));
  }
  closePicker() { const had = !!this.pk; (this.pk ?? []).forEach((o) => o.destroy()); this.pk = null; if (had) this.drawArrows(); }

  pick(ch, page) {
    const inG = this.g.animals.find((a) => a.id === ch.id && a.stage === ch.stage);
    if (inG) {
      G.removeGardenAnimal(this.save, inG.key);
      const i = this.pets.findIndex((p) => p.a.key === inG.key);
      if (i >= 0) { const p = this.pets[i]; p.rallyTo = null; this.endAct(p, true); this.tweens.add({ targets: p.c, alpha: 0, duration: 300, onComplete: () => p.c.destroy() }); this.pets.splice(i, 1); }
      this.persist(); this.drawUi(); this.openPicker(page); return;
    }
    const r = G.addGardenAnimal(this.save, this.D, ch);
    if (!r.ok) { this.toast(`동산이 꽉 찼어요. ⭐ 별을 더 모으면 칸이 늘어요`); return; }
    this.persist(); this.drawUi(); this.closePicker();
    const sx = this.viewX, go = () => { const p = this.spawn(r.animal, { x: sx + rnd(500, 780), y: rnd(470, 560) }); if (p) { this.hop(p, 3); this.bubble(p, '🌸 왔어요!', '#ffe3ef', 18); try { sfx('summon'); } catch { /* */ } } };
    queueMotionSheets(this, [ch.id]);
    if (this.load.list.size || this.load.inflight?.size) { this.load.once('complete', go); this.load.start(); } else go();
  }

  toast(msg) {
    const t = this.fix(this.add.text(640, 680, msg, style(18, '#ffffff', { stroke: '#000', strokeThickness: 4 })).setOrigin(0.5).setDepth(4000));
    this.tweens.add({ targets: t, alpha: 0, delay: 1600, duration: 500, onComplete: () => t.destroy() });
  }

  // ---------- 소품 꾸미기 ----------
  makeProp(p, i) {
    const key = G.PROP_ART[p.id];
    if (!this.textures.exists(key)) return null;
    const o = this.add.image(p.x, p.y, key).setOrigin(0.5, 1).setDepth(zOf(p.id, p.y));
    const sc = this.propScale(p.id, o);
    o.setScale(sc);
    o.propIndex = i; o.propId = p.id; o.users = new Set(); o.baseScale = sc; o.aerial = isAir(p.y); o.setInteractive({ draggable: true, useHandCursor: true });
    this.input.setDraggable(o, this.decor);
    // 톡 = 소품 반응, 길게 누르기(0.5초) = 바로 꾸미기로 넘어가 그 소품을 고름(2026-12-06 사용자 "길게 누르면 바로 편집창으로")
    o.on('pointerdown', () => {
      if (this.decor) { this.selectProp(o); return; }
      o.press = this.time.delayedCall(500, () => { o.press = null; o.longed = true; this.toggleDecor(); this.selectProp(o); this.wobble(o, 3); this.pop(o.x, o.y - o.displayHeight - 8, '✏️ 꾸미기', 18, '#ffe9a0'); try { sfx('click'); } catch { /* */ } });
    });
    o.on('pointerup', () => { if (o.longed) { o.longed = false; return; } if (o.press) { o.press.remove(); o.press = null; if (!this.decor) this.tapProp(o); } });
    o.on('pointerout', () => { if (o.press) { o.press.remove(); o.press = null; } });
    this.propObjs.push(o);
    return o;
  }
  /** 소품 배율: 옛 소품은 정해 둔 배율, 새 소품은 보일 높이(NEW_H)에 맞춤 */
  propScale(id, img = null) {
    if (PROP_SCALE[id]) return PROP_SCALE[id];
    const h = img?.height ?? this.textures.get(G.PROP_ART[id])?.getSourceImage?.()?.height ?? 100;
    return (NEW_H[id] ?? 120) / Math.max(1, h);
  }
  refreshProps() { this.propObjs.forEach((o) => { this.kickOff(o); o.glow?.destroy(); o.destroy(); }); this.propObjs = []; this.g.props.forEach((p, i) => this.makeProp(p, i)); }
  selectProp(o) {
    this.selX?.destroy();
    this.selX = button(this, o.x + o.displayWidth / 2 - 10, o.y - o.displayHeight + 10, 44, 36, '✖', () => { G.removeProp(this.save, o.propIndex); this.persist(); this.selX?.destroy(); this.selX = null; this.refreshProps(); }, { size: 16, depth: 2500, fill: 0x8a2a2a });
  }
  /** 꾸미기 상자(2026-12-06 꾸미기 도구 늘림): 테마별 탭 + 넘기기. 아직 안 산 테마 소품은 🔒 */
  drawPalette() {
    this.palette?.forEach((o) => o.destroy());
    const objs = (this.palette = []);
    const add = (o) => { objs.push(this.fix(o)); return o; };
    const tabId = (this.palTab ??= this.g.theme), pg = (this.palPage ??= 0);
    add(this.add.rectangle(640, 668, 1280, 104, 0x1a1420, 0.78).setDepth(2000));
    G.THEMES.forEach((th, i) => add(tab(this, 70, 630 + i * 25, 124, 23, G.THEME_NAME[th], th === tabId, () => { this.palTab = th; this.palPage = 0; this.drawPalette(); }, { size: 13, depth: 2002 })));
    const ids = G.GARDEN_PROPS.filter((id) => G.propTheme(id) === tabId), PER = 10, pages = Math.ceil(ids.length / PER), owned = this.g.owned.themes.includes(tabId);
    const page = Math.min(pg, pages - 1);
    ids.slice(page * PER, page * PER + PER).forEach((id, i) => {
      const x = 196 + i * 96, key = G.PROP_ART[id];
      const bg = add(this.add.rectangle(x, 668, 90, 90, 0x3a2f40, 1).setStrokeStyle(2, owned ? 0xffb6cf : 0x6a5a70).setDepth(2001).setInteractive({ useHandCursor: true }));
      if (this.textures.exists(key)) { const im = add(this.add.image(x, 658, key).setDepth(2002)); im.setScale(Math.min(56 / im.height, 80 / im.width)); if (!owned) im.setAlpha(0.45); }
      add(this.add.text(x, 704, G.PROP_NAME[id], style(12, '#fff', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5).setDepth(2002));
      if (!owned) add(this.add.text(x + 30, 636, '🔒', style(16)).setOrigin(0.5).setDepth(2003));
      bg.on('pointerdown', () => {
        if (!owned) { this.toast(`${G.THEME_NAME[tabId]} 테마를 🛒 상점에서 사면 놓을 수 있어요`); return; }
        const cam = this.viewX;
        const r = G.addProp(this.save, this.D, id, cam + rnd(380, 900), rnd(470, 560));
        if (!r.ok) { this.toast(r.reason === 'full' ? `소품은 ${G.gcfgGarden(this.D).maxProps}개까지 놓을 수 있어요` : '아직 놓을 수 없어요'); return; }
        this.persist();
        const o = this.makeProp(this.g.props[r.index], r.index);
        if (o) { const sc = o.baseScale; o.setScale(sc * 0.05); this.tweens.add({ targets: o, scale: sc, duration: 260, ease: 'Back.out' }); this.selectProp(o); }
        try { sfx('click'); } catch { /* */ }
      });
    });
    if (pages > 1) {
      add(button(this, 1180, 646, 64, 36, page > 0 ? '◀' : ' ', () => { if (page > 0) { this.palPage = page - 1; this.drawPalette(); } }, { size: 16, depth: 2002 }));
      add(button(this, 1250, 646, 50, 36, page < pages - 1 ? '▶' : ' ', () => { if (page < pages - 1) { this.palPage = page + 1; this.drawPalette(); } }, { size: 16, depth: 2002 }));
      add(this.add.text(1215, 690, `${page + 1} / ${pages}`, style(13, '#fff', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5).setDepth(2002));
    }
    add(this.add.text(1215, 708, `${this.g.props.length}/${G.gcfgGarden(this.D).maxProps}개`, style(11, '#ffd6e6', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5).setDepth(2002));
  }

  // ---------- 상점(2026-12-06 사용자 "잠금해제를 해야만 · 에센스로 구매 · 봄여름가을겨울 날씨 바꾸는 것도 구매 · 바닷가·애견카페 테마") ----------
  openShop() {
    this.closeShop(); this.closePicker();
    this.arrows?.forEach((o) => o.destroy()); this.arrows = [];
    const objs = (this.shop = []);
    const add = (o) => { objs.push(this.fix(o)); return o; };
    const cfg = G.gcfgGarden(this.D), ess = this.save.essence ?? 0;
    add(this.add.rectangle(640, 360, 1280, 720, 0x000000, 0.6).setDepth(3000).setInteractive());
    add(this.add.rectangle(640, 385, 1120, 560, 0x2a1f2e, 0.97).setStrokeStyle(3, 0xffd27a).setDepth(3001));
    add(this.add.text(640, 132, '🛒 무릉도원 상점', style(28, '#ffe9a0', { stroke: '#000', strokeThickness: 5 })).setOrigin(0.5).setDepth(3002));
    resourceText(this, add(this.add.text(640, 168, `가진 ✨ 에센스 ${ess}`, style(18, '#ffffff', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5).setDepth(3002)), 'essence', { height: 36 }).forEach(add);
    add(helpButton(this, 186, 136, 'garden', {depth:3003}));
    add(button(this, 1140, 132, 110, 40, '닫기', () => this.closeShop(), { size: 16, depth: 3003 }));
    const head = (y, t, sub) => { add(this.add.text(130, y, t, style(20, '#ffd6e6', { stroke: '#000', strokeThickness: 4 })).setOrigin(0, 0.5).setDepth(3002)); if (sub) add(this.add.text(130, y + 26, sub, style(13, '#cbbccb')).setOrigin(0, 0.5).setDepth(3002)); };
    const done = (r, what) => {
      if (!r.ok) { this.toast(r.reason === 'essence' ? `✨ 에센스가 ${r.cost - (this.save.essence ?? 0)} 모자라요 (연전에서 모아요)` : '살 수 없어요'); return; }
      if (r.bought || r.pages) { try { sfx('summon'); } catch { /* */ } this.toast(`${what} 열렸어요!`); }
      this.playMusic();
      this.persist(); this.setupWorld(); this.refreshProps(); this.palTab = null; this.palPage = 0; this.drawUi(); this.openShop();
    };
    // 땅 넓히기
    const cost = G.nextPageCost(this.save, this.D);
    head(196, `🗺️ 땅 넓히기 · 지금 ${this.g.pages} / ${cfg.maxPages}칸`, '옆으로 넘겨서 더 넓게 꾸며요');
    if (cost) add(button(this, 880, 206, 280, 50, `다음 땅 열기 ✨ ${cost}`, () => { const r = G.buyPage(this.save, this.D); done(r, '새 땅이'); if (r.ok) this.time.delayedCall(450, () => { this.closeShop(); this.goPage(this.g.pages - 1); }); }, { size: 18, depth: 3003, fill: ess >= cost ? 0x8a6a1a : undefined }));
    else add(this.add.text(880, 206, '🌸 땅이 다 열렸어요', style(18, '#9cff6b', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5).setDepth(3002));
    // 계절
    head(268, '🌦️ 계절', `봄은 처음부터 · 나머지는 ✨ ${cfg.seasonCost}씩`);
    G.SEASONS.forEach((se, i) => {
      const own = this.g.owned.seasons.includes(se), on = this.g.season === se;
      const label = `${G.SEASON_NAME[se]}\n${on ? '✔ 지금' : own ? '바꾸기' : `✨ ${cfg.seasonCost}`}`;
      add(button(this, 470 + i * 182, 282, 168, 58, label, () => done(G.useSeason(this.save, this.D, se), G.SEASON_NAME[se]), { size: 16, depth: 3003, variant: on ? 'primary' : undefined }));
    });
    // 테마
    // 노래 고르기(공짜): 자동 = 테마 곡
    head(346, '🎵 노래', '자동이면 테마에 맞는 곡');
    [null, ...Object.keys(G.MUSIC_NAME).filter((k) => BGM_TRACKS[k])].forEach((id, i) => {
      const on = (this.g.music ?? null) === id;
      add(button(this, 412 + i * 148, 360, 140, 46, id ? G.MUSIC_NAME[id] : '🎶 자동', () => { G.setGardenMusic(this.save, id); this.playMusic(); this.persist(); this.openShop(); }, { size: 13, depth: 3003, variant: on ? 'primary' : undefined }));
    });
    head(428, '🎨 테마', `테마를 사면 배경과 그 테마 소품 8개가 열려요 · ✨ ${cfg.themeCost}씩`);
    G.THEMES.forEach((th, i) => {
      const own = this.g.owned.themes.includes(th), on = this.g.theme === th;
      const key = G.THEME_BG[th], x = 400 + i * 214;
      if (this.textures.exists(key)) add(this.add.image(x, 540, key).setDisplaySize(196, 110).setDepth(3002).setAlpha(own ? 1 : 0.6));
      const label = `${G.THEME_NAME[th]} ${on ? '✔' : own ? '· 바꾸기' : `· ✨ ${cfg.themeCost}`}`;
      add(button(this, x, 624, 204, 44, label, () => done(G.useTheme(this.save, this.D, th), G.THEME_NAME[th]), { size: 15, depth: 3003, variant: on ? 'primary' : undefined }));
    });
  }
  closeShop() { const had = !!this.shop; (this.shop ?? []).forEach((o) => o.destroy()); this.shop = null; if (had) this.drawArrows(); }

  toggleDecor() {
    this.decor = !this.decor;
    this.selX?.destroy(); this.selX = null;
    this.propObjs.forEach((o) => this.input.setDraggable(o, this.decor));
    this.palette?.forEach((o) => o.destroy()); this.palette = null;
    this.drawUi();
  }

  // ---------- 사진 ----------
  photo() {
    const hide = [...this.ui, ...(this.palette ?? []), ...(this.arrows ?? []), this.selX].filter(Boolean);
    hide.forEach((o) => o.setVisible(false));
    this.time.delayedCall(60, () => {
      this.game.renderer.snapshot((img) => {
        hide.forEach((o) => o.setVisible?.(true));
        const fl = this.fix(this.add.rectangle(640, 360, 1280, 720, 0xffffff, 0.9).setDepth(5000));
        this.tweens.add({ targets: fl, alpha: 0, duration: 380, onComplete: () => fl.destroy() });
        try { sfx('click'); } catch { /* */ }
        try {
          const a = document.createElement('a');
          a.href = img.src; a.download = `무릉도원_${new Date().toISOString().slice(0, 10)}.png`;
          document.body.appendChild(a); a.click(); a.remove();
          this.toast('📸 찰칵! 사진을 저장했어요');
        } catch { this.toast('사진을 저장하지 못했어요'); }
      });
    });
  }

  update(time, delta) {
    const dt = Math.min(0.05, delta / 1000);
    for (const p of this.pets) if (p.c.active) this.brain(p, dt);
  }
}
