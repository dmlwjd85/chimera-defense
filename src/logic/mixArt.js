// 전투에 들어갈 때 미리 받을 그림 이름(덱에서 만들 수 있는 것 전부). Phaser 없는 순수 코드 — 시험 tests/oldArt.test.js
/** 이 동물들(pool)로 만들 수 있는 모든 것의 그림 이름: 슬라임 · 자동 키메라 · 이야기 키메라. 강이 다른 이야기 키메라(치즈 도둑·황소개구리)는 crossRecipes에 있음 */
export const mixArtIds = (data, pool) => poolExtraIds(pool, [...(data.recipes ?? []), ...(data.crossRecipes ?? [])].filter((r) => !r.auto));
/** 슬라임·자동 키메라 동작 시트 이름: 덱(pool)에 든 종끼리 짝이 되는 자동 키메라 + 슬라임. */
export function poolExtraIds(pool, recipes = []) {
  const ids = ['slime', 'slime_king'], u = [...new Set(pool)].sort(), has = new Set(u);
  for (let i = 0; i < u.length; i++) for (let j = i + 1; j < u.length; j++) ids.push(`auto_${u[i]}_${u[j]}`);
  // 이야기 키메라(recipes.json): 두 재료가 다 덱에 있으면 그 시트도
  for (const r of recipes ?? []) if (r.parts?.every((p) => has.has(p))) ids.push(r.id);
  return ids;
}
