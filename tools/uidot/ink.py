"""UI 아이콘 도트 찍개(2026-12-25). 64칸 좌표로 부위를 적으면, 부위마다 둥근 높이를 만들어 왼쪽 위 빛을 받게 하고,
  원하는 칸 수(S)로 바로 찍음(줄여서 만들지 않음 → 작은 글자 옆 아이콘도 큰 그림도 한 칸이 화면 한 칸). 둘레 먹선은 늘 한 칸."""
import math, numpy as np, cairocffi as cairo
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf
hx = lambda c: [int(c[i:i + 2], 16) for i in (1, 3, 5)]
INK = hx('#1f1220')
R = {k: np.array([hx(c) for c in v.split()], np.uint8) for k, v in {
 'gold': '#4a2415 #7a4018 #ab661c #d8932c #f3b93c #ffdc66 #fff2a8 #fffdea',
 'brass': '#3a1f1c #5c3420 #865022 #b0752a #d49c3c #f0c45c #ffe594 #fff8d4',
 'steel': '#241f33 #3d3a52 #5d6078 #848ba0 #aab3c2 #ced6de #ebf0f2 #ffffff',
 'iron': '#17121d #272130 #3a3344 #504a5a #6a6574 #898592 #aeaab4 #d8d5da',
 'red': '#3d0a1c #6a1024 #9c1a2c #cc2c34 #ec4c44 #fb7a62 #ffac90 #ffe0d0',
 'fire': '#5c0f18 #96201a #cc3c1c #ee6420 #fd9030 #ffbc48 #ffe07a #fff8cc',
 'leaf': '#12291f #1a4428 #266230 #3a863a #5aaa44 #86ca56 #baE47c #ecf8bc'.lower(),
 'jade': '#082c30 #0e4543 #156257 #1f826e #33a287 #5cc3a2 #92dfc0 #d8fae8',
 'blue': '#141640 #1c2a68 #264696 #3468c4 #4a90e4 #72b8f6 #aadcff #e8f8ff',
 'sky': '#1c3a5c #28587e #3a7ea4 #56a4c8 #7cc6e2 #a8e0f2 #d2f2fa #f8ffff',
 'purple': '#1e0e3c #361a5e #542c88 #7844b2 #9c64d6 #c08cee #e0b8fc #f8e8ff',
 'pink': '#48142e #782246 #ac3a62 #d85c84 #f484a4 #ffaec2 #ffd2dc #fff2f4',
 'skin': '#4c2220 #7c3e30 #a85e42 #cf845a #eaa878 #f9c89c #ffe2c0 #fff6e6',
 'wood': '#22131a #3a2020 #56302a #744634 #946042 #b27e56 #cc9e74 #e6c49c',
 'bone': '#4a342e #75574a #a08066 #c6a888 #e2caa8 #f4e4c8 #fdf6e4 #ffffff',
 'paper': '#4c3428 #7a5a40 #aa8660 #d0ae82 #e8cca0 #f6e2be #fdf2da #fffdf4',
 'leather': '#26121a #44201e #663226 #8a4a2e #ac663a #c8864e #e0a86c #f4cc98',
 'ink': '#0e0912 #181019 #241a28 #342838 #483c4c #625668 #867a8c #b8b0bc',
 'snow': '#4a4a6e #6c7096 #949cba #b8c2d6 #d4dde8 #e9eff4 #f8fbfc #ffffff',
 'stone': '#231c2a #3a323f #544b56 #70666e #8d8387 #aba1a2 #c8c0bc #e6e0d8',
 'meat': '#35101a #5a1a1e #842a22 #ac4428 #cc6636 #e48c50 #f6b47a #ffdcae',
 'roast': '#5c1a12 #963414 #cc5a18 #ee8426 #fba83c #ffca62 #ffe69a #fffbe0',
 'flesh': '#5a1020 #8c1e30 #be3644 #e25860 #f4827e #fcaa9e #ffd0c2 #fff0e8',
 'slime': '#123428 #1c5438 #2c7c48 #46a658 #74cc68 #a4e684 #d2f8ae #f6ffe4',
 'earth': '#20131a #3a2420 #57382a #775036 #986e48 #b68e60 #d2b084 #ecd4ae',
 'black': '#0c0810 #120d17 #1a1320 #241b2a #30253a #44374e #64566e #94889c'}.items()}
L = np.array([-.48, -.66, .58])
class Ico:
    def __init__(s, S):
        s.S = S; s.q = max(5, 200 // S); s.N = S * s.q; s.k = s.N / 64; s.P = np.full((s.N, s.N), -1, np.int16); s.T = np.zeros((s.N, s.N), np.float32); s.ramps = []; s.seams = []
        s.Y, s.X = np.mgrid[0:s.N, 0:s.N].astype(np.float32); s.X = (s.X + .5) / s.k; s.Y = (s.Y + .5) / s.k; s.m = None
    # ── 자리(마스크) ──
    def _m(s, f):
        im = cairo.ImageSurface(cairo.FORMAT_A8, s.N, s.N); c = cairo.Context(im); c.scale(s.k, s.k); f(c); im.flush(); a = np.frombuffer(im.get_data(), np.uint8).reshape(s.N, im.get_stride())[:, :s.N]; return a > 127
    def path(s, d, closed=True, w=0, cap=1):
        """d = 점들. 점이 (x,y)면 직선, 'S'로 시작하면 부드러운 곡선(캣멀롬)"""
        smooth = d and d[0] == 'S'; p = [q for q in d if q != 'S']
        def f(c):
            if not smooth: c.move_to(*p[0]); [c.line_to(*q) for q in p[1:]]
            else:
                n = len(p); g = lambda i: p[i % n] if closed else p[max(0, min(n - 1, i))]; c.move_to(*p[0])
                for i in range(n if closed else n - 1): a, b, e, h = g(i - 1), g(i), g(i + 1), g(i + 2); c.curve_to(b[0] + (e[0] - a[0]) / 6, b[1] + (e[1] - a[1]) / 6, e[0] - (h[0] - b[0]) / 6, e[1] - (h[1] - b[1]) / 6, *e)
            if closed and not w: c.close_path(); c.fill()
            else:
                if closed: c.close_path()
                c.set_line_width(w); c.set_line_cap(cap); c.set_line_join(1); c.stroke()
        return s._m(f)
    def circ(s, x, y, r, ry=None, rot=0):
        a = math.radians(rot); dx, dy = s.X - x, s.Y - y; u, v = dx * math.cos(a) + dy * math.sin(a), -dx * math.sin(a) + dy * math.cos(a); return (u / r) ** 2 + (v / (ry or r)) ** 2 <= 1
    def ring(s, x, y, r, w, ry=None): return s.circ(x, y, r + w / 2, (ry or r) + w / 2) & ~s.circ(x, y, r - w / 2, (ry or r) - w / 2)
    def box(s, x, y, w, h, r=2): qx, qy = np.abs(s.X - x - w / 2) - (w / 2 - r), np.abs(s.Y - y - h / 2) - (h / 2 - r); return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) <= r
    def star(s, x, y, r, n=5, k=.46, rot=-90): return s.path([(x + (r if i % 2 == 0 else r * k) * math.cos(math.radians(rot + 180 * i / n)), y + (r if i % 2 == 0 else r * k) * math.sin(math.radians(rot + 180 * i / n))) for i in range(2 * n)])
    def heart(s, x, y, r): return s.path(['S', (x, y + r * .95), (x - r * .62, y + r * .34), (x - r, y - r * .2), (x - r * .74, y - r * .76), (x - r * .3, y - r * .74), (x, y - r * .38), (x + r * .3, y - r * .74), (x + r * .74, y - r * .76), (x + r, y - r * .2), (x + r * .62, y + r * .34)])
    def drop(s, x, y, r): return s.path(['S', (x, y - r * 1.5), (x + r * .55, y - r * .45), (x + r * .92, y + r * .3), (x + r * .6, y + r * .92), (x, y + r * 1.1), (x - r * .6, y + r * .92), (x - r * .92, y + r * .3), (x - r * .55, y - r * .45)])
    def text(s, ch, x, y, size, font='DejaVu Sans'):
        def f(c): c.select_font_face(font, 0, 1); c.set_font_size(size); e = c.text_extents(ch); c.move_to(x - e[2] / 2 - e[0], y - e[3] / 2 - e[1]); c.show_text(ch)
        return s._m(f)
    # ── 칠 ──
    def fill(s, m, ramp, r=6, b=.55, a=.55, g=0, spec=0, seam=1, on=None, sh=0, flat=False):
        """m 자리를 ramp로. r = 둥근 정도(칸), b = 밝기, a = 명암 세기, g = 아래로 갈수록 어두움, spec = 반짝, seam = 아래 부위 위에 먹선, on = 이 자리 안에서만, sh = 아래 부위에 드리운 그림자"""
        if on is not None: m = m & on
        if not m.any(): return m
        if sh: q = np.roll(m, (int(sh * s.k), int(sh * .5 * s.k)), (0, 1)) & ~m & (s.P >= 0); s.T[q] -= .16
        ys, xs = np.nonzero(m); p = 3; y0, y1, x0, x1 = max(0, ys.min() - p), ys.max() + p + 1, max(0, xs.min() - p), xs.max() + p + 1; mm = np.pad(m[y0:y1, x0:x1], 1)
        if flat: t = np.full(mm.shape, b, np.float32); d = None
        else:
            d = edt(mm) / s.k; u = np.clip(d / r, 0, 1); h = gf(r * np.sqrt(1 - (1 - u) ** 2), .5 * s.k); gy, gx = np.gradient(h, 1 / s.k); n = np.sqrt(1 + gx * gx + gy * gy); lam = (-gx * L[0] - gy * L[1] + L[2]) / n; t = b + a * (lam - .58)
            if spec: hv = L + [0, 0, 1]; hv = hv / np.linalg.norm(hv); t += spec * np.clip((-gx * hv[0] - gy * hv[1] + hv[2]) / n, 0, 1) ** 26
        t = t[1:-1, 1:-1]
        if g: yy = (s.Y[y0:y1, x0:x1] - ys.min() / s.k) / max(1e-3, (ys.max() - ys.min()) / s.k); t = t - g * (yy - .5)
        q = m[y0:y1, x0:x1]; s.T[y0:y1, x0:x1][q] = t[q]
        if ramp not in s.ramps or not seam: pass
        s.ramps.append(ramp); s.seams.append(seam); s.P[y0:y1, x0:x1][q] = len(s.ramps) - 1; s.m = m; return m
    def tone(s, m, dt, on=None):
        """칠한 자리의 밝기만 더하거나 뺌(무늬·패임·윤기)"""
        q = m & (s.P >= 0) if on is None else m & on; s.T[q] += dt
    def cut(s, m): s.P[m] = -1
    # ── 찍기 ──
    def out(s, line=True, pad=0):
        S, q = s.S, s.q; n = len(s.ramps); f = lambda a: a.reshape(S, q, S, q).transpose(0, 2, 1, 3).reshape(S, S, q * q); P, T = f(s.P), f(s.T); cnt = np.stack([(P == i).sum(-1) for i in range(n)], -1); cov = cnt.sum(-1); top = cnt.argmax(-1); ins = cov >= q * q * .5
        im = np.zeros((S, S, 4), np.uint8); tn = np.zeros((S, S))
        for i in range(n):
            z = ins & (top == i); w = P == i; mean = (T * w).sum(-1) / np.maximum(w.sum(-1), 1); tn[z] = mean[z]
        idx = np.clip((tn * 8).astype(int), 0, 7); e = np.zeros((S, S), bool); pk = np.where(ins, top, -1); pp = np.pad(pk, 1, constant_values=-1)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            nb = pp[1 + dy:S + 1 + dy, 1 + dx:S + 1 + dx]; sm = np.array([0] + [v for v in s.seams])[nb + 1]; e |= (nb > pk) & ins & (sm > 0) & (S >= 22)
        idx[e] = np.maximum(0, np.minimum(idx[e] - 3, 1))
        for i, r in enumerate(s.ramps): z = ins & (top == i); im[z, :3] = R[r][idx[z]]
        im[ins, 3] = 255
        if line:
            p = np.pad(ins, 1); o = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~ins; im[o] = [*INK, 255]
        return im
