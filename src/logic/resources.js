// 모으는 것(재화)마다 어디서 얻고 어디에 쓰는지(2026-12-24 "영혼석 같은거 어디서 모을 수 있는지 터치하면 알 수 있게").
// 숫자는 실제로 주는 값(config·talents·soulStore)에서 바로 읽는다. 보상 규칙을 바꾸면 설명도 같이 바뀐다(tests/resources.test.js가 정산과 맞춰 봄).
import { wallet, SOUL_REWARD, FIRST_SEALS, REPEAT_SEALS } from './soulStore.js';
import { gcfg } from './gauntlet.js';
import { totalStars, unlockGauge, GENE_POTION_PRICE } from './meta.js';

export const FROM = '📍 모으는 곳', USE = '🎁 쓰는 곳';
const range = (list) => { const v = Object.values(list).filter(Number.isFinite), a = Math.min(...v), b = Math.max(...v); return a === b ? `${a}` : `${a}~${b}`; };

const BOOK = {
  soul: (save) => ({
    name: '영혼석', have: `${wallet(save).soul}개`,
    from: ['스테이지를 깰 때마다 받아요', `노멀 ${SOUL_REWARD.normal} · 하드 ${SOUL_REWARD.hard} · 하드코어 ${SOUL_REWARD.hardcore} · 신계 ${SOUL_REWARD.god}개`, '업적을 하나 이룰 때마다 2개'],
    use: ['꾸미기 방에서 스킨과 화면 꾸미기'],
  }),
  seal: (save) => ({
    name: '신계 인장', have: `${wallet(save).seal}개`,
    from: [`스테이지를 신계로 처음 깨면 ${FIRST_SEALS}개`, `신계로 다시 깨면 ${REPEAT_SEALS}개`, '하드코어를 깬 스테이지에 신계가 열려요'],
    use: ['꾸미기 방의 신계 꾸미기 · 신계 교환소'],
  }),
  essence: (save, data) => {
    const e = data.config.essence;
    return {
      name: '에센스', have: `${save.essence ?? 0}개`,
      from: [`스테이지를 깨면 ${e.clear}개, 처음 깨면 ${e.firstClear}개 더`, `새 동물을 만나면 ${e.newSpecies}개, 새 키메라는 ${e.newRecipe}개`, '져도 싸운 만큼 조금 받아요', '하드부터는 더 많이 받아요'],
      use: ['강화 · 정 붙이기 · 무릉도원 · 꾸미기 방'],
    };
  },
  shards: (save, data) => {
    const s = data.talents?.shards ?? {};
    return {
      name: '유물 조각', have: `${save.shards ?? 0}개`,
      from: ['판이 끝날 때 가진 유물이 조각으로 바뀌어요', `교전을 ${s.perEnc ?? 3}번 이길 때마다 1개`, `스테이지를 깨면 ${range(s.clear ?? {})}개, 처음이면 더`, `일일 도전은 하루 한 번 ${gcfg(data).daily?.shards ?? 12}개`],
      use: ['세계 지도의 강화에서 별 밝히기'],
    };
  },
  pouch: (save, data) => {
    const g = gcfg(data);
    return {
      name: '주머니 금화', have: `${save.pouch ?? 0}`,
      from: ['교전을 이기면 금화를 받아요', '판이 끝나면 남은 금화가 주머니로 와요', `주머니에는 ${g.pouchMax ?? 150}까지 담겨요`],
      use: ['떠돌이 상점', `다음 판에 ${g.pouchTake ?? 40}까지 들고 가요`],
    };
  },
  // 이번 판 금화(정비 화면)
  gold: (save, data, state) => {
    const g = gcfg(data);
    return {
      name: '금화', have: `${state?.gold ?? 0}`,
      from: ['교전을 이기면 받아요. 져도 조금 받아요', '다 자란 까마귀와 개미가 적을 쓰러뜨리면 더 받아요', `돌연변이 슬라임을 팔면 ${g.sellWeak}`],
      use: ['치료 · 단련 · 다시 돌리기 · 보상 하나 더', '남으면 주머니에 담겨요'],
    };
  },
  gauge: (save, data) => {
    const c = data.config.unlockGauge, u = unlockGauge(save, data);
    return {
      name: '해금 게이지', have: `${Math.floor(u.pts)} / ${u.need}`,
      from: [`스테이지를 깨면 ${c.clear}, 별 하나마다 ${c.star} 더`, `아무도 쓰러지지 않으면 ${c.flawless} 더`, `하드부터는 ${c.hard}배`, `져도 이긴 교전마다 ${c.perWin}`],
      use: ['가득 차면 새 친구를 고를 수 있어요'],
    };
  },
  stars: (save, data) => {
    const life = data.config.stars?.life ?? 60, downs = data.config.gauntlet?.lowStars ?? 5;
    return {
      name: '별', have: `${totalStars(save)}개`,
      from: ['스테이지마다 별이 3개 있어요', '깨면 1개', `생명이 ${life}% 이상 남으면 1개 더`, `친구가 ${downs}번 이하로 쓰러지면 1개 더`],
      use: ['모으면 무릉도원에 동물 자리가 늘어요'],
    };
  },
  xp: (save, data) => ({
    name: '동물 경험치', have: '',
    from: ['스테이지를 깨면 함께한 동물이 받아요', '지더라도 두 번 이상 이기면 조금 받아요'],
    use: ['레벨이 오르면 더 자란 모습으로 시작해요'],
  }),
  potion: (save, data, state) => ({
    name: '유전자 물약', have: `${state?.genePotion ?? 0}개`,
    from: ['특별 보상에서 유물을 고르면 1개', `떠돌이 상점에서 금화 ${GENE_POTION_PRICE}`],
    use: [`다음 합성 성공률 +${data.config.genes?.miracle?.potion ?? 0}%`],
  }),
  stone: (save, data, state) => ({
    name: '연성석', have: `${state?.stones ?? 0}개`,
    from: ['모험에서 교전을 3번 할 때마다 1개'],
    use: ['합성이 꼭 성공하게 해 줘요', '이번 판에서만 쓸 수 있어요'],
  }),
};

export const RESOURCE_KEYS = Object.keys(BOOK);

/** 안내 한 장: { name, title, from, use, lines }. 모르는 이름이면 null */
export function resourceInfo(key, save, data, state = null) {
  const b = Object.hasOwn(BOOK, key) ? BOOK[key](save ?? {}, data, state) : null;
  if (!b) return null;
  const dot = (s) => `· ${s}`;
  return { ...b, title: b.have ? `${b.name}  ·  지금 ${b.have}` : b.name, lines: [FROM, ...b.from.map(dot), ...(b.from.length + b.use.length < 5 ? [' '] : []), USE, ...b.use.map(dot)] };   // 한 장(7줄)에 자리가 남으면 사이를 띄움
}
