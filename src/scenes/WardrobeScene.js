// 꾸미기 방(2026-12-24 "영물이랑 키메라 스킨 추가해줘. 접속 화면, 전투 준비 화면, 승리 화면, 등등 모은 재화를 쓸 수 있는 꾸미기 요소 많이 만들어줘").
// 왼쪽 = 움직이는 미리 보기와 사기·입히기, 오른쪽 = 고르는 칸. 산 것과 입은 것의 규칙은 logic/cosmetics.js, 그림은 showStage·skinSheets.
import Phaser from 'phaser';
import { phoneLayout } from '../logic/reading.js';
import { buildData } from '../logic/data.js';
import { writeSave } from '../logic/meta.js';
import { wallet, canBuy } from '../logic/soulStore.js';
import { SLOTS, CURRENCY, TIER_NAME, itemsOf, itemById, ownsItem, worn, cosmeticAction, standAnimal } from '../logic/cosmetics.js';
import { SPIRIT_SKINS } from '../logic/skins.js';
import { AIR, CHEER } from '../logic/showFx.js';
import { button, tab, panel, title, style, drawCard, speciesImage } from './ui.js';
import { PAL, TXT, TYPE, BORDER, RADIUS } from './tokens.js';
import { queueMotionSheets, dropMotionSheets, dotDataFor } from './rigs.js';
import { skinPortrait } from './skinSheets.js';
import { queueArt, dropArt } from './lazyArt.js';
import { coverSparks } from './SoulStoreScene.js';
import { resourceText } from './resourceUi.js';
import { Globe } from './globe.js';
import { airLayer, cheerLayer, placeStand, campMat, snapshot, standKey, matKey } from './showStage.js';
import { sfx } from './sfx.js';

const ANIMALS = [...new Set(SPIRIT_SKINS.map((s) => s.animal))];
const VIEW = { x: 56, y: 154, w: 420, h: 300 };           // 미리 보기 창
const GRID = { x: 524, y: 156, w: 170, h: 218, gx: 176, gy: 228 };
const PAGE = 8;
const MAT_AT = [[165, 290], [622, 290], [600, 584], [128, 584]];   // 정비 화면 진형 판과 거의 같은 자리(크게 보기)

export default class WardrobeScene extends Phaser.Scene {
  constructor() { super('Wardrobe'); }

  create({ back = 'Title', slot = 'spirit', animal = null } = {}) {
    this.save = this.registry.get('save');
    this.D = buildData(this.registry.get('raw'));
    this.back = back; this.slot = SLOTS.some((s) => s.id === slot) ? slot : 'spirit'; this.page = 0; this.big = null; this.sel = null; this.live = []; this.wait = null;
    this.animal = ANIMALS.includes(animal) ? animal : standAnimal(this.save, ANIMALS);
    this.phone = phoneLayout();
    this.chimeras = this.chimeraList(); this.chimeraAt = 0;
    this.events.once('shutdown', () => { this.clearLive(); dropMotionSheets(this); });
    this.input.keyboard?.on('keydown-ESC', () => { if (this.big) { this.big = null; this.show(); } });
    this.open(); this.show();
  }
  /** 갈래를 열 때: 지금 쓰는 것이 있는 쪽부터 */
  open() { const now = this.now(); this.sel = now?.id ?? undefined; this.page = now && this.slot !== 'spirit' ? Math.floor((1 + itemsOf(this.slot).indexOf(now)) / PAGE) : 0; }

  /** 미리 보기에 세울 키메라: 도감에서 찾은 것부터, 없으면 견본 */
  chimeraList() {
    const have = new Set(this.cache.json.get('dotmIndex')?.species ?? []), found = (this.save.codex?.recipes ?? []).filter((id) => have.has(id));
    return [...new Set([...found.slice(-12).reverse(), ...['auto_fox_snake', 'auto_bear_tiger', 'auto_eagle_rooster', 'auto_monkey_rabbit'].filter((id) => have.has(id))])];
  }

  // ---------- 그림 불러오기 ----------
  /** 이 쪽에 필요한 그림이 다 있으면 그리고, 없으면 불러온 뒤 그림 */
  show(message = '', error = false) {
    this.message = [message, error];
    if (this.sel === null) this.sel = this.now()?.id ?? undefined;   // undefined = '원래 모습' 칸
    const items = this.cards(), sheets = [], arts = [];
    if (this.slot === 'spirit') sheets.push(this.animal + '_spirit');
    else if (this.slot === 'chimera') sheets.push(this.chimeras[this.chimeraAt]);
    else if (this.slot === 'stand' || this.big) sheets.push(standAnimal(this.save) + '_spirit');
    if (this.slot === 'cover' || this.slot === 'camp') for (const i of [...items, this.picked()]) if (i?.art && !this.textures.exists('thumb-' + i.art)) arts.push(i.art);
    if (this.slot === 'air' || this.slot === 'stand' || this.slot === 'cheer') { const c = worn(this.save, 'cover'); if (c && !this.textures.exists('thumb-' + c.art)) arts.push(c.art); }
    if (this.big) for (const a of [this.big.item.art, worn(this.save, 'cover')?.art]) if (a && !this.textures.exists(a)) arts.push(a);
    const miss = sheets.filter((k) => k && !this.hasSheet(k));
    if (!miss.length && !arts.length) { this.paint(); return; }
    const stamp = this.wait = Symbol('load');
    if (!this.children.length) this.add.text(640, 360, '꾸미기 방을 여는 중…', style(TYPE.h2, TXT.sub)).setOrigin(0.5);
    if (miss.length && (this.slot === 'spirit' || this.slot === 'chimera')) { this.wipe(); dropMotionSheets(this); this.frame(); }   // 앞에 보던 동물 시트는 내림(그림 메모리)
    queueMotionSheets(this, sheets.filter(Boolean), false); queueArt(this, arts);
    this.load.once('complete', () => {
      if (this.wait !== stamp || !this.scene.isActive()) return;
      this.makeThumbs(arts); this.paint();
    });
    this.load.start();
  }
  hasSheet(k) { const d = this.cache.json.get('dotM-' + k); return !!d && this.textures.exists(d.sheet); }
  /** 큰 그림은 작은 그림으로 줄여 두고 바로 내림(한 장 1280×720을 열 장씩 쥐고 있지 않게) */
  makeThumbs(arts) {
    for (const a of arts) {
      if (!this.textures.exists(a) || this.textures.exists('thumb-' + a)) continue;
      const cv = document.createElement('canvas'); cv.width = 420; cv.height = 236;
      const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(this.textures.get(a).getSourceImage(), 0, 0, 420, 236);
      this.textures.addCanvas('thumb-' + a, cv);
    }
    if (!this.big) dropArt(this);
  }

  // ---------- 그리기 ----------
  clearLive() { this.live.forEach((o) => { try { o.destroy(); } catch { /* 이미 지워짐 */ } }); this.live = []; }
  wipe() { this.clearLive(); this.tweens.killAll(); this.children.getAll().slice().forEach((c) => c.destroy()); }
  txt(x, y, s, size, color = TXT.main, extra = {}) { return this.add.text(x, y, s, style(this.phone ? Math.max(20, size + 4) : size, color, extra)).setOrigin(0.5); }
  fit(t, w) { if (t.width > w) t.setScale(w / t.width); return t; }
  cards() { const list = [null, ...itemsOf(this.slot, this.slot === 'spirit' ? this.animal : null)]; return list.slice(this.page * PAGE, (this.page + 1) * PAGE); }
  now() { return worn(this.save, this.slot, this.animal); }
  picked() { return this.sel === undefined ? null : this.sel && itemById(this.sel); }

  frame() {
    this.cameras.main.setBackgroundColor(PAL.s0);
    if (this.textures.exists('bg-title')) this.add.image(640, 360, 'bg-title').setDisplaySize(1280, 720).setAlpha(0.22);
    title(this, 240, 46, '꾸미기 방', 36);
    panel(this, 366, 18, 700, 56, { plain: true });
    const w = wallet(this.save), res = [['essence', this.save.essence ?? 0, TXT.main], ['soul', w.soul, TXT.info], ['seal', w.seal, TXT.gold]];
    res.forEach(([k, n, c], i) => resourceText(this, this.txt(488 + i * 228, 46, `${CURRENCY[k].icon} ${CURRENCY[k].name} ${n}`, 20, c), k));
    button(this, 1160, 46, 164, 48, '← 돌아가기', () => this.scene.start(this.back), { size: 18 });
    SLOTS.forEach((s, i) => tab(this, 113 + i * 150.6, 106, 144, 46, s.name, s.id === this.slot, () => { if (s.id === this.slot) return; this.slot = s.id; this.open(); this.show(); }, { size: 16 }));
    panel(this, 40, 138, 452, 556);
    panel(this, 508, 138, 732, 556);
  }

  paint() {
    this.wait = null; this.wipe();
    if (this.big) { this.paintBig(); return; }
    this.frame(); this.paintGrid(); this.paintPreview();
  }

  /** 카드 한 장의 그림. 가운데 (x, y), 들어갈 칸 w×h */
  face(item, x, y, w, h) {
    const img = (key, k = 1) => { const im = this.add.image(x, y, key); return im.setScale(Math.min(w / im.width, h / im.height) * k); };
    if (this.slot === 'spirit' || this.slot === 'chimera') {
      const dot = this.dot(), fr = dot?.sets[Object.values(dot.stages)[0]?.set]?.idle?.frames?.[0]; if (!dot) return;
      const key = item && skinPortrait(this, dot, item.skin, fr), im = key ? this.add.image(x, y, key) : this.add.image(x, y, dot.sheet, fr);
      im.setScale(Math.min(w / im.width, h / im.height)); return;
    }
    if (this.slot === 'cover' || this.slot === 'camp') { const k = item ? 'thumb-' + item.art : this.slot === 'cover' ? 'bg-title-c' : 'bg-title'; if (this.textures.exists(k)) { const im = this.add.image(x, y, k), s = h / im.height, cw = w / s; im.setScale(s).setCrop((im.width - cw) / 2, 0, cw, im.height); } return; }
    if (this.slot === 'stand') { if (item) img(standKey(this, item.key)); else this.txt(x, y, '없음', 18, TXT.muted); return; }
    if (this.slot === 'air' || this.slot === 'cheer') { if (item) img(snapshot(this, `shot-${this.slot}-${item.key}`, (this.slot === 'air' ? AIR : CHEER)[item.key](this.slot === 'air' ? 3.2 : { fireworks: 2.75, petals: 1.6, ribbons: 1.6, coins: 1.5, lanterns: 5.2, frost: 1.3, starfall: 3, dragon: 3.3 }[item.key]), this.slot === 'air' ? (item.key === 'aurora' ? [160, 0, 700] : [330, 90, 560]) : item.key === 'dragon' ? [640, 0, 640] : item.key === 'fireworks' ? [780, 60, 420] : item.key === 'lanterns' ? [880, 160, 400] : [860, 60, 420])); else this.txt(x, y, this.slot === 'air' ? '불티' : '없음', 18, TXT.muted); return; }
    if (this.slot === 'globe') this.live.push(new Globe(this, x, y - 2, 46, this.registry.get('raw').globe, { depth: 2, skin: item?.key }));
  }
  dot() { return this.slot === 'spirit' ? dotDataFor(this, this.animal, 'spirit') : dotDataFor(this, this.chimeras[this.chimeraAt], 'adult'); }

  /** 값·상태 한 줄: [글자, 색] */
  tag(item) {
    if ((this.now()?.id ?? null) === (item?.id ?? null)) return ['✔ 쓰는 중', TXT.success];
    if (!item) return ['기본', TXT.sub];
    if (ownsItem(this.save, item)) return ['가지고 있어요', TXT.jade];
    if (item.gift) return ['🔒 13스테이지 완료', TXT.muted];
    if (item.need && !this.save.stages?.[item.need]?.cleared) return [`🔒 ${this.D.stageById[item.need]?.name ?? item.need} 완료`, TXT.muted];
    return [`${CURRENCY[item.currency].icon} ${CURRENCY[item.currency].name} ${item.price}`, item.currency === 'seal' ? TXT.gold : item.currency === 'soul' ? TXT.info : TXT.main];
  }

  paintGrid() {
    const spirit = this.slot === 'spirit', list = this.cards(), slot = SLOTS.find((s) => s.id === this.slot);
    let y0 = GRID.y, h = GRID.h;
    if (spirit) {   // 동물 열여섯
      const g = this.add.graphics();
      ANIMALS.forEach((id, i) => {
        const x = 524 + (i % 8) * 88, y = 154 + Math.floor(i / 8) * 88, on = id === this.animal, wear = worn(this.save, 'spirit', id);
        drawCard(g, x, y, 82, 82, { on: true, sel: on, rim: wear ? PAL.jade : null });
        speciesImage(this, id, 'spirit', x + 41, y + 34, 56);
        this.fit(this.add.text(x + 41, y + 70, `${wear ? '✔ ' : ''}${this.D.unitById[id]?.name ?? id}`, style(TYPE.caption, on ? TXT.accent : wear ? TXT.jade : TXT.sub)).setOrigin(0.5), 76);
        this.add.zone(x + 41, y + 41, 82, 82).setInteractive({ useHandCursor: true }).on('pointerdown', () => { if (id === this.animal) return; sfx('click'); this.animal = id; this.sel = null; this.show(); });
      });
      y0 = 344; h = 300;
    }
    const g = this.add.graphics();
    list.forEach((item, i) => {
      const x = GRID.x + (i % 4) * GRID.gx, y = y0 + Math.floor(i / 4) * GRID.gy, on = (item?.id ?? undefined) === this.sel, [t, c] = this.tag(item);
      drawCard(g, x, y, GRID.w, h, { sel: on, rim: item?.tier === 3 ? PAL.gold : item?.tier === 2 ? PAL.magic : null });
      this.face(item, x + GRID.w / 2, y + (h - 66) / 2 + 4, GRID.w - 22, h - 90);
      this.fit(this.txt(x + GRID.w / 2, y + h - 46, item?.name ?? slot.none, 17, item?.tier === 3 ? TXT.gold : TXT.title), GRID.w - 14);
      this.fit(this.txt(x + GRID.w / 2, y + h - 21, t, 15, c), GRID.w - 14);
      if (item?.tier) this.add.text(x + 10, y + 8, TIER_NAME[item.tier], style(TYPE.caption, item.tier === 3 ? TXT.gold : item.tier === 2 ? TXT.magic : TXT.sub));
      this.add.zone(x + GRID.w / 2, y + h / 2, GRID.w, h).setInteractive({ useHandCursor: true }).on('pointerdown', () => { sfx('click'); this.sel = item?.id ?? undefined; this.paint(); });
    });
    const all = 1 + itemsOf(this.slot, spirit ? this.animal : null).length, pages = Math.ceil(all / PAGE), go = (d) => { this.page += d; this.sel = null; this.show(); };
    if (pages > 1) {
      button(this, 740, 654, 130, 46, '◀ 이전', () => go(-1), { size: 17 }).setEnabled(this.page > 0);
      this.txt(874, 652, `${this.page + 1} / ${pages}`, 18, TXT.sub);
      button(this, 1008, 654, 130, 46, '다음 ▶', () => go(1), { size: 17 }).setEnabled(this.page < pages - 1);
    } else this.fit(this.txt(874, 664, slot.where, 16, TXT.sub), 700);
  }

  paintPreview() {
    const item = this.picked(), slot = SLOTS.find((s) => s.id === this.slot), { x, y, w, h } = VIEW, cx = x + w / 2;
    const g = this.add.graphics();
    g.fillGradientStyle(PAL.s0, PAL.s0, PAL.s3, PAL.s3, 1).fillRect(x, y, w, h);
    const shape = this.make.graphics({ add: false }); shape.fillStyle(0xffffff).fillRect(x, y, w, h); const mask = shape.createGeometryMask(); this.live.push(shape);
    const clip = (o) => { o?.box?.setMask(mask); if (o) this.live.push(o); return o; };
    if (this.slot === 'spirit' || this.slot === 'chimera') {
      const stand = worn(this.save, 'stand') ?? itemById('stand-stone');
      this.add.image(cx, y + h * 0.5, 'fx-glow').setVisible(this.textures.exists('fx-glow')).setDisplaySize(420, 300).setAlpha(0.35).setBlendMode('ADD');
      const unit = this.slot === 'spirit' ? { kind: 'base', speciesId: this.animal, stage: 'spirit', uid: -8, stats: {} } : { kind: 'chimera', speciesId: this.chimeras[this.chimeraAt], stage: 'adult', parts: [], uid: -8, stats: {} };
      const st = clip(placeStand(this, cx, y + h - 6, { stand, unit, skin: item?.skin ?? null, px: 2, depth: 1 }));
      ['서기', '걷기', '공격', '필살기'].forEach((n, i) => button(this, x + 53 + i * 105, 478, 98, 38, n, () => st?.play(['idle', 'move', 'attack', 'ult'][i], i < 2), { size: 15, variant: 'ghost' }));
    } else if (this.slot === 'globe') { const gl = new Globe(this, cx, y + h / 2 - 8, 112, this.registry.get('raw').globe, { depth: 1, speed: 3, skin: item?.key }); const f = (_, dt) => gl.update(dt / 1000); this.events.on('update', f); this.live.push({ destroy: () => { this.events.off('update', f); gl.destroy(); } }); }
    else if (this.slot === 'camp') {
      const k = item ? 'thumb-' + item.art : 'bg-title'; if (this.textures.exists(k)) this.add.image(cx, y + 118, k).setDisplaySize(420, 236);
      if (item) this.add.image(cx, y + h - 4, matKey(this, item.mat)).setOrigin(0.5, 1).setScale(1.16); else this.txt(cx, y + h - 34, '깔개 없이 땅 위에 서요', 16, TXT.sub);
    } else {
      shape.clear().fillStyle(0xffffff).fillRect(x, y + 32, w, w * 720 / 1280);   // 화면 흉내(16:9) 밖으로 연출이 새지 않게
      this.mock(clip, mask, x, y + 32, w / 1280, item);
    }
    g.lineStyle(BORDER.outline, PAL.rim, 0.6).strokeRoundedRect(x - 1, y - 1, w + 2, h + 2, RADIUS.sm);
    const at = this.slot === 'spirit' || this.slot === 'chimera' ? 522 : 492;
    this.fit(this.txt(cx, at, item ? `${item.tier ? TIER_NAME[item.tier] + ' · ' : ''}${item.name}` : slot.none, 23, item?.tier === 3 ? TXT.gold : TXT.title), 420);
    const [msg, bad] = this.message ?? ['', false];
    this.fit(this.txt(cx, at + 32, msg || item?.desc || slot.where, 16, bad ? TXT.danger : msg ? TXT.success : TXT.sub), 420);
    if (!(this.slot === 'spirit' || this.slot === 'chimera')) this.fit(this.txt(cx, at + 58, slot.where, 15, TXT.muted), 420);
    const wide = ['cover', 'air', 'stand', 'cheer', 'camp'].includes(this.slot) && item, own = !item || ownsItem(this.save, item), on = (this.now()?.id ?? undefined) === (item?.id ?? undefined), why = own ? null : item.gift ? '13스테이지를 깨면 열려요' : canBuy(this.save, item);
    const label = on ? '✔ 쓰는 중' : own ? (item ? '바꾸기' : slot.none + '으로') : why ? why : `${CURRENCY[item.currency].name} ${item.price}개로 사기`;
    if (!own && why === '재화가 부족해요') { const have = item.currency === 'essence' ? this.save.essence ?? 0 : wallet(this.save)[item.currency]; resourceText(this, this.txt(cx, 596, `${CURRENCY[item.currency].name} ${item.price - have}개가 더 필요해요`, 16, TXT.warning), item.currency, { height: 34 }); }
    button(this, wide ? cx - 74 : cx, 648, wide ? 272 : 420, 60, label, () => this.act(item, own), { size: 20, variant: own ? 'jade' : 'primary' }).setEnabled(!on && !why);
    if (wide) button(this, cx + 140, 648, 140, 60, '크게 보기', () => { this.big = { item, win: this.slot === 'cheer' }; this.show(); }, { size: 18 });
    if (this.slot === 'chimera' && this.chimeras.length > 1) button(this, cx, 594, 260, 40, '다른 키메라로 보기', () => { this.chimeraAt = (this.chimeraAt + 1) % this.chimeras.length; this.show(); }, { size: 16 });
  }

  act(item, own) {
    const err = cosmeticAction(this.save, item ? { type: own ? 'wear' : 'buy', id: item.id } : { type: 'off', slot: this.slot, animal: this.animal }, (next) => writeSave(this.registry.get('storage'), next));
    if (!err) sfx(own ? 'click' : 'done');
    this.big = null;
    this.show(err ?? (own ? '바꿨어요' : '샀어요! 바로 바꿔 두었어요'), !!err);
  }

  /** 첫 화면·승리 화면을 줄여서(또는 크게) 흉내 냄. item이 지금 고른 것, 나머지는 입은 것 */
  mock(clip, mask, x, y, k, item, { win = this.slot === 'cheer', full = false } = {}) {
    const pick = (s) => (this.slot === s ? item : worn(this.save, s)), cover = pick('cover'), at = (px, py) => [x + px * k, y + py * k];
    const key = cover ? (full && this.textures.exists(cover.art) ? cover.art : 'thumb-' + cover.art) : 'bg-title-c';
    if (this.textures.exists(key)) { const im = this.add.image(...at(640, 360), key).setDisplaySize(1280 * k, 720 * k); if (win) im.setTint(0xc8c8d4); }
    if (win) { const g = this.add.graphics(); g.fillStyle(0x090c1b, 0.5).fillRoundedRect(...at(236, 10), 808 * k, 690 * k, 36 * k); this.live.push(g); }
    const air = pick('air'), stand = pick('stand'), cheer = pick('cheer'), o = { x, y, scale: k, depth: 1 };
    if (air) clip(airLayer(this, air.key, o)); else if (full) coverSparks(this, cover);
    if (win && cheer) clip(cheerLayer(this, cheer.key, o));
    if (stand) { const [sx, sy] = at(win ? 120 : 500, 716), st = clip(placeStand(this, sx, sy, { stand, px: 2 * k, depth: 2, motion: win ? 'victory' : 'idle' })); void st; }
    if (win) { title(this, ...at(640, 90), '클리어!', Math.max(24, 56 * k)).setColor('#7CFC9A').setDepth(3); this.add.text(...at(640, 190), '★★★', style(Math.max(20, 56 * k), TXT.gold)).setOrigin(0.5).setDepth(3); }
    else if (this.textures.exists('title-logo-c')) this.add.image(...at(591, 122), 'title-logo-c').setDisplaySize(304.5 * k, 244 * k).setDepth(3);
  }

  paintBig() {
    const { item, win } = this.big, clip = (o) => { if (o) this.live.push(o); return o; }, own = ownsItem(this.save, item), why = own ? null : item.gift ? '13스테이지를 깨면 열려요' : canBuy(this.save, item);
    if (this.slot === 'camp') { this.add.image(640, 360, this.textures.exists(item.art) ? item.art : 'thumb-' + item.art).setDisplaySize(1280, 720); campMat(this, MAT_AT, item); }
    else this.mock(clip, null, 0, 0, 1, item, { win, full: true });
    panel(this, 640, 566, 616, 132, { depth: 5, alpha: 0.96 });
    this.fit(this.txt(948, 594, `${item.name}  ·  ${this.slot === 'camp' ? '덱 화면 배경과 진형 깔개' : win ? '승리 화면' : '첫 화면'}`, 19, TXT.title), 580).setDepth(6);
    const on = this.now()?.id === item.id, w = 184;
    button(this, 748, 648, w, 58, '돌아가기', () => { this.big = null; dropArt(this); this.show(); }, { depth: 6, size: 18 });
    if (this.slot !== 'camp' && this.slot !== 'cheer') button(this, 948, 648, w, 58, win ? '첫 화면 보기' : '승리 화면 보기', () => { this.big.win = !win; this.paint(); }, { depth: 6, size: 17 });
    button(this, 1148, 648, w, 58, on ? '✔ 쓰는 중' : own ? '바꾸기' : why ? (why.length > 12 ? '아직 잠겼어요' : why) : `${CURRENCY[item.currency].name} ${item.price}`, () => this.act(item, own), { depth: 6, size: 17, variant: own ? 'jade' : 'primary' }).setEnabled(!on && !why);
  }
}
