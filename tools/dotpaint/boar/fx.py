"""우람멧돼지 공격 이펙트 도트(기술마다 다름). 칸마다 색을 정해 찍음(흐림·반투명 없음) → public/assets/fx/boar/<이름>.png (가로로 늘어선 장)
  python3 tools/dotpaint/boar/fx.py"""
import os, json, numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'public', 'assets', 'fx', 'boar'); os.makedirs(OUT, exist_ok=True)
H = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)); INK, P0, P1, P2, IV, WH = '#291a1f', '#4e2f8f', '#8a48e0', '#c79bff', '#f4e6be', '#ffffff'
E0, E1, E2, E3 = '#3a2620', '#5e3f2c', '#8c6240', '#c09a63'; V0, V1, V2, VT = '#2c3316', '#4d5a24', '#7f8f37', '#c4cf62'; R0, R1 = '#6b1424', '#f0242f'
rg = np.random.default_rng(12)
def noise(h, w, s): a = rg.random((h // s + 3, w // s + 3)); y, x = np.mgrid[0:h, 0:w] / s; i, j = y.astype(int), x.astype(int); u, v = y - i, x - j; return (a[i, j] * (1 - v) + a[i, j + 1] * v) * (1 - u) + (a[i + 1, j] * (1 - v) + a[i + 1, j + 1] * v) * u
class Cv:
    def __init__(s, w, h): s.w, s.h = w, h; s.a = np.zeros((h, w, 4), np.uint8); s.y, s.x = np.mgrid[0:h, 0:w] + .5
    def put(s, m, c): s.a[m, :3] = H(c); s.a[m, 3] = 255
    def ink(s, c=INK):
        k = s.a[..., 3] > 0; p = np.pad(k, 1); e = ~k & (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]); s.put(e, c); return s
    def line(s, a, b, w0, w1): d = np.subtract(b, a); u = np.clip(((s.x - a[0]) * d[0] + (s.y - a[1]) * d[1]) / (d @ d + 1e-9), 0, 1); return np.hypot(s.x - a[0] - u * d[0], s.y - a[1] - u * d[1]) <= (w0 + (w1 - w0) * u) / 2, u
def save(n, fr): im = Image.fromarray(np.concatenate([f.a for f in fr], 1)); im.save(os.path.join(OUT, n + '.png'), optimize=True); META[n] = [fr[0].w, fr[0].h, len(fr)]
META = {}; cl = lambda x, a=0, b=1: np.clip(x, a, b)
def crescent(w, h, cx, cy, rx, ry, spans, th, rot=0, twin=0, clods=0):
    """초승달 참격: 뿌리는 가늘고 가운데가 두꺼운 칼자국이 쓸고 지나감. spans = 장마다 (꼬리 각, 머리 각, 남은 정도)"""
    N = noise(h, w, 5); fr = []; c0 = [(rg.uniform(.25, .95), rg.uniform(-1, 1), rg.uniform(2, 4.5)) for _ in range(clods)]
    for i, (a0, a1, life) in enumerate(spans):
        f = Cv(w, h); q = np.radians(rot); X, Y = f.x - cx, f.y - cy; X, Y = X * np.cos(q) + Y * np.sin(q), -X * np.sin(q) + Y * np.cos(q); r = np.hypot(X / rx, Y / ry); an = np.degrees(np.arctan2(-Y, X)); an = (an - min(a0, a1) + 20) % 360 + min(a0, a1) - 20; u = (an - a0) / (a1 - a0 + 1e-6); T = th * np.sin(np.pi * cl(u) ** 1.5) ** .8 * (.35 + .65 * life)
        for off in ((0,) if not twin else (-twin, twin)):
            d = (1 + off - r) * min(rx, ry); on = (u > 0) & (u < 1) & (d > -T * .35) & (d < T) & (N + u * .55 > 1.02 - life * 1.02)
            for lo, hi, c in ((-.35, 1, P0), (-.3, .72, P1), (-.22, .45, P2), (-.12, .3, IV), (-.02, .2, WH)): f.put(on & (d > T * lo) & (d < T * hi) & (T > 1.2) & ((u > .28) | (c in (P0, P1))) & ((c != WH) | (u > .5)), c)
        for (cu, cd, cs) in c0:
            if i < 1: continue
            t = i / len(spans); aa = np.radians(a0 + (a1 - a0) * cu); px = cx + rx * (1 + .30 * t) * np.cos(aa) + 14 * t * cd; py = cy - ry * (1 + .3 * t) * np.sin(aa) - 34 * t + 60 * t * t; s_ = cs * (1 - .5 * t); m = (np.abs(f.x - px) + np.abs(f.y - py)) < s_; f.put(m, E1); f.put(m & (f.y < py), E3)
        fr.append(f.ink())
    return fr
# 엄니 올려치기: 아래에서 위로 크게 퍼 올리는 초승달
save('gore', crescent(116, 148, 36, 84, 66, 62, [(-80, -30, 1), (-85, 25, 1), (-70, 78, 1), (-30, 96, .9), (10, 104, .7), (40, 108, .48), (62, 112, .25)], 21, clods=9))
# 좌우로 찢기: 엄니 두 개가 나란히 긋는 자국
save('rip', crescent(150, 90, 74, 104, 68, 76, [(150, 118, 1), (155, 70, 1), (140, 38, 1), (110, 30, .85), (85, 27, .6), (65, 25, .32)], 11, twin=.12))
# 휩쓸기: 땅 가까이 넓게 도는 초승달 + 흙덩이
save('sweep', crescent(208, 124, 84, 62, 104, 42, [(120, 60, 1), (110, 0, 1), (75, -55, 1), (25, -100, 1), (-20, -128, .8), (-60, -140, .55), (-95, -148, .28)], 17, clods=16))
def bite():
    fr = []
    for i, (g, life) in enumerate(((34, 1), (20, 1), (3, 1), (0, 1), (2, .8), (6, .45))):
        f = Cv(96, 96); cy = 48
        for sg in (-1, 1):
            for j in range(-3, 4):
                L = (24 if abs(j) in (1,) else 14 if abs(j) != 3 else 9) * (life ** .5); x = 48 + j * 11.5; b = cy + sg * (g + L * .75) + sg * abs(j) ** 1.6 * 1.3; tip = b - sg * L; v = (f.y - b) / (tip - b); wd = 6.2 * (1 - cl(v)) ** .75; m = (v > -.18) & (v < 1) & (np.abs(f.x - x - (v * 3 * (1 if j <= 0 else -1))) < wd); f.put(m, IV); f.put(m & (f.x > x + 1.4), E3); f.put(m & (v < .06), P1)
        if i in (2, 3):
            for k in range(10): a = k * np.pi / 5 + .3; r0, r1 = (10, 26) if i == 2 else (26, 40); m, _ = f.line((48 + r0 * np.cos(a), cy + r0 * np.sin(a) * .7), (48 + r1 * np.cos(a), cy + r1 * np.sin(a) * .7), 4, 1); f.put(m, WH if k % 2 else R1)
        fr.append(f.ink())
    return fr
save('bite', bite())
def shock():
    """내려찍기: 납작한 고리가 퍼지며 둘레 땅이 뾰족하게 솟음"""
    n = 9; fr = []; N = noise(108, 236, 6); sp = [(k * 2 * np.pi / 15 + rg.uniform(-.12, .12), rg.uniform(.75, 1.25)) for k in range(15)]
    for i in range(n):
        t = (i + .6) / n; f = Cv(236, 108); cx, cy = 118, 74; e = 1 - (1 - t) ** 2.4; R = 14 + 92 * e; r = np.hypot((f.x - cx), (f.y - cy) / .33); T = 15 * (1 - t) ** .8 + 1.5
        for lo, hi, c in ((-1, 1, P0), (-.6, .75, P1), (-.3, .5, P2), (-.1, .25, IV)): f.put((r > R + T * lo) & (r < R + T * hi) & (N > t * .9 - .15), c)
        r2 = R * .55; f.put((np.abs(r - r2) < T * .28) & (N > t * 1.05), P1)
        for a, s in sorted(sp, key=lambda q: np.sin(q[0])):
            x, y = cx + R * .93 * np.cos(a), cy + R * .93 * .33 * np.sin(a); g = np.sin(np.pi * cl(t * 1.15)) ** .8 * 30 * s; lean = np.cos(a) * 9; v = (y + 3 - f.y) / (g + .01); wd = (8.5 * s) * (1 - cl(v)); m = (v > 0) & (v < 1) & (np.abs(f.x - x - lean * v) < wd)
            if g > 4: f.put(m, E1); f.put(m & (f.x < x + lean * v - wd * .15), E2); f.put(m & (f.x < x + lean * v - wd * .55), E3)
        fr.append(f.ink())
    return fr
save('shock', shock())
def spike():
    """대지 쪼개기: 땅이 갈라지며 바위 송곳 세 개가 솟았다 무너짐"""
    n = 10; fr = []; cr = [[(0, 0)] for _ in range(6)]
    for k, L in enumerate(cr):
        a = [.05, .9, 2.3, 3.2, 4.0, 5.5][k]
        for _ in range(4): x, y = L[-1]; s = rg.uniform(8, 13); a2 = a + rg.uniform(-.7, .7); L.append((x + s * np.cos(a2), y + s * np.sin(a2) * .33))
    hs = [1, 1, 1, .98, .95, .9, .82, .6, .34, .1]; up = [.18, .72, 1.1, 1.0, 1.0, 1, 1, .8, .5, .2]
    for i in range(n):
        f = Cv(108, 120); cx, cy = 54, 104; g = cl((i + 1) / 3)
        for L in cr:
            for p, q in zip(L, L[1:]):
                if np.hypot(*q) < 50 * g and hs[i] > .3: m, _ = f.line((cx + p[0], cy + p[1]), (cx + q[0], cy + q[1]), 4.2 * hs[i], 2.6 * hs[i]); f.put(m, INK); m, _ = f.line((cx + p[0], cy + p[1]), (cx + q[0], cy + q[1]), 1.8 * hs[i], 1.0 * hs[i]); f.put(m, P1 if i < 6 else P0)
        for x, h, w, ln in ((-25, 50, 12, -9), (24, 56, 12, 10), (0, 88, 17, 1)):
            G = h * up[i]; v = (cy + 5 - f.y) / (G + .01); st = np.floor(v * 3.4 + .13 * abs(x) % 1); wd = w * (1.08 - (st + (v * 3.4 + .13 * abs(x) % 1 - st) * .75) / 3.9) * (v < 1); wd = np.where(v > .8, w * (1 - cl(v)) * 1.15, wd); X = f.x - cx - x - ln * v + 1.6 * np.where(st % 2 == 0, 1, -1) * (v < .8); m = (v > 0) & (v < 1) & (np.abs(X) < wd); f.put(m, E1); f.put(m & (X < -wd * .05), E2); f.put(m & (X < -wd * .5), E3); f.put(m & (np.abs((v * 3.4 + .13 * abs(x) % 1) % 1 - .04) < .045) & (X > -wd * .4), E0); f.put(m & (X > wd * .62), E0)
            if i in (1, 2): f.put(m & (v > .8), IV)
        if 0 < i < 6:
            for k in range(9): a = k * .7 + .4; t = i / 6; px, py = cx + (10 + 48 * t) * np.cos(a), cy - 6 - 70 * t * abs(np.sin(a * 1.7)) + 60 * t * t; s = 3.6 * (1 - t * .6); m = (np.abs(f.x - px) + np.abs(f.y - py)) < s; f.put(m, E2)
        fr.append(f.ink())
    return fr
save('spike', spike())
def thorn():
    """가시덩굴: 굵은 덩굴이 땅을 뚫고 몸을 휘감듯 치솟음. 끝은 보랏빛 가시"""
    n = 11; fr = []; grow = [.15, .5, .86, 1.04, 1, 1, 1, 1, .8, .45, .15]; vs = [(-18, 1.05, 1, .2), (18, 1.0, -1, .5), (0, 1.3, 1, 2.2)]
    for i in range(n):
        f = Cv(104, 128); cx, cy = 52, 116
        m = (((f.x - cx) / (34 * cl(grow[i] * 1.4, 0, 1) + 1)) ** 2 + ((f.y - cy) / (8 * cl(grow[i] * 1.4, 0, 1) + .5)) ** 2) < 1; f.put(m, E0); f.put(m & (f.y < cy - 1), E1)
        for bx, k, sd, ph in vs:
            L = 86 * k * grow[i]; pts = [(cx + bx * (1 - .35 * s) + sd * 21 * np.sin(s * 6.0 + ph + i * .18 * s) * s ** .55, cy - L * s * (1 - .13 * s)) for s in np.linspace(0, 1, 21)]
            for a, (p, q) in enumerate(zip(pts, pts[1:])):
                s = a / 20; w = 10.5 * (1 - s) ** .8 + 2.2; m, u = f.line(p, q, w, w - .5); f.put(m, V1); X = (f.x - (p[0] + u * (q[0] - p[0]))); f.put(m & (X < -w * .05), V2); f.put(m & (X < -w * .28), VT); f.put(m & (X > w * .3), V0)
                if a % 3 == 1 and a > 1:
                    d = np.subtract(q, p); d = d / (np.hypot(*d) + 1e-6); z = 1 if (a // 3) % 2 else -1; tip = (p[0] - z * d[1] * (w * .5 + 8 - 3 * s), p[1] + z * d[0] * (w * .5 + 8 - 3 * s) - 2.5); m, u = f.line((p[0] - z * d[1] * w * .3, p[1] + z * d[0] * w * .3), tip, 5.2, .6); f.put(m, E2); f.put(m & (u > .45), IV)
            m, _ = f.line(pts[-2], (pts[-1][0] + (pts[-1][0] - pts[-3][0]) * .9, pts[-1][1] - 8), 4.4, .6); f.put(m, P1); f.put(m & (f.x < pts[-1][0]), P2)
        fr.append(f.ink())
    return fr
save('thorn', thorn())
def roar():
    """포효: 앞으로 퍼지는 겹겹의 소리 물결"""
    n = 7; fr = []; N = noise(136, 120, 4)
    for i in range(n):
        f = Cv(120, 136); cx, cy = 6, 68; an = np.degrees(np.arctan2(f.y - cy, f.x - cx))
        for k in range(3):
            t = (i - k * .9 + .8) / n
            if t <= 0 or t >= 1: continue
            R = 14 + 98 * t; r = np.hypot(f.x - cx, f.y - cy) + 2.4 * np.sin(np.radians(an * 9) + k); T = 8 * (1 - t) + 2; sp = 44 - 8 * t; on = (np.abs(an) < sp) & (N > t * .85 - .1)
            for lo, hi, c in ((-1, 1, P0), (-.55, .7, P1), (-.2, .4, P2)): f.put(on & (r > R + T * lo) & (r < R + T * hi), c)
        fr.append(f.ink())
    return fr
save('roar', roar())
def dust():
    n = 8; fr = []; B = [(rg.uniform(-1, 1), rg.uniform(.2, 1), rg.uniform(5, 10)) for _ in range(15)]
    for i in range(n):
        t = (i + .5) / n; f = Cv(112, 72); m0 = np.zeros((72, 112), bool); L = np.zeros((72, 112))
        for bx, by, br in B: x = 56 + bx * (12 + 44 * t ** .55); y = 64 - by * 34 * t ** .6; r = br * (.55 + 1.1 * t ** .5) * (1 - cl((t - .55) / .45) * .85); d = np.hypot(f.x - x, f.y - y); m0 |= d < r; L = np.maximum(L, (d < r) * (1 - (np.hypot(f.x - x + r * .3, f.y - y + r * .4)) / (r * 1.5)))
        N = noise(72, 112, 5); m0 &= N > (t - .5) * 1.25; f.put(m0, '#a08a66'); f.put(m0 & (L > .30), '#c9b58a'); f.put(m0 & (L > .58), '#efe2ba'); fr.append(f.ink('#7a6446'))
    return fr
save('dust', dust())
json.dump(META, open(os.path.join(OUT, 'meta.json'), 'w'))
if __name__ == '__main__':
    import sys
    if len(sys.argv) > 1:
        ks = list(META); rows = [Image.open(os.path.join(OUT, k + '.png')) for k in ks]; W = max(r.width for r in rows); o = Image.new('RGBA', (W, sum(r.height for r in rows)), (120, 150, 112, 255)); y = 0
        for r in rows: o.paste(r, (0, y), r); y += r.height
        o.convert('RGB').save(sys.argv[1]); print(o.size, META)
