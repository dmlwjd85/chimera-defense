// 졸개 갈래(2026-12-25 "일반 적들 종류 좀 더 넣고"): 새 졸개는 enemies.json에 like(원래 졸개)를 적어 둠.
// 규칙(돌파·지킴이·낚아채기·먹이사슬…)은 원래 졸개 것을 그대로 따르고, 이름·그림·몸·속성만 다름 → 종류가 늘어도 난이도는 그대로.
// 난이도마다(2026-12-25 "적당히 섞되 난이도가 올라갈 때 새로운 몬스터를 보는 재미"): 표는 config.gauntlet.foeMix 한 곳.
//  · debut  난이도마다 처음 나오는 새 졸개. 앞 난이도의 새 졸개도 계속 섞여 나옴(그 졸개의 고향 = stages.json의 cast에서 더 자주)
//  · look   변종: 같은 졸개가 색·속성·덩치가 달라져 나옴. 어려울수록 자주, 가짓수도 늘어남
// 여기서 뽑는 것은 모두 해시로(규칙의 난수 state.rng를 안 씀) → 같은 씨앗의 싸움 차례는 그대로.
export const TIERS = ['normal', 'hard', 'hardcore', 'god'];
const rankOf = (tier) => Math.max(0, TIERS.indexOf(tier));
const mixOf = (data) => data?.config?.gauntlet?.foeMix ?? {};
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ (h >>> 13)) >>> 0; };

/** 규칙을 따를 원래 졸개 이름 */
export const kinOf = (data, id) => data?.enemyById?.[id]?.like ?? id;
/** 이 졸개를 처음 만나는 난이도(원래 졸개는 노멀) */
export const debutOf = (data, id) => TIERS.find((t) => mixOf(data).debut?.[t]?.includes(id)) ?? 'normal';

/** 그 스테이지·난이도에서 원래 졸개를 무엇으로 바꾸나: { 원래: { 새: % } } */
export function castFor(stage, data, tier = 'normal') {
  const M = mixOf(data), T = rankOf(tier), out = {}; if (!stage?.cast || !M.debut) return out;
  for (const X of new Set(stage.waves.flatMap((w) => Object.keys(w.mix)))) {
    if (!data.enemyById[X] || data.enemyById[X].boss) continue;
    const row = {}; let sum = 0;
    TIERS.slice(0, T + 1).forEach((t, i) => { for (const id of M.debut[t] ?? []) {
      if (!data.enemyById[id] || M.avoid?.[id]?.includes(stage.id)) continue;
      const home = stage.cast[X]?.[id], kin = kinOf(data, id) === (M.kin?.[X] ?? X); if (home == null && !kin) continue;
      const p = i === T ? Math.max(home ?? 0, M.fresh ?? 34) : home != null ? home * (M.old ?? .6) : M.guest ?? 8; row[id] = p; sum += p;
    } });
    const k = Math.min(1, (M.most ?? 72) / (sum || 1)); for (const id of Object.keys(row)) row[id] = Math.round(row[id] * k);
    if (sum) out[X] = row;
  }
  return out;
}
/** 스테이지에 섞여 나오는 새 졸개 이름들. tier를 안 주면 모든 난이도 */
export const castIds = (stage, data, tier = null) => [...new Set((tier ? [tier] : TIERS).flatMap((t) => Object.values(castFor(stage, data, t)).flatMap((o) => Object.keys(o))))];

/** 짜 둔 교전의 졸개 가운데 몇을 새 졸개로 바꿈. 앞의 from번 교전은 그대로 */
export function castEncounters(out, stage, data, from = 1, tier = 'normal') {
  const C = castFor(stage, data, tier); if (!Object.keys(C).length) return out;
  const base = hash(stage.id + out.map((x) => x.ids.join()).join('|'));
  return out.map((spec, i) => (i < from ? spec : { ...spec, ids: spec.ids.map((id, j) => {
    const o = C[id]; if (!o) return id;
    let r = hash(`${base}:${i}:${j}`) % 100;
    for (const [to, p] of Object.entries(o)) { if (r < p) return to; r -= p; }
    return id;
  }) }));
}

/**
 * 변종: 그 교전의 졸개마다 { el 바뀐 속성 | null, size 'giant' | 'tiny' | null } 또는 null.
 * 색은 한 교전에 한두 가지만(무리마다 색이 모이게) — 어려울수록 가짓수가 늘어남. 덩치 큰 변종은 한 교전에 giants마리까지.
 */
export function foeLooks(data, stage, tier, enc, ids) {
  const L = mixOf(data).look, T = rankOf(tier), none = ids.map(() => null); if (!L || !stage?.cast || enc < (stage.id === 'forest-1' && !T ? L.firstFrom ?? 5 : L.from ?? 2)) return none;
  const base = hash(`${stage.id}|${tier}|${enc}|${ids.join()}`), pool = TIERS.slice(0, T + 1).flatMap((t) => L.els?.[t] ?? []), els = [];
  for (let k = 0; k < (L.kinds?.[tier] ?? 1) && pool.length; k++) els.push(pool.splice(hash(`${base}e${k}`) % pool.length, 1)[0]);
  let big = L.giants?.[tier] ?? 1;
  return ids.map((id, j) => {
    const def = data.enemyById[id]; if (!def || def.boss || def.raw || def.animal || def.chimera ) return null;
    const mine = els.filter((e) => e !== def.elem && !L.same?.[id]?.includes(e)), r = hash(`${base}c${j}`) % 100, q = hash(`${base}s${j}`) % 100;
    const el = mine.length && r < (L.color?.[tier] ?? 0) ? mine[hash(`${base}p${j}`) % mine.length] : null;
    const G = L.giant?.[tier] ?? 0, S = L.tiny?.[tier] ?? 0, size = id === 'swarm' ? null : q < G && big > 0 ? (big--, 'giant') : q >= G && q < G + S ? 'tiny' : null;
    return el || size ? { el, size } : null;
  });
}
/** 변종의 이름: 거대 불꽃 전갈(모래 전갈) */
export const lookName = (data, look, id) => { const L = mixOf(data).look ?? {}, name = data.enemyById[id]?.name ?? id; return [look?.size && L.size?.[look.size]?.name, look?.el && L.names?.[look.el], look ? L.bare?.[id] ?? name : name].filter(Boolean).join(' '); };
/** 변종의 덩치 수치 { hp, atk, tempo, scale } */
export const lookSize = (data, look) => (look?.size ? mixOf(data).look?.size?.[look.size] : null) ?? null;
