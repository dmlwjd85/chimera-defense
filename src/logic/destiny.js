// 시안 1 「운명의 짝」: 이번 판에 가장 가까운 진키메라 하나를 골라 어디까지 왔는지 셈. 확률과 규칙은 그대로, 길만 보여 줌.
import { pairKey } from './data.js';
export const guideOn = (data) => data?.config?.meet?.guide === true;
const LEFT = { young: 2, teen: 1, adult: 0 }, NONE = 3.2;
const mine = (s) => [...s.field, ...s.bench].filter((u) => u && u.kind === 'base' && !u.companion && !u.legend);
/** 한 쪽: 영물이 되려면 어른 둘. dots = 어른(0~2), kids = 크는 중, need = 더 데려와야 하는 수 */
export function halfOf(state, id) {
  const L = mine(state).filter((u) => u.speciesId === id), spirit = L.find((u) => u.stage === 'spirit');
  if (spirit) return { id, spirit: true, dots: 2, kids: 0, need: 0, left: 0 };
  const g = L.map((u) => LEFT[u.stage]).sort((a, b) => a - b).slice(0, 2), dots = g.filter((x) => !x).length;
  return { id, spirit: false, dots, kids: g.length - dots, need: 2 - g.length, left: g.reduce((a, b) => a + b, 0) + (2 - g.length) * NONE };
}
/** 목표 짝. 고른 것이 있으면 그것, 없으면 남은 일이 가장 적은 짝(조금 나은 짝이 생겼다고 자꾸 바뀌지 않게 1.5만큼 버팀) */
export function destinyOf(state, data) {
  if (!guideOn(data) || state.duel) return null;
  const half = {}, H = (id) => (half[id] ??= halfOf(state, id)), pool = [...new Set([...state.pool, ...mine(state).map((u) => u.speciesId)])];
  const view = (a, b) => { const r = data.recipeByPair[pairKey(a, b)]; return r && a !== b ? { ids: [a, b], halves: [H(a), H(b)], recipe: r, left: H(a).left + H(b).left, ready: H(a).spirit && H(b).spirit } : null; };
  const now = state.destiny && view(...state.destiny.ids); if (now && state.destiny.mine) return now;
  let best = null; for (let i = 0; i < pool.length; i++) for (let j = i + 1; j < pool.length; j++) { const v = view(pool[i], pool[j]); if (v && (!best || v.left < best.left)) best = v; }
  if (now && (!best || best.left > now.left - 1.5)) return now;
  if (best) state.destiny = { ids: best.ids }; return best;
}
/** 다음으로 가까운 짝으로 바꾸기(누를 때마다 차례로) */
export function nextDestiny(state, data) {
  const now = destinyOf(state, data), pool = state.pool.filter((id) => data.unitById[id]), L = [];
  for (let i = 0; i < pool.length; i++) for (let j = i + 1; j < pool.length; j++) if (data.recipeByPair[pairKey(pool[i], pool[j])]) L.push([pool[i], pool[j], halfOf(state, pool[i]).left + halfOf(state, pool[j]).left]);
  L.sort((a, b) => a[2] - b[2]); const k = L.findIndex((x) => now && x[0] === now.ids[0] && x[1] === now.ids[1]), n = L[(k + 1) % Math.min(6, L.length)]; if (n) state.destiny = { ids: [n[0], n[1]], mine: true }; return destinyOf(state, data);
}
/** 지금 더 데려와야 하는 종(많이 모자란 쪽부터) */
export const destinyWants = (state, data) => (destinyOf(state, data)?.halves ?? []).filter((h) => h.need > 0).sort((a, b) => b.need - a.need).map((h) => h.id);
/** 사람이 찜을 직접 고르지 않았으면 모자란 종을 저절로 찜 */
export function destinyWish(state, data) {
  if (!guideOn(data) || state.duel) return; const w = destinyWants(state, data)[0] ?? null;
  if (state.wish && state.wish !== state.autoWish) return; state.wish = state.autoWish = w && state.pool.includes(w) ? w : null;
}
