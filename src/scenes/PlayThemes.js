import { android, play, THEMES, applyTheme } from '../logic/playThemes.js';
import { writeSave } from '../logic/meta.js';
import { panel, button, title, style } from './ui.js';
import { PAL, TXT } from './tokens.js';
import { askGrownUp } from './playPackUi.js';

const art = 'play-boss-covers';
export function loadThemes(scene) {
  if (android && !scene.textures.exists(art))
    scene.load.spritesheet(art, './boss-themes.png', { frameWidth: 1024, frameHeight: 512 });
}
export function renderTheme(scene, p, x, y, w, h) {
  return scene.add.image(x, y, art, p.frame).setDisplaySize(w, h);
}

// 같은 구도로 상점에서 미리 보고 실제 승리 화면에서도 감상할 수 있다.
export function victoryBackdrop(s, cover) {
  const boss = Number.isInteger(cover?.frame);
  if (!cover || !s.textures.exists(boss ? art : cover.art)) return false;
  const bg = boss ? renderTheme(s, cover, 640, 360, 1440, 720)
    : s.add.image(640, 360, cover.art).setDisplaySize(1280, 720);
  bg.setAlpha(0.82);
  const g = s.add.graphics();
  // 양쪽 캐릭터는 살리고 결과 글자 뒤만 어둡게 한다.
  g.fillStyle(0x090c1b, 0.32).fillRect(0, 0, 1280, 720);
  g.fillStyle(0x090c1b, 0.55).fillRoundedRect(236, 10, 808, 690, 36);
  g.lineStyle(2, cover.tint[0], 0.6).strokeRoundedRect(236, 10, 808, 690, 36);
  if (s.textures.exists('fx-spark')) {
    for (const x of [116, 1164]) s.add.particles(x, 700, 'fx-spark', {
      x: { min: -110, max: 110 }, speedY: { min: -180, max: -70 }, frequency: 140,
      lifespan: 5500, scale: { start: 0.35, end: 0 }, alpha: { start: 0.85, end: 0 },
      tint: cover.tint, blendMode: 'ADD'
    });
  }
  return true;
}

export function previewVictory(s, p) {
  s.children.getAll().slice().forEach(child => child.destroy());
  if (Number.isInteger(p.frame)) {
    title(s,640,83,p.name,40).setColor(TXT.gold);
    for (const x of [335,945]) {
      const win=x===945;
      s.label(x,158,win?'승리 화면 미리보기':'첫 화면 미리보기',23,TXT.sub);
      // 실제 16:9 화면처럼 2:1 테마의 양 가장자리를 조금 자른다.
      renderTheme(s,p,x,353,624,312).setCrop(57,0,910,512);
      s.add.rectangle(x,353,555,312,0x090c1b,win?.32:.16).setStrokeStyle(2,p.tint[0]);
      if (win) {
        s.add.rectangle(x,353,350,300,0x090c1b,.55);
        s.label(x,244,'클리어!',26,'#7CFC9A');
        s.label(x,283,'★★★',30,'#ffd84d');
        s.label(x,379,'전투 결과',18,TXT.sub);
      } else {
        s.label(x,269,'키메라 디펜스',30,TXT.gold);
        s.add.rectangle(x+46,476,94,34,0xa44227);
        s.label(x+46,476,'시작',17);
      }
    }
    button(s,640,590,288,64,'상점으로 돌아가기',()=>s.paint(),{size:22,variant:'jade'});
    return;
  }
  victoryBackdrop(s, p);
  title(s, 640, 70, '클리어!', 56).setColor('#7CFC9A');
  s.label(640, 122, '승리 화면 미리보기', 20, TXT.sub);
  const stars = s.add.text(640, 188, '★★★', style(56, '#ffd84d')).setOrigin(0.5).setScale(0.2);
  s.tweens.add({ targets: stars, scale: 1, duration: 500, ease: 'Back.out' });
  s.label(640, 342, p.name, 36, TXT.gold);
  s.label(640, 403, '첫 화면과 승리 화면이 함께 바뀌어요.', 21);
  button(s, 640, 590, 288, 64, '상점으로 돌아가기', () => s.paint(), { size: 22, variant: 'jade' });
}

const messages = {
  checking: 'Google Play에서 확인하고 있어요.',
  ready: '한 번 구매하면 세 장 모두 소장해요.',
  unlisted: '현재 Google Play에서 판매 준비 중이에요.',
  pending: '결제 대기 중이에요. 완료 후 자동으로 열려요.',
  retry: '구매 확인이 지연되고 있어요. 복원을 눌러 주세요.',
  owned: '세 장 모두 보유 중이에요.',
  offline: 'Google Play에 연결할 수 없어요. 다시 시도해 주세요.',
  paying: 'Google Play에서 결제를 진행해 주세요.',
  cancelled: '결제를 취소했어요.',
  unsupported: 'Android System WebView를 업데이트해 주세요.',
  error: '결제하지 못했어요. 구매 내역을 다시 확인해 주세요.',
};

export function paintThemes(s, notice) {
  const current = play.state();
  const p = THEMES[s.bossFrame];
  const active = current.owned && p.id === s.save.soulStore?.active;
  panel(s, 70, 171, 680, 486, { stroke: PAL.gold });
  renderTheme(s, p, 410, 350, 646, 323);
  s.label(252, 544, p.name, 22, TXT.gold);
  button(s, 565, 544, 287, 48, '첫 화면 · 승리 화면 미리보기', () => previewVictory(s, p), { size: 18 });
  THEMES.forEach((item, i) => {
    button(s, 200 + i * 210, 601, 196, 52, item.name, () => {
      s.bossFrame = i;
      s.paint();
    }, { size: 18, variant: item === p ? 'jade' : 'secondary' });
  });
  panel(s, 766, 171, 446, 486, { stroke: PAL.jade });
  const x = 989;
  s.label(x, 220, '보스 대결 테마 3종', 30, TXT.title);
  s.label(x, 274, '첫 화면과 승리 화면을 함께 꾸며 보세요.', 17);
  s.label(x, 310, '전투 능력과 무료 보상은 그대로예요.', 17, TXT.sub);
  s.label(x, 370, current.owned ? '내 테마' : 'Google Play  ·  일회성 구매', 19, TXT.gold);
  const caption = current.owned ? (active ? '✓ 적용 중' : p.name + ' 적용하기')
    : current.canBuy ? current.price + '  ·  3종 구매' : current.status === 'pending' ? '결제 대기 중'
      : current.status === 'checking' ? '가격 확인 중' : '구매 불가';
  button(s, x, 433, 378, 68, caption, () => {
    if (!current.owned) { askGrownUp(s, '보스 대결 테마 3종  ·  ' + current.price, () => play.buy()); return; }
    const ok = applyTheme(s.save, p.id, next => writeSave(s.storage, next));
    s.paint(ok ? '첫 화면과 승리 화면에 적용했어요.' : '저장하지 못했어요. 다시 시도해 주세요.');
  }, { size: 22, variant: current.owned ? 'jade' : 'primary' }).setEnabled(!active && (current.canBuy || current.owned));
  s.label(x, 506, notice || messages[current.status] || messages.error, 16, TXT.sub);
  button(s, x, 569, 270, 52, '구매 복원 · 새로고침', () => play.refresh(),
    { size: 18, variant: 'secondary' }).setEnabled(current.status !== 'paying' && current.status !== 'unsupported');
  s.label(x, 616, '같은 Google Play 계정의 테마 구매만 복원해요.', 15, TXT.muted);
  s.label(x, 638, '게임 진행 기록은 별도로 저장하고 불러와요.', 15, TXT.muted);
}
