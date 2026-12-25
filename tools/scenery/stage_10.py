"""10 마계의 문턱: 핏빛 소용돌이 하늘 한가운데 검은 성채가 뜬섬 위에 솟아 있고, 부러진 기둥과 바위섬이 둘레를 떠다님. 허공에 뜬 돌바닥에 보랏빛 룬 길 셋"""
from epic import *; from floor import lines
s = Epic('stage-10', 178, 110, sun=(.34, .60, .30), sunc=(2.1, 1.35, 1.45), amb=(.34, .22, .46), tone=(.72, 1.16, 1.12), haze=(.24, .045, .075), wob=(0, 0), cast=(-.35, -.34, .55)); L, q = s.L, s.q; G = s.G; s.fab = dict(cool=(.36, .06, .44), warm=(1.0, .78, .56), a=.36, b=.14, sat=1.16); s.tint = (.36, .24, .44)
CX, CY_, FF = 470, 98, 640; KW = dict(seed=17, foc=FF, hy=196, cam=60, y1=200, ss=3, sk0=(.050, .006, .026), sk1=(.12, .012, .03), sk2=(.30, .05, .05), skp=.44, sung=.12, sunc=(1, .4, .25), fogd=12000, fogp=1.3, fogc=(.17, .020, .040), L=(-.02, .16, 1.), Lc=(1.9, .50, .32), cL=(1.7, .46, .34), cA=(.085, .018, .055), cld=1, ccov=.0, cfr=.00030, c0=1300, c1=5000, cabs=.009, cz0=4500, cz1=38000, cst=170, lx=(CX - 480) / FF * 9000, ly=1700, lz=9000, lr=800, li=.9, lc=(3.2, .9, .45)); EX = {2: 11.0, 3: 1.1, 16: .7, 17: .75, 18: 6}
a = maelstrom(CX, CY_, k=.66)
b_, z = vista(ext={**EX, 5: 2600, 10: 2600, 11: 5200, 12: 40}, ter=1, pk=[(-3000, 7600, 520, 1.05), (-2100, 8600, 420, .80), (-1200, 9600, 400, .62), (1300, 9400, 400, .66), (2200, 8400, 440, .90), (3100, 7600, 520, 1.12), (4300, 7600, 700, 1.2), (-4300, 7600, 700, 1.2), (200, 11000, 500, .42)], amp=1750, fr=.0011, er=.8, flat=.05, snow=9999, m0=(.035, .016, .030), m1=(.15, .060, .080), m2=(.05, .02, .03), Ac=(.13, .035, .085), Bc=(.40, .10, .06), **KW); a = np.where((z < 9e5)[..., None], b_, a); s.back(a, z, brush=1)
# ---- 돌바닥: 원근대로 놓인 큰 판, 밖은 허공
TL = fine(['#1e1430', '#2e2046', '#42305e', '#5a4478', '#755c94', '#947ab0', '#b8a0cc'], 2); RN = fine(['#5a1c9a', '#8a34d8', '#b862f8', '#e2a4ff', '#fdf0ff'], 2); gm = s.gm; U, V = G.U, G.V
sv, su = 34, 62; r_ = np.floor((V + 4 * s.n1) / sv); off = np.mod(r_, 2) * su / 2; c_ = np.floor((U + off) / su); hs = lambda a, b, k: np.mod(np.sin(a * 12.9898 + b * 78.233 + k) * 43758.5453, 1); fu, fv = np.mod(U + off, su), np.mod(V + 4 * s.n1, sv); eu, ev = np.minimum(fu, su - fu), np.minimum(fv, sv - fv); ed = np.minimum(eu, ev * 1.1)
for a in ((60, 212, 190, 46, .20), (905, 212, 210, 56, .22), (0, 470, 180, 110, .18), (960, 480, 190, 120, .18)): s.dark(*a)
s.base = v = .40 + .26 * s.pool ** .8 + .13 * (hs(r_, c_, 1) - .5) + .10 * s.n1 + .10 * s.n2 + .08 * s.n3 + .05 * s.n4 - s.shade - .12 * sm(Y, 452, 540); L.put(gm, pick(v, TL)); bev = gm & (ed < 3.2); L.put(bev & ((fv < 3.2) | (fu < 3.2)), pick(v + .14, TL)); L.put(bev & ((sv - fv < 3) | (su - fu < 3)), pick(v - .14, TL)); L.put(gm & (ed < 1.1 + .5 * s.n3), '#150d24')
i, e2, dx, dy = G.cells(3, 58, 40, warp=(9 * s.n2 + 4 * s.n3, 7 * s.n2 + 4 * s.n4)); ck = gm & (e2 < .8) & (hs(np.floor(U / 40), np.floor(V / 30), 4) > .52); L.put(np.roll(ck, 1, 0) & gm, pick(v + .12, TL)); L.put(ck, '#1a1030')
gone = gm & (hs(r_, c_, 9) > .945) & (s.edge > .55) & (ed > 1.2); L.put(gone, pick(.10 + .16 * fv / sv + .05 * s.n4, TL)); L.put(gone & (fv < 5), '#0e0818'); L.put(gone & (fv > sv - 5), pick(v + .10, TL))
# ---- 룬을 새긴 길 셋
s.trails((27, 15, 16), .35); pv = .56 + .12 * s.n2 + .10 * s.n3 + .06 * s.n4 + .14 * s.pool - s.shade; s.pv = pv; L.put(s.pm, pick(pv, fine(['#3a2a52', '#523e6e', '#6e588c', '#8d76aa', '#b09ac8', '#d6c6e6'], 2))); j, e3, d3, d4 = G.cells(9, 21, 13, warp=(3 * s.n3, 3 * s.n4)); L.put(s.pm & (e3 < .9), pick(pv - .26, fine(['#3a2a52', '#523e6e', '#6e588c', '#8d76aa'], 2))); L.put(s.pm & (e3 >= .9) & (e3 < 2.3) & (d4 < 0), pick(pv + .14, fine(['#3a2a52', '#523e6e', '#6e588c', '#8d76aa', '#b09ac8', '#d6c6e6'], 2)))
rim = outline(s.pm) & gm; L.put(dil(rim, 1, 3) & gm & ~s.pm, '#5a1c9a'); L.put(rim, '#8a34d8'); L.put(dil(rim, 3, 5) & s.pm & ~rim & (s.n4 > -.3), pick(pv - .22, fine(['#3a2a52', '#523e6e', '#6e588c'], 2)))
RU = [([(0, 1), (0, -1)], [(-.8, -.9), (0, -.1), (.8, -.9)]), ([(-.8, 1), (.55, -.2), (0, -1), (-.55, -.2), (.8, 1)],), ([(-.8, 1), (-.8, -1), (.8, 1), (.8, -1), (-.8, 1)],), ([(-.5, 1), (-.5, -1), (.7, -.7)], [(-.5, -.1), (.6, .2)]), ([(0, 1), (0, -1)], [(-.8, -.2), (0, -1), (.8, -.2)]), ([(-.4, 1), (-.4, -1)], [(-.4, -.6), (.6, 0), (-.4, .6)]), ([(-.8, 0), (0, -.8), (.8, 0), (0, .8), (-.8, 0)], [(-.05, 0), (.05, 0)]), ([(-.8, -.2), (0, -1), (0, 1), (.8, .2)],), ([(-.7, -1), (-.7, 1)], [(.7, -1), (.7, 1)], [(-.7, -.4), (.7, .4)])]
def rune(u0, v0, k, sg, on=None, bright=1.):
    """땅에 새긴 빛나는 글자"""
    d = np.full((H, W), 1e9, np.float32); P_ = RU[sg % len(RU)]
    for a, b in [(a, b) for l in P_ for a, b in zip(l, l[1:])]: a, b = np.array(a) * k, np.array(b) * k; w_ = b - a; t = cl(((U - u0 - a[0]) * w_[0] + (V - v0 - a[1] * 1.0) * w_[1]) / (w_ @ w_ + 1e-6)); d = np.minimum(d, np.hypot(U - u0 - a[0] - t * w_[0], V - v0 - a[1] - t * w_[1]))
    m = gm if on is None else on; L.put(m & (d < 3.6), pick(.18 * bright + 0 * d, RN)); L.put(m & (d < 2.3), pick(.42 * bright + 0 * d, RN)); L.put(m & (d < 1.2), pick(.80 * bright + 0 * d, RN))
k = 0
for n_, P_ in enumerate(lines(s.art)):
    c = curve(P_, 24)
    for t in np.linspace(.14, .86, 4 + (n_ == 1)): x, y = c[int(t * (len(c) - 1))]; iy, ix = int(y), int(x); rune(U[iy, ix], V[iy, ix], 6.4, k, s.pm, .62); k += 3
for t in np.linspace(-1, 1, 11): iy = 474 + int(6 * abs(t)); rune(U[iy, int(480 + t * 420)], V[iy, 480], 11, k); k += 5
for t in np.linspace(-1, 1, 13): ix = int(480 + t * 330); rune(U[196, ix], V[196, ix], 8, k, None, .9); k += 5
s.stone_ = fine(['#2a1c44', '#443260', '#634e82', '#846ca4', '#a78fc2', '#cdb8e0'], 2); s.peb_ = TL
s.bridge = lambda j, x, a, b: s.cause(j, x, a, b, size=(17, 11), th=5, glow='#b862f8'); s.steps = lambda j, x, a, b: s.slabs(j, x, a, b, s.stone_, 10.5, 12.6, 4, glow='#c884ff')
s.band((TL, fine(['#150c26', '#261840', '#3e2c5e', '#5a4680', '#7a649e'], 2), fine(['#0c0418', '#160828', '#240e3e', '#381658', '#521f78'], 2), '#8f78ac'), line='#0c0618')
s.grit(420, gm & ~s.pm & ~s.bm, TL, v, .16, .2)
# ---- 판의 뒤쪽 끝: 깨진 가장자리
for x in np.arange(-10, W, 23): xx = x + q.uniform(-4, 4); w_ = q.uniform(17, 26); h = q.uniform(4, 9); s.add(s.far + 3, lambda xx=xx, w_=w_, h=h: s.over(lambda o: (o.put(o.poly([(xx, s.far + 4), (xx + 1, s.far - h), (xx + w_, s.far - h + 1), (xx + w_ + 1, s.far + 4)], '#000000'), pick(.62 + .2 * fbm(int(abs(xx)) + 5, 8), TL)), o.put(o.m & (Y < s.far - h + 2.4), pick(.86 + 0 * X, TL))), '#150d24'))
# ---- 물건들
RK = [mt(0, (.055, .032, .060), (.24, .150, .22)), mt(0, (.8, .3, .1), (1, .5, .2), em=(2.4, .75, .20)), mt(0, (.15, .125, .25), (.42, .37, .60))]; EMB = ((0, -30, 40, 60, .9, 1.6, .4, .2),)
s.solid3(CX, 150, np.concatenate([scale(isle(150, 74, 5), 1.), scale(citadel(.86), 1., (0, -2, 0))]), RK, 190, 210, 84, .20, cast=None, on=~s.gm, pitch=.10, lamps=EMB, line=.42)
for x, y, w, h, sd, f in ((300, 150, 92, 52, 7, .10), (668, 146, 104, 58, 8, .08), (386, 92, 30, 18, 9, .34), (574, 74, 34, 20, 10, .34), (610, 168, 40, 22, 11, .14), (208, 92, 44, 26, 12, .22), (764, 84, 52, 30, 13, .20), (352, 172, 34, 18, 14, .10), (540, 156, 26, 15, 15, .24), (430, 40, 20, 12, 16, .46), (524, 34, 18, 11, 17, .46)):
    P = [np.array(isle(w, h, sd), np.float32)]; q2 = np.random.default_rng(sd)
    if w > 80: P += [np.array(column(-w * .20, 44, 5.4, 0, -1, 2, .5, .05, sd) + column(w * .06, 30, 5.0, 4, -1, 2, -.6, -.08, sd + 1) + column(w * .27, 52, 5.4, -4, -1, 2, 0, .02, sd + 2) + column(-w * .02, 20, 4.4, 8, 2, 2, .3, 1.45, sd + 3), np.float32)]
    elif w > 38: P += [np.array(column(q2.uniform(-.1, .1) * w, w * .62, w * .075, 0, -1, 2, .5, q2.uniform(-.1, .1), sd), np.float32)]
    s.solid3(x, y, np.concatenate(P), RK, int(w * 1.3) + 8, int(h * 1.35 + 66), int(h * 1.28), f, cast=None, pitch=.14, lamps=EMB)
for x, y, h, r, t, sd in ((246, 128, 56, 9, -.34, 21), (716, 112, 50, 8, .30, 22), (476, 172, 24, 4, .5, 23), (398, 134, 26, 4.4, -.5, 24)): s.solid3(x, y, column(0, h, r, 0, -h / 2, 0, .5, t, sd), RK[2:], int(h * 1.3), int(h * 1.5), int(h * .72), .12, cast=None, pitch=.12)
for i in range(34): x, y, k = q.uniform(200, 780), q.uniform(24, 172), q.uniform(3, 9); s.solid3(x, y, rock(60 + i, k * 1.6, k), RK, int(k * 3) + 6, int(k * 3) + 6, int(k * 1.2) + 3, .10 + .02 * (9 - k), cast=None)
s.rocks(((262, 230, 38, 24), (292, 236, 19, 12), (352, 206, 26, 16), (570, 206, 22, 13), (704, 226, 33, 21), (776, 246, 29, 18), (352, 292, 15, 9), (640, 296, 16, 10), (118, 398, 29, 18), (214, 418, 31, 19), (742, 390, 16, 10), (812, 436, 36, 23), (842, 442, 19, 12), (520, 396, 14, 9), (24, 476, 72, 54), (76, 480, 38, 25), (944, 478, 68, 52), (890, 484, 38, 25)), RK)
for x, y, h, r, br, t, sd in ((196, 218, 66, 11, .5, .06, 31), (800, 222, 58, 10.5, -.5, -.08, 33), (232, 210, 26, 8, .4, 0, 32), (30, 232, 96, 14, .6, .03, 41), (924, 240, 92, 14, -.5, -.05, 42)): s.solid3(x, y, column(0, h, r, 0, 0, 0, br, t, sd), RK[2:], int(r * 6 + h * .3), int(h * 1.2 + 16), 12)
for x, y, h, r, sd in ((150, 452, 58, 9, 35), (866, 458, 52, 8.5, 37)): s.solid3(x, y, column(-h * .5 if sd == 35 else h * .5, h, r, 0, r, 0, .4, -1.50 if sd == 35 else 1.50, sd), RK[2:], int(h * 1.7), 46, 16)
GM = [mt(3, (.12, .02, .34), (.60, .18, 1.0), (.09, .015, .24), sp=.9), RK[0]]; GEM = ((236, 224, .66), (736, 230, .66), (160, 408, .85), (240, 468, .95), (776, 464, .95), (900, 424, .95), (50, 420, .95), (430, 200, .42), (640, 202, .46)); GEM = s.off(GEM); s.gem3(GEM, GM)
SP = [(int(q.uniform(120, 900)), int(q.uniform(40, 480)), q.random()) for _ in range(90)]; SP = [e for k, e in enumerate(SP) if k % 4 == 0 or s.off((e,))]
def light(x):
    x = halo(x, [(a_, b - 14 * k, 30 * k) for a_, b, k in GEM], (.62, .28, 1.), .40, 4)
    for a_, b, c in SP: x[b:b + 2, a_:a_ + 2] = (1., .69, .38) if c < .5 else (.89, .64, 1.)
    return x
s.gates(344, 370); s.finish(92, .3, light)
if __name__ == '__main__': s.save()
