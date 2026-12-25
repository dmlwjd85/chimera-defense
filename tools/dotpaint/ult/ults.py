"""동물 필살기 이펙트(2026-12-25 "스킬 이펙트도 95점 · 롤 궁극기처럼 직관적이고 파워풀하게"): 종마다 한 장 → public/assets/fx/bossart/ult_<종>.png
  공통(마법진·빛기둥·터짐·고리)은 종 색으로 찍고, 종마다 한눈에 알아볼 큰 물건(달·절굿공이·여의봉·황금 방패·뱀 눈…)을 하나씩. 장면 순서는 src/scenes/animalUlts.js"""
import os, sys, math; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE, '..', 'boss'), os.path.join(HERE, '..', '..', 'uidot')]
from fxkit import *; from ink import Ico
P = dict(bear=['#4a2408', '#b0641a', '#f4a832', '#ffe28c', '#ffffff'], bison=['#3a2012', '#8a5428', '#d6964a', '#f8d694', '#fffbe8'], dog=['#5c0f18', '#cc3c1c', '#fd8a2c', '#ffd873', '#fffbe0'], ant=['#4a200c', '#a8501a', '#f08c28', '#ffd060', '#fff8d0'], frog=['#0c2a5e', '#1c68c0', '#46b4f0', '#a8ecff', '#ffffff'],
 tiger=['#3c1c78', '#e08a1a', '#ffd034', '#fff3a0', '#ffffff'], fox=['#083848', '#128894', '#3ce0c8', '#acfff0', '#ffffff'], snake=['#0c3a2c', '#1f8a5c', '#5ae48c', '#ccffc4', '#ffffff'], rabbit=['#2c2a72', '#6c6ad0', '#b8b4ff', '#f0e8ff', '#ffffff'], rooster=['#7a2a08', '#f0781a', '#ffc43c', '#fff0a2', '#ffffff'],
 crow=['#4a1030', '#c83a1c', '#ff9c2e', '#ffe68c', '#ffffff'], wolf=['#1c2c70', '#4678d8', '#98ccff', '#e2f4ff', '#ffffff'], eagle=['#202e8c', '#4484f0', '#92dcff', '#fff6b0', '#ffffff'], bighorn=['#5a300c', '#b87a1c', '#f2bc3c', '#ffe99a', '#ffffff'], grasshopper=['#1c5a30', '#3cb454', '#a6ee5e', '#ffee8c', '#ffffff'], monkey=['#5a2408', '#c0661a', '#fcb434', '#ffe890', '#ffffff'])
def fade(fr, a):
    """장마다 비침(0~1)"""
    for i, f in enumerate(fr): k = a[i] if isinstance(a, (list, tuple)) else a; f.a[..., 3] = (f.a[..., 3] * k).astype(np.uint8)
    return fr
def rune(R, w=168, h=66, n=14, star=5):
    """발밑 마법진: 두 겹 고리 + 도는 눈금 + 안쪽 별. 처음 4장에 펼쳐지고 그다음은 되풀이해 돎"""
    fr = []
    for i in range(n):
        f = Cv(w, h); g = min(1, (i + 1) / 4) ** .6; X, Y = (f.x - w / 2) / (w / 2 - 3) / g, (f.y - h / 2) / (h / 2 - 2) / g; r = np.hypot(X, Y); a = np.arctan2(Y, X); q = i * 2 * np.pi / n / 3; wide = lambda c, t: np.abs(r - c) < t
        f.put(r < .93, R[0]); f.a[r < .93, 3] = 120
        f.put(wide(.95, .046), R[1]); f.put(wide(.965, .022), R[3]); f.put(wide(.70, .03), R[1]); f.put(wide(.705, .014), R[2])
        k = 12; b = ((a + q) % (2 * np.pi / k)) / (2 * np.pi / k); f.put((r > .755) & (r < .885) & (np.abs(b - .5) < .20) & ~((np.abs(b - .5) < .08) & (r < .83)), R[2]); f.put((r > .79) & (r < .85) & (np.abs(b - .5) < .20) & (np.abs(b - .5) > .10), R[3])
        for m in range(star):
            t0, t1 = -q * 1.5 + m * 2 * np.pi / star, -q * 1.5 + (m + 2) * 2 * np.pi / star; p0, p1 = np.array([math.cos(t0), math.sin(t0)]) * .68, np.array([math.cos(t1), math.sin(t1)]) * .68; d = p1 - p0; u = cl(((X - p0[0]) * d[0] + (Y - p0[1]) * d[1]) / (d @ d)); f.put(np.hypot(X - p0[0] - u * d[0], Y - p0[1] - u * d[1]) < .026, R[2])
        f.put(r < .15, R[2]); f.put(r < .09, R[4]); fr.append(f)
    return fr
def aura(R, w=116, h=200, n=10, seed=3):
    """아래에서 솟는 빛기둥(되풀이): 겹겹이 맑은 빛 + 솟구치는 가는 줄기와 빛 조각(뒤가 비쳐 보임)"""
    z = np.random.default_rng(seed); L = [(z.uniform(-1, 1), z.uniform(0, 1), z.uniform(.16, .5), z.uniform(.5, 1.7), z.integers(1, 3)) for _ in range(26)]; M = [(z.uniform(-.95, .95), z.uniform(0, 1), z.uniform(1.6, 4), z.integers(1, 3)) for _ in range(22)]; fr = []
    for i in range(n):
        f = Cv(w, h); u = 1 - f.y / h; X = (f.x - w / 2) / (w / 2); ph = i / n * 2 * np.pi; wob = .04 * np.sin(u * 9 - ph) + .025 * np.sin(u * 17 - ph * 2); e = np.abs(X) / (.90 - .24 * u + wob)
        for lim, top, c, al in ((1, 1.0, R[2], 64), (.80, .92, R[2], 96), (.60, .82, R[2], 128), (.40, .72, R[3], 128), (.22, .60, R[4], 160)): m = e < lim * cl(1 - (u / top) ** 2.6) ** .6; f.put(m, c); f.a[m, 3] = al
        for x, p, l, t, s in L:
            y0 = ((p + i / n * s) % 1.2) - .1; xx = x * (.84 - .28 * y0); on = (np.abs(X - xx) * w / 2 < t) & (u > y0) & (u < y0 + l * .5) & (u < .99); f.put(on, R[4] if t < 1 else R[3]); f.a[on, 3] = (235 * cl((1 - u) * 2.4))[on]
        for x, p, s, v in M: y0 = (p + i / n * v) % 1; k = s * (1 - y0) ** .5; d = np.abs(f.x - w / 2 - x * w / 2 * (.9 - .25 * y0)) + np.abs(f.y - h * (1 - y0)); f.put(d < k, R[3]); f.put(d < k * .55, R[4])
        bt = (h - f.y) < 13 * (1 - np.sqrt(cl(1 - cl(X * X * 1.25)))); f.a[bt, 3] = 0; fr.append(f)
    return fr
def dome(R, w=132, h=112, n=12):
    """보호막: 육각 무늬가 비치는 맑은 구슬이 차오르고 빛이 한 바퀴 돎(속의 동물이 보임)"""
    fr = []
    for i in range(n):
        f = Cv(w, h); X, Y = (f.x - w / 2) / (w / 2 - 2), (f.y - h + 10) / (h - 13); r = np.hypot(X, Y * (1 if True else 1)); g = cl((i + 1) / 4); m = (r < 1) & (Y < .07) & (-Y < g * 1.05); Z = np.sqrt(cl(1 - r * r)) + .25; px, py = X / Z * 2.1, Y / Z * 2.1; q, rr = px * .9, py - px * .0
        hx = np.stack([np.abs(((px * math.cos(a) + py * math.sin(a)) * 1.0 + 100) % 1 - .5) for a in (0, np.pi / 3, 2 * np.pi / 3)]); sx, sy = 1.0, math.sqrt(3); ax, ay = (px + 50) % sx - sx / 2, (py + 50 * sy) % sy - sy / 2; bx, by = (px + 50 + sx / 2) % sx - sx / 2, (py + 50 * sy + sy / 2) % sy - sy / 2; sel = ax ** 2 + ay ** 2 < bx ** 2 + by ** 2; gx, gy = np.abs(np.where(sel, ax, bx)), np.abs(np.where(sel, ay, by)); hexd = np.maximum(gx, gx * .5 + gy * math.sqrt(3) / 2); line = m & (hexd > .455) & (r < .96); life = 1 if i < n - 4 else (n - i) / 5
        f.put(m, R[2]); f.a[m, 3] = (np.floor(cl(r * r * 1.25 - .15) * 5) / 5 * 104 * life + 14)[m]; f.put(line, R[3]); f.a[line, 3] = (70 + 120 * r * r)[line] * life
        e = m & (r > .955); f.put(e, R[4]); f.a[e, 3] = int(255 * life); e = m & (r > .905) & (r <= .955); f.put(e, R[2]); f.a[e, 3] = int(210 * life); s = m & (np.abs(X * .9 + Y * .45 + 1.35 - i * .27) < .07) & (r < .9); f.put(s, R[4]); f.a[s, 3] = int(170 * life); s = m & (((X + .46) / .17) ** 2 + ((Y + .66) / .09) ** 2 < 1); f.put(s, R[4]); f.a[s, 3] = int(220 * life); s = m & (np.abs(-Y - g) < .03) & (g < 1); f.put(s, R[4]); fr.append(f)
    return fr
def heal(R, w=104, h=128, n=13, seed=4, mark='cross'):
    z = np.random.default_rng(seed); Q = [(z.uniform(.12, .88), z.uniform(0, .5), z.uniform(3.4, 6.4)) for _ in range(9)]; fr = []
    for i in range(n):
        f = Cv(w, h); t = i / (n - 1); X, Y = (f.x - w / 2) / (w / 2 - 3), (f.y - h + 14) / 12; r = np.hypot(X, Y); a = cl(1.2 - t); f.put((np.abs(r - .9 * min(1, t * 3 + .2)) < .09) & (Y > -1), R[2]); f.put(np.abs(r - .9 * min(1, t * 3 + .2)) < .04, R[4])
        for x, d, s in Q:
            u = (t - d) / .5
            if not 0 < u < 1: continue
            cx, cy, k = w * x + 4 * math.sin(u * 5 + x * 9), h - 16 - (h - 30) * u ** .8, s * math.sin(math.pi * min(1, u * 1.15 + .1)) ** .5; dx, dy = np.abs(f.x - cx), np.abs(f.y - cy)
            if mark == 'cross': f.put((dx < k) & (dy < k * .36) | (dy < k) & (dx < k * .36), R[2]); f.put((dx < k * .72) & (dy < k * .16) | (dy < k * .72) & (dx < k * .16), R[4])
            else: f.put(dx + dy < k, R[2]); f.put(dx + dy < k * .5, R[4])
        fr.append(f.ink(R[0]))
    return fr
def whirl(R, w=190, h=236, n=10, seed=2, twist=3):
    """회오리(되풀이): 아래는 좁고 위는 넓게, 줄무늬가 감아 올라감"""
    fr = []; N0 = noise(h, w, 7)
    for i in range(n):
        f = Cv(w, h); u = cl(1 - (f.y - 6) / (h - 14)); sw = 7 * np.sin(u * 5 + i / n * 2 * np.pi); rad = 11 + (w / 2 - 20) * u ** .82; X = (f.x - w / 2 - sw) / rad; on = (np.abs(X) < 1) & (f.y > 6) & (f.y < h - 6); th = np.arcsin(cl(X, -1, 1)); s = np.sin(twist * th + u * 15 - i / n * 2 * np.pi * 2 + .7 * N0) + .25 * (N0 - .5); back = .25 * np.abs(X)
        m = on & (s > -.35); f.put(on & (s > -.62), R[0]); f.put(m, R[1]); f.put(on & (s > .1 + back), R[2]); f.put(on & (s > .52 + back), R[3]); f.put(on & (s > .83 + back), R[4]); f.cut(on & (s <= -.62)); 
        for k in range(14): a = (k * .618 + i / n * (1 + k % 2)) % 1; x = w / 2 + math.cos(k * 2.4 + i * .63) * (w * .47) * (.3 + .7 * a); y = h - 10 - (h - 22) * a; d = np.abs(f.x - x) + np.abs(f.y - y); f.put(d < 3.2, R[2]); f.put(d < 1.6, R[4])
        fr.append(f.ink(R[0]))
    return fr
def pnoise(h, w, s):
    """위아래가 이어지는 얼룩(불길이 끊김 없이 되풀이되게)"""
    H = max(2, round(h / s)); a = rg.random((H, w // s + 3)); y = np.arange(h * ZF) / (h * ZF) * H; x = np.arange(w * ZF) / s / ZF; i, j = y.astype(int), x.astype(int); u, v = (y - i)[:, None], (x - j)[None]; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v); g = lambda p, q: a[p % H][:, q]; return (g(i, j) * (1 - v) + g(i, j + 1) * v) * (1 - u) + (g(i + 1, j) * (1 - v) + g(i + 1, j + 1) * v) * u
def blaze(R, w=200, h=230, n=12):
    """활활 타오르는 불길(되풀이): 혓바닥처럼 갈라져 솟고 위로 불씨가 날림"""
    A, B = pnoise(h, w, 30), pnoise(h, w, 13); fr = []; z = np.random.default_rng(5); S = [(z.uniform(-.7, .7), z.uniform(0, 1), z.uniform(2, 4.6), z.uniform(-1, 1)) for _ in range(16)]
    for i in range(n):
        f = Cv(w, h); q = i / n; u = cl(1 - (f.y - 4) / (h - 12)); X = (f.x - w / 2 - 10 * u * np.sin(u * 6 - q * 2 * np.pi)) / (w / 2 - 4) / np.minimum(1, .58 + 2.2 * u); N = .62 * np.roll(A, -int(round(q * h * ZF)), 0) + .38 * np.roll(B, -int(round(q * h * ZF)) * 2 % (h * ZF), 0)
        I = 1.18 * (1 - np.abs(X) ** 1.7 * (1 + 1.5 * u)) - 1.05 * u ** 1.15 - 2.2 * cl(u - .84) + (N - .5) * 1.9 * (.30 + .85 * u); base = f.y < h - 5 - 16 * X * X; I = np.where(base, I, -1)
        for lim, c in ((.02, R[0]), (.12, R[1]), (.38, R[2]), (.68, R[3]), (1.02, R[4])): f.put(I > lim, c)
        for x, p, s, d in S: a = (p + q) % 1; k = s * (1 - a) ** .6; m = np.abs(f.x - w / 2 - x * w / 2 - d * 16 * a) + np.abs(f.y - (h * .62) * (1 - a) - 4) ; f.put(m < k, R[2]); f.put(m < k * .5, R[4])
        fr.append(f)
    return fr
def crown(R, w=380, h=210, n=13, K=17, tall=92, seed=7):
    """물 왕관: 둥글게 이어진 물벽이 뾰족뾰족 솟고, 끝마다 물방울이 맺혀 튀어 나감(앞벽·뒷벽 따로, 왼쪽 위에서 빛)"""
    z = np.random.default_rng(seed); C = [(k * 2 * np.pi / K + z.uniform(-.09, .09), z.uniform(.62, 1.12), z.uniform(4.6, 7.4), z.uniform(.12, .4)) for k in range(K)]; fr = []; A_ = np.linspace(0, 2 * np.pi, 1441); pk = np.zeros_like(A_)
    for a, s, wd, d in C: dd = np.abs((A_ - a + np.pi) % (2 * np.pi) - np.pi); pk = np.maximum(pk, s * (.30 + .70 * np.exp(-(dd / .075) ** 1.25)) * (dd < .34)); pk = np.maximum(pk, .34 + .05 * np.sin(A_ * 9))
    for i in range(n):
        f = Cv(w, h); t = (i + .7) / n; e = 1 - (1 - t) ** 2.2; cx, cy, fl = w / 2, h * .70, .34; Rr = 24 + (w / 2 - 52) * e; g = np.sin(np.pi * cl(t * 1.10)) ** .75 * tall; r = np.hypot(f.x - cx, (f.y - cy) / fl); T = 13 * (1 - t) + 2
        for lo, hi, c in ((-1, 1, R[1]), (-.55, .8, R[2]), (-.1, .45, R[3])): f.put((r > Rr + T * lo) & (r < Rr + T * hi), c)
        f.put(np.abs(r - Rr * .62) < T * .3, R[2]); f.put(np.abs(r - Rr * .34) < T * .22, R[1])
        def wall(front):
            fr_ = 1 + .16 * cl((cy + Rr * fl - f.y) / (tall + 1)) * t; X = (f.x - cx) / Rr / fr_; on = np.abs(X) < 1; a = np.arccos(cl(X, -1, 1)); a = a if front else 2 * np.pi - a; yb = cy + Rr * fl * np.sin(a); H_ = np.interp(a, A_, pk) * g; v = (yb - f.y) / (H_ + .01); m = on & (v > -.03) & (v < 1) & (H_ > 2); rib = np.sin(a * 41 + np.sin(a * 7) * 2)
            f.put(m, R[1]); 
            if front: f.put(m & (v > .16 + .12 * rib), R[2]); f.put(m & (rib > .72) & (v > .22) & (v < .9), R[3]); f.put(m & (v > 1 - 3.4 / (H_ + .01)), R[3])
            else: f.put(m & (v < .34), R[0]); f.put(m & (v > .62 + .1 * rib), R[2]); f.put(m & (v > 1 - 2.6 / (H_ + .01)), R[3])
            for a, s, wd, dl in C:
                if (np.sin(a) >= 0) != front or g * s < 7: continue
                x, y = cx + Rr * np.cos(a) * (1 + .16 * t * s), cy + Rr * fl * np.sin(a) - g * s; k = wd * min(1, g / 40)
                for q, c in ((1, R[1]), (.76, R[2])): f.put(np.hypot(f.x - x, f.y - y) < k * q, c)
                f.put(np.hypot(f.x - x + k * .28, f.y - y + k * .28) < k * .4, R[3]); f.put(np.hypot(f.x - x + k * .34, f.y - y + k * .34) < k * .2, R[4]); q = cl((t - dl) / (1 - dl)); dr = wd * .66 * (1 - q)
                if 0 < q < 1 and dr > .9: dx, dy = x + np.cos(a) * 40 * q, y - 8 - 34 * np.sin(np.pi * min(1, q * 1.1)) * s; d = np.hypot((f.x - dx) * 1.15, f.y - dy); f.put(d < dr, R[1]); f.put(d < dr * .72, R[2]); f.put(np.hypot(f.x - dx + dr * .25, f.y - dy + dr * .25) < dr * .32, R[4])
        wall(False); wall(True); fr.append(f.ink(R[0]))
    return fr
def peel(S=92):
    """바나나 껍질 덫: 네 갈래로 벌어진 노란 껍질 + 갈색 꼭지"""
    s = Ico(S); 
    for P_ in (['S', (30, 22), (18, 26), (6, 42), (3, 52), (14, 47), (26, 38), (33, 30)], ['S', (34, 22), (46, 26), (58, 42), (61, 52), (50, 47), (38, 38), (31, 30)]): s.fill(s.path(P_), 'gold', 7, .66, .9, 0, .25)
    for P_ in (['S', (29, 24), (22, 36), (17, 54), (20, 61), (28, 54), (33, 40), (34, 28)], ['S', (32, 24), (32, 38), (37, 56), (44, 61), (47, 53), (42, 38), (37, 25)]): s.fill(s.path(P_), 'gold', 7, .76, .9, 0, .3, sh=1)
    for a in (((27, 32), (22, 50)), ((36, 34), (42, 53)), ((14, 42), (24, 32)), ((50, 42), (40, 32))): s.tone(s.path(list(a), False, 1.3), -.16)
    s.fill(s.path(['S', (28, 26), (29, 14), (27, 8), (36, 7), (35, 14), (37, 26)]), 'gold', 5, .68, .9, 0, .2, sh=1); s.fill(s.path([(27, 9), (28, 4), (35, 3.6), (36.4, 8.4)]), 'wood', 3, .5, .8); return s
def beam(R, w=560, h=104, n=11):
    """꿰뚫는 광선: 가늘게 겨누고 → 굵게 터졌다가 → 가늘어지며 꺼짐. 왼쪽에서 오른쪽으로"""
    TH = [2, 4, 34, 46, 50, 48, 44, 36, 22, 10, 4]; fr = []; N = noise(h, w, 9)
    for i in range(n):
        f = Cv(w, h); T = TH[i] * .92; W = np.roll(N, i * 46, 1); y = np.abs(f.y - h / 2) + (W - .5) * T * .34; hd = cl(f.x / 34) ** .5; q = y / (T * hd + 1e-6); 
        for lim, c in ((1, R[0]), (.88, R[1]), (.66, R[2]), (.42, R[3]), (.22, R[4])): f.put((q < lim) & (f.x > 3), c)
        if T > 20:
            for k in range(20): x = (k * 97 + i * 71) % w; yy = h / 2 + (k % 2 * 2 - 1) * (T * (.72 + .3 * ((k * 37 % 10) / 10))); m, _ = f.line((x, yy), (x + 26, yy), .6, 3); f.put(m, R[2 + k % 3])
        fr.append(f)
    return fr
def song(cols, R, w=330, h=120, n=14):
    """노래 물결: 오선지 띠가 굽이치며 나아가고 음표가 통통 튐"""
    fr = []
    for i in range(n):
        f = Cv(w, h); t = i / (n - 1); hd = w * min(1, t * 1.9 + .12); tl = w * cl((t - .5) / .5); U = (f.x - tl) / max(1, hd - tl); on = (U > 0) & (U < 1); mid = h / 2 + 15 * np.sin(f.x / 40 - t * 9); env = np.sin(np.pi * cl(U)) ** .4
        for k in range(5): y = mid + (k - 2) * 7.6 * env; f.put(on & (np.abs(f.y - y) < 1.7), R[1]); f.put(on & (np.abs(f.y - y) < .8), R[3])
        for k in range(9):
            x = w * (k + .6) / 9; 
            if not tl < x < hd - 4: continue
            y = h / 2 + 15 * math.sin(x / 40 - t * 9) + [-9, 8, -2, 12, -13, 3, -6, 10, 0][k] - 9 * abs(math.sin(t * 9 + k)); c = cols[k % len(cols)]; f.put(((f.x - x) / 6.6) ** 2 + ((f.y - y) / 5) ** 2 < 1, c); f.put((f.x > x + 4) & (f.x < x + 7) & (f.y > y - 25) & (f.y < y), c); f.put((f.x > x + 4) & (f.x < x + 15 - (f.y - y + 25) * .3) & (f.y > y - 25) & (f.y < y - 17), c); f.put(((f.x - x + 2) / 2.4) ** 2 + ((f.y - y + 1.4) / 1.6) ** 2 < 1, '#ffffff')
        fr.append(f.ink())
    return fr
def firework(cols, w=170, h=170, n=13, seed=3):
    z = np.random.default_rng(seed); L = [(a, z.uniform(.62, 1), cols[k % len(cols)]) for k, a in enumerate(np.linspace(0, 2 * np.pi, 30, endpoint=False))]; fr = []
    for i in range(n):
        f = Cv(w, h); t = i / (n - 1); e = 1 - (1 - t) ** 2.6
        if t < .25: d = np.hypot(f.x - w / 2, f.y - h / 2); aa = np.arctan2(f.y - h / 2, f.x - w / 2); st = .30 + .70 * np.abs(np.cos(aa * 4 + t * 3)) ** 5; f.put(d < 30 * (1 - t * 3) * st, '#ffd86a'); f.put(d < 21 * (1 - t * 3) * st, '#ffffff')
        for a, s, c in L:
            r1 = (w / 2 - 10) * s * e; r0 = r1 * (.45 + .5 * t); g = 16 * t * t; th = 4.4 * (1 - t) ** .6 + .6; p = lambda r: (w / 2 + math.cos(a) * r, h / 2 + math.sin(a) * r + g); m, _ = f.line(p(r0), p(r1), .5, th); f.put(m, c); d = np.hypot(f.x - p(r1)[0], f.y - p(r1)[1]); f.put(d < th * .55, '#fffbe0')
        fr.append(f.ink())
    return fr
# ── 큰 물건(ink.py로 빛을 받게 그림) ──
def pil(s): return Image.fromarray(s.out())
def spin(im, n, k=360): b = max(im.size); c = Image.new('RGBA', (int(b * 1.42),) * 2); c.paste(im, ((c.width - im.width) // 2, (c.height - im.height) // 2)); return [c.rotate(-k * i / n, Image.NEAREST) for i in range(n)]
def moon(S=250):
    s = Ico(S); m = s.fill(s.circ(32, 32, 29), 'gold', 26, .74, .45, 0, .05); [s.tone(s.circ(x, y, r) & m, -.09) for x, y, r in ((22, 20, 6.4), (45, 25, 5), (40, 46, 6.6), (17, 40, 4), (30, 34, 3), (50, 38, 2.6))]; [s.tone(s.circ(x - .8, y - .8, r * .8) & m, -.05) for x, y, r in ((22, 20, 6.4), (45, 25, 5), (40, 46, 6.6))]; return s
def pestle(S=210):
    """달토끼 절굿공이: 가운데가 잘록한 나무 공이, 양 끝에 놋쇠 띠"""
    s = Ico(S); s.fill(s.path(['S', (24, 2), (40, 2), (42, 16), (36, 28), (36, 34), (43, 46), (43, 61), (21, 61), (21, 46), (28, 34), (28, 28), (22, 16)]), 'wood', 10, .62, .95, 0, .2); [s.tone(s.path(['S', (x, 4), (x + d, 26), (x, 60)], False, .9), -.13) for x, d in ((28, 2), (33, 0), (37, -2))]
    for y in (10, 50): s.fill(s.path(['S', (20, y), (32, y + 1.8), (44, y), (44, y + 5), (32, y + 7), (20, y + 5)]), 'gold', 3, .62, .9, 0, .3)
    s.fill(s.heart(32, 21, 4.4), 'red', 3, .56, .8, 0, .4); return s
def mortar(S=150):
    s = Ico(S); s.fill(s.path(['S', (8, 22), (56, 22), (50, 40), (40, 46), (46, 60), (18, 60), (24, 46), (14, 40)]), 'stone', 12, .58, .95, .05, .1); s.fill(s.circ(32, 21, 25, 8), 'stone', 4, .7, .8); s.fill(s.circ(32, 21.6, 20, 5.6), 'snow', 5, .84, .5, seam=0); s.tone(s.path(['S', (12, 33), (32, 39), (52, 33)], False, 2.2), -.16); return s
def ramshield(S=190):
    """황금 방패: 말린 뿔 두 개와 산양 얼굴이 돋을새김"""
    s = Ico(S); o = lambda k: ['S', (32, 32 + 30 * k), (32 - 18 * k, 32 + 20 * k), (32 - 26 * k, 32 + 2 * k), (32 - 25 * k, 32 - 21 * k), (32 - 12 * k, 32 - 24 * k), (32, 32 - 30 * k), (32 + 12 * k, 32 - 24 * k), (32 + 25 * k, 32 - 21 * k), (32 + 26 * k, 32 + 2 * k), (32 + 18 * k, 32 + 20 * k)]
    s.fill(s.path(o(1)), 'gold', 3.4, .62, .9, .05, .25); m = s.fill(s.path(o(.86)), 'brass', 9, .46, .8, .06); s.tone(s.path(o(.80)) & ~s.path(o(.76)), .16); [s.fill(s.circ(32 + 23.4 * math.cos(a), 31 + 25 * math.sin(a), 1.5), 'gold', 1.4, .74, .8, 0, .4) for a in np.linspace(.3, 2 * math.pi + .3, 14, endpoint=False)]
    for d in (-1, 1): s.fill(s.path(['S'] + [(32 + d * (12 + (11 - i * .82) * math.cos(math.radians(-160 + i * 40))), 24 + (11 - i * .82) * math.sin(math.radians(-160 + i * 40))) for i in range(11)], False, 5.2), 'gold', 3, .60, .95, 0, .25, sh=1)
    s.fill(s.path(['S', (24, 22), (40, 22), (38, 40), (35, 50), (29, 50), (26, 40)]), 'gold', 6, .66, .9, 0, .25, sh=1); [s.fill(s.path([(32 + d * 7, 29), (32 + d * 2.6, 31.4), (32 + d * 6, 32.6)]), 'red', 1, .62, .3) for d in (-1, 1)]; s.tone(s.path([(29.5, 45), (32, 47), (34.5, 45)], False, 1.1), -.3); return s
def eye(S=250, slit=1.):
    """메두사의 눈: 비늘 눈꺼풀 사이 세로로 찢어진 금빛 눈"""
    s = Ico(S); a = ['S', (2, 32), (14, 19), (32, 13), (50, 19), (62, 32), (50, 45), (32, 51), (14, 45)]; s.fill(s.path(['S', (0, 32), (12, 14), (32, 7), (52, 14), (64, 32), (52, 50), (32, 57), (12, 50)]), 'leaf', 9, .44, .9)
    for k in range(15): t = math.pi * (k + .5) / 15; [s.fill(s.circ(32 - 28.5 * math.cos(t), 32 + d * (7 + 14.6 * math.sin(t)), 3.1, 2.7), 'leaf', 2.4, .52, .9, 0, .1) for d in (-1, 1)]
    m = s.fill(s.path(a), 'black', 6, .3, .5); s.fill(s.circ(32, 32, 17.4), 'gold', 14, .60, .5, 0, .1, on=m, seam=0); [s.tone(s.path([(32 + 7 * math.cos(q), 32 + 7 * math.sin(q)), (32 + 16.4 * math.cos(q + .1), 32 + 16.4 * math.sin(q + .1))], False, .8) & m, -.15 if k % 2 else .14) for k, q in enumerate(np.linspace(0, 2 * math.pi, 34, endpoint=False))]; s.fill(s.ring(32, 32, 16.8, 1.5), 'fire', 1, .42, .2, on=m, seam=0)
    s.fill(s.path(['S', (32, 16.6), (32 + 3.6 * slit, 32), (32, 47.4), (32 - 3.6 * slit, 32)]), 'black', 2, .12, .1, on=m, seam=0); s.fill(s.circ(26.4, 25, 3, 3.8, 30), 'snow', 2, .9, .1, on=m, seam=0); s.fill(s.circ(37, 38, 1.4), 'snow', 1, .86, .1, on=m, seam=0); return s
def sun(S=280):
    s = Ico(S); s.fill(s.star(32, 32, 31.4, 16, .74, 0), 'fire', 4, .56, .5); s.fill(s.star(32, 32, 27, 16, .82, 11.25), 'fire', 4, .72, .4, seam=0); m = s.fill(s.circ(32, 32, 18.4), 'gold', 17, .76, .5, 0, .15); s.tone(s.ring(32, 32, 15.6, 1), -.12); s.tone(s.ring(32, 32, 8, 1), -.08); [s.tone(s.path([(32 + 9 * math.cos(a), 32 + 9 * math.sin(a)), (32 + 14.4 * math.cos(a), 32 + 14.4 * math.sin(a))], False, 1.1), -.12) for a in np.linspace(0, 2 * math.pi, 12, endpoint=False)]; return s
def flag(S=230, ph=0.):
    """축제 깃발: 분홍·초록 천이 펄럭이고 끝에 금방울"""
    s = Ico(S); W = lambda x, y: (x, y + 2.6 * math.sin(x * .16 + ph) * (x - 14) / 40); top = [W(x, 7) for x in range(14, 61, 4)]; bot = [W(x, 35) for x in range(60, 13, -4)]; tail = [W(52, 21)]
    m = s.fill(s.path(['S'] + top + tail + bot), 'pink', 9, .6, .9); s.fill(s.path(['S'] + [W(x, 15.5) for x in range(14, 60, 4)] + [W(x, 26.5) for x in range(58, 13, -4)]), 'leaf', 6, .66, .8, on=m, seam=0); [s.tone(s.path(['S', W(x, 6), W(x + 1.5, 21), W(x, 36)], False, 3), .12 if k % 2 else -.12, on=m) for k, x in enumerate((20, 27, 34, 41, 48))]
    x, y = W(33, 21); s.fill(s.circ(x - 2, y + 4.6, 4.4, 3.4, -18), 'gold', 3, .7, .8, 0, .3); s.fill(s.box(x + .6, y - 8.6, 2.2, 13, .6), 'gold', 1, .66, .6); s.fill(s.path([(x + 1, y - 8.6), (x + 9, y - 5), (x + 9, y - 1), (x + 1, y - 4.4)]), 'gold', 1.4, .7, .6)
    s.fill(s.box(11, 3, 4.4, 60, 2), 'wood', 2, .6, .95, 0, .2); s.fill(s.circ(13.2, 3.6, 3.4), 'gold', 3, .66, .9, 0, .4); return s
def staff(L=430, T=40):
    """여의봉: 붉은 옻칠 몸에 양 끝 금 테와 구름 무늬"""
    from scipy.ndimage import gaussian_filter as gf; import ink; h, w = T, L; y, x = np.mgrid[0:h, 0:w] + .5; r = np.where((x < 58) | (x > w - 58), h * .46, h * .38); v = (y - h / 2) / r; on = (np.abs(v) < 1) & (x > 3) & (x < w - 3); lam = .60 - .44 * v - .1 * v * v + .34 * np.exp(-((v + .52) / .13) ** 2); im = np.zeros((h, w, 4), np.uint8); RG, RR = ink.R['gold'], ink.R['red']; gold = (x < 58) | (x > w - 58); b = np.zeros_like(on)
    for c in (10, 48, w - 48, w - 10): b |= np.abs(x - c) < 4
    lam = lam + .1 * b - .16 * ((np.abs(np.abs(x - 29) - 13) < 1.4) | (np.abs(np.abs(x - w + 29) - 13) < 1.4)); mk = (np.sin(x * .16) * 4 + h / 2 - y); cloud = (~gold) & (np.abs(mk) < 1.5); i = np.clip((lam * 8).astype(int), 0, 7); im[on & gold, :3] = RG[i[on & gold]]; im[on & ~gold, :3] = RR[np.clip(i, 0, 6)[on & ~gold]]; im[on & cloud, :3] = RG[np.clip(i + 1, 2, 7)[on & cloud]]; im[on, 3] = 255; p = np.pad(on, 1); o = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~on; im[o] = (*H(INK), 255); return Image.fromarray(im)
def paw(S=230, ramp='leather'):
    """곰의 큰 앞발(위에서 내려침): 발톱이 아래"""
    s = Ico(S); [s.fill(s.path(['S', (x - 3, 47), (x + 3, 47), (x + 2 + d, 55), (x + d * 2, 62.5), (x - 2 + d * .5, 55)]), 'bone', 3, .72, .9, 0, .3) for x, d in ((13, -1), (25, -.4), (39, .4), (51, 1))]; s.fill(s.path(['S', (14, 0), (50, 0), (56, 18), (59, 34), (50, 46), (32, 48), (14, 46), (5, 34), (8, 18)]), ramp, 16, .54, .95, 0, .1); [s.fill(s.circ(x, y, 7.4, 8), ramp, 7, .60, .95, 0, .1) for x, y in ((12, 42), (25, 46), (39, 46), (52, 42))]
    z = np.random.default_rng(3); [s.tone(s.path([(x, y), (x + dx, y + 5)], False, 1), d) for x, y, dx, d in ((z.uniform(12, 52), z.uniform(1, 34), z.uniform(-1.4, 1.4), z.choice([-.12, .11])) for _ in range(46))]; return s
# ── 종마다 한 장 ──
def base(k): R = P[k]; return dict(rune=rune(R), aura=aura(R), hit=burst(R, 120, 7, 14), ring=rings(R, 150, 8, 2, .42)), dict(rune=70, aura=60, hit=40, ring=46)
def build(k):
    R = P[k]; A, M = base(k); ad = lambda ms, **q: (A.update(q), M.update({n: ms for n in q})); one = lambda s: sprites([pil(s)]); DUST = ('#4a3426', '#8a6a48', '#c8a474'); FP = ('#8a5a3c', '#dcb57e', '#fff5da')
    if k == 'bear': ad(46, wave=cone(R, 190, 230, 9, 4, 58, 3.4, 11), quake=shock(R, 330, 140, 19, n=10, tall=44), crack=fissure(R, 360, 70, 11)); ad(60, paw=one(paw()), dome=dome(P['bighorn'])); ad(56, dust=puff(['#8a6a48', '#c8a474', '#ecd2a0'], 170, 104, 9, rise=44))
    if k == 'bison': ad(44, quake=shock(R, 300, 130, 17, n=10, tall=46), burst=boom(R, 170, 160, 10, smoke=DUST), crack=fissure(R, 420, 76, 11)); ad(54, dust=puff(['#8a6a48', '#c8a474', '#ecd2a0'], 190, 118, 9, rise=50))
    if k == 'dog': ad(50, bite=fangs(170, FP, R[:4], big=(1, 2)), blast=boom(R, 150, 150, 10), flame=blaze(R, 124, 156, 12)); ad(56, heal=heal(P["rooster"]), dome=dome(R))
    if k == 'ant': ad(50, spear=pillar(R, 130, 190, 11, 'spike', count=5), quake=shock(R, 260, 112, 15, n=9, tall=30), crack=fissure(R, 420, 70, 11)); ad(56, dust=puff(['#7a5030', '#b88850', '#e8c48a'], 140, 86, 8))
    if k == 'frog': ad(46, splash=crown(R), geyser=fount(R, 150, 200, 12, rock=('#1c68c0', '#a8ecff'), dens=60)); ad(58, heal=heal(R, mark='drop'))
    if k == 'tiger': ad(46, claw=crescent(330, 300, 40, 150, 224, 140, DOWNCUT, 22, R, twin=(-.34, -.17, 0, .17), clods=14, clod=(R[1], R[3])), bolt=bolt(R, 100, 250, 7), wave=cone(R, 190, 230, 9, 4, 58, 3.4, 11), blast=boom(R, 150, 150, 9, smoke=('#2a1450', '#4c2a86', '#7a4ab8')))
    if k == 'fox': ad(54, flame=blaze(R), orb=meteor(R, ('#083848', '#128894', '#3ce0c8', '#d8fff8'), 96, 46, 4, 12))
    if k == 'snake': ad(56, eye=sprites([pil(eye(230, .3 + .7 * abs(math.cos(i * math.pi / 6)))) for i in range(6)]), ray=beam(R, 420, 70), stone=pillar(['#2e2a34', '#5c5662', '#928c94', '#c8c4c4', '#f2f0ec'], 120, 130, 11, 'spike', count=4), mist=puff(['#1f8a5c', '#5ae48c', '#ccffc4'], 170, 96, 9)); ad(60, crackle=burst(['#2e2a34', '#5c5662', '#a8a2a8', '#e2dedc', '#ffffff'], 130, 7, 12))
    if k == 'rabbit': ad(60, moon=one(moon()), pestle=one(pestle())); ad(46, quake=crown(R, 300, 150, 11, 15, 46), star=firework(['#fff3b0', '#ffd86a', '#d8d0ff', '#ffffff'], 160, 160), dust=puff(['#b8b4ff', '#e6e0ff', '#ffffff'], 170, 100, 9)); ad(58, heal=heal(R, mark='star'))
    if k == 'rooster': ad(60, sun=one(sun())); ad(52, column=aura(R, 170, 260, 8, 9), wave=wavecut(R, 150, 260)); ad(58, heal=heal(R), feather=spin_feather(R))
    if k == 'crow': ad(48, beam=beam(R), blast=boom(R, 150, 150, 10, smoke=('#1a0a18', '#3c1830', '#6a3048'))); ad(60, eye=one(sun(170)), feather=spin_feather(['#120a18', '#241630', '#46325c', '#8a6aa8', '#e8d0ff']))
    if k == 'wolf': ad(42, slash=crescent(260, 210, 56, 104, 168, 90, SIDE, 26, R), down=crescent(240, 250, 48, 124, 156, 114, DOWNCUT, 28, R, clods=10, clod=(R[1], R[3])), blast=boom(R, 170, 170, 10, smoke=('#141c48', '#28408a', '#4a6ac8')), wave=cone(R, 170, 210, 9, 4, 54, 2.6, 9)); ad(60, moon=one(moon(200)))
    if k == 'eagle': ad(44, bolt=bolt(R, 120, 300, 8), blast=boom(R, 150, 150, 9, smoke=('#141a4c', '#2a48a0', '#4a78d8')), quake=rings(R, 230, 9, 3, .36), gust=gust(R, 260, 160, 9)); ad(60, feather=spin_feather(['#2a1a1c', '#5a3a30', '#9a6a48', '#e8c898', '#fff8e8']))
    if k == 'bighorn': ad(60, shield=one(ramshield())); ad(48, quake=shock(R, 260, 112, 15, n=10, tall=34), wave=wavecut(R, 140, 230), shine=flash(R, 260, 70, 8, -24)); ad(60, dome=dome(R)); ad(56, dust=puff(['#8a6a48', '#c8a474', '#ecd2a0'], 150, 92, 8))
    if k == 'grasshopper': C_ = ['#ff7ab0', '#ffd23a', '#6ae06a', '#5ab8ff', '#c88aff']; ad(80, flag=sprites([pil(flag(210, i * math.pi / 4)) for i in range(8)])); ad(56, song=song(C_, R), fire=firework(C_), fire2=firework(['#ffee8c', '#ffb03a', '#ffffff'], 140, 140, 12, 8)); ad(58, heal=heal(R, mark='star')); ad(48, quake=shock(R, 220, 96, 11, n=9, tall=26))
    if k == 'monkey': ad(60, staff=sprites([staff()])); ad(46, quake=shock(R, 420, 150, 23, n=10, tall=50), crack=fissure(R, 520, 84, 11), blast=boom(R, 170, 160, 10, smoke=DUST), smoke=puff(['#c8b8d8', '#ece4f4', '#ffffff'], 140, 96, 8)); ad(60, peel=one(peel()))
    im = save('ult_' + k, A, M); return im.size
def spin_feather(R, n=8):
    s = Ico(46); m = s.fill(s.path(['S', (56, 4), (60, 22), (46, 42), (22, 54), (12, 48), (18, 26), (36, 8)]), 'bone', 8, .5, .9); s.tone(s.path([(54, 8), (10, 60)], False, 2.4) & m, .3); s.fill(s.path([(20, 48), (6, 62)], False, 3), 'bone', 1.4, .7, .5); a = s.out(); L_ = a[..., :3] @ np.array([.35, .45, .2]); q = a[..., 3] > 0; C = np.array([H(c) for c in R], np.uint8); a[q, :3] = C[np.digitize(L_, (60, 120, 180, 225))][q]; return sprites(spin(Image.fromarray(a), n))
if __name__ == '__main__':
    for k in (sys.argv[1:] or P): print(k, build(k))
