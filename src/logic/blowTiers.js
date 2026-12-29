// 한 방의 연출 크기: 평타 · 강타 · 스킬 · 필살기(2026-12-27 "손맛은 유지하게 … 비율에 맞게 연출"). 위력과 박자는 beat.js.
//  예전에는 평타도 화면이 어두워지고 흔들려서 강타와 구별이 안 됐음. 이제 평타는 짧고 딱 끊어지게, 위로 갈수록 준비가 길고 멈칫·밀림·어두워짐이 커짐.
//  필살기는 무대(scenes/animalUlts.js)가 맡고, 무대 그림이 없을 때만 여기 값을 씀.
export const TIERS = {
  basic: { size: 0.74, life: 250, freeze: 52, shake: null, knock: 17, hop: 5, dim: 0, rays: false, zoom: 0, rocks: 2, crack: false, vibe: 8 },
  heavy: { size: 1.08, life: 380, freeze: 112, shake: [130, 0.003], knock: 44, hop: 16, dim: 0.14, rays: false, zoom: 0.6, rocks: 7, crack: 0.9, vibe: 22 },
  skill: { size: 1.4, life: 500, freeze: 145, shake: [210, 0.0046], knock: 64, hop: 26, dim: 0.42, rays: true, zoom: 1, rocks: 12, crack: true, vibe: 34 },
  ult: { size: 1.6, life: 560, freeze: 170, shake: [260, 0.0062], knock: 78, hop: 32, dim: 0.5, rays: true, zoom: 1, rocks: 13, crack: true, vibe: 44 },
};
const OF = { a1: 'basic', a2: 'heavy', el: 'skill', skill: 'skill', ult: 'ult' };
/** 이번 공격의 층. 적은 사건의 heavy(셋째 공격)·boss로 */
export const tierOf = (ev) => (ev?.side === 'e' ? (ev.boss || ev.heavy ? 'heavy' : 'basic') : OF[ev?.move] ?? 'basic');
/** 기 모으기 시간(ms): 이 층의 준비 동작 동안 바닥 고리와 빛 알갱이가 모임. 평타는 없음 */
export const GATHER = { basic: 0, heavy: 1, skill: 2, ult: 0 };
/** 맞은 쪽 동작: 평타 = 움찔(두 가지 번갈아) · 강타 = 젖혀짐이나 넘어짐 · 스킬 = 떠서 한 바퀴 */
export const reactOf = (tier, roll) => (tier === 'skill' || tier === 'ult' ? 'toss' : tier === 'heavy' ? (roll < 0.62 ? 'stagger' : 'fall') : 'hit');
/**
 * 성장 단계마다 기술 그림의 크기(2026-12-29 "어린, 성장기, 성체에 따라 스킬 크기 조정해줘"): 몸집(gauntlet.bodySize.stage)과 나란히 커짐.
 * 타격 자국 · 투사체 · 속성 · 응원 고리 · 필살기 그림에 모두 걸림. 맞는 범위와 피해는 규칙이 정하므로 그대로. 값은 config.gauntlet.fxGrow로 바꿈
 */
export const GROW_FX = { young: 0.62, teen: 0.82, adult: 1.05, myth: 1.2 };
export const growStage = (u) => (!u ? null : u.kind === 'chimera' || u.chimera || u.stage === 'spirit' || u.animalStage === 'spirit' ? 'myth' : u.kind === 'weak' ? 'young' : u.animalStage ?? u.stage ?? null);
/** 동물 u의 배율. 몬스터처럼 성장 단계가 없으면 1 */
export const growFx = (u, table = null) => { const k = growStage(u); return (k && (table?.[k] ?? GROW_FX[k])) || 1; };
// 필살기만 한 단계 더 줄인다. 기술과 평타, 영물·키메라에는 적용하지 않는다.
export const ultPictureScale = u =>
  u?.kind !== 'weak' && ['young','teen','adult'].includes(growStage(u)) ? 0.5 : 1;
export function actionFx(u, table, move) {
  return growFx(u, table) * (move === 'ult' ? ultPictureScale(u) : 1);
}
/** 닿은 순간의 수치(alphaImpact.alphaPlan과 같은 모양). weight = 덩치(0.65~1.1), grow = 성장 단계 배율 */
export function tierPlan(tier, { fx = 'claw', weight = 1, kill = false, show = true, grow = 1 } = {}) {
  const t = TIERS[tier] ?? TIERS.basic, w = weight, k = kill ? 1.15 : 1, big = tier !== 'basic', g = Math.sqrt(grow);      // g = 흔들림·밀림은 크기보다 덜 차이 나게
  return {
    fx, tier, big, kill, size: Math.round(78 * t.size * (0.75 + 0.25 * w) * (kill ? 1.08 : 1) * grow), life: t.life, freeze: Math.round(t.freeze * (0.85 + 0.15 * w) * k),
    shake: t.shake ? [t.shake[0], +(t.shake[1] * (0.7 + 0.3 * w) * k * g).toFixed(5)] : kill ? [90, 0.0018] : null,
    knock: Math.round(t.knock * (0.7 + 0.3 * w) * k * g), hop: Math.round(t.hop * g), dim: show ? +(t.dim * Math.min(1, grow)).toFixed(3) : 0, rays: t.rays && show && grow >= 0.8, zoom: t.zoom * Math.min(1, grow), rocks: Math.round(t.rocks * w * grow), crack: grow >= 0.8 && (t.crack === true || (typeof t.crack === 'number' && w >= t.crack)), vibe: t.vibe,
  };
}
