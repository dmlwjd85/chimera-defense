"""5 얼어붙은 호수: 하늘을 찌르는 눈 덮인 봉우리와 눈꽃 핀 전나무로 둘러싸인 넓은 얼음판. 눈이 다져진 길 셋이 얼음 위를 건너감"""
import os; from epic import *; from floor import lines, shift, OPEN; from vista import BAY
s = Epic('stage-5', 178, 55, sun=(-.55, .62, .22), sunc=(3.2, 2.9, 2.5), amb=(.50, .72, 1.05), tone=(.60, 1.16, 1.08), haze=(.52, .70, .95), cast=(.90, -.36, .46)); L, q = s.L, s.q; s.fab = dict(cool=(.18, .24, .72), warm=(1.0, .93, .80), a=.30, b=.12, sat=1.18); s.tint = (.42, .56, .84)
a, z = vista(seed=5, foc=760, hy=188, cam=60, y1=200, ss=3, L=(-.62, .42, .12), Lc=(3.8, 2.9, 2.2), Ac=(.26, .42, .78), Bc=(.24, .30, .44), pk=[(-3100, 10200, 1700, .92), (-900, 12200, 1700, .74), (1300, 9900, 1400, .88), (3300, 10800, 1900, 1.02), (5600, 9800, 1500, .8), (-5400, 9400, 1500, .8)], amp=2350, flat=.06, snow=300, snowd=420, fogd=21000, fogp=1.5, fogc=(.40, .58, .92), fogh=.35, foghd=120, sk0=(.040, .13, .46), sk1=(.13, .33, .74), sk2=(.78, .84, .92), skp=.42, sung=.9, m0=(.070, .085, .145), m1=(.21, .23, .32), m2=(.05, .08, .06), cld=1, ccov=-.15, cfr=.00030, c0=2300, c1=4700, cabs=.009, cz0=9000, cz1=42000, cst=150, cL=(3.4, 2.9, 2.5), cA=(.42, .60, .95), ext={0: -500, 1: -300, 2: 7.2, 17: .42, 18: 7, 10: 3000, 11: 6400, 12: 90}); s.back(a, z, brush=1)
DEEP = OPEN and os.environ.get('DEPTH', '1') == '1'      # 앞뒤 깊이(2026-12-28 그래픽 A급 ④, 한타 전장만): 먼 것은 옅은 하늘빛 안개로 물리고, 가운데는 밝고, 가장자리는 가라앉힘
if DEEP:
    h0 = z.shape[0]; far = (z < 9e5)[..., None]; hz = np.array((.70, .84, .98), np.float32); f = .74 * (1 - np.exp(-np.minimum(z, 9e4) / 15000)) + .48 * sm(Y[:h0], 124, 188) * (1 + .5 * fbm(91, 130, 9)[:h0])
    s.bg = np.where(far, s.bg * (1 - cl(f)[..., None] * .86) + hz * cl(f)[..., None] * .86, s.bg).astype(np.float32); s.L.a[:h0] = (np.clip(s.bg, 0, 1) * 255).astype(np.uint8)
# ---- 눈밭과 얼음판
SG = fine(['#6d9cc8', '#8fb8da', '#b4d2e8', '#d4e6f1', '#ecf5f9', '#ffffff'], 2); IC = fine(['#1d5a96', '#2a70ae', '#3b88c2', '#56a2d2', '#7cbfe0', '#abdcee', '#def5fa'], 2); PT = fine(['#9dbdd8', '#b9d2e4', '#d4e5ef', '#eaf3f7', '#ffffff'], 2)
for a in ((60, 212, 190, 46, .18), (905, 212, 210, 56, .20), (0, 470, 180, 110, .22), (960, 480, 190, 120, .24)): s.dark(*a)
s.base = v = .66 + .10 * s.pool + .12 * s.n1 + .10 * s.n2 + .05 * s.n3 - s.shade - .16 * sm(Y, 460, 540); L.put(s.gm, pick(v, SG)); s.trails((28, 15, 16), .9)
lake = s.gm & (np.hypot((X - 490) / 424, (Y - 334) / 134) + .10 * s.n1 + .06 * s.n2 + .02 * s.n4 < 1); ice = lake & ~s.pm; L.put(dil(lake, 5, 5) & s.gm & ~lake, pick(v - .22, SG))
i, ed, dx, dy = s.G.cells(3, 74, 44, warp=(16 * s.n2 + 5 * s.n3, 12 * s.n2 + 4 * s.n4)); hs = lambda a, k: np.mod(np.sin(a * 12.9898 + k) * 43758.5453, 1); sw = fbm(71, 90, 9); s2 = fbm(72, 34, 5)
iv = .34 + .22 * sw + .16 * s2 + .12 * (hs(i, 3) - .5) + .14 * s.pool + .07 * s.n3 - s.shade; L.put(ice, pick(iv, IC)); crk = ice & (s.arena < .5) & (ed < .9 + .4 * s.n3) & (hs(np.floor(s.G.U / 26) + 7 * np.floor(s.G.V / 26), 4) > .30); L.put(ice & np.roll(crk, 1, 0), pick(iv - .16, IC)); L.put(crk, IC[-2]); L.put(crk & (s.n3 > .2), IC[-1])
if OPEN:      # 한타 전장: 가운데 얼음 심장에서 뻗어 나간 금(가늘고 옅게) → 물이 아니라 단단한 얼음으로 읽힘
    r = np.random.default_rng(505)
    for k in range(13):
        t = k / 13 * 2 * np.pi + r.uniform(-.2, .2); x, y = 480 + 30 * np.cos(t), 306 + 10 * np.sin(t); far = r.uniform(120, 330)
        P = [(x, y)]
        while np.hypot(x - 480, (y - 306) * 2.2) < far: t += r.normal(0, .22); st = r.uniform(9, 26); x += st * np.cos(t); y += st * np.sin(t) * .42; P.append((x, y))
        for (x0, y0), (x1, y1) in zip(P, P[1:]):
            n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1; xs, ys = np.linspace(x0, x1, n).round().astype(int), np.linspace(y0, y1, n).round().astype(int); g = np.zeros_like(ice); ok = (xs > 0) & (xs < W - 1) & (ys > 0) & (ys < H - 2); g[ys[ok], xs[ok]] = 1
            f = max(0., 1 - np.hypot(x1 - 480, (y1 - 306) * 2.2) / far); L.put(shift(g, 0, 1) & ice, pick(iv - .14, IC)); L.put(g & ice, pick(iv + .16 + .22 * f, IC))
for _ in range(46):      # 얼음 속에 갇힌 물방울과 반짝이는 줄
    x, y = q.uniform(120, 880), q.uniform(214, 452); m = ice & (s.arena < .6) & (np.abs(Y - y + (X - x) * .06) < .8) & (np.abs(X - x) < q.uniform(8, 30)); L.put(m, pick(iv + .22, IC))
sh = lake & (dil(s.pm, 1, 5) & ~s.pm) & np.roll(s.pm, 3, 0); L.put(sh, pick(iv - .20, IC)); s.pv = pv = .60 + .13 * s.n2 + .12 * s.n3 + .10 * s.n4 + .10 * s.pool - s.shade - .22 * sm(.30 - s.e, 0, .30); L.put(s.pm, pick(pv, PT)); u = s.pm & ~np.roll(s.pm, -1, 0); L.put(u, pick(pv - .34, PT)); L.put(outline(s.pm) & s.gm & ~lake, pick(v - .24, SG))
for k in range(64):      # 눈길의 발자국
    P = lines(s.art)[k % len(lines(s.art))]; c = curve(P, 24); j = q.integers(2, len(c) - 3); x, y = c[j] + (0, q.uniform(-4, 4)); m = np.hypot((X - x) / (2.6 * s.G.k[int(y)]), (Y - y) / (1.3 * s.G.k[int(y)])) < 1; L.put(m & s.inside, pick(pv - .30, PT)); L.put(np.roll(m, 1, 0) & ~m & s.inside, pick(pv + .16, PT))
s.grit(420, s.inside, PT, pv, .2, .2)
s.wood = fine(['#241a1c', '#3e2c28', '#5e4436', '#806048', '#a58264', '#ccaa86'], 2); s.rope = ('#4a3c34', '#9a866a', '#dccaa4'); s.stone_ = fine(['#4a86b8', '#6aa6d0', '#92c6e2', '#bce0f0', '#e2f4fa', '#ffffff'], 2); s.peb_ = SG
WT = fine(['#163e6c', '#1a4a7c', '#20588c', '#28689a', '#347aaa'], 2)
def floe(s, m, v, i, ed, dx, dy, f):      # 검푸른 물 위에 뜬 얼음 조각 몇 장
    L.put(m, pick(v, WT)); k = m & (hs(i, 6) > .60) & (ed > 3.0 + 1.4 * s.n4) & (f > 3); L.put(shift(k, 0, 1) | shift(k, 0, 2), pick(.30 + .1 * s.n4, IC)); L.put(k, pick(.66 + .08 * s.n2 + .06 * s.n4 - .010 * dy, s.stone_)); L.put(k & ~shift(k, 0, 1), '#ffffff')
s.bridge = lambda j, x, a, b: s.plank(j, x, a, b, snow=SG); s.steps = lambda j, x, a, b: s.slabs(j, x, a, b, s.stone_, 10.5, 12.6, 4)
s.band((SG, fine(['#3a78ac', '#5a9cc8', '#84bedd', '#b4dcee'], 2), WT, '#a8dcf0'), glint='#4a90bc', plates=(46, 26, floe), line='#1a3a5e')
fr = s.gm & ~dil(s.pm, 2) & ~dil(lake, 3); s.strokes(2600, SG, fr, d=.07); s.block |= dil(lake, 3)
# ---- 물건들
F1 = [(.006, .028, .040), (.020, .078, .076), (.075, .190, .150), (.045, .034, .034), (.17, .12, .10)]; FB = [(.010, .040, .062), (.030, .095, .115), (.090, .210, .210), *F1[3:]]; BR = [(.05, .035, .045), (.12, .09, .11), (.30, .24, .26), (.045, .034, .040), (.19, .14, .15)]
for i in range(64): x = q.uniform(-6, W + 6); e = abs(x - 490) / 480; e > .06 and s.tree(x, 181 + 7 * e + q.uniform(0, 5), *fir(200 + i % 7, 112, 4, 11, 30, 34, size=(1.6, 2.8)), FB, (.15 + .30 * e) * q.uniform(.75, 1.25), (46, 130), fog=(.52 if DEEP else .22) * (1.2 - e), line=.55, snow=.50)
for x, y, k, sd in ((236, 204, .66, 1), (184, 212, .96, 2), (128, 222, 1.22, 3), (62, 230, 1.5, 4), (8, 240, 1.45, 5), (742, 204, .66, 6), (792, 211, .90, 7), (842, 221, 1.2, 8), (900, 230, 1.45, 9), (954, 240, 1.7, 10), (290, 197, .46, 11), (694, 197, .46, 12)): s.tree(x, y, *fir(sd, 120, 4.4, 15, 34, 90), F1, k, (50, 142), snow=.58)
for x, y, k, sd in ((206, 236, .60, 1), (738, 218, .50, 2), (90, 440, .85, 3), (916, 444, .85, 4)): S, Lf = dead3(sd, 40, 5); s.tree(x, y, S, Lf, BR, k, (70, 110), snow=.5)
ST = [mt(0, (.080, .095, .125), (.27, .30, .36), snow=1.)]; s.rocks(((262, 226, 34, 22), (290, 232, 17, 11), (352, 210, 26, 16), (560, 208, 22, 13), (602, 213, 15, 10), (694, 226, 29, 18), (778, 244, 34, 21), (120, 396, 28, 18), (150, 424, 19, 12), (848, 430, 36, 23), (878, 436, 19, 12), (22, 464, 74, 52), (80, 472, 36, 24), (946, 468, 68, 50), (890, 476, 36, 24), (300, 482, 34, 19), (660, 488, 38, 21)), ST)
IK = [mt(3, (.035, .16, .42), (.34, .74, 1.05), (.008, .04, .09), sp=.9), mt(0, (.36, .46, .62), (.80, .90, 1.0), snow=1.)]; s.gem3(((330, 294, .52), (666, 302, .56), (206, 416, .85), (520, 402, .48), (772, 446, .95), (244, 468, .85), (410, 210, .5), (730, 236, .62), (902, 412, .85), (60, 420, .95)), IK)
def snowfall(x):
    for _ in range(330): a_, b, r = q.integers(1, W - 2), q.integers(0, H - 2), q.random(); x[b:b + (2 if r > .72 else 1), a_:a_ + (2 if r > .72 else 1)] = (1, 1, 1) if r < .72 or r > .9 else (.89, .94, .97)
    return x
def deep(x):
    """가운데 얼음판은 환하게, 네 귀퉁이로 갈수록 푸르게 가라앉음. 경계는 규칙적인 점묘로 끊어 번지지 않게"""
    d = np.hypot((X - 480) / 600, (Y - 292) / np.where(Y < 292, 400, 300)) + .05 * fbm(93, 60, 24); b = np.tile(BAY, (H // 4 + 1, W // 4 + 1))[:H, :W]; k = np.floor(cl(sm(d, .60, 1.22)) * 9 + b + .5) / 9 * .60
    g = np.floor(cl(np.exp(-((X - 480) / 250) ** 2 - ((Y - 318) / 78) ** 2)) * 6 + b + .5) / 6 * .10; x = x * (1 + g[..., None]); return x * (1 - k[..., None]) + x * np.array((.26, .40, .74), np.float32) * k[..., None]
s.gates(344, 366); s.finish(88, .3, (lambda x: snowfall(deep(x))) if DEEP else snowfall)
if __name__ == '__main__': s.save()
