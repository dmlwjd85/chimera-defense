// 꾸미기 방(2026-12-24 "영물이랑 키메라 스킨 추가해줘. 접속 화면, 전투 준비 화면, 승리 화면, 등등 모은 재화를 쓸 수 있는 꾸미기 요소 많이 만들어줘").
// 모두 플레이로 모은 재화(에센스·영혼석·신계 인장)로만 산다. 전투 능력은 하나도 바뀌지 않는다.
// 산 것은 soulStore.owned(영수증), 입은 것은 soulStore.look에 둔다 → 기기 저장·계정 저장·되살리기·계정 삭제가 예전 그대로 함께 다룬다.
import { ALL_COVERS, FINALE, hasFinale, activeCover, canBuy } from './soulStore.js';
import { SPIRIT_SKINS, CHIMERA_SKINS } from './skins.js';

export const CURRENCY = { essence: { name: '에센스', icon: '✨' }, soul: { name: '영혼석', icon: '◆' }, seal: { name: '신계 인장', icon: '✦' } };
export const TIER_NAME = { 1: '고운', 2: '빛나는', 3: '전설' };
const SPIRIT_PRICE = { 1: ['essence', 120], 2: ['soul', 40], 3: ['soul', 100] };
const CHIMERA_PRICE = { 1: ['essence', 200], 2: ['soul', 60], 3: ['seal', 24] };
const E = (price) => ({ currency: 'essence', price }), O = (price) => ({ currency: 'soul', price }), G = (price) => ({ currency: 'seal', price });
const row = (slot) => (id, name, cost, desc, extra = {}) => ({ id: `${slot}-${id}`, key: id, slot, name, desc, ...cost, ...extra });

export const SLOTS = [
  { id: 'spirit', name: '영물 스킨', where: '영물이 된 동물에게 · 전투, 첫 화면, 승리 화면, 무릉도원', none: '원래 모습' },
  { id: 'chimera', name: '키메라 스킨', where: '전투와 무릉도원의 모든 키메라', none: '원래 모습' },
  { id: 'cover', name: '화면 그림', where: '첫 화면 · 승리 화면', none: '기본 화면' },
  { id: 'stand', name: '영물 받침대', where: '첫 화면 · 승리 화면에 내 영물이 올라서요', none: '받침대 없음' },
  { id: 'air', name: '날씨', where: '첫 화면 · 승리 화면', none: '기본 불티' },
  { id: 'camp', name: '전투 준비', where: '덱 화면의 배경 · 정비 화면의 진형 깔개', none: '기본 진영' },
  { id: 'cheer', name: '승리 축하', where: '이겼을 때 승리 화면', none: '축하 없음' },
  { id: 'globe', name: '지구본', where: '정비 화면의 친구 뽑기', none: '기본 지구본' },
];

const stand = row('stand'), air = row('air'), camp = row('camp'), cheer = row('cheer'), globe = row('globe');
export const STANDS = [
  stand('stump', '이끼 그루터기', E(80), '이끼와 버섯이 자란 오래된 나무'),
  stand('stone', '옛 돌 제단', E(120), '닳은 돌에 비취를 박은 제단'),
  stand('blossom', '벚꽃 단상', E(200), '꽃잎이 소복이 쌓인 나무 단상'),
  stand('lotus', '연꽃 단상', O(40), '연못 위에 핀 커다란 연꽃'),
  stand('ice', '얼음 단상', O(50), '속이 비치는 푸른 얼음'),
  stand('lava', '용암 바위', O(60), '틈마다 불빛이 흐르는 바위'),
  stand('cloud', '구름 단상', O(70), '저녁놀에 물든 뭉게구름'),
  stand('star', '별의 제단', O(100), '은하수가 도는 밤하늘 제단'),
  stand('throne', '신계 황금단', G(18), '붉은 비단과 황금으로 꾸민 단상'),
];
export const AIRS = [
  air('petal', '벚꽃비', E(80), '분홍 꽃잎이 비스듬히 흩날려요'),
  air('leaf', '가을 낙엽', E(80), '단풍잎이 빙글빙글 떨어져요'),
  air('snow', '첫눈', E(100), '크고 작은 눈송이가 내려요'),
  air('bubble', '비눗방울', E(120), '무지갯빛 방울이 둥실 떠올라요'),
  air('firefly', '반딧불', O(30), '풀숲에서 불빛이 깜빡여요'),
  air('meteor', '별똥별', O(50), '긴 꼬리를 그리며 별이 떨어져요'),
  air('wisp', '도깨비불', O(60), '푸른 불꽃이 춤추듯 맴돌아요'),
  air('aurora', '오로라', G(12), '하늘에 빛의 커튼이 드리워요'),
];
export const CAMPS = [
  camp('sakura', '벚꽃 뜰', E(150), '벚나무 아래 돗자리를 편 진영', { art: 'bg-garden', mat: 'sakura' }),
  camp('beach', '바닷가 야영', E(150), '파도 소리가 들리는 모래밭', { art: 'bg-garden-beach', mat: 'wave' }),
  camp('loft', '다락방 작전실', E(200), '햇살 드는 나무 다락방', { art: 'bg-garden-cafe', mat: 'quilt' }),
  camp('library', '별 읽는 서재', O(40), '벽난로 앞에서 작전을 짜요', { art: 'bg-garden-library', mat: 'carpet' }),
  camp('night', '별밤 야영지', O(40), '반딧불이 도는 달밤의 들판', { art: 'bg-forest-3', mat: 'moon', need: 'forest-3' }),
  camp('ice', '얼음 호수', O(50), '꽁꽁 언 호수 위의 진영', { art: 'bg-stage-5', mat: 'ice', need: 'stage-5' }),
  camp('crystal', '수정 광산', O(70), '푸른 수정이 빛나는 갱도', { art: 'bg-stage-11', mat: 'crystal', need: 'stage-11' }),
  camp('lava', '붉은 심장', O(80), '용암이 흐르는 대지의 심장', { art: 'bg-stage-12', mat: 'lava', need: 'stage-12' }),
  camp('rune', '신계의 제단', G(18), '보랏빛 문자가 떠오르는 제단', { art: 'bg-stage-10', mat: 'rune', need: 'stage-10' }),
];
export const CHEERS = [
  cheer('fireworks', '불꽃놀이', E(120), '밤하늘에 터지는 색색의 불꽃'),
  cheer('petals', '꽃보라', E(120), '양쪽에서 꽃잎이 솟구쳐요'),
  cheer('ribbons', '오색 끈 폭죽', E(160), '색 끈과 종이 조각이 쏟아져요'),
  cheer('coins', '금화 분수', O(30), '금화가 솟았다가 짤랑짤랑 떨어져요'),
  cheer('lanterns', '풍등 띄우기', O(50), '소원을 담은 등불이 하늘로 올라가요'),
  cheer('frost', '눈꽃 폭죽', O(50), '커다란 눈꽃이 피었다 부서져요'),
  cheer('starfall', '은하수 분수', O(80), '별가루가 소용돌이치며 솟아요'),
  cheer('dragon', '용의 승천', G(15), '빛으로 된 용이 화면을 휘감아 올라요'),
];
export const GLOBES = [
  globe('sakura', '벚꽃 지구본', E(100), '분홍 바다와 은빛 받침'),
  globe('ice', '얼음 지구본', E(120), '바다가 꽁꽁 언 푸른 지구본'),
  globe('night', '밤의 지구본', O(30), '도시 불빛이 반짝이는 밤'),
  globe('lava', '용암 지구본', O(40), '바다 대신 용암이 끓어요'),
  globe('gold', '황금 지구본', O(70), '금으로 새긴 옛 지도'),
  globe('galaxy', '은하 지구본', G(12), '바다에 별이 떠 있는 지구본'),
];

const skinRow = (s) => { const [currency, price] = (s.animal ? SPIRIT_PRICE : CHIMERA_PRICE)[s.tier]; return { id: s.id, slot: s.animal ? 'spirit' : 'chimera', animal: s.animal, tier: s.tier, name: s.name, desc: s.desc, currency, price, skin: s }; };
export const ITEMS = [
  ...[...SPIRIT_SKINS, ...CHIMERA_SKINS].map(skinRow),
  { ...FINALE, slot: 'cover', desc: '13스테이지를 깨면 그냥 드려요', gift: true, price: 0, currency: 'essence' },
  ...ALL_COVERS.map((c) => ({ ...c, slot: 'cover' })),
  ...STANDS, ...AIRS, ...CAMPS, ...CHEERS, ...GLOBES,
];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
export const itemById = (id) => BY_ID.get(id) ?? null;
export const itemsOf = (slot, animal = null) => ITEMS.filter((i) => i.slot === slot && (!animal || i.animal === animal));

export const ownsItem = (save, item) => !!item && (item.gift ? hasFinale(save) : Object.hasOwn(save?.soulStore?.owned ?? {}, item.id));

/** 지금 입은 것. 영물 스킨은 동물마다 하나. 산 적 없는 것(옛 저장·깨진 저장)은 입지 않은 것으로 본다 */
export function worn(save, slot, animal = null) {
  if (slot === 'cover') { const c = activeCover(save ?? {}); return c ? itemById(c.id) : null; }
  const look = save?.soulStore?.look, id = slot === 'spirit' ? look?.spirit?.[animal] : look?.[slot], item = typeof id === 'string' ? itemById(id) : null;
  return item && item.slot === slot && (slot !== 'spirit' || item.animal === animal) && ownsItem(save, item) ? item : null;
}

/** 이 전투 유닛이 입을 스킨(없으면 null): 신화급 영물과 키메라만 */
export function skinOf(save, unit) {
  if (unit?.kind === 'base' && unit.stage === 'spirit') return worn(save, 'spirit', unit.speciesId)?.skin ?? null;
  if (unit?.kind === 'chimera') return worn(save, 'chimera')?.skin ?? null;
  return null;
}

/** 첫 화면·승리 화면에 세울 내 영물: 리더 → 스킨을 입힌 동물 → 호랑이 */
export function standAnimal(save, known = null) {
  const ok = (id) => typeof id === 'string' && SPIRIT_SKINS.some((s) => s.animal === id) && (!known || known.includes(id));
  if (ok(save?.soulPet)) return save.soulPet;
  return Object.keys(save?.soulStore?.look?.spirit ?? {}).find((a) => ok(a) && worn(save, 'spirit', a)) ?? 'tiger';
}

/** 사거나 입거나 벗기. action = { type: 'buy' | 'wear', id } | { type: 'off', slot, animal }. 저장에 성공해야 실제로 바뀐다. 돌려줌: 오류 글 또는 null */
export function cosmeticAction(save, action, persist) {
  const item = action.type === 'off' ? null : itemById(action.id), slot = item?.slot ?? action.slot, animal = item?.animal ?? action.animal;
  if (action.type !== 'off' && !item) return '상품을 찾을 수 없어요';
  const old = save.soulStore ?? {}, book = { ...old, owned: { ...old.owned }, look: { ...old.look, spirit: { ...old.look?.spirit } } };
  const next = { ...save, soulStore: book };
  if (action.type === 'buy') {
    if (ownsItem(save, item)) return '이미 가지고 있어요';
    if (item.gift) return '13스테이지를 깨면 열려요';
    const no = canBuy(save, item);
    if (no) return no;
    book.owned[item.id] = { currency: item.currency, paid: item.price };
    if (item.currency === 'essence') next.essence = (save.essence ?? 0) - item.price;
  } else if (action.type === 'wear' && !ownsItem(save, item)) return '먼저 사야 해요';
  const id = item?.id ?? null;
  if (slot === 'cover') book.active = id;
  else if (slot === 'spirit') { if (id) book.look.spirit[animal] = id; else delete book.look.spirit[animal]; }
  else if (SLOTS.some((s) => s.id === slot)) { if (id) book.look[slot] = id; else delete book.look[slot]; }
  else return '자리를 찾을 수 없어요';
  if (!persist(next)) return '저장하지 못했어요. 저장 공간을 확인해 주세요';
  Object.assign(save, next);
  return null;
}
