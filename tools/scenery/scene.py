"""스테이지 배경의 뼈대: 하늘·먼 풍경은 장면마다, 땅·세 갈래 길·성문·차원문·물건 겹치기는 여기서 같은 방법으로.
성문에서 차원문까지 위·가운데·아래 세 갈래 길 — 전투의 세 줄(뒷줄·가운데·앞줄)이 이 길 위에 섬(public/data/battlefield.json ground·feetBottom)"""
from paint import *
PATH = [(60, 334), (150, 328), (262, 339), (384, 323), (500, 333), (620, 321), (730, 335), (850, 329), (940, 333)]
UP = [(170, 326), (226, 282), (316, 248), (460, 236), (596, 246), (708, 274), (790, 316)]; DN = [(176, 336), (236, 380), (330, 414), (470, 428), (612, 418), (716, 386), (800, 344)]
CASTLE = {'forest-2': [(0, 396), (285, 398), (285, 470), (268, 482), (268, 690), (262, 705), (220, 742), (110, 762), (60, 742), (0, 712)], 'forest-3': [(0, 346), (302, 344), (302, 455), (288, 472), (290, 736), (262, 740), (215, 742), (98, 782), (70, 770), (0, 752)],
 'stage-4': [(0, 470), (14, 468), (18, 362), (302, 362), (302, 440), (288, 452), (310, 455), (350, 440), (424, 436), (424, 620), (300, 650), (290, 686), (168, 730), (106, 740), (0, 756)], 'stage-5': [(0, 414), (310, 412), (310, 500), (292, 520), (292, 735), (304, 740), (304, 764), (230, 772), (140, 800), (110, 808), (60, 820), (0, 790)],
 'stage-6': [(0, 250), (87, 256), (90, 292), (108, 292), (110, 266), (183, 270), (185, 296), (200, 296), (202, 278), (253, 282), (254, 372), (236, 392), (284, 400), (290, 430), (330, 440), (350, 480), (420, 500), (446, 540), (500, 575), (500, 640), (400, 650), (300, 660), (240, 690), (228, 706), (205, 716), (92, 730), (40, 745), (0, 745)], 'stage-8': [(0, 434), (270, 440), (272, 505), (254, 520), (254, 728), (210, 740), (204, 768), (100, 786), (80, 770), (0, 725)],
 'stage-9': [(0, 192), (352, 215), (352, 300), (336, 330), (336, 735), (270, 742), (262, 745), (110, 792), (0, 800)], 'stage-10': [(0, 254), (368, 254), (368, 350), (354, 370), (354, 680), (320, 690), (256, 700), (250, 715), (122, 745), (118, 770), (70, 790), (40, 806), (0, 806)],
 'stage-11': [(48, 360), (48, 320), (66, 280), (272, 300), (272, 360), (256, 372), (256, 660), (250, 690), (300, 700), (304, 725), (366, 760), (366, 780), (250, 840), (220, 848), (190, 840), (60, 730), (20, 740), (0, 700), (0, 470), (40, 380)], 'stage-12': [(0, 440), (60, 424), (282, 422), (282, 505), (262, 520), (262, 718), (272, 722), (272, 765), (200, 780), (120, 800), (66, 818), (24, 830), (20, 520), (0, 512)]}
PORTAL = {'forest-2': [(1464, 736), (1500, 716), (1592, 700), (1614, 676), (1614, 612), (1634, 600), (1664, 640), (1682, 600), (1662, 500), (1690, 460), (1704, 440), (1740, 420), (1762, 393), (1790, 396), (1812, 434), (1846, 436), (1866, 450), (1878, 520), (1908, 560), (1919, 580), (1919, 876), (1860, 886), (1800, 880), (1700, 866), (1640, 850), (1600, 820), (1520, 792), (1510, 770), (1470, 748)],
 'forest-3': [(1500, 745), (1560, 725), (1590, 690), (1562, 650), (1570, 625), (1600, 640), (1610, 590), (1598, 540), (1630, 500), (1640, 440), (1646, 400), (1660, 388), (1690, 420), (1712, 370), (1734, 340), (1770, 372), (1800, 400), (1830, 378), (1868, 372), (1880, 420), (1870, 470), (1900, 520), (1919, 560), (1919, 830), (1860, 840), (1780, 830), (1660, 845), (1640, 830), (1560, 800), (1500, 780)],
 'stage-4': [(1478, 680), (1540, 640), (1552, 550), (1570, 545), (1590, 500), (1600, 480), (1636, 500), (1660, 440), (1650, 400), (1636, 350), (1646, 305), (1670, 370), (1690, 400), (1714, 330), (1750, 312), (1790, 330), (1800, 380), (1806, 330), (1830, 380), (1850, 370), (1866, 310), (1876, 370), (1866, 430), (1880, 500), (1900, 450), (1908, 440), (1904, 500), (1919, 520), (1919, 790), (1850, 800), (1800, 815), (1760, 780), (1700, 770), (1640, 760), (1560, 735), (1500, 726), (1510, 700)],
 'stage-5': [(1462, 785), (1500, 750), (1540, 735), (1610, 715), (1580, 690), (1554, 680), (1540, 660), (1560, 660), (1548, 622), (1580, 640), (1604, 680), (1600, 600), (1604, 540), (1576, 490), (1600, 470), (1618, 500), (1630, 440), (1690, 420), (1700, 395), (1730, 388), (1760, 410), (1790, 440), (1820, 420), (1836, 380), (1842, 440), (1830, 480), (1870, 500), (1880, 560), (1894, 620), (1890, 690), (1919, 720), (1919, 850), (1890, 860), (1820, 885), (1760, 870), (1700, 888), (1690, 870), (1760, 830), (1640, 820), (1500, 815), (1560, 780)],
 'stage-6': [(1400, 745), (1480, 720), (1560, 690), (1620, 660), (1600, 600), (1602, 520), (1616, 470), (1616, 420), (1640, 360), (1650, 310), (1672, 320), (1690, 400), (1710, 330), (1722, 260), (1740, 240), (1760, 280), (1780, 340), (1800, 330), (1830, 290), (1850, 268), (1860, 330), (1888, 370), (1870, 440), (1890, 500), (1880, 560), (1919, 590), (1919, 860), (1850, 900), (1800, 880), (1740, 870), (1610, 905), (1600, 850), (1640, 800), (1560, 770), (1440, 780)],
 'stage-8': [(1520, 775), (1580, 745), (1574, 690), (1590, 670), (1610, 680), (1604, 600), (1640, 620), (1654, 650), (1652, 580), (1630, 540), (1628, 500), (1656, 480), (1656, 420), (1674, 418), (1690, 440), (1720, 430), (1746, 362), (1770, 400), (1790, 440), (1820, 420), (1850, 440), (1860, 410), (1874, 430), (1876, 520), (1910, 520), (1919, 560), (1919, 830), (1860, 850), (1790, 860), (1700, 850), (1600, 790)],
 'stage-9': [(1400, 730), (1500, 715), (1580, 700), (1600, 660), (1594, 620), (1590, 540), (1640, 480), (1636, 400), (1650, 340), (1690, 340), (1700, 310), (1724, 260), (1760, 310), (1780, 320), (1810, 310), (1850, 340), (1860, 420), (1880, 520), (1880, 600), (1919, 650), (1919, 880), (1800, 900), (1700, 880), (1560, 870), (1500, 850), (1620, 800), (1480, 770)],
 'stage-10': [(1492, 680), (1510, 640), (1540, 625), (1544, 570), (1580, 555), (1610, 580), (1590, 500), (1600, 440), (1640, 420), (1660, 360), (1700, 330), (1730, 262), (1760, 268), (1790, 320), (1840, 320), (1870, 380), (1880, 440), (1900, 520), (1919, 560), (1919, 850), (1850, 870), (1820, 900), (1790, 850), (1660, 850), (1700, 820), (1760, 790), (1640, 770), (1520, 765), (1500, 745), (1540, 730), (1500, 700)],
 'stage-11': [(1470, 780), (1480, 700), (1560, 690), (1590, 640), (1590, 560), (1570, 520), (1570, 440), (1600, 420), (1650, 410), (1680, 350), (1700, 310), (1740, 330), (1760, 380), (1830, 380), (1870, 330), (1880, 350), (1860, 420), (1880, 520), (1900, 600), (1919, 640), (1919, 830), (1850, 870), (1700, 880), (1640, 870), (1600, 850), (1540, 790)],
 'stage-12': [(1500, 795), (1560, 740), (1570, 660), (1600, 620), (1640, 640), (1650, 560), (1630, 500), (1650, 480), (1654, 400), (1690, 410), (1730, 400), (1762, 375), (1790, 420), (1830, 420), (1850, 430), (1856, 410), (1876, 420), (1880, 480), (1900, 560), (1919, 580), (1919, 860), (1850, 860), (1760, 850), (1700, 830), (1560, 810)]}
CASTLE['forest-1'], PORTAL['forest-1'] = [(0, 452), (146, 452), (148, 512), (186, 505), (186, 452), (249, 450), (249, 366), (262, 366), (300, 388), (322, 392), (312, 404), (322, 428), (300, 432), (264, 432), (264, 452), (318, 452), (318, 500), (304, 520), (304, 700), (316, 740), (300, 752), (240, 758), (224, 768), (156, 780), (130, 712), (62, 690), (30, 600), (0, 560)], [(1440, 758), (1500, 690), (1556, 694), (1530, 640), (1556, 626), (1584, 600), (1608, 560), (1594, 505), (1616, 500), (1602, 430), (1640, 432), (1700, 420), (1738, 356), (1790, 424), (1816, 410), (1846, 402), (1866, 388), (1872, 396), (1870, 430), (1868, 470), (1884, 500), (1842, 548), (1902, 560), (1919, 640), (1919, 850), (1840, 856), (1700, 864), (1620, 838), (1480, 772)]
CASTLE['stage-7'], PORTAL['stage-7'] = [(0, 222), (40, 232), (46, 290), (90, 284), (180, 338), (206, 336), (208, 290), (262, 278), (330, 274), (384, 284), (384, 480), (396, 560), (470, 640), (520, 656), (450, 692), (380, 692), (330, 702), (292, 726), (232, 732), (200, 746), (150, 756), (146, 772), (64, 776), (30, 790), (0, 800)], [(1720, 226), (1778, 316), (1790, 272), (1830, 330), (1852, 296), (1866, 340), (1868, 420), (1890, 440), (1888, 520), (1919, 560), (1919, 830), (1860, 838), (1800, 800), (1740, 828), (1690, 838), (1650, 810), (1600, 770), (1560, 742), (1500, 752), (1460, 716), (1470, 640), (1500, 580), (1480, 520), (1500, 500), (1546, 482), (1580, 480), (1572, 400), (1600, 330), (1630, 342), (1660, 306), (1690, 332), (1700, 262)]
CASTLE['stage-13'] = CASTLE['stage-12']; PORTAL['stage-13'] = PORTAL['stage-12']; K3 = np.ones((3, 3), np.uint8); dil = lambda m, w, h=None: cv2.dilate(m.astype(np.uint8), np.ones((h or w, w), np.uint8)) > 0
class Scene:
    def __init__(s, art, far=178, seed=11, wob=(3, 2)):
        s.art, s.far, s.seed = art, far, seed; s.L = Layer(key=False); s.G = G = Ground(far); s.q = np.random.default_rng(seed); t = lambda k, *a: G.tex(seed * 10 + k, *a); s.n1, s.n2, s.n3, s.n4, s.n5 = t(1, 150, 60), t(2, 34, 20), t(3, 12, 7), t(4, 6, 4, 3), t(5, 80, 26)
        s.lx, s.ly = (X - 480) / 470, (Y - 330) / 190; s.rad = np.hypot(s.lx * .92, s.ly); s.pool = 1 - cl(s.rad); s.edge = sm(np.hypot(s.lx * .9, s.ly * .95), .45, 1.15); s.shade = np.zeros((H, W), np.float32); s.gm = Y >= far + wob[0] * np.sin(X * .05 + seed) + wob[1] * np.sin(X * .19 + 1); s.items, s.solid, s.pm, s.occ = [], [], np.zeros((H, W), bool), np.zeros((H, W), bool); s.base = None; s.block = np.zeros((H, W), bool)
    def dark(s, x, y, rx, ry, a=.3): s.shade = np.maximum(s.shade, a * sm(1 - np.hypot((X - x) / rx, (Y - y) / ry) + .16 * s.n2, 0, .45))
    def trails(s, wide=(27, 15, 16), ragged=1., drop=.62):
        """세 갈래 길 자리. e = 가장자리 0 → 가운데 1"""
        (pd, pu), (ud, _), (dd, _) = near_line(PATH), near_line(UP), near_line(DN); G = s.G; r = ragged; wp = (wide[0] + r * (6 * np.sin(pu * 17) + 11 * s.n1 + 10 * s.n2 + 7 * s.n4)) * G.S; wu, wd = [(w + r * (9 * s.n5 + 10 * s.n2 + 7 * s.n4)) * G.S for w in wide[1:]]
        s.e = np.maximum(np.maximum(1 - pd / np.maximum(wp, .1), 1 - ud / np.maximum(wu, .1)), 1 - dd / np.maximum(wd, .1)); s.pm = s.gm & (s.e > 0) & ~((s.n4 > .42) & (s.e < .42)) & ~((np.minimum(ud, dd) < pd) & (s.n5 < -drop)); s.pd, s.wp = pd, wp; s.inside = cv2.erode(s.pm.astype(np.uint8), K3) > 0; return s.pm
    def dirt(s, R, lo=.50, under=None, rut=True):
        """흙길 칠하기: 잔결·바큇자국·위쪽 턱의 그늘"""
        v = lo + .15 * s.n2 + .12 * s.n3 + .10 * s.n4 + .16 * s.pool - s.shade * .9 - .20 * sm(.34 - s.e, 0, .34)
        if rut: v -= .13 * ((np.abs(s.pd - s.wp * .40) < (1.5 + 1.2 * s.n3) * s.G.S) & (s.n4 > -.2) & (s.n3 > -.1))
        s.L.put(s.pm, pick(v, R)); u = s.pm & ~np.roll(s.pm, 1, 0); s.L.put(u | np.roll(u, 1, 0) & s.pm, pick(v - .26, R)); s.pv = v
        if under is not None: s.L.put(outline(s.pm) & s.gm, pick(s.base - .20, under))
    def grit(s, n, where, R, v, up=.20, dn=.24, seed=12):
        q = np.random.default_rng(seed)
        for _ in range(n):
            x, y = q.integers(4, W - 5), q.integers(s.far + 6, H - 4)
            if where[y, x]: r = q.uniform(0, 1); c = v[y, x]; s.L.a[y, x:x + (3 if r > .8 else 2)] = lit(R, c + up); s.L.a[y + 1, x:x + (4 if r > .8 else 2)] = lit(R, c - dn)
    def strokes(s, n, R, free, seed=5, d=.085, ln=(2, 7)):
        q = np.random.default_rng(seed); xs, ys = q.uniform(0, W, n), s.far + 3 + (H - s.far) * q.uniform(0, 1, n); at = lambda y, x: (min(H - 1, int(y)), min(W - 1, int(x))); s.L.blades([[x, y, q.uniform(*ln) * s.G.k[min(H - 1, int(y))], q.uniform(-.8, .8), 0, 1, *lit(R, s.base[at(y, x)] + e), *lit(R, s.base[at(y, x)] + e)] for x, y, e in zip(xs, ys, q.choice([-d, d], n)) if free[at(y, x)]] or [[-9, -9] + [0] * 10])
    def tufts(s, n, seed, dens, R, size=(4.0, 7.5), blades=(3, 6), bright=.0, tip=(.10, .20), lean=0., L=None):
        q = np.random.default_rng(seed); xs, ys = q.uniform(0, W, n * 6), s.far + (H - s.far) * q.uniform(0, 1, n * 6); k = q.uniform(0, 1, n * 6) < dens[np.minimum(H - 1, ys.astype(int)), np.minimum(W - 1, xs.astype(int))]; xs, ys = xs[k][:n], ys[k][:n]; out = []
        for i in np.argsort(ys):
            x, y = xs[i], ys[i]; iy, ix = min(H - 1, int(y)), min(W - 1, int(x)); k_ = s.G.k[iy]; b = s.base[iy, ix] + bright; m = q.integers(*blades); h = q.uniform(*size) * k_
            for j in range(m): a = (j - (m - 1) / 2) / max(1, m - 1) * 1.5 + q.uniform(-.2, .2); out.append([x + a * 2.2 * k_, y, a * h * .62 + lean * h, -h * q.uniform(.7, 1.05), a * 1.4, 1.25 * k_ + .3, *lit(R, b - .17), *lit(R, b + q.uniform(*tip))])
        if out: (L or s.L).blades(out)
    def add(s, y, f): s.items.append((y, f))
    def over(s, fn, line='#16202c'): o = Layer(); fn(o); s.L.over(o, line)
    def obj(s, y, fn, line='#16202c'): s.add(y, lambda: s.over(fn, line))
    def gates(s, cy=342, py=366, dx=(0, 3), colors=52):
        for P, y, r in ((CASTLE, cy, 0), (PORTAL, py, 1)):
            o, m, _ = carve(s.art, P[s.art], colors); s.add(y + r * .5, lambda o=o, m=m, y=y, r=r: s.stamp(o, m, W - m.shape[1] + dx[1] if r else dx[0], y - m.shape[0]))
    def stamp(s, o, m, x, y): z = Layer(); h, w = m.shape; X0, Y0 = max(0, x), max(0, y); z.a[Y0:min(H, y + h), X0:min(W, x + w)] = o[Y0 - y:min(H, y + h) - y, X0 - x:min(W, x + w) - x]; s.L.over(z); s.solid.append(z.m)
    def rock(s, x, y, w, h, R, seed, line='#1c1a22', moss=None, ground=None): s.add(y, lambda: (s.L.put(s.gm & (np.hypot((X - x - w * .18) / (w * .66), (Y - y + .5) / (h * .34)) < 1), ground if isinstance(ground, str) else pick(s.base - .26, ground)) if ground is not None else None, stone(s.L, x, y, w, h, R, seed, line, moss)))
    def draw(s, below=210):
        for y, f in sorted(s.items, key=lambda t: t[0]): b0 = s.L.a.copy(); f(); s.occ |= (b0 != s.L.a).any(-1) if y > below else False
        s.items = []
    def free(s, pad=(5, 3)):
        f = s.gm & ~dil(s.pm, 2) & ~dil(s.occ, pad[1], pad[0]) & ~s.block
        for z in s.solid: f &= ~dil(z, 5, 9)
        return f
    def glow(s, x, y, r, c, a=.55, steps=5, flat=1., on=None):
        """빛무리: 단계가 또렷한 고리로 밝힘"""
        d = np.hypot(X - x, (Y - y) / flat) / r + .10 * fbm(int(x + y) + 3, 7); t = np.ceil(cl(1 - d) * steps) / steps; t = t if on is None else t * on; s.L.a[:] = np.minimum(255, s.L.a + (hx(c)[None, None] * (1 - s.L.a / 300.)) * (t * a)[..., None]).astype(np.uint8)
    def haze(s, t, c, steps=5):
        """안개: 진하기 t(0~1)를 몇 단계로 나눠 덮음(흐림 없음). 성문·차원문은 안 덮음"""
        t = np.round(cl(t) * steps) / steps
        for z in s.solid: t = t * ~z
        s.L.a[:] = (s.L.a * (1 - t[..., None]) + hx(c)[None, None] * t[..., None]).astype(np.uint8)
    def save(s): save(s.L, s.art.replace('-', '_'), s.solid[0], s.solid[1])
def scells(seed, size, sv=None, jit=.42, warp=(0, 0)):
    """서 있는 벽(동굴 벽)의 돌 조각: 번호, 틈까지 거리, 조각 안 자리"""
    z = np.random.default_rng(seed); sv = sv or size; P = np.array([(x + (size / 2 if j % 2 else 0) + z.uniform(-jit, jit) * size, (y + z.uniform(-jit, jit) * sv) * size / sv) for j, y in enumerate(np.arange(-3 * sv, H + 3 * sv, sv)) for x in np.arange(-3 * size, W + 3 * size, size)], np.float32); U, V = np.ascontiguousarray(X + warp[0], np.float32), np.ascontiguousarray((Y + warp[1]) * size / sv, np.float32); i = np.zeros((H, W), np.int32); a, b = np.zeros((H, W), np.float32), np.zeros((H, W), np.float32); LIB.voro(W, H, ptr(U), ptr(V), len(P), ptr(P), ctypes.c_float(size), ptr(i), ptr(a), ptr(b)); return i, (b - a) / 2, (U - P[i, 0]) / size, (V - P[i, 1]) / size
hsh = lambda a, k=0: np.mod(np.sin(a * 12.9898 + k) * 43758.5453, 1)
def fang(o, x, y, w, h, R, seed, up=False):
    """종유석(up이면 석순)"""
    f = fbm(seed, 14, 40); t = (Y - y) / h * (-1 if up else 1); c = x + 3 * np.sin(t * 3 + seed) * t; hw = w / 2 * np.maximum(0, 1 - t) ** .8 + 1.2 * f; m = (t > -.05) & (t < 1) & (np.abs(X - c) < hw); o.put(m, pick(.50 - .34 * (X - c) / (w / 2) + .22 * f + .10 * np.sin(Y * .7 + seed + (X - c) * .3) - (.0 if up else .12 * (1 - t)), R))
def ridge(P, seed, jag=1.): y0 = np.interp(np.arange(W), [p[0] for p in P], [p[1] for p in P]); return y0 + jag * (3.2 * fbm(seed, 40)[0] + 1.6 * fbm(seed + 1, 9)[0])
def slope(L, y0, R, seed, fade=60, lo=.62, tex=.26, side=.5, stop=None, strata=0., dip=0.):
    """산비탈 한 겹: 능선 아래로 결이 흘러내리고, 왼쪽을 보는 면이 밝음"""
    m = Y > y0[None]; d = Y - y0[None]; ix = np.mod(X + dip * d, W).astype(int); iy = Y.astype(int); n = fbm(seed, 26, 60)[iy, ix]; r = fbm(seed + 1, 7, 26)[iy, ix]; g_ = np.gradient(cv2.GaussianBlur(y0.astype(np.float32)[None], (0, 0), 3)[0]); v = lo - d / fade * .5 + tex * n + tex * .7 * r - side * cl(g_, -.6, .6)[None] + strata * np.sin(d * .42 + 5 * fbm(seed + 2, 90, 60)) + strata * .6 * np.sin(d * .19 + 3 * fbm(seed + 3, 120, 60)); m = m if stop is None else m & (Y < stop); L.put(m, pick(v, R)); return m
def peak(L, x, y, w, h, R, seed, snow=None, lean=.0):
    """뾰족한 산 하나(w = 아래로 1칸 내려갈 때 옆으로 퍼지는 칸): 등줄기를 따라 왼쪽 면은 볕, 오른쪽 면은 그늘. snow = 눈 색"""
    q = np.random.default_rng(seed); d = Y - y; e = 9 * fbm(seed, 30) + 5 * fbm(seed + 1, 9); m = (np.abs(X - x) + e < d * w + 1.5) & (d > 0) & (d < h); sp = (X - x) - lean * d - 10 * np.sin(d * .06 + seed) * (d / h) - 12 * fbm(seed + 2, 16) * (.3 + d / h); rib = np.sin((X - x) * .16 + d * .10 * np.sign(sp) + 5 * fbm(seed + 3, 24)); v = np.where(sp < 0, .66, .30) + .12 * rib + .16 * fbm(seed + 4, 14) - .16 * d / h; L.put(m, pick(v, R))
    if snow: k = m & (d < h * (.52 + .20 * fbm(seed + 5, 12) + .10 * rib)); L.put(k, pick(np.where(sp < 0, .78, .36) + .16 * rib + .12 * fbm(seed + 6, 10), snow))
    return m
def pine(L, x, y, k, R, seed=1, snow=None, BK=('#1c1512', '#33241c', '#523a2a'), tiers=10, fat=1.):
    """전나무: 가지 층을 밑에서 위로, 잎을 한 가닥씩"""
    q = np.random.default_rng(seed); limb(L, [(x, y + 1), (x + .5, y - 30 * k)], 8 * k, 5 * k, list(BK), seed); HT = 124 * k; L.poly([(x - 26 * k * fat, y - 12 * k), (x, y - HT), (x + 26 * k * fat, y - 12 * k)], R[0]); out = []
    for i in range(tiers):
        t = i / tiers; ty = y - 12 * k - t * (HT - 20 * k); hw = (36 * (1 - t) ** .92 + 4) * k * fat; m = int(12 + 26 * (1 - t) * max(.7, k))
        for j in np.argsort(-np.abs(np.linspace(-1, 1, m))):
            a = np.linspace(-1, 1, m)[j] + q.uniform(-.06, .06); b = .50 - .24 * a + .10 * q.normal() + .10 * t; ex, ey = a * hw * q.uniform(.86, 1.12), (4 + 9 * abs(a)) * k + q.uniform(-2, 2) * k; out.append([x + a * hw * .22, ty - 11 * k * (1 - abs(a) * .5), ex * .9, ey + 6 * k, -a * 3 * k, max(1.2, 3.0 * k), *lit(R, b - .22), *lit(R, b + .10)])
            if snow and q.random() < .72: out.append([x + a * hw * .30, ty - 11 * k * (1 - abs(a) * .5) - 1.2 * k, ex * .60, ey * .62 + 2 * k, -a * 3 * k, max(1.2, 3.4 * k), *lit(snow, b + .10), *lit(snow, b + .34)])
    L.blades(out)
def strands(L, x0, x1, y, ln, R, seed, n=40, sway=2., leaf=2.0):
    """아래로 늘어진 잎줄(버들가지·이끼). y = 숫자 또는 함수(x)"""
    q = np.random.default_rng(seed); out = []
    for x in np.sort(q.uniform(x0, x1, n)):
        yt = (y(x) if callable(y) else y) + q.uniform(-4, 4); l = q.uniform(*ln); b = q.uniform(-.10, .10) + .56 - .22 * (x - x0) / (x1 - x0 + 1e-6); s = q.uniform(-1, 1) * sway
        for t in np.arange(0, 1, leaf * 1.15 / l): yy = yt + t * l; xx = x + s * np.sin(t * 2.6 + x); out.append([xx, yy, leaf * (1.15 - .5 * t), leaf * .55, np.pi / 2 + .5 * np.sin(yy * .8 + x), *lit(R, b + .12 - .10 * t), *lit(R, b - .14)])
    if out: L.leaves(out)
def dead(L, x, y, k, R, seed=1, depth=5, spread=.62, lean=0., w0=13.):
    """잎 없는 나무: 갈라지고 갈라지는 가지"""
    q = np.random.default_rng(seed); J = []
    for a in (-1, 1, .4): J.append(([(x + a * 3 * k, y - 6 * k), (x + a * 10 * k, y - 1), (x + a * 19 * k, y + 1.5)], 6 * k, 1.2))
    def br(p, an, ln, w, d):
        m = (p[0] + np.sin(an) * ln * .5 + q.uniform(-.12, .12) * ln, p[1] - np.cos(an) * ln * .5); e = (p[0] + np.sin(an + q.uniform(-.1, .1)) * ln, p[1] - np.cos(an) * ln); J.append(([p, m, e], w, max(1.1, w * .62)))
        if d and w > 1.2:
            for sg in (-1, 1) + ((q.uniform(-.4, .4),) if q.random() < .55 else ()): br(e, an * .82 + sg * spread * q.uniform(.6, 1.25), ln * q.uniform(.62, .84), w * .60, d - 1)
            if q.random() < .6: br(m, an + q.choice([-1, 1]) * spread * 1.5, ln * .52, w * .42, max(0, d - 2))
    br((x, y), lean, 34 * k, w0 * k, depth)
    for P, a, b in sorted(J, key=lambda j: j[1]): limb(L, P, a, b, R, seed)
def acacia(L, x, y, k, R, BK, seed=1):
    q = np.random.default_rng(seed); P = lambda a, b: (x + a * k, y - b * k); limb(L, [P(0, 0), P(-3, 24), P(4, 48), P(-2, 62)], 9 * k, 5 * k, BK, seed)
    for a, h in ((-44, 84), (40, 88), (-16, 92), (20, 78), (-30, 74)): limb(L, [P(1, 44), P(a * .45, 62), P(a, h)], 5 * k, 1.8 * k, BK, seed + 2)
    B = []
    for a, h, r in ((-52, 86, 11), (50, 90, 11), (-34, 92, 13), (32, 96, 13), (-14, 97, 14), (12, 99, 14), (-68, 82, 7), (66, 86, 7), (0, 90, 12)): B.append((x + a * k + q.uniform(-2, 2), y - h * k, r * k))
    o = Layer(); crown(o, [(b[0], y - (y - b[1]), b[2]) for b in B], R, seed, leaf=(1.6, 2.8)); cut = Y > y - 82 * k + 3 * np.sin(X * .3); o.a[cut] = KEY; L.over(o)
def reeds(L, x, y, k, R, seed=1, n=14, heads=3, HD=('#3a2218', '#6b4028', '#94603a')):
    q = np.random.default_rng(seed); L.blades([[x + q.normal(0, 6) * k, y + q.uniform(-1, 2), q.normal(0, 7) * k, -q.uniform(16, 36) * k, q.normal(0, 3) * k, 1.7 * k + .3, *lit(R, .16 + .1 * q.random()), *lit(R, .42 + .36 * q.random())] for _ in range(n)])
    for i in range(heads): px, h, dx = x + q.normal(0, 7) * k, q.uniform(26, 40) * k, q.uniform(-3, 3) * k; L.blades([[px, y, dx, -h, 0, 1, *lit(R, .3), *lit(R, .5)]]); cx, cy = px + dx, y - h; m = (np.abs(X + .5 - cx) < 1.5 * k + .3) & (np.abs(Y + .5 - cy) < 5 * k); L.put(m, HD[1]); L.put(m & (X + .5 < cx - .3), HD[2]); L.put(m & (Y > cy + 3 * k), HD[0])
def water(s, m, R, seed=61, light=None, rim=None):
    """웅덩이·냇물: 가로 물결, 하늘빛 조각"""
    n = fbm(seed, 60, 5); n2 = fbm(seed + 1, 22, 3); v = .40 + .30 * n + .22 * n2 + (.12 * light if light is not None else 0); s.L.put(m, pick(v, R)); e = outline(~m) & m
    if rim: s.L.put(e & (np.sin(X * .23 + Y * .7 + 4 * n) > -.1), rim)
    s.block |= m
def grove(L, y, n, r, R, seed, amp=4, trunk=None, leaf=(1.7, 2.8), x0=-20, x1=W + 20, line=.35):
    """먼 숲 한 줄"""
    q = np.random.default_rng(seed); o = Layer(); xs = np.linspace(x0, x1, n) + q.uniform(-.4, .4, n) * (x1 - x0) / n
    if trunk: [limb(o, [(x, y + r * 1.5), (x + q.uniform(-3, 3), y + r * .4)], r * .26, r * .18, trunk, i) for i, x in enumerate(xs)]
    for i, x in enumerate(xs): k = r * q.uniform(.75, 1.35); yy = y + amp * np.sin(x * .013 + seed) + q.uniform(-3, 3); crown(o, [(x - k * .7, yy + k * .35, k * .72), (x + k * .7, yy + k * .35, k * .72), (x, yy + k * .1, k * .95), (x - k * .3, yy - k * .45, k * .66), (x + k * .35, yy - k * .4, k * .6)], R, seed + i, leaf=leaf)
    L.over(o, mix(R[0], '#101820', line))
def blob(s, x, y, rx, ry, rough=.22): return s.gm & (np.hypot((X - x) / rx, (Y - y) / ry) + rough * s.n2 + rough * .5 * s.n4 < 1)
def crystal(L, x, y, k, C, seed=1, n=5, spread=1., line=True):
    """땅에서 솟은 수정 무더기: 면이 또렷한 육각 기둥들. C = 색 6(어두움 → 흼)"""
    q = np.random.default_rng(seed); J = [(0, 46, 9, 0)] + [(sg * q.uniform(5, 15) * spread, q.uniform(18, 36), q.uniform(5, 8), sg * q.uniform(.15, .55) * spread) for sg in ([-1, 1] * n)[:n - 1]]
    for dx, h, w, a in sorted(J, key=lambda j: -j[1]):
        h, w = h * k, w * k; b = np.array((x + dx * k, y)); d = np.array((np.sin(a), -np.cos(a))); p = np.array((np.cos(a), np.sin(a))); pt = lambda t, v: tuple(b + d * h * t + p * w * v); o = Layer(); o.poly([pt(0, -1), pt(.70, -1), pt(1, -.1), pt(.76, 1), pt(0, 1)], C[2]); o.poly([pt(0, -1), pt(.70, -1), pt(1, -.1), pt(.62, -.25), pt(0, -.25)], C[4]); o.poly([pt(0, .45), pt(.68, .45), pt(1, -.1), pt(.76, 1), pt(0, 1)], C[1]); o.poly([pt(.70, -1), pt(1, -.1), pt(.62, -.25)], C[5]); o.blades([[*pt(.02, -.25), *(np.array(pt(.62, -.25)) - pt(.02, -.25)), 0, 1, *hx(C[3]), *hx(C[5])]]); L.over(o, C[0] if line else None)
