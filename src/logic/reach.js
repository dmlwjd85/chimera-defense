// 동물마다 다른 사정거리(2026-12-25 사용자 "동물마다 사정거리 넣어줘. 사정거리에 따라 다가가야 하는 거리가 달라지는거지").
// 값은 config.gauntlet.reach 한 곳(칸). 1칸 = 전장에서 tile px. 숫자만(Phaser 없음, 시험 tests/reach.test.js)
//  쏘는 동물: 표적이 이 거리 안에 들어올 때까지 걸어가서 쏨 · 때리는 동물: 닿는 자리에서 긴 만큼 더 떨어져 침
const DEF = { tile: 70, species: {}, grow: {}, melee: 1.3, far: 4.2, plus: 0.6, enemy: {} };
const cfgOf = (data) => ({ ...DEF, ...(data?.config?.gauntlet?.reach ?? {}) });
const round1 = (n) => Math.round(n * 10) / 10;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
/** 이보다 길면 쏘는 거리(때리는 동물은 모두 이 아래) */
export const MELEE_MAX = 2;

/** 우리 동물(과 덱 대결 상대 동물)의 사정거리(칸) */
export function reachOf(u, data) {
  const c = cfgOf(data), far = (u?.stats?.range ?? u?.range ?? 1) > 1, of = (id) => c.species[id] ?? null;
  if (u?.copy) return u.copy.ranged ? c.far : c.melee;   // 변신한 슬라임: 따라 한 적처럼
  const ids = u?.parts?.length ? u.parts : [u?.speciesId ?? u?.id], all = ids.map(of).filter((n) => n != null);
  const same = all.filter((n) => (n > MELEE_MAX) === far);   // 섞인 동물은 제 싸움 방식(쏘기·때리기)에 맞는 부모 가운데 가장 긴 쪽
  const base = same.length ? Math.max(...same) : far ? c.far : c.melee;
  if (!far) return round1(base);
  const born = data?.unitById?.[u?.speciesId]?.range ?? 1, more = born > 1 ? Math.max(0, (u?.stats?.range ?? born) - born) : 0;   // 유물·특성의 '사거리 +1'
  return round1(base + (u?.kind === 'chimera' ? 0 : c.grow[u?.stage] ?? 0) + more * c.plus);   // 쏘는 동물은 자랄수록 조금 더 멀리
}
/** 마계 적의 사정거리(칸). a = 덱 대결 상대라면 그 동물 정보 */
export function foeReach(e, data) {
  const c = cfgOf(data), d = data?.enemyById?.[e?.id];
  if (d?.animal || d?.chimera) return reachOf({ speciesId: d.animal ?? d.chimera.id, parts: d.chimera?.parts, kind: d.chimera ? 'chimera' : 'base', stage: d.stage, range: e.ranged ? 3 : 1 }, data);
  return c.enemy[e?.skin ?? e?.id] ?? c.enemy[e?.id] ?? (e?.ranged ? c.far : c.melee);
}
export const reachPx = (tiles, data) => tiles * cfgOf(data).tile;
/** 때리는 동물이 닿는 자리보다 더 떨어져 치는 px(발톱 바람·뿔이 메우는 만큼만) */
export const meleeExtra = (tiles) => clamp((tiles - 1) * 18, 0, 14);
/** 쏘는 동물이 전선에서 물러서 있는 거리(가운데에서 px): 맞붙은 적(가운데 너머 84px)이 사정거리 끝에 걸리는 자리 */
export const standOff = (px, front = 84) => clamp(px - front - 18, 112, 272);
/**
 * 표적이 사정거리 안에 들어오는 가장 먼 자리의 x. 지금 자리에서 이미 닿으면 null.
 * dir 1 = 오른쪽 표적 · line = 전선(가운데) x — 제 편 탱커가 선 자리(전선 뒤 behind px)보다 앞으로는 안 나감
 */
export function closeInX(x, targetX, px, dir, line, behind = 58) {
  const want = targetX - dir * (px - 8), stop = line - dir * behind, goal = dir > 0 ? Math.min(want, stop) : Math.max(want, stop);
  return (goal - x) * dir > 0 ? goal : null;
}
export const reachText = (tiles) => `${tiles}칸`;
