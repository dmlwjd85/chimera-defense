"""덱 대결 전장 '하늘섬'(2026-12-26): 구름바다 위에 떠 있는 두 섬과 다리 세 갈래. 왼쪽은 아침 풀밭, 오른쪽은 노을 풀밭.
자리는 src/logic/pro/map.js와 같은 숫자(화면 1280×720 → 칸 960×540). 무너지는 윗길·아랫길은 조각(chunk)으로 잘라 냄.
쓰는 법: python3 tools/scenery/sky_league.py → public/assets/pro/sky.webp·land.webp·chunks.webp·props.webp + src/scenes/pro/landMeta.js"""
from epic import *
import json, sys
from scipy import ndimage as ndi
K = .75; OUT = os.path.join(ROOT, 'public/assets/pro'); q0 = np.random.default_rng(3)
LANES = dict(top=([(215, 366), (300, 296), (430, 262), (640, 250), (850, 262), (980, 296), (1065, 366)], 30), mid=([(215, 430), (430, 434), (640, 436), (850, 434), (1065, 430)], 58), bot=([(215, 498), (300, 572), (430, 608), (640, 622), (850, 608), (980, 572), (1065, 498)], 34))
CROSS = [('top', 430, 262, 434), ('top', 850, 262, 434), ('bot', 430, 434, 608), ('bot', 850, 434, 608)]
HOMES = [(150, 430, 142, 148), (1130, 430, 142, 148)]; PLZ = (640, 436, 205, 86)
def lane_y(l, x):
    P = LANES[l][0]; o = np.zeros_like(x) + P[-1][1]; o[x <= P[0][0]] = P[0][1]
    for a, b in zip(P, P[1:]): m = (x > a[0]) & (x <= b[0]); t = (x[m] - a[0]) / (b[0] - a[0]); o[m] = a[1] + (b[1] - a[1]) * t * t * (3 - 2 * t)
    return o
WX, WY = X / K, Y / K; n1, n2, n3, n4 = fbm(21, 60), fbm(22, 22), fbm(23, 9), fbm(24, 3.6)
rag = 5 * n2 + 4 * n3 + 1.5 * n4      # 가장자리 울퉁불퉁(화면 px)
def lane_mask(l, pad=5): ly = lane_y(l, WX[0]); return (np.abs(WY - ly[None]) < LANES[l][1] + pad + rag) & (WX > 188) & (WX < 1092)
def ell(e, pad=5): return np.hypot((WX - e[0]) / (e[2] + pad + rag), (WY - e[1]) / (e[3] + pad + rag)) < 1
HOME = ell(HOMES[0]) | ell(HOMES[1]); PL = ell(PLZ); MID = lane_mask('mid') | PL; BASE = HOME | MID; TOP = lane_mask('top') & ~HOME; BOT = lane_mask('bot') & ~HOME
side = sm(WX, 420, 860)      # 0 왼쪽(아침) → 1 오른쪽(노을)
def pals(n, *R):
    """색판 여러 줄(왼쪽 → 오른쪽) 사이를 n단계로 이음"""
    P = np.stack([np.stack([hx(c) for c in fine(r, 2)]) for r in R]); t = np.linspace(0, len(R) - 1, n); i = np.minimum(t.astype(int), len(R) - 2); f = (t - i)[:, None, None]; return P[i] * (1 - f) + P[i + 1] * f
GP = pals(9, ['#123a30', '#1a5236', '#286b3c', '#40883f', '#63a445', '#8bbd4f', '#b6d565', '#dfec92'], ['#2c3a24', '#46542a', '#657030', '#878c39', '#aaa646', '#cbbf59', '#e6d678', '#f9ecaa'], ['#3c1f45', '#5a2d58', '#7b3f68', '#9d5575', '#bf6f82', '#dc8d8f', '#f1ae9f', '#ffd6b8'])
RP = pals(9, ['#1b1c33', '#2b2f4b', '#434a66', '#606980', '#818b9b', '#a5aeb6', '#cbd1cf'], ['#2a1f2c', '#43323e', '#624b52', '#836767', '#a5887c', '#c5aa93', '#e2ccae'], ['#240f2b', '#3f1b40', '#5f2c54', '#803f62', '#a2586f', '#c3777f', '#e39f98'])
DP = pals(9, ['#4e3a2c', '#6b4f38', '#896a49', '#a7865f', '#c4a579', '#dfc79c'], ['#5a4030', '#79583c', '#99734c', '#b99162', '#d5b07d', '#eccf9f'], ['#4f2a40', '#6d3c4e', '#8d5158', '#ad6d66', '#cb8d7c', '#e6b49b'])
TW = cl(side + .13 * n2 + .05 * n4 + .04 * (n1)); BY = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.; BYR = np.tile(BY, (H // 4 + 1, W // 4 + 1))[:H, :W]
TI = np.clip((TW * 8 + BYR).astype(int), 0, 8)
def by(P, v): v = np.asarray(v); return P[TI, np.clip((cl(v) * P.shape[1]).astype(int), 0, P.shape[1] - 1)]
def grass(v): return by(GP, v)
def rockc(v): return by(RP, v)
G = Ground(150); g1, g2, g3 = G.tex(31, 90), G.tex(32, 26), G.tex(33, 8)
def land(M, depth, path=None, seed=1, blades=1.):
    """윗면 M(칸 가림) + 아래로 부서진 바위. depth = 칸마다 바위 길이 → (RGB, 가림)"""
    M = ndi.binary_opening(M, iterations=1); A = np.zeros((H, W, 3), np.float32); last = np.full(W, -9999); up_ = np.zeros((H, W), np.float32)
    for y in range(H): last = np.where(M[y], y, last); up_[y] = y - last
    low = np.where(M, 0, depth); cliff = (~M) & (up_ > 0) & (up_ <= low) & (up_ < 900); u = up_ / np.maximum(low, 1)
    edge = np.where(cliff, Y - up_, 0); ey = np.where(cliff.any(0), edge.max(0), 0); bott = ndi.gaussian_filter1d((np.where(cliff, Y, 0)).max(0), 5); slope = np.gradient(bott); lf = cl(.5 - slope * .30, 0, 1)[None]
    f1, f2, f3 = fbm(seed + 40, 26, 40), fbm(seed + 41, 9, 16), fbm(seed + 42, 3.2, 4.6); cr = np.abs(fbm(seed + 43, 15, 34)); v = .60 + .26 * f1 + .20 * f2 + .12 * f3 - .62 * u ** .8 + .26 * (lf - .5) - .30 * (cr < .055) + .12 * np.maximum(0, .16 - u) / .16
    A[cliff] = rockc(cl(v))[cliff]
    # 윗면: 풀 + 가장자리 밝은 테 + 길
    d = ndi.distance_transform_edt(M); v = .46 + .15 * g1 + .11 * g2 + .07 * g3 + .10 * n4 * .6; v = v + .10 * (1 - cl(d / 9)) * (1 - sm(up_ * 0 + 1, 2, 3)); C = grass(cl(v)); A[M] = C[M]
    if path is not None: pm = path & M & (d > 3); C2 = by(DP, cl(.50 + .18 * g2 + .12 * g3 + .12 * n4)); A[pm] = C2[pm]; rim = ndi.binary_dilation(pm, iterations=1) & ~pm & M; A[rim] = A[rim] * .80
    # 풀이 벼랑 끝에서 늘어짐
    q = np.random.default_rng(seed); L = Layer(); L.a[:] = np.where((M | cliff)[..., None], A, np.array(KEY, np.float32)).astype(np.uint8)
    def gc(v, x, y): return GP[TI[y, x], int(np.clip(v * GP.shape[1], 0, GP.shape[1] - 1))]
    bots = [(x, int(y)) for x in range(W) for y in np.nonzero(M[:-1, x] & ~M[1:, x])[0]]; B = []
    for x, y in bots:
        if q.random() < .85: v = q.uniform(.30, .62); ln = q.uniform(2.5, 7.5) * (1.4 if q.random() < .12 else 1); B.append([x, y, q.uniform(-1.2, 1.2), ln, q.uniform(-1, 1), 1.2, *gc(v, x, y), *gc(min(.95, v + .22), x, y)])
    ys, xs = np.nonzero(M & (d > 2) & (~path if path is not None else True)); k = q.choice(len(ys), int(len(ys) * .055 * blades)); T = []
    for i in sorted(k, key=lambda i: ys[i]):
        x, y = xs[i], ys[i]; v = .40 + .14 * g1[y, x] + .10 * g2[y, x] + q.uniform(-.08, .20); s = G.k[y]; T.append((x, y, q.uniform(-2.2, 2.2), -q.uniform(3, 6.4) * s, q.uniform(-1, 1), 1.1, v))
    L.blades([[x, y, a, b, c, w, *gc(v, x, y), *gc(min(.98, v + .20), x, y)] for x, y, a, b, c, w, v in T])
    for i in range(0, len(B), 4000): L.blades(B[i:i + 4000])
    return L, M, cliff, d
def flowers(L, M, n, seed, cols):
    q = np.random.default_rng(seed); ys, xs = np.nonzero(ndi.binary_erosion(M, iterations=4)); P = sorted([(xs[i], ys[i]) for i in q.choice(len(ys), n)], key=lambda p: p[1])
    for x, y in P:
        for _ in range(q.integers(2, 6)):
            a, b = int(x + q.normal(0, 6)), int(y + q.normal(0, 2.4))
            if 2 < a < W - 3 and 8 < b < H - 3 and M[b, a]: c, e = cols[int(side[b, a] > .5)][q.integers(3)]; h = int(q.integers(3, 5)); L.a[b - h:b, a] = hx('#3b6a3a' if side[b, a] < .5 else '#6a4a62'); L.a[b - h - 1, a - 1:a + 2] = hx(c); L.a[b - h - 2, a] = hx(c); L.a[b - h, a] = hx(c); L.a[b - h - 1, a] = hx(e)
FL = [[('#ffffff', '#f6d24a'), ('#ffe27a', '#e08a2a'), ('#9fc8ff', '#f8f0a0')], [('#ffd9e6', '#ffb347'), ('#ffe9b0', '#ff8f6a'), ('#d8b4ff', '#fff0a0')]]
def bridge(L, x, y0, y1, w=25):
    """널다리(가까운 쪽 → 먼 쪽): 널판이 가로로 놓이고 양옆에 밧줄 난간"""
    x, y0, y1, w = x * K, y0 * K, y1 * K, w * K; q = np.random.default_rng(int(x + y0)); WD = ['#2a1a16', '#4c3022', '#6d4730', '#8f6240', '#b08256', '#cfa673']; y = y0
    while y < y1 - 1:
        h = 4; sag = 0; a, b = x - w + q.uniform(-1.5, 1.5), x + w + q.uniform(-1.5, 1.5); t = q.uniform(.45, .85); yy = int(round(y))
        for j in range(h): r = slice(int(a), int(b)); v = t + (.16 if j == 0 else -.12 * j) + .10 * n4[min(H - 1, yy + j), r]; L.a[yy + j, r] = pick(cl(v), WD)
        L.a[yy + h, int(a) + 1:int(b) - 1] = hx('#1c1218'); y += h + 1
    for s in (-1, 1):
        px = int(x + s * (w + 1))
        for yy in range(int(y0) - 6, int(y1) - 4): k = (yy - y0) / (y1 - y0); o = int(5 + 3.5 * np.sin(np.pi * cl(k))) ; L.a[yy - 6 + o // 2, px:px + 2] = hx('#d8bd8a' if yy % 3 else '#8a6a44')
        for yy in np.linspace(y0 + 2, y1 - 3, 5): yy = int(yy); L.a[yy - 9:yy, px - 1:px + 2] = hx('#6d4730'); L.a[yy - 9:yy, px - 1] = hx('#a57a4e'); L.a[yy - 10, px - 1:px + 2] = hx('#e0c08a')

# ---------- 하늘과 구름바다 ----------
def sky():
    """먼 하늘: 왼쪽 아침 해, 오른쪽 보랏빛 노을과 달. 아래는 원근대로 깔린 구름바다 → 빛 값"""
    a, z = vista(seed=17, foc=720, hy=118, cam=420, y1=150, ss=3, L=(-.80, .30, -.20), Lc=(4.4, 3.0, 1.9), Ac=(.30, .36, .66), pk=[(-3600, 11500, 1500, .74), (-1500, 13500, 1300, .52), (900, 15000, 1500, .62), (2900, 12500, 1400, .72), (5200, 11500, 1600, .92), (-6200, 12000, 1700, .9)], amp=2600, flat=.05, snow=1100, snowd=300, fogd=15000, fogp=1.4, fogc=(.95, .72, .74), fogh=.4, sk0=(.10, .22, .62), sk1=(.46, .50, .86), sk2=(1.25, .86, .70), cld=1, ccov=.02)
    # 구름바다: 뒤에서 앞으로 둥근 덩이를 하나씩 얹음(위 왼쪽이 밝고 밑은 그늘로 스밈)
    hy = 110.; y = np.arange(H)[:, None]; t = sm(X, 380, 900)[..., None]; q = np.random.default_rng(12)
    lit_, mid_, shd_ = [np.array(p) * (1 - t) + np.array(r) * t for p, r in (((1.70, 1.10, .78), (1.40, .64, .80)), ((.72, .54, .72), (.56, .28, .64)), ((.17, .23, .56), (.15, .085, .42)))]
    fog = np.array([1.50, .92, .66]) * (1 - t) + np.array([1.0, .48, .68]) * t; o = (shd_ * .9 + mid_ * .1).astype(np.float32); lowf = fbm(9, 150, 46, 3) + .5 * fbm(10, 60, 22, 2); Y0 = hy - 3; P = []
    v = Y0
    while v < H + 60:
        r0 = 2.2 + (v - Y0) * .088
        for x in np.arange(-r0, W + r0 * 2, r0 * 1.25): P.append((v + q.uniform(-.5, .5) * r0, x + q.uniform(-.7, .7) * r0, r0 * q.uniform(.7, 1.5)))
        v += r0 * .42
    for v, x, r in sorted(P):
        lf = lowf[int(np.clip(v, 0, H - 1)), int(np.clip(x, 0, W - 1))]
        if lf < -.22 and q.random() < .86: continue
        r *= .8 + .75 * cl(lf + .45); cy = v - r * (.25 + 1.0 * cl(lf + .2)); x0, x1, y0, y1 = int(max(0, x - r - 1)), int(min(W, x + r + 2)), int(max(0, cy - r - 1)), int(min(H, cy + r * 1.2 + 2))
        if x1 <= x0 or y1 <= y0: continue
        sl = slice(y0, y1), slice(x0, x1); dx, dy = (X[sl] - x) / r, (Y[sl] - cy) / r; e = 1 - dx * dx - dy * dy + .16 * n3[sl] + .10 * n4[sl]; m_ = cl(e * 2.6)[..., None]; nz = np.sqrt(np.maximum(0, e)); li = cl(-.55 * dx - .66 * dy + .38 * nz + .10 * n3[sl], 0, 1)[..., None]; tp = cl(.55 - dy * .75)[..., None]
        c = shd_[sl] * (1 - li) + (mid_[sl] * (1 - li ** 1.6) + lit_[sl] * li ** 1.6) * li; c = c * (.62 + .55 * tp); al = m_ * cl(1.25 - dy * .9)[..., None]; o[sl] = o[sl] * (1 - al) + c * al
    far_ = np.exp(-np.maximum(0, y - hy) / 30.)[..., None]; o = o * (1 - far_ * .72) + fog * far_ * .72; o = o.astype(np.float32); m = cl((np.arange(150) - 104) / 8.)[:, None, None]; tone = (np.array([.80, .74, .82]) * (1 - t) + np.array([.50, .36, .66]) * t)[:150]; o[:150] = a * tone * (1 - m) + o[:150] * m
    sg = np.exp(-(((X - 150) / 260.) ** 2 + ((Y - 104) / 90.) ** 2))[..., None]; o += np.array([1.5, .85, .35]) * sg * .55; return o
def make_sky():
    o = sky(); d_ = np.hypot(X - 790, Y - 46); mo = np.array([1.9, 1.7, 1.75]) * (cl((21 - d_)) * (1 - .30 * cl(fbm(77, 9) * 1.4)))[..., None]; hl = np.exp(-(d_ / 46.) ** 2)[..., None] * np.array([.55, .40, .60]); o = o * (1 - cl(21 - d_)[..., None]) + mo + hl * (d_ > 20)[..., None]
    x = film(o, .50, 1.22, 1.10); x = kuwahara(x.astype(np.float32), 2); x = fable(crisp(x, np.ones((H, W), np.float32), .7)); d, _ = dots(x, 72, .5, .3); return d

# ---------- 물건: 나무·탑·수정·제단·먼 섬 ----------
SUN = dict(sun=(-.62, .62, .48), sunc=(4.2, 3.2, 2.2), amb=(.46, .60, .92)); TONE = (.60, 1.18, 1.10)
def ep(): e = Epic('forest-1', 178, 11, tone=TONE, haze=(.95, .70, .72), **SUN); e.put_ = []; return e
def paste(L, e, clip=None):
    """만든 물건을 뒤에서 앞으로 판에 얹음"""
    for y, c, a, x0, y0, cast, root, on in sorted(e.put_, key=lambda t: t[0]):
        h, w = a.shape; X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(W, x0 + w), min(H, y0 + h)
        if X1 <= X0 or Y1 <= Y0: continue
        sl = slice(Y0, Y1), slice(X0, X1); m = a[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0] > .46; L.a[sl][m] = np.clip(c[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0][m] * 255 + .5, 0, 254).astype(np.uint8)
    e.put_ = []
SPR = [(.012, .050, .034), (.040, .130, .036), (.190, .280, .055), (.060, .036, .034), (.240, .155, .105)]; DUS = [(.060, .018, .060), (.230, .060, .130), (.560, .200, .200), (.050, .028, .040), (.210, .120, .120)]; GLD = [(.070, .040, .016), (.260, .150, .024), (.560, .380, .080), (.060, .036, .034), (.240, .155, .105)]
STN = [mt(0, (.10, .11, .17), (.40, .43, .54), moss=.35)]; STR = [mt(0, (.13, .07, .12), (.46, .28, .36), moss=.0)]
def isles(L):
    """멀리 떠 있는 작은 섬들(나무와 폭포)"""
    e = ep()
    for i, (x, y, k, r) in enumerate(((372, 60, .46, 0), (560, 40, .30, 1), (246, 40, .28, 0), (700, 92, .40, 1), (898, 58, .52, 1), (60, 66, .50, 0))):
        fg = .34 + .1 * (k < .4); e.solid3(x, y + 30 * k, isle(120, 74, 30 + i), (STR if r else STN), int(150 * k) + 10, int(130 * k) + 14, int(92 * k), fg, cast=None, pitch=.20, line=.5) if False else None
        P = scale(isle(110, 70, 30 + i), k); e.solid3(x, y, P, STR if r else STN, int(150 * k) + 12, int(150 * k) + 14, int(110 * k), fg, cast=None, pitch=.26, line=.55)
        for j, (dx, s_) in enumerate(((-26, .34), (4, .50), (28, .30))): S, Lf = pads(100 + i * 3 + j, 50, 9, 2, 150, 24, .62, (2.6, 4.4), root=0); e.tree(x + dx * k, y - 1 + j % 2, S, Lf, (DUS if r else SPR) if j != 1 else GLD if i % 2 else (DUS if r else SPR), s_ * k * 1.7, fog=fg, cast=None, line=.55)
    paste(L, e)
def grove(L):
    """두 섬의 뒤쪽 숲과 바위·덤불"""
    e = ep(); q = np.random.default_rng(4)
    for x, y, k, sd, r in ((30, 262, .74, 3, 0), (66, 236, .84, 5, 0), (112, 224, .70, 8, 0), (150, 232, .52, 12, 0), (930, 262, .74, 4, 1), (896, 236, .86, 9, 1), (848, 224, .72, 6, 1), (810, 232, .52, 13, 1)):
        S, Lf = pads(sd, 62, 13, 3, 300, 21, size=(1.0, 1.9)); e.tree(x, y, S, Lf, GLD if sd in (8, 13) else DUS if r else SPR, k * .62)
    for x, y, k, r in ((16, 300, 1., 0), (178, 252, .8, 0), (196, 262, .6, 0), (20, 368, 1.1, 0), (92, 418, 1.0, 0), (124, 424, .8, 0), (944, 300, 1., 1), (782, 252, .8, 1), (764, 262, .6, 1), (940, 368, 1.1, 1), (868, 418, 1., 1), (836, 424, .8, 1)): S, Lf = shrub(int(x) % 9 + 1); e.tree(x, y, S, Lf, DUS if r else SPR, k * .8, (36, 34), dens=.7)
    for i, (x, y, w, h) in enumerate(((50, 396, 24, 14), (160, 398, 16, 10), (28, 334, 14, 9), (910, 396, 24, 14), (800, 398, 16, 10), (932, 334, 14, 9), (300, 292, 11, 7), (660, 292, 11, 7), (268, 364, 12, 7), (692, 364, 12, 7), (398, 380, 12, 8), (566, 380, 12, 8))): e.rock3(x, y, w, h, 60 + i, STR if x > 480 else STN)
    paste(L, e)
def altar(L):
    """가운데 달 제단: 땅에 박힌 돌 고리와 초승달 무늬"""
    cx, cy = 480, 327; d = np.hypot((X - cx) / 1.0, (Y - cy) * 2.0); a = np.arctan2((Y - cy) * 2.0, X - cx); st = pick(cl(.55 + .22 * n3 + .16 * n4), fine(['#4a4a66', '#666a86', '#8a8fa6', '#b2b6c4', '#d8dae0'], 2)); br = pick(cl(.5 + .2 * n4), fine(['#7a5a2c', '#b08a44', '#e2c06a', '#fff0b0'], 2)); gl = pick(cl(.6 + .3 * n4), fine(['#4a7fc8', '#8fc4f0', '#d8f2ff'], 2))
    for r0, r1, c, n in ((84, 96, st, 26), (56, 64, st, 18), (74, 77, br, 0), (44, 47, br, 0)):
        m = (d > r0) & (d < r1); L.a[m] = c[m]
        if n: g = m & (np.abs(np.mod(a * n / (2 * np.pi) + (r0 % 7) * .1, 1) - .5) > .455); L.a[g] = hx('#2a2438'); L.a[m & (d > r1 - 2.2) & (Y > cy)] = hx('#3a3450'); L.a[m & (d < r0 + 1.6) & (Y > cy)] = hx('#e4e2ee')
    m = (d < 40) & (np.hypot(X - cx - 13, (Y - cy) * 2.0 + 4) > 33); L.a[m] = gl[m]; e_ = m & ~ndi.binary_erosion(m, iterations=1); L.a[e_] = hx('#5a86c8')
    for k in range(8): t = k * np.pi / 4 + .39; x, y = int(cx + 70 * np.cos(t)), int(cy + 35 * np.sin(t)); L.a[y - 1:y + 2, x - 2:x + 3] = hx('#bfe4ff'); L.a[y, x - 1:x + 2] = hx('#ffffff')
def yard(L):
    """진영 앞마당: 둥근 돌바닥"""
    for cx, A in ((69, ['#4c5470', '#6a7690', '#8c9ab0', '#b2c0cc', '#d6e0e2']), (891, ['#5a3a58', '#7c5270', '#a07086', '#c4949c', '#e4bcb4'])):
        cy = 322; d = np.hypot((X - cx), (Y - cy) * 2.); a = np.arctan2((Y - cy) * 2., X - cx); st = pick(cl(.52 + .22 * n3 + .18 * n4), fine(A, 2)); m = (d < 62 + 3 * n3); L.a[m] = st[m]; ring = np.floor(d / 13); g = m & ((np.mod(d, 13) < 1.5) | (np.abs(np.mod(a * (5 + ring * 5) / (2 * np.pi) + ring * .37, 1) - .5) > .5 - .055 / np.maximum(.3, ring / 3))); L.a[g] = hx(A[0]); L.a[m & (d > 59) & (Y > cy)] = hx(A[0])
def sprite(P, M, w, h, base, pitch=.40, lamps=(), k=.75):
    e = ep(); e.solid3(w / 2, h - base, P, M, w, h, base, 0., None, pitch, lamps, k); y, c, a, *_ = e.put_[0]; m = a > .46; o = np.zeros((h, w, 4), np.uint8); d, _ = dots(np.clip(c, 0, 1).astype(np.float32), 40, .35, .3, mask=m); o[..., :3] = d; o[..., 3] = m * 255; return o
def props():
    """탑과 진영 수정. 0 돌 1 금테 2 수정 3 지붕"""
    out = {}
    for nm, st, gm, em, rf in (('a', ((.20, .22, .30), (.62, .66, .78)), ((.02, .22, .46), (.25, .85, 1.15)), (.02, .16, .26), ((.02, .10, .26), (.07, .26, .52))), ('b', ((.24, .13, .20), (.70, .46, .54)), ((.42, .03, .14), (1.1, .28, .42)), (.26, .02, .07), ((.22, .02, .10), (.46, .08, .18)))):
        M = [mt(1, *st, brick=(4.4, 2.8)), mt(0, (.55, .34, .08), (1.0, .74, .26), sp=.5), mt(3, *gm, em, sp=.9), mt(0, *rf)]
        T_ = [pr('col', (0, 3, 0), (17, 3.4, 15), 0, bump=(.5, .2)), pr('col', (0, 8, 0), (13.5, 2.4, 12), 0), pr('col', (0, 27, 0), (10.5, 18, 8.2), 0), pr('col', (0, 9.6, 0), (12.6, .9, 11.4), 1), pr('arch', (0, 6, 9), (3.4, 7, 4), 3, 1, a=1.5), pr('col', (0, 46, 0), (8.4, 2.4, 13.4), 0), pr('col', (0, 49, 0), (13.6, .9, 13.6), 1)] + [pr('box', (np.cos(t) * 12, 52, np.sin(t) * 12), (2.0, 2.8, 1.6), 0, 0, (-t + 1.57, 0, 0)) for t in np.arange(0, 6.28, .785)] + [pr('gem', (0, 64, 0), (6.2, 14, 6.2), 2, 0, (.4, 0, 0), a=.62), pr('gem', (-7.4, 57, 2), (2.6, 7, 2.6), 2, 0, (.1, 0, .3), a=.62), pr('gem', (7.4, 57, 2), (2.6, 7, 2.6), 2, 0, (.7, 0, -.3), a=.62)]
        out['tower_' + nm] = sprite(T_, M, 52, 96, 12)
        q = np.random.default_rng(5); R = [pr('col', (0, 3, 0), (17, 3.4, 15), 0, bump=(.9, .2)), pr('col', (0, 9, 0), (12.6, 7, 11), 0, bump=(.8, .2)), pr('box', (2, 21, 0), (22, 8, 20), -1, 1, (.3, .1, .32), 0, (1.6, .3))] + [pr('box', (q.uniform(-18, 18), q.uniform(1, 3), q.uniform(4, 13)), (q.uniform(2, 4.4), q.uniform(1.6, 3), q.uniform(2, 3.4)), 0, 0, (q.uniform(0, 3), q.uniform(-.4, .4), q.uniform(-.4, .4)), .4) for _ in range(9)] + [pr('gem', (9, 3, 12), (2.2, 6, 2.2), 2, 0, (.2, 0, 1.2), a=.62), pr('gem', (-11, 2, 11), (1.8, 5, 1.8), 2, 0, (.2, 0, -1.3), a=.62)]
        out['ruin_' + nm] = sprite(R, M, 56, 40, 14)
        C_ = [pr('col', (0, 3, 0), (32, 3.6, 29), 0, bump=(.5, .2)), pr('col', (0, 8.6, 0), (26, 2.8, 23.5), 0), pr('col', (0, 11.6, 0), (24, .9, 23), 1)] + [pr('col', (np.cos(t) * 25, 13, np.sin(t) * 22), (2.8, 9, 2.4), 0) for t in np.arange(.4, 6.6, 1.047)] + [pr('ball', (np.cos(t) * 25, 23.4, np.sin(t) * 22), (2.6, 2.6, 2.6), 1) for t in np.arange(.4, 6.6, 1.047)] + [pr('gem', (0, 46, 0), (13.5, 33, 13.5), 2, 0, (.35, 0, .02), a=.66), pr('gem', (-13, 27, 3), (6, 17, 6), 2, 0, (.1, 0, .34), a=.64), pr('gem', (13.6, 28, 2), (6.2, 18, 6.2), 2, 0, (.8, 0, -.32), a=.64), pr('gem', (-5, 22, 12), (4.4, 13, 4.4), 2, 0, (.5, .3, .16), a=.62), pr('gem', (7, 20, 12), (4, 11, 4), 2, 0, (.2, .3, -.22), a=.62)]
        out['core_' + nm] = sprite(C_, M, 92, 118, 20)
    return out
# ---------- 내보내기 ----------
def rgba(L, line='#1a1424'):
    m = L.m; e = ndi.binary_dilation(m, iterations=1); a = np.zeros((H, W, 4), np.uint8); a[..., :3] = np.where(m[..., None], L.a, hx(line)); a[..., 3] = e * 255; return a
def chunks(A, n, seed, y0):
    """길 그림을 n조각으로: 가로로 늘어선 씨앗점 + 울퉁불퉁한 경계 → [(자른 그림, 왼쪽, 위)]"""
    q = np.random.default_rng(seed); xs = np.linspace(168, 792, n) + q.uniform(-9, 9, n); ly = y0(np.float32(xs / K)) * K; P = [(x, y + (-7 if i % 2 else 8)) for i, (x, y) in enumerate(zip(xs, ly))]; d = np.stack([np.hypot(X - x + 7 * n2 + 5 * n3, (Y - y) * 1.1 + 6 * n2) for x, y in P]); k = d.argmin(0); o = []
    for i in range(n):
        m = (k == i) & (A[..., 3] > 0)
        if m.sum() < 30: continue
        ys, xs_ = np.nonzero(m); s = slice(ys.min(), ys.max() + 1), slice(xs_.min(), xs_.max() + 1); c = A[s].copy(); c[..., 3] = m[s] * 255; o.append((c, int(xs_.min()), int(ys.min())))
    return o
def pack(items, w=700):
    """이름 → 그림 여럿을 한 장에"""
    x = y = r = 0; at = {}; 
    for k, a in sorted(items.items(), key=lambda t: -t[1].shape[0]):
        h_, w_ = a.shape[:2]
        if x + w_ > w: x, y, r = 0, y + r + 2, 0
        at[k] = (x, y, w_, h_); x += w_ + 2; r = max(r, h_)
    o = np.zeros((y + r, w, 4), np.uint8)
    for k, (x, y, w_, h_) in at.items(): o[y:y + h_, x:x + w_] = items[k]
    return o, at
def main():
    spk = 1 + .55 * fbm(61, 30, 999) + .35 * fbm(62, 9, 999); dome = lambda cx, rx, D: D * np.sqrt(np.clip(1 - ((WX - cx) / rx) ** 2, 0, 1)); D0 = np.maximum.reduce([dome(150, 175, 112), dome(1130, 175, 112), dome(640, 230, 64), np.full((H, W), 27.)]) * spk * .75
    way = lambda l, w, a, b: np.abs(WY - lane_y(l, WX[0])[None]) < w + a * n2 + b * n3
    path = way('mid', 26, 6, 4) & (WX > 120) & (WX < 1160); L, *_ = land(BASE, D0, path, 1); yard(L); altar(L); r_ = lambda cx, cy: np.hypot(X - cx, (Y - cy) * 2); flowers(L, BASE & ~path & (r_(480, 327) > 100) & (r_(69, 322) > 66) & (r_(891, 322) > 66), 80, 5, FL); grove(L)
    Lt, *_ = land(TOP, np.full((H, W), 20.) * spk, way('top', 11, 4, 3), 2); Lb, *_ = land(BOT, np.full((H, W), 26.) * spk, way('bot', 12, 4, 3), 3); flowers(Lt, TOP & ~way('top', 13, 4, 3), 16, 6, FL); flowers(Lb, BOT & ~way('bot', 14, 4, 3), 20, 7, FL)
    for c in CROSS[:2]: bridge(Lt, c[1], c[2] + LANES['top'][1] + 4, c[3] - LANES['mid'][1] - 2)
    for c in CROSS[2:]: bridge(Lb, c[1], c[2] + LANES['mid'][1] + 4, c[3] - LANES['bot'][1] - 2)
    Z = Layer(key=False); Z.a[:] = np.clip(make_sky(), 0, 254); isles(Z); os.makedirs(OUT, exist_ok=True); os.makedirs(OUT + '/m', exist_ok=True)
    it = {k: v for k, v in props().items()}; meta = dict(props={}, chunks=dict(top=[], bot=[])); base = dict(tower=12, ruin=14, core=20)
    for l, A, n in (('top', rgba(Lt), 15), ('bot', rgba(Lb), 16)):
        for i, (c, x, y) in enumerate(chunks(A, n, 9 + n, lambda x, l=l: lane_y(l, x))): it[f'{l}{i}'] = c; meta['chunks'][l].append([f'{l}{i}', round((x + c.shape[1] / 2) / K, 1), round((y + c.shape[0] / 2) / K, 1)])
    P, at = pack(it); meta['at'] = at; meta['base'] = base; meta['px'] = 1 / K; land_ = rgba(L)
    def put(a, nm, q=None):
        for k, d in ((2, OUT), (1, OUT + '/m')): im = Image.fromarray(a).resize((a.shape[1] * k, a.shape[0] * k), 0); im.save(f'{d}/{nm}.webp', lossless=True, method=6); print(nm, k, im.size, os.path.getsize(f'{d}/{nm}.webp') // 1024, 'KB')
    put(Z.a, 'sky'); put(land_, 'land'); put(P, 'bits')
    J = json.dumps(meta, separators=(',', ':')); open(os.path.join(ROOT, 'src/scenes/pro/landMeta.js'), 'w').write('// tools/scenery/sky_league.py가 씀: bits.webp 칸(칸 단위)과 조각이 놓이는 화면 자리\nexport default ' + J + ';\n')
if __name__ == '__main__': main()
