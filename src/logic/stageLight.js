// 스테이지 빛(2026-12-28 그래픽 A급 ③): 동물과 적이 그 자리에 정말 서 있는 것처럼, 스테이지마다 빛 하나를 정해 몸 가장자리·그늘·그림자를 거기에 맞춤.
// 여기는 셈만(시험 tests/stageLight.test.js). 값은 config.gauntlet.light, 칠하기는 rig/alive/AliveGL.js의 LIT, 화면에 붙이기는 scenes/stageLight.js. 규칙·난이도와 상관없음
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); };
const dir = (x, y) => { const l = Math.hypot(x, y); return l > 1e-6 ? [x / l, y / l] : [0, -1]; };

/** 맞는 순간의 빛은 세 단계로 뚝뚝 줄어듦: 도트답고, 다시 칠하는 일도 세 번뿐 */
export const STEPS = 3;
export const stepOf = (left) => Math.max(0, Math.ceil(clamp(left) * STEPS - 1e-9));

/**
 * (x, y)에 선 몸이 받는 빛. face = 바라보는 쪽(왼쪽이면 그림이 뒤집혀 있어 빛의 좌우도 뒤집음), ally = 우리 동물(한 단 밝게), hits = [{ x, y, r 닿는 거리, p 세기, col, left(1→0) }]
 * 주광(key)은 늘 하나. 둘째 빛은 바닥에서 올라오는 빛(fill)에서 시작해 가까운 등불(lamps)과 방금 터진 타격 쪽으로 부드럽게 넘어감
 */
export function lightAt(L, x, y, face = 1, ally = false, hits = []) {
  const f = face < 0 ? -1 : 1, K = L.key, F = L.fill, kd = dir(K.at[0] - x, K.at[1] - y), b = ally ? L.ally ?? 1 : 1;
  let d = F.dir, col = F.col, a = F.a, w = F.w, glow = 0;
  const lean = (at, c, al, wd, t) => { const p = dir(at[0] - x, at[1] - y); d = dir(mix(d[0], p[0], t), mix(d[1], p[1], t)); col = col.map((v, i) => mix(v, c[i], t)); a = mix(a, al, t); w = mix(w, wd, t); };
  for (const m of L.lamps ?? []) { const t = ease(1 - Math.hypot(m.at[0] - x, (m.at[1] - y) * 1.3) / m.r); if (t > 0) lean(m.at, m.col, m.a, m.w ?? F.w, t); }
  for (const h of hits) { const t = clamp(1.25 * (1 - Math.hypot(h.x - x, h.y - y) / h.r)) * Math.min(1, 0.35 + 0.65 * (h.p ?? 1)) * stepOf(h.left) / STEPS; if (t > 0.05) { lean([h.x, h.y], h.col, 1, 2.6, t); glow = Math.max(glow, t); } }
  return { amb: [L.amb[0] * b, L.amb[1] * b, L.amb[2] * b, L.amb[3]], k1: [kd[0] * f, kd[1], K.w, K.a], c1: K.col, k2: [d[0] * f, d[1], w, a], c2: col, sh: [L.shade.w, L.shade.a, L.shade.cool], ink: L.ink ?? 0.3, glow };
}

/** 몸 모양 그림자: 빛이 뒤에서 오면(back) 앞쪽으로 뒤집혀 눕고, 앞에서 오면 뒤로 눕음. lift = 발이 땅에서 뜬 높이. 돌려주는 값: 자리, 납작한 정도(음수 = 뒤집힘), 기운 각도, 진하기 */
export function shadowAt(L, x, ground, lift = 0) {
  const S = L.shadow, dx = L.key.at[0] - x, dy = Math.max(120, ground - L.key.at[1]), lean = clamp(dx / dy, -0.9, 0.9), up = Math.max(0, lift);
  return { x: x - lean * up * 0.35, y: ground - 2, k: S.back ? -S.k : S.k, angle: (S.back ? -1 : 1) * lean * 34, alpha: S.a * Math.max(0.3, 1 - up / 170), scale: Math.max(0.72, 1 - up / 520) };
}
