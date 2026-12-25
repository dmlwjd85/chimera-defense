// 가까운 나무: 줄기·가지(원기둥 토막)와 잎(작은 조각 수만 장)을 깊이대로 찍고, 해 쪽으로 잎이 얼마나 가리는지 부피칸으로 재서 빛을 냄
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
typedef float f;
#define I static inline
I f cl(f x) { return x < 0 ? 0 : x > 1 ? 1 : x; } I f mx(f a, f b) { return a > b ? a : b; } I uint32_t hs(int x, int y, int z) { uint32_t h = (uint32_t)x * 374761393u + (uint32_t)y * 668265263u + (uint32_t)z * 1103515245u; h = (h ^ (h >> 13)) * 1274126177u; h = (h ^ (h >> 15)) * 2246822519u; return h ^ (h >> 13); } I f h3(int x, int y, int z) { return (hs(x, y, z) & 0xffffff) / 16777215.f; }
I f n2(f x, f y, int s) { int i = (int)floorf(x), j = (int)floorf(y); f a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return 2 * ((h3(i, j, s) * (1 - a) + h3(i + 1, j, s) * a) * (1 - b) + (h3(i, j + 1, s) * (1 - a) + h3(i + 1, j + 1, s) * a) * b) - 1; }
#define G 56
typedef struct { f x0, y0, z0, s; f d[G][G][G]; } Vox;
I int vi(f a, f o, f s) { int i = (int)((a - o) / s); return i < 0 ? 0 : i >= G ? G - 1 : i; }
static f thru(const Vox *V, f x, f y, f z, const f *L, f k) { f a = 0; f st = V->s * 1.0f; x += L[0] * st * .8f; y += L[1] * st * .8f; z += L[2] * st * .8f; for (int i = 0; i < 40; i++) { if (x < V->x0 || y < V->y0 || z < V->z0 || x > V->x0 + G * V->s || y > V->y0 + G * V->s || z > V->z0 + G * V->s) break; a += V->d[vi(z, V->z0, V->s)][vi(y, V->y0, V->s)][vi(x, V->x0, V->s)]; x += L[0] * st; y += L[1] * st; z += L[2] * st; } return expf(-a * k); }
// seg: x0 y0 z0 r0 x1 y1 z1 r1 (y 위로) · leaf: x y z nx ny nz 긴 짧은 돌기 색값(0~1) · pal 잎색 3단계 rgb, 껍질 2단계 rgb · 빛
void leafy(int W, int H, f sc, f ox, f oy, int ns, const f *sg, int nl, const f *lf, const f *L, const f *Lc, const f *Ac, const f *pal, const f *opt, f *out) {
  f *zb = malloc(sizeof(f) * W * H); for (int i = 0; i < W * H; i++) zb[i] = -1e9f; memset(out, 0, sizeof(f) * W * H * 4); Vox *V = calloc(1, sizeof(Vox)); f lo[3] = {1e9, 1e9, 1e9}, hi[3] = {-1e9, -1e9, -1e9};
  for (int i = 0; i < nl; i++) for (int k = 0; k < 3; k++) { f a = lf[10 * i + k]; if (a < lo[k]) lo[k] = a; if (a > hi[k]) hi[k] = a; } for (int i = 0; i < ns; i++) for (int e = 0; e < 2; e++) for (int k = 0; k < 3; k++) { f a = sg[8 * i + 4 * e + k]; if (a < lo[k]) lo[k] = a; if (a > hi[k]) hi[k] = a; }
  V->s = mx(mx(hi[0] - lo[0], hi[1] - lo[1]), hi[2] - lo[2]) / (G - 2) + 1e-4f; V->x0 = lo[0] - V->s; V->y0 = lo[1] - V->s; V->z0 = lo[2] - V->s; f cell = V->s * V->s;
  for (int i = 0; i < nl; i++) { const f *q = lf + 10 * i; V->d[vi(q[2], V->z0, V->s)][vi(q[1], V->y0, V->s)][vi(q[0], V->x0, V->s)] += 1.6f * q[6] * q[7] / cell; }
  for (int i = 0; i < ns; i++) { const f *q = sg + 8 * i; for (int t = 0; t < 6; t++) { f u = (t + .5f) / 6; V->d[vi(q[2] + (q[6] - q[2]) * u, V->z0, V->s)][vi(q[1] + (q[5] - q[1]) * u, V->y0, V->s)][vi(q[0] + (q[4] - q[0]) * u, V->x0, V->s)] += (q[3] + (q[7] - q[3]) * u) / V->s * .5f; } }
  f up[3] = {.1f, .98f, .2f}, kd = opt[0], bark = opt[1], trans = opt[2], snow = opt[3], fogk = opt[4];
  for (int i = 0; i < ns; i++) {      // 가지
    const f *q = sg + 8 * i; f x0 = ox + q[0] * sc, y0 = oy - q[1] * sc, x1 = ox + q[4] * sc, y1 = oy - q[5] * sc, r0 = q[3] * sc, r1 = q[7] * sc, dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy + 1e-6f, l = sqrtf(l2), R = mx(r0, r1) + 1; int a0 = (int)(fminf(x0, x1) - R), a1 = (int)(fmaxf(x0, x1) + R), b0 = (int)(fminf(y0, y1) - R), b1 = (int)(fmaxf(y0, y1) + R); if (a0 < 0) a0 = 0; if (b0 < 0) b0 = 0; if (a1 >= W) a1 = W - 1; if (b1 >= H) b1 = H - 1;
    f sun = thru(V, (q[0] + q[4]) / 2, (q[1] + q[5]) / 2, (q[2] + q[6]) / 2 + q[3], L, kd), amb = thru(V, (q[0] + q[4]) / 2, (q[1] + q[5]) / 2, (q[2] + q[6]) / 2 + q[3], up, kd * .6f);
    for (int y = b0; y <= b1; y++) for (int x = a0; x <= a1; x++) { f px = x + .5f - x0, py = y + .5f - y0, u = cl((px * dx + py * dy) / l2), ex = px - dx * u, ey = py - dy * u, r = r0 + (r1 - r0) * u, e = sqrtf(ex * ex + ey * ey); if (e > r) continue; f s = e / (r + 1e-6f), sgn = (px * -dy + py * dx) > 0 ? 1 : -1, nz = sqrtf(mx(0, 1 - s * s)), nx = ex / (r + 1e-6f), ny = -ey / (r + 1e-6f), z = (q[2] + (q[6] - q[2]) * u) * sc + nz * r; int k = y * W + x; if (z < zb[k]) continue; zb[k] = z;
        f al = (u * l + q[1] * sc * .37f), ac = asinf(cl(s)) * sgn, w = n2(ac * 3.2f + .6f * n2(al * .05f, i * .1f, 7), al * .045f / (.4f + .06f * r), 3 + (int)(q[3] * 9)), w2 = n2(ac * 8 + i, al * .16f, 5); f gv = 1 - fabsf(w); gv = gv * gv; nx += bark * .55f * w + bark * .30f * w2; f n = sqrtf(nx * nx + ny * ny + nz * nz); nx /= n; ny /= n; f nzz = nz / n; f d = cl(nx * L[0] + ny * L[1] + nzz * L[2]) * sun, am = (.46f + .32f * ny + .30f * nzz) * (.55f + .45f * amb) * (1 - .55f * bark * gv), t = cl(.5f + .55f * w + .35f * w2); f sn = snow > 0 ? cl((ny - .35f + .3f * w2) * 5) : 0;
        for (int c = 0; c < 3; c++) { f a = pal[9 + c] * (1 - t) + pal[12 + c] * t; a *= 1 - .5f * bark * gv; a += (.86f - a) * sn; out[4 * k + c] = a * (Lc[c] * d + Ac[c] * am); } out[4 * k + 3] = 1; } }
  for (int i = 0; i < nl; i++) {      // 잎
    const f *q = lf + 10 * i; f cx = ox + q[0] * sc, cy = oy - q[1] * sc, z = q[2] * sc, a = q[6] * sc, b = q[7] * sc, ca = cosf(q[8]), sa = sinf(q[8]), R = mx(a, b) + 1; int a0 = (int)(cx - R), a1 = (int)(cx + R), b0 = (int)(cy - R), b1 = (int)(cy + R); if (a1 < 0 || b1 < 0 || a0 >= W || b0 >= H) continue; if (a0 < 0) a0 = 0; if (b0 < 0) b0 = 0; if (a1 >= W) a1 = W - 1; if (b1 >= H) b1 = H - 1;
    f sun = thru(V, q[0], q[1], q[2], L, kd), amb = thru(V, q[0], q[1], q[2], up, kd * .55f), nl_ = q[3] * L[0] + q[4] * L[1] + q[5] * L[2], d = (cl(nl_) + trans * cl(-nl_ + .25f)) * sun, am = (.40f + .40f * q[4] + .25f * q[5]) * (.26f + .74f * amb), gl = powf(cl(nl_), 12) * sun * .10f; f t = cl(q[9]); f col[3]; f sn = snow > 0 ? cl((q[4] - .25f) * 3) * cl(amb * 1.4f) : 0;
    for (int c = 0; c < 3; c++) { f A = t < .5f ? pal[c] + (pal[3 + c] - pal[c]) * t * 2 : pal[3 + c] + (pal[6 + c] - pal[3 + c]) * (t * 2 - 1); A += (.88f - A) * sn; col[c] = A * (Lc[c] * d + Ac[c] * am) + gl * Lc[c]; if (fogk > 0) col[c] *= 1; }
    for (int y = b0; y <= b1; y++) for (int x = a0; x <= a1; x++) { f px = x + .5f - cx, py = y + .5f - cy, u = (px * ca + py * sa) / a, w = (-px * sa + py * ca) / b; if (u * u + w * w > 1) continue; int k = y * W + x; if (z < zb[k]) continue; zb[k] = z; f sh = 1.06f - .22f * (u * u + w * w) - .10f * w; for (int c = 0; c < 3; c++) out[4 * k + c] = col[c] * sh; out[4 * k + 3] = 1; } }
  free(zb); free(V); }
