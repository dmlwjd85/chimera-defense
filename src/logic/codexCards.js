// 도감 카드 그림: 3차본(2026-12-05, 영물 14 + 이야기 키메라 6) + 4차본(2026-12-05, 금와 + 황소개구리·기적·자동 키메라 99).
// 목록 칸은 이름판·다이아 없는 작은 그림(list, 192px), 자세히 화면은 이름판까지 있는 큰 카드(card, 512px).
// 카드가 없는 종(성체 단계·앞으로 새로 생길 키메라 등)은 null → 예전 그림을 그대로 씀.
// 그림은 도감을 열 때만 불러옴: 목록 그림은 '찾은 칸'만, 큰 카드는 칸을 누를 때 하나씩.
// 서비스 워커 미리 저장에서 뺌(tools/sw-precache.mjs의 assets/codex/).
export const CODEX_CARDS = {
  spirit: ['bear', 'tiger', 'fox', 'rabbit', 'rooster', 'crow', 'bison', 'wolf', 'eagle', 'bighorn', 'grasshopper', 'ant', 'dog', 'monkey', 'frog'],
  chimera: [
    'cheese_thief', 'bear_tiger', 'wolf_in_sheep', 'jackalope', 'thunderbird', 'phoenix', 'bullfrog',
    // 자동 키메라(같은 강·기적 이종)
    'auto_ant_bear', 'auto_fox_grasshopper', 'auto_bison_eagle', 'auto_eagle_frog', 'auto_eagle_monkey',
    'auto_ant_monkey', 'auto_bison_rabbit', 'auto_crow_rooster', 'auto_crow_tiger', 'auto_bison_rooster',
    'auto_frog_rooster', 'auto_crow_dog', 'auto_bear_fox', 'auto_bear_rabbit', 'auto_bear_bison', 'auto_bear_wolf',
    'auto_bear_bighorn', 'auto_bear_dog', 'auto_bear_monkey', 'auto_fox_tiger', 'auto_rabbit_tiger',
    'auto_bison_tiger', 'auto_tiger_wolf', 'auto_bighorn_tiger', 'auto_dog_tiger', 'auto_monkey_tiger',
    'auto_fox_rabbit', 'auto_bison_fox', 'auto_fox_wolf', 'auto_bighorn_fox', 'auto_dog_fox', 'auto_fox_monkey',
    'auto_rabbit_wolf', 'auto_dog_rabbit', 'auto_monkey_rabbit', 'auto_bison_wolf', 'auto_bighorn_bison',
    'auto_bison_dog', 'auto_bison_monkey', 'auto_dog_wolf', 'auto_monkey_wolf', 'auto_bighorn_dog',
    'auto_bighorn_monkey', 'auto_ant_grasshopper', 'auto_dog_monkey', 'auto_bear_rooster', 'auto_bear_crow',
    'auto_bear_eagle', 'auto_bear_frog', 'auto_bear_grasshopper', 'auto_rooster_tiger', 'auto_eagle_tiger',
    'auto_frog_tiger', 'auto_grasshopper_tiger', 'auto_ant_tiger', 'auto_fox_rooster', 'auto_eagle_fox',
    'auto_fox_frog', 'auto_ant_fox', 'auto_rabbit_rooster', 'auto_crow_rabbit', 'auto_eagle_rabbit',
    'auto_frog_rabbit', 'auto_grasshopper_rabbit', 'auto_ant_rabbit', 'auto_rooster_wolf', 'auto_bighorn_rooster',
    'auto_grasshopper_rooster', 'auto_ant_rooster', 'auto_dog_rooster', 'auto_monkey_rooster', 'auto_bison_crow',
    'auto_crow_wolf', 'auto_bighorn_crow', 'auto_crow_frog', 'auto_crow_grasshopper', 'auto_ant_crow',
    'auto_crow_monkey', 'auto_bison_grasshopper', 'auto_ant_bison', 'auto_eagle_wolf', 'auto_frog_wolf',
    'auto_grasshopper_wolf', 'auto_ant_wolf', 'auto_bighorn_eagle', 'auto_eagle_grasshopper', 'auto_ant_eagle',
    'auto_dog_eagle', 'auto_bighorn_frog', 'auto_bighorn_grasshopper', 'auto_ant_bighorn', 'auto_frog_grasshopper',
    'auto_ant_frog', 'auto_dog_frog', 'auto_frog_monkey', 'auto_dog_grasshopper', 'auto_grasshopper_monkey',
    'auto_ant_dog',
  ],
};

const KINDS = { spirits: 'spirit', chimeras: 'chimera' };

/** kind: 'spirit' | 'chimera', size: 'list' | 'card' → 그림 경로(없으면 null) */
export function codexCardPath(kind, id, size = 'card') {
  if (!CODEX_CARDS[kind]?.includes(id) || (size !== 'list' && size !== 'card')) return null;
  return `assets/codex/${size}/${kind}-${id}.webp`;
}

/** Phaser 텍스처 이름(없으면 null) */
export function codexCardKey(kind, id, size = 'card') {
  return codexCardPath(kind, id, size) ? `codex-${size}-${kind}-${id}` : null;
}

/** 탭을 열 때 불러올 목록 그림 [텍스처 이름, 경로]. found(찾은 id 모음)를 주면 찾은 칸만(못 찾은 칸은 실루엣이라 필요 없음). 큰 카드는 누를 때 따로 불러옴 */
export function codexCardsForTab(tab, found = null) {
  const kind = KINDS[tab];
  if (!kind) return [];
  const has = found ? (id) => (found.has ? found.has(id) : found.includes(id)) : () => true;
  return CODEX_CARDS[kind].filter(has).map((id) => [codexCardKey(kind, id, 'list'), codexCardPath(kind, id, 'list')]);
}

/** 큰 카드 하나 [텍스처 이름, 경로] (없으면 null) */
export function codexBigCard(kind, id) {
  const k = codexCardKey(kind, id, 'card');
  return k ? [k, codexCardPath(kind, id, 'card')] : null;
}
