// 금화 쓰기가 막혔을 때 보여 줄 말(2026-11-29).
// 예전에는 막힌 까닭이 뭐든 "금화가 모자람"이라고 떠서, 금화가 충분한데도(예: '하나 더'를 이미 두 번 산 뒤)
// 돈이 부족하다고 나왔다. 까닭(reason)마다 맞는 말을 한 곳에서 고른다.
const MSG = {
  extra: { gold: '금화가 모자람', max: '이번 정비에선 하나 더를 다 썼어요', notTaken: '먼저 보상을 하나 골라요', noOffer: '지금은 보상이 없어요', _: '지금은 더 못 골라요' },
  train: { gold: '금화가 모자람', max: '더는 단련 못 함(3번까지)', notFound: '출전한 동물만 단련해요', _: '지금은 단련 못 해요' },
  heal: { gold: '금화가 모자람', full: '이미 체력이 가득해요', notRegroup: '정비 때만 치료해요', _: '지금은 치료 못 해요' },
  healAll: { gold: '금화가 모자람', full: '다친 동물이 없어요', notRegroup: '정비 때만 치료해요', _: '지금은 치료 못 해요' },
  treat: { gold: '금화가 모자라요. 후보와 바꿔도 돼요', notDown: '쉬는 동물이 아니에요', notRegroup: '정비 때만 치료해요', _: '지금은 치료 못 해요' },
  reroll: { gold: '금화가 모자라요', max: '이번엔 더 못 돌려요', taken: '이미 골랐어요', noOffer: '지금은 돌릴 수 없어요', _: '이번엔 더 못 돌려요' },
  shop: { gold: '금화가 모자라요', full: '더는 못 들고 가요(2개까지)', notFound: '이미 팔렸어요', _: '못 사요' },
  shopReroll: { gold: '금화가 모자라요', _: '지금은 새로 못 진열해요' },
};
/** kind: 'extra' | 'train' | 'heal' | 'healAll' | 'treat' | 'reroll' | 'shop' | 'shopReroll', reason: 로직이 돌려준 까닭 */
export function spendMsg(kind, reason) {
  const t = MSG[kind] ?? {};
  return t[reason] ?? t._ ?? '지금은 못 해요';
}
