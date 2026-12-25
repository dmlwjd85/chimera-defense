"""가까운 나무들: 가지가 갈라지는 규칙으로 뼈대를 세우고 잎을 매닮(그리기는 leafy.c). 단위는 도트 칸"""
import os, ctypes, subprocess, numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); SO = '/tmp/leafy.so'
if not os.path.exists(SO) or os.path.getmtime(SO) < os.path.getmtime(HERE + '/leafy.c'): subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', HERE + '/leafy.c', '-o', SO, '-lm'], check=True)
LIB = ctypes.CDLL(SO); pt = lambda a: a.ctypes.data_as(ctypes.c_void_p); F = ctypes.c_float; nv = lambda v: np.asarray(v, float) / (np.linalg.norm(v) + 1e-9)
def grow(seed, h, r, levels=5, spread=.62, up=.18, ratio=(.62, .82), kids=(2, 3), gnarl=.22, first=.32, lean=(0, 0), taper=.70, twist=0.):
    """줄기 하나에서 갈라져 나가는 가지. → 토막 목록(x0 y0 z0 r0 x1 y1 z1 r1), 가지 끝 목록(자리, 방향, 굵기 단계)"""
    q = np.random.default_rng(seed); S, T = [], []
    def go(p, d, ln, rad, lv):
        n = 5 if lv == levels else 4 if lv > 1 else 3; b = d.copy(); A = [(*p, rad)]
        for i in range(n):
            b = nv(b + q.normal(0, gnarl, 3) * (1, .6, 1) + (0, up * (.4 if lv == levels else 1), 0) + twist * np.array((np.sin(p[1] * .08 + seed), 0, np.cos(p[1] * .08 + seed)))); e = p + b * ln / n; r1 = rad * (1 - (1 - taper) * (i + 1) / n); p = e; A.append((*p, r1))
            if lv < levels and lv > 0 and i >= n - 2 and q.random() < .5: side(p, b, ln * .5, r1 * .5, lv - 1)
            if lv <= 1: T.append((*p, *b, lv))
            if lv == levels and (i + 1) / n > first and i < n - 1 and q.random() < .85: side(p, b, ln * q.uniform(.5, .75), r1 * q.uniform(.42, .60), lv - 1)
        C = np.array([2 * np.array(A[0]) - np.array(A[1]), *A, 2 * np.array(A[-1]) - np.array(A[-2])]); o = [C[1]]      # 마디 없이 매끈하게 휘게
        for i in range(1, len(C) - 2):
            for t in ((.25, .5, .75, 1.) if lv >= levels - 1 else (.5, 1.)): a_, b_, c_, d_ = C[i - 1:i + 3]; o.append(.5 * (2 * b_ + (c_ - a_) * t + (2 * a_ - 5 * b_ + 4 * c_ - d_) * t * t + (3 * b_ - a_ - 3 * c_ + d_) * t ** 3))
        S.extend((*u, *w) for u, w in zip(o, o[1:]))
        if lv > 0:
            k = q.integers(kids[0], kids[1] + 1); a0 = q.uniform(0, 6.28)
            for j in range(k): a = a0 + j * 6.283 / k + q.uniform(-.4, .4); s = spread * q.uniform(.65, 1.25); o = nv(np.cross(b, (np.cos(a), .1, np.sin(a)))); go(p, nv(b * np.cos(s) + o * np.sin(s)), ln * q.uniform(*ratio), r1 * (.80 if j == 0 else q.uniform(.50, .72)), lv - 1)
        else: T.append((*p, *b, 0))
    def side(p, b, ln, rad, lv): a = q.uniform(0, 6.28); o = nv(np.cross(b, (np.cos(a), .15, np.sin(a)))); go(p, nv(b * .45 + o * .9 + (0, .15, 0)), ln, rad, max(0, lv))
    go(np.zeros(3), nv((lean[0], 1, lean[1])), h, r, levels); return S, T
def roots(seed, r, n=7, ln=2.4):
    q = np.random.default_rng(seed); S = []
    for i in range(n):
        a = i * 6.283 / n + q.uniform(-.3, .3); p = np.array((np.cos(a) * r * .35, r * 1.5, np.sin(a) * r * .35)); L_ = r * ln * q.uniform(.7, 1.3); rad = r * .62
        for j in range(5): t = (j + 1) / 5; e = np.array((np.cos(a) * (r * .4 + L_ * t), r * 1.5 * (1 - t) ** 2.2 - r * .10 * t, np.sin(a) * (r * .4 + L_ * t))) + q.normal(0, r * .07, 3); r1 = r * .62 * (1 - .86 * t); S.append((*p, rad, *e, r1)); p, rad = e, r1
    return S
def tufts(T, seed, n=26, size=(1.5, 2.6), ball=9., flat=.75, thin=.60, tone=(.25, .75), droop=0.):
    """가지 끝마다 잎 뭉치"""
    q = np.random.default_rng(seed); o = []
    for x, y, z, dx, dy, dz, lv in T:
        m = int(n * q.uniform(.6, 1.3)); d = q.normal(size=(m, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; r = ball * q.uniform(0, 1, m) ** .42 * q.uniform(.75, 1.2); c = np.stack([x + dx * ball * .4 + d[:, 0] * r, y + dy * ball * .4 + d[:, 1] * r * flat - droop * r, z + dz * ball * .4 + d[:, 2] * r], 1); nn = d * .85 * (1, 1.25, 1) + (0, .30, 0) + q.normal(0, .20, (m, 3)); nn /= np.linalg.norm(nn, axis=1)[:, None]; s = q.uniform(*size, m); tn = np.clip(q.normal(np.mean(tone), .09, m) + .20 * d[:, 1], 0, 1); o.append(np.c_[c, nn, s, s * thin * q.uniform(.7, 1.3, m), q.uniform(0, 3.14, m), tn])
    return np.concatenate(o) if o else np.zeros((0, 10))
def paint(S, Lf, pal, sun, sunc, amb, w, h, ox, oy, k=1., ss=3, dens=.55, bark=1., trans=.45, snow=0):
    """→ RGBA(빛 값, 0~1 가림) w×h칸. (ox, oy) = 뿌리 자리"""
    S, Lf = np.ascontiguousarray(np.array(S, np.float32).reshape(-1, 8)), np.ascontiguousarray(np.array(Lf, np.float32).reshape(-1, 10)); L = np.array(nv(sun), np.float32); o = np.zeros((h * ss, w * ss, 4), np.float32); f3 = lambda a: np.array(a, np.float32); p = f3(np.ravel(pal)); LIB.leafy(w * ss, h * ss, F(k * ss), F(ox * ss), F(oy * ss), len(S), pt(S), len(Lf), pt(Lf), pt(L), pt(f3(sunc)), pt(f3(amb)), pt(p), pt(f3([dens, bark, trans, snow, 0])), pt(o)); a = o[..., 3:]; a[int((oy + 2.2 * k) * ss):] = 0; r = cv2.resize(np.concatenate([o[..., :3] * a, a], -1), (w, h), interpolation=cv2.INTER_AREA); r[..., :3] /= np.maximum(r[..., 3:], 1e-3); return r
OAK = [(.018, .040, .012), (.060, .105, .022), (.190, .235, .050), (.050, .036, .026), (.200, .150, .105)]
def oak(seed, h=60, r=8, **kw):
    S, T = grow(seed, h, r, 5, .60, .10, (.66, .86), (2, 3), .20, .45); return S + roots(seed + 1, r), tufts(T, seed + 2, **{**dict(n=20, size=(1.3, 2.4), ball=9.5), **kw})

OAKF = [(.010, .044, .030), (.036, .110, .030), (.170, .245, .050), (.060, .036, .034), (.240, .155, .105)]      # 동화풍 활엽수: 청록 그늘 → 풀빛 → 꿀빛
def pads(seed, h=60, r=12, lv=3, n=300, ball=20, flat=.52, size=(1.2, 2.2), gnarl=.16, spread=.78, up=.12, twist=.07, root=8, **kw):
    """구름처럼 층층이 얹힌 잎 뭉치를 인 굽은 고목"""
    S, T = grow(seed, h, r, lv, spread, up, (.62, .84), (2, 3), gnarl, .40, twist=twist, **kw); T = [t for t in T if t[6] == 0]; return S + (roots(seed + 1, r, root, 2.6) if root else []), tufts(T, seed + 2, n, size, ball, flat, .72, (.35, .55))
def _un(a): return a / (np.linalg.norm(a, axis=1)[:, None] + 1e-9)
def fir(seed, h=120, r=4.2, tiers=14, spread=34, n=70, droop=.34, size=(.95, 1.7)):
    """전나무: 층층이 늘어진 가지 위에 바늘잎 뭉치"""
    q = np.random.default_rng(seed); S = [(0, 0, 0, r, 0, h * .5, 0, r * .62), (0, h * .5, 0, r * .62, 0, h, 0, .5)]; o = []
    for i in range(tiers):
        t = i / tiers; y = h * (.15 + .83 * t); R = (spread * (1 - t) ** .85 + 2.5) * q.uniform(.88, 1.12); m = int(9 * (1 - t) + 6); a0 = q.uniform(0, 6.28)
        for j in range(m):
            a = a0 + j * 6.283 / m + q.uniform(-.2, .2); R1 = R * q.uniform(.78, 1.15); d = np.array((np.cos(a), 0, np.sin(a))); tip = d * R1 + (0, y - R1 * droop * q.uniform(.7, 1.3), 0); S.append((0, y, 0, r * .30 * (1 - t) + .4, *tip, .3)); k = int(n * (.35 + .65 * R1 / spread)); s = q.uniform(.12, 1.04, k); w = R1 * .20 * (1.15 - s * .6); lat = np.stack([-np.full(k, d[2]), np.zeros(k), np.full(k, d[0])], 1); c = np.array((0, y, 0)) + s[:, None] * (tip - (0, y, 0)) + lat * (q.normal(0, .55, k) * w)[:, None] + np.stack([np.zeros(k), q.normal(0, .16, k) * w - .25 * w * np.abs(q.normal(0, 1, k)), np.zeros(k)], 1); nn = _un(d * .55 + (0, .75, 0) + q.normal(0, .22, (k, 3))); z = q.uniform(*size, k); o.append(np.c_[c, nn, z, z * .52, np.where(d[0] > 0, .35, 2.8) + q.uniform(-.4, .4, k), np.clip(.30 + .38 * s + q.normal(0, .08, k), 0, 1)])
    return S, np.concatenate(o)
def hang(T, seed, ln=(26, 64), n=5, step=1.5, size=(1.1, 1.9), sway=3., jit=7.):
    """가지 끝에서 늘어진 잎줄(버들·이끼)"""
    q = np.random.default_rng(seed); o = []
    for x, y, z, dx, dy, dz, lv in T:
        for _ in range(n):
            l = q.uniform(*ln); m = int(l / step); t = np.linspace(0, 1, m); a = q.uniform(0, 6.28); x0, z0, s = x + q.normal(0, jit), z + q.normal(0, jit), q.uniform(-1, 1) * sway; c = np.stack([x0 + s * t * t + .7 * np.sin(t * l * .5 + a), y - t * l, z0 + np.sin(t * 3 + a)], 1); nn = _un(np.stack([np.full(m, dx * .5) + q.normal(0, .3, m), np.full(m, .45), np.full(m, .55 + dz * .4)], 1)); k = q.uniform(*size, m) * (1.1 - .55 * t); o.append(np.c_[c, nn, k, k * .55, 1.57 + q.uniform(-.5, .5, m), np.clip(.62 - .30 * t + q.normal(0, .07, m), 0, 1)])
    return np.concatenate(o)
def willow(seed, h=58, r=11, ln=(30, 78), n=7): S, T = grow(seed, h, r, 4, .74, .16, (.62, .82), (2, 3), .16, .45, twist=.06); T = [t for t in T if t[6] == 0]; return S + roots(seed + 1, r, 8, 2.4), np.concatenate([tufts(T, seed + 2, 60, (1.0, 1.8), 12, .6, .7, (.5, .7)), hang(T, seed + 3, ln, n)])
def acacia3(seed, h=64, r=7, pad=15):
    z = np.random.default_rng(seed); S, T = grow(seed, h, r, 3, .92, .02, (.62, .80), (2, 3), .16, .55, twist=.08); T = [t for t in T if t[6] == 0]; y1 = max(t[1] for t in T); U = []
    for t in T: y = y1 - (y1 - t[1]) * .62; U += [(t[0] + a * pad * .9 + z.uniform(-3, 3), y + z.uniform(-1, 4) + (4 if a == 0 else 0), t[2] + z.uniform(-6, 6), 0, .3, 0, 0) for a in (-1, 0, 1)]
    return S + roots(seed + 1, r, 6, 1.8), tufts(U, seed + 2, 130, (.95, 1.8), pad, .30, .72, (.35, .55))
def bog(seed, h=58, r=15, moss=(16, 52), n=5, leaf=150): S, T = grow(seed, h, r, 3, .86, .06, (.64, .88), (2, 3), .26, .35, twist=.16); T = [t for t in T if t[6] == 0]; return S + roots(seed + 1, r, 9, 3.4), np.concatenate([tufts(T, seed + 2, leaf, (1.1, 2.0), 17, .48, .72, (.35, .5)), hang(T, seed + 3, moss, n, 1.4, (1.0, 1.7), 2., 11.)])      # 뒤틀린 늪나무
def dead3(seed, h=52, r=9, lv=5, spread=.66, gnarl=.22): S, T = grow(seed, h, r, lv, spread, .06, (.62, .82), (2, 3), gnarl, .32, twist=.12); return S + roots(seed + 1, r, 7, 2.2), np.zeros((0, 10))
def reed(seed, n=26, h=(18, 40), heads=4, wide=7., R=.95):
    """부들·갈대: 길고 가는 잎과 통통한 이삭"""
    q = np.random.default_rng(seed); o = []; S = []
    for _ in range(n):
        x, z, l, a = q.normal(0, wide), q.normal(0, wide * .6), q.uniform(*h), q.normal(0, .26); m = 7; t = np.linspace(.08, 1, m); bend = a * 1.4
        for u in t: o.append((x + np.sin(a) * l * u + bend * l * .25 * u * u, l * u * np.cos(a * .6), z, a * .8, .35, .8, l / m * .95, R * (1.25 - .7 * u), 1.57 - a - bend * .5 * u, .18 + .5 * u))
    for _ in range(heads): x, l, a, z = q.normal(0, wide * .8), q.uniform(h[1] * .8, h[1] * 1.12), q.normal(0, .10), q.uniform(0, 4); S += [(x, 0, z, .45, x + a * l, l, z, .4), (x + a * l * .80, l * .80, z, 1.7, x + a * l * .97, l * .97, z, 1.6)]
    return S or [(0, 0, 0, .01, 0, .1, 0, .01)], np.array(o)
def shrub(seed, n=170, k=1.): z = np.random.default_rng(seed); T = [(a * 15 + z.uniform(-2, 2), 4 + 8 * z.random() * (1 - abs(a) * .6), z.uniform(-6, 9), 0, .4, .2, 0) for a in np.linspace(-1.1, 1.1, 6)] + [(z.uniform(-9, 9), 13 + 3 * z.random(), z.uniform(-3, 5), 0, 1, 0, 0) for _ in range(2)]; return [(0, 0, 0, .1, 0, 1, 0, .1)], tufts(T, seed, n, (.85, 1.6), 9.5, .72, .72, (.35, .55))
