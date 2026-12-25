"""바위·비석·폐허·수정(입체로 깎아 그림 — carve3d.c). 자리는 (x 오른쪽, y 위, z 앞), 밑이 y=0"""
import os, ctypes, subprocess, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); SO = '/tmp/carve3d.so'
if not os.path.exists(SO) or os.path.getmtime(SO) < os.path.getmtime(HERE + '/carve3d.c'): subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', '-shared', '-fPIC', HERE + '/carve3d.c', '-o', SO, '-lm'], check=True)
LIB = ctypes.CDLL(SO); pt = lambda a: a.ctypes.data_as(ctypes.c_void_p); F = ctypes.c_float
KIND = dict(ball=0, box=1, col=2, gem=3, arch=4, gable=5, cone=6, ring=7, isle=8)
def pr(kind, p, s, mat=0, op=0, rot=(0, 0, 0), rd=0., bump=(0, .1), edge=(0, .1), a=0., b=0., c=0.): return [KIND[kind], op, mat, *p, *s, *rot, rd, *bump, *edge, a, b, c, 0, 0, 0, 0]
def mt(ty=0, c0=(.12, .11, .10), c1=(.34, .31, .28), em=(0, 0, 0), moss=0., brick=(9, 5), gl=0., snow=0., sp=.0): return [ty, *c0, *c1, *em, moss, *brick, gl, snow, sp]
def carve(P, M, w, h, ox, oy, sun, sunc, amb, pitch=.35, ss=3, moss=(.05, .09, .02), lamps=(), far=None):
    """→ RGBA(빛 값), 깊이. (ox, oy) = (0,0,0)이 놓이는 칸"""
    P, M = np.array(P, np.float32).reshape(-1, 24), np.array(M, np.float32).reshape(-1, 16); f3 = lambda a: np.array(a, np.float32); o, d = np.zeros((h, w, 4), np.float32), np.zeros((h, w), np.float32); lp = f3(lamps).reshape(-1, 8) if len(lamps) else np.zeros((1, 8), np.float32); far = far or max(w, h) * 1.2; LIB.carve3d(w, h, ss, F(ox), F(oy), F(pitch), len(P), pt(P), len(M), pt(M), pt(f3(sun)), pt(f3(sunc)), pt(f3(amb)), pt(f3(moss)), len(lamps), pt(lp), F(far), pt(o), pt(d)); return o, d
def rock(seed, w, h, d=None, mat=0, chunks=3, rough=1.):
    """바위 하나: 둥근 덩이 몇 개를 겹치고 넓은 면으로 깎음"""
    q = np.random.default_rng(seed); d = d or w * .8; P = []; m = min(w, h)
    for i in range(chunks): k = 1 if i == 0 else q.uniform(.45, .72); P.append(pr('box', (q.uniform(-.34, .34) * w * (i > 0), h * .20 * k, q.uniform(-.1, .36) * d * (i > 0)), (w * .44 * k, h * .70 * k, d * .42 * k), mat, 0 if i == 0 else 2, (q.uniform(-1.5, 1.5), q.uniform(-.30, .30), q.uniform(-.34, .34)), m * .30 * k, (m * .06 * rough, 1.7 / m), (m * .20 * rough, .95 / m), 1.5 if i else 0, 0, seed + i))
    return P
def tower(x, z, r, h, roof=0, mat=0, rm=1, y=0., win=2, flare=1.18):
    """둥근 탑: 몸통·처마·뾰족지붕(roof = 지붕 높이, 0이면 톱니 성벽)"""
    P = [pr('col', (x, y + h / 2, z), (r * 1.06, h / 2, r), mat), pr('col', (x, y + h, z), (r, r * .28, r * flare), mat)]
    if roof: P += [pr('cone', (x, y + h + r * .22, z), (r * 1.36, roof, r * 1.36), rm, a=1.12), pr('col', (x, y + h + r * .22 + roof, z), (r * .07, r * .5, r * .05), rm)]
    else: P += [pr('box', (x + np.cos(t) * r * 1.05, y + h + r * .42, z + np.sin(t) * r * 1.05), (r * .20, r * .24, r * .16), mat, 0, (-t + 1.57, 0, 0)) for t in np.arange(0, 6.28, .785)]
    for k in range(win): P.append(pr('arch', (x + (k % 2 - .5) * r * .5, y + h * (.80 - .30 * k), z + r), (r * .15, r * .30, r * .5), 2, 1, a=1.6))
    return P
def fairy_castle(k=1.):
    """먼 언덕 위의 동화 속 성: 탑이 층층이 솟음"""
    P = [pr('box', (0, 9, 0), (26, 9, 12), 0, rd=1), pr('box', (0, 20, -3), (16, 12, 9), 0, rd=1), pr('gable', (0, 31.5, -3), (17, 12, 9.4), 1)]; P += [pr('box', (x, 18.6, 11.4), (1.3, 1.5, 1), 0) for x in np.arange(-24, 25, 4.8)] + [pr('arch', (0, 0, 12), (4, 6, 4), 2, 1, a=1.5)]
    for a in ((-27, 9, 6, 26, 17), (27, 9, 6, 24, 16), (-15, 1, 5, 42, 18), (16, 0, 5.4, 48, 20), (2, -7, 6.4, 62, 25), (-7, -9, 3.6, 72, 17), (11, -9, 3, 66, 15), (-20, -4, 3.4, 36, 13), (23, -3, 3.2, 38, 13)): P += tower(*a[:2], a[2], a[3], a[4])
    return P
CASTLE_M = [mt(1, (.42, .38, .40), (.66, .60, .56), brick=(3.2, 2.0)), mt(0, (.10, .13, .30), (.20, .26, .52)), mt(0, (.9, .6, .2), (1, .8, .4), em=(2.2, 1.3, .4))]
def gems(seed, k=1., mat=0, base=1, n=6, spread=1., rough=1):
    """바위 틈에서 솟은 수정 무더기"""
    q = np.random.default_rng(seed); P = [pr('gem', (0, 17 * k, 0), (5.6 * k, 20 * k, 5.6 * k), mat, 0, (q.uniform(0, 1), 0, q.uniform(-.08, .08)), a=.68)]
    for i in range(n): s = 1 if i % 2 else -1; h = q.uniform(8, 14) * k; a = s * q.uniform(.22, .62) * spread; P.append(pr('gem', (s * q.uniform(5, 13) * k * spread, h * .72, q.uniform(-3, 9) * k), (q.uniform(2.6, 4.2) * k, h, q.uniform(2.6, 4.2) * k), mat, 0, (q.uniform(0, 1), 0, -a), a=.66))
    return P + (rock(seed + 9, 30 * k, 7 * k, 18 * k, base, 2) if base is not None else [])
def grave(kind, tilt=0., k=1., mat=0):
    """0 둥근 비석 1 돌 십자가 2 뾰족 비석 3 사당 4 부러진 비석"""
    r = (0, tilt * .4, tilt); b = dict(bump=(.55 * k, .20), edge=(.5 * k, .16)); P = []
    if kind in (0, 2, 4): P = [pr('arch', (0, 0, 0), (9.5 * k, (19 if kind == 0 else 21) * k, 3.2 * k), mat, 0, r, a=1.0 if kind == 0 else 1.7, **b), pr('arch', (0, 3 * k, 3.2 * k), (6.8 * k, 15 * k, .8 * k), mat, 1, r, a=1.0 if kind == 0 else 1.7)] + [pr('box', (0, (9 + 4.2 * j) * k, 2.7 * k), ((4.6 - j * .8) * k, .7 * k, .8 * k), mat, 1, r) for j in range(3)]; P += [pr('box', (7 * k, 28 * k, 0), (9 * k, 8 * k, 9 * k), mat, 1, (.2, .2, .7))] if kind == 4 else []
    elif kind == 1: P = [pr('box', (0, 20 * k, 0), (2.9 * k, 19 * k, 2.4 * k), mat, 0, r, .5, **b), pr('box', (0, 27 * k, 0), (10.5 * k, 2.9 * k, 2.4 * k), mat, 0, r, .5, **b), pr('ring', (0, 27 * k, 0), (6.4 * k, 1.1 * k, 1), mat, 0, r)]
    else: P = [pr('box', (0, 14 * k, 0), (17 * k, 14 * k, 15 * k), mat, 0, (0, 0, 0), .4, **b), pr('gable', (0, 27.5 * k, 0), (21 * k, 12 * k, 18 * k), mat, **b), pr('arch', (0, 0, 14 * k), (5.4 * k, 11 * k, 6 * k), mat + 1, 1, a=1.5), pr('box', (0, 1.4 * k, 0), (22 * k, 1.6 * k, 20 * k), mat, **b)] + [pr('col', (x * k, 14 * k, 17 * k), (2.1 * k, 13 * k, 1.8 * k), mat, a=8, b=.3 * k) for x in (-14, 14)]
    return P + ([pr('box', (0, 1.5 * k, 0), (13 * k, 2 * k, 6.5 * k), mat, 0, (0, 0, 0), .5, **b)] if kind != 3 else [])
def cap(seed, k=1.):
    """빛나는 버섯 무리(재질 0 갓, 1 대)"""
    q = np.random.default_rng(seed); P = []
    for a, h, r in ((-9, 11, 6), (9, 9, 5.2), (-1, 19, 9), (15, 5, 3.6), (4, 6, 4)): x, z = a * k, q.uniform(-2, 5) * k; P += [pr('col', (x, h * k * .5, z), (r * .24 * k, h * .5 * k, r * .20 * k), 1), pr('ball', (x, h * k, z), (r * k, r * .72 * k, r * k), 0), pr('ball', (x, (h - r * .62) * k, z), (r * .95 * k, r * .66 * k, r * .95 * k), 1, 1)]
    return P
