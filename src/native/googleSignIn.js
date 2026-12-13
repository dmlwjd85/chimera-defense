// 스토어 앱 안의 구글 계정 로그인(@capgo/capacitor-social-login · 안드로이드 Credential Manager).
// 폰에 들어 있는 구글 계정(플레이 스토어에서 쓰는 그 계정)을 골라 한 번 누르면 들어간다. 웹의 '구글로 들어가기'와 같은 계정이라
// 계정 저장(Firebase)이 그대로 이어진다. 앱 안 웹뷰에서는 웹 방식(팝업)이 막혀 있어 이 길만 된다.
// 어린이도 대상인 앱이라, 나이 확인을 지난 사람에게만 보여 준다(src/logic/nativeApp.js googleSignInAllowed).
import { isNativeApp, googleSignInAllowed } from '../logic/nativeApp.js';
import { loadStoreConfig } from './appConfig.js';

/** 앱 안에서 '구글로 들어가기'를 보여 줄지. adult: 나이 확인 화면에서 어린이가 아니라고 답했는지 */
export async function nativeGoogleAvailable({ adult = false } = {}) {
  if (!isNativeApp()) return false;
  return googleSignInAllowed(await loadStoreConfig(), { adult });
}

let initP = null;
/** 구글 계정을 고르게 하고 ID 토큰을 돌려줌(Firebase에 넘겨 로그인). 취소·실패면 던짐 */
export async function nativeGoogleIdToken() {
  const cfg = await loadStoreConfig();
  const { SocialLogin } = await import('@capgo/capacitor-social-login');
  initP ??= SocialLogin.initialize({ google: { webClientId: cfg.googleSignIn.webClientId, skipAuthOnlyAuthorizationAfterSignIn: true } });
  await initP;
  const res = await SocialLogin.login({ provider: 'google', options: {} });
  const idToken = res?.result?.idToken;
  if (!idToken) throw Object.assign(new Error('no id token'), { code: 'auth/native-no-token' });
  return idToken;
}
