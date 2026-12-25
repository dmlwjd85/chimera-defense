// 졸개 갈래(2026-12-25 "일반 적들 종류 좀 더 넣고"): 새 졸개는 enemies.json에 like(원래 졸개)를 적어 둠.
// 규칙(돌파·지킴이·낚아채기·먹이사슬…)은 원래 졸개 것을 그대로 따르고, 이름·그림·몸·속성만 다름 → 종류가 늘어도 난이도는 그대로.
/** 규칙을 따를 원래 졸개 이름 */
export const kinOf = (data, id) => data?.enemyById?.[id]?.like ?? id;

/** 스테이지에 섞여 나오는 새 졸개 이름들(stages.json의 cast) */
export const castIds = (stage) => [...new Set(Object.values(stage?.cast ?? {}).flatMap((o) => Object.keys(o)))];

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
/** 짜 둔 교전의 졸개 가운데 몇을 그 스테이지의 새 졸개로 바꿈. cast: { 원래: { 새: % } }.
 *  규칙의 난수(state.rng)를 쓰지 않음 — 같은 씨앗의 전투가 달라지지 않게, 짜인 무리에서 뽑아 씀 */
export function castEncounters(out, stage, data, from = 1) {
  const C = stage?.cast; if (!C) return out;
  const base = hash(stage.id + out.map((x) => x.ids.join()).join('|'));
  return out.map((spec, i) => (i < from ? spec : { ...spec, ids: spec.ids.map((id, j) => {
    const o = C[id]; if (!o) return id;
    let r = hash(`${base}:${i}:${j}`) % 100;
    for (const [to, p] of Object.entries(o)) { if (!data.enemyById[to]) continue; if (r < p) return to; r -= p; }
    return id;
  }) }));
}
