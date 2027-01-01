import { pairKey } from './data.js';
import { genesOf, sameClass, chanceWith } from './genes.js';
import { isTrue } from './chimeraGrade.js';
import { trueDef, TRUE_GRADE } from './spiritGrade.js';

export const NEXT_STAGE = { young: 'teen', teen: 'adult', adult: 'spirit' };
/** 영물 합성(2026-12-02 사용자 "같은 영물을 합치면 등급을 올려주고, 다른 영물을 합치면 좀 더 높은 확률로 키메라"): config.genes.spiritPair */
export const spiritPairCfg = (data) => data?.config?.genes?.spiritPair ?? null;
const spiritMergeOn = (data) => !!spiritPairCfg(data) && spiritPairCfg(data).on !== false;
const spiritGradeTop = (data) => data?.config?.spiritGrade?.grades?.length ?? 5;
/** 다른 영물끼리 키메라 확률 덤: 같은 강 +add, 강이 다르면(기적) ×crossMult */
export const spiritExtra = (a, b, data, cross) => {
  const c = spiritPairCfg(data);
  if (!c || a.stage !== 'spirit' || b.stage !== 'spirit') return undefined;
  // 용(뱀 영물)이 끼면 덤 +dragonAdd(2026-12-13 "용이 되면 다른 영물과 합치면 나오는 거 잘")
  const dragon = a.speciesId === 'snake' || b.speciesId === 'snake' ? (c.dragonAdd ?? 0) : 0;
  return cross ? { mult: c.crossMult ?? 2, add: dragon } : { mult: 1, add: (c.add ?? 15) + dragon };
};
/** 같은 영물끼리 합치면 오를 등급 */
export const gradeUpOf = (a, b, data) => Math.min(spiritGradeTop(data), Math.max(+a.grade || 1, +b.grade || 1) + 1);

/** 키메라끼리 합성(2027-01-02 사용자 "키메라끼리 합성할 수 있게, 부모 개체 중에 랜덤으로 진키메라 확정"): config.chimeraGrade.true.fuse.
 *  이미 진키메라인 친구와 지난 판에서 데려온 친구(legend·companion)는 재료가 안 됨(실수로 잃지 않게) */
const truthMate = (u) => u?.kind === 'chimera' && !isTrue(u) && !u.legend && !u.companion;
export const truthOn = (data) => !!trueDef(data) && trueDef(data).fuse !== false;
export const truthPair = (a, b, data) => truthOn(data) && truthMate(a) && truthMate(b);
/** 태어날 수 있는 모습: 두 부모 키메라(같은 종이면 하나) */
export const truthIds = (a, b) => [...new Set([b.speciesId, a.speciesId])];

const recipeFor = (a, b, data) => data.recipeByPair[pairKey(a.speciesId, b.speciesId)] ?? null;

/** Decide what dropping dragged onto target does (plan chapter 6 table). */
/** 슬라임 다시 합성: 같은 부모 슬라임끼리, 또는 슬라임 + 그 부모 성체 → 원래 짝의 키메라 재도전 */
export function slimeRetry(dragged, target) {
  if (dragged.uid === target.uid) return null;
  const same = (p, q) => p?.length === 2 && q?.length === 2 && pairKey(...p) === pairKey(...q);
  if (dragged.kind === 'weak' && target.kind === 'weak') return same(dragged.parts, target.parts) ? { parts: [...target.parts], pair: true } : null;
  const [sl, ad] = dragged.kind === 'weak' ? [dragged, target] : [target, dragged];
  if (sl.kind === 'weak' && ad.kind === 'base' && ad.stage === 'adult' && sl.parts?.includes(ad.speciesId)) return { parts: [...sl.parts], pair: false };
  return null;
}

export function mergeKind(dragged, target, data) {
  if (genesOf(data) && slimeRetry(dragged, target)) return 'reslime';
  if (dragged.uid !== target.uid && truthPair(dragged, target, data)) return 'truth';
  if (dragged.uid === target.uid || dragged.kind !== 'base' || target.kind !== 'base') return 'swap';
  if (dragged.speciesId === target.speciesId) {
    if (dragged.stage !== target.stage) return 'swap';
    if (dragged.stage === 'young' || dragged.stage === 'teen') return 'evolve';
    if (dragged.stage === 'spirit') return spiritMergeOn(data) && Math.max(+dragged.grade || 1, +target.grade || 1) < spiritGradeTop(data) ? 'gradeUp' : 'swap';   // 같은 영물끼리 = 등급 올리기(2026-12-02)
    return dragged.stage === 'adult' ? 'spirit' : 'swap';
  }
  // 다른 영물끼리(2026-12-02): 성체처럼 키메라 도전, 확률은 더 높게(spiritPair)
  const bothSpirit = dragged.stage === 'spirit' && target.stage === 'spirit' && spiritMergeOn(data);
  if (!bothSpirit && (dragged.stage !== 'adult' || target.stage !== 'adult')) return 'swap';
  // 염색체 합성: 모든 짝이 '키메라 도전'. 같은 강은 염색체 확률, 강이 다르면 기적 확률(mergeOdds)
  return recipeFor(dragged, target, data) ? 'chimera' : 'weak';
}

/** Chance (%) that a 'chimera' merge really succeeds; 100 for every other kind. */
export function mergeOdds(dragged,target,data,ctx={}) {
  const odds=naturalOdds(dragged,target,data,ctx);
  if ((odds.kind==='chimera'||odds.kind==='reslime') && odds.chance<100 && ctx.stones>0) {
    return {...odds,chance:100,stone:true,sure:true,bonus:[]};
  }
  return odds;
}
function naturalOdds(dragged,target,data,ctx) {
  const kind = mergeKind(dragged, target, data);
  if (kind === 'chimera') {
    const cross = !sameClass(dragged.speciesId, target.speciesId, data);
    const ex = spiritExtra(dragged, target, data, cross);
    const plain = chanceWith(dragged.speciesId, target.speciesId, data, ctx);
    if (ctx.firstFusion) return { kind, spiritPair: !!ex, ...plain, chance:100, first:true, sure:true, bonus:[] };
    if (!ex) return { kind, spiritPair: false, ...plain };
    const up = chanceWith(dragged.speciesId, target.speciesId, data, ctx, ex);   // 덤은 최대 slimeCap까지라, 원래 더 높으면 원래 값
    return { kind, spiritPair: true, ...(up.chance > plain.chance ? up : plain) };
  }
  if (kind === 'reslime') {
    const r = slimeRetry(dragged, target), m = genesOf(data).miracle ?? {};
    return { kind, retry: r, ...chanceWith(r.parts[0], r.parts[1], data, ctx, r.pair ? { mult: m.slimePair ?? 2 } : { add: m.slimeAdult ?? 10 }) };
  }
  if (kind === 'truth') return { kind, chance: 100, cross: false, sure: true, bonus: [], ids: truthIds(dragged, target) };
  return { kind, chance: kind === 'weak' ? 0 : 100, cross: false };
}

/** New merged instance, or null when the drop is a swap. `kind` forces the result (a failed gene roll → 'weak').
 *  `heir` = 진키메라 합성에서 모습을 물려주는 쪽(굴림은 battle.merge) */
export function mergeUnits(dragged, target, data, uid, kind = mergeKind(dragged, target, data), heir = target) {
  switch (kind) {
    case 'truth':
      return { uid, kind: 'chimera', speciesId: heir.speciesId, stage: 'adult', parts: [...(heir.parts ?? data.recipeById[heir.speciesId].parts)], grade: TRUE_GRADE };
    case 'evolve':
    case 'spirit':
      return { uid, kind: 'base', speciesId: target.speciesId, stage: NEXT_STAGE[target.stage], parts: null };
    case 'gradeUp':
      return { uid, kind: 'base', speciesId: target.speciesId, stage: 'spirit', parts: null, grade: gradeUpOf(dragged, target, data) };
    case 'chimera': {
      const r = recipeFor(dragged, target, data);
      return { uid, kind: 'chimera', speciesId: r.id, stage: 'adult', parts: [...r.parts] };
    }
    case 'weak':
      return { uid, kind: 'weak', speciesId: null, stage: 'adult', parts: [target.speciesId, dragged.speciesId] };
    default:
      return null;
  }
}

/** 성체(stage === 'adult')끼리의 합성(영물·키메라·슬라임·다시 합성·키메라끼리)은 확인이 필요. 아기·성장기 진화는 바로. */
export function needsMergeConfirm(dragged, target, data) {
  const kind = mergeKind(dragged, target, data);
  return kind !== 'swap' && kind !== 'evolve' && ((dragged.stage === 'adult' && target.stage === 'adult') || (dragged.stage === 'spirit' && target.stage === 'spirit'));
}

/** 확인 창에 그릴 결과. 알면 이름·초안 유닛, 모르면 unknown. 입력은 바꾸지 않음. */
export function mergeResultView(dragged, target, data, known = { recipes: new Set(), failed: new Set() }) {
  const kind = mergeKind(dragged, target, data);
  const draft = (unit, name, unknown = false, extra = {}) => ({ kind, unit, name, unknown, ...extra });
  if (kind === 'evolve' || kind === 'spirit') {
    const stage = NEXT_STAGE[target.stage];
    const def = data.unitById[target.speciesId];
    const name = def.stageNames[stage];
    return draft({ kind: 'base', speciesId: target.speciesId, stage, parts: null, stats: { name, color: def.color } }, name);
  }
  if (kind === 'gradeUp') {
    const def = data.unitById[target.speciesId], g = gradeUpOf(dragged, target, data);
    const gn = data.config?.spiritGrade?.grades?.find((x) => x.g === g)?.name ?? '';
    const name = `${def.stageNames.spirit} · ${gn}`;
    return draft({ kind: 'base', speciesId: target.speciesId, stage: 'spirit', parts: null, grade: g, stats: { name, color: def.color } }, name, false, { grade: g });
  }
  if (kind === 'truth') {
    const ids = truthIds(dragged, target), names = ids.map((id) => data.recipeById[id].name), tn = trueDef(data).name;
    const r = data.recipeById[ids[0]];
    if (ids.length === 1) return draft({ kind: 'chimera', speciesId: r.id, stage: 'adult', parts: [...r.parts], grade: TRUE_GRADE, stats: { name: r.name, grade: TRUE_GRADE } }, `${tn} ${r.name}`, false, { ids, names });
    return draft(null, `${tn} 확정\n${names.join(' 또는 ')}`, true, { ids, names });
  }
  if (kind === 'chimera') {
    const r = recipeFor(dragged, target, data);
    const chance = mergeOdds(dragged, target, data).chance;
    if (known.recipes.has(r.id)) {
      return draft({ kind: 'chimera', speciesId: r.id, stage: 'adult', parts: [...r.parts], stats: { name: r.name } }, r.name, false, { chance });
    }
    return draft(null, '???', true, { chance });
  }
  if (kind === 'reslime') {
    const retry = slimeRetry(dragged, target);
    const r = data.recipeByPair[pairKey(...retry.parts)];
    const chance = chanceWith(retry.parts[0], retry.parts[1], data).chance;
    if (r && known.recipes.has(r.id)) {
      return draft({ kind: 'chimera', speciesId: r.id, stage: 'adult', parts: [...r.parts], stats: { name: r.name } }, r.name, false, { chance });
    }
    return draft(null, '???', true, { chance });
  }
  if (kind === 'weak') {
    const parts = [target.speciesId, dragged.speciesId];
    if (known.failed.has(pairKey(...parts))) {
      return draft({ kind: 'weak', speciesId: null, stage: 'adult', parts, stats: {} }, null, false);
    }
    return draft(null, '???', true);
  }
  return draft(null, null, true);
}

/** Hover preview: text key, vars, and whether a confirm dialog is needed. */
export function mergePreview(dragged, target, data, known) {
  const kind = mergeKind(dragged, target, data);
  const confirm = needsMergeConfirm(dragged, target, data);
  const view = (textKey, vars = {}, needsConfirm = confirm) => ({ kind, textKey, vars, needsConfirm });
  if (kind === 'evolve' || kind === 'spirit') {
    const name = data.unitById[target.speciesId].stageNames[NEXT_STAGE[target.stage]];
    return view(kind === 'evolve' ? 'merge.evolve' : 'merge.spirit', { name });
  }
  if (kind === 'gradeUp') {
    const g = gradeUpOf(dragged, target, data);
    return view('merge.gradeUp', { name: data.unitById[target.speciesId].stageNames.spirit, grade: data.config?.spiritGrade?.grades?.find((x) => x.g === g)?.name ?? g });
  }
  if (kind === 'truth') return view(truthIds(dragged, target).length > 1 ? 'merge.truth' : 'merge.truthSame', { name: truthIds(dragged, target).map((id) => data.recipeById[id].name).join(' · ') });
  if (kind === 'chimera') {
    const r = recipeFor(dragged, target, data);
    const chance = mergeOdds(dragged, target, data).chance;
    return known.recipes.has(r.id) ? view('merge.chimera', { name: r.name, chance }) : view('merge.unknown', { chance });
  }
  if (kind === 'reslime') {
    const retry = slimeRetry(dragged, target);
    const r = data.recipeByPair[pairKey(...retry.parts)];
    const chance = chanceWith(retry.parts[0], retry.parts[1], data).chance;
    return r && known.recipes.has(r.id) ? view('merge.reslime', { name: r.name, chance }) : view('merge.unknown', { chance });
  }
  if (kind === 'weak') return view(known.failed.has(pairKey(dragged.speciesId, target.speciesId)) ? 'merge.weakKnown' : 'merge.unknown');
  return view('merge.swap', {}, false);
}
