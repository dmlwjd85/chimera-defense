// 인앱결제(구글 플레이 결제 · @capgo/native-purchases). 스토어 앱 안에서, app.json의 purchases.enabled가 켜져 있을 때만 움직인다.
// 파는 물건은 app.json purchases.products 에 적는다: { "id": "플레이 콘솔에 등록한 상품 ID", "consumable": true(여러 번 사는 것)·false(한 번 사면 계속) }
// 구글 플레이 가족 정책: 게임 돈과 진짜 돈을 헷갈리지 않게 값(진짜 돈)을 또렷이 보여 주고, 사라고 조르지 않는다.
// 아직 게임 화면 어디에도 붙이지 않았다 — 상점 화면을 만들면 listProducts()로 값을 보여 주고 buy()를 부른다.
// 결제 확인은 기기 안에서만 한다(서버 확인 없음). 값진 물건을 팔게 되면 서버 확인을 붙이는 게 안전하다.
import { isNativeApp } from '../logic/nativeApp.js';
import { loadStoreConfig } from './appConfig.js';

let readyP = null;
function ready() {
  readyP ??= (async () => {
    if (!isNativeApp()) return null;
    const cfg = await loadStoreConfig();
    if (!cfg.purchases.enabled || !cfg.purchases.products.length) return null;
    const { NativePurchases } = await import('@capgo/native-purchases');
    const ok = await NativePurchases.isBillingSupported();
    return ok?.isBillingSupported ? { NativePurchases, cfg } : null;
  })().catch((e) => { console.warn('[pay] init', e); return null; });
  return readyP;
}

/** 결제를 쓸 수 있는지(스토어 앱 + 설정 켜짐 + 기기가 결제를 지원) */
export async function purchasesAvailable() { return !!(await ready()); }

/** 팔 물건 목록: [{ id, title, description, price(스토어가 준 값 글자 — 진짜 돈), consumable }] */
export async function listProducts() {
  const r = await ready();
  if (!r) return [];
  const ids = r.cfg.purchases.products.map((p) => p.id);
  const { products } = await r.NativePurchases.getProducts({ productIdentifiers: ids });
  return (products ?? []).map((p) => ({
    id: p.identifier, title: p.title, description: p.description, price: p.priceString,
    consumable: !!r.cfg.purchases.products.find((x) => x.id === p.identifier)?.consumable,
  }));
}

/**
 * 사기. 돌려줌 { ok, transactionId } 또는 { ok: false, why: 'unavailable' | 'unknown-product' | 'cancel' | 'pending' | 'error' }.
 * ok일 때만 부르는 쪽이 물건을 준다.
 */
export async function buy(id) {
  const r = await ready();
  if (!r) return { ok: false, why: 'unavailable' };
  const item = r.cfg.purchases.products.find((p) => p.id === id);
  if (!item) return { ok: false, why: 'unknown-product' };
  try {
    const t = await r.NativePurchases.purchaseProduct({ productIdentifier: id, isConsumable: item.consumable });
    return { ok: true, transactionId: t?.transactionId ?? '' };
  } catch (e) {
    const code = String(e?.code ?? '');
    return { ok: false, why: code === 'USER_CANCELED' ? 'cancel' : code === 'PURCHASE_PENDING' ? 'pending' : 'error', code };
  }
}

/** 예전에 산 것 되찾기(한 번 사면 계속인 물건). 돌려줌 산 상품 ID들 */
export async function restorePurchases() {
  const r = await ready();
  if (!r) return [];
  try {
    await r.NativePurchases.restorePurchases();
    const { purchases } = await r.NativePurchases.getPurchases();
    return (purchases ?? []).map((p) => p.productIdentifier);
  } catch (e) { console.warn('[pay] restore', e); return []; }
}
