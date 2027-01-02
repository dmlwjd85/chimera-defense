// 살아 있는 도트를 그래픽 칩 없이 찍는 쪽(2026-12-29 "왜 이전 이미지들이 나오지").
// 예전에는 브라우저의 그래픽 가속이 꺼져 있으면 새 도트를 못 찍어서 예전 도트를 대신 꺼냈음 → 이제 AliveGL.js와 같은 세 단계를 셈으로 해서 어디서나 새 도트만 나옴.
//  ① 관절 자세대로 옮긴 부위를 몇 배 크기로 칠함(색 번호·부위·원화 자리) ② 칸마다 표를 세어 한 색으로 ③ 맞닿은 부위 뒤를 어둡게, 바깥에 외곽선
// 찍은 장은 색이 아니라 색 번호로 내놓음(한 점에 1바이트): 그대로 모아 두었다가 다시 쓰고, 등급 외곽선·속성 변종·맞는 순간의 흰빛은 색표만 바꿔 칠함
// Phaser도 화면도 모름(시험 tests/aliveSoft.test.js). 스테이지 빛은 없음
import { bytes } from './aliveData.js';
import { CELL_MAX as CELL, COLORS, extra, restBox } from './AliveGL.js';
const LINE = [0x29, 0x1a, 0x1f], i16 = (s) => { const b = bytes(s); return new Int16Array(b.buffer, 0, b.length >> 1); };
const FLAT = .3;      // 네모 칸이 비틀렸다고 볼 어긋남(찍는 점)
const INK = 2 * COLORS + 1;      // 색 번호: 0 빈 곳 · 1~64 제 색 · 65~128 겹쳐서 어두운 색 · 129 외곽선
const rgba = (c) => (255 << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0;
/** 부스러기 살피기: 몸 둘레 열두 칸짜리 고리의 열여섯 자리(서로 먼 쪽부터 보아 빨리 끝냄) */
const ring = (ss) => [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15].map((i) => [Math.floor(Math.cos(i * .3927) * 6 * ss + .5), Math.floor(Math.sin(i * .3927) * 6 * ss + .5)]);

export class AliveSoft {
  /** ss = 한 칸을 몇 × 몇으로 나누어 셀지. 3 = 세 배 표본, 2 = 두 배 표본, 1 = 고해상도에서 중간 결과를 그대로 씀 */
  constructor(ss = 3) { this.ss = ss; this.ring = ring(ss); this.data = new Map(); this.big = new Int32Array(0); this.cell = new Int32Array(0); this.lo = new Int32Array(0); this.hi = new Int32Array(0); this.box = new Int32Array(4); this.nine = new Int32Array(9); }

  /** 종 자료 풀어 두기(한 번). o = tools/alive/bake.py의 json. 변종(look.js)은 색판만 새로 */
  add(o) {
    const old = this.data.get(o.id); if (old) return old;
    const pal = new Uint32Array(2 * COLORS); o.pal.forEach((c, i) => { pal[i] = rgba(c); pal[COLORS + i] = rgba(o.pal[o.dark[i]]); });
    if (o.from) { const base = this.add(o.from), d = { ...base, id: o.id, pal, of: base.id }; this.data.set(o.id, d); return d; }
    const nv = o.nv, vb = bytes(o.vert), vs = new Int16Array(vb.buffer, 0, vb.length >> 1), at = new Uint32Array(nv + 1), bone = [], w = [], ex = extra(o), ms = o.ms ?? 6, one = (k) => ex.filter((_, i) => i % 4 === k), wavy = one(1), rp = restBox(o, vb);
    // 자료(o)는 종마다 모양이 달라 셈 안에서 읽으면 브라우저가 빠른 코드를 자꾸 버림 → 쓸 값을 모양이 같은 배열로 옮겨 둠
    const num = Float64Array.of(o.u, o.ts ?? 16, o.nb, o.drape ?? 0, o.head ?? -1, o.twin?.dx ?? 0, o.twin?.dy ?? 0, o.twin?.n ?? 0), idx = new Uint16Array(bytes(o.idx).buffer), part = Int32Array.from((o.var ?? [[0, idx.length]]).flat()), face = Int32Array.from(o.faces.flat());
    const d = { id: o.id, of: null, num, part, face, pal, nv, aw: o.aw, atlas: bytes(o.atlas), layer: one(0), flame: wavy.some((v) => v) ? wavy : null, pz: ms === 8 ? Float64Array.from(one(2), (v) => (v - 128) * .5 * o.u) : null, cloth: (o.drape ?? -1) > 0 ? one(3) : null, ms, rx: rp[0], ry: rp[1], sh: -Math.log2(rp[2]), idx, mat: o._mat ?? i16(o.mat), ext: o._ext ?? i16(o.ext), rect: o._rect ?? i16(o.rect), twin: o.twin ? i16(o.twin.f) : null,
      px: new Float64Array(nv), py: new Float64Array(nv), ou: new Int32Array(nv), ov: new Int32Array(nv), at, X: new Float64Array(nv), Y: new Float64Array(nv), D: new Float64Array(nv) };
    for (let i = 0; i < nv; i++) {
      const x = vs[i * 8], y = vs[i * 8 + 1]; d.px[i] = x; d.py[i] = y; d.ou[i] = vs[i * 8 + 2] - x; d.ov[i] = vs[i * 8 + 3] - y;      // 그림판 자리 = 원화 자리 + 부위마다 같은 만큼(tools/alive가 늘 그렇게 구움)
      for (let j = 0; j < 4; j++) { const g = vb[i * 16 + 12 + j]; if (g) { bone.push(vb[i * 16 + 8 + j] * ms); w.push(g / 255); } } at[i + 1] = bone.length;
    }
    d.bone = Uint16Array.from(bone); d.w = Float64Array.from(w); this.data.set(o.id, d); return d;
  }
  drop(id) { for (const [k, q] of [...this.data]) if (k === id || q.of === id) this.data.delete(k); }

  /** 종 d의 k번째 자세를 찍어 { w, h, a(색 번호) }로. s = 원화 한 칸에 쓸 출력 화소(고해상도는 최대 2) */
  draw(d, k, s = 1) {
    const S = this.ss, w = Math.min(Math.ceil(d.rect[k * 4 + 2] * s), CELL), h = Math.min(Math.ceil(d.rect[k * 4 + 3] * s), CELL), W = w * S, H = h * S, a = new Uint8Array(w * h), N = d.num; if (this.big.length < W * H) this.big = new Int32Array(W * H); if (S > 1 && this.cell.length < w * h) this.cell = new Int32Array(w * h); if (this.lo.length < H) { this.lo = new Int32Array(H); this.hi = new Int32Array(H); }
    this.big.fill(0, 0, W * H); if (S > 1) this.cell.fill(0, 0, w * h); this.lo.fill(W, 0, H); this.hi.fill(-1, 0, H); const tw = d.twin !== null, lift = N[7], R = d.rect, b = this.box; b[0] = W; b[1] = H; b[2] = b[3] = -1; this.bend(d, k, s * S, R[k * 4], R[k * 4 + 1]); this.fill(d, k, W, H, lift);      // 앞에 온 것부터 칠하므로 앞의 형제가 먼저
    if (tw) { this.bend(d, d.twin[k], s * S, R[k * 4] - N[5], R[k * 4 + 1] - N[6]); this.fill(d, d.twin[k], W, H, 0); } if (b[2] < 0) return { w, h, a };
    const B = this.box; B[0] = Math.floor(B[0] / S); B[1] = Math.floor(B[1] / S); B[2] = Math.min(w - 1, Math.floor(B[2] / S)); B[3] = Math.min(h - 1, Math.floor(B[3] / S));
    if (S === 2) this.count2(w, W, H); else if (S === 3) this.count3(w, W, H);
    const lu = Math.min(N[0], 2); this.ink(a, w, h, lu * s > 1.5, (3.2 * lu / s / 2 ** d.sh) ** 2, lift << 8); return { w, h, a };
  }
  /** 색표. line = 외곽선 색, solid = 몸 전체를 칠할 한 색(맞는 순간·그림자) */
  static table(d, line = LINE, solid = null) { const t = new Uint32Array(INK + 1); if (solid) { t.fill(rgba(solid)); t[0] = 0; return t; } t.set(d.pal, 1); t[INK] = rgba(line); return t; }
  /** 색 번호를 색으로: out(Uint32Array, 한 줄 stride칸)의 왼쪽 위에 */
  static color(f, t, out, stride = f.w) { const { w, h, a } = f; for (let y = 0, q = 0; y < h; y++) for (let p = y * stride, e = p + w; p < e; p++, q++) out[p] = t[a[q]]; return out; }

  /** 점을 자세대로 옮김(AliveGL의 VS). (r0, r1) = 그림의 왼쪽 위 */
  bend(d, k, z, r0, r1) {
    const { num, X, Y, D, px, py, pz, cloth, at, bone, w, mat: M, ext: E, layer, flame } = d, u = num[0], ts = num[1], head = num[4], e = k * 8, base = k * num[2] * d.ms, cut = d.ms === 8 && E[e + 2] > 0, pile = 12 * u, edge = num[3] - pile;
    const sink = E[e + 4], wave = E[e + 5] / 1000, gust = 1 + .6 * E[e + 6] / 100, knee = sink - 6 * u, hx = E[e] / 1000, hy = E[e + 1] / 1000;
    for (let i = 0; i < d.nv; i++) {
      const x = px[i], y = py[i]; let qx = 0, qy = 0;
      for (let j = at[i], t = at[i + 1]; j < t; j++) { const m = base + bone[j], g = w[j]; qx += ((M[m] * x + M[m + 1] * y) / 8192 + M[m + 4] / ts) * g; qy += ((M[m + 2] * x + M[m + 3] * y) / 8192 + M[m + 5] / ts) * g; if (pz !== null) { qx += M[m + 6] * pz[i] / 8192 * g; qy += M[m + 7] * pz[i] / 8192 * g; } }
      if (cloth !== null && cloth[i] && qy > edge) { const f = qy - edge; qy = edge + pile * Math.tanh(f / pile); qx -= .35 * Math.max(0, f - .6 * pile); }
      if (sink >= 0) { D[i] = (qy - sink) / u + (cut ? 1.2 : 0); if (!cut && qy > knee) { const q = Math.exp(2 * (qy - knee) / (13 * u)); qy = knee + 7 * u * (q - 1) / (q + 1); } }
      if (flame !== null && flame[i]) { const g = flame[i] / 190 * u * gust; qx += 3.2 * Math.sin(wave - y / u * .18 + x * .03) * g; qy += 2.2 * Math.sin(wave * 2 + x / u * .32) * g; }
      if (layer[i] === head) { qx += hx; qy += hy; }
      X[i] = (qx - r0) * z; Y[i] = (qy - r1) * z;
    }
  }

  /** ① 부위를 앞에 온 것부터 칠함(이미 칠한 점은 건너뜀: 뒤에서부터 덮어 칠한 것과 같은 그림인데 가려질 자리의 일이 줄어듦). 한 점 = 색 번호 | (부위 + 1) << 8 | 원화 자리 ÷ 2. lift = 부위 번호에 더할 만큼(뒤에 선 쌍둥이보다 앞으로) */
  fill(d, k, W, H, lift) {
    const { X, Y, D, px, py, ou, ov, atlas, aw, layer, idx: I } = d, big = this.big, E = d.ext, sinks = E[k * 8 + 4] >= 0, look = E[k * 8 + 3] * 2, fu = d.face[look], fv = d.face[look + 1], head = d.num[4], order = Math.max(0, E[k * 8 + 7]) * 2, first = d.part[order], count = d.part[order + 1], rx = d.rx, ry = d.ry, sh = d.sh, B = this.box, lo = this.lo, hi = this.hi; let [lef, top, rig, bot] = B;
    for (let t = first + count - 3; t >= first; t -= 3) {
      if (!sinks && (t - first) % 6 === 3) {      // 그물은 네모 칸(세모 둘)의 줄. 비틀리지 않은 칸이면 같은 줄에서 곧게 이어진 칸까지 묶어 한 번에 칠함(줄을 새로 재는 일이 크게 줄어듦)
        let n = t - 3, a = I[n], c = I[n + 2]; const b = I[n + 1], e = I[n + 3];
        if (Math.abs(X[e] - X[b] - X[c] + X[a]) < FLAT && Math.abs(Y[e] - Y[b] - Y[c] + Y[a]) < FLAT) {
          { const g = 1 / (px[b] - px[a]), gx = (X[b] - X[a]) * g, gy = (Y[b] - Y[a]) * g; while (n - 6 >= first && I[n - 5] === a && I[n - 3] === c) { const p = I[n - 6], q = I[n - 4], v = px[b] - px[p]; if (Math.abs(X[b] - gx * v - X[p]) > FLAT || Math.abs(Y[b] - gy * v - Y[p]) > FLAT || Math.abs(X[e] - gx * v - X[q]) > FLAT || Math.abs(Y[e] - gy * v - Y[q]) > FLAT) break; a = p; c = q; n -= 6; } }
          t = n; const pu = px[a], pv = py[a], w = px[b] - pu, h = py[c] - pv, ax = X[a], ay = Y[a], ex = (X[b] - ax) / w, ey = (Y[b] - ay) / w, fx = (X[c] - ax) / h, fy = (Y[c] - ay) / h, det = ex * fy - ey * fx; if (Math.abs(det) < 1e-9) continue;
          const y3 = Y[b] + Y[c] - ay; let y0 = Math.ceil(Math.min(ay, Y[b], Y[c], y3) - .5), y2 = Math.ceil(Math.max(ay, Y[b], Y[c], y3) - .5); if (y0 < 0) y0 = 0; if (y2 > H) y2 = H; if (y0 >= y2) continue; if (y0 < top) top = y0; if (y2 - 1 > bot) bot = y2 - 1;
          const ux = fy / det, uy = -fx / det, vx = -ey / det, vy = ex / det, iu = 1 / ux, iv = 1 / vx, a1 = ux * 65536 | 0, b1 = vx * 65536 | 0, ly = layer[a], tag = ly + 1 + lift << 8, off = (ov[a] + (ly === head ? fv : 0)) * aw + ou[a] + (ly === head ? fu : 0);
          for (let y = y0; y < y2; y++) {
            const oy = y + .5 - ay, u0 = uy * oy, v0 = vy * oy; let xl = -1e9, xr = 1e9;
            if (ux > 1e-9) { xl = -u0 * iu; xr = (w - u0) * iu; } else if (ux < -1e-9) { xl = (w - u0) * iu; xr = -u0 * iu; } else if (u0 < 0 || u0 >= w) continue;
            if (vx > 1e-9) { const p = -v0 * iv, q = (h - v0) * iv; if (p > xl) xl = p; if (q < xr) xr = q; } else if (vx < -1e-9) { const p = (h - v0) * iv, q = -v0 * iv; if (p > xl) xl = p; if (q < xr) xr = q; } else if (v0 < 0 || v0 >= h) continue;
            let i0 = Math.ceil(xl + ax - .5), i1 = Math.ceil(xr + ax - .5); if (i0 < 0) i0 = 0; if (i1 > W) i1 = W; if (i0 >= i1) continue; if (i0 < lef) lef = i0; if (i1 - 1 > rig) rig = i1 - 1; if (i0 < lo[y]) lo[y] = i0; if (i1 - 1 > hi[y]) hi[y] = i1 - 1;
            const ox = i0 + .5 - ax; let q = y * W + i0; const end = y * W + i1;
            for (let p = (pu + u0 + ux * ox) * 65536 + 1 | 0, r = (pv + v0 + vx * ox) * 65536 + 1 | 0; q < end; q++, p += a1, r += b1) { if (big[q] !== 0) continue; const e = p >> 16, f = r >> 16, c0 = atlas[f * aw + e + off]; if (c0 !== 255) big[q] = c0 | tag | e - rx >> sh << 16 | f - ry >> sh << 24; }
          }
          continue;
        }
      }
      let a = I[t], b = I[t + 1], c = I[t + 2], clip = false;
      if (sinks) { const l = D[a] > 1.2, m = D[b] > 1.2, q = D[c] > 1.2; if (l && m && q) continue; clip = l || m || q; }      // 땅속으로 들어간 데는 안 보임
      if (Y[b] < Y[a]) { const q = a; a = b; b = q; } if (Y[c] < Y[a]) { const q = a; a = c; c = q; } if (Y[c] < Y[b]) { const q = b; b = c; c = q; }
      const ax = X[a], ay = Y[a], by = Y[b], cy = Y[c]; let y0 = Math.ceil(ay - .5), y2 = Math.ceil(cy - .5); if (y0 < 0) y0 = 0; if (y2 > H) y2 = H; if (y0 >= y2) continue;
      const bx = X[b], cx = X[c], x1 = bx - ax, x2 = cx - ax, h1 = by - ay, h2 = cy - ay, det = x1 * h2 - x2 * h1; if (det === 0) continue;
      const pu = px[a], pv = py[a], u1 = px[b] - pu, u2 = px[c] - pu, v1 = py[b] - pv, v2 = py[c] - pv, ux = (u1 * h2 - u2 * h1) / det, uy = (u2 * x1 - u1 * x2) / det, vx = (v1 * h2 - v2 * h1) / det, vy = (v2 * x1 - v1 * x2) / det;
      const lu = Math.min(pu, px[b], px[c]), hu = Math.max(pu, px[b], px[c]), lv = Math.min(pv, py[b], py[c]), hv = Math.max(pv, py[b], py[c]);
      const gx = clip ? ((D[b] - D[a]) * h2 - (D[c] - D[a]) * h1) / det : 0, gy = clip ? ((D[c] - D[a]) * x1 - (D[b] - D[a]) * x2) / det : 0;
      const ly = layer[a], tag = ly + 1 + lift << 8, off = (ov[a] + (ly === head ? fv : 0)) * aw + ou[a] + (ly === head ? fu : 0), long = x2 / h2, up = h1 > 0 ? x1 / h1 : 0, low = cy > by ? (cx - bx) / (cy - by) : 0, a1 = ux * 65536 | 0, b1 = vx * 65536 | 0;
      if (y0 < top) top = y0; if (y2 - 1 > bot) bot = y2 - 1;
      for (let y = y0; y < y2; y++) {
        const oy = y + .5 - ay; let xl = ax + oy * long, xr = y + .5 < by ? ax + oy * up : bx + (y + .5 - by) * low; if (xl > xr) { const q = xl; xl = xr; xr = q; }
        let i0 = Math.ceil(xl - .5), i1 = Math.ceil(xr - .5); if (i0 < 0) i0 = 0; if (i1 > W) i1 = W; if (i0 >= i1) continue; if (i0 < lef) lef = i0; if (i1 - 1 > rig) rig = i1 - 1; if (i0 < lo[y]) lo[y] = i0; if (i1 - 1 > hi[y]) hi[y] = i1 - 1;
        const ox = i0 + .5 - ax, m = i1 - i0 - 1, us = pu + ux * ox + uy * oy, vs = pv + vx * ox + vy * oy, ue = us + ux * m, ve = vs + vx * m; let q = y * W + i0; const end = q + m;
        if (!clip && us >= lu && us < hu && ue >= lu && ue < hu && vs >= lv && vs < hv && ve >= lv && ve < hv) {      // 거의 모든 줄: 정수 셈
          for (let p = us * 65536 | 0, r = vs * 65536 | 0; q <= end; q++, p += a1, r += b1) { if (big[q] !== 0) continue; const e = p >> 16, f = r >> 16, c0 = atlas[f * aw + e + off]; if (c0 !== 255) big[q] = c0 | tag | e - rx >> sh << 16 | f - ry >> sh << 24; }
          continue;
        }
        for (let p = us, r = vs, g = clip ? D[a] + gx * ox + gy * oy : 0; q <= end; q++, p += ux, r += vx, g += gx) {
          if (g > 1.2 || big[q] !== 0) continue; let e = p | 0, f = r | 0; if (e < lu) e = lu; else if (e >= hu) e = hu - 1; if (f < lv) f = lv; else if (f >= hv) f = hv - 1;
          const c0 = atlas[f * aw + e + off]; if (c0 !== 255) big[q] = c0 | tag | e - rx >> sh << 16 | f - ry >> sh << 24;
        }
      }
    }
    B[0] = lef; B[1] = top; B[2] = rig; B[3] = bot;
  }

  /** ② 표 세기(3 × 3): 가장 많은 색과 부위. 비기면 가운데 */
  count3(w, W, H) {
    const big = this.big, cell = this.cell, C = this.nine, B = this.box, W2 = 2 * W, L = this.lo, R = this.hi;
    for (let y = B[1], g = 3 * y; y <= B[3]; y++, g += 3) for (let x = Math.floor(Math.min(L[g], L[g + 1], L[g + 2]) / 3), x9 = Math.min(B[2], Math.floor(Math.max(R[g], R[g + 1], R[g + 2]) / 3)), q = (g * W) + x * 3; x <= x9; x++, q += 3) {
      const c4 = big[q + W + 1], c0 = big[q], c1 = big[q + 1], c2 = big[q + 2], c3 = big[q + W], c5 = big[q + W + 2], c6 = big[q + W2], c7 = big[q + W2 + 1], c8 = big[q + W2 + 2];
      if (!(((c0 ^ c4) | (c1 ^ c4) | (c2 ^ c4) | (c3 ^ c4) | (c5 ^ c4) | (c6 ^ c4) | (c7 ^ c4) | (c8 ^ c4)) & 0xffff)) { if (c4 !== 0 && !this.crumb(x * 3 + 1, y * 3 + 1, W, H)) cell[y * w + x] = c4; continue; }
      if ((c0 !== 0 ? 1 : 0) + (c1 !== 0 ? 1 : 0) + (c2 !== 0 ? 1 : 0) + (c3 !== 0 ? 1 : 0) + (c4 !== 0 ? 1 : 0) + (c5 !== 0 ? 1 : 0) + (c6 !== 0 ? 1 : 0) + (c7 !== 0 ? 1 : 0) + (c8 !== 0 ? 1 : 0) < 4 || this.crumb(x * 3 + 1, y * 3 + 1, W, H)) continue;
      C[0] = c0; C[1] = c1; C[2] = c2; C[3] = c3; C[4] = c4; C[5] = c5; C[6] = c6; C[7] = c7; C[8] = c8; cell[y * w + x] = poll(C, 9, c4, 2);
    }
  }
  /** ② 표 세기(2 × 2): 일을 줄일 때 */
  count2(w, W, H) {
    const big = this.big, cell = this.cell, C = this.nine, B = this.box, L = this.lo, R = this.hi;
    for (let y = B[1], g = 2 * y; y <= B[3]; y++, g += 2) for (let x = Math.min(L[g], L[g + 1]) >> 1, x9 = Math.min(B[2], Math.max(R[g], R[g + 1]) >> 1), q = g * W + x * 2; x <= x9; x++, q += 2) {
      const c0 = big[q], c1 = big[q + 1], c2 = big[q + W], c3 = big[q + W + 1];
      const odd = (c1 ^ c0) | (c2 ^ c0) | (c3 ^ c0); if ((odd & 0xffff) === 0) { if (c0 !== 0 && !this.crumb(x * 2, y * 2, W, H)) cell[y * w + x] = c0; continue; }
      if (c0 !== 0 && (odd & 0xff00) === 0) {      // 네 점이 한 부위(거의 모든 칸): 색만 세면 됨. poll과 같은 셈
        if (this.crumb(x * 2, y * 2, W, H)) continue; const k0 = c0 & 255, k1 = c1 & 255, k2 = c2 & 255, k3 = c3 & 255; let m = c0, best = (1 + (k1 === k0 ? 1 : 0) + (k2 === k0 ? 1 : 0) + (k3 === k0 ? 1 : 0)) * (k0 === 0 ? 1.15 : 1) + .1;
        if (k1 !== k0) { const v = (1 + (k2 === k1 ? 1 : 0) + (k3 === k1 ? 1 : 0)) * (k1 === 0 ? 1.15 : 1); if (v > best) { best = v; m = c1; } }
        if (k2 !== (m & 255)) { const v = ((k0 === k2 ? 1 : 0) + (k1 === k2 ? 1 : 0) + 1 + (k3 === k2 ? 1 : 0)) * (k2 === 0 ? 1.15 : 1); if (v > best) { best = v; m = c2; } }
        if (k3 !== (m & 255)) { const v = ((k0 === k3 ? 1 : 0) + (k1 === k3 ? 1 : 0) + (k2 === k3 ? 1 : 0) + 1) * (k3 === 0 ? 1.15 : 1); if (v > best) m = c3; }
        cell[y * w + x] = m; continue;
      }
      if ((c0 !== 0 ? 1 : 0) + (c1 !== 0 ? 1 : 0) + (c2 !== 0 ? 1 : 0) + (c3 !== 0 ? 1 : 0) < 2 || this.crumb(x * 2, y * 2, W, H)) continue;
      C[0] = c0; C[1] = c1; C[2] = c2; C[3] = c3; cell[y * w + x] = poll(C, 4, c0, 1);
    }
  }
  /** 몸에서 떨어진 부스러기인가: 둘레에 아무것도 없으면 */
  crumb(cx, cy, W, H) { const big = this.big, R = this.ring, far = R[0][0], q = cy * W + cx; if ((cx + far < W && big[q + far] !== 0) || (cx >= far && big[q - far] !== 0)) return false; for (let i = 0; i < 16; i++) { const a = cx + R[i][0], b = cy + R[i][1]; if (a >= 0 && b >= 0 && a < W && b < H && big[b * W + a] !== 0) return false; } return true; }

  /** ③ 겹침 선과 외곽선. dim = 이 부위 번호까지는 뒤에 선 쌍둥이라 통째로 어둡게 */
  ink(out, w, h, wide, seam, dim) {
    const cell = this.ss === 1 ? this.big : this.cell, B = this.box, x0 = Math.max(0, B[0] - 2), y0 = Math.max(0, B[1] - 2), x9 = Math.min(w - 1, B[2] + 2), y9 = Math.min(h - 1, B[3] + 2);
    for (let y = y0; y <= y9; y++) for (let x = x0, q = y * w + x0; x <= x9; x++, q++) {
      const c = cell[q], a = y > 0 ? cell[q - w] : 0, b = y < h - 1 ? cell[q + w] : 0, l = x > 0 ? cell[q - 1] : 0, r = x < w - 1 ? cell[q + 1] : 0;
      if (c !== 0) { out[q] = (c & 255) + ((c & 0xff00) <= dim || ((a ^ c) | (b ^ c) | (l ^ c) | (r ^ c)) & 0xff00 && (behind(c, a, seam) || behind(c, b, seam) || behind(c, l, seam) || behind(c, r, seam)) ? COLORS + 1 : 1); continue; }
      if ((a | b | l | r) !== 0) { out[q] = INK; continue; }
      if (wide && ((y > 1 && cell[q - 2 * w] !== 0) || (y < h - 2 && cell[q + 2 * w] !== 0) || (x > 1 && cell[q - 2] !== 0) || (x < w - 2 && cell[q + 2] !== 0) || (y > 0 && ((x > 0 && cell[q - w - 1] !== 0) || (x < w - 1 && cell[q - w + 1] !== 0))) || (y < h - 1 && ((x > 0 && cell[q + w - 1] !== 0) || (x < w - 1 && cell[q + w + 1] !== 0))))) out[q] = INK;
    }
  }
}
/** 이웃 g가 앞에 놓인 부위이고 원화에서는 멀리 떨어진 자리인가(그러면 겹친 자리라 어둡게) */
const behind = (c, g, seam) => { if ((g & 0xff00) <= (c & 0xff00)) return false; const a = (g >>> 16 & 255) - (c >>> 16 & 255), b = (g >>> 24) - (c >>> 24); return a * a + b * b > seam; };
const votes = (C, n, k) => { let v = 0; for (let i = 0; i < n; i++) if (C[i] !== 0 && (C[i] & 255) === k) v++; return k === 0 ? v * 1.15 : v; };
/** 표가 섞인 칸 하나: mid = 가운데 점, step = 부위를 물어볼 자리 사이 */
function poll(C, n, mid, step) {
  let m = mid, best = mid !== 0 ? votes(C, n, mid & 255) + .1 : 0; for (let i = 0; i < n; i++) { const c = C[i]; if (c === 0 || (m !== 0 && (c & 255) === (m & 255))) continue; const v = votes(C, n, c & 255); if (v > best) { best = v; m = c; } }
  let l = m & 0xff00, from = m, lb = 0; for (let i = 0; i < n; i++) if ((C[i] & 0xff00) === l) lb++;
  for (let i = 0; i < n; i += step) { const g = C[i] & 0xff00; if (g === 0 || g === l) continue; let v = 0; for (let j = 0; j < n; j++) if ((C[j] & 0xff00) === g) v++; if (v > lb) { lb = v; l = g; from = C[i]; } }
  return ((m & 255) | l | (from & 0xffff0000)) >>> 0;
}
