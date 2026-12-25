"""전투 배경을 처음부터 도트로 그리는 붓통(2026-12-25 "지형을 위아래로 더 넓게 다시 그려서 맵을 넓게 사용해줘", "고품질로 직접 그려줘").
판은 960×540칸(파일은 2배 1920×1080, 화면에서는 한 칸이 1.33px). 흐림·번짐 없이 칸마다 색을 골라 찍고, 풀잎·나뭇잎은 한 장씩 뒤에서 앞으로 겹침. 장면은 <배경>.py"""
import os, ctypes, subprocess, numpy as np, cv2
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); SO = '/tmp/brush.so'
if not os.path.exists(SO) or os.path.getmtime(SO) < os.path.getmtime(HERE + '/brush.c'): subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', HERE + '/brush.c', '-o', SO, '-lm'], check=True)
LIB = ctypes.CDLL(SO); ptr = lambda a: a.ctypes.data_as(ctypes.c_void_p)
W, H = 960, 540; KEY = (255, 0, 255); hx = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float); cl = lambda x, a=0., b=1.: np.clip(x, a, b)
sm = lambda x, a, b: cl((x - a) / (b - a)) ** 2 * (3 - 2 * cl((x - a) / (b - a)))
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
def fbm(seed, sx, sy=None, oct=4, w=W, h=H, gain=.5):
    """부드러운 무늬 −1~1. sx·sy = 가장 큰 결의 크기(칸)"""
    g = np.random.default_rng(seed); sy = sy or sx; o = np.zeros((h, w), np.float32); a = 1
    for _ in range(oct): gw, gh = int(w / sx) + 4, int(h / sy) + 4; o += a * cv2.resize(g.normal(size=(gh, gw)).astype(np.float32), (int(gw * sx) + 1, int(gh * sy) + 1), interpolation=cv2.INTER_CUBIC)[:h, :w]; a *= gain; sx, sy = max(1.3, sx / 2), max(1.3, sy / 2)
    return o / (np.abs(o).max() + 1e-6)
def pick(v, cols, lo=0., hi=1.):
    """값 0~1 → 색판에서 고름(단계가 또렷함)"""
    i = np.clip(((np.asarray(v) - lo) / (hi - lo) * len(cols)).astype(int), 0, len(cols) - 1); return np.array([hx(c) for c in cols])[i]
def mix(a, b, t): return '#%02x%02x%02x' % tuple(int(round(p)) for p in hx(a) * (1 - t) + hx(b) * t)
def fine(cols, n=2):
    """색판 단계 사이에 중간색을 넣음"""
    o = []
    for a, b in zip(cols, cols[1:]): o += [mix(a, b, k / n) for k in range(n)]
    return o + [cols[-1]]
class Layer:
    """따로 그린 뒤 먹선을 둘러 얹는 판"""
    def __init__(s, w=W, h=H, key=True): s.w, s.h = w, h; s.a = np.zeros((h, w, 3), np.uint8); s.a[:] = KEY if key else 0
    m = property(lambda s: ~((s.a[..., 0] == 255) & (s.a[..., 1] == 0) & (s.a[..., 2] == 255)))
    def blades(s, q): q = np.ascontiguousarray(q, np.float32).reshape(-1, 12); LIB.blades(ptr(s.a), s.w, s.h, len(q), ptr(q))
    def leaves(s, q): q = np.ascontiguousarray(q, np.float32).reshape(-1, 11); LIB.leaves(ptr(s.a), s.w, s.h, len(q), ptr(q))
    def poly(s, pts, c, on=None):
        k = np.zeros((s.h, s.w), np.uint8); cv2.fillPoly(k, [np.round(np.array(pts, float) * 16).astype(np.int32)], 1, shift=4); k = k > 0
        if on is not None: k &= on
        if c is not None: s.a[k] = hx(c) if isinstance(c, str) else c[k]
        return k
    def put(s, m, c): s.a[m] = hx(c) if isinstance(c, str) else c[m]
    def over(s, o, line=None, dx=0, dy=0):
        """o를 이 판 위에 얹음. line = 둘레 먹선 색"""
        m = o.m; a = o.a
        if line is not None: e = cv2.dilate(m.astype(np.uint8), np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], np.uint8)) > 0; a = a.copy(); a[e & ~m] = hx(line); m = e
        ys, xs = np.nonzero(m); Y_, X_ = ys + int(dy), xs + int(dx); k = (Y_ >= 0) & (Y_ < s.h) & (X_ >= 0) & (X_ < s.w); s.a[Y_[k], X_[k]] = a[ys[k], xs[k]]
    def image(s, k=2): return Image.fromarray(s.a).resize((s.w * k, s.h * k), 0)
def curve(P, n=24):
    P = np.array(P, float); q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(q) - 2):
        for t in np.linspace(0, 1, n, endpoint=False): a, b, c, d = q[i - 1:i + 3]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o + [P[-1]])
def near_line(P, w=W, h=H):
    """줄까지의 거리와 줄 위의 자리(0~1)"""
    L = curve(P); m = np.full((h, w), 255, np.uint8); d = np.full((h, w), 1e9, np.float32); u = np.zeros((h, w), np.float32); y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    for i, (a, b) in enumerate(zip(L, L[1:])): v = b - a; t = cl(((x - a[0]) * v[0] + (y - a[1]) * v[1]) / (v @ v + 1e-6)); q = np.hypot(x - a[0] - t * v[0], (y - a[1] - t * v[1]) * 1.7); k = q < d; d[k] = q[k]; u[k] = (i + t[k]) / (len(L) - 1)
    return d, u
class Ground:
    """위에서 비스듬히 본 땅. far = 먼 끝 y, 크기는 멀수록 작게(s0→s1)"""
    def __init__(s, far, s0=.60, s1=1.14, tilt=.5): s.far = far; t = cl((np.arange(H) - far) / (H - far)); s.k = (s0 + (s1 - s0) * t).astype(np.float32); s.v = np.cumsum(1 / (s.k * tilt)) * (np.arange(H) >= far); s.v -= s.v[int(far)]; s.S = np.repeat(s.k[:, None], W, 1); s.U = (X - W / 2) / s.S; s.V = np.repeat(s.v[:, None], W, 1).astype(np.float32); s.t = np.repeat(t[:, None], W, 1).astype(np.float32)
    def tex(s, seed, su, sv=None, oct=4):
        """땅에 붙은 무늬(원근대로 눌림)"""
        w, h = int(W / s.k[int(s.far)]) + 40, int(s.v[-1]) + 20; n = fbm(seed, su, sv, oct, w, h); return cv2.remap(n, (s.U + w / 2).astype(np.float32), s.V.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    def cells(s, seed, size, sv=None, jit=.42, warp=None):
        """땅에 붙은 조각들(돌판·갈라진 땅): 번호, 틈까지의 거리(세계 칸), 조각 가운데 기준 자리"""
        g = np.random.default_rng(seed); sv = sv or size; w, h = W / s.k[int(s.far)] / 2 + size * 3, s.v[-1] + sv * 3; xs, ys = np.arange(-w, w, size), np.arange(-sv * 3, h, sv); P = np.array([(x + (size / 2 if j % 2 else 0) + g.uniform(-jit, jit) * size, (y + g.uniform(-jit, jit) * sv) * size / sv) for j, y in enumerate(ys) for x in xs], np.float32); U, V = s.U.copy(), s.V * size / sv
        if warp is not None: U = U + warp[0]; V = V + warp[1]
        U, V = np.ascontiguousarray(U, np.float32), np.ascontiguousarray(V, np.float32); i = np.zeros((H, W), np.int32); a, b = np.zeros((H, W), np.float32), np.zeros((H, W), np.float32); LIB.voro(W, H, ptr(U), ptr(V), len(P), ptr(P), ctypes.c_float(size), ptr(i), ptr(a), ptr(b)); return i, (b - a) / 2, (U - P[i, 0]) / size, (V - P[i, 1]) / size
def outline(m): return (cv2.dilate(m.astype(np.uint8), np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], np.uint8)) > 0) & ~m
def lit(cols, t): return hx(cols[int(cl(t * len(cols), 0, len(cols) - 1))])
# ---- 나무와 덤불: 잎을 한 장씩
def crown(L, blobs, R, seed, leaf=(2.4, 4.2), dens=.34, light=(-.42, -.90), contrast=1.):
    """잎 뭉치들. blobs [(x, y, r)…] 뒤에서 앞 순서. R = 잎 색(어두움 → 밝음). 잎은 뭉치 가운데에서 바깥으로 뻗고, 뭉치마다 윗면이 밝고 밑이 깊게 어두움"""
    g = np.random.default_rng(seed); B = np.array(blobs, float); c0 = B[:, :2].mean(0); ex = np.abs(B[:, :2] - c0).max(0) + B[:, 2].mean() + 1; li = np.array(light); yy, xx = np.mgrid[0:L.h, 0:L.w]
    for x, y, r in blobs:
        L.put(np.hypot(xx - x, yy - y) < r * .97, R[0]); n = int(r * r * dens * 11 / np.mean(leaf) ** 1.5); a, k = g.uniform(0, 2 * np.pi, n), np.sqrt(g.uniform(0, 1, n)); lx, ly = np.cos(a) * k, np.sin(a) * k; gx, gy = (x + lx * r - c0[0]) / ex[0], (y + ly * r - c0[1]) / ex[1]
        t = .47 + contrast * (.40 * (lx * li[0] + ly * li[1]) + .27 * (gx * li[0] + gy * li[1])) + g.normal(0, .085, n); t = np.maximum(t, np.where(k < .84, .10, 0)); s_ = g.uniform(*leaf, n) * (.75 + .25 * (1 - k)); an = np.arctan2(ly + .25, lx) + g.normal(0, .5, n); q = []
        for i in np.argsort(-ly + .25 * k): q.append([x + lx[i] * r * 1.04, y + ly[i] * r * 1.04, s_[i], s_[i] * g.uniform(.44, .62), an[i], *lit(R, t[i]), *lit(R, t[i] - .20)])
        m = max(3, int(n * .10)); b, e = g.uniform(np.pi * 1.05, np.pi * 1.75, m), g.uniform(.25, .88, m)      # 볕 받는 윗잎
        for p, w in zip(b, e): q.append([x + np.cos(p) * w * r, y + np.sin(p) * w * r, np.mean(leaf) * .95, np.mean(leaf) * .5, g.uniform(-1, 1), *lit(R, .74 + .16 * contrast * (gy.mean() * li[1] + .5) + g.uniform(0, .12)), *lit(R, .55)])
        L.leaves(q)
def limb(L, P, w0, w1, R, seed=1, bark=1.):
    """줄기·가지: 왼쪽이 밝고 결이 세로로 흐름"""
    C = curve(P, 14); g = np.random.default_rng(seed); n = len(C) - 1; best = np.full((L.h, L.w), 1e9, np.float32); S_ = np.zeros((L.h, L.w), np.float32); T_ = np.zeros((L.h, L.w), np.float32); x0, x1, y0, y1 = [int(v) for v in (C[:, 0].min() - w0, C[:, 0].max() + w0, C[:, 1].min() - w0, C[:, 1].max() + w0)]; x0, y0, x1, y1 = max(0, x0), max(0, y0), min(L.w, x1 + 2), min(L.h, y1 + 2)
    if x1 <= x0 or y1 <= y0: return
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32); b, ss, tt = best[y0:y1, x0:x1], S_[y0:y1, x0:x1], T_[y0:y1, x0:x1]; ln = 0
    for i, (a, c) in enumerate(zip(C, C[1:])): d = c - a; l = np.hypot(*d) + 1e-6; u = cl(((xx - a[0]) * d[0] + (yy - a[1]) * d[1]) / l ** 2); e = np.hypot(xx - a[0] - u * d[0], yy - a[1] - u * d[1]); k = e < b; nx, ny = -d[1] / l, d[0] / l; sg = -1 if nx * -.8 + ny * -.5 < 0 else 1; b[k] = e[k]; ss[k] = (((xx - a[0]) * nx + (yy - a[1]) * ny) * sg)[k]; tt[k] = (ln + u * l)[k]; ln += l
    wd = (w0 + (w1 - w0) * tt / ln) / 2; m = b < wd; v = .46 + .40 * ss / (wd + .01) + bark * .17 * np.sin(ss * 2.1 + 1.6 * np.sin(tt * .17 + seed)) + .10 * np.sin(tt * .9 + ss * 1.3 + seed); L.a[y0:y1, x0:x1][m] = pick(v, R)[m]
def tree(L, x, y, k, R, BK, seed=1, spread=1., tall=1., blobs=None, **kw):
    """둥근 활엽수. (x, y) = 뿌리, k = 크기(1이면 키 약 150칸)"""
    g = np.random.default_rng(seed); P = lambda a, b: (x + a * k * spread, y - b * k * tall); r = lambda v: v * k
    for a in (-1, 1, -.45, .55): limb(L, [P(a * 5, 7), P(a * 13, 1.5), P(a * 23, -3 + 2 * abs(a))], r(7), r(1.6), BK, seed + 3)
    limb(L, [P(0, -1), P(-1.5, 28), P(2, 62), P(0, 92)], r(21), r(8), BK, seed)
    for a, h0, h1 in ((-1, 44, 82), (1, 50, 86), (-.6, 60, 104), (.7, 64, 108)): limb(L, [P(0, h0), P(a * 16, h0 + 16), P(a * 38, h1)], r(8), r(2.4), BK, seed + 5)
    b = blobs or [(-34, 84, 21), (36, 86, 21), (-50, 102, 22), (50, 104, 22), (0, 92, 25), (-30, 118, 25), (31, 118, 25), (0, 114, 29), (-15, 138, 22), (17, 139, 21)]; crown(L, [(P(p + g.uniform(-3, 3), q)[0], P(0, q + g.uniform(-3, 3))[1], c * k * (spread + tall) / 2) for p, q, c in b], R, seed, **kw)
def bush(L, x, y, k, R, seed=1, wide=1.4, **kw):
    g = np.random.default_rng(seed); b = [(x + a * 13 * k * wide + g.uniform(-2, 2), y - h * k, r * k) for a, h, r in ((-1.1, 7, 8), (1.1, 7, 8), (-.55, 13, 10), (.6, 12, 10), (0, 10, 12), (0, 18, 9))]; crown(L, b, R, seed, **kw); m = np.mgrid[0:L.h, 0:L.w][0] > y + 1; L.a[m] = KEY if False else np.where(L.m[m][:, None], L.a[m], L.a[m])
def cloud(L, x, y, k, seed, R=('#8db6dd', '#a9c9e8', '#c6dcf0', '#dfebf5', '#f3f7fa', '#ffffff', '#fffdf4'), up=1, wide=1.):
    """뭉게구름: 큰 덩이 뒤에서 작은 덩이 앞으로, 덩이마다 왼쪽 위가 희고 밑은 그늘(up=-1이면 밑에서 불빛을 받음)"""
    q = np.random.default_rng(seed); o = Layer(); B = []
    for a in np.linspace(-1, 1, 13): h = (1 - abs(a) ** 1.7) * 24 * k * q.uniform(.7, 1.15); B += [(x + a * 50 * k * wide + q.uniform(-4, 4) * k, y - h, q.uniform(9, 14) * k * (1.1 - .6 * abs(a))), (x + a * 52 * k * wide, y - h * .45, q.uniform(8, 12) * k * (1.1 - .5 * abs(a)))]
    B.sort(key=lambda b: b[1]); w = 1.6 * fbm(seed, 9)
    for bx, by, r in B: e = np.hypot(X - bx, Y - by) + w; z = (e < r) & (Y < y + 3 * k + w); t = 1.12 - np.hypot(X - bx + r * .38, Y - by + up * r * .5) / (r * 1.45) - .34 * (sm(Y, y - 20 * k, y + 5 * k) if up > 0 else 1 - sm(Y, y - 30 * k, y + 2 * k)); o.put(z, pick(t, R))
    L.over(o)
# ---- 바위
def stone(L, x, y, w, h, R, seed=1, line='#1c1a22', moss=None, flat=.0):
    """각진 바윗돌: 면마다 빛이 다름(왼쪽 위에서). (x, y) = 밑 가운데"""
    g = np.random.default_rng(seed); n = 11; a = np.linspace(0, 2 * np.pi, n, endpoint=False) + g.uniform(-.22, .22, n); rr = g.uniform(.86, 1.10, n); P = np.stack([x + np.cos(a) * rr * w / 2, y - h * .46 + np.sin(a) * rr * h * .52], 1); P[:, 1] = np.minimum(P[:, 1], y + g.uniform(-.8, .8, n)); k = np.zeros((L.h, L.w), np.uint8); cv2.fillPoly(k, [np.round(P * 16).astype(np.int32)], 1, shift=4); m = k > 0
    if not m.any(): return m
    ys, xs = np.nonzero(m); f = max(4, int(3 + w * h / 90)); c = np.stack([g.uniform(-.5, .5, f) * w + x, y - g.uniform(0, 1, f) * h], 1); d = np.hypot(xs[:, None] - c[:, 0], (ys[:, None] - c[:, 1]) * 1.2); o = np.sort(d, 1); i = d.argmin(1); q = (c[i] - [x, y - h / 2]) / [w / 2, h / 2]; v = .46 - .20 * q[:, 0] - .34 * q[:, 1] + g.normal(0, .07, f)[i] + .10 * ((xs - x) / w * -.6 - (ys - y + h / 2) / h) + g.normal(0, .035, len(xs)); v = np.where(o[:, 1] - o[:, 0] < .75, v - .16, v); L.a[ys, xs] = pick(v, R)
    if moss: z = (v > .55) & (np.sin(xs * .9 + seed) + np.sin(ys * 1.3 + xs * .4) > .35); L.a[ys[z], xs[z]] = hx(moss)
    if line: L.a[outline(m)] = hx(line)
    return m
# ---- 원래 배경의 성문·차원문(같은 디자인)을 잘게 다시 찍음
def carve(name, pts, colors=48, band=5):
    """원래 배경(1920×1080 자리)에서 다각형 안의 물건을 떼어 이 판의 칸으로 다시 찍음. 가장자리는 그림의 경계에 맞춤"""
    im = np.asarray(Image.open(f'{ROOT}/public/assets/bg/bg-{name}.jpg').convert('RGB')); h, w = im.shape[:2]; k = np.zeros((h, w), np.uint8); cv2.fillPoly(k, [np.array(pts, np.int32)], 1); e = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * n + 1, 2 * n + 1)); inn, out = cv2.erode(k, e(band * 2)), cv2.dilate(k, e(band)); x0, y0, bw, bh = cv2.boundingRect(k); sl = slice(max(0, y0 - 40), y0 + bh + 40), slice(max(0, x0 - 40), x0 + bw + 40); q = np.full((h, w), cv2.GC_BGD, np.uint8); q[out > 0] = cv2.GC_PR_BGD; q[k > 0] = cv2.GC_PR_FGD; q[inn > 0] = cv2.GC_FGD; z = q[sl].copy(); cv2.grabCut(im[sl][..., ::-1].copy(), z, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK); m = np.zeros((h, w), np.uint8); m[sl] = (z == 1) | (z == 3); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, e(2)); n, lb, st, _ = cv2.connectedComponentsWithStats(m); m = (lb == 1 + st[1:, 4].argmax()).astype(np.uint8)
    x0, y0, bw, bh = cv2.boundingRect(m); x0 -= x0 % 2; y0 -= y0 % 2; c = im[y0:y0 + bh, x0:x0 + bw]; m = m[y0:y0 + bh, x0:x0 + bw]; ow, oh = (c.shape[1] + 1) // 2, (c.shape[0] + 1) // 2; a = cv2.resize(c, (ow, oh), interpolation=cv2.INTER_AREA).astype(np.float32); a = np.clip(a + .8 * (a - cv2.GaussianBlur(a, (0, 0), 1.1)), 0, 255).astype(np.uint8); m = cv2.resize(m * 255, (ow, oh), interpolation=cv2.INTER_AREA) > 127; o = np.asarray(Image.fromarray(a).quantize(colors, method=2, dither=0).convert('RGB')).copy(); o[~m] = KEY; return o, m, (x0 // 2, y0 // 2)
def landmark(name, kind, colors=44):
    import json
    b = json.load(open(ROOT + '/public/data/battlefield.json'))['landmarks'][name][kind]; art = Image.open(f'{ROOT}/public/assets/bg/bg-{name}.jpg').convert('RGB'); k = art.width / 1280; im = art.crop([int(v * k) for v in (b['x'], b['y'], b['x'] + b['w'], b['y'] + b['h'])]); al = Image.open(f'{ROOT}/public/assets/bg/lm/{name}-{kind}.png').convert('RGBA').getchannel('A'); w, h = round(b['w'] * .75), round(b['h'] * .75)
    a = cv2.resize(np.asarray(im), (w, h), interpolation=cv2.INTER_AREA).astype(np.float32); a = np.clip(a + .75 * (a - cv2.GaussianBlur(a, (0, 0), 1.1)), 0, 255).astype(np.uint8); m = np.asarray(al.resize((w, h), Image.BOX)) > 128; q = Image.fromarray(a).quantize(colors, method=2, dither=0).convert('RGB'); o = np.asarray(q).copy(); o[~m] = KEY; return o, m, b
def save(L, name, castle, portal, out='/tmp/bg'):
    """그림과, 성문·차원문이 놓인 자리(전투에서 그 둘만 밝게 다시 그림)를 함께 남김"""
    import json
    os.makedirs(out, exist_ok=True); L.image().save(f'{out}/{name}.png'); [Image.fromarray(m.astype(np.uint8) * 255).save(f'{out}/{name}-{k}.png') for k, m in (('castle', castle), ('portal', portal))]; json.dump({}, open(f'{out}/{name}.json', 'w')); print(name)
