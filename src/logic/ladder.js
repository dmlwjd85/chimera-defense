// 서버 등수 순서(2026-12-25 점수로 바꿈): 이기면 +10 · 지면 −4(0 아래로는 안 내려감). 점수 → 승률 → 판 수 → 먼저 등록한 순. 한 판도 안 한 덱은 맨 뒤
//  예전엔 승률 순이라 한 판 이기고 멈추는 게 1위였음. 이제 많이 겨룰수록 오름
export const POINT = { win: 10, lose: 4 };
export const pointsOf = (e) => Math.max(0, (e.w ?? 0) * POINT.win - (e.l ?? 0) * POINT.lose);
export const rateOf = (e) => { const n = (e.w ?? 0) + (e.l ?? 0); return n ? (e.w ?? 0) / n : 0; };
export function rankLadder(list) {
  const games = (e) => (e.w ?? 0) + (e.l ?? 0);
  return [...(list ?? [])].sort((a, b) => (games(b) > 0) - (games(a) > 0) || pointsOf(b) - pointsOf(a) || rateOf(b) - rateOf(a) || games(b) - games(a) || (a.at ?? 0) - (b.at ?? 0))
    .map((e, i) => ({ ...e, rank: i + 1, rate: rateOf(e), points: pointsOf(e), games: games(e) }));
}
export const pct = (r) => `${Math.round(r * 1000) / 10}%`;
/** 복수전 목록: 내 덱을 이긴 도전자(등수에 덱이 있는 사람만), 한 사람 한 줄. done = 오늘 이미 도전함, paid = 진 뒤에 되갚음은 따로 안 셈 */
export function revengeList(fights, ranked, tried = new Set()) {
  const by = new Map();
  for (const f of fights ?? []) { const e = ranked.find((x) => x.uid === f.by); if (!e) continue; const r = by.get(f.by) ?? { ...e, lost: 0, held: 0, day: f.day }; if (f.win) r.held++; else r.lost++; by.set(f.by, r); }
  return [...by.values()].filter((r) => r.lost > 0).sort((a, b) => tried.has(a.uid) - tried.has(b.uid) || b.day - a.day || b.lost - a.lost);
}
