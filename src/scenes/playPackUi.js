// 통합 상점의 「재화 충전」(스토어 앱에서만, 2026-12-27 "에센스랑 영혼석을 결제상품으로 만들어줘"): 값은 Google Play가 준 글자 그대로 보여 준다.
// 어린이도 하는 게임: 진짜 돈이라는 것을 또렷이 적고, 사라고 조르지 않고, 보호자 확인을 지나야 결제 창이 뜬다.
import Phaser from 'phaser';
import { android, play } from '../logic/playThemes.js';
import { PACKS, KIND_NAME, takeGrants, gotText } from '../logic/playPacks.js';
import { writeSave } from '../logic/meta.js';
import { syncedUser } from '../net/account.js';
import { button, dimmer, panel, nicheImage, style } from './ui.js';
import { PAL, TXT, TYPE } from './tokens.js';
import { sfx } from './sfx.js';

const ART = 'play-packs', SIZE = 148;   // 도트 한 칸 = 화면 한 칸
export function loadPacks(scene) {
  if (android && !scene.textures.exists(ART)) scene.load.spritesheet(ART, './packs.png', { frameWidth: SIZE, frameHeight: SIZE });
}

/** 결제가 끝난 꾸러미를 저장에 넣는다. 받은 것이 있으면 알림 글자, 없으면 '' */
export function collectPacks(scene) {
  if (!play.state().grants.length) return '';
  const got = takeGrants(play, scene.registry.get('save'), (next) => writeSave(scene.registry.get('storage'), next, { preserveTime: true }));
  if (!got.length) return '';
  sfx('coin');
  return gotText(got);
}
/** 어느 기록으로 놀지 정해졌을 때만 true: 로그인한 적이 있으면 계정 기록과 맞춘 뒤 */
export const recordReady = (scene) => {
  let known = false;
  try { known = localStorage.getItem('chimera-login') === '1'; } catch { /* 저장소를 못 쓰면 손님 */ }
  return !scene.choosingSave && (!known || !!syncedUser());
};

const NOTE = {
  checking: 'Google Play에서 가격을 확인하고 있어요.',
  ready: '',
  unlisted: '지금은 Google Play에서 판매 준비 중이에요.',
  pending: '결제를 기다리고 있어요. 끝나면 저절로 들어와요.',
  offline: 'Google Play에 연결할 수 없어요. 잠시 뒤 새로고침을 눌러 주세요.',
  paying: 'Google Play에서 결제를 진행해 주세요.',
  cancelled: '결제를 취소했어요. 돈은 나가지 않았어요.',
  unsupported: 'Android System WebView를 업데이트해 주세요.',
  error: '결제하지 못했어요. 새로고침을 눌러 다시 확인해 주세요.',
};
const USE = { essence: '강화 · 정 붙이기 · 무릉도원 꾸미기에 써요', soul: '첫 화면과 승리 화면 그림을 바꿀 때 써요' };
const bigName = (p) => `${KIND_NAME[p.kind]} ${p.n.toLocaleString('ko-KR')}개`;

export function paintPacks(s, notice) {
  const now = play.state(), stuck = now.grants.length > 0;
  ['essence', 'soul'].forEach((kind, k) => {
    const x0 = 72 + k * 576;
    panel(s, x0, 158, 560, 384, { stroke: kind === 'soul' ? PAL.magic : PAL.info, vine: false });
    s.label(x0 + 280, 186, KIND_NAME[kind], TYPE.h2, kind === 'soul' ? TXT.magic : TXT.info);
    s.label(x0 + 280, 214, USE[kind], TYPE.body, TXT.sub);
    PACKS.filter((p) => p.kind === kind).forEach((p, i) => {
      const x = x0 + 146 + i * 268, row = now.packs[p.id];
      nicheImage(s, x - 122, 236, 244, 172, kind === 'soul' ? PAL.magic : PAL.info, { seed: k * 2 + i + 3 });
      if (s.textures.exists(ART)) { s.textures.get(ART).setFilter(Phaser.Textures.FilterMode.NEAREST); s.add.image(x, 322, ART, PACKS.indexOf(p)).setDepth(1); }
      s.label(x, 434, bigName(p), TYPE.h3, TXT.title);
      const label = row?.pending ? '결제 대기 중' : row?.price ? `${row.price} 결제` : now.packStatus === 'checking' ? '가격 확인 중' : '준비 중';
      button(s, x, 489, 236, 58, label, () => askGrownUp(s, `${bigName(p)}  ·  ${row.price}`, () => play.buyPack(p.id)),
        { size: TYPE.h3, variant: 'primary' }).setEnabled(!!row?.canBuy && now.packStatus !== 'paying');
    });
  });
  panel(s, 72, 556, 1136, 138, { tone: 'dark', stroke: PAL.rim, vine: false });
  const got = !stuck && notice, info = stuck ? '저장 공간이 모자라 아직 넣지 못했어요. 공간을 비운 뒤 새로고침을 눌러 주세요.' : notice || NOTE[now.packStatus] || '';
  s.add.text(100, 584, '진짜 돈으로 사는 상품이에요. 어린이는 보호자와 함께 사 주세요.', style(TYPE.label, TXT.warning)).setOrigin(0, 0.5);
  s.add.text(100, 614, '사지 않아도 게임을 하면서 모두 모을 수 있어요. 결제 취소와 환불은 Google Play에서 해요.', style(TYPE.body, TXT.sub)).setOrigin(0, 0.5);
  s.add.text(100, 640, syncedUser() ? '산 재화는 로그인한 계정에 저장돼요.' : '로그인하지 않고 앱을 지우면 산 재화도 사라져요. 첫 화면에서 로그인해 두세요.', style(TYPE.body, TXT.sub)).setOrigin(0, 0.5);
  if (info) s.add.text(100, 668, (got ? '✨ ' : '') + info, style(got ? TYPE.h3 : TYPE.body, got ? TXT.success : TXT.gold)).setOrigin(0, 0.5);
  button(s, 1106, 625, 164, 56, '새로고침', () => play.refresh(), { size: TYPE.label, variant: 'secondary' }).setEnabled(now.packStatus !== 'paying' && now.packStatus !== 'unsupported');
}

/** 보호자 확인: 두 자리 곱셈을 숫자판으로 눌러 맞히면 go(). 틀리면 새 문제. what = 무엇을 얼마에 사는지 */
export function askGrownUp(scene, what, go) {
  const D = 4000, objs = []; let quiz, typed;
  const put = (o) => { objs.push(o); return o; }, text = (y, t, size, color) => put(scene.add.text(490, y, t, style(size, color, { align: 'center', wordWrap: { width: 380 } })).setOrigin(0.5).setDepth(D + 2));
  const close = () => objs.forEach((o) => o.destroy());
  put(dimmer(scene, D)); put(panel(scene, 270, 150, 740, 420, { depth: D + 1, vine: false, alpha: 1 }));
  text(196, '보호자 확인', TYPE.h2, TXT.title);
  text(242, what, TYPE.h3, TXT.gold);
  text(284, '진짜 돈이 나가는 결제예요. 보호자가 답을 눌러 주세요.', TYPE.body, TXT.sub);
  const ask = text(362, '', TYPE.h1, TXT.main), say = text(420, '', TYPE.body, TXT.warning);
  const draw = () => ask.setText(`${quiz[0]} × ${quiz[1]} = ${typed || '?'}`);
  const fresh = () => { quiz = [12 + Math.floor(Math.random() * 8), 6 + Math.floor(Math.random() * 4)]; typed = ''; draw(); };
  const press = (n) => { if (typed.length < 3) { typed += n; say.setText(''); draw(); } };
  const key = (i, label, fn, variant = 'secondary') => put(button(scene, 766 + i % 3 * 80, 214 + Math.floor(i / 3) * 66, 72, 58, label, fn, { depth: D + 3, size: TYPE.h2, variant }));
  for (let n = 1; n <= 9; n++) key(n - 1, String(n), () => press(n));
  key(9, '지움', () => { typed = ''; draw(); }); key(10, '0', () => press(0));
  key(11, '확인', () => {
    if (Number(typed) === quiz[0] * quiz[1]) { close(); go(); return; }
    fresh(); say.setText('답이 달라요. 보호자에게 부탁해 주세요.');
  }, 'jade');
  put(button(scene, 490, 510, 200, 52, '그만두기', close, { depth: D + 3, size: TYPE.label, variant: 'secondary' }));
  fresh();
}
