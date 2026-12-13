// 광고(AdMob · @capacitor-community/admob). 스토어 앱 안에서, app.json의 ads.enabled가 켜져 있을 때만 움직인다.
// 어린이도 대상인 앱이라 광고는 늘 어린이용으로 요청한다(src/logic/nativeApp.js adInitOptions·adRequest).
// 구글 플레이 가족 정책: 앱을 켜자마자 전면 광고를 띄우지 않는다. 게임을 막는 보상형 광고는 5초 뒤 닫을 수 있어야 한다(광고 도구가 처리).
// 아직 게임 화면 어디에도 붙이지 않았다 — 어디서 보여 줄지 정하면 그 화면에서 showRewarded()를 부른다.
import { isNativeApp, adInitOptions, adRequest } from '../logic/nativeApp.js';
import { loadStoreConfig } from './appConfig.js';

let readyP = null;
/** 광고 도구 준비(처음 쓸 때 한 번). 쓸 수 없으면 null */
function ready() {
  readyP ??= (async () => {
    if (!isNativeApp()) return null;
    const cfg = await loadStoreConfig();
    if (!cfg.ads.enabled) return null;
    const { AdMob } = await import('@capacitor-community/admob');
    await AdMob.initialize(adInitOptions(cfg));
    return { AdMob, cfg };
  })().catch((e) => { console.warn('[ads] init', e); return null; });
  return readyP;
}

/** 광고를 보여 줄 수 있는지(스토어 앱 + 설정 켜짐) */
export async function adsAvailable() { return !!(await ready()); }

/**
 * 보상형 광고(끝까지 보면 보상). 돌려줌 { shown, rewarded, amount }.
 * 광고를 못 불렀거나 꺼져 있으면 { shown: false, rewarded: false } — 부르는 쪽은 보상을 주지 않는다.
 */
export async function showRewarded() {
  const r = await ready();
  if (!r) return { shown: false, rewarded: false };
  try {
    await r.AdMob.prepareRewardVideoAd(adRequest(r.cfg, 'rewarded'));
    const item = await r.AdMob.showRewardVideoAd();
    return { shown: true, rewarded: true, amount: item?.amount ?? 0 };
  } catch (e) { console.warn('[ads] rewarded', e); return { shown: false, rewarded: false }; }
}

/** 전면 광고(판과 판 사이 같은 쉬는 틈에만). 돌려줌 보여 줬는지 */
export async function showInterstitial() {
  const r = await ready();
  if (!r) return false;
  try {
    await r.AdMob.prepareInterstitial(adRequest(r.cfg, 'interstitial'));
    await r.AdMob.showInterstitial();
    return true;
  } catch (e) { console.warn('[ads] interstitial', e); return false; }
}
