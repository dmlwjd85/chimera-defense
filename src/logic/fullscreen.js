// 전체화면 단추(2026-12-25): 이 기기에서 전체화면을 켤 수 있는지, 지금 켜져 있는지, 켜고 끄기.
// 웹 주소로 열었을 때만 쓴다. 스토어 앱과 '홈 화면에 추가'로 연 앱은 처음부터 전체 화면이라 단추가 없다.
// 단, 다른 사이트(비춤 놀이터) 안에 들어 있을 때는 앱으로 열었어도 위에 ✕·주소 줄이 생기므로 단추를 보여 준다(2026-12-25 갤럭시 탭).
// 아이폰 브라우저는 게임을 전체화면으로 띄우는 기능이 없어(아이패드는 됨) 처음 화면에서 '홈 화면에 추가' 방법을 알려 준다.
import { isNativeApp } from './nativeApp.js';

const media = (win, q) => !!win?.matchMedia?.(q)?.matches;

/** 지금 우리가 켠 전체화면인지 */
export const fullscreenOn = (doc = globalThis.document) => !!(doc?.fullscreenElement || doc?.webkitFullscreenElement);

/** 홈 화면·바탕화면에 설치한 앱으로 열었는지. 전체화면 단추로 켠 때는 설치한 앱으로 치지 않는다. */
export function installedApp(win = globalThis.window) {
  if (win?.navigator?.standalone === true || media(win, '(display-mode: standalone)')) return true;
  return media(win, '(display-mode: fullscreen)') && !fullscreenOn(win?.document);
}

/** 다른 사이트 안(iframe)에 들어 있는지. 설치한 게임 앱을 열어도 비춤 놀이터로 옮겨 가 그 안에서 돌아감 */
export function framed(win = globalThis.window) {
  try { return !!win?.top && win.top !== win; } catch { return true; }
}

/** 브라우저가 전체화면을 켜 주는지(다른 사이트 안에 들어 있으면 그 사이트가 허락했는지까지) */
export function fullscreenSupported(doc = globalThis.document) {
  const el = doc?.documentElement;
  return !!(el?.requestFullscreen && doc.fullscreenEnabled) || !!(el?.webkitRequestFullscreen && doc.webkitFullscreenEnabled);
}

/**
 * 단추를 어떻게 할지.
 *  'hide' 필요 없음(앱) · 'on' 켜져 있음 → 끄기 단추 · 'off' 켤 수 있음 → 켜기 단추
 *  'iphone' 켤 수 없음 → 처음 화면에서 방법만 · 'other' 켤 수 없음 → 단추는 어디서나 보이고 누르면 방법을 알려 줌
 */
export function fullscreenState(win = globalThis.window, native = isNativeApp()) {
  if (!win?.document || native) return 'hide';
  if (fullscreenOn(win.document) || win.bichumScreen?.on) return 'on';
  if (!framed(win) && installedApp(win)) return 'hide';
  if (fullscreenSupported(win.document) || win.bichumScreen) return 'off';
  return /iPhone|iPod/.test(win.navigator?.userAgent ?? '') ? 'iphone' : 'other';
}

/** 켜고 끌 수 있는 상태인지(안내만 하는 상태는 아님) */
export const canToggle = (state) => state === 'on' || state === 'off';

/** 처음 화면 말고도 어디서나 단추를 보일 상태인지 */
export const everywhere = (state) => state !== 'hide' && state !== 'iphone';

/**
 * 켜기/끄기. 반드시 손을 뗄 때(pointerup) 바로 불러야 한다: 브라우저는 누르는 순간(touchstart)에는 허락하지 않는다.
 * 켜지면 폰을 가로로 고정해 본다(안 되는 기기는 그냥 넘어감). 돌려줌 = 됐는지
 */
export async function toggleFullscreen(win = globalThis.window) {
  const doc = win.document, el = doc.documentElement;
  try {
    if (fullscreenOn(doc)) { await (doc.exitFullscreen ?? doc.webkitExitFullscreen).call(doc); return true; }
    // 놀이터 자체가 이미 전체화면이면 그 창에서 해제해야 한다. 안쪽 창에서 또 켜지 않는다.
    if (win.bichumScreen && (win.bichumScreen.on || !fullscreenSupported(doc))) return await win.bichumScreen.toggle();
    if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
    else await el.webkitRequestFullscreen();
  } catch { return false; }
  try { await win.screen?.orientation?.lock?.('landscape'); } catch { /* 컴퓨터·아이패드는 화면 고정이 없음 */ }
  return true;
}
