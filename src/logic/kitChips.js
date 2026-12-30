// 정비 창에 보일 스킬 칩 고르기(순수 계산)
/** 칩으로 보일 줄: 여덟 칸까지. 키메라의 잠긴 둘째 패시브는 빼고, 넘치면(진키메라) 패시브를 뺌 — 자세히에는 모두 나옴 */
export function chipRows(rows, max = 8) {
  const L = rows.filter((r) => !(r.slot === 'P' && r.locked && rows.some((q) => q.slot === 'P' && !q.locked)));
  return (L.length > max ? L.filter((r) => r.slot !== 'P') : L).slice(0, max);
}
