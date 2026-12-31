// 싸우는 동안의 서 있는 자세(2026-12-28 "멍하니 서 있는 것처럼 보일 때가 있어 … 기민하게 움직이고 매순간 반응하고 있는 것처럼 보여야 해").
// 새로 굽지 않고, 이미 있는 동작에서 고른 장들의 자세를 불러올 때 섞어서 만듦: 207종이 한꺼번에 갖추고, 내려받는 자료는 그대로임.
//  rdy  전투 자세(돌림): 낮게 웅크렸다 들썩, 다시 머리를 낮춰 노려보며 앞발(두 발은 무기, 다리 없는 몸은 목)을 들썩
//  rdy2 땅 긁기·무기 까딱(한 번) · sh 움찔(한 번) · dz 기절해서 비틀비틀(돌림)
const raw = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
const i16 = (s) => new Int16Array(raw(s).buffer), sin2 = (t) => Math.sin(Math.PI * t) ** 2, ease = (t) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
/** 몸의 갈래: 두 발 · 다리 없는 몸 · 네 발. 몸 털기 동작의 길이가 갈래마다 다름(tools/alive base.py·serpent.py) */
export function kindOf(o) { const d = o.clips?.itch?.d; if (!d) return null; const t = d.reduce((a, b) => a + b, 0); return t > 1.29 ? 'two' : t < 1.16 ? 'serp' : 'quad'; }
// 섞을 장: [동작, 초]. a 웅크림(두 발은 원투의 원 자세) · b 머리를 낮춰 노려봄(두 발은 투 자세) · p 들썩일 앞발 · dip 두 웅크림의 깊이와 앞발 몫 · l·r 비틀거리는 두 끝(몫) · z 눈 감은 얼굴 · cut 으름장에서 가져올 길이
const PICK = {
  quad: { a: ['leap', 0.085], b: ['taunt', 0.42], p: ['taunt', 0.13], dip: [0.74, 0.78, 0.38], l: ['hit', 0.01, 0.80], r: ['look', 1.04, 0.62], z: ['itch', 0.45], cut: 0.49 },
  two: { a: ['b1', 0.065], b: ['b2', 0.075], p: ['taunt', 0.13], dip: [0.58, 0.60, 0.16], l: ['itch', 0.5, 0.42], r: ['itch', 0.95, 0.95], z: ['itch', 0.95], cut: 0.62 },
  serp: { a: ['leap', 0.10], b: ['grab', 0.11], p: ['taunt', 0.30], dip: [0.74, 0.78, 0.38], l: ['stagger', 0.1, 0.55], r: ['itch', 0.45, 0.95], z: ['stagger', 0.1], cut: 0.60 },
};
export const POSES = ['rdy', 'rdy2', 'sh', 'dz', 'spring', 'riposte'];

/**
 * 구운 자료에는 뼈가 어디에 매달렸는지가 없음 → 여러 장의 움직임을 보고 알아냄: 두 뼈에서 늘 같은 자리에 있는 점이 관절.
 * 돌려주는 값: 몸통부터 끝으로 가는 차례(order), 매달린 뼈(up), 관절 자리(px, py). C = 뼈마다 가운데(x, y)와 딸린 점의 수
 */
export function skeleton(M, nb, nf, C, K = 56) {
  const step = Math.max(1, Math.floor(nf / K)), F = []; for (let k = 0; k < nf; k += step) F.push(k * nb * 6); const best = new Array(nb).fill(null);
  const joint = (b, c) => {
    let n00 = 0, n01 = 0, n11 = 0, r0 = 0, r1 = 0, dd = 0; const cx = (C[b][0] + C[c][0]) / 2, cy = (C[b][1] + C[c][1]) / 2, L = 2e-3 * F.length;
    for (const f of F) { const i = f + b * 6, j = f + c * 6, p = (M[i] - M[j]) / 8192, q = (M[i + 1] - M[j + 1]) / 8192, r = (M[i + 2] - M[j + 2]) / 8192, s = (M[i + 3] - M[j + 3]) / 8192, u = (M[i + 4] - M[j + 4]) / 16, v = (M[i + 5] - M[j + 5]) / 16; n00 += p * p + r * r; n01 += p * q + r * s; n11 += q * q + s * s; r0 += p * u + r * v; r1 += q * u + s * v; dd += u * u + v * v; }
    const a = n00 + L, d = n11 + L, e = a * d - n01 * n01, x0 = -(r0 - L * cx), x1 = -(r1 - L * cy), x = (d * x0 - n01 * x1) / e, y = (a * x1 - n01 * x0) / e;
    const err = (n00 * x * x + 2 * n01 * x * y + n11 * y * y + 2 * (r0 * x + r1 * y) + dd) / F.length; return [err + 1e-4 * (Math.hypot(x - C[b][0], y - C[b][1]) + Math.hypot(x - C[c][0], y - C[c][1])), x, y];
  };
  let root = 0; for (let b = 1; b < nb; b++) if (C[b][2] > C[root][2]) root = b;
  const order = [root], up = new Int16Array(nb).fill(-1), px = new Float32Array(nb), py = new Float32Array(nb), done = new Uint8Array(nb); done[root] = 1; px[root] = C[root][0]; py[root] = C[root][1]; let last = root;
  while (order.length < nb) {
    let g = -1; for (let b = 0; b < nb; b++) { if (done[b]) continue; const q = joint(b, last); if (!best[b] || q[0] < best[b][0]) best[b] = [...q, last]; if (g < 0 || best[b][0] < best[g][0]) g = b; }
    done[g] = 1; up[g] = best[g][3]; px[g] = best[g][1]; py[g] = best[g][2]; order.push(g); last = g;
  }
  return { order, up, px, py };
}

/** 자료 o에 전투 동작을 더함(한 번만). 재료가 없으면 그대로 둠 */
export function addPoses(o) {
  if (o._posed) return o; o._posed = true; const P = PICK[kindOf(o)], c = o.clips; if (!P || c.rdy || !c.leap || !c.grab || !c.taunt || !c.block || !c.idle || !c.jab || !c.b1 || !o.vert) return o;
  const nb = o.nb, nf = o.nf, M = o._mat ?? i16(o.mat), X = o._ext ?? i16(o.ext), R = o._rect ?? i16(o.rect), rows = [], pad = (o.pad ?? 2) + 2;
  // 점마다 자리와 뼈(몫이 있는 것만), 뼈마다 가운데
  const vb = raw(o.vert), vp = new Int16Array(vb.buffer), nv = o.nv, C = Array.from({ length: nb }, () => [0, 0, 0]), V = [];
  for (let i = 0; i < nv; i++) { const x = vp[i * 8], y = vp[i * 8 + 1]; for (let j = 0; j < 4; j++) { const b = vb[i * 16 + 8 + j], w = vb[i * 16 + 12 + j] / 255; if (w > 0) { V.push(i, x, y, b, w); C[b][0] += x * w; C[b][1] += y * w; C[b][2] += w; } } }
  for (const q of C) if (q[2] > 0) { q[0] /= q[2]; q[1] /= q[2]; } else { q[0] = o.w / 2; q[1] = o.h / 2; }
  const S = skeleton(M, nb, nf, C), at = (m, sec) => { const d = c[m].d; let t = 0, i = 0; while (i < d.length - 1 && t + d[i] <= sec) t += d[i++]; return c[m].f + i; }, pick = ([m, s]) => at(m, s);
  const rest = c.leap.f, idle = (t) => c.idle.f + Math.floor((((t % 1) + 1) % 1) * c.idle.n) % c.idle.n;
  // 한 장을 돌림(각도)과 나머지(크기·기울기)로 나눔: 그냥 섞으면 많이 돌아간 무기가 쪼그라듦
  const parts = new Map(), part = (k) => { let q = parts.get(k); if (q) return q; q = new Float32Array(nb * 5); for (let b = 0; b < nb; b++) { const i = (k * nb + b) * 6, a = M[i] / 8192, b_ = M[i + 1] / 8192, c_ = M[i + 2] / 8192, d = M[i + 3] / 8192, t = Math.atan2(c_ - b_, a + d), cs = Math.cos(t), sn = Math.sin(t); q.set([t, cs * a + sn * c_, cs * b_ + sn * d, cs * c_ - sn * a, cs * d - sn * b_], b * 5); } parts.set(k, q); return q; };
  const Q0 = part(rest), T = new Float32Array(nb * 6), PX = new Float32Array(nv), PY = new Float32Array(nv);
  /** 여러 장을 몫대로 섞은 새 장. L = [[장, 몫]…](몫의 합 1). 관절은 붙은 채로 각도만 섞음. 얼굴은 face가 가리키는 장의 것 */
  const mix = (L, face = L[0][0]) => {
    L = L.filter((q) => q[1] > 1e-4);
    for (const b of S.order) {
      let t = Q0[b * 5], s0 = 0, s1 = 0, s2 = 0, s3 = 0, ox = 0, oy = 0; const u = S.up[b], x = S.px[b], y = S.py[b];
      for (const [k, w] of L) { const q = part(k), i = b * 5, m = (k * nb + b) * 6; t += w * wrap(q[i] - Q0[i]); s0 += w * q[i + 1]; s1 += w * q[i + 2]; s2 += w * q[i + 3]; s3 += w * q[i + 4]; let gx = (M[m] * x + M[m + 1] * y) / 8192 + M[m + 4] / 16, gy = (M[m + 2] * x + M[m + 3] * y) / 8192 + M[m + 5] / 16; if (u >= 0) { const n = (k * nb + u) * 6; gx -= (M[n] * x + M[n + 1] * y) / 8192 + M[n + 4] / 16; gy -= (M[n + 2] * x + M[n + 3] * y) / 8192 + M[n + 5] / 16; } ox += w * gx; oy += w * gy; }
      if (u >= 0) { const n = u * 6; ox += T[n] * x + T[n + 1] * y + T[n + 4]; oy += T[n + 2] * x + T[n + 3] * y + T[n + 5]; }
      const cs = Math.cos(t), sn = Math.sin(t), a = cs * s0 - sn * s2, b_ = cs * s1 - sn * s3, c_ = sn * s0 + cs * s2, d = sn * s1 + cs * s3; T.set([a, b_, c_, d, ox - a * x - b_ * y, oy - c_ * x - d * y], b * 6);
    }
    PX.fill(0); PY.fill(0); for (let i = 0; i < V.length; i += 5) { const n = V[i + 3] * 6, x = V[i + 1], y = V[i + 2], w = V[i + 4]; PX[V[i]] += w * (T[n] * x + T[n + 1] * y + T[n + 4]); PY[V[i]] += w * (T[n + 2] * x + T[n + 3] * y + T[n + 5]); }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < nv; i++) { const x = PX[i], y = PY[i]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    x0 = Math.floor(x0) - pad; y0 = Math.floor(y0) - pad; const m = new Int16Array(nb * 6); for (let i = 0; i < nb * 6; i++) m[i] = Math.round(T[i] * (i % 6 < 4 ? 8192 : 16));
    rows.push([m, [0, 0, 0, X[face * 8 + 3], -1, X[L[0][0] * 8 + 5], X[L[0][0] * 8 + 6], 0], [x0, y0, Math.ceil(x1) + pad - x0, Math.ceil(y1) + pad - y0]]); return nf + rows.length - 1;
  };
  const add = (name, list, ex = {}) => { c[name] = { f: list[0][0], n: list.length, d: list.map((q) => q[1]), ...ex }; };
  const huge = kindOf(o) === 'two' && (o.weight ?? 1) > 1.05 ? 0.62 : 1;      // 바위 거인은 팔이 길어서 덜 휘두름
  const a = pick(P.a), b = pick(P.b), p = pick(P.p), l = pick(P.l), r = pick(P.r), z = pick(P.z);
  // rdy: 1.2초에 두 번 들썩. 시작은 보통 선 자세라 다른 동작에서 이어질 때 튀지 않음
  add('rdy', Array.from({ length: 24 }, (_, i) => { const t = i / 24, first = t < 0.5, w = P.dip[first ? 0 : 1] * huge * sin2((t % 0.5) * 2), k = idle(t); return [mix(first ? [[k, 1 - w], [a, w]] : [[k, 1 - w], [b, w * (1 - P.dip[2])], [p, w * P.dip[2]]], w > 0.3 ? (first ? a : b) : k), 0.05]; }), { loop: 1 });
  // rdy2: 으름장의 앞부분(앞발로 북북 · 무기 까딱 · 목을 흔들흔들)만 하고 제자리로
  { const L = []; let t = 0; for (let i = 0; i < c.taunt.n && t < P.cut; i++) { L.push([mix([[c.taunt.f + i, 1]]), c.taunt.d[i]]); t += c.taunt.d[i]; } const last = c.taunt.f + L.length - 1; for (let i = 1; i <= 5; i++) { const w = ease(i / 5.5); L.push([mix([[last, 1 - w], [rest, w]], w < 0.6 ? last : rest), 0.04]); } add('rdy2', L); }
  // sh: 옆에서 큰일이 났을 때 움찔. 막기의 앞부분을 작게
  { const L = []; let t = 0; for (let i = 0; i < c.block.n && t < 0.3; i++) { const w = 0.66 * (1 - ease((t - 0.14) / 0.18)); L.push([mix([[c.block.f + i, w], [rest, 1 - w]], w > 0.3 ? c.block.f + i : rest), c.block.d[i]]); t += c.block.d[i]; } for (let i = 1; i <= 2; i++) L.push([mix([[a, 0.22 / i], [rest, 1 - 0.22 / i]], rest), 0.05]); add('sh', L); }
  // dz: 눈을 감고 앞뒤로 휘청휘청, 몸은 낮게
  add('dz', Array.from({ length: 24 }, (_, i) => { const s = Math.sin(2 * Math.PI * i / 24), w = s > 0 ? P.l[2] * s ** 1.2 : P.r[2] * (-s) ** 1.2, low = 0.18 + 0.10 * Math.cos(4 * Math.PI * i / 24); return [mix([[s > 0 ? l : r, w * (1 - low)], [rest, (1 - w) * (1 - low)], [a, low]], z), 0.055]; }), { loop: 1 });
  // Joint keyframes, in the animal's own skeleton. Keep the front leg
  // loaded for one extra beat, then transfer the weight into the paw or jaw.
  // Indices in this sequence reference only the original (baked) poses.
  const contact = clip => clip.f + (clip.hit ?? Math.floor(clip.n * .45));
  const guard = contact(c.block), lunge = contact(c.b1), jab = contact(c.jab);
  const reach = kindOf(o) === 'serp' || o.fx === 'bite' ? contact(c.grab) : contact(c.b2 ?? c.jab);
  const landing = at('leap', c.leap.d.reduce((sum,d) => sum+d,0)*.79);
  function sequence(name, keys, hit) {
    const list = keys.map(([from,to,w,d]) => [mix([[from,1-w],[to,w]], w < .54 ? from : to),d]);
    add(name, list, { hit, hold:.058 });
  }
  sequence('spring', [
    [rest,a,.12,.035],[rest,a,.61,.04],[a,b,.26,.038],
    [b,lunge,.36,.03],[lunge,reach,.32,.023],
    [reach,lunge,.06,.035],[reach,jab,.18,.034],[reach,jab,.45,.034],
    [jab,landing,.26,.036],[jab,landing,.62,.04],[landing,a,.46,.044],
    [a,rest,.54,.042],[a,rest,.86,.04],[a,rest,1,.034],
  ], 5);
  sequence('riposte', [
    [rest,guard,.32,.035],[rest,guard,.72,.04],[guard,b,.05,.052],[guard,a,.26,.035],
    [guard,b,.43,.034],[b,jab,.48,.025],[jab,reach,.36,.035],
    [jab,reach,.75,.04],[reach,lunge,.38,.044],[lunge,landing,.36,.04],
    [landing,a,.5,.04],[a,rest,.62,.04],[a,rest,1,.04],
  ], 6);
  const n = rows.length, M2 = new Int16Array((nf + n) * nb * 6), X2 = new Int16Array((nf + n) * 8), R2 = new Int16Array((nf + n) * 4); M2.set(M); X2.set(X); R2.set(R);
  rows.forEach(([m, x, q], i) => { M2.set(m, (nf + i) * nb * 6); X2.set(x, (nf + i) * 8); R2.set(q, (nf + i) * 4); }); o._mat = M2; o._ext = X2; o._rect = R2; o.nf = nf + n; return o;
}
