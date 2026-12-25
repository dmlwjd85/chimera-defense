// 보스 기본 공격을 여러 가지로(2026-12-25 "단일 공격과 범위공격이 다양하게"). 값은 config.gauntlet.bossMoves[보스].
// 차례(order)대로 나가므로 단일과 범위가 번갈아 나오고, 셋째 단계로 갈수록(angry) 범위 공격이 잦아짐. 주사위를 굴리지 않아 다른 무작위에 영향 없음.
// 범위 공격은 피해를 나눠 줌: 앞에서 맞는 친구는 dmg배, 나머지는 side배를 여럿이 나눠 가짐(한 마리에 cap배까지) → 한 대의 피해 합이 단일과 비슷함.
const col = (u) => Math.floor((u.seat ?? 0) / 3), lane = (u) => (u.seat ?? 0) % 3;

export const bossMoveBook = (data, id) => data?.config?.gauntlet?.bossMoves?.[id] ?? null;

/** 다음 공격 하나를 꺼냄. 없는 보스면 null(예전 그대로 단일 공격) */
export function nextBossMove(data, e) {
  const book = bossMoveBook(data, e.id);
  if (!book?.order?.length) return null;
  const list = (e.raid?.phase ?? (e.phase2 ? 1 : 0)) >= 1 && book.angry?.length ? book.angry : book.order;
  const n = e.moveN ?? 0; e.moveN = n + 1;
  const id = list[n % list.length], mv = book.moves?.[id];
  return mv ? { id, ...mv } : null;
}

/** 범위 공격에 함께 맞는 친구와 피해 배수. near = 맞은 친구와 붙은 자리, front = 맨 앞줄, all = 모두 */
export function splashOf(mv, main, live, row = lane) {
  if (!mv?.area) return [];
  const rest = live.filter((u) => u !== main && u.seat != null);
  const first = rest.length || main ? Math.min(...[main, ...rest].filter((u) => u?.seat != null).map(col)) : 0;
  const hit = mv.area === 'near' ? rest.filter((u) => main?.seat != null && Math.abs(col(u) - col(main)) <= 1 && Math.abs(row(u) - row(main)) <= 1)
    : mv.area === 'front' ? rest.filter((u) => col(u) === first) : rest;
  const k = hit.length ? Math.min(mv.cap ?? 0.4, (mv.side ?? 0.5) / hit.length) : 0;
  return hit.map((u) => ({ u, k }));
}
