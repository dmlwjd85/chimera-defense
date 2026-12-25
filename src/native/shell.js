// 스토어 앱(Capacitor) 안에서만 하는 일: 안드로이드 '뒤로' 단추, 돌아왔을 때 전체 화면 되돌리기.
// 웹에서는 아무것도 하지 않고, Capacitor 코드도 받지 않는다(앱 안에서만 import).
// 규칙은 src/logic/nativeApp.js, 앱 만드는 법은 docs/앱_스토어_빌드.md
import { isNativeApp, backAction } from '../logic/nativeApp.js';
import { isLoginOverlayOpen, closeLoginOverlay } from '../scenes/loginOverlay.js';

export async function initNativeShell(game) {
  if (!isNativeApp() || import.meta.env.MODE === 'android') return;
  const [{ App }, { SystemBars }] = await Promise.all([import('@capacitor/app'), import('@capacitor/core')]);

  const home = () => { const h = game.scene.getScene('HomeOverlay'); return h?.sys?.isActive() ? h : null; };
  const state = () => {
    const h = home();
    const keys = game.scene.getScenes(true).map((s) => s.scene.key);
    for (const k of ['Gauntlet', 'Pro']) if (h?.scene.isPaused(k)) keys.push(k);
    return { keys, overlayOpen: isLoginOverlayOpen(), askOpen: !!h?.ask, pauseOpen: !!h?.pauseUi, pausable: !!h?.pausable() };
  };

  await App.addListener('backButton', () => {
    const h = home();
    switch (backAction(state())) {
      case 'closeOverlay': closeLoginOverlay(); break;
      case 'closeAsk': h.closeAsk(); if (h.scene.isPaused(h.fightKey)) h.showPause(false); break;
      case 'resume': h.resumeGame(); break;
      case 'pause': h.pauseGame(); break;
      case 'home': h?.goHome(); break;
      case 'minimize': App.minimizeApp().catch(() => {}); break;
      default: break;
    }
  });

  // 다른 앱에 갔다 오면 위아래 막대가 다시 보일 수 있어 한 번 더 숨김(안드로이드 쪽 MainActivity도 같은 일을 함)
  await App.addListener('resume', () => { SystemBars.hide().catch(() => {}); });
}
