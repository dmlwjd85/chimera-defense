"""1 숲 어귀: 성문 앞에서 차원문까지 넓게 트인 풀밭. 뒤로 물러난 숲과 언덕, 가운데를 가로지르는 흙길, 위쪽 개울"""
from paint import *
FAR = 176; G = Ground(FAR); g = np.random.default_rng(11); L = Layer(key=False)
GR = fine(['#1c4438', '#24573c', '#2f6e3c', '#43873a', '#5f9e3a', '#7fb23f', '#a0c348', '#c0d257'], 2); DIRT = fine(['#5a4128', '#76552f', '#94703d', '#b18d4f', '#c9a765', '#dcc284'], 2)
BK = ['#33211f', '#4c3228', '#6a4632', '#8a6040', '#a97e53', '#c49b6b']
# ---- 하늘
v = Y / 200 + .05 * fbm(2, 220, 30); L.put(Y < FAR + 20, pick(v, fine(['#3f9fe0', '#5db4ea', '#86cdf2', '#b4e2f4', '#dff2ea', '#fbf3cf'], 3)))
def cloud(x, y, k, seed):
    q = np.random.default_rng(seed); o = Layer(); B = sorted([(x + a * 46 * k, y - q.uniform(0, 1) * 17 * k * (1 - a * a), q.uniform(8, 15) * k * (1.05 - .55 * abs(a))) for a in q.uniform(-1, 1, 16)], key=lambda b: b[1]); m = np.zeros((H, W), bool); d_ = np.full((H, W), -9.)
    for bx, by, r in B: e = np.hypot(X - bx, Y - by) / r; z = e < 1; m |= z; t = .62 - .42 * (Y - by) / r - .26 * (X - bx) / r; d_ = np.where(z, t, d_)
    m &= Y < y + 6 * k + 1.5 * np.sin(X * .3); o.put(m, pick(d_ - .012 * (Y - y) / k, ['#8fb6dc', '#b0cfea', '#cfe3f3', '#eaf3f8', '#ffffff', '#fffaf0'])); L.over(o)
for c in ((150, 92, 1.5, 3), (300, 128, .8, 4), (470, 104, .7, 9), (640, 118, .9, 6), (820, 84, 1.6, 7), (930, 60, 1.3, 8), (30, 60, 1.3, 5)): cloud(*c)
# ---- 언덕 둘
def hill(P, R, seed, trees):
    y0 = np.interp(np.arange(W), [p[0] for p in P], [p[1] for p in P]); y0 = np.convolve(np.pad(y0, 20, mode='edge'), np.ones(41) / 41, 'valid') + 1.5 * fbm(seed, 24)[0]; m = Y > y0[None]; n = fbm(seed + 1, 46, 14); v = .72 - (Y - y0[None]) / 90 + .24 * n + .16 * np.gradient(-y0)[None] * 3; L.put(m, pick(v, R)); q = np.random.default_rng(seed); xs = q.uniform(0, W, trees); t = q.uniform(0, 1, trees) ** 1.5 * 60; ys = np.interp(xs, np.arange(W), y0) + t; o = np.argsort(ys)
    L.leaves([[x, y, 2.6 + s * 1.4, 2.4 + s, 0, *lit(R, .55 + .25 * s), *lit(R, .16 + .1 * s)] for x, y, s in zip(xs[o], ys[o], q.uniform(0, 1, trees))])
hill([(0, 150), (180, 142), (330, 132), (430, 150), (560, 156), (960, 150)], fine(['#3f8f8c', '#5aa894', '#7abd98', '#9bd09c'], 2), 21, 260)
hill([(0, 168), (380, 166), (500, 150), (620, 124), (720, 132), (820, 152), (960, 150)], fine(['#3b8a58', '#58a356', '#7cbb58', '#a3d062'], 2), 25, 420)
# ---- 뒤쪽 숲: 먼 줄은 푸르스름, 가까운 줄은 초록
def row(y, n, r, R, seed, amp=5, trunk=None):
    q = np.random.default_rng(seed); o = Layer(); xs = np.linspace(-20, W + 20, n) + q.uniform(-.35, .35, n) * W / n
    if trunk: [limb(o, [(x, y + r * 1.5), (x + q.uniform(-3, 3), y + r * .4)], r * .26, r * .18, trunk, i) for i, x in enumerate(xs)]
    for i, x in enumerate(xs): s = r * q.uniform(.8, 1.3); yy = y + amp * np.sin(x * .013 + seed) + q.uniform(-3, 3); crown(o, [(x - s * .7, yy + s * .35, s * .72), (x + s * .7, yy + s * .35, s * .72), (x, yy + s * .1, s * .95), (x - s * .3, yy - s * .45, s * .66), (x + s * .35, yy - s * .4, s * .6)], R, seed + i, leaf=(1.6, 2.5), dens=.34)
    L.over(o, mix(R[0], '#122a30', .35))
row(150, 30, 13, fine(['#2f6f72', '#3f8a80', '#58a48c', '#7cbd96'], 2), 31)
row(160, 24, 16, fine(['#235a50', '#2f7556', '#46905a', '#6aae5e', '#92c766'], 2), 33, trunk=['#3a3a38', '#54503f', '#6f6748'])
# ---- 풀밭 바탕: 가운데는 볕, 가장자리는 그늘
PATH = [(60, 330), (150, 322), (260, 336), (380, 318), (500, 330), (620, 316), (730, 332), (850, 322), (930, 330)]; pd, pu = near_line(PATH)
lx, ly = (X - 480) / 470, (Y - 318) / 190; pool = 1 - cl(np.hypot(lx * .92, ly * 1.0)); n1, n2, n3 = G.tex(41, 150, 60), G.tex(42, 34, 20), G.tex(43, 12, 7)
shade = np.zeros((H, W), np.float32)
def shadow(x, y, rx, ry, a=.3): global shade; shade = np.maximum(shade, a * sm(1 - np.hypot((X - x) / rx, (Y - y) / ry) + .16 * n2, 0, .45))
for q in ((60, 214, 190, 52, .36), (905, 214, 200, 56, .36), (330, 186, 150, 22, .24), (640, 186, 170, 22, .24), (90, 350, 120, 30, .22), (880, 362, 120, 34, .26), (0, 470, 170, 110, .30), (960, 480, 180, 120, .30)): shadow(*q)
v = .40 + .40 * pool ** .8 + .13 * n1 + .09 * n2 + .05 * n3 - shade - .20 * sm(Y, 452, 540) + .07 * sm(FAR + 34 - Y, 0, 34)
gm = Y >= FAR + 3 * np.sin(X * .05) + 2.2 * np.sin(X * .19 + 1); L.put(gm, pick(v, GR)); base = v
# ---- 흙길: 가장자리가 들쭉날쭉, 바퀴 자국과 자갈
wp = (31 + 7 * np.sin(pu * 17) + 15 * n1 + 9 * n2) * G.S; pv = .52 + .17 * n2 + .13 * n3 + .15 * pool - shade * .9 + .10 * sm(1 - pd / (wp + 1), 0, .7) - .24 * (np.abs(pd - wp * .42) < 2.4 * G.S) * (n3 > -.25) - .10 * G.tex(44, 5, 3); pm = gm & (pd < wp); L.put(pm, pick(pv, DIRT)); rim = gm & (pd < wp + 2.2) & ~pm; L.put(rim, pick(v - .24, GR)); rim2 = pm & (pd > wp - 2.4) & (((X - 480) * .2 + (Y - 330)) < 1e9) & (Y < 330 + 18 * np.sin(pu * 9)); L.put(rim2, pick(pv - .22, DIRT))
for p_, r_ in (((205, 262), 30), ((700, 404), 36), ((420, 420), 26), ((560, 240), 24)): e = np.hypot((X - p_[0]) / (r_ * 1.9), (Y - p_[1]) / (r_ * .72)) + .55 * n2; z = gm & (e < .62) & (n3 > -.5); L.put(z, pick(pv - .02, DIRT)); L.put(outline(z) & gm, pick(v - .2, GR))      # 닳아서 흙이 드러난 자리
# ---- 개울: 위쪽을 비스듬히 흘러 나감
CR = [(560, 178), (600, 196), (668, 208), (742, 206), (800, 222), (862, 246), (960, 252)]; cd, cu = near_line(CR); cw = (9 + 5 * cu + 3.0 * n2) * 1.25; cm = gm & (cd < cw); L.put(gm & (cd < cw + 4.5), pick(.34 + .25 * n3 + .2 * pool, DIRT)); wv = .42 + .22 * np.sin(cu * 190 + n2 * 7 + Y * .55) * (np.abs(n3) < .7) + .22 * n1 + .16 * (1 - cd / (cw + .1)); L.put(cm, pick(wv, fine(['#1f5f86', '#2f86ac', '#4fb0cc', '#8ed8e0', '#e8fbf4'], 2))); L.put(outline(~cm) & cm & (np.sin(X * .4) > -.6), '#dff6ee')
# ---- 풀포기: 멀리서 가까이로 한 포기씩
def tufts(n, seed, dens, size=(4.0, 7.5), blades=(3, 6), bright=.0):
    q = np.random.default_rng(seed); xs, ys = q.uniform(0, W, n * 6), FAR + (H - FAR) * q.uniform(0, 1, n * 6); k = q.uniform(0, 1, n * 6) < dens[np.minimum(H - 1, ys.astype(int)), xs.astype(int)]; xs, ys = xs[k][:n], ys[k][:n]; o = np.argsort(ys); out = []
    for x, y in zip(xs[o], ys[o]):
        iy, ix = min(H - 1, int(y)), int(x); s = G.k[iy]; b = base[iy, ix] + bright; m = q.integers(*blades); h = q.uniform(*size) * s
        for j in range(m): a = (j - (m - 1) / 2) / max(1, m - 1) * 1.5 + q.uniform(-.2, .2); out.append([x + a * 2.2 * s, y, a * h * .62, -h * q.uniform(.7, 1.05), a * 1.4, 1.25 * s + .3, *lit(GR, b - .17), *lit(GR, b + .10 + q.uniform(0, .10))])
    L.blades(out)
free = gm & (pd > wp - 1) & (cd > cw + 3); edge = sm(np.hypot(lx * .9, ly * .95), .45, 1.15)
q = np.random.default_rng(5); N = 5200; xs, ys = q.uniform(0, W, N), FAR + 3 + (H - FAR) * q.uniform(0, 1, N); L.blades([[x, y, q.uniform(2, 7) * G.k[min(H - 1, int(y))], q.uniform(-.8, .8), 0, 1, *lit(GR, base[min(H - 1, int(y)), int(x)] + d), *lit(GR, base[min(H - 1, int(y)), int(x)] + d)] for x, y, d in zip(xs, ys, q.choice([-.085, .085], N)) if free[min(H - 1, int(y)), int(x)]])      # 짧은 붓결
tufts(2600, 6, free * (.10 + .75 * edge + .35 * (n1 > .25) + .5 * ((pd < wp + 7) & (pd > wp - 1))))
# ---- 물건들: 발밑 y 순서대로
TR = fine(['#1b4a34', '#27643a', '#3a8038', '#5a9c3a', '#86b944', '#b4d058'], 2); TD = fine(['#173f38', '#21563c', '#317040', '#4a8a42', '#70a648', '#9cc258'], 2); TO = fine(['#4a4a24', '#6a6a2a', '#8c8a34', '#b0aa42', '#d2c65a'], 2); RK = fine(['#3a3640', '#55505a', '#756e74', '#968d8c', '#b8ada2', '#d6cbb8'], 2)
items = []; add = lambda y, f: items.append((y, f)); FLOW = [('#ffffff', '#f6d24a'), ('#ffe27a', '#e08a2a'), ('#8fc4ff', '#f8f0a0'), ('#ffb3c8', '#ffe27a'), ('#ff9a4a', '#7a3a1a')]
def over(fn, line='#16302c'): o = Layer(); fn(o); L.over(o, line)
def flowers(x, y, n, seed, kind):
    q = np.random.default_rng(seed); c, e = FLOW[kind]; P = sorted([(x + q.normal(0, 13) * G.k[int(y)], y + q.normal(0, 5)) for _ in range(n)], key=lambda p: p[1])
    for a, b in P:
        if not (0 < a < W - 3 and FAR + 4 < b < H - 3): continue
        s = G.k[int(b)]; h = q.uniform(3, 6) * s; L.blades([[a, b, q.uniform(-1, 1), -h, 0, 1, *hx(GR[4]), *hx(GR[7])]]); i, j = int(a), int(b - h); r = 1 if s < .95 else 2
        for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)) + (((-1, -1), (1, 1)) if r == 2 else ()): 0 <= j + dy < H and 0 <= i + dx < W and L.a.__setitem__((j + dy, i + dx), hx(c if dy <= 0 else mix(c, '#4a6a8a', .28)))
        L.a[j, i] = hx(e)
cas, cm_, _ = landmark('forest-1', 'castle'); por, pm_, _ = landmark('forest-1', 'portal')
def stamp(o, m, x, y): z = Layer(); h, w = m.shape; X0, Y0 = max(0, x), max(0, y); z.a[Y0:min(H, y + h), X0:min(W, x + w)] = o[Y0 - y:min(H, y + h) - y, X0 - x:min(W, x + w) - x]; L.over(z)
add(214, lambda: over(lambda o: tree(o, 196, 212, .82, TD, BK, 7))); add(206, lambda: over(lambda o: tree(o, 300, 204, .58, TO, BK, 9))); add(230, lambda: over(lambda o: tree(o, 34, 232, 1.25, TR, BK, 3, spread=1.05)))
add(212, lambda: over(lambda o: tree(o, 742, 200, .66, TD, BK, 12))); add(226, lambda: over(lambda o: tree(o, 846, 222, 1.0, TR, BK, 14))); add(232, lambda: over(lambda o: tree(o, 946, 236, 1.2, TD, BK, 15))); add(196, lambda: over(lambda o: tree(o, 420, 192, .46, TR, BK, 19)))
for x, y, k, R, s, w in ((118, 216, 1.0, TR, 1, 1.5), (250, 208, .8, TD, 2, 1.6), (356, 198, .7, TR, 3, 1.5), (500, 190, .55, TD, 4, 1.7), (470, 194, .5, TO, 5, 1.4), (690, 196, .6, TR, 6, 1.6), (792, 210, .8, TD, 8, 1.4), (900, 226, 1.0, TR, 9, 1.5), (12, 300, 1.1, TD, 10, 1.3), (14, 420, 1.2, TR, 12, 1.4), (948, 420, 1.2, TR, 13, 1.4), (60, 462, 1.3, TD, 16, 1.5), (900, 470, 1.4, TD, 17, 1.5)): add(y, lambda x=x, y=y, k=k, R=R, s=s, w=w: over(lambda o: bush(o, x, y, k, R, s, w)))
add(344, lambda: stamp(cas, cm_, -4, 338 - 209)); add(352, lambda: stamp(por, pm_, W - 196, 358 - 208))
for x, y, w, h, s in ((262, 226, 22, 13, 1), (282, 230, 13, 8, 2), (540, 206, 18, 10, 3), (610, 214, 14, 9, 4), (660, 226, 20, 11, 5), (780, 238, 24, 14, 6), (806, 244, 14, 9, 7), (330, 286, 12, 7, 8), (640, 288, 14, 8, 9), (228, 398, 26, 15, 10), (252, 404, 14, 9, 11), (742, 382, 14, 8, 12), (806, 424, 28, 16, 13), (830, 430, 16, 9, 14), (520, 392, 12, 7, 15), (116, 384, 18, 10, 16), (360, 356, 10, 6, 17), (596, 352, 11, 7, 18)): add(y, lambda x=x, y=y, w=w, h=h, s=s: (L.put(gm & (np.hypot((X - x - w * .18) / (w * .66), (Y - y + .5) / (h * .34)) < 1), pick(base - .26, GR)), stone(L, x, y, w, h, RK, s, '#26262e', '#7d9a48')))
for i in range(64):
    q = np.random.default_rng(900 + i); x, y = q.uniform(10, W - 10), FAR + 14 + (H - FAR - 30) * q.uniform(0, 1)
    if free[int(y), int(x)] and (np.hypot((x - 480) / 330, (y - 325) / 80) > .8 or i % 5 == 0): add(y + 2, lambda x=x, y=y, i=i: flowers(x, y, 4 + i % 7, i, i % 5 if i % 5 < 4 else 0))
def stump(x, y, k):
    o = Layer(); limb(o, [(x, y + 1), (x + 1, y - 14 * k)], 25 * k, 20 * k, BK, 4); [limb(o, [(x + a * 8 * k, y - 3 * k), (x + a * 17 * k, y + 1 + abs(a))], 6 * k, 1.6, BK, 6) for a in (-1, 1, .3)]; e = np.hypot((X - x - 1) / (10 * k), (Y - y + 14 * k) / (4.2 * k)); o.put(e < 1, '#c49b6b'); o.put((e < .78), '#dcb98a'); o.put((np.abs(e - .5) < .09) | (e < .14), '#a97e53'); L.over(o, '#241815')
def log(x, y, w, k):
    o = Layer(); limb(o, [(x - w / 2, y - 6 * k), (x, y - 7 * k), (x + w / 2, y - 5 * k)], 14 * k, 12 * k, BK, 8); e = np.hypot((X - x - w / 2) / (4.4 * k), (Y - y + 5 * k) / (6.4 * k)); o.put(e < 1, '#c49b6b'); o.put(e < .7, '#dcb98a'); o.put(np.abs(e - .42) < .1, '#a97e53'); limb(o, [(x - w * .1, y - 10 * k), (x - w * .16, y - 20 * k)], 5 * k, 2.4, BK, 9); z = o.m & (Y < y - 8 * k) & (fbm(61, 9) > .1); o.put(z, '#6f9c3c'); L.over(o, '#241815')
add(268, lambda: stump(388, 268, .8)); add(414, lambda: log(618, 414, 62, 1.0))
def fern(x, y, k, seed, n=11):
    q = np.random.default_rng(seed); out = []
    for j in range(n):
        a = (j / (n - 1) - .5) * 2.3 + q.uniform(-.1, .1); ln = k * q.uniform(24, 34); c = curve([(x, y), (x + np.sin(a) * ln * .55, y - np.cos(a * .8) * ln * .62), (x + np.sin(a) * ln * 1.05, y - np.cos(a) * ln * .62)], 10); b = q.uniform(-.06, .06)
        for i in range(2, len(c)): t = i / len(c); d = c[min(i + 1, len(c) - 1)] - c[i - 1]; d = d / (np.hypot(*d) + 1e-6); s = 6.5 * k * (1 - t) ** .6 + 1; [out.append([*c[i], (d[0] * .5 + sg * -d[1]) * s, (d[1] * .5 + sg * d[0]) * s, 0, 1.4, *lit(GR, .12 + b), *lit(GR, .34 + .22 * t + b)]) for sg in (-1, 1)]
    L.blades(out)
for x, y, k, s in ((170, 452, 1.0, 1), (40, 505, 1.7, 2), (110, 520, 1.5, 3), (930, 510, 1.7, 4), (850, 525, 1.5, 5), (330, 520, 1.1, 6), (620, 525, 1.1, 7), (880, 300, .8, 8), (150, 246, .7, 9)): add(y, lambda x=x, y=y, k=k, s=s: fern(x, y, k, s))
done = FAR; rest = free & (edge > .0)
for y, f in sorted(items, key=lambda t: t[0]): f()
tufts(520, 77, free * (.05 + .9 * edge ** 1.4), size=(5, 9.5), blades=(4, 7), bright=.02)
# ---- 볕: 먼지처럼 떠다니는 빛 알갱이 몇 개
q = np.random.default_rng(8)
for _ in range(60): x, y = int(q.uniform(200, 760)), int(q.uniform(190, 430)); L.a[y, x] = np.minimum(255, L.a[y, x] * .55 + hx('#fff6b0') * .6)
if __name__ == '__main__': L.image().save('/tmp/bg/forest_1.png'); print('ok')
