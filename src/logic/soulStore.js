import { statFloor } from './achievements.js';

// 플레이로 얻은 재화 전용. 현금 결제·구매 복원에 쓰는 영수증은 여기에 저장하지 않는다.
export const COVERS = [
  { id: 'moon', name: '달맞이 언덕', art: 'story-op-2', price: 40, currency: 'soul', tint: [0xffe99c, 0xffae66], desc: '노을 속에 피어나는 반딧불' },
  { id: 'globe', name: '별을 읽는 서재', art: 'story-op-5', price: 90, currency: 'soul', tint: [0x75eaff, 0xffefbd], desc: '지구본을 감싸는 별가루' },
  { id: 'rift', name: '차원의 균열', art: 'story-op-3', price: 150, currency: 'soul', tint: [0xb079ff, 0x62e9ff], desc: '빙하 위로 번지는 보랏빛' },
  { id: 'frost', name: '서리 왕좌', art: 'story-op-4', price: 10, currency: 'seal', tint: [0xb4faff, 0x689cff], desc: '왕좌에 흩날리는 얼음 결정' },
  { id: 'guardians', name: '세 수호자', art: 'story-op-6', price: 36, currency: 'seal', tint: [0xffba45, 0xff7154], desc: '수호자들의 황금 불꽃' },
  { id: 'dawn', name: '신계의 여명', art: 'story-op-7', price: 90, currency: 'seal', tint: [0xffdd72, 0xee98ff], desc: '하늘을 가르는 새벽 별빛' },
];
// 첫 완주 기념 테마는 옛 저장의 스테이지 기록도 인정한다. 영혼석과 결제 내역은 사용하지 않는다.
export const FINALE = { id: 'dragon-rain', name: '용이 내린 비', art: 'story-stage-13-outro-1', tint: [0x78f5ff, 0xffd76c] };
export const hasFinale = save => !!save.stages?.['stage-13']?.cleared;
export const SOUL_REWARD = { normal: 2, hard: 4, hardcore: 6, god: 10 };
export const FIRST_SEALS = 10;
export const REPEAT_SEALS = 3;
export const TRAIN_STEP = 20;
export const TRAIN_MAX = 20;
const count = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
const owned = (save, id) => Object.hasOwn(save.soulStore?.owned ?? {}, id);
export const activeCover = save => save.soulStore?.active === FINALE.id && hasFinale(save)
  ? FINALE : COVERS.find(p => p.id === save.soulStore?.active && owned(save, p.id));

// 기존 업적과 신계 클리어도 즉시 인정한다. 방문·재접속 횟수와 무관하다.
export function wallet(save) {
  const book = save.soulStore ?? {};
  const trophies = new Set(save.achievements ?? []).size;
  const crowns = Object.values(save.stages ?? {}).filter(r => r?.god).length;
  const result = { soul: 40 + trophies * 2 + count(book.soul), seal: FIRST_SEALS * crowns + count(book.seal) };
  for (const receipt of Object.values(book.owned ?? {})) {
    if (receipt?.currency === 'soul' || receipt?.currency === 'seal') result[receipt.currency] -= count(receipt.paid);
  }
  return result;
}

export function training(save, data) {
  const wins = Math.max(count(save.stats?.encWins), count(save.soulStore?.wins), data && save.soulStore?.wins == null ? statFloor(save, data).encWins : 0);
  const level = Math.min(TRAIN_MAX, Math.floor(wins / TRAIN_STEP));
  return { wins, level, reduction: save.soulStore?.assist ? level * 2 : 0 };
}

// 최초 인장은 스테이지 기록에서 계산하고 반복 보상만 별도로 누적한다.
export function creditClear(save, state, wasGod) {
  if (state.mode !== 'gauntlet' || state.special || state.duel || state.daily || state.endless || state.result !== 'clear') return;
  const tier = state.tier ?? (state.hard ? 'hard' : 'normal');
  const book = save.soulStore ??= {};
  book.soul = count(book.soul) + SOUL_REWARD[tier];
  if (tier === 'god' && wasGod) book.seal = count(book.seal) + REPEAT_SEALS;
}

// 결제 전 저장 가능한 사본을 만든 뒤 저장 성공 시에만 실제 지갑을 바꾼다.
export function storeAction(save, action, persist, data) {
  const book = { ...save.soulStore, owned: { ...save.soulStore?.owned } };
  if (action.type === 'assist') {
    if (!training(save, data).level) return '수련 1단계부터 켤 수 있어요';
    book.assist = !book.assist;
  } else if (action.type === 'equip' && action.id === FINALE.id) {
    if (!hasFinale(save)) return '13스테이지를 완료하면 열려요';
    book.active = FINALE.id;
  } else if (action.type === 'default') {
    book.active = null;
  } else {
    const item = COVERS.find(p => p.id === action.id);
    if (!item) return '상품을 찾을 수 없어요';
    if (action.type === 'buy') {
      if (owned(save, item.id)) return '이미 보유한 상품이에요';
      if (wallet(save)[item.currency] < item.price) return '재화가 부족해요';
      book.owned[item.id] = { currency: item.currency, paid: item.price };
    } else if (action.type !== 'equip' || !owned(save, item.id)) return '먼저 구매해 주세요';
    book.active = item.id;
  }
  const next = { ...save, soulStore: book };
  if (!persist(next)) return '저장 실패 · 저장 공간을 확인해 주세요';
  Object.assign(save, next);
  return null;
}
