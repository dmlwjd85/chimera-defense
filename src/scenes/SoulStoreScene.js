import { android, selectedTheme, play } from '../logic/playThemes.js';
import { paintThemes, loadThemes, previewVictory } from './PlayThemes.js';
import { paintPacks, collectPacks, loadPacks } from './playPackUi.js';
import Phaser from 'phaser';
import { buildData } from '../logic/data.js';
import { writeSave } from '../logic/meta.js';
import { COVERS, FINALE, hasFinale, wallet, activeCover, training, storeAction, TRAIN_STEP, TRAIN_MAX } from '../logic/soulStore.js';
import { queueArt } from './lazyArt.js';
import { button, panel, style, title, tab } from './ui.js';
import { PAL, TXT } from './tokens.js';
import { showShop } from './shopUi.js';
import { resourceText } from './resourceUi.js';

const unit = { soul: '영혼석', seal: '신계 인장' };

export default class SoulStoreScene extends Phaser.Scene {
  constructor() { super('SoulStore'); }

  preload() { loadThemes(this); loadPacks(this); queueArt(this, [...COVERS, FINALE].map(p => p.art)); }

  create({ back = 'Title' } = {}) {
    this.save = this.registry.get('save');
    this.storage = this.registry.get('storage');
    this.D = buildData(this.registry.get('raw'));
    this.back = back;
    this.page = 'soul';
    this.bossFrame = selectedTheme(this.save)?.frame ?? 0;
    if (android) {
      // 받았다는 알림은 다음 결제를 시작하거나 상점을 나갈 때까지 남김(Play 상태가 이어서 몇 번 더 와도 안 지워지게)
      this.packNote = '';
      const onPlay = (now) => { const got = collectPacks(this); this.packNote = got || (now.packStatus === 'paying' ? '' : this.packNote); if (got || this.page === 'play' || this.page === 'pack') this.paint(got); };
      this.events.once('shutdown', play.watch(onPlay));
      this.packNote = collectPacks(this);
      this.paint(this.packNote);
    } else this.paint();
  }

  label(x, y, str, size, color = TXT.main) {
    return this.add.text(x, y, str, style(size, color)).setOrigin(0.5);
  }

  commit(action) {
    const error = storeAction(this.save, action, next => writeSave(this.storage, next), this.D);
    this.paint(error || (action.type === 'assist' ? '' : '첫 화면과 승리 화면에 적용했어요'), !!error);
  }

  paint(message = '', error = false) {
    this.children.getAll().slice().forEach(child => child.destroy());
    this.cameras.main.setBackgroundColor(PAL.s0);
    this.add.image(640, 360, 'bg-title-c').setDisplaySize(1280, 720).setAlpha(0.18);
    const save = this.save, money = wallet(save), active = activeCover(save);
    const bag = COVERS.filter(p => Object.hasOwn(save.soulStore?.owned ?? {}, p.id)).map(p => p.id);
    if (hasFinale(save)) bag.push(FINALE.id);
    const seal = this.page === 'seal', owned = this.page === 'owned';
    title(this, 225, 48, '통합 상점', 38);
    panel(this, 628, 18, 400, 58, { plain: true });
    resourceText(this, this.label(726, 47, '◆  영혼석  ' + money.soul, 21, TXT.info), 'soul');
    resourceText(this, this.label(923, 47, '✦  신계 인장  ' + money.seal, 21, TXT.gold), 'seal');
    button(this, 1140, 48, 164, 48, '← 돌아가기', () => this.scene.start(this.back), { size: 18 });
    const tabs = [['soul', '영혼석 상점'], ['seal', '신계 교환소'], ['owned', '보관함  ' + bag.length]];
    tabs.forEach(([id, name], i) => tab(this, 164 + i * 200, 119, 188, 48, name, id === this.page, () => {
      this.page = id;
      this.paint();
    }, { size: 19 }));
    button(this, 812, 119, 262, 48, '떠돌이 상점 · 금화 ' + (save.pouch ?? 0), () =>
      showShop(this, this.D, save, this.storage, () => this.paint()), { size: 17, variant: 'secondary' });
    button(this, 1086, 119, 262, 48, '무릉도원 · 에센스 ' + save.essence, () =>
      this.scene.start('Garden', { shop: true }), { size: 17, variant: 'jade' });

    if (android) {
      const shelf = (x, page, name) => button(this, x, 48, 142, 50, name, () => {
        this.page = page;
        this.paint();
        play.refresh();
      }, { size: 19, variant: this.page === page ? 'primary' : 'jade' });
      shelf(392, 'pack', '재화 충전');
      shelf(542, 'play', '보스 테마');
      if (this.page === 'pack') { paintPacks(this, this.packNote); return; }
      if (this.page === 'play') { paintThemes(this, message); return; }
    }
    const info = owned ? '첫 화면과 승리 화면을 자유롭게 바꿀 수 있어요. 전투 능력은 그대로예요.'
      : seal ? '하드코어를 깨면 신계 개방  ·  스테이지별 첫 승리 인장 10개  ·  다시 이기면 3개'
      : '첫 지급 40개  ·  업적마다 2개  ·  클리어할 때마다 노멀 2 / 하드 4 / 하드코어 6 / 신계 10개';
    this.label(640, 175, message || info, 18, error ? TXT.danger : message ? TXT.success : TXT.sub);
    if (owned) {
      const collection = [{ id: 'default', art: 'bg-title-c', name: '기본 화면' }, ...[FINALE, ...COVERS].filter(p => bag.includes(p.id))];
      collection.forEach((p, i) => {
        const x = 205 + i % 4 * 290, y = 277 + Math.floor(i / 4) * 176;
        const on = !selectedTheme(save) && (active?.id ?? 'default') === p.id;
        this.add.image(x, y - 18, p.art).setDisplaySize(240, 135);
        button(this, x, y + 51, 250, 43, (on ? '✓ ' : '') + p.name, () =>
          this.commit({ type: p.id === 'default' ? 'default' : 'equip', id: p.id }), { size: 18, variant: on ? 'jade' : 'secondary' }).setEnabled(!on);
      });
      if (!bag.length) this.label(700, 345, '13스테이지를 깨면 무료 테마 ‘용이 내린 비’가 열려요.', 21, TXT.sub);
    } else {
      COVERS.filter(p => p.currency === this.page).forEach((p, i) => {
        const x = 254 + i * 386;
        const on = active?.id === p.id, have = bag.includes(p.id);
        panel(this, x - 182, 202, 364, 339, { stroke: seal ? PAL.gold : PAL.info });
        this.add.image(x, 310, p.art).setDisplaySize(328, 184).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.preview(p));
        this.label(x, 427, p.name, 24, seal ? TXT.gold : TXT.title);
        this.label(x, 457, p.desc, 16, TXT.sub);
        button(this, x, 502, 300, 46, on ? '✓ 적용 중' : have ? '보유 중 · 바꾸기' : '미리보기  ·  ' + unit[p.currency] + ' ' + p.price,
          () => this.preview(p), { size: 18, variant: have ? 'jade' : 'secondary' });
      });
    }

    const t = training(save, this.D);
    panel(this, 72, 566, 1136, 120, { tone: 'dark', stroke: PAL.jade });
    this.label(210, 604, '수련의 가호  ' + t.level + '단계', 22, TXT.jade);
    const until = t.level === TRAIN_MAX ? '최고 단계' : '다음 단계까지 ' + (TRAIN_STEP - t.wins % TRAIN_STEP) + '승';
    this.label(210, 645, t.wins + '승  ·  ' + until, 16, TXT.sub);
    this.label(656, 605, '교전 20승마다 적 체력과 공격력 2% 감소 · 최대 40%', 18);
    this.label(656, 646, '일반 스테이지부터 신계까지 적용  ·  대결 및 도전 제외', 16, TXT.muted);
    button(this, 1080, 626, 198, 56, t.reduction ? '가호 켜짐  −' + t.reduction + '%' : t.level ? '가호 켜기' : '20승에 열림',
      () => this.commit({ type: 'assist' }), { size: 19, variant: t.reduction ? 'jade' : 'secondary' }).setEnabled(t.level > 0);
  }

  preview(p) {
    const have = !!this.save.soulStore?.owned?.[p.id];
    const balance = wallet(this.save)[p.currency], cost = have ? 0 : p.price;
    const enough = balance >= cost;
    this.children.getAll().slice().forEach(child => child.destroy());
    this.add.image(640, 360, p.art).setDisplaySize(1280, 720);
    coverSparks(this, p);
    button(this, 1082, 52, 280, 54, '승리 화면 미리보기', () => previewVictory(this, p), { depth: 6, size: 18 });
    this.add.image(591, 122, 'title-logo-c').setDisplaySize(304.5, 244);
    panel(this, 90, 540, 1100, 144, { alpha: 0.98 });
    this.label(398, 582, p.name + '  ·  첫 화면 미리보기', 24, TXT.title);
    const pay = unit[p.currency] + ' ' + balance + ' → ' + (balance - cost) + '  ·  구매 후 바로 적용';
    const price = this.label(398, 635, have ? '이미 보유하고 있어요' : enough ? pay : unit[p.currency] + ' ' + (cost - balance) + '개가 더 필요해요', 18, enough ? TXT.sub : TXT.warning);
    if (!have && !enough) resourceText(this, price, p.currency);
    button(this, 783, 615, 158, 58, '돌아가기', () => this.paint(), { depth: 6, size: 18 });
    button(this, 1010, 615, 250, 58, have ? '적용하기' : unit[p.currency] + ' ' + cost + '개로 구매',
      () => this.commit({ type: have ? 'equip' : 'buy', id: p.id }), { depth: 6, size: 18, variant: 'primary' }).setEnabled(enough);
  }
}

export function coverSparks(scene, cover) {
  if (!scene.textures.exists('fx-spark')) return;
  const snow = cover?.id === 'frost';
  scene.add.particles(0, 0, 'fx-spark', {
    x: { min: 0, max: 1280 }, y: snow ? -12 : 735, speedY: snow ? 68 : { min: -110, max: -40 },
    speedX: { min: -22, max: 18 }, lifespan: { min: 4000, max: 11000 }, frequency: 110,
    scale: { start: 0.28, end: 0 }, alpha: { start: 0.75, end: 0 }, tint: cover?.tint ?? [0xffb347, 0xffd36b, 0xff7a1a],
    blendMode: 'ADD'
  }).setDepth(3);
}
