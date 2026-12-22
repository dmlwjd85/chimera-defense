// 스토어 앱(Capacitor로 포장한 안드로이드·아이폰 앱) 안에서 달라지는 규칙. 화면·플러그인 없이 시험할 수 있게 순수 함수만 둔다.
// 웹(깃허브 페이지·설치형 웹앱)에서는 isNativeApp()이 false라 아무것도 달라지지 않는다.

/** 스토어 앱 안에서 돌고 있는지. Capacitor가 웹뷰에 window.Capacitor를 넣어 준다(웹에는 없음). */
export function isNativeApp(w = globalThis.window) {
  try { return import.meta.env?.MODE === 'android' || !!w?.Capacitor?.isNativePlatform?.(); } catch { return false; }
}

/** 뒤로 단추로 나가지 않는 화면(로딩·오프닝은 끝까지 보게 둠) */
const BACK_IGNORE = new Set(['Boot', 'Opening']);

/**
 * 안드로이드 '뒤로' 단추를 눌렀을 때 할 일.
 *  - 'closeOverlay' 로그인 창 같은 화면 위 창 닫기
 *  - 'closeAsk'     '처음 화면으로 갈까요?' 물음 닫기
 *  - 'resume'       잠시 멈춤 풀기
 *  - 'pause'        교전 중이면 잠시 멈춤
 *  - 'minimize'     처음 화면이면 앱을 내려놓음(끄지 않음 — 진행은 그대로)
 *  - 'home'         그 밖의 화면이면 🏠와 같이 처음 화면으로(연전 중이면 한 번 물어봄)
 *  - 'none'         아무것도 안 함
 * @param {{ keys?: string[], overlayOpen?: boolean, askOpen?: boolean, pauseOpen?: boolean, pausable?: boolean }} s
 */
export function backAction({ keys = [], overlayOpen = false, askOpen = false, pauseOpen = false, pausable = false } = {}) {
  if (overlayOpen) return 'closeOverlay';
  if (askOpen) return 'closeAsk';
  if (pauseOpen) return 'resume';
  if (pausable) return 'pause';
  const on = keys.filter((k) => k !== 'HomeOverlay');
  if (!on.length || on.some((k) => BACK_IGNORE.has(k))) return 'none';
  if (on.includes('Title')) return 'minimize';
  return 'home';
}

/**
 * 앱에 넣을 때 빼도 되는 그림 파일인지(tools/app-trim.mjs).
 * BootScene은 그림 묶음(art-pack)을 읽으면 묶음에 든 그림은 묶음에서 꺼내 쓰고,
 * 묶음에서 뺀 예전 리그·한 장 그림(rig-·unit-)은 아예 받지 않는다. 그래서 그 원본 파일은 앱에서 쓰이지 않는다.
 * 묶음에 없는 그 밖의 그림은 원본 파일을 읽으므로 남겨야 한다.
 * @param {string} key   manifest.json의 그림 이름
 * @param {boolean} inPack 두 묶음(art-pack.json · art-pack-m.json) 모두에 들어 있는지
 */
export function rawArtUnused(key, inPack) {
  return inPack || /^(rig|unit)-/.test(key);
}

// ---------- 스토어 앱 설정(public/data/app.json): 광고 · 인앱결제 · 구글 계정 로그인 ----------
// 모두 꺼진 채로 시작한다. 켜는 법과 채울 값은 docs/앱_스토어_빌드.md

/**
 * app.json을 읽기 좋은 꼴로. 빠진 값은 '꺼짐'·'어린이 포함'(더 조심하는 쪽)으로 채운다.
 * childDirected: 어린이도 대상인 앱(2026-12-13 사용자 "어린이도 대상이야"). true면 광고는 늘 어린이용으로 요청하고,
 * 구글 계정 로그인은 나이 확인을 지난 사람에게만 보여 준다(구글 플레이 가족 정책).
 */
export function storeConfig(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const ads = r.ads ?? {}, pay = r.purchases ?? {}, g = r.googleSignIn ?? {};
  const str = (v) => (typeof v === 'string' ? v.trim() : '');
  return {
    childDirected: r.childDirected !== false,
    ads: {
      enabled: ads.enabled === true,
      testing: ads.testing !== false,
      units: { rewarded: str(ads.units?.rewarded), interstitial: str(ads.units?.interstitial) },
    },
    purchases: {
      enabled: pay.enabled === true,
      products: (Array.isArray(pay.products) ? pay.products : [])
        .map((p) => ({ id: str(p?.id), consumable: p?.consumable === true }))
        .filter((p) => p.id),
    },
    googleSignIn: { enabled: g.enabled === true, webClientId: str(g.webClientId) },
  };
}

/** 광고 도구를 켤 때 주는 값. 어린이 포함 앱이면 어린이용 취급 + 모든 연령 광고만. */
export function adInitOptions(cfg) {
  if (!cfg.childDirected) return {};
  return { tagForChildDirectedTreatment: true, tagForUnderAgeOfConsent: true, maxAdContentRating: 'General' };
}

/**
 * 광고 한 편을 부를 때 주는 값. kind = 'rewarded' | 'interstitial'.
 * 시험 중이거나 광고 단위 ID를 아직 안 넣었으면 구글 시험 광고(수익 없음). 어린이 포함 앱이면 맞춤 광고를 끔(npa).
 * 광고를 꺼 뒀으면 null.
 */
export function adRequest(cfg, kind) {
  if (!cfg.ads.enabled) return null;
  const adId = cfg.ads.units[kind] ?? '';
  return { adId, isTesting: cfg.ads.testing || !adId, npa: cfg.childDirected, immersiveMode: true };
}

/**
 * 앱 안에서 '구글로 들어가기'를 보여 줄지.
 * 어린이 포함 앱에서는 나이 확인 화면을 지나 어린이가 아니라고 답한 사람(adult === true)에게만.
 * 나이 확인 화면은 아직 없으므로(adult를 주는 곳이 없음) 지금은 어린이 포함 앱에서 늘 숨는다.
 */
export function googleSignInAllowed(cfg, { adult = false } = {}) {
  if (!cfg.googleSignIn.enabled || !cfg.googleSignIn.webClientId) return false;
  return !cfg.childDirected || adult === true;
}
