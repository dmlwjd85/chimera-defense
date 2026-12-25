// 어디서든 🏠(처음 화면) 버튼: 보여줄지, 나갈 때 오버레이를 끄지 않는지.
// 하드코어는 한 번 지면 결과 화면으로 바로 가므로, 여기서 🏠을 누르면 버튼이 사라지던 문제가 잘 드러난다.

/** 🏠를 숨길 화면. 연전(하드코어 포함)·정비·결과·지도에서는 보여야 함. */
export const HOME_HIDE = new Set(['Boot', 'Title', 'Opening']);

/** activeKeys = 지금 켜진 장면 이름(HomeOverlay 제외하거나 포함해도 됨). */
export function homeBtnVisible(activeKeys) {
  const keys = (activeKeys ?? []).filter((k) => k !== 'HomeOverlay');
  return keys.length > 0 && !keys.some((k) => HOME_HIDE.has(k));
}

/**
 * 처음 화면으로 돌아가기.
 * Phaser의 scene.start('Title')은 *지금 이 장면*을 끄므로, HomeOverlay 안에서 부르면
 * 🏠 오버레이가 꺼지고 다음 판부터 버튼이 영영 안 보인다.
 * scene.run은 대상만 켜고 지금 장면은 유지한다.
 *
 * @param {object} sc  Phaser ScenePlugin 비슷한 객체({ stop, start, run, bringToTop })
 * @param {string[]} activeKeys
 */
export function leaveHome(sc, activeKeys) {
  for (const k of activeKeys ?? []) {
    if (k !== 'HomeOverlay') sc.stop(k);
  }
  sc.run('Title');
  sc.bringToTop?.();
}

/** ⏸ 잠시 멈춤을 쓸 수 있는 때: 교전이 돌아가는 중(끝났거나 나가는 중·다른 창이 떠 있으면 안 됨). */
export function canPause({ phase, result, leaving, modal } = {}) {
  return phase === 'fight' && !result && !leaving && !modal;
}

/** 왼쪽 위 음악 단추를 숨길 화면. 전투(연전·예전 전투)는 아래 칸 단추만 쓰고, 로딩·오프닝은 이야기를 가리지 않게. */
export const MUSIC_OVERLAY_HIDE = new Set(['Boot', 'Opening', 'Gauntlet', 'Pro', 'Battle']);

/** 왼쪽 위 음악 단추를 보여줄지(HomeOverlay). 전투 중에는 숨김. */
export function musicOverlayVisible(activeKeys) {
  const keys = (activeKeys ?? []).filter((k) => k !== 'HomeOverlay');
  return keys.length > 0 && !keys.some((k) => MUSIC_OVERLAY_HIDE.has(k));
}

/** 전체화면 단추를 숨길 화면. 로딩·오프닝은 이야기를 가리지 않게, 예전 전투는 그 자리에 금화 글자가 있음. */
export const FS_HIDE = new Set(['Boot', 'Opening', 'Battle']);

/** 전체화면 단추 자리. 처음 화면은 '게임 안내' 옆에 글자까지, 나머지는 🏠 · 음악(전투는 ⏸) 다음 칸에 아이콘만. 없으면 null */
export function fsOverlayPos(activeKeys) {
  const keys = (activeKeys ?? []).filter((k) => k !== 'HomeOverlay');
  if (!keys.length || keys.some((k) => FS_HIDE.has(k))) return null;
  return keys.includes('Title') ? { x: 317, y: 30, w: 168, h: 44, label: true } : { x: 130, y: 30, w: 44, h: 40, label: false };
}

/** 왼쪽 위 음악 단추 자리. 집 단추가 있으면 그 옆(⏸ 자리 — 전투에서는 이 단추를 숨기므로 겹치지 않음), 제목 화면은 집 단추 자리. */
export function musicOverlayPos(activeKeys) {
  return homeBtnVisible(activeKeys) ? { x: 80, y: 30 } : { x: 30, y: 30 };
}
