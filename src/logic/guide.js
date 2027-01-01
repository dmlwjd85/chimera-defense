// 초보자 안내(2026-11-29): 영물 만들기·키메라 합성의 '실제 규칙'을 코드에서 읽어 글에 채우고,
// 지금 할 수 있는 합치기·모자란 재료·못 합치는 까닭을 알려 줌. 화면과 상관없는 순수 함수(tests/guide.test.js).
import { makeT } from '../text.js';
import { pairKey } from './data.js';
import { mergeKind, mergeOdds } from './merge.js';
import { isTrue } from './chimeraGrade.js';
import { geneCtx, genesOf, classOf, className, chromoOf } from './genes.js';
import { gcfg, mealInfo } from './gauntlet.js';
import { xpCfg } from './growth.js';

/** 한 번 보면 다시 안 뜨는 안내 이름들 (저장: save.guideSeen[이름] = true) */
export const PROMPT_KINDS = ['spirit', 'chimera', 'evolve', 'slime'];

/** 글에 들어가는 숫자: 전부 config에서 읽음(규칙이 바뀌면 글도 같이 바뀜) */
export function guideVars(data) {
  const g = genesOf(data) ?? {}, m = g.miracle ?? {}, gc = gcfg(data);
  const meal = (stage) => mealInfo({ kind: 'base', stage, meals: 0 }, data)?.need ?? 1;
  return {
    mealYoung: meal('young'), mealTeen: meal('teen'), adultMeals: gc.adultMeals ?? 1, xpYoung: xpCfg(data).need.young, xpTeen: xpCfg(data).need.teen, meat: xpCfg(data).meat,
    perDiff: g.perDiff, minPct: g.minPct, miracleBase: m.base, miracleMax: m.max, story: m.story, bond: m.bond,
    potion: m.potion, moon: m.moon, myth: m.myth, pity: m.pity, slimePair: m.slimePair, slimeAdult: m.slimeAdult, slimeCap: m.slimeCap,
  };
}

/** 안내 글 가져오기: T('p2.l6') 처럼 쓰면 config 숫자가 알아서 채워짐 */
export function guideT(dict, data) {
  const T = makeT(dict), base = guideVars(data);
  return (key, vars = {}) => T(key, { ...base, ...vars });
}

const unitsOf = (state) => [...(state.field ?? []), ...(state.bench ?? [])].filter(Boolean);
const free = (u) => !u.down && !u.resting;
const ctxOf = (state, data) => geneCtx(state, data);
export const nameOf = (u, data) => (u.kind === 'base' ? data.unitById[u.speciesId]?.name : data.recipeById?.[u.speciesId]?.name) ?? u.stats?.name ?? '?';

/** 지금 가진 동물로 할 수 있는 합치기 목록. 영물 → 키메라(확률 높은 순) → 슬라임 다시 → 성장 순 */
export function craftOptions(state, data) {
  const list = unitsOf(state).filter(free), out = [];
  const ctx = ctxOf(state, data);
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j], kind = mergeKind(a, b, data);
    if (kind === 'swap' || kind === 'weak') continue;
    const o = mergeOdds(a, b, data, ctx);
    out.push({ kind, a: a.uid, b: b.uid, chance: o.chance, cross: !!o.cross });
  }
  const rank = { truth: -1, spirit: 0, chimera: 1, reslime: 2, evolve: 3 };
  return out.sort((x, y) => rank[x.kind] - rank[y.kind] || y.chance - x.chance);
}

/** 처음 알려 줄 것 하나: 아직 안 본 안내 중, 지금 할 수 있는 합치기가 있는 것 */
export function nextPrompt(state, data, seen = {}) {
  const opts = craftOptions(state, data);
  for (const kind of ['truth', 'spirit', 'chimera', 'evolve']) {
    if (seen[kind]) continue;
    const o = opts.find((x) => x.kind === kind);
    if (!o) continue;
    const ua = unitsOf(state).find((u) => u.uid === o.a), ub = unitsOf(state).find((u) => u.uid === o.b);
    return { key: kind, a: o.a, b: o.b, vars: { name: nameOf(ua, data), a: nameOf(ua, data), b: nameOf(ub, data), chance: o.chance }, page: kind === 'chimera' || kind === 'truth' ? 2 : kind === 'spirit' ? 1 : 0 };
  }
  return null;
}

/** 못 합치는 짝을 끌었을 때 '왜 안 되는지'. 합칠 수 있거나 같은 동물이면 null */
export function swapReason(a, b, data) {
  if (!a || !b || a === b || a.uid === b.uid) return null;
  if (mergeKind(a, b, data) !== 'swap') return null;
  if (a.resting || b.resting) return { key: 'why.rest', vars: {} };
  if (a.stage === 'spirit' || b.stage === 'spirit') return { key: 'why.spirit', vars: {} };
  if (a.kind === 'chimera' && b.kind === 'chimera') return { key: isTrue(a) || isTrue(b) ? 'why.truth' : a.legend || b.legend || a.companion || b.companion ? 'why.legend' : 'why.chimera', vars: {} };
  if (a.kind === 'chimera' || b.kind === 'chimera') return { key: 'why.chimera', vars: {} };
  if (a.kind === 'weak' || b.kind === 'weak') return { key: 'why.slime', vars: {} };
  if (a.speciesId === b.speciesId) return { key: 'why.stage', vars: {} };
  const young = a.stage !== 'adult' ? a : b;
  return { key: 'why.adult', vars: { name: nameOf(young, data) } };
}

/** 성체가 되기까지 남은 먹이(그릇) 수: 어린 = 성장기 몫 + 성체 몫, 성장기 = 성체 몫 */
export function mealsToAdult(u, data) {
  const info = mealInfo(u, data);
  if (!info) return 0;
  return u.stage === 'young' ? info.left + Math.ceil(xpCfg(data).need.teen / xpCfg(data).meat) : info.left;
}

/** 종 하나가 키메라·영물 재료로 얼마나 준비됐는지 (need 마리 필요) → 글 한 줄 { ok, key, vars } */
export function needLine(state, data, speciesId, count) {
  const def = data.unitById[speciesId], name = def.name;
  const mine = unitsOf(state).filter((u) => u.kind === 'base' && u.speciesId === speciesId);
  const adults = mine.filter((u) => u.stage === 'adult' && free(u));
  if (adults.length >= count) return { ok: true, key: count === 2 ? 'need.ok2' : 'need.ok', vars: { name } };
  const growing = mine.filter((u) => u.stage === 'young' || u.stage === 'teen').sort((x, y) => (y.stage === 'teen') - (x.stage === 'teen'));
  if (growing.length) {
    const u = growing[0], meals = mealsToAdult(u, data), now = def.stageNames[u.stage];
    return { ok: false, key: u.stage === 'young' ? 'need.growOne' : 'need.grow', vars: { name, now, meals } };
  }
  if (mine.some((u) => u.stage === 'adult' && u.resting)) return { ok: false, key: 'need.rest', vars: { name } };
  if (adults.length === 1) return { ok: false, key: 'need.one', vars: { name } };
  if (mine.some((u) => u.stage === 'spirit')) return { ok: false, key: 'need.spirit', vars: { name: def.stageNames.spirit } };
  return { ok: false, key: 'need.none', vars: { name } };
}

/** 조합 미리보기: 종 두 개(성체끼리라고 보고) → 종류·확률·결과 이름(아직 모르면 null)·필요한 재료 */
export function previewPair(state, data, idA, idB) {
  const fake = (id, uid) => ({ uid, kind: 'base', speciesId: id, stage: 'adult', parts: null });
  const a = fake(idA, -1), b = fake(idB, -2);
  const kind = mergeKind(a, b, data);
  const same = idA === idB;
  const o = mergeOdds(a, b, data, ctxOf(state, data));
  const known = state.known?.recipes ?? new Set();
  let resultName = null;
  if (kind === 'spirit') resultName = data.unitById[idA].stageNames.spirit;
  else { const r = data.recipeByPair[pairKey(idA, idB)]; if (r && known.has?.(r.id)) resultName = r.name; }
  const ids = same ? [idA] : [idA, idB];
  return {
    kind, cross: !!o.cross, chance: o.chance, sure: kind === 'spirit' || !!o.sure, resultName,
    needs: ids.map((id) => needLine(state, data, id, same ? 2 : 1)),
    ready: ids.every((id) => needLine(state, data, id, same ? 2 : 1).ok),
  };
}

/** 강 표: [{ id, name, icon, members: [{ id, name, chromo }] }] (미리보기·점검용) */
export function classTable(data) {
  const g = genesOf(data);
  if (!g) return [];
  return Object.keys(g.classes).map((cls) => {
    const [name, icon] = className(cls, data);
    return { id: cls, name, icon, members: data.units.filter((u) => classOf(u.id, data) === cls).map((u) => ({ id: u.id, name: u.name, chromo: chromoOf(u.id, data) })) };
  }).filter((c) => c.members.length);
}
