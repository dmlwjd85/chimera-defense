// 키메라 등급(2026-11-29 선생님 "키메라도 등급 만들어주고").
// 이름·색·체력·공격·필살기 배수는 영물 등급표(config.spiritGrade.grades)를 그대로 씀.
// 키메라만의 숫자는 config.chimeraGrade. 없거나 on:false면 예전과 똑같이(등급 없음).
import { eco } from './relics.js';
import { gradeCfg, gradeDef, GRADE_MAX, TRUE_GRADE, trueDef, gradePips } from './spiritGrade.js';

export { GRADE_MAX, TRUE_GRADE, gradePips, gradeDef };
/** 진키메라인가: 영물 둘로 만든 키메라(등급 6) */
export const isTrue = (u) => u?.kind === 'chimera' && (+(u.stats?.grade ?? u.grade) || 0) >= TRUE_GRADE;

/** 키메라 등급 설정. 영물 등급표가 꺼져 있으면 함께 꺼짐(이름·배수를 그 표에서 읽음) */
export const chimeraCfg = (data) => (data?.config?.chimeraGrade && data.config.chimeraGrade.on !== false && gradeCfg(data) ? data.config.chimeraGrade : null);

/** 도감·수집에 쓰는 모든 키메라 레시피(이야기·자동·기적, 아이디 중복 없음) */
export function allRecipes(data) {
  const seen = new Set(), out = [];
  for (const r of [...(data?.recipes ?? []), ...(data?.crossRecipes ?? [])]) if (r && !seen.has(r.id)) { seen.add(r.id); out.push(r); }
  return out;
}

/** 이 키메라의 등급. 예전 저장처럼 등급이 안 적혔으면 defaultGrade(반딧불) */
export function gradeOfChimera(u, data) {
  const c = chimeraCfg(data), gc = gradeCfg(data);
  if (!c || !gc || !u || u.kind !== 'chimera') return null;
  const g = Math.round(+u.grade || c.defaultGrade || gc.defaultGrade || 1);
  return Math.max(1, Math.min(trueDef(data) ? TRUE_GRADE : gc.grades.length, g));
}

/** 능력치에 곱할 값 { g, name, color, hp, dmg, ult, bonus } — 꺼져 있으면 null */
export function chimeraGradeMult(u, data) {
  const c = chimeraCfg(data), g = gradeOfChimera(u, data), d = g ? gradeDef(data, g) : null;
  if (!c || !d) return null;
  const bonus = c.statBonus ?? 1;
  // 2026-12-04 은하수급 키메라: galaxy 표가 있으면 등급마다 그 배수(반딧불 키메라도 은하수 영물만큼)
  const gx = c.galaxy, at = (k) => (Array.isArray(gx?.[k]) ? gx[k][Math.min(gx[k].length, g) - 1] : null);
  if (gx && at('hp') != null) return { g, name: d.name, color: d.color, desc: d.desc, hp: at('hp'), dmg: at('dmg') ?? d.dmg * bonus, ult: at('ult') ?? d.ult ?? 1, bonus: at('hp') / d.hp, tableHp: d.hp, tableDmg: d.dmg, galaxy: true };
  return { g, name: d.name, color: d.color, desc: d.desc, hp: d.hp * bonus, dmg: d.dmg * bonus, ult: d.ult ?? 1, bonus, tableHp: d.hp, tableDmg: d.dmg };
}

/** 재료 종의 영물 등급: 이번 판에서 깨운 최고, 없으면 도감(state.spiritGrades), 없으면 기본(반딧불) */
export function materialGrade(speciesId, state, data) {
  const gc = gradeCfg(data), c = chimeraCfg(data);
  if (!gc || !c) return null;
  const def = c.defaultGrade ?? gc.defaultGrade ?? 1;
  const raw = state?.finds?.spiritGrades?.[speciesId] ?? state?.spiritGrades?.[speciesId] ?? def;
  return Math.max(1, Math.min(gc.grades.length, Math.round(+raw || def)));
}

/** 정·특성이 높은지(평균 정, 영물의 기품, 밝힌 별) */
export function isHighBoost(state, data, idA, idB) {
  const c = chimeraCfg(data);
  if (!c) return false;
  const fav = ((state?.favor?.[idA] ?? 0) + (state?.favor?.[idB] ?? 0)) / 2;
  const talent = eco(state ?? {}, data, 'spiritGrade') ?? 0;
  const stars = (state?.talents ?? []).length;
  return fav >= (c.highFavor ?? 4) || talent >= (c.highTalent ?? 2) || stars >= (c.highStars ?? 40);
}

/**
 * 미리보기. parts = [종, 종].
 * { gA, gB, base, eligible, boostChance, max }
 * base = 두 재료 등급의 평균을 올림. eligible이면 굴릴 때 boostChance로 +1.
 */
export function previewChimeraGrade(state, data, parts) {
  const c = chimeraCfg(data), gc = gradeCfg(data);
  if (!c || !gc || !parts || parts.length < 2) return null;
  const gA = materialGrade(parts[0], state, data), gB = materialGrade(parts[1], state, data);
  const base = Math.min(gc.grades.length, Math.ceil((gA + gB) / 2));
  const galaxy = gA >= GRADE_MAX || gB >= GRADE_MAX;
  const eligible = (galaxy || isHighBoost(state, data, parts[0], parts[1])) && base < gc.grades.length;
  return { gA, gB, base, eligible, boostChance: c.boostChance ?? 0.5, max: gc.grades.length };
}

/** 확인 창 한 줄: '햇빛 (달빛+별빛 평균 올림) · 한 단계 위 기회 50%' */
export function chimeraGradeLine(data, p) {
  if (!p) return '';
  if (p.truth) return `${trueDef(data)?.name ?? ''} (영물 + 영물) · 두 부모의 스킬을 모두 써요`;
  const na = gradeDef(data, p.gA)?.name, nb = gradeDef(data, p.gB)?.name, n = gradeDef(data, p.base)?.name;
  const boost = p.eligible ? ` · 한 단계 위 기회 ${Math.round(p.boostChance * 100)}%` : '';
  return `${n} (${na}+${nb} 평균 올림)${boost}`;
}

/** 등급 굴림(판 상태의 rng). 도감용 최고 등급은 recordChimeraGrade로 남김 */
export function rollChimeraGrade(state, data, parts) {
  const p = previewChimeraGrade(state, data, parts);
  if (!p) return null;
  let g = p.base;
  if (p.eligible && (state.rng ? state.rng() : Math.random()) < p.boostChance) g = Math.min(p.max, g + 1);
  return g;
}

/** 영물 둘로 만든 키메라가 은하수로 태어날 확률(2026-12-11 "영물로 키메라 만들면 높은 확률로 은하수"). 꺼져 있으면 0 */
export const spiritGalaxyChance = (data) => (chimeraCfg(data) ? +(chimeraCfg(data).spiritPairGalaxy ?? 0) : 0);

/** 영물 둘 합성 등급: 진키메라(2026-12-30 "영물끼리 합성한 진키메라 등급"). 진키메라가 꺼져 있으면 예전처럼 spiritPairGalaxy 확률로 은하수, 아니면 두 영물 등급 평균 올림 이상(기본 굴림과 비교해 큰 쪽) */
export function rollSpiritPairGrade(state, data, parts, gA, gB) {
  if (trueDef(data)) return TRUE_GRADE;
  const base = rollChimeraGrade(state, data, parts) ?? 1;
  const avg = Math.ceil(((+gA || 1) + (+gB || 1)) / 2);
  const r = state.rng ? state.rng() : Math.random();
  return r < spiritGalaxyChance(data) ? GRADE_MAX : Math.max(base, avg);
}

export function recordChimeraGrade(state, recipeId, g) {
  if (!recipeId || !g) return;
  const f = (state.finds ??= {}); f.chimeraGrades ??= {};
  f.chimeraGrades[recipeId] = Math.max(f.chimeraGrades[recipeId] ?? 0, g);
}

/** 옛 기록 추정: 평균 올림만(무작위 +1은 없음) */
export function estimateChimeraGrade(parts, state, data) {
  const p = previewChimeraGrade(state, data, parts);
  const def = chimeraCfg(data)?.defaultGrade ?? gradeCfg(data)?.defaultGrade ?? 1;
  return p ? p.base : def;
}

/**
 * 저장 옮기기. 이미 만든 키메라(codex.recipes) 중 등급이 없는 것은
 * 재료 두 종의 도감 영물 등급으로 추정(평균 올림). 데이터 없으면 손대지 않음(기본 등급은 읽을 때).
 * 이미 있는 기록은 덮어쓰지 않음. 반환: 새로 적은 수
 */
export function migrateChimeraGrades(save, data = null) {
  const rec = ((save.codex ??= {}).chimeraGrades ??= {});
  if (!data || !chimeraCfg(data)) return 0;
  const st = { spiritGrades: save.codex.spiritGrades ?? {}, favor: save.favor ?? {}, talents: save.talents ?? [] };
  let n = 0;
  for (const id of save.codex.recipes ?? []) {
    if (rec[id] >= 1) continue;
    const r = data.recipeById?.[id];
    rec[id] = r?.parts ? estimateChimeraGrade(r.parts, st, data) : (chimeraCfg(data).defaultGrade ?? 1);
    rec[id] = Math.max(1, Math.min(GRADE_MAX, rec[id]));
    n++;
  }
  return n;
}

/** 판이 끝나면 이번 판 최고 등급을 도감에(레시피마다 가장 높은 것만). 새 기록 목록 반환 [{ id, g, before }] */
export function settleChimeraGrades(save, state) {
  const rec = ((save.codex ??= {}).chimeraGrades ??= {});
  const out = [];
  for (const [id, g] of Object.entries(state.finds?.chimeraGrades ?? {})) {
    const before = rec[id] ?? 0;
    if (g > before) { rec[id] = g; out.push({ id, g, before }); }
  }
  return out;
}

/** 도감 등급 모음: 레시피마다 최고 등급 합 / (레시피 수 × 5) */
export function chimeraGradeCollection(save, data) {
  const rec = save.codex?.chimeraGrades ?? {};
  const list = allRecipes(data);
  const got = list.reduce((n, r) => n + Math.max(0, Math.min(GRADE_MAX, rec[r.id] ?? 0)), 0);
  return { got, total: list.length * GRADE_MAX, top: list.filter((r) => (rec[r.id] ?? 0) >= GRADE_MAX).length, truth: list.filter((r) => (rec[r.id] ?? 0) >= TRUE_GRADE).length };
}
