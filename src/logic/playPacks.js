// 구글 플레이에서 진짜 돈으로 사는 재화 꾸러미(2026-12-27 "에센스랑 영혼석을 결제상품으로 만들어줘"). 스토어 앱에서만 보인다.
// 산 만큼은 저장의 bought에 영수증 이름(구매 토큰의 해시)으로 한 번만 적는다 → 두 번 받지 않고, 다른 기록으로 바꿔도 따라간다.
// 그림은 이 순서대로 android-play/media/packs.png 한 줄(tools/uidot/packs.py). 상품 이름은 Play Console · android-play/play-products.json · PlayStore.java와 같아야 한다(tests/playPacks.test.js가 맞춰 봄).
export const PACKS = [
  { id: 'chimera.essence.300.v1', kind: 'essence', n: 300, name: '에센스 300' },
  { id: 'chimera.essence.1000.v1', kind: 'essence', n: 1000, name: '에센스 1,000' },
  { id: 'chimera.soul.100.v1', kind: 'soul', n: 100, name: '영혼석 100' },
  { id: 'chimera.soul.300.v1', kind: 'soul', n: 300, name: '영혼석 300' },
];
export const KIND_NAME = { essence: '에센스', soul: '영혼석' };
export const packOf = (id) => PACKS.find((p) => p.id === id);
const RECEIPT = /^[0-9a-f]{32}$/;
const whole = (n) => (Number.isSafeInteger(n) && n > 0 ? n : 0);

function add(save, receipt, row) {
  if (!RECEIPT.test(receipt) || !KIND_NAME[row?.kind] || !whole(row.n) || Object.hasOwn(save.bought ?? {}, receipt)) return false;
  save.bought = { ...save.bought, [receipt]: { kind: row.kind, n: row.n, at: whole(row.at) } };
  if (row.kind === 'essence') save.essence = (Number(save.essence) || 0) + row.n;
  else save.soulStore = { ...save.soulStore, soul: whole(save.soulStore?.soul) + row.n };
  return true;
}

/** 이제까지 산 양. 업적의 '모은 에센스'에서 뺄 때 쓴다 */
export const boughtTotal = (save, kind) => Object.values(save?.bought ?? {}).reduce((sum, b) => sum + (b?.kind === kind ? whole(b.n) : 0), 0);

/** 다른 기록에만 적힌 구매를 이 기록에도 준다(기록 고르기 · 되살리기 · 처음부터 다시). 옮긴 개수를 돌려줌 */
export function carryBought(to, from) {
  let moved = 0;
  for (const [receipt, row] of Object.entries(from?.bought ?? {})) if (add(to, receipt, row)) moved++;
  return moved;
}

/**
 * Play가 결제를 확인한 꾸러미를 저장에 넣는다. 저장에 성공한 것만 받았다고 알린다 → 그때 Play에서 소모되고 다시 살 수 있다.
 * 받았다고 알리기 전에 앱이 꺼지면 다음에 같은 영수증이 또 오지만, 이미 적혀 있으므로 더하지 않고 알리기만 한다.
 * 저장 시각은 1밀리초만 늘린다: 다른 기기의 더 최근 기록을 이 구매 때문에 덮지 않게.
 */
export function takeGrants(play, save, persist, now = Date.now()) {
  const got = [];
  for (const g of play.state().grants ?? []) {
    const pack = packOf(g.id);
    if (!pack || !RECEIPT.test(g.receipt)) continue;
    if (!Object.hasOwn(save.bought ?? {}, g.receipt)) {
      const next = { ...save, savedAt: (whole(save.savedAt) || now) + 1 }, n = pack.n * (whole(g.count) || 1);
      add(next, g.receipt, { kind: pack.kind, n, at: now });
      if (!persist(next)) return got;
      Object.assign(save, next);
      got.push({ kind: pack.kind, n });
    }
    play.granted(g.receipt);
  }
  return got;
}
export const gotText = (got) => got.map((g) => `${KIND_NAME[g.kind]} ${g.n.toLocaleString('ko-KR')}개`).join(' · ') + '를 받았어요';
