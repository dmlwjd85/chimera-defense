"""5 얼어붙은 호수: 눈 덮인 봉우리와 전나무로 둘러싸인 넓은 얼음판. 눈이 다져진 길 셋이 얼음 위를 건너감"""
from scene import *
s = Scene('stage-5', 178, 55); L, q = s.L, s.q
L.put(Y < s.far + 24, pick(Y / 210 + .06 * fbm(2, 240, 26) + .03 * fbm(3, 50, 9), fine(['#6fa8d8', '#8abce2', '#a8d0ec', '#c6e2f2', '#e2f0f4', '#f8f4e8'], 3)))
for c in ((130, 60, 1.1, 5, 1.9), (420, 40, .8, 6, 2.0), (700, 56, 1.0, 7, 2.0), (900, 34, 1.0, 8, 1.8)): cloud(L, *c[:4], fine(['#a9cbe4', '#c2dcec', '#d9eaf2', '#eef6f8'], 2), 1, c[4])
MT = fine(['#3f6c9c', '#5484b2', '#6f9dc6', '#90b8d8'], 2); SN = fine(['#7fa8d0', '#a8c8e4', '#d0e4f2', '#f4fafc', '#ffffff'], 2)
for x, y, w, h, sd in ((60, 104, 1.0, 84, 1), (170, 116, 1.0, 74, 2), (300, 98, 1.0, 90, 3), (410, 124, 1.0, 66, 4), (520, 112, .95, 76, 5), (640, 78, .95, 110, 6), (800, 34, .85, 150, 7), (910, 74, .9, 112, 8), (724, 90, .9, 96, 9)): peak(L, x, y, w, h, MT, sd, SN)
PB = fine(['#5a86ac', '#6f9abd', '#88b0cc', '#a6c8dc'], 2); PM = fine(['#2c5470', '#3a6a82', '#518496', '#74a2ae'], 2); PF = fine(['#12302e', '#1c463c', '#2b6048', '#418056', '#66a26c'], 2); SW = fine(['#7faad0', '#a9cbe4', '#d2e6f2', '#f6fbfc', '#ffffff'], 2)
for j, (y, n, k0, R) in enumerate(((170, 64, .22, PB), (178, 48, .34, PB), (186, 30, .48, PM))):
    o = Layer()
    for i, x in enumerate(np.linspace(-6, W + 6, n)): e = np.abs(x - 480) / 480; pine(o, x + q.uniform(-7, 7), y + q.uniform(-3, 3) - 8 * e * (j < 2), k0 * q.uniform(.7, 1.3) * (.75 + .6 * e), R, 100 * j + i, SW if j else fine(['#a6c8dc', '#c8deea', '#e4f0f4'], 2), tiers=6)
    L.over(o, mix(R[0], '#1c3a5c', .4))
# ---- 눈밭과 얼음판
SG = fine(['#6d9cc8', '#8fb8da', '#b4d2e8', '#d4e6f1', '#ecf5f9', '#ffffff'], 2); IC = fine(['#1d5a96', '#2a70ae', '#3b88c2', '#56a2d2', '#7cbfe0', '#abdcee', '#def5fa'], 2); PT = fine(['#9dbdd8', '#b9d2e4', '#d4e5ef', '#eaf3f7', '#ffffff'], 2)
for a in ((60, 212, 190, 46, .18), (905, 212, 210, 56, .20), (0, 470, 180, 110, .22), (960, 480, 190, 120, .24)): s.dark(*a)
s.base = v = .66 + .10 * s.pool + .12 * s.n1 + .10 * s.n2 + .05 * s.n3 - s.shade - .16 * sm(Y, 460, 540); L.put(s.gm, pick(v, SG)); s.trails((28, 15, 16), .9)
lake = s.gm & (np.hypot((X - 490) / 424, (Y - 334) / 134) + .10 * s.n1 + .06 * s.n2 + .02 * s.n4 < 1); ice = lake & ~s.pm; L.put(dil(lake, 5, 5) & s.gm & ~lake, pick(v - .22, SG))
i, ed, dx, dy = s.G.cells(3, 74, 44, warp=(16 * s.n2 + 5 * s.n3, 12 * s.n2 + 4 * s.n4)); hs = lambda a, k: np.mod(np.sin(a * 12.9898 + k) * 43758.5453, 1); sw = fbm(71, 90, 9); s2 = fbm(72, 34, 5)
iv = .34 + .22 * sw + .16 * s2 + .12 * (hs(i, 3) - .5) + .14 * s.pool + .07 * s.n3 - s.shade; L.put(ice, pick(iv, IC)); crk = ice & (ed < .9 + .4 * s.n3) & (hs(np.floor(s.G.U / 26) + 7 * np.floor(s.G.V / 26), 4) > .30); L.put(ice & np.roll(crk, 1, 0), pick(iv - .16, IC)); L.put(crk, IC[-2]); L.put(crk & (s.n3 > .2), IC[-1])
for _ in range(46):      # 얼음 속에 갇힌 물방울과 반짝이는 줄
    x, y = q.uniform(120, 880), q.uniform(214, 452); m = ice & (np.abs(Y - y + (X - x) * .06) < .8) & (np.abs(X - x) < q.uniform(8, 30)); L.put(m, pick(iv + .22, IC))
sh = lake & (dil(s.pm, 1, 5) & ~s.pm) & np.roll(s.pm, 3, 0); L.put(sh, pick(iv - .20, IC)); s.pv = pv = .60 + .13 * s.n2 + .12 * s.n3 + .10 * s.n4 + .10 * s.pool - s.shade - .22 * sm(.30 - s.e, 0, .30); L.put(s.pm, pick(pv, PT)); u = s.pm & ~np.roll(s.pm, -1, 0); L.put(u, pick(pv - .34, PT)); L.put(outline(s.pm) & s.gm & ~lake, pick(v - .24, SG))
for k in range(170):      # 눈길의 발자국
    P = (PATH, UP, DN)[k % 3]; c = curve(P, 24); j = q.integers(2, len(c) - 3); x, y = c[j] + (0, q.uniform(-4, 4)); m = np.hypot((X - x) / (2.6 * s.G.k[int(y)]), (Y - y) / (1.3 * s.G.k[int(y)])) < 1; L.put(m & s.inside, pick(pv - .30, PT)); L.put(np.roll(m, 1, 0) & ~m & s.inside, pick(pv + .16, PT))
s.grit(420, s.inside, PT, pv, .2, .2); fr = s.gm & ~dil(s.pm, 2) & ~dil(lake, 3); s.strokes(2600, SG, fr, d=.07); s.block |= dil(lake, 3)
# ---- 물건들
for x, y, k, sd in ((120, 220, 1.0, 1), (172, 212, .78, 2), (222, 204, .60, 3), (40, 228, 1.25, 4), (800, 208, .74, 5), (846, 220, 1.0, 6), (904, 228, 1.2, 7), (950, 238, 1.4, 8), (758, 202, .56, 9), (6, 240, 1.3, 10), (286, 198, .46, 11), (690, 198, .46, 12)): s.obj(y, lambda o, x=x, y=y, k=k, sd=sd: pine(o, x, y, k, PF, sd, SW, tiers=10), '#16304a')
s.gates(344, 366); RK = fine(['#26344a', '#3a4c66', '#566c88', '#7890aa', '#a2b8cc', '#cfdfea'], 2)
def snowrock(x, y, w, h, sd):
    def f(): L.put(s.gm & (np.hypot((X - x - w * .18) / (w * .66), (Y - y + .5) / (h * .34)) < 1), pick(s.base - .26, SG)); m = stone(L, x, y, w, h, RK, sd, '#1a2638'); c = m & (Y < y - h * .56 + 1.6 * np.sin(X * .7 + sd) + 2 * fbm(sd, 9)); L.put(c, '#ffffff'); L.put(c & (X > x + w * .16), '#cfe2f0')
    s.add(y, f)
for a in ((262, 222, 30, 20, 1), (288, 228, 16, 10, 2), (352, 206, 24, 15, 3), (560, 204, 20, 12, 4), (600, 210, 14, 9, 5), (694, 222, 26, 16, 6), (776, 238, 30, 19, 7), (120, 392, 26, 16, 11), (150, 420, 18, 11, 12), (846, 424, 32, 20, 14), (874, 430, 18, 11, 15), (22, 452, 66, 44, 18), (74, 464, 34, 22, 19), (944, 458, 60, 44, 20), (892, 468, 34, 22, 21), (300, 476, 30, 16, 22), (660, 482, 34, 18, 23)): snowrock(*a)
IK = ['#1b3f74', '#2f74b4', '#4f9ed2', '#84c8e8', '#c4ecf8', '#ffffff']
for x, y, k, sd in ((330, 292, .5, 1), (666, 300, .55, 2), (206, 412, .8, 3), (520, 398, .45, 4), (770, 440, .9, 5), (244, 462, .8, 6), (410, 208, .5, 7), (730, 232, .6, 8), (900, 408, .8, 9), (60, 414, .9, 10)): s.add(y, lambda x=x, y=y, k=k, sd=sd: crystal(L, x, y, k, IK, sd, 5, .8))
def bareshrub(o, x, y, k, sd): dead(o, x, y, k, ['#2a2430', '#44384a', '#6a5a68', '#94848e'], sd, 3, .7)
for x, y, k, sd in ((196, 232, .36, 1), (738, 214, .30, 2), (90, 440, .5, 3), (916, 440, .5, 4)): s.obj(y, lambda o, x=x, y=y, k=k, sd=sd: bareshrub(o, x, y, k, sd), '#1c2434')
s.draw()
for _ in range(330): x, y = q.integers(1, W - 2), q.integers(0, H - 2); r = q.random(); L.a[y, x] = hx('#ffffff'); r > .72 and L.a.__setitem__((slice(y, y + 2), slice(x, x + 2)), hx('#ffffff' if r > .9 else '#e2eff8'))      # 눈송이
if __name__ == '__main__': s.save()
