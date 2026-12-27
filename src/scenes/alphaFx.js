// 우두머리 공격이 닿는 순간의 그림(수치는 src/logic/alphaImpact.js). Graphics 한 장에 매 프레임 그림(새 그림 파일·물체 없음).
// 도트 그림과 어울리게: 굵은 덩어리 + 진한 외곽선(#291a1f) + 하얀 속. 처음 몇 장은 아주 크게, 뒤로 갈수록 빨리 사라짐.
import { clamp, ease } from './stormInk.js';

const OUT = 0x291a1f, HOT = 0xfff6dc;
const { sin, cos, PI, hypot, sqrt } = Math;
const rnd = (i) => { const n = sin(i * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };

/** 끝이 뾰족한 휘어진 칼자국: pts(점 줄)를 따라 가운데가 굵음. from~to(0~1) 부분만 그림 */
function blade(g, at, from, to, w, ink, a) {
  if (!(a > 0) || to - from < 0.02) return;
  const N = 12, L = [], R = [], l = [], r = [];
  for (let i = 0; i <= N; i++) {
    const k = from + (to - from) * i / N, [x, y] = at(k), [u, v] = at(Math.min(1, k + 0.02)), [U, V] = at(Math.max(0, k - 0.02));
    const d = hypot(u - U, v - V) || 1, nx = -(v - V) / d, ny = (u - U) / d, h = w * sin(PI * i / N) ** 0.75;
    L.push({ x: x + nx * (h + 3), y: y + ny * (h + 3) }); R.unshift({ x: x - nx * (h + 3), y: y - ny * (h + 3) });
    l.push([x, y, nx, ny, h]);
  }
  g.fillStyle(OUT, 0.85 * a).fillPoints([...L, ...R], true);
  for (const [m, col] of [[1, ink], [0.46, HOT]]) {
    const A = l.map(([x, y, nx, ny, h]) => ({ x: x + nx * h * m, y: y + ny * h * m })), B = l.map(([x, y, nx, ny, h]) => ({ x: x - nx * h * m, y: y - ny * h * m })).reverse();
    g.fillStyle(col, a).fillPoints([...A, ...B], true);
  }
}
/** 들쭉날쭉한 폭발 별(닿은 자리의 첫 번쩍) */
function burst(g, x, y, r, n, ink, a, seed = 1) {
  if (!(a > 0)) return;
  for (const [m, col] of [[1.14, OUT], [1, ink], [0.62, HOT]]) {
    const pts = [];
    for (let i = 0; i < n * 2; i++) { const t = PI * i / n + 0.2, d = r * m * (i % 2 ? 0.42 : 0.74 + 0.34 * rnd(i + seed)); pts.push({ x: x + cos(t) * d, y: y + sin(t) * d * 0.88 }); }
    g.fillStyle(col, a).fillPoints(pts, true);
  }
}
const quad = (A, B, C) => (k) => { const j = 1 - k; return [j * j * A[0] + 2 * j * k * B[0] + k * k * C[0], j * j * A[1] + 2 * j * k * B[1] + k * k * C[1]]; };

const shapes = {
  // 발톱: 위 뒤쪽에서 앞 아래로 긁어내리는 네 줄
  claw(g, x, y, d, r, ink, p) {
    for (let i = 0; i < 4; i++) {
      const o = (i - 1.5) * r * 0.36, s = 1 - Math.abs(i - 1.5) * 0.13, t = p - i * 0.018;
      blade(g, quad([x - d * r * 0.5 + o * d, y - r * 1.0 * s], [x + d * r * 0.62 + o * d, y - r * 0.3], [x + d * r * 0.1 + o * d, y + r * 0.92 * s]),
        ease((t - 0.42) / 0.5), ease(t / 0.13), r * 0.115 * s, ink, 1 - ease((t - 0.55) / 0.4));
    }
  },
  // 물기: 위아래 턱이 콱 닫힘(멈칫하는 동안 물고 있음) → 옆으로 찢으며 벌어짐
  bite(g, x, y, d, r, ink, p) {
    r *= 0.86; x += d * r * 0.2;   // 무는 자리는 맞은 쪽 몸 위로(때린 동물을 덜 가리게)
    const shut = ease(p / 0.09), tear = ease((p - 0.36) / 0.26), a = 1 - ease((p - 0.52) / 0.12), X0 = x + d * r * 0.5 * tear;
    if (a > 0) for (const s of [-1, 1]) {
      const gap = r * (1.05 * (1 - shut) - 0.1 + 0.75 * tear), gum = (k) => [X0 + (k - 0.5) * r * 2.1, y + s * (gap + r * 0.66 - r * 0.62 * (2 * k - 1) ** 2)];
      for (let i = 0; i < 6; i++) {   // 이빨: 앞쪽 송곳니가 가장 김
        const k = 0.1 + i * 0.16, [u, v] = gum(k), front = d > 0 ? i : 5 - i, len = r * [0.36, 0.44, 0.5, 0.56, 0.92, 0.4][front] * a, w = r * (front === 4 ? 0.17 : 0.135);
        const tip = [u - d * r * 0.05, v - s * len];
        g.fillStyle(OUT, 1).fillTriangle(u - w - 4, v, u + w + 4, v, tip[0], tip[1] - s * 9);
        g.fillStyle(0xfffdf2, 1).fillTriangle(u - w, v, u + w, v, tip[0], tip[1]);
        g.fillStyle(0xe9c9a0, 1).fillTriangle(u - d * w, v, u - d * w * 0.35, v, tip[0], tip[1]);
      }
      blade(g, gum, 0, 1, r * 0.17 * a, ink, 1);   // 잇몸 줄: 두꺼운 색 띠
    }
    // 찢긴 자국 셋
    for (let i = -1; i <= 1; i++) blade(g, quad([x - d * r * 0.7, y + i * r * 0.36 - r * 0.1], [x + d * r * 0.2, y + i * r * 0.34 + r * 0.12], [x + d * r * 1.35, y + i * r * 0.5 - r * 0.16]),
      ease((p - 0.6) / 0.36), ease((p - 0.36 - 0.02 * (i + 1)) / 0.12), r * (i ? 0.09 : 0.13), ink, p > 0.36 ? 1 - ease((p - 0.72) / 0.28) : 0);
  },
  // 뿔·이마 들이받기: 앞으로 터져 나가는 두꺼운 충격 고리 세 겹
  horn(g, x, y, d, r, ink, p) {
    for (let i = 0; i < 3; i++) {
      const t = clamp((p - i * 0.07) / 0.8), q = 1 - (1 - t) ** 3, R = r * (0.42 + 0.85 * q), cx = x + d * r * (0.1 + 0.75 * q - i * 0.12);
      blade(g, (k) => { const u = (k - 0.5) * PI * 0.92; return [cx + d * R * 0.5 * cos(u), y + R * sin(u)]; }, 0, 1, r * 0.13 * (1 - t) + 1, ink, t > 0 ? 1 - ease((t - 0.35) / 0.6) : 0);
    }
  },
  // 발차기: 아래에서 위로 걷어 올리는 두꺼운 초승달 둘
  kick(g, x, y, d, r, ink, p) {
    for (let i = 0; i < 2; i++) blade(g, (k) => { const u = 1.25 - 2.6 * k; return [x + d * (r * (0.95 - i * 0.34) * cos(u) - r * 0.35), y + r * (1.05 - i * 0.3) * sin(u)]; },
      ease((p - 0.36) / 0.5), ease((p - i * 0.03) / 0.15), r * (0.2 - i * 0.07), ink, 1 - ease((p - 0.5) / 0.4));
  },
  // 부리: 앞으로 꿰뚫는 긴 가시 셋
  peck(g, x, y, d, r, ink, p) {
    for (let i = -1; i <= 1; i++) blade(g, (k) => [x + d * (k * r * 1.7 - r * 0.7), y + i * r * (0.12 + 0.5 * k)], ease((p - 0.3) / 0.5), ease(p / 0.1), r * (i ? 0.07 : 0.15), ink, 1 - ease((p - 0.45) / 0.45));
  },
  // 내려찍기: 땅에서 솟는 돌기둥과 납작한 고리
  slam(g, x, y, d, r, ink, p) {
    const b = y + 46, a = 1 - ease((p - 0.45) / 0.5);
    for (let i = -4; i <= 4; i++) {
      if (!i) continue;
      const X = x + i * r * 0.3 * (0.6 + 0.4 * ease(p / 0.2)), h = r * (1.12 - Math.abs(i) * 0.19) * sin(PI * clamp(0.12 + p * 1.05)), w = r * 0.12;
      g.fillStyle(OUT, a).fillTriangle(X - w - 4, b + 3, X + w + 4, b + 3, X + i * r * 0.07, b - h - 7);
      g.fillStyle(i % 2 ? ink : HOT, a).fillTriangle(X - w, b, X + w, b, X + i * r * 0.07, b - h);
    }
  },
  // 붙잡기: 양쪽에서 오므려 쥐는 갈고리
  grab(g, x, y, d, r, ink, p) {
    const c = ease(p / 0.16), a = 1 - ease((p - 0.5) / 0.4);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const o = (i - 1) * r * 0.42;
      blade(g, quad([x + s * r * 1.25, y + o - r * 0.3], [x + s * r * (1.2 - 0.35 * c), y + o + r * 0.3], [x + s * r * (0.9 - 0.78 * c), y + o + r * 0.05]), 0, c, r * 0.1, ink, a); }
  },
};

/** 몸 앞에 그리는 것: 번쩍 별 → 종 모양 이펙트 → 튀는 돌·불티 */
export function drawAlpha(g, f, p, dust) {
  const { x, y, dir: d, plan: q, ink } = f, r = q.size;
  if (p < 0.19) burst(g, x, y, r * (q.tier === 'basic' ? 0.56 : 1) * (0.62 + 0.75 * ease(p / 0.08)) * (1 - ease((p - 0.1) / 0.09)), q.big ? 11 : 9, ink, 1, f.seed);   // 흐려지지 않고 오그라들며 사라짐
  shapes[q.fx](g, x, y, d, r, ink, p);
  const t = p * f.life / 1000;
  for (let i = 0; i < q.rocks; i++) {   // 돌·불티: 맞은 쪽으로 더 많이, 포물선
    const vx = (d * (0.35 + 0.9 * rnd(i + 3)) - 0.35 * rnd(i + 9)) * r * 5.2, vy = -(0.7 + 1.5 * rnd(i + 5)) * r * 3.2, X = x + vx * t, Y = Math.min(y + 48, y + 26 + vy * t + r * 11 * t * t), s = 3 + 5 * rnd(i + 7);
    g.fillStyle(OUT, 1 - ease((p - 0.6) / 0.4)).fillRect(X - s / 2 - 2, Y - s / 2 - 2, s + 4, s + 4);
    g.fillStyle(i % 3 ? dust : HOT, 1 - ease((p - 0.6) / 0.4)).fillRect(X - s / 2, Y - s / 2, s, s);
  }
}
/** 몸 뒤(땅·배경)에 그리는 것: 배경 어둡게 → 집중선 → 땅 갈라짐·먼지 고리 */
export function drawAlphaGround(g, f, p, dust) {
  const { x, y, dir: d, plan: q, ink } = f, r = q.size, b = y + 50;
  const dim = q.dim * (1 - ease((p - 0.22) / 0.4));
  if (dim > 0.01) g.fillStyle(0x0a0712, dim).fillRect(-60, -60, 1400, 840);
  if (q.rays && p < 0.42) {
    const a = 0.34 * (1 - ease((p - 0.12) / 0.3));
    for (let i = 0; i < 22; i++) {
      const u = 2 * PI * (i + 0.6 * rnd(i + f.seed)) / 22, R = r * (1.9 + 0.8 * rnd(i + 2)), w = 0.012 + 0.022 * rnd(i + 4);
      g.fillStyle(i % 3 ? HOT : ink, a).fillTriangle(x + cos(u) * R * 1.35, y + sin(u) * R, x + cos(u - w) * 1500, y + sin(u - w) * 1500, x + cos(u + w) * 1500, y + sin(u + w) * 1500);
    }
  }
  const k = 1 - (1 - p) ** 3, a = 1 - p;
  g.lineStyle(5 * a + 1, dust, 0.8 * a).strokeEllipse(x, b, r * (0.6 + 2.6 * k), r * (0.14 + 0.5 * k), 28);
  if (q.crack) for (let i = 0; i < 7; i++) {   // 갈라진 땅(납작한 원근)
    const u = 2 * PI * (i + 0.4 * rnd(i + f.seed + 1)) / 7, len = r * (0.75 + 0.7 * rnd(i + 6)) * ease(p / 0.12); let X = x, Y = b;
    for (let j = 1; j <= 3; j++) { const v = u + (rnd(i * 5 + j) - 0.5) * 0.9, nX = X + cos(v) * len / 3, nY = Y + sin(v) * len * 0.3 / 3; g.lineStyle(5 - j, OUT, 0.8 * (1 - ease((p - 0.6) / 0.4))).lineBetween(X, Y, nX, nY); X = nX; Y = nY; }
  }
  for (let i = 0; i < 8; i++) {   // 양옆으로 밀려나는 흙먼지
    const s = i % 2 ? 1 : -1, X = x + s * r * (0.35 + (0.8 + 0.5 * rnd(i)) * k) + d * r * 0.2 * k, R = r * (0.13 + 0.16 * rnd(i + 8)) * (0.6 + sqrt(p));
    const e = Math.max(3, Math.round(R * 0.5)), yy = b - R * 0.5 - 16 * k * rnd(i + 11);   // 도트처럼 네모 덩어리로
    for (let j = 0; j < 4; j++) g.fillStyle(dust, 0.5 * a).fillRect(X + (rnd(i * 4 + j) - 0.5) * R * 2.4 - e / 2, yy + (rnd(i * 7 + j) - 0.5) * R * 1.3 - e / 2, e, e);
  }
}
