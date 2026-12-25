// 먼 풍경 그리는 엔진: 산(침식 지형)·숲·탁자산·화산을 광선으로 훑고, 햇빛·그림자·하늘빛·안개·부피 있는 구름을 계산해 실제 같은 빛을 냄. 도트로 찍는 일은 vista.py
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <omp.h>
typedef float f; typedef struct { f x, y, z; } v;
#define I static inline
I v V(f x, f y, f z) { v r = {x, y, z}; return r; } I v ad(v a, v b) { return V(a.x + b.x, a.y + b.y, a.z + b.z); } I v su(v a, v b) { return V(a.x - b.x, a.y - b.y, a.z - b.z); } I v ml(v a, f k) { return V(a.x * k, a.y * k, a.z * k); } I v mm(v a, v b) { return V(a.x * b.x, a.y * b.y, a.z * b.z); }
I f dt(v a, v b) { return a.x * b.x + a.y * b.y + a.z * b.z; } I f ln(v a) { return sqrtf(dt(a, a)); } I v nm(v a) { return ml(a, 1.f / (ln(a) + 1e-12f)); } I f cl(f x) { return x < 0 ? 0 : x > 1 ? 1 : x; } I f mx(f a, f b) { return a > b ? a : b; } I f mn(f a, f b) { return a < b ? a : b; } I f lp(f a, f b, f t) { return a + (b - a) * t; } I v lv(v a, v b, f t) { return ad(ml(a, 1 - t), ml(b, t)); } I f ss(f a, f b, f x) { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }
I uint32_t hs(int x, int y, int z) { uint32_t h = (uint32_t)x * 374761393u + (uint32_t)y * 668265263u + (uint32_t)z * 1103515245u; h = (h ^ (h >> 13)) * 1274126177u; h = (h ^ (h >> 15)) * 2246822519u; return h ^ (h >> 13); } I f h3(int x, int y, int z) { return (hs(x, y, z) & 0xffffff) / 16777215.f; }
I f n3(f x, f y, f z) {      // 값 잡음 −1~1
  int i = (int)floorf(x), j = (int)floorf(y), k = (int)floorf(z); f a = x - i, b = y - j, c = z - k; a = a * a * a * (a * (a * 6 - 15) + 10); b = b * b * b * (b * (b * 6 - 15) + 10); c = c * c * c * (c * (c * 6 - 15) + 10);
  f p = lp(lp(h3(i, j, k), h3(i + 1, j, k), a), lp(h3(i, j + 1, k), h3(i + 1, j + 1, k), a), b), q = lp(lp(h3(i, j, k + 1), h3(i + 1, j, k + 1), a), lp(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), a), b); return 2 * lp(p, q, c) - 1; }
I f nd(f x, f y, f *dx, f *dy, int s) {      // 기울기까지 주는 2D 잡음
  int i = (int)floorf(x), j = (int)floorf(y); f u = x - i, w = y - j, a = h3(i, j, s), b = h3(i + 1, j, s), c = h3(i, j + 1, s), d = h3(i + 1, j + 1, s), su_ = u * u * u * (u * (u * 6 - 15) + 10), sw = w * w * w * (w * (w * 6 - 15) + 10), k1 = b - a, k2 = c - a, k4 = a - b - c + d; *dx = 2 * 30 * u * u * (u * (u - 2) + 1) * (k1 + k4 * sw); *dy = 2 * 30 * w * w * (w * (w - 2) + 1) * (k2 + k4 * su_); return 2 * (a + k1 * su_ + k2 * sw + k4 * su_ * sw) - 1; }
f fb(f x, f y, f z, int o) { f a = 0, b = .5f; for (int i = 0; i < o; i++) { a += b * n3(x, y, z); b *= .5f; f X = 1.6f * x + 1.2f * y, Y = -1.2f * x + 1.6f * y; x = X + 7.1f; y = Y + 3.3f; z = z * 2.02f + 1.7f; } return a; }
// ---- 장면값: 파이썬이 채움
typedef struct {
  int W, H, y0, y1, ss, seed; f foc, hy, cam, yaw;                                             // 화면, 지평선 줄, 눈높이
  v L, Lc, Ac, Bc, fogc, sunc; f fogd, fogp, fogh, foghd, tmax, expo;                                // 해 방향·색, 하늘빛, 되비침, 안개
  v sk0, sk1, sk2; f skp, sund, sung, stars, milky;                                              // 하늘 위·가운데·지평선
  int ter; f fr, amp, base, er, oct, snow, snowd, flat, warp; int npk; f pk[12][5]; f can, cth, ctype, cmax; v m0, m1, m2, m3;      // 지형
  int cld; f c0, c1, cfr, ccov, cden, csc, cabs, cz0, cz1, cst; v cL, cA; f clt;                         // 구름
  f lx, ly, lz, lr, li; v lc; f riv, lake; f ext[24]; } P_;
static P_ P;
I f erode(f x, f z, int oc, int s, f er) { f a = 0, b = 1, dx = 0, dz = 0; for (int i = 0; i < oc; i++) { f p, q; f n = nd(x, z, &p, &q, s); dx += p; dz += q; a += b * n / (1 + er * (dx * dx + dz * dz)); b *= .5f; f X = 1.6f * x - 1.2f * z, Z = 1.2f * x + 1.6f * z; x = X; z = Z; } return a; }
I f canopy(f x, f z, f *id) {      // 나무 우듬지: 칸마다 한 그루
  f c = P.can; int i = (int)floorf(x / c), j = (int)floorf(z / c); f best = 0; *id = 0;
  for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) {
    f r1 = h3(i + a, j + b, 11), r2 = h3(i + a, j + b, 12), r3 = h3(i + a, j + b, 13); if (r3 > P.cmax) continue; f cx = (i + a + .2f + .6f * r1) * c, cz = (j + b + .2f + .6f * r2) * c, R = c * (.52f + .34f * r3), dx = x - cx, dz = z - cz, d = sqrtf(dx * dx + dz * dz) / R; if (d >= 1) continue; f th = P.cth * (.55f + .75f * h3(i + a, j + b, 14)), h;
    if (P.ctype < .5f) h = th * (.35f + .65f * sqrtf(1 - d * d)); else { f k = 1 - d; h = th * k * (1 + .10f * sinf(k * 34 + r1 * 6)); }
    if (h > best) { best = h; *id = r1 * 97 + r2; } }
  return best; }
static f hf(f x, f z, int oc, int can, f *id) {
  f h = 0; if (id) *id = 0;
  if (P.ter == 1 || P.ter == 4) {      // 침식된 산줄기: 봉우리 자리(pk)에 솟음
    f wx = x + P.warp * n3(x * P.fr * .7f, 3.1f, z * P.fr * .7f), wz = z + P.warp * n3(x * P.fr * .7f, 8.1f, z * P.fr * .7f), a = erode(wx * P.fr, wz * P.fr, oc, P.seed, P.er), m = P.flat;
    for (int k = 0; k < P.npk; k++) { f *q = P.pk[k], u = (x - q[0]) / q[2], w = (z - q[1]) / q[4], r = u * u + w * w; m += q[3] / (1 + r * (1 + 1.6f * r)); } f far_ = ss(P.ext[10], P.ext[11], z); h = P.base + (P.amp * m * (.62f + .62f * a) + P.amp * .05f * a) * far_ + P.ext[12] * (fb(x * P.ext[13], 2.2f, z * P.ext[13], 5) + .35f) * ss(P.ext[14], P.ext[15], z); }
  else if (P.ter == 2) {      // 탁자산: 꼭대기는 평평, 벼랑은 세로로 갈라지고 밑에 무너진 비탈
    f n = fb(x * P.fr, 1.7f, z * P.fr, 5), n2 = fb(x * P.fr * 5, 4.2f, z * P.fr * 5, 4); h = P.base + P.amp * .035f * (n + .4f * n2);
    for (int k = 0; k < P.npk; k++) { f *q = P.pk[k], u = (x - q[0]) / q[2], w = (z - q[1]) / q[4], an = atan2f(w, u), r = sqrtf(u * u + w * w) * (1 + .30f * n + .10f * n2) + .050f * fabsf(n3(an * 9 + k * 7, z * P.fr * .2f, 2)) + .028f * fabsf(n3(an * 26 + k, 3, 5)); f A = P.amp * q[3], cliff = ss(1.0f, .955f, r), up = ss(.86f, .80f, r), tal = cl((2.15f - r) / 1.2f); h = mx(h, P.base + A * (.40f * tal * tal * (1 + .10f * n2) + .44f * cliff + .16f * up) + A * .012f * n2); } }
  else if (P.ter == 3) {      // 화산: 오목한 비탈, 골짜기, 분화구
    f *q = P.pk[0], dx = x - q[0], dz = z - q[1], r = sqrtf(dx * dx + dz * dz), an = atan2f(dz, dx), A = P.amp, g = 1 - fabsf(n3(an * 7 + .3f * n3(r * .004f, an * 3, 1), r * .0006f, 4)), g2 = 1 - fabsf(n3(an * 19 + n3(r * .006f, an * 5, 2) * .6f, r * .0012f, 9)); f u = r / q[2], c = expf(-u * 1.55f) * 1.25f - .05f; f er = erode(x * P.fr, z * P.fr, oc, P.seed, 1); h = P.base + A * mx(0, c) + A * (.085f * (g - .6f) + .04f * (g2 - .6f) + .055f * er) * ss(0, .5f, u) * ss(3.4f, .8f, u); f rim = q[3]; if (r < rim * 1.35f) { f k = r / rim, top = P.base + A * (expf(-rim / q[2] * 1.55f) * 1.25f - .05f) + A * .02f * n3(an * 4, 0, 7); h = k < 1 ? lp(top - A * .11f, top, ss(.55f, 1, k)) : mn(h, top); }
    for (int k = 1; k < P.npk; k++) { f *s = P.pk[k], uu = (x - s[0]) / s[2], w = (z - s[1]) / s[4], rr = uu * uu + w * w; h = mx(h, P.base + A * s[3] / (1 + rr * (1 + .6f * rr)) * (.62f + .62f * er)); } }
  if (can && P.can > 0) { f i2, c = canopy(x, z, &i2); f k = ss(P.ext[0], P.ext[1], h); c *= 1 - k; if (c > 0) { h += c + P.cth * (.24f * n3(x / P.can * 3.1f, 1.3f, z / P.can * 3.1f) + (oc > 10 ? .15f * n3(x / P.can * 7.3f, 4.1f, z / P.can * 7.3f) : 0)); if (id) *id = i2 + 1; } }
  return h; }
I v sky(v d, int px, int py) {
  f y = mx(0, d.y), u = powf(cl(y / P.skp), .62f); v c = u < .5f ? lv(P.sk2, P.sk1, u * 2) : lv(P.sk1, P.sk0, u * 2 - 1); f s = mx(0, dt(d, P.L)); c = ad(c, ml(P.sunc, P.sung * (.10f * powf(s, 6) + .30f * powf(s, 40) + .75f * powf(s, 320)))); (void)px; (void)py; return c; }
I f cden(v p, int o) {      // 구름 밀도: 뭉게뭉게(1−|잡음|)한 덩이를 높이로 깎음
  f u = (p.y - P.c0) / (P.c1 - P.c0); if (u <= 0 || u >= 1) return 0; f x = p.x * P.cfr + P.ext[2], y = p.y * P.cfr * P.ext[3], z = p.z * P.cfr; f big = n3(x * .32f + 9, y * .3f, z * .32f + 4) * .5f + n3(x * .85f, y * .7f + 5, z * .85f) * .35f; f a = 0, b = .5f, s = 0; f X = x * 1.7f, Y = y * 1.7f, Z = z * 1.7f; for (int i = 0; i < o; i++) { a += b * (1 - 1.9f * fabsf(n3(X, Y, Z))); s += b; b *= .52f; X = X * 2.07f + 3; Y = Y * 2.07f + 1; Z = Z * 2.07f + 7; } a /= s;
  f env = ss(0, .06f, u) * powf(cl(1 - u), P.ext[16]); f d = (big + P.ccov) * 1.35f + env * 1.05f - 1.0f + P.ext[17] * (a - .30f); f o_ = cl(d * P.ext[18]);
  if (P.ext[19] > 0) { f h = p.y - P.ext[20]; if (h > 0) { f k = h / P.ext[21], R = P.ext[19] * (.50f + 1.9f * powf(k, .7f)), ax = P.lx + P.ext[22] * powf(k, 1.5f), dx = p.x - ax, dz = p.z - P.lz, q = sqrtf(dx * dx + dz * dz * .7f) / R; if (q < 1.5f) { f b1 = 1 - 1.8f * fabsf(n3(p.x * .0021f, p.y * .0021f + 3, p.z * .0021f)), b2 = 1 - 1.8f * fabsf(n3(p.x * .0052f, p.y * .0052f + 9, p.z * .0052f)), d2 = (1 - q) * 1.15f + 1.0f * (b1 - .35f) + .55f * (b2 - .35f); o_ = mx(o_, cl(d2 * 5) * 1.6f * ss(0, 60, h)); } } }      // 분화구에서 솟는 연기 기둥
  return o_ * P.cden; }
I f shad(v p, f t) { f r = 1, s = 4 + t * .004f; for (int i = 0; i < 44; i++) { v q = ad(p, ml(P.L, s)); f h = hf(q.x, q.z, 6, t < P.ext[4], 0), d = q.y - h; if (d < 0) return 0; r = mn(r, 14 * d / s); s += mx(d * .7f, 6 + s * .06f); if (s > 5200 || q.y > P.ext[5]) break; } return cl(r); }
I v shade(v p, v d, f t, v bg) {
  f id = 0; int can = P.can > 0 && t < P.ext[4] * 3; f h0 = hf(p.x, p.z, 11, can, &id), e = mx(.35f, t * .0011f); (void)h0; f hx = hf(p.x + e, p.z, 11, can, 0) - hf(p.x - e, p.z, 11, can, 0), hz = hf(p.x, p.z + e, 11, can, 0) - hf(p.x, p.z - e, 11, can, 0); v n = nm(V(-hx, 2 * e, -hz)); f big = mx(e * 14, 60), hb = (hf(p.x + big, p.z, 5, 0, 0) + hf(p.x - big, p.z, 5, 0, 0) + hf(p.x, p.z + big, 5, 0, 0) + hf(p.x, p.z - big, 5, 0, 0)) * .25f, ao = cl(.62f + .9f * (p.y - hb) / (big * .9f)); f no = fb(p.x * .011f, p.y * .02f, p.z * .011f, 5), nf = fb(p.x * .06f, p.y * .09f, p.z * .06f, 4); v al, em = V(0, 0, 0); f sp = 0;
  if (P.ter == 2) { f y = (p.y - P.base) / P.amp, w = y * 26 + 1.1f * no + .4f * nf, b = .5f + .5f * sinf(w * 2.1f) * .6f + .4f * n3(0, w * .9f, 3); al = lv(P.m0, P.m1, cl(b + .5f * no)); al = lv(al, P.m2, cl(.65f * ss(.35f, .9f, n3(0, w * .55f, 8)))); f fl = ss(.72f, .93f, n.y); al = lv(al, P.m3, fl * (.55f + .5f * no)); }
  else if (P.ter == 3) { al = lv(P.m0, P.m1, cl(.45f + .8f * no + .5f * nf)); al = lv(al, P.m2, ss(.75f, .95f, n.y) * .5f); f *q = P.pk[0], dx = p.x - q[0], dz = p.z - q[1], r = sqrtf(dx * dx + dz * dz), an = atan2f(dz, dx), bst = 9; int K = (int)P.ext[6];
    for (int k = 0; k < K; k++) { f a0 = P.ext[8 + k * 2], len = P.ext[9 + k * 2], u = r / q[2]; if (u > len) continue; f w = a0 + .16f * n3(r * .0040f, k * 3.7f, 1) + .06f * n3(r * .013f, k * 5.1f, 2); f dd = fabsf(an - w) * r / (q[2] * (.012f + .016f * u) * (1 - .75f * ss(len * .75f, len, u))); bst = mn(bst, dd + .35f * nf); }
    if (r < q[3] * .98f) bst = mn(bst, .15f + .3f * fabsf(nf)); if (bst < 5) { f g = expf(-bst * 1.1f), c = cl(1.25f - bst), cr = cl(1.2f - 2.2f * fabsf(n3(p.x * .05f, p.y * .05f, p.z * .05f))); em = ad(ml(V(1.0f, .16f, .02f), 1.2f * g), ml(V(1.0f, .55f, .12f), 3.4f * c * (.5f + .7f * cr))); em = ad(em, ml(V(1, .85f, .5f), 3.5f * cl(.55f - bst))); em = ml(em, P.ext[7]); } }
  else {
    al = lv(P.m0, P.m1, cl(.5f + 1.1f * no + .5f * nf)); f st = .5f + .5f * sinf((p.y + 90 * no) * .035f + 2 * nf); al = ml(al, .88f + .20f * st); f gr = ss(.62f, .86f, n.y + .20f * no) * (1 - ss(P.ext[0], P.ext[1], p.y + 90 * no)); al = lv(al, P.m2, gr); f s = ss(P.snow - P.snowd, P.snow + P.snowd, p.y + 160 * no) * ss(.50f, .70f, n.y + .22f * nf + .12f * no); al = lv(al, V(.86f, .91f, 1.0f), s); sp = s;
    if (id > 0) { f r = id - floorf(id), r2 = fmodf(id * 7.13f, 1); al = lv(P.m2, P.m3, cl(.15f + .75f * r + .5f * nf)); al = ml(al, .70f + .6f * r2); f up_ = cl((p.y - hf(p.x, p.z, 9, 0, 0)) / (P.cth * 1.15f)); ao *= .12f + .88f * up_ * up_; n = nm(ad(n, ml(V(n3(p.x * .9f, p.y * .9f, p.z * .9f), n3(p.x * .9f + 9, p.y * .9f, p.z * .9f), n3(p.x * .9f, p.y * .9f + 7, p.z * .9f)), .55f * cl(1.4f - t * .0006f)))); sp = 0; if (P.snow < -900) { f sn = ss(.38f, .62f, n.y + .25f * nf); al = lv(al, V(.86f, .91f, 1), sn * .9f); } } }
  f sh = shad(ad(p, ml(n, e)), t), df = cl(dt(n, P.L)); if (id > 0) df = lp(df, .55f * cl(.4f + .6f * dt(n, P.L)) + .25f, .35f); f am = .45f + .55f * n.y, bo = cl(dt(n, nm(V(-P.L.x, .1f, -P.L.z)))); v lt = ad(ad(ml(P.Lc, df * sh), ml(P.Ac, am * ao)), ml(P.Bc, bo * ao)); if (P.li > 0) { v l = su(V(P.lx, P.ly, P.lz), p); f r = ln(l); lt = ad(lt, ml(P.lc, P.li * cl(dt(n, ml(l, 1 / r))) / (1 + r * r / (P.lr * P.lr)))); } v c = ad(mm(al, lt), em); f fr = powf(cl(1 + dt(n, d)), 4); c = ad(c, ml(mm(P.Lc, V(1, 1, 1)), .10f * fr * sh * cl(dt(d, P.L) + .3f) + .06f * sp * df * sh));
  f fo = 1 - expf(-powf(t / P.fogd, P.fogp)); f hh = P.fogh > 0 ? cl(expf(-(p.y - P.base) / P.foghd) * P.fogh * cl(t / 900) * (.8f + .5f * fb(p.x * .0016f, 1, p.z * .0016f, 3))) : 0; fo = 1 - (1 - fo) * (1 - hh); f s = mx(0, dt(d, P.L)); v fc = lv(P.fogc, bg, .25f); fc = ad(fc, ml(P.sunc, P.sung * .22f * powf(s, 5))); return lv(c, fc, fo); }
void vista(const P_ *q, float *out, float *dep) {
  P = *q; int W = P.W, S = P.ss, R = P.y1 - P.y0;
#pragma omp parallel for schedule(dynamic, 2)
  for (int y = 0; y < R; y++) for (int x = 0; x < W; x++) {
    v acc = V(0, 0, 0); f da = 0, al = 0;
    for (int j = 0; j < S; j++) for (int i = 0; i < S; i++) {
      f u = (x + (i + .5f) / S - W * .5f) / P.foc, w = (P.hy - (y + P.y0 + (j + .5f) / S)) / P.foc; v d = nm(V(u, w, 1)); f cy = cosf(P.yaw), sy = sinf(P.yaw); d = V(d.x * cy + d.z * sy, d.y, d.z * cy - d.x * sy); v o = V(0, P.cam, 0); v bg = sky(d, x, y), c = bg; f t = 60, t0 = 60, hit = 0; int can = P.can > 0;
      if (P.ter) for (int k = 0; k < 900; k++) { v p = ad(o, ml(d, t)); int far_ = t > P.ext[4] * 3; f h = hf(p.x, p.z, t < 2500 ? 10 : 9, can && !far_, 0), e = p.y - h; if (e < .0006f * t) { f lo = t0, hi = t; for (int b = 0; b < 7; b++) { f md = .5f * (lo + hi); v g = ad(o, ml(d, md)); if (g.y - hf(g.x, g.z, t < 2500 ? 10 : 9, can && !far_, 0) < .0006f * md) hi = md; else lo = md; } hit = hi; break; } t0 = t; t += mx(e * (can && !far_ ? .36f : .45f), .0011f * t); if (t > P.tmax || (p.y > P.ext[5] && d.y > 0)) break; }
      if (hit > 0) c = shade(ad(o, ml(d, hit)), d, hit, bg);
      if (P.cld && d.y > .004f) {      // 부피 있는 구름
        f a = (P.c0 - P.cam) / d.y, b = mn((P.c1 - P.cam) / d.y, P.cz1), T = 1; a = mx(a, P.cz0); if (hit > 0) b = mn(b, hit); if (b > a) {
          int N = (int)P.cst; f st = (b - a) / N, tt = a + st * h3(x * S + i, y * S + j, 77); v A = V(0, 0, 0); f sd = dt(d, P.L), hg = .55f * (1 - .36f) / powf(1.36f - 1.2f * sd, 1.5f) + .42f, fa = 0, fw = 0;
          for (int k = 0; k < N && T > .02f; k++, tt += st) { v p = ad(o, ml(d, tt)); f e = cden(p, 5); if (e <= .002f) continue; f l = 0, q1 = P.clt; for (int m = 0; m < 5; m++) { v g = ad(p, ml(P.L, q1)); l += cden(g, 3) * q1; q1 *= 1.75f; } f u1 = (p.y - P.c0) / (P.c1 - P.c0), be = expf(-l * P.cabs) * .72f + .28f * expf(-l * P.cabs * .22f), pw = 1 - .75f * expf(-e / P.cden * 5); v lt = ad(ml(P.cL, be * hg * pw * 1.6f), ml(P.cA, .45f + .75f * u1)); if (P.li > 0) { v g = su(V(P.lx, P.ly, P.lz), p); f r2 = dt(g, g); lt = ad(lt, ml(P.lc, P.li * 1.0f / (1 + r2 / (P.lr * P.lr)) * (.35f + .65f * expf(-e / P.cden * 1.2f)))); } f dT = expf(-e * st * P.csc); A = ad(A, ml(lt, T * (1 - dT))); fa += tt * T * (1 - dT); fw += T * (1 - dT); T *= dT; }
          if (fw > 0) { f fo = 1 - expf(-powf(fa / fw / (P.fogd * 1.7f), P.fogp)); A = ad(ml(A, 1 - fo), ml(lv(P.fogc, bg, .5f), fo * (1 - T))); } c = ad(ml(c, T), A); } }
      acc = ad(acc, c); da += hit > 0 ? hit : 1e6f; al += hit > 0; }
    f k = 1.f / (S * S); out[3 * (y * W + x)] = acc.x * k; out[3 * (y * W + x) + 1] = acc.y * k; out[3 * (y * W + x) + 2] = acc.z * k; dep[y * W + x] = da * k; } }
int psize(void) { return sizeof(P_); }
