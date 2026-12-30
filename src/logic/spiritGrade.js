// 신화급(영물) 등급(2026-11-29 선생님 "영물에도 등급 5단계, 처음엔 약한 영물, 특성 찍고 정 붙인 동물일수록 더 강한 등급").
// 숫자는 모두 config.spiritGrade(public/data/config.json)에서 읽음. 없거나 on:false면 예전과 똑같이(등급 없음).
import { eco } from './relics.js';

export const gradeCfg = (data) => (data?.config?.spiritGrade && data.config.spiritGrade.on !== false ? data.config.spiritGrade : null);
export const GRADE_MAX = 5;
/** 진키메라: 영물 둘을 합친 키메라만의 여섯째 등급(2026-12-30). 영물 등급표에는 없고 config.chimeraGrade.true에 있음 */
export const TRUE_GRADE = 6;
export const trueDef = (data) => { const c = data?.config?.chimeraGrade; return c && c.on !== false && c.true?.on !== false ? c.true ?? null : null; };

/** 등급 정의 { g, name, icon, color, hp, dmg, ult, desc } — 없으면 null */
export function gradeDef(data, g) {
  const c = gradeCfg(data);
  if (!c) return null;
  return c.grades.find((x) => x.g === g) ?? (g === TRUE_GRADE ? trueDef(data) : null);
}

/** 이 동물의 등급(신화급만). 예전 저장·동행처럼 등급이 안 적힌 신화급은 defaultGrade(반딧불) */
export function gradeOfUnit(u, data) {
  const c = gradeCfg(data);
  if (!c || !u || u.kind !== 'base' || u.stage !== 'spirit') return null;
  const g = Math.round(+u.grade || c.defaultGrade || 1);
  return Math.max(1, Math.min(c.grades.length, g));
}

/** 밝힌 별 수 → 점수(starsAt마다 +1) */
const starPoints = (c, stars) => (c.score?.starsAt ?? []).filter((n) => stars >= n).length;

/**
 * 등급 점수와 확률. state: { favor, talents, spiritPity } (판 상태). 반환:
 * { score, parts: { favor, talent, stars, white }, pct: [g1..g5 %], pity: { left, sure } }
 */
export function gradeOdds(state, data, speciesId, white = false) {
  const c = gradeCfg(data);
  if (!c) return null;
  const sc = c.score ?? {};
  const parts = {
    favor: Math.max(0, Math.min(5, state?.favor?.[speciesId] ?? 0)) * (sc.favorPer ?? 1),
    talent: eco(state ?? {}, data, 'spiritGrade') ?? 0,
    stars: starPoints(c, (state?.talents ?? []).length),
    white: white ? sc.white ?? 0 : 0,
  };
  const max = sc.max ?? c.odds.length - 1;
  const score = Math.max(0, Math.min(max, Math.min(c.odds.length - 1, parts.favor + parts.talent + parts.stars + parts.white)));
  let pct = [...c.odds[score]];
  const P = c.pity, n = state?.spiritPity ?? 0;
  const sure = !!P && n >= P.after;
  if (sure) {
    // 햇빛 밑으로 after번 연달아 → 이번엔 햇빛(below) 이상 확정: 아래 등급 몫을 지우고 남은 칸을 비율대로 100으로
    pct = pct.map((v, i) => (i + 1 < P.below ? 0 : v));
    const tot = pct.reduce((a, b) => a + b, 0) || 1;
    pct = roundTo100(pct.map((v) => (v * 100) / tot));
  }
  return { score, parts, pct, pity: P ? { left: Math.max(0, P.after - n), sure } : null };
}

/** 소수 확률을 합이 100인 정수로(가장 큰 나머지부터 1씩) */
function roundTo100(xs) {
  const fl = xs.map(Math.floor);
  let left = 100 - fl.reduce((a, b) => a + b, 0);
  const order = xs.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) { if (left <= 0) break; if (xs[i] > 0) { fl[i] += 1; left -= 1; } }
  return fl;
}

/** 등급 굴림(판 상태의 rng). 햇빛 밑 연속 횟수(spiritPity)와 이번 판 최고 등급(finds.spiritGrades)도 갱신 */
export function rollGrade(state, data, speciesId, white = false) {
  const o = gradeOdds(state, data, speciesId, white);
  if (!o) return null;
  let r = (state.rng ? state.rng() : Math.random()) * 100, g = 1;
  for (let i = 0; i < o.pct.length; i++) { if (r < o.pct[i]) { g = i + 1; break; } r -= o.pct[i]; g = i + 1; }
  while (g > 1 && !o.pct[g - 1]) g -= 1;   // 끝 칸이 0%면 그 아래 칸으로(반올림 틈 막기)
  const P = gradeCfg(data).pity;
  if (P) state.spiritPity = g < P.below ? (state.spiritPity ?? 0) + 1 : 0;
  const f = (state.finds ??= {}); f.spiritGrades ??= {};
  f.spiritGrades[speciesId] = Math.max(f.spiritGrades[speciesId] ?? 0, g);
  return g;
}

/** 한 번만 하는 등급 되돌리기 판(2026-11-29 선생님 "현재 영물등급 반딧불로 모두 수정"). 숫자를 올리면 다음 읽을 때 한 번 더 함 */
export const GRADE_RESET = 1;

/**
 * 저장 옮기기. ① 등급이 생기기 전에 깨운 신화급(codex.spirits)은 defaultGrade(반딧불)로 도감에 적음.
 * ② reset이면(저장의 spiritGradeReset < GRADE_RESET) 도감의 모든 등급을 반딧불(1)로 한 번만 맞추고 표시를 남김.
 * 동물·카드·도감 칸(어떤 종을 깨웠는지)은 건드리지 않음. 반환: 새로 적거나 바꾼 수
 */
export function migrateSpiritGrades(save, data = null, reset = false) {
  const def = gradeCfg(data)?.defaultGrade ?? 1;
  const codex = (save.codex ??= {});
  const rec = (codex.spiritGrades ??= {});
  let n = 0;
  for (const id of codex.spirits ?? []) if (!(rec[id] >= 1)) { rec[id] = def; n++; }
  if (reset) {
    for (const id of Object.keys(rec)) if (rec[id] !== 1) { rec[id] = 1; n++; }
    save.spiritGradeReset = GRADE_RESET;
  }
  return n;
}

/** 판이 끝나면 이번 판 최고 등급을 도감에(종마다 가장 높은 것만). 새 기록 목록 반환 [{ id, g, before }] */
export function settleSpiritGrades(save, state) {
  const rec = ((save.codex ??= {}).spiritGrades ??= {});
  const out = [];
  for (const [id, g] of Object.entries(state.finds?.spiritGrades ?? {})) {
    const before = rec[id] ?? 0;
    if (g > before) { rec[id] = g; out.push({ id, g, before }); }
  }
  if (state.spiritPity != null) save.spiritPity = state.spiritPity;
  return out;
}

/** 도감 등급 모음: 종마다 최고 등급 합 / (종 수 × 5) */
export function gradeCollection(save, data) {
  const rec = save.codex?.spiritGrades ?? {};
  const got = data.units.reduce((n, u) => n + Math.max(0, Math.min(GRADE_MAX, rec[u.id] ?? 0)), 0);
  return { got, total: data.units.length * GRADE_MAX, top: data.units.filter((u) => (rec[u.id] ?? 0) >= GRADE_MAX).length };
}

/** 등급 점 '◆◆◇◇◇' */
export const gradePips = (g, max = GRADE_MAX) => (g > max ? '◆'.repeat(max) + '✦' : '◆'.repeat(Math.max(0, g)) + '◇'.repeat(Math.max(0, max - g)));

/** 합치기 전 한 줄 확률: '반딧불 70 · 달빛 25 · 햇빛 5' (0%는 뺌) */
export function oddsLine(data, o) {
  if (!o) return '';
  const c = gradeCfg(data);
  return o.pct.map((p, i) => (p > 0 ? `${c.grades[i].name} ${p}%` : null)).filter(Boolean).join(' · ');
}
