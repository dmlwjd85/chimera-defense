"""10 마계의 문턱: 핏빛 하늘 아래 허공에 뜬 돌바닥. 부러진 기둥과 바위섬이 떠다니고, 보랏빛 룬이 새겨진 길 셋이 차원문으로 이어짐"""
from scene import *
s = Scene('stage-10', 178, 110, (0, 0)); L, q = s.L, s.q; G = s.G
SK = fine(['#1c0818', '#35091f', '#560f28', '#7d1a2e', '#a82a36', '#cf4a40', '#ee7e56'], 3); n = fbm(2, 240, 26); m2 = fbm(3, 70, 9); L.put(Y < s.far + 24, pick(.04 + .84 * (Y / 176) ** 1.5 + .16 * n + .07 * m2, SK))
CL = fine(['#2a0a20', '#4a1028', '#701a32', '#9a2c3c', '#c4483e'], 2); w = fbm(4, 260, 18) + .55 * fbm(5, 80, 8); L.put((Y < 140) & (w > .16 + .30 * np.abs(Y - 60) / 80), pick(.15 + .55 * (w - .1) + Y / 330, CL))
s.glow(500, 172, 210, '#ff7a4a', .30, 6, .34)
MT = [fine(['#5a1c34', '#74263c', '#923644', '#b24c4c'], 2), fine(['#33122c', '#481a36', '#642642', '#84364c'], 2)]
for x, y, w_, h, sd, c in ((250, 132, .8, 60, 1, 0), (330, 142, .9, 50, 2, 0), (560, 138, .9, 50, 3, 0), (660, 126, .8, 64, 4, 0), (760, 108, .7, 84, 5, 0), (200, 112, .6, 80, 6, 1), (868, 76, .6, 120, 7, 1), (930, 98, .7, 100, 8, 1), (420, 150, 1.0, 40, 9, 1), (500, 156, 1.0, 34, 10, 1)): peak(L, x, y, w_, h, MT[c], sd)
s.haze(.50 * sm(Y, 140, 180) * (.75 + .5 * fbm(8, 120, 9)), '#a8465a', 6)
RK = fine(['#1a0e20', '#2c1a32', '#432a46', '#5f3f5c', '#815a74', '#a87f92'], 2); SG = fine(['#2a1c3a', '#3e2c52', '#584270', '#775e92', '#9c82b4', '#c4aed4'], 2)
def isle(o, x, y, w, h, sd):
    """떠 있는 바위섬: 윗면은 평평하고 밑으로 뾰족하게 부서짐"""
    z = np.random.default_rng(sd); a = np.linspace(-1, 1, 9); top = [(x + v * w / 2, y - 3 * np.cos(v * 1.4) + z.uniform(-1, 1)) for v in a]; bot = [(x + v * w / 2 * .86 + z.uniform(-2, 2), y + 3 + h * (1 - abs(v) ** 1.3) * z.uniform(.65, 1.1)) for v in a[::-1]]; m = o.poly(top + bot, '#000000'); f = fbm(sd, 13, 26) * .5 + fbm(sd + 1, 6) * .3; o.put(m, pick(.52 - .20 * (X - x) / (w / 2) - .30 * (Y - y) / h + .30 * f, RK)); o.put(m & (Y < y + 1 + 1.5 * f), pick(.80 + .2 * f, RK))
def pillar(o, x, y, w, h, tilt, sd):
    """부러진 채 떠 있는 돌기둥"""
    c, n_ = np.cos(tilt), np.sin(tilt); U = (X + .5 - x) * c + (Y + .5 - y) * n_; V = -(X + .5 - x) * n_ + (Y + .5 - y) * c; f = fbm(sd, 9); tp = -h / 2 + 4 * np.sin(U * .7 + sd) * (w / 16) + 3 * f; bt = h / 2 + 5 * np.sin(U * .6 + sd * 2) * (w / 16) + 4 * f; m = (np.abs(U) < w / 2) & (V > tp) & (V < bt); o.put(m, pick(.48 - .34 * U / (w / 2) + .16 * np.cos(U * 2 * np.pi / (w / 4.2)) + .16 * f + .10 * fbm(sd + 1, 4), SG))
    for v0 in (-h * .44, h * .36): b = (np.abs(U) < w * .62) & (np.abs(V - v0) < w * .16) & (V > tp - 2) & (V < bt + 2); o.put(b, pick(.62 - .30 * U / (w / 2) - 1.6 * (V - v0) / w * .3, SG)); o.put(b & (V > v0 + w * .09), SG[2])
for x, y, w_, h, sd in ((330, 158, 70, 22, 1), (704, 154, 90, 26, 2), (520, 166, 44, 13, 3), (440, 144, 24, 9, 4), (592, 140, 30, 11, 5), (640, 172, 34, 11, 6), (398, 170, 28, 9, 7), (246, 170, 60, 18, 8)): s.over(lambda o: isle(o, x, y, w_, h, sd), '#180a1c')
for x, y, w_, h, t, sd in ((290, 92, 21, 76, -.20, 11), (420, 122, 12, 40, .12, 12), (672, 100, 17, 60, .22, 13), (560, 118, 9, 30, -.16, 14), (742, 132, 11, 34, .10, 15), (480, 100, 7, 22, .34, 16)): s.over(lambda o: pillar(o, x, y, w_, h, t, sd), '#180c22')
for i in range(26): x, y, k = q.uniform(210, 780), q.uniform(70, 172), q.uniform(3, 9); stone(L, x, y, k * 1.5, k, RK, 60 + i, '#180a1c')
# ---- 돌바닥: 원근대로 놓인 큰 판, 밖은 허공
TL = fine(['#1e1430', '#2e2046', '#42305e', '#5a4478', '#755c94', '#947ab0', '#b8a0cc'], 2); RN = fine(['#5a1c9a', '#8a34d8', '#b862f8', '#e2a4ff', '#fdf0ff'], 2); gm = s.gm; U, V = G.U, G.V
sv, su = 34, 62; r_ = np.floor((V + 4 * s.n1) / sv); off = np.mod(r_, 2) * su / 2; c_ = np.floor((U + off) / su); hs = lambda a, b, k: np.mod(np.sin(a * 12.9898 + b * 78.233 + k) * 43758.5453, 1); fu, fv = np.mod(U + off, su), np.mod(V + 4 * s.n1, sv); eu, ev = np.minimum(fu, su - fu), np.minimum(fv, sv - fv); ed = np.minimum(eu, ev * 1.1)
for a in ((60, 212, 190, 46, .20), (905, 212, 210, 56, .22), (0, 470, 180, 110, .18), (960, 480, 190, 120, .18)): s.dark(*a)
s.base = v = .40 + .26 * s.pool ** .8 + .13 * (hs(r_, c_, 1) - .5) + .10 * s.n1 + .10 * s.n2 + .08 * s.n3 + .05 * s.n4 - s.shade - .12 * sm(Y, 452, 540); L.put(gm, pick(v, TL)); bev = gm & (ed < 3.2); L.put(bev & ((fv < 3.2) | (fu < 3.2)), pick(v + .14, TL)); L.put(bev & ((sv - fv < 3) | (su - fu < 3)), pick(v - .14, TL)); L.put(gm & (ed < 1.1 + .5 * s.n3), '#150d24')
i, e2, dx, dy = G.cells(3, 58, 40, warp=(9 * s.n2 + 4 * s.n3, 7 * s.n2 + 4 * s.n4)); ck = gm & (e2 < .8) & (hs(np.floor(U / 40), np.floor(V / 30), 4) > .52); L.put(np.roll(ck, 1, 0) & gm, pick(v + .12, TL)); L.put(ck, '#1a1030')
gone = gm & (hs(r_, c_, 9) > .945) & (s.edge > .55) & (ed > 1.2); L.put(gone, pick(.10 + .16 * fv / sv + .05 * s.n4, TL)); L.put(gone & (fv < 5), '#0e0818'); L.put(gone & (fv > sv - 5), pick(v + .10, TL))
# ---- 룬을 새긴 길 셋
s.trails((27, 15, 16), .35); pv = .56 + .12 * s.n2 + .10 * s.n3 + .06 * s.n4 + .14 * s.pool - s.shade; s.pv = pv; L.put(s.pm, pick(pv, fine(['#3a2a52', '#523e6e', '#6e588c', '#8d76aa', '#b09ac8', '#d6c6e6'], 2))); j, e3, d3, d4 = G.cells(9, 21, 13, warp=(3 * s.n3, 3 * s.n4)); L.put(s.pm & (e3 < .9), '#2c1e44'); L.put(s.pm & (e3 >= .9) & (e3 < 2.3) & (d4 < 0), pick(pv + .14, fine(['#3a2a52', '#523e6e', '#6e588c', '#8d76aa', '#b09ac8', '#d6c6e6'], 2)))
rim = outline(s.pm) & gm; L.put(dil(rim, 1, 3) & gm & ~s.pm, '#5a1c9a'); L.put(rim, '#b862f8'); L.put(rim & (np.sin(X * .21) > .55), '#fdf0ff'); L.put(dil(rim, 3, 5) & s.pm & ~rim & (s.n4 > -.3), pick(pv - .22, fine(['#3a2a52', '#523e6e', '#6e588c'], 2)))
RU = [([(0, 1), (0, -1)], [(-.8, -.9), (0, -.1), (.8, -.9)]), ([(-.8, 1), (.55, -.2), (0, -1), (-.55, -.2), (.8, 1)],), ([(-.8, 1), (-.8, -1), (.8, 1), (.8, -1), (-.8, 1)],), ([(-.5, 1), (-.5, -1), (.7, -.7)], [(-.5, -.1), (.6, .2)]), ([(0, 1), (0, -1)], [(-.8, -.2), (0, -1), (.8, -.2)]), ([(-.4, 1), (-.4, -1)], [(-.4, -.6), (.6, 0), (-.4, .6)]), ([(-.8, 0), (0, -.8), (.8, 0), (0, .8), (-.8, 0)], [(-.05, 0), (.05, 0)]), ([(-.8, -.2), (0, -1), (0, 1), (.8, .2)],), ([(-.7, -1), (-.7, 1)], [(.7, -1), (.7, 1)], [(-.7, -.4), (.7, .4)])]
def rune(u0, v0, k, sg, on=None, bright=1.):
    """땅에 새긴 빛나는 글자"""
    d = np.full((H, W), 1e9, np.float32); P_ = RU[sg % len(RU)]
    for a, b in [(a, b) for l in P_ for a, b in zip(l, l[1:])]: a, b = np.array(a) * k, np.array(b) * k; w_ = b - a; t = cl(((U - u0 - a[0]) * w_[0] + (V - v0 - a[1] * 1.0) * w_[1]) / (w_ @ w_ + 1e-6)); d = np.minimum(d, np.hypot(U - u0 - a[0] - t * w_[0], V - v0 - a[1] - t * w_[1]))
    m = gm if on is None else on; L.put(m & (d < 3.6), pick(.18 * bright + 0 * d, RN)); L.put(m & (d < 2.3), pick(.42 * bright + 0 * d, RN)); L.put(m & (d < 1.2), pick(.80 * bright + 0 * d, RN))
k = 0
for P_ in (UP, PATH, DN):
    c = curve(P_, 24)
    for t in np.linspace(.10, .92, 8 if P_ is PATH else 7): x, y = c[int(t * (len(c) - 1))]; iy, ix = int(y), int(x); rune(U[iy, ix], V[iy, ix], 7.0, k, s.pm); k += 3
for t in np.linspace(-1, 1, 11): iy = 474 + int(6 * abs(t)); rune(U[iy, int(480 + t * 420)], V[iy, 480], 11, k); k += 5
for t in np.linspace(-1, 1, 13): ix = int(480 + t * 330); rune(U[196, ix], V[196, ix], 8, k, None, .9); k += 5
s.grit(420, gm & ~s.pm, TL, v, .16, .2)
# ---- 판의 뒤쪽 끝: 깨진 가장자리
for x in np.arange(-10, W, 23): xx = x + q.uniform(-4, 4); w_ = q.uniform(17, 26); h = q.uniform(4, 9); s.add(s.far + 3, lambda xx=xx, w_=w_, h=h: s.over(lambda o: (o.put(o.poly([(xx, s.far + 4), (xx + 1, s.far - h), (xx + w_, s.far - h + 1), (xx + w_ + 1, s.far + 4)], '#000000'), pick(.62 + .2 * fbm(int(abs(xx)) + 5, 8), TL)), o.put(o.m & (Y < s.far - h + 2.4), pick(.86 + 0 * X, TL))), '#150d24'))
for a in ((262, 224, 34, 22, 1), (292, 230, 18, 11, 2), (352, 200, 24, 14, 3), (570, 200, 20, 12, 4), (704, 220, 30, 19, 6), (776, 240, 26, 16, 7), (352, 288, 13, 8, 9), (640, 292, 14, 8, 10), (118, 394, 26, 16, 11), (214, 412, 28, 17, 12), (742, 386, 14, 8, 13), (812, 430, 32, 20, 14), (842, 436, 18, 11, 15), (520, 392, 12, 7, 16), (24, 462, 66, 50, 18), (76, 472, 36, 24, 19), (944, 466, 62, 48, 20), (890, 476, 36, 24, 21)): s.rock(*a[:4], RK, a[4], '#150a1c', None, '#150d24')
CY = ['#2a1050', '#5a1c9a', '#8a34d8', '#b862f8', '#e2a4ff', '#fdf0ff']
for x, y, k_, sd in ((236, 222, .62, 1), (736, 226, .62, 2), (160, 404, .8, 3), (240, 462, .9, 4), (776, 458, .9, 5), (900, 418, .9, 6), (50, 414, .9, 7), (430, 198, .4, 8), (640, 200, .44, 9)): s.add(y, lambda x=x, y=y, k_=k_, sd=sd: (crystal(L, x, y, k_, CY, sd, 5), s.glow(x, y - 14 * k_, 26 * k_, '#a04aff', .35, 4)))
s.obj(214, lambda o: pillar(o, 196, 186, 22, 60, .06, 31), '#180c22'); s.obj(216, lambda o: pillar(o, 800, 190, 20, 56, -.10, 33), '#180c22'); s.obj(452, lambda o: pillar(o, 150, 446, 17, 62, 1.42, 35), '#180c22'); s.obj(456, lambda o: pillar(o, 866, 452, 16, 56, 1.72, 37), '#180c22'); s.gates(344, 370); s.draw()
for _ in range(90): x, y = int(q.uniform(120, 900)), int(q.uniform(60, 480)); c = '#ffb060' if q.random() < .5 else '#e2a4ff'; L.a[y:y + 2, x:x + 2] = hx(c)      # 불티와 마력 조각
if __name__ == '__main__': s.save()
