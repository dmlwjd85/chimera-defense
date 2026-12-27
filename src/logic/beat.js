// 네 단계 공격의 박자와 위력(2026-12-27 "손맛은 유지하게 평타, 강타, 스킬, 필살기 이걸 비율에 맞게 연출해서 넣어줘").
//  재 보니 강타·스킬이 평타와 피해가 거의 같고(×1.0~1.2) 필살기는 오히려 평타보다 약했음(×0.3~0.4). 횟수도 강타가 평타만큼 잦아 층이 안 보였음.
//  - 박자: 평타를 min~max번 친 다음 센 공격(강타 a2 · 스킬 el) 한 번. 센 공격은 연달아 나오지 않음 → "툭, 툭, 쾅"
//  - 위력: 평타를 조금 낮추고 그만큼 센 공격과 필살기에 옮김. 단계마다 넣는 피해의 합은 예전과 같게 맞춤(tools/beat-sim.mjs)
//  - 필살기: 신화·키메라는 게이지를 1.8배 모아야 나오고 그만큼 셈. 앞 필살기가 끝나기 전에는 다음 것이 기다림(gap, 전투 시계 초)
// 값은 config.gauntlet.beat(없으면 아래). 연출 크기는 blowTiers.js. 순수 계산만.
export const BEAT = {
  on: true,
  min: 2, max: 3, chance: 0.55,          // 평타 min번 뒤부터 chance 확률로, max번이면 꼭 센 공격
  weights: { a2: 70, el: 30 }, finish: 1.4,          // 센 공격 가운데 강타 : 스킬. 약해진 적에게는 강타가 finish배 잘 나옴
  pow: {          // 한 방 배수(예전 = 모두 1)
    young: { a1: 0.97 }, teen: { a1: 0.83, a2: 1.35 }, adult: { a1: 0.75, a2: 1.25, el: 1.6 }, myth: { a1: 0.73, a2: 1.25, el: 1.7 },
  },
  ult: { young: 1.6, teen: 1.8, adult: 2.7, myth: 3.2 }, ultHelp: 0.6, ultMulti: 1.4,          // 필살기 한 방(배수) · 탱커와 응원꾼은 ×ultHelp(도움이 본업) · 신화 딜러의 이어 때리기 배수
  ultNeed: { adult: 1.2, myth: 1.8 },          // 필살기 게이지 필요량에 곱함
  foe: { basic: 0.85, heavy: 1.3 },          // 졸개: 평타 둘, 강타 하나(합은 3)
  gapTap: 1.1, gapAuto: 2,          // 앞 필살기 뒤 이만큼은 기다림: 눌렀을 때 · 저절로 나갈 때
};
export const beatOf = (data) => { const c = data?.config?.gauntlet?.beat; return c ? { ...BEAT, ...c } : BEAT; };
const STRONG = new Set(['a2', 'el', 'skill', 'ult']);
export const isStrong = (move) => STRONG.has(move);

/** 이번에 칠 것. have = 쓸 수 있는 기술 이름, ctx = { hybrid, low: 적이 약해짐, el: 스킬을 쓸 수 있음, bonus: 스킬 확률 더하기, boss, bossMult } */
export function beatMove(u, have, rng, B, ctx = {}) {
  const strong = ['a2', 'el'].filter((k) => have.includes(k) && (k !== 'el' || ctx.el));
  if (!strong.length) return 'a1';
  const n = u.beatN ?? (u.uid ?? 0) % (B.min + 1);          // 첫 교전에 모두가 한꺼번에 강타를 치지 않게
  if (n < B.min) return 'a1';
  if (!ctx.hybrid && n < B.max && rng() >= B.chance) return 'a1';          // 하이브리드는 늘 세 번째마다
  if (strong.length < 2) return strong[0];
  const w = { a2: B.weights.a2 * (ctx.low ? B.finish : 1), el: (B.weights.el + (ctx.bonus ?? 0)) * (ctx.boss ? ctx.bossMult ?? 1 : 1) };
  return rng() * (w.a2 + w.el) < w.a2 ? 'a2' : 'el';
}
/** 친 다음 박자 세기 */
export function countBeat(u, move) { u.beatN = isStrong(move) ? 0 : (u.beatN ?? (u.uid ?? 0) % 3) + 1; }
/** 한 방 배수 */
export const powOf = (B, tier, move) => (B.on ? B.pow[tier]?.[move] ?? 1 : 1);
/** 지금 필살기를 내도 되나(앞 것이 끝났나) */
export const ultTurn = (state, u, B) => { const d = (state.encTime ?? 0) - (state.ultLastAt ?? -99); return d < 0 || d >= (u.ultGo ? B.gapTap : B.gapAuto); };
