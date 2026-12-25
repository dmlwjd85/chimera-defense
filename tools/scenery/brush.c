// 배경 그리는 붓: 풀잎·나뭇잎·바위 조각을 순서대로 또렷한 칸으로 찍음(번짐 없음). RGB uint8 판
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
static inline void px(uint8_t *b, int W, int H, int x, int y, float r, float g, float bl) { if (x < 0 || y < 0 || x >= W || y >= H) return; uint8_t *p = b + 3 * (y * (long)W + x); p[0] = r; p[1] = g; p[2] = bl; }
// 풀잎: 12값 = x y(뿌리) 끝dx 끝dy 휨 굵기 뿌리색rgb 끝색rgb
void blades(uint8_t *b, int W, int H, int n, const float *q) {
  for (int i = 0; i < n; i++, q += 12) {
    float x0 = q[0], y0 = q[1], x2 = x0 + q[2], y2 = y0 + q[3], mx = (x0 + x2) / 2 - q[4], my = (y0 + y2) / 2 - fabsf(q[4]) * .3f, w = q[5]; int S = (int)(fabsf(q[2]) + fabsf(q[3])) * 2 + 3;
    for (int s = 0; s <= S; s++) {
      float t = (float)s / S, u = 1 - t, x = u * u * x0 + 2 * u * t * mx + t * t * x2, y = u * u * y0 + 2 * u * t * my + t * t * y2, k = w * (1 - t * .85f); int h = (int)(k / 2 + .5f); float c = t < .38f ? 0 : t < .72f ? .55f : 1;
      for (int d = -h; d <= (k >= 1.5f ? h : 0); d++) px(b, W, H, (int)floorf(x + d * .5f + .5f), (int)floorf(y + .5f), q[6] + (q[9] - q[6]) * c, q[7] + (q[10] - q[7]) * c, q[8] + (q[11] - q[8]) * c);
    }
  }
}
// 잎: 11값 = x y 긴반지름 짧은반지름 각도 밝은색rgb 어두운색rgb — 위쪽이 밝고 아래 가장자리가 어두움
void leaves(uint8_t *b, int W, int H, int n, const float *q) {
  for (int i = 0; i < n; i++, q += 11) {
    float ca = cosf(q[4]), sa = sinf(q[4]), R = q[2] > q[3] ? q[2] : q[3];
    for (int y = (int)floorf(q[1] - R); y <= (int)ceilf(q[1] + R); y++) for (int x = (int)floorf(q[0] - R); x <= (int)ceilf(q[0] + R); x++) {
      float dx = x + .5f - q[0], dy = y + .5f - q[1], u = (dx * ca + dy * sa) / q[2], v = (-dx * sa + dy * ca) / q[3], d = u * u + v * v; if (d > 1) continue;
      int k = (dy * .85f + dx * .35f) / R > .28f || (d > .72f && dy + dx * .4f > 0); px(b, W, H, x, y, q[5 + 3 * k], q[6 + 3 * k], q[7 + 3 * k]);
    }
  }
}
// 보로노이: 점 n개(세계 좌표). 칸마다 가장 가까운 점 번호, 첫째·둘째 거리. 격자 cell로 빠르게
void voro(int W, int H, const float *X, const float *Y, int n, const float *P, float cell, int32_t *id, float *d1, float *d2) {
  float x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (int i = 0; i < n; i++) { float a = P[2 * i], c = P[2 * i + 1]; if (a < x0) x0 = a; if (a > x1) x1 = a; if (c < y0) y0 = c; if (c > y1) y1 = c; }
  int gw = (int)((x1 - x0) / cell) + 1, gh = (int)((y1 - y0) / cell) + 1; int *hd = malloc(sizeof(int) * gw * gh), *nx = malloc(sizeof(int) * n); for (int i = 0; i < gw * gh; i++) hd[i] = -1;
  for (int i = 0; i < n; i++) { int g = (int)((P[2 * i + 1] - y0) / cell) * gw + (int)((P[2 * i] - x0) / cell); nx[i] = hd[g]; hd[g] = i; }
  for (long k = 0; k < (long)W * H; k++) {
    float x = X[k], y = Y[k], a = 1e18, b = 1e18; int best = -1, gx = (int)floorf((x - x0) / cell), gy = (int)floorf((y - y0) / cell);
    for (int j = gy - 2; j <= gy + 2; j++) for (int i = gx - 2; i <= gx + 2; i++) { if (i < 0 || j < 0 || i >= gw || j >= gh) continue; for (int p = hd[j * gw + i]; p >= 0; p = nx[p]) { float dx = P[2 * p] - x, dy = P[2 * p + 1] - y, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; best = p; } else if (d < b) b = d; } }
    id[k] = best; d1[k] = sqrtf(a); d2[k] = sqrtf(b);
  }
  free(hd); free(nx);
}
