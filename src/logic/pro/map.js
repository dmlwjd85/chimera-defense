// 덱 대결 전장 '하늘섬'(2026-12-26): 다리 세 갈래 → 윗길이 무너짐 → 아랫길이 무너짐 → 가운데 한 길에서 한타.
// 좌표 = 1280×720 화면 자리(발밑). 그림(tools/scenery/sky_league.py)도 같은 숫자를 씀. 위아래는 비스듬히 본 땅이라 YS배로 멀게 셈.
// 두 기기가 같은 판을 따로 계산하므로 sin·cos·pow는 쓰지 않음(기기마다 끝자리가 다를 수 있음). 사칙연산과 제곱근만.
export const W = 1280, H = 720, YS = 1.4;
export const LANE = ['top', 'mid', 'bot'];
export const LANES = {
  top: { pts: [[215, 366], [300, 296], [430, 262], [640, 250], [850, 262], [980, 296], [1065, 366]], w: 30 },
  mid: { pts: [[215, 430], [430, 434], [640, 436], [850, 434], [1065, 430]], w: 58 },
  bot: { pts: [[215, 498], [300, 572], [430, 608], [640, 622], [850, 608], [980, 572], [1065, 498]], w: 34 },
};
/** 샛길: 윗길·아랫길과 가운데를 잇는 작은 다리(그 길이 무너지면 같이 없어짐) */
export const CROSS = [{ lane: 'top', a: [430, 262], b: [430, 434], w: 24 }, { lane: 'top', a: [850, 262], b: [850, 434], w: 24 }, { lane: 'bot', a: [430, 434], b: [430, 608], w: 26 }, { lane: 'bot', a: [850, 434], b: [850, 608], w: 26 }];
export const PLAZA = { x: 640, y: 436, rx: 205, ry: 86 };
export const HOME = [{ x: 150, y: 430, rx: 142, ry: 148 }, { x: 1130, y: 430, rx: 142, ry: 148 }];
export const CORE = [{ x: 92, y: 424 }, { x: 1188, y: 424 }];
export const TOWER_X = [352, 928];
export const dir = (side) => (side ? -1 : 1);

export const dist = (ax, ay, bx, by) => { const dx = ax - bx, dy = (ay - by) * YS; return Math.sqrt(dx * dx + dy * dy); };
/** 길 위 x에서의 가운데 y */
export function laneY(lane, x) {
  const P = LANES[lane].pts; if (x <= P[0][0]) return P[0][1];
  for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const a = P[i - 1], b = P[i], t = (x - a[0]) / (b[0] - a[0]), s = t * t * (3 - 2 * t); return a[1] + (b[1] - a[1]) * s; }
  return P.at(-1)[1];
}
const segD = (x, y, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1]; let t = ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy); t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - a[0] - vx * t, dy = y - a[1] - vy * t; return Math.sqrt(dx * dx + dy * dy); };
const ell = (x, y, e, k = 1) => { const a = (x - e.x) / (e.rx * k), b = (y - e.y) / (e.ry * k); return a * a + b * b < 1; };
/** 설 수 있는 땅인가. phase 0 = 세 길, 1 = 윗길 없음, 2 = 가운데만 */
export function groundAt(phase, x, y) {
  if (ell(x, y, HOME[0]) || ell(x, y, HOME[1]) || ell(x, y, PLAZA)) return true;
  const on = (l) => l === 'mid' || (l === 'top' ? phase < 1 : phase < 2);
  for (const l of LANE) if (on(l) && x > 205 && x < 1075 && Math.abs(y - laneY(l, x)) < LANES[l].w) return true;
  for (const c of CROSS) if (on(c.lane) && segD(x, y, c.a, c.b) < c.w) return true;
  return false;
}
const G = 8, GW = W / G, GH = H / G;
const grid = [0, 1, 2].map((p) => { const g = new Uint8Array(GW * GH); for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) g[j * GW + i] = groundAt(p, i * G + G / 2, j * G + G / 2) ? 1 : 0; return g; });
export const walk = (phase, x, y) => { const i = Math.floor(x / G), j = Math.floor(y / G); return i >= 0 && j >= 0 && i < GW && j < GH && grid[phase][j * GW + i] === 1; };
/** 곧장 걸어갈 수 있나 */
export function clear(phase, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0, n = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dy * dy) / 12));
  for (let i = 1; i <= n; i++) if (!walk(phase, x0 + dx * i / n, y0 + dy * i / n)) return false;
  return true;
}
/** 줄 위에서 땅인 마지막 자리(뛰어내릴 곳) */
export function land(phase, x0, y0, x1, y1) {
  for (let i = 12; i >= 0; i--) { const x = x0 + (x1 - x0) * i / 12, y = y0 + (y1 - y0) * i / 12; if (walk(phase, x, y)) return [x, y]; }
  return snap(phase, x1, y1);
}
/** 가장 가까운 땅 */
export function snap(phase, x, y) {
  if (walk(phase, x, y)) return [x, y];
  let best = null, bd = 1e9;
  for (let r = 1; r < 40 && !best; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const X = x + i * G, Y = y + j * G; if (!walk(phase, X, Y)) continue; const d = dist(x, y, X, Y); if (d < bd) { bd = d; best = [X, Y]; } }
  return best ?? [x < 640 ? 190 : 1090, 430];
}
// ---- 길 찾기: 길목 점들 사이의 가장 짧은 길(미리 계산) ----
const NODES = [[190, 430], [1090, 430], ...Object.values(LANES).flatMap((l) => l.pts), [430, 340], [850, 340], [430, 524], [850, 524], [560, 436], [720, 436], [250, 345], [250, 515], [1030, 345], [1030, 515]];
const NET = [0, 1, 2].map((p) => {
  const n = NODES.length, D = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : walk(p, ...NODES[i]) && walk(p, ...NODES[j]) && clear(p, ...NODES[i], ...NODES[j]) ? dist(...NODES[i], ...NODES[j]) : 1e9)));
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (D[i][k] + D[k][j] < D[i][j]) D[i][j] = D[i][k] + D[k][j];
  return D;
});
/** 지금 자리에서 목표로 갈 때 다음에 향할 점 */
export function route(phase, x, y, gx, gy) {
  if (clear(phase, x, y, gx, gy)) return [gx, gy];
  const D = NET[phase], A = [], B = [];
  NODES.forEach((q, i) => { if (!walk(phase, q[0], q[1])) return; const da = dist(x, y, q[0], q[1]), db = dist(gx, gy, q[0], q[1]); if (da < 420 && da > 6 && clear(phase, x, y, q[0], q[1])) A.push([i, da]); if (db < 420 && clear(phase, gx, gy, q[0], q[1])) B.push([i, db]); });
  let best = null, bd = 1e9;
  for (const [i, da] of A) for (const [j, db] of B) { const d = da + D[i][j] + db; if (d < bd - 1e-9) { bd = d; best = NODES[i]; } }
  return best ?? [gx, gy];
}
