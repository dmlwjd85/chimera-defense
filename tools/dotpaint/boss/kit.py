"""보스 원화(도감 카드·컷신 그림) → 도트 한 장. 보스마다 다른 것은 <보스>_still.py에 적고, 여기는 함께 쓰는 손
  원화에서 부위를 다각형으로 따고(가장자리는 그림의 먹선에 맞춰 다듬음) → 물감(색 갈래)마다 밝기 단계로 나눠 칸을 채움 → 먹선·눈·이빨은 따로 찍음"""
import os, numpy as np, cv2
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as gf, label, binary_dilation, binary_erosion, binary_fill_holes
Z = float(os.environ.get('DOT_Z', 1.6))      # 도트 촘촘하기(2026-12-25 "도트 크기가 너무 큰데?"): 좌표·굵기는 예전 큰 칸(1) 그대로 적고, 실제로는 한 칸을 1.6칸으로 더 잘게 찍음
MID = {}      # 색 단계 사이에 넣은 중간색 {중간색: (색, 색)} — 난이도 옷을 바꿀 때도 같은 중간으로
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')
hexrgb = lambda c: [int(c[i:i + 2], 16) for i in (1, 3, 5)]
def spline(pts, n=10, closed=False):
    p = np.array(pts, float); q = np.vstack([p[-1], p, p[:2]]) if closed else np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); o = []
    for i in range(1, len(q) - 2):
        for u in np.linspace(0, 1, n, endpoint=False): a, b, c, d = q[i - 1:i + 3]; o.append(.5 * ((2 * b) + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u ** 3))
    if not closed: o.append(p[-1])
    return np.array(o)
class Art:
    """box = 원화에서 잘라 볼 자리(x0,y0,x1,y1), view = 그 자리를 몇 배로 보고 좌표를 적었는지. 좌표는 모두 '본 그림' 칸"""
    def __init__(s, src, box, view, mirror=False, K=4):      # mirror: True = 뒤집되 좌표는 원래 그림에서 읽음, 'seen' = 뒤집은 그림에서 읽음
        im = Image.open(os.path.join(ROOT, src)).convert('RGB').crop(box); s.K = K; s.v = view; s.w, s.h = im.width, im.height; s.mir = mirror is True; im = im.transpose(0) if mirror else im
        s.C = np.asarray(im.resize((im.width * K, im.height * K), Image.LANCZOS)).astype(np.float32); s.H, s.W = s.C.shape[:2]
    def pt(s, pts):
        p = np.array(pts, float) / s.v      # mirror면 좌표는 뒤집기 전 그림에서 읽은 것
        if s.mir: p[..., 0] = s.w - p[..., 0]
        return p * s.K
    def poly(s, pts, smooth=False):
        q = np.zeros((s.H, s.W), np.uint8); p = s.pt(pts); p = spline(p, 8, True) if smooth else p; cv2.fillPoly(q, [np.round(p).astype(np.int32)], 1); return q > 0
    def snap(s, m, band=2.2, it=4):
        """다각형 가장자리를 원화의 경계에 맞춤(원화 px로 ±band 안에서만)"""
        r = max(1, int(band * s.K)); e = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * n + 1, 2 * n + 1)); u = m.astype(np.uint8); inn, out = cv2.erode(u, e(r)), cv2.dilate(u, e(r)); g = np.full(m.shape, cv2.GC_BGD, np.uint8); g[out > 0] = cv2.GC_PR_BGD; g[u > 0] = cv2.GC_PR_FGD; g[inn > 0] = cv2.GC_FGD
        ys, xs = np.nonzero(out); a = slice(max(0, ys.min() - 60), ys.max() + 60), slice(max(0, xs.min() - 60), xs.max() + 60); z = g[a].copy(); cv2.grabCut(s.C[a].astype(np.uint8), z, None, np.zeros((1, 65)), np.zeros((1, 65)), it, cv2.GC_INIT_WITH_MASK); o = np.zeros_like(m); o[a] = (z == 1) | (z == 3); o = cv2.morphologyEx(o.astype(np.uint8), cv2.MORPH_OPEN, e(3)); return cv2.morphologyEx(o, cv2.MORPH_CLOSE, e(5)) > 0
class Grid:
    """도트 판. cell = 원화 몇 px가 도트 한 칸인지"""
    def __init__(s, art, mask, cell, pal, pad=4, top=0, left=0):      # top·left = 그림 위·왼쪽으로 더 둘 칸(불꽃·뿔을 새로 그릴 때)
        s.a = art; s.s1 = cell * art.K; s.st = s.s1 / Z; s.SS = 6; ys, xs = np.nonzero(mask); s.x0 = xs.min() - (pad + left) * s.s1; s.y0 = ys.min() - (pad + top) * s.s1; s.w = int(np.ceil((xs.max() - xs.min()) / s.st + (2 * pad + left) * Z)); s.h = int(np.ceil((ys.max() - ys.min()) / s.st + (2 * pad + top) * Z))
        gx = s.x0 + (np.arange(s.w * s.SS) + .5) * s.st / s.SS; gy = s.y0 + (np.arange(s.h * s.SS) + .5) * s.st / s.SS; s.MX, s.MY = np.meshgrid(gx.astype(np.float32), gy.astype(np.float32)); s.pal = pal; s.k = np.full((s.h, s.w), -1); s.own = np.full((s.h, s.w), -1)
        s.X, s.Y = np.meshgrid((np.arange(s.w) + .5) / Z, (np.arange(s.h) + .5) / Z)
    RGB = property(lambda s: np.array([hexrgb(c) for c in s.pal], np.uint8))
    def mid(s, i, j):
        """두 색 사이의 중간색 번호(없으면 색판에 더함)"""
        if i == j: return i
        a, b = s.pal[i], s.pal[j]; c = '#%02x%02x%02x' % tuple((x + y + 1) // 2 for x, y in zip(hexrgb(a), hexrgb(b)))
        if c not in s.pal: s.pal.append(c); MID[c] = (a, b)
        return s.pal.index(c)
    def rich(s, ramp, cut):
        """색 단계 사이마다 중간색을 하나씩: 원화의 부드러운 명암을 살림"""
        r, q = [ramp[0]], []
        for i, t in enumerate(cut): d = .24 * min(([t - cut[i - 1]] if i else []) + ([cut[i + 1] - t] if i + 1 < len(cut) else []) or [t * .5]); r += [s.mid(ramp[i], ramp[i + 1]), ramp[i + 1]]; q += [t - d, t + d]
        return r, q
    def cells(s, f, i=cv2.INTER_LINEAR): return cv2.remap(f.astype(np.float32), s.MX, s.MY, i, borderValue=0).reshape(s.h, s.SS, s.w, s.SS).transpose(0, 2, 1, 3).reshape(s.h, s.w, s.SS ** 2)
    def cov(s, m): return s.cells(m.astype(np.float32)).mean(-1)
    def at(s, pts): return (s.a.pt(pts) - [s.x0, s.y0]) / s.s1      # 본 그림 칸 → 도트 칸(소수)
    def pcov(s, pts, smooth=False):
        S = 8; p = s.at(pts); p = spline(p, 8, True) if smooth else p; im = np.zeros((s.h * S, s.w * S), np.uint8); cv2.fillPoly(im, [np.round(p * S * Z).astype(np.int32)], 1); return im.reshape(s.h, S, s.w, S).mean((1, 3))
    def paint(s, m, mats, own, lines=.42, sharp=1.1, bil=9, th=.5):
        """m = 원화 자리. mats = [(색 갈래를 고르는 함수(rgb)->bool, [어두운 색 … 밝은 색], [경계 밝기…])]. 갈래는 칸 안에서 가장 많은 것"""
        a = s.a; C = a.C; L = C @ np.array([.35, .45, .2], np.float32); Lb = cv2.bilateralFilter(L, 7, 14, 4); cv = s.cov(m); ins = cv >= th; w = s.cells(m.astype(np.float32)); r, g, b = C[..., 0], C[..., 1], C[..., 2]; left = m.copy(); V = []
        for f, ramp, cut in mats: q = f(r, g, b, L) & left; left &= ~q; V.append(s.cells(q.astype(np.float32)))
        Vs = np.stack([v.sum(-1) for v in V], -1); best = Vs.argmax(-1); out = np.full((s.h, s.w), -1)
        for i, (f, ramp, cut) in enumerate(mats):
            ramp, cut = s.rich(ramp, cut); v = V[i]; n = v.sum(-1); mean = (s.cells(np.where(m, Lb, 0)) * v).sum(-1) / np.maximum(n, 1e-3); have = (n > .5) & ins; wt = gf(have.astype(float), 2.2 * Z); low = gf(np.where(have, mean, 0), 2.2 * Z) / np.maximum(wt, 1e-3); t = mean + sharp * (mean - low); o = np.array(ramp)[np.digitize(t, cut)]; z = ins & (best == i) & (n > .5); out[z] = o[z]
        out[ins & (out < 0)] = 0; s.k[ins] = out[ins]; s.own[ins] = own; return ins
    def darkline(s, m, lim, frac=.5, col=0):
        """원화의 먹선: 칸의 frac 넘게 어두우면 먹색"""
        L = s.a.C @ np.array([.35, .45, .2], np.float32); q = s.cov(m & (L < lim)); z = (q >= frac) & (s.k >= 0); s.k[z] = col; return z
    def stamp(s, pts, col, line=None, thr=.45, smooth=True, on=None):
        """다각형(본 그림 칸)을 색으로 찍음. line = 둘레 한 칸 색, on = 이 자리 위에만"""
        k = s.pcov(pts, smooth) >= thr
        if on is not None: k &= on
        if line is not None: e = binary_dilation(k) & ~k & ((s.k >= 0) if on is None else on); s.k[e] = line
        s.k[k] = col; return k
    def disc(s, x, y, r, col, line=None, ry=None, thr=.45): t = np.linspace(0, 2 * np.pi, 24, endpoint=False); return s.stamp([(x + r * np.cos(v), y + (ry or r) * np.sin(v)) for v in t], col, line, thr, False)
    def rib(s, pts, w0, w1, cols, on, line=None, n=12):
        """굵기가 변하는 줄(날개뼈·주름). cols = (밝은 위쪽, 가운데, 어두운 아래쪽)"""
        ln = spline(s.at(pts), n); best = np.full(s.k.shape, 1e9); ny = np.zeros(s.k.shape); uu = np.zeros(s.k.shape); X, Y = s.X, s.Y; m = len(ln) - 1
        for i in range(m):
            a, b = ln[i], ln[i + 1]; d = b - a; u = np.clip(((X - a[0]) * d[0] + (Y - a[1]) * d[1]) / (d @ d + 1e-9), 0, 1); px, py = X - a[0] - u * d[0], Y - a[1] - u * d[1]; q = np.hypot(px, py); z = q < best; best[z] = q[z]; ny[z] = (px * .5 + py * .87)[z]; uu[z] = (i + u[z]) / m
        wd = (w0 + (w1 - w0) * uu) / 2; k = (best <= wd) & on
        if line is not None: e = (best <= wd + 1.2 / Z) & ~k & on & (ny > 0); s.k[e] = line
        s.k[k] = np.select([ny < -.34 * wd, ny < .34 * wd], [cols[0], cols[1]], cols[2])[k]; return k
    def seam(s, front, col=0, over=None):
        """앞에 있는 부위 둘레 한 칸을 뒤 부위 위에 먹선으로"""
        e = binary_dilation(front) & ~front & (s.k >= 0)
        if over is not None: e &= over
        s.k[e] = col
    def tidy(s, n=2, keep=()):
        o = s.k
        for _ in range(n):
            nb = np.stack([np.roll(o, d, (0, 1)) for d in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1))]); lone = (o >= 0) & ~np.isin(o, keep) & ~(nb[:4] == o).any(0) & ((nb == o).sum(0) < 2)
            for a, b in zip(*np.nonzero(lone)):
                z = nb[:, a, b]; z = z[z >= 0]
                if len(z): o[a, b] = np.bincount(z).argmax()
    def outline(s, col=0):
        lb, n = label(s.k >= 0, np.ones((3, 3)))
        if n > 1: c = np.bincount(lb.ravel()); c[0] = 0; s.k[c[lb] < c.max()] = -1
        i = s.k >= 0; p = np.pad(i, 1); e = i & ~(p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]); s.k[e] = col; return e
    def put(s, x, y, rows, CH):
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch != '_': s.k[(s.Y >= y + j) & (s.Y < y + j + 1) & (s.X >= x + i) & (s.X < x + i + 1)] = -1 if ch == '.' else CH.index(ch)
    def image(s, k=None): k = s.k if k is None else k; im = np.zeros((*k.shape, 4), np.uint8); q = k >= 0; im[q, :3] = s.RGB[k[q]]; im[q, 3] = 255; return Image.fromarray(im)
def streak(g, seed=1, wide=9., flow=None, rough=.55):
    """결 무늬(-1~1): flow = 결을 가로지르는 자리(칸마다 값). 연기·물·털처럼 흐르는 것에"""
    r = np.random.default_rng(seed); n = gf(r.normal(size=g.k.shape), (6 * Z, 2.2 * Z)); n /= np.abs(n).max(); f = gf(r.normal(size=g.k.shape), (3.5 * Z, .55 * Z)); f /= np.abs(f).max(); t = g.X if flow is None else flow
    return np.clip(np.sin(t * 2 * np.pi / wide + 3 * n) * (1 - rough) + f * rough * 1.6 + n * .3, -1, 1)
def view(im, s, bg=(92, 140, 88), grid=0):
    b = Image.new('RGBA', im.size, (*bg, 255)); b.paste(im, (0, 0), im); b = b.resize((im.width * s, im.height * s), 0)
    if grid:
        d = ImageDraw.Draw(b)
        for x in range(0, im.width, grid): d.line((x * s, 0, x * s, b.height), fill=(255, 255, 255, 60)); d.text((x * s + 1, 0), str(x), fill=(255, 255, 0))
        for y in range(0, im.height, grid): d.line((0, y * s, b.width, y * s), fill=(255, 255, 255, 60)); d.text((0, y * s + 1), str(y), fill=(255, 255, 0))
    return b.convert('RGB')
