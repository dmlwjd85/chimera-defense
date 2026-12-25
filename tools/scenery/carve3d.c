// 바위·비석·건물·수정: 입체(거리장)를 깎아 만들고 빛·그림자·틈 그늘까지 계산해 그림. 위에서 비스듬히(pitch) 내려다봄. 단위는 도트 칸
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <omp.h>
typedef float f; typedef struct { f x, y, z; } v;
#define I static inline
I v V(f x, f y, f z) { v r = {x, y, z}; return r; } I v ad(v a, v b) { return V(a.x + b.x, a.y + b.y, a.z + b.z); } I v su(v a, v b) { return V(a.x - b.x, a.y - b.y, a.z - b.z); } I v ml(v a, f k) { return V(a.x * k, a.y * k, a.z * k); } I f dt(v a, v b) { return a.x * b.x + a.y * b.y + a.z * b.z; } I f ln(v a) { return sqrtf(dt(a, a)); } I v nm(v a) { return ml(a, 1.f / (ln(a) + 1e-12f)); } I f cl(f x) { return x < 0 ? 0 : x > 1 ? 1 : x; } I f mx(f a, f b) { return a > b ? a : b; } I f mn(f a, f b) { return a < b ? a : b; } I f lp(f a, f b, f t) { return a + (b - a) * t; } I v lv(v a, v b, f t) { return ad(ml(a, 1 - t), ml(b, t)); } I f ss(f a, f b, f x) { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }
I uint32_t hs(int x, int y, int z) { uint32_t h = (uint32_t)x * 374761393u + (uint32_t)y * 668265263u + (uint32_t)z * 1103515245u; h = (h ^ (h >> 13)) * 1274126177u; h = (h ^ (h >> 15)) * 2246822519u; return h ^ (h >> 13); } I f h3(int x, int y, int z) { return (hs(x, y, z) & 0xffffff) / 16777215.f; }
I f n3(f x, f y, f z) { int i = (int)floorf(x), j = (int)floorf(y), k = (int)floorf(z); f a = x - i, b = y - j, c = z - k; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c); f p = lp(lp(h3(i, j, k), h3(i + 1, j, k), a), lp(h3(i, j + 1, k), h3(i + 1, j + 1, k), a), b), q = lp(lp(h3(i, j, k + 1), h3(i + 1, j, k + 1), a), lp(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), a), b); return 2 * lp(p, q, c) - 1; }
static f fb(v p, int o) { f a = 0, b = .5f; for (int i = 0; i < o; i++) { a += b * n3(p.x, p.y, p.z); b *= .5f; p = V(1.6f * p.x + 1.2f * p.y + 3, -1.2f * p.x + 1.6f * p.y + 7, 2.03f * p.z + 1); } return a; }
I f cellr(v p) {      // 모난 결: 가까운 두 점의 거리 차
  int i = (int)floorf(p.x), j = (int)floorf(p.y), k = (int)floorf(p.z); f a = 9, b = 9; for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { f dx = i + x + h3(i + x, j + y, k + z) - p.x, dy = j + y + h3(i + x + 91, j + y, k + z) - p.y, dz = k + z + h3(i + x, j + y + 57, k + z) - p.z, d = dx * dx + dy * dy + dz * dz; if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrtf(b) - sqrtf(a); }
// 조각 하나 = 24값: 종류 셈(0 더하기 1 빼기 2 부드럽게 더하기) 재질 x y z sx sy sz 도는각3 둥글기 울퉁(크기, 빈도) 모난결(크기, 빈도) a b c | 경계공
typedef struct { int ty, op, mt; v p, s; f R[9], rd, da, df, ca, cf, a, b, c, br; } Pr; typedef struct { int ty; v c0, c1, em; f moss, bw, bh, gl, snow, sp; } Mt;
static Pr PR[400]; static int NP; static Mt MT[24]; static v moss_, snow_ = {.86f, .91f, 1.f};
I f box(v p, v s) { v q = V(fabsf(p.x) - s.x, fabsf(p.y) - s.y, fabsf(p.z) - s.z); return ln(V(mx(q.x, 0), mx(q.y, 0), mx(q.z, 0))) + mn(mx(q.x, mx(q.y, q.z)), 0); }
static f prim(const Pr *q, v w) {
  v d = su(w, q->p); const f *R = q->R; v p = V(R[0] * d.x + R[3] * d.y + R[6] * d.z, R[1] * d.x + R[4] * d.y + R[7] * d.z, R[2] * d.x + R[5] * d.y + R[8] * d.z), s = q->s; f e = 0;
  switch (q->ty) {
    case 0: { f k = ln(V(p.x / s.x, p.y / s.y, p.z / s.z)); e = (k - 1) * mn(s.x, mn(s.y, s.z)); break; }                                             // 타원체
    case 1: e = box(p, V(s.x - q->rd, s.y - q->rd, s.z - q->rd)) - q->rd; break;                                                                                                          // 상자
    case 2: { f t = cl(p.y / s.y * .5f + .5f), r = lp(s.x, s.z, t), k = sqrtf(p.x * p.x + p.z * p.z) - r; if (q->a > 0) { f an = atan2f(p.z, p.x); k += q->b * (.5f + .5f * cosf(an * q->a)); } f h = fabsf(p.y) - s.y; e = mn(mx(k * .9f, h), 0) + sqrtf(mx(k, 0) * mx(k, 0) + mx(h, 0) * mx(h, 0)) - q->rd; break; }      // 기둥(sx 밑 반지름, sz 위 반지름, a = 홈 수)
    case 3: { f x = fabsf(p.x) / s.x, z = fabsf(p.z) / s.z, h = mx(x * .866f + z * .5f, z), y = p.y / s.y, t = (h - (1 - .20f * cl(-y)) ) * mn(s.x, s.z), tip = (y - 1 + (h * (1 - q->a) + .10f * (p.x / s.x))) * s.y * .55f; e = mx(mx(t, tip), -p.y - s.y); break; }      // 육각 수정(a = 꼭대기가 시작되는 높이)
    case 4: { f x = fabsf(p.x), r = s.x, y = p.y; f k; if (y < s.y) k = x - r; else { f cx = r * (q->a - 1), R_ = r * q->a; k = sqrtf((x + cx) * (x + cx) + (y - s.y) * (y - s.y)) - R_; } e = mx(mx(k, fabsf(p.z) - s.z), -y); break; }      // 뾰족 아치 기둥(문·창 구멍): sx 반너비, sy 곧은 높이, a 뾰족함
    case 5: { f x = fabsf(p.x), y = p.y, k = (x * s.y + y * s.x - s.x * s.y) / sqrtf(s.x * s.x + s.y * s.y); e = mx(mx(k, -y), fabsf(p.z) - s.z); break; }                    // 박공(세모 지붕)
    case 6: { f y = cl(p.y / s.y), r = s.x * powf(1 - y, q->a), k = sqrtf(p.x * p.x + p.z * p.z * (s.x * s.x) / (s.z * s.z)) - r; e = mx(k * .6f, mx(-p.y, p.y - s.y)); break; }      // 뿔(종유석·뾰족탑)
    case 7: { f k = sqrtf(p.x * p.x + p.y * p.y) - s.x; e = sqrtf(k * k + p.z * p.z) - s.y; break; }                                                                                        // 고리
    case 8: { f k = ln(V(p.x / s.x, p.y / s.y, p.z / s.z)); e = mx((k - 1) * mn(s.x, mn(s.y, s.z)), p.y - s.y * q->a * .5f); break; } }                                      // 떠 있는 섬(윗면 평평)
  if (e < q->br * .6f + 3) { v u = ad(w, V(q->c * 31, q->c * 17, q->c * 7)); if (q->da > 0) e -= q->da * fb(ml(u, q->df), 4) * 1.6f; if (q->ca > 0) e += q->ca * (.45f - mn(.45f, cellr(ml(u, q->cf)))); }
  return e; }
static f map(v p, int *m) {
  f d = 1e9; int k = 0; for (int i = 0; i < NP; i++) { const Pr *q = &PR[i]; f b = ln(su(p, q->p)) - q->br; if (q->op != 1 && b > d) continue; if (q->op == 1 && -b < d && b > 2) { if (-b < d) continue; } if (q->op != 1 && b > 6) { if (b < d) { d = b; k = q->mt; } continue; } f e = prim(q, p);
    if (q->op == 0) { if (e < d) { d = e; k = q->mt; } } else if (q->op == 1) { if (-e > d) { d = -e; if (q->mt >= 0) k = q->mt; } } else { f r = q->a > 0 ? q->a : 3, h = cl(.5f + .5f * (d - e) / r); if (h > .5f) k = q->mt; d = lp(d, e, h) - r * h * (1 - h); } }
  if (m) *m = k; return d; }
static f shadow(v p, v L, f mxs) { f r = 1, t = .6f; for (int i = 0; i < 48; i++) { f d = map(ad(p, ml(L, t)), 0); if (d < .02f) return 0; r = mn(r, 9 * d / t); t += mx(d * .9f, .35f); if (t > mxs) break; } return cl(r); }
// cam: pitch(아래로 내려다보는 각), foc(0 = 나란히 봄) · light: 해 방향·색, 하늘빛, 점빛 최대 6개(x y z r 세기 rgb)
void carve3d(int W, int H, int S, f ox, f oy, f pitch, int np, const f *pr, int nm_, const f *mt, const f *L_, const f *Lc, const f *Ac, const f *mo, int nl, const f *pl, f far_, f *out, f *dep) {
  NP = np; moss_ = V(mo[0], mo[1], mo[2]); for (int i = 0; i < np; i++) { const f *q = pr + 24 * i; Pr *r = &PR[i]; r->ty = (int)q[0]; r->op = (int)q[1]; r->mt = (int)q[2]; r->p = V(q[3], q[4], q[5]); r->s = V(q[6], q[7], q[8]); f a = q[9], b = q[10], c = q[11], ca = cosf(a), sa = sinf(a), cb = cosf(b), sb = sinf(b), cc = cosf(c), sc = sinf(c); f A[9] = {ca * cc + sa * sb * sc, -ca * sc + sa * sb * cc, sa * cb, cb * sc, cb * cc, -sb, -sa * cc + ca * sb * sc, sa * sc + ca * sb * cc, ca * cb}; memcpy(r->R, A, sizeof A); r->rd = q[12]; r->da = q[13]; r->df = q[14]; r->ca = q[15]; r->cf = q[16]; r->a = q[17]; r->b = q[18]; r->c = q[19]; f m = r->ty == 4 ? ln(V(r->s.x, r->s.y + r->s.x * (r->a + 1), r->s.z)) : r->ty == 7 ? r->s.x + r->s.y : ln(r->s); if (r->ty == 2) m = ln(V(mx(r->s.x, r->s.z), r->s.y, mx(r->s.x, r->s.z))); r->br = m + r->rd + r->da * 1.6f + 1; }
  for (int i = 0; i < nm_; i++) { const f *q = mt + 16 * i; Mt *m = &MT[i]; m->ty = (int)q[0]; m->c0 = V(q[1], q[2], q[3]); m->c1 = V(q[4], q[5], q[6]); m->em = V(q[7], q[8], q[9]); m->moss = q[10]; m->bw = q[11]; m->bh = q[12]; m->gl = q[13]; m->snow = q[14]; m->sp = q[15]; }
  v L = nm(V(L_[0], L_[1], L_[2])), lc = V(Lc[0], Lc[1], Lc[2]), ac = V(Ac[0], Ac[1], Ac[2]); f cp = cosf(pitch), sp = sinf(pitch); v D = V(0, -sp, -cp), U = V(0, cp, -sp);      // 카메라: 앞(+z)에서 뒤(−z)를 봄
#pragma omp parallel for schedule(dynamic, 2)
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    v acc = V(0, 0, 0); f al = 0, dd = 0;
    for (int j = 0; j < S; j++) for (int i = 0; i < S; i++) {
      f u = x + (i + .5f) / S - ox, w = oy - (y + (j + .5f) / S); v o = ad(ad(V(u, 0, 0), ml(U, w)), ml(D, -far_)); f t = 0; int hit = 0, m = 0;
      for (int k = 0; k < 220; k++) { f d = map(ad(o, ml(D, t)), &m); if (d < .03f) { hit = 1; break; } t += d * .82f; if (t > 2 * far_) break; } if (!hit) continue;
      v p = ad(o, ml(D, t)); f e = .10f; v n = nm(V(map(V(p.x + e, p.y, p.z), 0) - map(V(p.x - e, p.y, p.z), 0), map(V(p.x, p.y + e, p.z), 0) - map(V(p.x, p.y - e, p.z), 0), map(V(p.x, p.y, p.z + e), 0) - map(V(p.x, p.y, p.z - e), 0))); const Mt *M = &MT[m]; f no = fb(ml(p, .13f), 4), nf = fb(ml(p, .7f), 3), ao = 0, sc = 1; for (int k = 1; k <= 5; k++) { f h = .7f * k * k * .55f + .3f; ao += mx(0, h - map(ad(p, ml(n, h)), 0)) * sc / h; sc *= .72f; } ao = cl(1 - ao * .42f); v al_ = lv(M->c0, M->c1, cl(.5f + 1.0f * no + .55f * nf)); f gl = 0;
      if (M->ty == 1) { f a = fabsf(n.x) > fabsf(n.z) ? p.z : p.x; if (fabsf(n.y) > .8f) a = p.x; f r = floorf(p.y / M->bh), c = floorf(a / M->bw + .5f * fmodf(fabsf(r), 2)), fx = a / M->bw + .5f * fmodf(fabsf(r), 2) - c, fy = p.y / M->bh - r, g = mn(mn(fx, 1 - fx) * M->bw, mn(fy, 1 - fy) * M->bh), h = h3((int)c, (int)r, 5); al_ = ml(al_, .72f + .56f * h); f gr = 1 - ss(.10f, .55f, g + .18f * nf); al_ = ml(al_, 1 - .62f * gr); if (fabsf(n.y) < .8f) { f by = fy < .18f ? -.35f : fy > .82f ? .30f : 0; n = nm(V(n.x, n.y + by * (1 - gr), n.z)); } }      // 벽돌
      else if (M->ty == 2) { f g = n3(p.x * .9f, p.y * .10f, p.z * .9f) + .5f * n3(p.x * 2.3f, p.y * .16f, p.z * 2.3f); al_ = lv(M->c0, M->c1, cl(.5f + .75f * g)); }      // 나무결
      else if (M->ty == 5) { f g = n3(p.x * .10f, p.y * .9f, p.z * .9f) + .5f * n3(p.x * .16f, p.y * 2.3f, p.z * 2.3f); al_ = lv(M->c0, M->c1, cl(.5f + .75f * g)); }      // 가로 나무결
      else if (M->ty == 3) { f q = .5f + .5f * n3(p.x * .22f + n.x * 3, p.y * .045f, p.z * .22f + n.z * 3), fr = powf(1 - cl(-dt(n, D)), 2.2f); al_ = lv(M->c0, M->c1, cl(q * .9f + .25f * n.y)); gl = .30f + .9f * fr + .9f * q * q + .5f * cl(.30f - fabsf(n3(p.x * .4f, p.y * .10f, p.z * .4f))) * 3; }      // 수정
      if (M->moss > 0) { f k = ss(.30f, .62f, n.y * .8f + .55f * no + .45f * nf + M->moss - .5f); al_ = lv(al_, ml(moss_, .7f + .9f * cl(.5f + nf)), k * .92f); } if (M->snow > 0) al_ = lv(al_, snow_, ss(.35f, .60f, n.y + .3f * no + .15f * nf) * M->snow);
      f df = cl(dt(n, L)), sh = df > 0 ? shadow(ad(p, ml(n, .15f)), L, 90) : 0; v c = V(0, 0, 0), li = ad(ml(lc, df * sh), ml(ac, ao * (.42f + .42f * n.y + .16f * n.z)));
      for (int k = 0; k < nl; k++) { const f *q = pl + 8 * k; v l = su(V(q[0], q[1], q[2]), p); f r = ln(l); l = ml(l, 1 / (r + 1e-4f)); f a = q[4] * (.25f + .75f * cl(dt(n, l))) * mx(0, dt(n, l) + .25f) / (1 + r * r / (q[3] * q[3])) * (.35f + .65f * ao); li = ad(li, V(q[5] * a, q[6] * a, q[7] * a)); }
      c = V(al_.x * li.x, al_.y * li.y, al_.z * li.z); v hv = nm(su(L, D)); f spc = powf(cl(dt(n, hv)), M->ty == 3 ? 60 : 22) * sh * M->sp; c = ad(c, ml(lc, spc)); c = ad(c, ml(M->em, M->ty == 3 ? gl : (1 + .5f * nf))); acc = ad(acc, c); al += 1; dd += t; }
    int k = y * W + x; f q = al > 0 ? 1 / al : 0; out[4 * k] = acc.x * q; out[4 * k + 1] = acc.y * q; out[4 * k + 2] = acc.z * q; out[4 * k + 3] = al / (S * S); dep[k] = al > 0 ? dd * q : 1e9f; } }
