// 구운 자료에서 발 자리를 읽어 '한 걸음에 실제로 얼마나 나아가는 그림인지'를 잰다. Phaser 없는 순수 코드(시험 tests/gait.test.js)
//  2026-12-26 "움직임이 슉슉 미끄러져 보이는데 걷기 뛰기로 정비례하게 움직이게": 보폭을 몸 크기로 어림하던 것을 그림에서 잰 값으로
import { bytes } from './aliveData.js';
import { extra } from './AliveGL.js';

const NEAR = 5;            // 땅에서 이만큼(원화 칸, u = 2일 때) 안이면 디딘 발
const fine = (o) => (o.u ?? 2) / 2;      // 더 촘촘히 찍은 종은 칸 수도 그만큼 많음

/** 땅에 닿는 부위마다 발끝 점들: [[꼭짓점 번호…]…] */
function soles(o) {
  const V = new Int16Array(bytes(o.vert).buffer), E = extra(o), by = new Map(), foot = o.foot + 1;      // E = 점마다 부위 · 일렁임 · 두께 · 끌리는 천
  for (let i = 0; i < o.nv; i++) { const l = E[i * 4]; if (l === o.head || E[i * 4 + 1] || E[i * 4 + 3]) continue; const y = V[i * 8 + 1]; if (!by.has(l)) by.set(l, []); by.get(l).push([i, y]); }
  const out = [], tol = 9 * (o.u ?? 2) / 2;
  for (const list of by.values()) { const low = Math.max(...list.map((q) => q[1])); if (foot - low > 22 * fine(o)) continue; out.push(list.filter((q) => q[1] >= low - tol).map((q) => q[0])); }
  return { V, W: bytes(o.vert), E, out };
}
/** k번째 장의 발들: [x(기준점에서 앞으로), 땅에서 뜬 높이]… 칸 단위 */
export function feetAt(o, k) {
  const S = (o._soles ??= soles(o)), M = (o._mat ??= new Int16Array(bytes(o.mat).buffer)), ax = o.ax ?? Math.round(o.w / 2), ground = o.foot + 1, ms = o.ms ?? 6, ts = o.ts ?? 16;
  return S.out.map((list) => {
    let low = -1e9, sx = 0, n = 0; const P = [];
    for (const i of list) {
      const px = S.V[i * 8], py = S.V[i * 8 + 1], pz = ms === 8 ? (S.E[i * 4 + 2] - 128) * .5 * o.u : 0; let x = 0, y = 0;
      for (let j = 0; j < 4; j++) { const w = S.W[i * 16 + 12 + j] / 255; if (!w) continue; const m = (k * o.nb + S.W[i * 16 + 8 + j]) * ms; x += w * ((M[m] * px + M[m + 1] * py) / 8192 + M[m + 4] / ts); y += w * ((M[m + 2] * px + M[m + 3] * py) / 8192 + M[m + 5] / ts); if (pz) { x += w * M[m + 6] * pz / 8192; y += w * M[m + 7] * pz / 8192; } }
      P.push([x, y]); low = Math.max(low, y);
    }
    for (const [x, y] of P) if (y > low - 4 * fine(o)) { sx += x; n++; }
    return [sx / n - ax, ground - low];
  });
}

/** 어림 보폭(선 키의 배)과 믿을 수 있는 범위. 발이 안 보이는 졸개(유령·눈사람)나 떠다니는 친구는 어림값을 씀 */
const SPAN = { walk: { guess: 0.52, min: 0.42, max: 0.72, hop: 0.8 }, run: { guess: 1.35, min: 1.05, max: 1.85, hop: 1.5 } };
export const HOP_REST = 0.3;   // 폴짝 걸음(tools/alive/hop.py)은 한 바퀴의 앞 30%를 움츠려 있음
/**
 * 한 바퀴 도는 동작(clip = 구운 이름 walk·run)의 실제 보폭. 디딘 발은 땅에 붙어 있어야 하므로, 디딘 발이 몸 뒤로 밀리는 빠르기가 곧 나아가는 빠르기.
 * 반환 { stride: 한 바퀴 거리(선 키의 배), hop: 움츠렸다 폴짝 뛰는 걸음인가 }
 */
export function travelOf(o, clip) {
  const memo = (o._travel ??= {}); if (memo[clip]) return memo[clip];
  const c = o.clips?.[clip] ?? (o.boss && clip === 'walk' ? o.clips.move : null), G = SPAN[clip]; if (!G) return null;
  if (!c || !o.vert || !o.mat) return (memo[clip] = { stride: G.guess, hop: false });
  if (o.clips.run?.n === 14 && !o.boss) return (memo[clip] = { stride: G.hop, hop: true });
  const n = c.n, F = Array.from({ length: n }, (_, i) => feetAt(o, c.f + i)), h = heightOf(o), d = [], near = (clip === 'run' ? NEAR + 3 : NEAR) * fine(o);
  for (let j = 0; j < F[0].length; j++) {
    const xs = F.map((q) => q[j][0]), low = Math.min(...F.map((q) => q[j][1])); if (Math.max(...xs) - Math.min(...xs) < h * 0.12) continue;      // 끌리는 꼬리·잎사귀
    for (let i = 0; i < n; i++) { const a = F[i][j], b = F[(i + 1) % n][j]; if (a[1] - low < near && b[1] - low < near && a[0] > b[0]) d.push(a[0] - b[0]); }
  }
  d.sort((a, b) => a - b); const v = d.length >= (clip === 'run' ? 2 : 3) ? d[Math.floor(d.length * (clip === 'run' ? 0.8 : 0.65))] * n / h : o.boss ? (clip === 'run' ? .84 : .48) : G.guess;      // 떠다니는 보스는 예전 어림값
  return (memo[clip] = { stride: Math.max(G.min * (o.boss ? .4 : o.den ? .8 : 1), Math.min(G.max, v)), hop: false, raw: v });      // 다리 짧은 졸개는 종종걸음 그대로
}
/** 선 키(칸) */
export function heightOf(o) { if (o._tall) return o._tall; const V = new Int16Array(bytes(o.vert).buffer); let y = 1e9; for (let i = 0; i < o.nv; i++) y = Math.min(y, V[i * 8 + 1]); return (o._tall = Math.max(24, o.foot + 1 - y)); }
