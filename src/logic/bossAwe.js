// 보스의 압도적인 힘(2026-12-28 "보스 연출에서도 완전 압도적인 힘을 느낄 수 있으면 좋겠어"). 여기는 셈만(시험 tests/bossAwe.test.js), 화면에 붙이기는 scenes/bossAwe.js.
// 그림뿐이고 규칙·피해·난이도와 상관없음. 값은 config.gauntlet.awe
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); }, out3 = (t) => 1 - (1 - clamp(t)) ** 3, span = (t, a, b) => clamp((t - a) / (b - a));

/**
 * 등장(초). 전투 시계가 멈춰 있는 동안만 나오므로 싸움에는 영향 없음
 *  어두워지고 우리 편이 나와 섬 → 하늘에 눈이 뜸 → 차원문 안에서 쿵, 쿵 → 뛰어나와 내려찍음 → 포효(우리 편이 밀려남) + 이름 → 막대가 차오름
 */
export const ENTER = { T: 3.45, run: [0.05, 0.95], eyes: 0.40, thud: [0.80, 1.20], leap: [1.42, 1.72], land: 1.72, roar: 2.02, say: 2.50, title: 2.10, hush: 2.98, fill: 2.75 };
export function enterBeat(t) {
  const E = ENTER, step = (at) => out3(span(t, at - 0.10, at + 0.16)), leap = span(t, ...E.leap), roar = t >= E.roar && t < E.hush ? 1 - 0.55 * span(t, E.roar + 0.25, E.hush) : 0, off = ease(span(t, E.hush, E.T));
  return {
    bars: ease(t / 0.24) * (1 - off), dark: ease(t / 0.45) * (1 - 0.65 * off), run: ease(span(t, ...E.run)),
    eyes: span(t, E.eyes, E.eyes + 0.08) * (1 - off), face: (0.32 * ease(span(t, E.eyes, E.thud[1])) + 0.68 * out3(span(t, E.land, E.land + 0.2))) * (1 - off),
    seen: span(t, 0.66, 0.78), shade: t < E.land, path: 0.16 * step(E.thud[0]) + 0.18 * step(E.thud[1]) + 0.66 * ease(leap), arc: 4 * leap * (1 - leap), grow: 0.80 + 0.12 * step(E.thud[0]) + 0.08 * step(E.thud[1]),
    roar, brace: out3(span(t, E.land, E.land + 0.22)) * 0.35 + 0.65 * ease(span(t, E.roar, E.roar + 0.5)), title: t >= E.title, away: off, fill: ease(span(t, E.fill, E.T)),
  };
}

/**
 * 마지막 모습(초). 이긴 뒤의 느린 화면 안에서만 나옴
 *  먹빛 한 장 → 천천히 무너짐 → 쿵 → 위에서부터 부서져 차원문으로 빨려 듦 → 문이 무너지고 어둠이 걷힘
 */
export const FALL = { T: 2.75, thud: 0.66, say: 0.30, ash: [0.98, 2.15], gate: 1.95, cheer: 1.90, light: [1.25, 2.35] };
export function fallBeat(t) {
  const E = FALL, off = ease(span(t, E.T - 0.4, E.T)); return { bars: ease(t / 0.22) * (1 - off), ash: span(t, ...E.ash), dark: 0.86 * (1 - ease(span(t, ...E.light))), say: span(t, E.say, E.say + 0.2) * (1 - off), eyes: 1 - span(t, E.thud, E.thud + 0.5) };
}
/** 그림의 점마다 부서질 차례(0~1): 위에서부터, 덩어리로 들쭉날쭉. (x, y)는 0~1, n = 난수 0~1 */
export const ashOrder = (x, y, n) => clamp(0.60 * y + 0.10 * (1 - x) + 0.30 * n);
/** 부서진 알갱이 한 걸음: 떠오르다가 (gx, gy)로 빨려 듦. 살아 있으면 true */
export function stepAsh(q, dt, gx, gy) {
  q.age += dt; if (q.age > q.life) return false; const k = q.age / q.life, pull = 5200 * k * k, dx = gx - q.x, dy = gy - q.y, d = Math.hypot(dx, dy) || 1; if (d < 26 && k > 0.3) return false;
  q.vx += (dx / d * pull - q.vx * 1.6) * dt; q.vy += (dy / d * pull - q.vy * 1.6) * dt; q.x += q.vx * dt; q.y += q.vy * dt; return true;
}

/** 세상의 색: mul = 다 어두워졌을 때의 색 곱[r, g, b], dark 0~1, shade = 원래 덮던 어둡기(0~1) */
export function worldTint(mul, dark, shade = 1, flash = 0) {
  const d = clamp(dark), q = (m) => Math.round(255 * clamp((1 + (m - 1) * d) * shade + flash * 0.5)); return (q(mul[0]) << 16) | (q(mul[1]) << 8) | q(mul[2]);
}
/** 싸우는 동안의 어둡기: 단계가 오를수록 짙어짐. 기를 모으면 거의 다 */
export const moodOf = (phase, charging = 0) => clamp(0.34 + 0.14 * (Math.max(1, phase) - 1) + 0.56 * charging, 0, 0.98);

/** 되풀이해도 같은 난수 */
export const dice = (seed) => { let s = (seed * 7919) % 2147483647 || 7; return () => (s = (s * 48271) % 2147483647) / 2147483647; };
/** 땅이 갈라지는 금: 가운데서 뻗는 큰 금과 거기서 갈라지는 잔금. [[x, y, 굵기]…]의 목록(반지름 1 안, 위아래로 눌러 땅에 누운 모양) */
export function crackPaths(seed, { arms = 9, flat = 0.42 } = {}) {
  const r = dice(seed), L = [], grow = (x, y, ang, len, w, depth) => {
    const P = [[x, y * flat, w]]; let a = ang; const n = Math.max(3, Math.round(len * 11));
    for (let i = 1; i <= n; i++) {
      a += (r() - 0.5) * 0.95; a += (ang - a) * 0.35; const d = (len / n) * (0.7 + 0.6 * r()); x += Math.cos(a) * d; y += Math.sin(a) * d; const k = w * (1 - i / (n + 1)); P.push([x, y * flat, k]);
      if (depth && i > 1 && i < n && r() < 0.42) grow(x, y, a + (r() < 0.5 ? -1 : 1) * (0.5 + 0.7 * r()), len * (0.22 + 0.24 * r()), k * 0.6, depth - 1);
    }
    L.push(P);
  };
  const t0 = r() * Math.PI * 2; for (let i = 0; i < arms; i++) grow(0, 0, t0 + (i + 0.55 * (r() - 0.5)) * (Math.PI * 2 / arms), 0.62 + 0.36 * r(), 1, 2);
  return L;
}

/** 튀어 오르는 조각 하나의 한 걸음. z = 땅에서 뜬 높이. 한 번 튀고 구르다 멈춤. 살아 있으면 true */
export function stepChunk(q, dt, g = 1500) {
  q.age += dt; if (q.age > q.life) return false; q.vz -= g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.rot += q.spin * dt;
  if (q.z < 0) { q.z = 0; if (q.vz < -160 && !q.hop) { q.hop = 1; q.vz *= -0.34; q.vx *= 0.55; q.vy *= 0.55; q.spin *= 0.5; } else { q.vz = 0; q.vx *= 0.82; q.vy *= 0.82; q.spin = 0; } } return true;
}
/** 조각을 뿌림. pow 0~1.4, side = 치우칠 쪽(-1 왼쪽, 0 고르게) */
export function spill(r, x, y, pow, side = 0) {
  return Array.from({ length: Math.round(5 + 9 * pow) }, () => { const a = -Math.PI * r(), v = (150 + 330 * r()) * (0.55 + 0.6 * pow); return { x: x + (r() - 0.5) * 60 * pow, y: y + (r() - 0.5) * 16, z: 6 * r(), vx: Math.cos(a) * v + side * 130 * pow, vy: (r() - 0.45) * 90, vz: (330 + 420 * r()) * (0.5 + 0.55 * pow), rot: r() * 360, spin: (r() - 0.5) * 900, age: 0, life: 0.9 + 0.7 * r(), k: 0.6 + 0.7 * r() * (0.6 + 0.5 * pow), n: Math.floor(r() * 6) }; });
}
/** 한 방의 세기(0 없음 ~ 1.4)에 따른 흔들림: [걸리는 ms, 크기, 멈칫 초, 진동 ms] */
export const quakeOf = (pow) => [Math.round(130 + 260 * pow), 0.003 + 0.0098 * pow, 0.03 + 0.07 * Math.min(1, pow), Math.round(12 + 55 * pow)];
/** 보스가 작은 매에는 끄떡없음: 그 한 방이 남은 체력에서 차지하는 몫에 따라 번쩍임의 진하기 0~1 */
export const flinch = (tier, share) => (tier === 'ult' ? 1 : tier === 'skill' ? 0.6 : tier === 'heavy' ? 0.32 : share > 0.05 ? 0.3 : 0);
