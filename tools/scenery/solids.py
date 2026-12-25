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
def arch_(x, y, z, w, h, d, mat=0, op=0, a=1.6): return pr('arch', (x, y, z), (w, h, d), mat, op, a=a)
def cathedral(k=1., seed=3):
    """무너진 성당: 장미창이 달린 정면, 부러진 쌍둥이 탑, 지붕이 내려앉은 긴 벽과 버팀벽. 재질 0 벽돌 1 매끈한 돌 2 창 속 빛 3 어둠"""
    q = np.random.default_rng(seed); b = dict(bump=(.5, .14)); B = lambda x, y, z, sx, sy, sz, m=0, op=0, rot=(0, 0, 0), rd=.3: pr('box', (x, y, z), (sx, sy, sz), m, op, rot, rd, **b); P = []
    P += [B(0, 34, 0, 24, 34, 8), pr('gable', (0, 67, 0), (25, 30, 8), 0, **b), pr('gable', (0, 69, 3), (27.5, 32, 6), 1), pr('gable', (0, 64.5, 9), (24, 28, 6), 0, 1)]      # 정면과 박공
    for sg, h, sp in ((-1, 92, 44), (1, 74, 0)):      # 쌍둥이 탑: 왼쪽은 뾰족지붕이 남고 오른쪽은 부러짐
        x = sg * 33; P += [B(x, h / 2, 1, 11, h / 2, 11)] + [B(x + a * 10.5, h * .46, 11.5, 2.2, h * .46, 3, 1) for a in (-1, 1)] + [B(x, y, 1, 12.6, 1.3, 12.6, 1) for y in (30, 58, h - 1.5)]
        P += [arch_(x, 36, 12, 3.4, 11, 4, 3, 1), arch_(x, h - 24, 12, 4.2, 11, 5, 2 if sp else 3, 1)]
        if sp: P += [pr('cone', (x, h, 1), (13, sp, 13), 1, a=1.02)] + [pr('cone', (x + a * 10, h, 1 + c * 10), (2.6, 13, 2.6), 1) for a in (-1, 1) for c in (-1, 1)] + [B(x, h + sp + 3, 1, .7, 5, .7, 1), B(x, h + sp + 4, 1, 3, .7, .7, 1)]
        else: P += [B(x + 6, h + 4, 4, 14, 14, 16, -1, 1, (.4, .3, .55)), B(x - 7, h - 1, 8, 5, 9, 12, -1, 1, (.2, .1, -.5))]
    P += [arch_(0, 0, 9, 13.5, 18, 5, 1), arch_(0, 0, 12, 10.5, 17, 5, 0, 1), arch_(0, 0, 11, 8.2, 16, 6, 3, 1), pr('ring', (0, 52, 9), (10.5, 1.9, 1), 1), pr('col', (0, 52, 9), (9.6, 5, 9.6), 2, 1, (0, 1.571, 0))] + [B(0, 52, 6.4, .7, 10, 1, 1, 0, (0, 0, t)) for t in np.arange(0, 3.1, .5236)] + [pr('ring', (0, 52, 7), (4, .8, 1), 1)]
    for i in range(5):      # 옆으로 늘어선 벽과 창, 버팀벽
        x = 56 + i * 21; h = (56, 50, 58, 38, 24)[i]; P += [B(x, h / 2, -6, 11, h / 2, 4), arch_(x, 14, -2, 5, 17 if i < 3 else 13, 7, 2 if i in (0, 2) else 3, 1), B(x, 26, -4, .6, 14, 1, 1), B(x + 10.4, h * .42, 0, 2.6, h * .42, 6, 1), pr('cone', (x + 10.4, h * .84, 0), (3.4, 12, 3.4), 1)]
    for x, y, r, t in ((66, 62, 13, .5), (88, 54, 10, .2), (112, 63, 13, .7), (128, 47, 13, .3), (148, 34, 13, .9), (150, 14, 9, .4)): P.append(B(x, y, -4, r, r, 16, -1, 1, (.3, .2, t)))
    P += sum([[pr('box', (q.uniform(30, 158), q.uniform(1, 4), q.uniform(8, 20)), (q.uniform(3, 7), q.uniform(2.4, 5), q.uniform(3, 6)), 0, 0, (q.uniform(0, 3), q.uniform(-.4, .4), q.uniform(-.4, .4)), .5, **b)] for _ in range(11)], [])
    return scale(P, k)
def scale(P, k, at=(0, 0, 0)):
    """조각 묶음을 k배로, at 자리로 옮김"""
    P = np.array(P, np.float32).reshape(-1, 24).copy(); P[:, 3:9] *= k; P[:, 3:6] += at; P[:, [12, 13, 15]] *= k; P[:, [14, 16]] /= k; P[P[:, 0] == 2, 18] *= k; return P
def isle(w, h, seed=1, mat=0, flat=1.):
    """떠 있는 바위섬(윗면 y = 0): 아래로 뾰족하게 부서진 밑동과 늘어진 바위 고드름"""
    q = np.random.default_rng(seed); d = w * .62; P = [pr('isle', (0, 0, 0), (w * .5, h * .55, d * .5), mat, 0, bump=(h * .07, 2.2 / h), edge=(h * .14, 2.6 / h), a=0, c=seed)]
    for i in range(7): a = q.uniform(-.36, .36); r = (.5 - abs(a)) * w * q.uniform(.30, .46); P.append(pr('cone', (a * w, -h * .16, q.uniform(-.15, .2) * d), (r, h * (1.05 - 1.6 * abs(a)) * q.uniform(.7, 1.), r * .8), mat, 2, (0, 0, np.pi), 0, (h * .05, 3.0 / h), (h * .12, 3.4 / h), 1.1, 0, seed + i))
    P += [pr('box', (0, -h * .035, 0), (w * .46, h * .03, d * .40), mat, 0, (0, 0, 0), h * .02, (h * .03, 3 / h), (h * .05, 3 / h))] if flat else []
    return P
def column(x, h, r, z=0., y=0., mat=0, broken=0., tilt=0., seed=1, cap_=1):
    """홈이 파인 돌기둥. broken = 꼭대기가 비스듬히 부러짐"""
    R = (0, 0, tilt); c, s_ = np.cos(tilt), np.sin(tilt); at = lambda b: (x - b * s_, y + b * c, z); b_ = dict(bump=(r * .07, 1.3 / r)); P = [pr('col', at(h / 2), (r, h / 2, r * .90), mat, 0, R, a=12, b=r * .12, edge=(r * .10, .5 / r), c=seed), pr('box', at(r * .22), (r * 1.42, r * .24, r * 1.42), mat, 0, R, r * .05, **b_), pr('col', at(r * .62), (r * 1.26, r * .20, r * 1.16), mat, 0, R)]
    if broken: P += [pr('box', at(h + r * .5), (r * 2.4, r * 1.5, r * 2.4), -1, 1, (.4, .25, tilt + broken), 0, (r * .22, .6 / r))]
    elif cap_: P += [pr('col', at(h - r * .6), (r * 1.05, r * .22, r * 1.3), mat, 0, R), pr('box', at(h - r * .16), (r * 1.5, r * .26, r * 1.5), mat, 0, R, r * .05, **b_)]
    return P
def citadel(k=1., seed=2):
    """마계 성채: 가시처럼 솟은 검은 첨탑들. 재질 0 검은 돌 1 불 켜진 창"""
    q = np.random.default_rng(seed); P = []; b = dict(bump=(.6, .12), edge=(1.4, .11))
    for x, z, r, h, t in ((0, 0, 8, 62, 46), (-15, 3, 6, 42, 34), (15, 3, 6, 47, 38), (-28, 0, 5, 26, 26), (28, 0, 5, 30, 28), (-8, -7, 5, 54, 34), (9, -8, 4.6, 57, 40), (-38, 2, 4, 12, 20), (38, 2, 4, 14, 20)):
        P += [pr('col', (x, h / 2, z), (r * 1.25, h / 2, r * .86), 0, a=6, b=r * .10, **b), pr('col', (x, h, z), (r * .9, r * .30, r * 1.22), 0), pr('cone', (x, h + r * .3, z), (r * 1.05, t, r * 1.05), 0, a=1.5)] + [pr('cone', (x + np.cos(a) * r * 1.1, h, z + np.sin(a) * r * 1.1), (r * .26, r * 1.5, r * .26), 0, 0, (0, 0, -np.cos(a) * .35), a=1.2) for a in np.arange(0, 6.2, 1.05)] + [arch_(x + a, h * c, z + r, r * .16, r * .55, r * .6, 1, 1) for a, c in ((-r * .3, .80), (r * .3, .62), (0, .42))]
    return scale(P + [pr('box', (0, 8, 0), (30, 9, 9), 0, 0, (0, 0, 0), 1, **b), arch_(0, 0, 10, 5, 8, 6, 1, 1)], k)
def pagoda(k=1., tiers=3, w=22, h=15):
    """물 건너 누각: 처마가 치켜 올라간 지붕을 층층이. 재질 0 나무 벽 1 기와 2 불 켜진 창 3 돌"""
    P = [pr('box', (0, 2.5, 0), (w * 1.35, 2.6, w * .9), 3, bump=(.4, .2)), pr('box', (0, 6, 0), (w * 1.18, 1.4, w * .8), 3)]; y = 7
    for i in range(tiers):
        a = w * (1 - .24 * i); b = h * (1 - .12 * i); P += [pr('box', (0, y + b / 2, 0), (a * .74, b / 2, a * .5), 0), pr('box', (0, y + b * .46, a * .46), (a * .66, b * .30, a * .06), 2)] + [pr('box', (x * a * .74, y + b / 2, a * .53), (.9, b / 2, .9), 0) for x in np.linspace(-1, 1, 5)] + [pr('box', (0, y + b * .10, a * .56), (a * .80, .8, .6), 0)]
        y += b; r = b * (.78 if i < tiers - 1 else 1.15); P += [pr('gable', (0, y - .4, 0), (a * 1.02, r, a * .60), 1), pr('box', (0, y - .2, 0), (a * 1.12, .9, a * .78), 1), pr('gable', (0, y + r * .1, a * .1), (a * .5, r * .95, a * .70), 1)] + [pr('cone', (s_ * a * 1.12, y - .8, a * .5), (1.6, 4.4, 1.6), 1, 0, (0, 0, -s_ * .62), a=1.) for s_ in (-1, 1)]; y += r * .52
    return scale(P + [pr('cone', (0, y + h * .30, 0), (1.3, 8, 1.3), 1), pr('ball', (0, y + h * .34, 0), (2, 2, 2), 1)], k)
def toro(k=1.):
    """돌등: 받침·기둥·불 켜진 화창·지붕돌"""
    return scale([pr('box', (0, 1.5, 0), (6, 1.8, 5.4), 0, rd=.5, bump=(.4, .2)), pr('col', (0, 9, 0), (2.4, 7, 2), 0, a=6, b=.2, bump=(.3, .2)), pr('box', (0, 16.6, 0), (5, 1.3, 4.6), 0, rd=.4), pr('box', (0, 21, 0), (3.7, 3.6, 3.4), 1), *[pr('box', (a * 3.6, 21, b * 3.4), (.7, 3.8, .7), 0) for a in (-1, 1) for b in (-1, 1)], pr('box', (0, 21, 3.4), (.5, 3.6, .5), 0), pr('cone', (0, 24.6, 0), (7.6, 6.4, 7), 0, a=1.5, bump=(.3, .2)), pr('ball', (0, 31, 0), (1.3, 1.7, 1.3), 0)], k)
