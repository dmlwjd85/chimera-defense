// 서버 등수 순서(2026-12-09): 승률 높은 순 → 같으면 판 수 많은 순 → 승 많은 순 → 먼저 등록한 순. 한 판도 안 한 덱은 맨 뒤
export const rateOf = (e) => { const n = (e.w ?? 0) + (e.l ?? 0); return n ? (e.w ?? 0) / n : 0; };
export function rankLadder(list) {
  const games = (e) => (e.w ?? 0) + (e.l ?? 0);
  return [...(list ?? [])].sort((a, b) => (games(b) > 0) - (games(a) > 0) || rateOf(b) - rateOf(a) || games(b) - games(a) || (b.w ?? 0) - (a.w ?? 0) || (a.at ?? 0) - (b.at ?? 0))
    .map((e, i) => ({ ...e, rank: i + 1, rate: rateOf(e), games: games(e) }));
}
export const pct = (r) => `${Math.round(r * 1000) / 10}%`;
