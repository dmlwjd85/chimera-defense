// 도트 지구본(2026-12-25 "지구본이랑 옆에 먹이랑 도트 톤이 완전 안 맞아서"): 둥근 면의 칸마다 지도를 읽어 빛을 받은 색으로 찍는 순수 함수(node로도 그려 봄).
import { Dots, RAMP, INK, tone } from './dotgen.js';
const hx = (s) => s.split(' ').map((c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]);
const MAT = [
  hx('#0c1238 #13205a #1c3580 #2650a8 #3672cc #529ae6 #86c8f6 #c8f0ff'),   // 바다
  hx('#10281e #1a4026 #2a5e2c #428236 #64a440 #8ec454 #bade78 #e6f4ae'),   // 초원
  hx('#0a2020 #123428 #1c4c30 #2a6a38 #3f8a42 #60a852 #8cc66e #c0e09a'),   // 숲
  hx('#3c1e1c #623424 #8e5230 #b87840 #da9e54 #f0c274 #fce09e #fff4cc'),   // 사막
  hx('#2a2218 #48381e #6c5828 #907c34 #b2a044 #d0be5e #e8d888 #f8f0bc'),   // 사바나
  hx('#3a4470 #5a6c98 #8096bc #a6bcd6 #c8d8e8 #e2ecf4 #f4f9fc #ffffff'),   // 눈
  hx('#201822 #382c34 #54444a #746260 #96827a #b6a498 #d4c6ba #f0e8de'),   // 산
  hx('#444e78 #6a78a0 #94a4c2 #bccadc #dae4ee #eef4f8 #ffffff #ffffff'),   // 구름
];
export const CONT_ID = { eurasia: 1, america: 2, africa: 3, oceania: 4, antarctica: 5 };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
const RAD = Math.PI / 180, L = [-0.48, 0.56, 0.68];
const discs = new Map();
/** 반지름 R칸인 둥근 면의 칸마다 앞면 방향과 밝기 */
function disc(R) {
  let q = discs.get(R); if (q) return q;
  const S = R * 2 + 2, px = [], n = [];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const X = (x + 0.5 - S / 2) / R, Y = (S / 2 - y - 0.5) / R, d = X * X + Y * Y;
    if (d > 1) { if (Math.sqrt(d) * R < R + 0.95) n.push(-1, 0, 0, 0, 0); else continue; } else { const Z = Math.sqrt(1 - d), lam = X * L[0] + Y * L[1] + Z * L[2]; const H = Math.max(0, X * -0.262 + Y * 0.306 + Z * 0.915); n.push(1, X, Y, Z, 0.2 + 0.56 * Math.max(-0.1, lam) + (d > 0.8 && lam > 0.2 ? (d - 0.8) * 0.5 : 0)); px.push([x, y, H ** 60]); continue; }
    px.push([x, y, 0]);
  }
  q = { S, px, n }; if (discs.size > 12) discs.clear(); discs.set(R, q); return q;
}
/** 지구 한 장을 d(RGBA, S×S)에 그림. map = { w, h, d(RGBA) } · hl = 도드라지게 할 대륙 번호 · pulse 0~1 · drift = 구름이 흐른 도수 · streak = 빨리 도는 정도 */
export function paintGlobe(out, R, map, { lon = 0, tilt = 0, hl = 0, pulse = 0, drift = 0, streak = 0 } = {}) {
  const { S, px, n } = disc(R), st = Math.sin(tilt * RAD), ct = Math.cos(tilt * RAD), mw = map.w, mh = map.h, md = map.d, big = R >= 50;
  for (let i = 0, j = 0; i < px.length; i++, j += 5) {
    const x = px[i][0], y = px[i][1], o = (y * S + x) * 4;
    if (n[j] < 0) { out[o] = INK[0]; out[o + 1] = INK[1]; out[o + 2] = INK[2]; out[o + 3] = 255; continue; }
    const X = n[j + 1], Y = n[j + 2], Z = n[j + 3], sy = ct * Y + st * Z, cz = -st * Y + ct * Z;
    const la = Math.asin(sy < -1 ? -1 : sy > 1 ? 1 : sy) / RAD, lo = lon + Math.atan2(X, cz) / RAD;
    let u = Math.floor(((lo + 180) / 360) * mw) % mw; if (u < 0) u += mw; const v = Math.min(mh - 1, Math.max(0, Math.floor(((90 - la) / 180) * mh)));
    let m = (v * mw + u) * 4, mat = md[m] >> 4, t = n[j + 4] + ((md[m] & 15) - 7.5) * 0.032;
    const c = md[m + 1];
    if (mat === 0) t += px[i][2] * 0.5;
    if (hl) t += c === hl ? 0.1 + 0.12 * pulse : -0.17;
    let uc = Math.floor(((lo + drift + 180) / 360) * mw) % mw; if (uc < 0) uc += mw;
    const cl = md[(v * mw + uc) * 4 + 2];
    if (cl > 150 && !hl) { mat = 7; t = n[j + 4] + 0.16 + (cl - 200) * 0.0011; } else if (cl > 95 && !hl) t -= 0.07;
    if (streak > 0.05) { const k = Math.sin(la * 0.55 + 3) * Math.sin(la * 1.7); t += k * 0.16 * streak; }
    let q = Math.floor(t * 8 + (big ? 0.42 : 0.3) * BAYER[(y & 3) * 4 + (x & 3)]); q = q < 0 ? 0 : q > 7 ? 7 : q;
    const r = MAT[mat][q]; out[o] = r[0]; out[o + 1] = r[1]; out[o + 2] = r[2]; out[o + 3] = 255;
  }
  return S;
}
export const discSize = (R) => R * 2 + 2;

const cl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** 받침: 놋쇠 자오선 고리(눈금) + 위아래 축 못 + 깎아 만든 나무 받침. 돌려줌 { D, cx, cy } (cx, cy = 지구 가운데 칸) */
export function dotStand(R) {
  const w = Math.max(3, Math.round(R * 0.1)), g = Math.max(2, Math.round(R * 0.05)), r0 = R + g, r1 = r0 + w, bh = Math.max(7, Math.round(R * 0.26)), pad = 3 + Math.round(R * 0.06);
  const S = (r1 + pad) * 2, D = new Dots(S, S + bh), cx = S / 2, cy = S / 2, tilt = 23 * RAD, B = RAMP.brass, a0 = -Math.PI / 2 + tilt + 0.01, a1 = Math.PI / 2 + tilt - 0.01;
  const light = (nx, ny) => nx * -0.5 + ny * -0.86;
  // 받침(고리 뒤): 기둥 → 접시 → 굽
  const yb = cy + r1 - 2, P = [[0, 0.2, 0.13, B], [0.2, 0.42, 0.2, B], [0.42, 0.72, 0.52, RAMP.wood], [0.72, 0.84, 0.6, B], [0.84, 1, 0.68, RAMP.wood]];
  D.each((x, y) => {
    const v = (y + 0.5 - yb) / bh; if (v < 0 || v >= 1.02) return null;
    const p = P.find((q) => v >= q[0] && v < q[1]) ?? P[4], hw = p[2] * R * (p === P[2] ? 0.72 + 0.28 * ((v - 0.42) / 0.3) : 1), u = (x + 0.5 - cx) / hw;
    if (Math.abs(u) > 1) return Math.abs(x + 0.5 - cx) < hw + 1 ? INK : null;
    if (v > 0.98) return INK;
    const f = (v - p[0]) / (p[1] - p[0]), t = 0.22 + 0.5 * Math.sqrt(1 - u * u) - 0.34 * u + (f < 0.34 ? 0.14 : f > 0.75 ? -0.14 : 0) - (u < -0.3 && u > -0.55 ? -0.1 : 0);
    return tone(p[3], t);
  });
  // 고리
  D.each((x, y) => {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, q = Math.hypot(dx, dy); if (q < r0 - 1 || q > r1 + 1) return null;
    let a = Math.atan2(dy, dx); if (a < a0 - 0.5) a += Math.PI * 2; if (a < a0 || a > a1) return null;
    if (q < r0 || q > r1) return INK;
    const u = (q - r0) / w, nx = dx / q, ny = dy / q, sl = Math.cos(Math.PI * (1 - u));
    let t = 0.54 + 0.4 * -sl * -1 * light(nx, ny) + 0.08 * Math.sin(Math.PI * u);
    const deg = (a - tilt) / RAD; if (w >= 5 && Math.abs(((deg % 10) + 15) % 10 - 5) < 0.7 && u > 0.2 && u < 0.62) t -= 0.3;
    return tone(B, t);
  });
  // 축 못
  for (const s of [-1, 1]) {
    const ax = cx + Math.sin(tilt) * -s * (r0 + w * 0.4), ay = cy + Math.cos(tilt) * s * (r0 + w * 0.4), k = Math.max(2.4, w * 0.82);
    for (let y = Math.floor(ay - k - 1); y <= ay + k + 1; y++) for (let x = Math.floor(ax - k - 1); x <= ax + k + 1; x++) { const dx = x + 0.5 - ax, dy = y + 0.5 - ay, q = Math.hypot(dx, dy); if (q > k + 0.8) continue; D.put(x, y, q > k - 0.2 ? INK : tone(B, 0.4 + 0.55 * cl(0.5 + 0.7 * light(dx / k, dy / k)))); }
  }
  return { D, cx, cy };
}
/** 지도 핀(빨간 못): 반지름 k칸 머리 */
export function dotPin(k) {
  const w = Math.ceil(k * 2 + 4), h = Math.ceil(k * 3.5 + 3), D = new Dots(w, h), cx = w / 2, cy = k + 2, tip = h - 1, RD = hx('#3d0a1c #6a1024 #9c1a2c #cc2c34 #ec4c44 #fb7a62 #ffac90 #ffe0d0');
  const inside = (x, y, e = 0) => { const dx = x - cx, dy = y - cy; if (Math.hypot(dx, dy) <= k + e) return true; if (dy < 0 || y > tip - 1 + e) return false; return Math.abs(dx) <= (k * 0.86) * (1 - dy / (tip - cy)) + e; };
  return D.each((x, y) => { const X = x + 0.5, Y = y + 0.5; if (!inside(X, Y)) return inside(X, Y, 1) ? INK : null; const q = Math.hypot(X - cx, Y - cy); if (q < k * 0.38) return [255, 248, 236]; return tone(RD, 0.52 - 0.34 * ((X - cx) / k) * 0.8 - 0.3 * ((Y - cy) / k) * 0.7); });
}
