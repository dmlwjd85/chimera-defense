// 기민한 몸짓(2026-12-28 "동물들이 중간 중간 멍하니 서 있는것처럼 보일 때가 있어. 이 틈을 줄여줘. 기민하게 움직이고 매순간 반응하고 있는 것처럼 보여야해").
// 여기는 셈만(시험 tests/alert.test.js). 화면에 붙이기는 scenes/alert.js. 그림뿐이고 규칙·피해·난이도와 상관없음
export const ALERT = {
  gap: { near: [0.30, 0.75], far: [0.35, 0.95], tank: [0.45, 1.0] },      // 서 있다가 다음 몸짓까지(초, 보이는 시간). 1초를 넘기지 않음
  step: [28, 44],      // 잔걸음 길이(px). 발을 떼는 거리(gait.js STEP_OFF 24)보다 길어야 걸음
  leash: [46, 24],      // 제자리에서 벗어나도 되는 만큼(가로, 세로)
  shock: 235,      // 옆에서 크게 맞은 것을 알아채는 거리
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** 되풀이해도 같은 값이 나오는 작은 난수(전투 규칙의 난수를 건드리지 않게 따로 둠) */
export class Dice { constructor(seed = 7) { this.s = seed % 2147483647 || 7; } next() { this.s = (this.s * 48271) % 2147483647; return this.s / 2147483647; } in([a, b]) { return a + (b - a) * this.next(); } }

/** (x, y)에 섰을 때 가장 가까운 이와의 사이. 1이면 몸 하나만큼, 0이면 똑같은 자리 */
export function spacing(x, y, others, size = 1) { const k = Math.sqrt(size); let n = 9; for (const o of others) n = Math.min(n, Math.hypot((x - o[0]) / (100 * size), (y - o[1]) / (60 * k))); return n; }
export const TIGHT = 0.72;
/**
 * 어디로 한 발 옮길까. at = 지금 선 자리, home = 제자리, others = 가까이 있는 이들의 자리, face = 바라보는 쪽(1 오른쪽), role = 역할, size = 몸집 배율
 * 몇 군데를 떠올려 보고, 제자리에서 멀지 않고 남과 겹치지 않는 곳을 고름. 갈 데가 마땅치 않으면 null
 *  재주꾼은 앞뒤로 크게, 쏘는 친구는 옆(위아래)으로, 응원은 작게, 탱커는 앞으로
 */
export function pickStep({ at, home, others = [], face = 1, role = 'skirm', size = 1, bounds = null }, dice) {
  const [a, b] = ALERT.step, k = Math.sqrt(size), LX = ALERT.leash[0] * k, LY = ALERT.leash[1] * k, now = Math.min(1.1, spacing(at[0], at[1], others, size)), tight = now < TIGHT; let best = null, top = -1e9;      // 붙어 있으면 멀찍이 비켜섬
  for (let i = 0; i < (tight ? 10 : 7); i++) {
    const ang = dice.next() * Math.PI * 2, d = (a + (b - a) * dice.next()) * k, wide = role === 'ranged' ? 0.72 : 1, tall = role === 'ranged' ? 0.95 : 0.62; let dx = Math.cos(ang) * d * wide, dy = Math.sin(ang) * d * tall;
    const len = Math.hypot(dx, dy); if (len < a) { dx *= a / len; dy *= a / len; }
    const x = at[0] + dx, y = at[1] + dy; if (bounds && (y < bounds.min || y > bounds.max || x < 90 || x > 1190)) continue;
    const ox = Math.abs(x - home[0]) / LX, oy = Math.abs(y - home[1]) / LY, out = Math.max(ox, oy); if (out > (tight ? 2.4 : 1.6)) continue;
    const near = spacing(x, y, others, size), s = (tight ? -0.7 : -1.6) * Math.max(0, out - 0.55) ** 2 + (tight ? 5 : 2.4) * Math.min(1.15, near) + (role === 'bruiser' ? 0.25 * Math.sign(dx * face) : 0) + 0.35 * dice.next(); if (s > top) { top = s; best = [x, y, near]; }
  }
  return best && best[2] >= Math.min(0.92, now) - 0.02 ? [best[0], best[1]] : null;      // 지금보다 더 붙는 쪽으로는 가지 않음
}
/** 틈에 무엇을 할까. can(이름) = 그 동작 그림이 있는가, touch = 맞닿을 만한 적이 앞에 있음 */
export function pickBit({ role, touch, last }, can, dice) {
  const T = [['step', role === 'bruiser' ? 3 : role === 'support' ? 3 : 4.6], ['rdy2', 2.4], ['jab', touch && role !== 'ranged' && role !== 'support' ? 1.8 : 0], ['leap', 0.8], ['block', touch ? 0.9 : 0.3], ['dodge', touch ? 0.5 : 0], ['taunt', role === 'bruiser' ? 0.7 : 0.25]].filter(([n, w]) => w > 0 && (n === 'step' || can(n)) && (n !== last || n === 'step'));
  let r = dice.next() * T.reduce((q, t) => q + t[1], 0); for (const [n, w] of T) { r -= w; if (r <= 0) return n; } return 'step';
}
/** 옆에서 큰일이 났을 때의 움찔: 가까울수록 빨리(ms). 멀면 null */
export const shockDelay = (dist) => (dist > ALERT.shock ? null : Math.round(30 + clamp(dist / ALERT.shock, 0, 1) * 130));
