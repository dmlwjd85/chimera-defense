// 이어치기에 대해 물어보는 것들(화면·도감·패배 화면이 씀). 싸움을 바꾸지 않음. 규칙은 relay.js
import { elsOf, reactionOf, pairId, FAMS, starOf, relayCfg } from './relay.js';

/** 이 덱(종 이름이나 동물 목록)으로 낼 수 있는 반응: { list: [{ r, pairs: [[a, b]] }], fams: { 갈래: 수 } } */
export function deckReacts(data, team) {
  const U = team.map((x) => (typeof x === 'string' ? { kind: 'base', speciesId: x, stats: data.unitById[x] } : x)).filter((u) => u && elsOf(u, data).length), by = new Map();
  for (let i = 0; i < U.length; i++) for (let j = i + 1; j < U.length; j++) for (const a of elsOf(U[i], data)) for (const b of elsOf(U[j], data)) { if (a === b) continue; const r = reactionOf(data, a, b); if (!r) continue; const q = by.get(r.id) ?? { r, pairs: [] }; if (q.pairs.length < 3) q.pairs.push([U[i], U[j]]); by.set(r.id, q); }
  const list = [...by.values()], fams = Object.fromEntries(FAMS.map((f) => [f, list.filter((q) => q.r.fam === f).length])); return { list, fams };
}
const nameOf = (data, u) => (u.kind === 'chimera' ? data.recipeById?.[u.speciesId]?.name : data.unitById[u.speciesId]?.name) ?? u.stats?.name ?? '';
/** 이 팀에서 그 갈래를 낼 짝 하나: { r, names } */
export function hitsPair(data, team, fam) { const q = deckReacts(data, team).list.find((x) => x.r.fam === fam); return q ? { r: q.r, names: q.pairs[0].map((u) => nameOf(data, u)) } : null; }
/** 보스의 약한 갈래(체력에 따라 바뀌면 지금 것) · 처음 것 */
export function tasteWeak(data, boss) { const B = data.reactions?.bosses?.[boss?.id]; if (!B) return null; const L = [].concat(B.weak), f = boss.maxHp ? boss.hp / boss.maxHp : 1; return L[Math.min(L.length - 1, Math.floor((1 - f) * L.length))]; }
/** 지금까지 알아낸 보스의 약점과 잘 버티는 것. known = save.tastes */
export function bossKnown(data, bossId, known = {}) {
  const B = data.reactions?.bosses?.[bossId]; if (!B) return null; const L = [].concat(B.weak); return { weak: L.map((f) => ({ fam: f, seen: known[bossId + ':' + f] > 0 })), resist: { fam: B.resist, seen: known[bossId + ':' + B.resist] < 0 }, hint: B.hint, all: L.every((f) => known[bossId + ':' + f] > 0) };
}
/** 도감 줄: 28가지와 공명. n = 써 본 횟수, stars */
export function reactBook(data, reacts = {}) {
  const row = (id, r, a, b) => ({ id, ...r, a, b, n: reacts[id] ?? 0, stars: starOf(data, reacts[id] ?? 0), next: relayCfg(data).stars.find((x) => x > (reacts[id] ?? 0)) ?? null });
  return Object.entries(data.reactions?.list ?? {}).map(([id, r]) => { const [a, b] = id.split('+'); return row(pairId(a, b), r, a, b); });
}
/** 이번 판에서 써 본 반응과 보스의 약점을 기록으로. 여러 번 불러도 한 번만 더함 */
export function keepReacts(save, s) {
  if (!save || !s) return; for (const [k, n] of Object.entries(s.reactRun ?? {})) { (save.reacts ??= {})[k] = (save.reacts[k] ?? 0) + n; } s.reactRun = {};
  for (const [k, v] of Object.entries(s.tasteRun ?? {})) (save.tastes ??= {})[k] = v; s.tasteRun = {};
}
