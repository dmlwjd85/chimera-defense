// 도감 카드 그림(3차본, 2026-12-05): 영물 14종 + 이야기 키메라 6종.
// 목록 칸은 이름판·다이아 없는 작은 그림(list, 192px), 자세히 화면은 이름판까지 있는 큰 카드(card, 512px).
// 카드가 없는 종(금와·황소개구리·자동 키메라·성체 단계 등)은 null → 예전 그림을 그대로 씀.
// 그림은 도감을 열 때만 불러오고, 서비스 워커 미리 저장에서 뺌(tools/sw-precache.mjs의 assets/codex/).
export const CODEX_CARDS = {
  spirit: ['bear', 'tiger', 'fox', 'rabbit', 'rooster', 'crow', 'bison', 'wolf', 'eagle', 'bighorn', 'grasshopper', 'ant', 'dog', 'monkey'],
  chimera: ['cheese_thief', 'bear_tiger', 'wolf_in_sheep', 'jackalope', 'thunderbird', 'phoenix'],
};

/** kind: 'spirit' | 'chimera', size: 'list' | 'card' → 그림 경로(없으면 null) */
export function codexCardPath(kind, id, size = 'card') {
  if (!CODEX_CARDS[kind]?.includes(id) || (size !== 'list' && size !== 'card')) return null;
  return `assets/codex/${size}/${kind}-${id}.webp`;
}

/** Phaser 텍스처 이름(없으면 null) */
export function codexCardKey(kind, id, size = 'card') {
  return codexCardPath(kind, id, size) ? `codex-${size}-${kind}-${id}` : null;
}

/** 탭에 필요한 [텍스처 이름, 경로] 목록: 신화급 탭은 영물 목록+큰 카드, 키메라 탭은 키메라 목록+큰 카드 */
export function codexCardsForTab(tab) {
  const kind = tab === 'spirits' ? 'spirit' : tab === 'chimeras' ? 'chimera' : null;
  if (!kind) return [];
  return CODEX_CARDS[kind].flatMap((id) => ['list', 'card'].map((s) => [codexCardKey(kind, id, s), codexCardPath(kind, id, s)]));
}
