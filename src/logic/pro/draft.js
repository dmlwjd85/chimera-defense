// 밴픽(2026-12-26): 덱 여섯 + 후보 둘이 선수 명단. 서로 하나씩 금지하고 번갈아 다섯을 고름(1-2-2-2-2-1). 고른 것마다 초반 싸움·한타·성장·기습이 막대로 보임.
import { KIT, SPECIES } from './kit.js';
import { rnd } from './sim.js';
export const ORDER = [0, 1, 1, 0, 0, 1, 1, 0, 0, 1], NEED = 5;
const HIRE = ['bear', 'rabbit', 'crow', 'dog', 'fox', 'rooster', 'ant', 'eagle', 'monkey', 'bison'];   // 명단이 모자라면 부르는 용병
/** 선수 명단(6~8). 덱이 적으면 용병으로 채움 → [{ id, hire }] */
export function roster(deck, bench = []) { const out = [...new Set([...deck, ...bench])].filter((id) => KIT[id]).slice(0, 8).map((id) => ({ id, hire: false })); for (const id of HIRE) if (out.length < 6 && !out.some((o) => o.id === id)) out.push({ id, hire: true }); return out; }
/** 먼저 고르는 쪽은 씨앗으로 */
export const makeDraft = (pools, seed, prey = {}) => ({ pools, prey, seed: seed | 0, first: (seed >>> 0) % 2, bans: [null, null], picks: [[], []], n: 0 });
export const turnOf = (d) => (d.bans.some((b) => b == null) ? 'ban' : d.n < ORDER.length ? (ORDER[d.n] + d.first) % 2 : null);
export const openOf = (d, s) => d.pools[s].map((p) => p.id).filter((id) => id !== d.bans[1 - s] && !d.picks[s].includes(id));
/** side가 상대 명단에서 하나 금지(둘 다 고르면 함께 공개) */
export function ban(d, side, id) { if (d.bans[side] != null || !d.pools[1 - side].some((p) => p.id === id)) return false; d.bans[side] = id; return true; }
export function pick(d, id) { const s = turnOf(d); if (s !== 0 && s !== 1) return false; if (!openOf(d, s).includes(id)) return false; d.picks[s].push(id); d.n++; return true; }
const has = (ids, f) => ids.filter((i) => f(KIT[i])).length;
/** 팀의 힘(0~1): 라인전 · 한타 · 성장 · 기습. 한타는 앞줄과 서포터가 있어야 제힘 */
export function teamStats(ids) { if (!ids.length) return { lane: 0, fight: 0, late: 0, gank: 0 }; const av = (k) => ids.reduce((a, i) => a + KIT[i][k], 0) / ids.length / 5, t = has(ids, (k) => k.job === 'tank'), a = has(ids, (k) => k.job === 'aid'), d = has(ids, (k) => k.job === 'deal'), full = ids.length >= 5, miss = full ? (t ? 0 : 0.18) + (a ? 0 : 0.12) + (d >= 2 ? 0 : 0.15) : 0; return { lane: av('lane'), fight: Math.max(0.1, av('fight') - miss), late: av('late'), gank: av('gank') }; }
export function teamNote(ids) { const t = has(ids, (k) => k.job === 'tank'), a = has(ids, (k) => k.job === 'aid'), d = has(ids, (k) => k.job === 'deal'); return !t ? '앞을 막아 줄 탱커가 없어요' : !a ? '살려 줄 서포터가 없어요' : d < 2 ? '때려 줄 딜러가 모자라요' : null; }
/** 이 동물을 지금 고르면 얼마나 좋은가 */
export function pickScore(d, side, id) {
  const K = KIT[id], me = d.picks[side], foe = d.picks[1 - side], left = NEED - me.length, need = (j) => (has(me, (k) => k.job === j) ? 0 : 1); let s = (K.lane + K.fight * 1.3 + K.late * 0.8 + K.gank * 0.5) * 0.35;
  if (K.job === 'tank') s += need('tank') * (left <= 2 ? 6 : 2.2) - has(me, (k) => k.job === 'tank') * 1.4; if (K.job === 'aid') s += need('aid') * (left <= 2 ? 5 : 1.8) - has(me, (k) => k.job === 'aid') * 2.4; if (K.job === 'deal') s += (has(me, (k) => k.job === 'deal') < 2 ? 1.6 : 0) - Math.max(0, has(me, (k) => k.job === 'deal') - 2) * 1.2;
  for (const e of foe) { if (d.prey[id]?.[e]) s += 1.7; if (d.prey[e]?.[id]) s -= 1.4; } if (K.role !== '포킹' && me.some((m) => KIT[m].role === K.role)) s -= 0.4; return s;
}
export const suggest = (d, side) => { const L = openOf(d, side); return L.length ? L.reduce((a, b) => (pickScore(d, side, b) > pickScore(d, side, a) ? b : a)) : null; };
/** 상대 명단에서 가장 골치 아픈 동물 */
export function suggestBan(d, side) { const mine = d.pools[side].map((p) => p.id), L = d.pools[1 - side].map((p) => p.id), f = (id) => { const K = KIT[id]; return K.fight * 1.2 + K.late + K.gank * 0.6 + mine.reduce((a, m) => a + (d.prey[id]?.[m] ? 1.2 : 0) - (d.prey[m]?.[id] ? 0.9 : 0), 0) - (L.filter((x) => KIT[x].job === K.job).length <= 1 ? -2 : 0); }; return L.reduce((a, b) => (f(b) > f(a) ? b : a)); }
export function cpuBan(d, side) { const R = { seed: d.seed ^ 0x51ab }, L = d.pools[1 - side].map((p) => p.id), b = suggestBan(d, side), r = rnd(R) < 0.7 ? b : L[Math.floor(rnd(R) * L.length)]; return r; }
export function cpuChoose(d, side) { const R = { seed: d.seed ^ (d.n * 7919 + 13) }, L = openOf(d, side).map((id) => [pickScore(d, side, id) + rnd(R) * 1.1, id]).sort((a, b) => b[0] - a[0]); return L[0]?.[1] ?? null; }
export const allSpecies = SPECIES;
