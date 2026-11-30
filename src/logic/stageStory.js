// 스테이지 사연(2026-11-30 "각 스테이지마다 사연이 있어서 반드시 데려가야 하는 동물을 지정"):
// 판마다 우화·신화 하나와 그 주인공(사연 동물). 사연 동물은 덱 맨 앞 칸에 꼭 서고, 아직 못 만난 동물이면 그 판만 손님으로 옴.
// 글과 배정은 public/data/story.json의 stages.

/** 그 판의 사연 { animals, tale, intro, outro } · 없으면 null */
export function storyOf(data, stageId) {
  const s = data?.story?.stages?.[stageId] ?? null;
  if (!s) return null;
  const animals = (s.animals ?? []).filter((id) => data.unitById?.[id]);
  return animals.length ? { ...s, animals } : null;
}

/** 사연 판의 덱: 사연 동물을 맨 앞에(처음부터 출전), 나머지는 내 덱 그대로. 덱 크기를 넘으면 맨 끝 동물이 쉼 */
export function storyPool(pool, data, stageId, size = 6) {
  const st = storyOf(data, stageId);
  if (!st) return { pool: [...pool], story: [], rest: [] };
  const out = [...st.animals, ...pool.filter((id) => !st.animals.includes(id))];
  return { pool: out.slice(0, Math.max(size, st.animals.length)), story: st.animals, rest: out.slice(Math.max(size, st.animals.length)) };
}

/** 손님인가: 사연 동물인데 아직 해금하지 못한 동물 */
export const storyGuests = (data, stageId, unlocked) => (storyOf(data, stageId)?.animals ?? []).filter((id) => !unlocked.includes(id));

/** 컷신을 아직 안 봤는가(part = 'intro' | 'outro') */
export function storyPending(save, data, stageId, part) {
  return !!storyOf(data, stageId) && !save?.storySeen?.[stageId]?.[part];
}
export function markStory(save, stageId, part) {
  ((save.storySeen ??= {})[stageId] ??= {})[part] = true;
}

/** 사연 판을 처음 깼을 때: 사연 동물과 정이 듦(♥ +1, 상한은 config.favor.max). 이미 받았으면 [] */
export function storyReward(save, data, stageId) {
  const st = storyOf(data, stageId);
  if (!st || save.storyDone?.[stageId]) return [];
  (save.storyDone ??= {})[stageId] = true;
  const max = data.config.favor?.max ?? 99, got = [];
  for (const id of st.animals) { const lv = save.favor?.[id] ?? 0; if (lv < max) { (save.favor ??= {})[id] = lv + 1; got.push(id); } }
  return got;
}
