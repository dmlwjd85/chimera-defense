"""실제 같은 먼 풍경·물건 + 손으로 찍은 땅과 세 갈래 길을 한 장으로. 빛 값(linear)으로 만든 것들을 한 번에 필름 밝기 → 도트로 옮김"""
from scene import *; from scene import carve as paint_carve; from vista import vista, film, rays, dots, kuwahara, fable, edges; from woods import *; from solids import carve, pr, mt, rock, tower, fairy_castle, CASTLE_M, gems, grave, cap, cathedral, scale, isle, column, citadel, arch_, pagoda, toro; import woods
def crisp(x, a, k=.75):
    """가림(a) 안에서만 결을 또렷하게"""
    w = lambda s: cv2.GaussianBlur(x * a[..., None], (0, 0), s) / np.maximum(cv2.GaussianBlur(a, (0, 0), s), 1e-3)[..., None]; return np.clip(x + k * (x - w(1.0)) + .30 * k * (x - w(3.0)), 0, 1)
class Epic(Scene):
    """tone = (밝기, 진하기, 대비). sun = 가까운 물건이 받는 해 방향(x 오른쪽, y 위, z 보는 쪽)"""
    def __init__(s, art, far=178, seed=11, sun=(-.62, .60, .48), sunc=(4.0, 3.1, 2.2), amb=(.46, .62, .90), tone=(.62, 1.14, 1.08), haze=(.6, .7, .85), wob=(3, 2), cast=(.95, -.34, .72)): super().__init__(art, far, seed, wob); s.sun, s.sunc, s.amb, s.tone, s.hz = sun, sunc, amb, tone, np.array(haze, np.float32); s.put_, s.fab, s.cast, s.tint, s.lit = [], {}, cast, (.34, .42, .62), np.zeros((H, W), np.float32)      # tint = 그림자 색, lit = 스스로 빛나서 그늘지지 않는 자리
    def back(s, lin, z=None, k=.8, brush=2, line=.42, mute=None):
        """먼 풍경: 붓 자국 → 동화 색 → 산등성이 먹선"""
        x = film(np.nan_to_num(lin, nan=0., posinf=9.), *s.tone); x = kuwahara(x, brush) if brush else x; x = fable(crisp(x, np.ones(x.shape[:2], np.float32), k), **s.fab); e = edges(z) & (~mute if mute is not None else True) if z is not None else None      # mute = 먹선을 긋지 않을 자리
        if e is not None: x[e] = x[e] * line + np.array([.10, .06, .18], np.float32) * (1 - line) * .8
        s.bg = x; s.L.a[:x.shape[0]] = (np.clip(s.bg, 0, 1) * 255).astype(np.uint8)
    def prop(s, y, o, x0, y0, fog=0., k=.75, tone=None, cast=None, root=None, on=None, brush=True, line=.30):
        """o = RGBA 빛 값, (x0, y0) = 왼쪽 위 칸, y = 앞뒤 순서. fog = 먼 안개에 섞이는 정도. cast = (옆으로, 뒤로, 진하기) 땅에 지는 그림자"""
        cx, cy = int(x0 + o.shape[1] / 2), int(y)
        if not s.allow and 0 <= cx < W and 0 <= cy < H and s.arena[cy, cx] > .5: return      # 싸우는 자리에는 물건을 안 놓음(다리·돌등성이만)
        a = o[..., 3]; c = o[..., :3] * (1 - fog) + s.hz * fog; x = film(c, *(tone or s.tone)); x = kuwahara(np.where(a[..., None] > .3, x, cv2.blur(x, (3, 3))), 1) if brush else x; x = fable(crisp(x, a, k), **s.fab); m = a > .46; e = m & ~(cv2.erode(np.pad(m, 1).astype(np.uint8), np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], np.uint8))[1:-1, 1:-1] > 0); x[e] = x[e] * line + np.array([.09, .05, .16], np.float32) * (1 - line) * .8; s.put_.append((y, x, a, int(round(x0)), int(round(y0)), s.cast if cast == 1 else cast, root if root is not None else o.shape[0] - 2, on))
    def tree(s, x, y, S, Lf, pal, k=1., pad=(120, 210), fog=0., cast=1, line=.30, **kw):
        w, h = int(pad[0] * 2 * k), int((pad[1] + 14) * k); o = woods.paint(S, Lf, pal, s.sun, s.sunc, s.amb, w, h, w / 2, h - 12 * k, k, **kw); s.prop(y, o, x - w / 2, y - h + 12 * k, fog, .40, cast=cast, root=int(h - 12 * k), line=line)
    def solid3(s, x, y, P, M, w, h, base=8, fog=0., cast=1, pitch=.42, lamps=(), k=.75, line=.30, on=None, **kw): o, _ = carve(P, M, w, h, w / 2, h - base, s.sun, s.sunc, s.amb, pitch, lamps=lamps, **kw); s.prop(y, o, x - w / 2, y - h + base, fog, cast=cast, root=h - base, k=k, line=line, on=on)
    def rock3(s, x, y, w, h, seed, M, fog=0.): s.solid3(x, y, rock(seed, w, h), M, int(w * 1.9) + 8, int(h * 2.3) + 12, int(h * .62) + 5, fog)
    def gates(s, cy=342, py=366, dx=(0, 3), colors=52):
        """성문·차원문(같은 디자인) + 땅에 지는 그림자"""
        super().gates(cy, py, dx, colors)
        for P, y, r in ((CASTLE, cy, 0), (PORTAL, py, 1)): _, m, _ = paint_carve(s.art, P[s.art], colors); h, w = m.shape; s.gsh = getattr(s, 'gsh', []) + [(m.astype(np.float32), W - w + dx[1] if r else dx[0], y - h, h - (14 if r else 10))]
    def shadow_on(s, alpha, x0, y0, root, cast):
        """물건 모양이 해 반대쪽 땅에 눕는 그림자"""
        kx, ky, d = cast; h, w = alpha.shape; alpha = alpha.copy(); alpha[root + 1:] = 0; M = np.float32([[1, -kx, x0 + kx * root], [0, ky, y0 + root - ky * root]]); m = cv2.warpAffine(alpha.astype(np.float32), M, (W, H), flags=cv2.INTER_LINEAR); m = np.maximum(m, cv2.warpAffine(alpha.astype(np.float32), np.float32([[1, 0, x0 + 1], [0, .10, y0 + root * .90 + 1]]), (W, H)) * .9); return np.round(cl(m * 1.2) * 2) / 2 * d
    def finish(s, colors=88, dither=.5, light=None, ground=None):
        """땅 위에 그림자를 지우고(어둡게), 물건을 뒤에서 앞으로 얹고, 풍경과 물건을 같은 색판의 도트로"""
        g = s.L.a.astype(np.float32) / 255; h0 = s.bg.shape[0]; bgm = np.zeros((H, W), bool); bgm[:h0] = ~s.gm[:h0]; x = g.copy(); x[:h0][bgm[:h0]] = s.bg[bgm[:h0]]; real = bgm.copy(); sh = np.zeros((H, W), np.float32); P_ = sorted(s.put_, key=lambda t: t[0])
        for y, c, a, x0, y0, cast, root, on in P_:
            if cast: sh = np.maximum(sh, s.shadow_on(a, x0, y0, root, cast))
        for a, x0, y0, root in getattr(s, 'gsh', []): sh = np.maximum(sh, s.shadow_on(a, x0, y0, root, (s.cast[0], s.cast[1], s.cast[2] * .9)) * (1 - .8 * sm(cv2.GaussianBlur(s.arena, (0, 0), 5), .05, .8)))      # 성문·차원문 그림자는 싸우는 자리에서 옅어짐
        tint = np.array(s.tint, np.float32); q = (sh * s.gm * ~bgm * (1 - s.lit))[..., None]; x = x * (1 - q) + x * tint * q; s.sh = sh; its = [(y, 0, i) for i, (y, *_) in enumerate(P_)] + [(y, 1, i) for i, (y, _) in enumerate(s.items)]; occ = np.zeros((H, W), bool)
        for y, kind, i in sorted(its):
            if kind: s.L.a[:] = (x * 255 + .5).astype(np.uint8); b0 = s.L.a.copy(); s.items[i][1](); d = (b0 != s.L.a).any(-1); x[d] = s.L.a[d].astype(np.float32) / 255; real[d] = False; occ |= d; continue
            _, c, a, x0, y0, _, _, on = P_[i]; h, w = a.shape; X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(W, x0 + w), min(H, y0 + h)
            if X1 <= X0 or Y1 <= Y0: continue
            sl = slice(Y0, Y1), slice(X0, X1); m = a[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0] > .46; m = m if on is None else m & on[sl]; t = x[sl]; t[m] = c[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0][m]; real[sl] |= m; occ[sl] |= m
        s.items = []; s.occ = occ
        if light is not None: x2 = np.clip(light(x), 0, 1).astype(np.float32); x = np.where(real[..., None], x2, np.round(x2 * 63) / 63)
        d, _ = dots(x, colors, dither, 0., mask=real); s.L.a[:] = np.where(real[..., None], d, (np.clip(x, 0, 1) * 255 + .5).astype(np.uint8)); s.real = real

    def bushes(s, L_, pals, **kw):
        for i, (x, y, k) in enumerate(L_): S, Lf = shrub(i + 1); s.tree(x, y, S, Lf, pals[i % len(pals)], k, (36, 34), dens=.7, **kw)
    def reeds3(s, L_, pal, **kw):
        for i, (x, y, k) in enumerate(L_): S, Lf = reed(50 + i, **kw); s.tree(x, y, S, Lf, pal, k, (34, 52), dens=.25, bark=.3)
    def rocks(s, L_, M, seed=40):
        for i, (x, y, w, h) in enumerate(L_): s.rock3(x, y, w, h, seed + i, M)
    def gem3(s, L_, M, glow=None, spread=1.):
        for i, (x, y, k) in enumerate(L_): s.solid3(x, y, gems(20 + i, k, spread=spread), M, int(66 * k) + 8, int(58 * k) + 10, int(13 * k) + 4)
def halo(x, L_, c, a=.5, steps=6):
    """빛무리(단계가 또렷한 고리). L_ = (x, y, 반지름)…"""
    for i, (px, py, r) in enumerate(L_): d = np.hypot(X - px, Y - py) / r + .08 * fbm(int(px + py) + 3, 7); t = np.ceil(cl(1 - d) * steps) / steps; x = x + np.array(c, np.float32) * (t ** 1.4 * a)[..., None] * (1 - x)
    return x

def stars(lin, z, seed=1, n=520, c=(.55, .75, 1.3), top=150, thr=.05):
    """별: 구름이 옅은 하늘에만"""
    q = np.random.default_rng(seed); h, w = z.shape; g = lin.max(-1)
    for _ in range(n):
        x, y, r = q.integers(2, w - 2), int(top * q.uniform(0, 1) ** 1.15), q.random()
        if y > 1 and z[y, x] > 9e5 and g[y, x] < thr: k = .5 if r < .6 else 1.4 if r < .92 else 3.4; lin[y, x] += np.array(c) * k; (r > .955) and [lin.__setitem__((y + b, x + a), lin[y + b, x + a] + np.array(c) * .7) for a, b in ((-1, 0), (1, 0), (0, -1), (0, 1))]
    return lin
def moon(lin, z, x, y, r, c=(.62, .80, 1.05), glow=(.10, .22, .60), k=1., seed=5, bite=None):
    """둥근달: 바다(그늘진 무늬)와 달무리. bite = (dx, dy) 그믐달로 가리는 자리"""
    h, w = z.shape; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); d = np.hypot(xx - x, yy - y); sky = (z > 9e5)[..., None]; lin = lin + np.array(glow, np.float32) * k * ((np.maximum(0, 1 - d / (r * 5.5)) ** 2.4) * 1.3 + np.maximum(0, 1 - np.maximum(0, d - r) / (r * .9)) ** 2 * .9)[..., None] * (.35 + .65 * sky)
    f = fbm(seed, r * .9, None, 4, w, h) * .55 + fbm(seed + 1, r * .34, None, 3, w, h) * .30; t = np.clip(.86 + .55 * f - .30 * ((xx - x) * .5 + (yy - y) * .6) / r, .28, 1.2); m = (d < r)[..., None] & sky
    if bite: m = m & (np.hypot(xx - x - bite[0], yy - y - bite[1]) > r * .98)[..., None]
    return np.where(m, np.array(c, np.float32) * (t ** 1.7)[..., None], lin)

def sun(lin, z, x, y, r, c=(6., 3.8, 1.5), glow=(1.5, .62, .18), k=1.):
    """지는 해: 둥근 해와 둘레로 퍼지는 빛(산 앞으로는 옅게)"""
    h, w = z.shape; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); d = np.hypot(xx - x, yy - y); sky = (z > 9e5)[..., None]; lin = lin + np.array(glow, np.float32) * k * (np.maximum(0, 1 - d / (r * 14)) ** 2.6 * .8 + np.maximum(0, 1 - np.maximum(0, d - r) / (r * 1.8)) ** 2 * .9)[..., None] * (.40 + .60 * sky); return np.where((d < r)[..., None] & sky, np.array(c, np.float32), lin)

def maelstrom(cx, cy, h=200, seed=5, twist=3.0, flat=1.8, cols=((.012, .002, .010), (.085, .008, .022), (.42, .045, .050), (1.25, .30, .12), (3.2, 1.5, .70)), core=34, k=1.):
    """소용돌이 하늘: 뭉게구름 결을 눈(cx, cy) 쪽으로 감아 돌리고, 눈에서 새는 빛으로 구름 턱을 밝힘"""
    N = 1024; q = np.random.default_rng(seed); T = np.zeros((N, N), np.float32); a = .5
    for o in range(6): m = 6 * 2 ** o; g = q.random((m, m)).astype(np.float32); g = np.pad(g, 2, mode='wrap'); f = N / m; g = cv2.resize(g, None, fx=f, fy=f, interpolation=cv2.INTER_CUBIC); p = int(2 * f); T += a * (1 - np.abs(2 * g[p:p + N, p:p + N] - 1) * 1.9); a *= .55
    T = (T - T.mean()) / T.std(); y, x = np.mgrid[0:h, 0:W].astype(np.float32); dx, dy = x - cx, (y - cy) * flat; r = np.hypot(dx, dy) + 1e-3; th = np.arctan2(dy, dx)
    def dens(r_, th_): t = th_ + twist * np.exp(-r_ / 190); return sum(w * cv2.remap(T, np.mod(r_ * np.cos(t) * a_ + 300 + 170 * a_, N - 1).astype(np.float32), np.mod(r_ * np.sin(t) * a_ + 400, N - 1).astype(np.float32), cv2.INTER_LINEAR) for w, a_ in ((.85, 1.1), (.40, 2.7))) + .75 * np.cos(2 * (t + 1.1 * np.log(r_ / 60 + .5)))
    d = dens(r, th); near = np.exp(-r / 170); e = d - dens(np.maximum(1, r * .95 - 2), th); e2 = d - dens(np.maximum(1, r * .88 - 5), th); v = .22 + .08 * d + (.34 * np.clip(e, -.5, .9) + .20 * np.clip(e2, -.7, 1.2)) * (.34 + .9 * near) + .42 * near; v = np.clip(v, 0, .999) * (len(cols) - 1); C = np.array(cols, np.float32); i = np.clip(v.astype(int), 0, len(cols) - 2); f = (v - i)[..., None]; o = C[i] * (1 - f) + C[i + 1] * f
    return (o + np.array(cols[-1], np.float32) * (np.exp(-(r / core) ** 2) * 1.1 + .10 * np.exp(-r / 110))[..., None]).astype(np.float32) * k
