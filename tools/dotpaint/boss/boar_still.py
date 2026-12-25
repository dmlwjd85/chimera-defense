"""우람멧돼지 새 도트(잘게, 2026-12-25 "보스 일러스트 디테일 살려서") — 도감 카드 원화에서 떼어 낸 그림(art-src/dotpaint/boss_boar/cut.webp: 이름판에 가린 발까지 이은 것)을 그대로 칸으로 옮김.
좌표 = 카드 px. 판의 0칸 = 카드 (41,41), 큰 칸 하나 = 2.941px — 예전 부위 경계·동작(tools/dotpaint/boar)이 그대로 맞음"""
from kit import *
PAL = ['#291a1f', '#160d14', '#3b2832', '#533c47', '#735660', '#a07d74', '#4e2f63', '#a56cf5', '#383a1d', '#626535', '#9a9c4e', '#c0a074', '#f4e6be', '#a9666b', '#6b1424', '#f0242f', '#7a4550', '#d29a94', '#ff9a6a', '#22241a', '#34243f']
O, DK, F1, F2, F3, F4, PD, PL, V1, V2, V3, I1, I2, SN, RD, RE, S0, S2, HOT, V0, P0 = range(21); CELL = 2.9411765
class Cut(Art):
    def __init__(s, src, K=4): im = np.asarray(Image.open(os.path.join(ROOT, src)).convert('RGBA')); s.K = K; s.v = 1; s.mir = False; s.C = im[..., :3].astype(np.float32); s.alpha = im[..., 3] > 127; s.H, s.W = s.C.shape[:2]; s.w = s.W // K; s.h = s.H // K
a = Cut('art-src/dotpaint/boss_boar/cut.webp'); g = Grid(a, a.alpha, CELL, PAL); g.x0 = g.y0 = 41. * a.K; g.w, g.h = int(np.ceil(137 * Z)), int(np.ceil(139 * Z))
gx = g.x0 + (np.arange(g.w * g.SS) + .5) * g.st / g.SS; gy = g.y0 + (np.arange(g.h * g.SS) + .5) * g.st / g.SS; g.MX, g.MY = np.meshgrid(gx.astype(np.float32), gy.astype(np.float32)); g.k = np.full((g.h, g.w), -1); g.own = np.full((g.h, g.w), -1); g.X, g.Y = np.meshgrid((np.arange(g.w) + .5) / Z, (np.arange(g.h) + .5) / Z)
el = lambda x, y, rx, ry, r=0: [(x + rx * np.cos(t) * np.cos(r) - ry * np.sin(t) * np.sin(r), y + rx * np.cos(t) * np.sin(r) + ry * np.sin(t) * np.cos(r)) for t in np.linspace(0, 2 * np.pi, 28, endpoint=False)]
al = a.alpha; snout = a.poly(el(373, 266, 28.5, 22.5, -.12)) & al; cape = a.poly([(36, 338), (36, 308), (60, 290), (80, 278), (96, 250), (120, 215), (150, 196), (190, 186), (204, 200), (184, 232), (160, 262), (148, 290), (130, 302), (112, 314), (98, 332), (82, 364), (60, 352)]) & al; face = a.poly([(255, 160), (300, 150), (400, 170), (440, 210), (438, 270), (412, 300), (400, 320), (340, 330), (300, 310), (268, 280), (250, 230)]) & al
ALL = lambda r, g_, b, L: L >= 0; vine = lambda r, g_, b, L: (b < g_ * .76) & (g_ > r * .80) & (L > 15); ivory = lambda r, g_, b, L: (r > b * 1.24) & (L > 74) & (r < 1.9 * g_); red = lambda r, g_, b, L: (r > 2.0 * g_ + 14) & (r > 62)
FUR = (ALL, [DK, O, F1, F2, F3, F4], [17, 25, 35, 49, 70]); VI = (vine, [V0, V1, V2, V3], [27, 43, 72])
FUR_, VINE_, FACE_, HOOF_, CAPE_ = range(5); tangle = a.poly([(84, 262), (92, 212), (92, 176), (130, 160), (150, 120), (180, 80), (200, 74), (216, 96), (242, 116), (250, 160), (262, 200), (264, 250), (276, 290), (262, 330), (240, 262), (196, 214), (150, 196), (110, 226)]) & al; vine2 = (lambda r, g_, b, L: (b < g_ * .90 + 1) & (g_ > r * .76) & (L > 24), VI[1], VI[2])
g.paint(al, [VI, FUR], FUR_, sharp=1.35); g.paint(tangle, [vine2, FUR], FUR_, sharp=1.35); g.paint(cape, [VI, (ALL, [DK, O, P0, PD], [16, 24, 37])], CAPE_, sharp=1.35)
eyes = a.poly(el(318, 204, 21, 17)) | a.poly(el(376, 207, 16, 15)); mouth = a.poly([(312, 268), (330, 286), (345, 292), (384, 290), (382, 306), (345, 312), (322, 300)])
g.paint(face & al, [(ivory, [F4, I1, I2], [98, 146]), (red, [RD, RE, HOT, I2], [52, 96, 150]), VI, FUR], FACE_, sharp=1.35); g.paint(snout, [(ALL, [F1, S0, SN, S2], [50, 78, 112])], FACE_, sharp=1.2)
tusk = a.poly([(398, 236), (412, 250), (432, 218), (440, 236), (436, 262), (404, 276)]) & al; g.paint(tusk, [(ivory, [F4, I1, I2], [98, 146]), FUR], FACE_, sharp=1.2)
own_of = lambda f, m: g.cov(m & f(a.C[..., 0], a.C[..., 1], a.C[..., 2], a.C @ np.array([.35, .45, .2], np.float32))) > .5
g.own[(g.own == FUR_) & (own_of(vine, al) | own_of(vine2[0], tangle))] = VINE_; g.own[(g.own == CAPE_) & own_of(vine, al)] = VINE_; g.own[(g.own == FACE_) & ~own_of(ivory, al) & ~own_of(red, al) & ~(g.cov(snout) > .5)] = FUR_
g.tidy(1, keep=(I2, HOT))
# ---- 발목 털과 발굽(원화에선 구름과 이름판에 가림): 털 결은 그림에서 이어지고 발굽만 새로
def hoof(x0, x1, yt, yb, cl, far=0):
    c1, c2, c3, c4 = ((F2, F1, O, O) if far else (F4, F3, F2, F1)); w = x1 - x0; base = [(x0 - w * .02, yt - 2), (x1 + w * .02, yt - 2), (x1 + w * .13, yb - 4), (x1 + w * .1, yb), (x0 - w * .03, yb), (x0 - w * .09, yb - 3)]; k = g.stamp(base, DK, None, .5, False); g.own[k] = HOOF_
    for T, xa, xb in (([(x0 + w * .03, yt), (cl - 1, yt + 1), (cl - w * .03, yt + (yb - yt) * .45), (cl - w * .09, yb - 1), (cl - w * .14, yb), (x0 - w * .03, yb), (x0 - w * .09, yb - 3)], x0 - w * .06, cl - w * .1), ([(cl + 1, yt + 1), (x1 - w * .02, yt), (x1 + w * .13, yb - 4), (x1 + w * .1, yb), (cl + w * .09, yb), (cl + w * .04, yt + (yb - yt) * .5)], cl + w * .05, x1 + w * .1)):
        m = g.stamp(T, c3, None, .5, False); p = g.at([(xa, yt), (xb, yb)]); u = (g.X - p[0][0]) / (p[1][0] - p[0][0]); v = (g.Y - p[0][1]) / (p[1][1] - p[0][1]); r_, c_ = g.rich([c4, c3, c2, c1], [.18, .45, .72]); t = 1.05 - abs(u - .3) * 1.1 - v * .55 + .10 * np.sin(v * 16); g.k[m] = np.array(r_)[np.digitize(t, c_)][m]
        e = m & ~np.roll(m, int(round(Z)), 0); g.k[e] = O
IN0 = g.k >= 0
def cuff(x0, x1, y, n, h, tone):
    """발목에 늘어진 털 뭉치: 폭과 길이가 제멋대로"""
    r = np.random.default_rng(int(x0)); xs = np.linspace(x0, x1, n + 1); 
    for lay in (0, 1):
        for i in range(n + lay):
            xa = xs[min(i, n - 1)] + (lay * -.5 + r.uniform(-.25, .25)) * (x1 - x0) / n; w = (x1 - x0) / n * r.uniform(.9, 1.5); hh = h * r.uniform(.45, 1.15) * (1 if lay else 1.25); tip = xa + w * (.2 + .6 * (xa - x0) / (x1 - x0)) + r.uniform(-1, 1)
            m = g.stamp([(xa, y - 9), (xa + w, y - 9), (xa + w * .92, y - 1 + hh * .2), (tip, y + hh), (xa + w * .06, y - 1 + hh * .1)], tone[lay], None, .5, False); up_ = m & ~IN0 & (g.Y < g.at([(0, y + 1)])[0][1]); g.k[up_] = -1; m &= g.k >= 0; e = binary_dilation(m) & ~m & (g.k >= 0) & (g.Y > g.at([(0, y + 1)])[0][1]); g.k[e] = DK
            v = streak(g, int(xa) + lay, 3.2, None, .7); lo, hi = tone[lay], tone[min(2, lay + 1)]; g.k[m & (v > .28)] = g.mid(lo, hi); g.k[m & (v < -.45)] = g.mid(tone[0], lo) if lay else tone[0]
for a_, b_ in (((247, 284, 408, 427, 268, 1), (245, 286, 406, 5, 7, (O, F1, F1))), ((343, 410, 410, 433, 384), (341, 413, 408, 7, 11, (O, F1, F2))), ((81, 129, 408, 431, 109), (79, 131, 406, 6, 11, (O, F1, F2))), ((194, 254, 418, 443, 230), (191, 256, 415, 7, 12, (F1, F2, F3)))): hoof(*a_); cuff(*b_)
# ---- 눈: 이글거리는 붉은 빛
L_ = g.k >= 0
for (x, y), r in (((319, 203), 10), ((376.5, 207.5), 7.6)): g.disc(x, y, r * .62, HOT, None, None, .4); g.disc(x - .4, y - .6, r * .36, I2, None, None, .35)
lb, n = label(g.k >= 0, np.ones((3, 3))); c = np.bincount(lb.ravel()); c[0] = 0; g.k[c[lb] < c.max()] = -1; edge = g.outline(O); g.own[g.k < 0] = -1
if __name__ == '__main__': im = g.image(); print(g.w, g.h, im.getbbox(), len(PAL)); view(im, 4).save('/tmp/bs/st0.png'); view(im, 3).save('/tmp/bs/st0s.png'); im.save(f'{ROOT}/art-src/dotpaint/boss_boar/boar_t0.png')
