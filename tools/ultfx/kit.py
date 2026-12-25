"""이펙트 도트를 찍는 붓(칸마다 색을 정해 찍음, 흐림 없음). 보스 작업창의 tools/dotpaint/boss/fxkit.py에서 필살기에 쓰는 것만 가져옴
R = 어두운 색 … 밝은 색(4~5개)"""
import os, json, re, numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
H = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)); INK = '#291a1f'; cl = lambda x, a=0, b=1: np.clip(x, a, b); rg = np.random.default_rng(7)
ZF = 1      # 이펙트 도트 촘촘하기. 1 = 캐릭터 도트와 같은 굵기(화면에서 두 배로 키워 씀, ultActs.js의 DOT). 2로 하면 그림판 메모리가 네 배
def noise(h, w, s): a = rg.random((h // s + 3, w // s + 3)); y, x = np.mgrid[0:h * ZF, 0:w * ZF] / s / ZF; i, j = y.astype(int), x.astype(int); u, v = y - i, x - j; return (a[i, j] * (1 - v) + a[i, j + 1] * v) * (1 - u) + (a[i + 1, j] * (1 - v) + a[i + 1, j + 1] * v) * u
class Cv:
    def __init__(s, w, h): s.w, s.h = w, h; s.a = np.zeros((h * ZF, w * ZF, 4), np.uint8); s.y, s.x = (np.mgrid[0:h * ZF, 0:w * ZF] + .5) / ZF
    def put(s, m, c): s.a[m, :3] = H(c); s.a[m, 3] = 255
    def cut(s, m): s.a[m] = 0
    def ink(s, c=INK):
        k = s.a[..., 3] > 0; p = np.pad(k, 1); e = ~k & (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]); s.put(e, c); return s
    def line(s, a, b, w0, w1): d = np.subtract(b, a); u = np.clip(((s.x - a[0]) * d[0] + (s.y - a[1]) * d[1]) / (d @ d + 1e-9), 0, 1); return np.hypot(s.x - a[0] - u * d[0], s.y - a[1] - u * d[1]) <= (w0 + (w1 - w0) * u) / 2, u
    def poly(s, pts):
        from PIL import ImageDraw
        im = Image.new('L', (s.w * 6, s.h * 6)); ImageDraw.Draw(im).polygon([(x * 6, y * 6) for x, y in pts], fill=255); return np.asarray(im.resize((s.w * ZF, s.h * ZF), Image.BOX)) > 110
def crescent(w, h, cx, cy, rx, ry, spans, th, R, rot=0, twin=(0,), clods=0, clod=('#5e3f2c', '#c09a63')):
    """초승달 참격. spans = 장마다 (꼬리 각, 머리 각, 남은 정도). twin = 나란한 줄들의 반지름 치우침"""
    N = noise(h, w, 5); fr = []; c0 = [(rg.uniform(.25, .95), rg.uniform(-1, 1), rg.uniform(2, 4.5)) for _ in range(clods)]; bands = [(-.35, 1, R[0]), (-.3, .72, R[1]), (-.22, .45, R[2]), (-.12, .3, R[3])] + ([(-.02, .2, R[4])] if len(R) > 4 else [])
    for i, (a0, a1, life) in enumerate(spans):
        f = Cv(w, h); q = np.radians(rot); X, Y = f.x - cx, f.y - cy; X, Y = X * np.cos(q) + Y * np.sin(q), -X * np.sin(q) + Y * np.cos(q); r = np.hypot(X / rx, Y / ry); an = np.degrees(np.arctan2(-Y, X)); an = (an - min(a0, a1) + 20) % 360 + min(a0, a1) - 20; u = (an - a0) / (a1 - a0 + 1e-6); T = th * np.sin(np.pi * cl(u) ** 1.5) ** .8 * (.35 + .65 * life)
        for off in twin:
            d = (1 + off - r) * min(rx, ry); on = (u > 0) & (u < 1) & (d > -T * .35) & (d < T) & (N + u * .55 > 1.02 - life * 1.02)
            for k, (lo, hi, c) in enumerate(bands): f.put(on & (d > T * lo) & (d < T * hi) & (T > 1.2) & ((u > .28) | (k < 2)) & ((k < 4) | (u > .5)), c)
        for (cu, cd, cs) in c0:
            if i < 1: continue
            t = i / len(spans); aa = np.radians(a0 + (a1 - a0) * cu); px = cx + rx * (1 + .30 * t) * np.cos(aa) + 14 * t * cd; py = cy - ry * (1 + .3 * t) * np.sin(aa) - 34 * t + 60 * t * t; s_ = cs * (1 - .5 * t); m = (np.abs(f.x - px) + np.abs(f.y - py)) < s_; f.put(m, clod[0]); f.put(m & (f.y < py), clod[1])
        fr.append(f.ink())
    return fr
UPCUT = [(-80, -30, 1), (-85, 25, 1), (-70, 78, 1), (-30, 96, .9), (10, 104, .7), (40, 108, .48), (62, 112, .25)]
DOWNCUT = [(100, 60, 1), (105, 10, 1), (85, -45, 1), (45, -75, .9), (5, -88, .65), (-30, -94, .4), (-55, -98, .2)]
SIDE = [(120, 60, 1), (110, 0, 1), (75, -55, 1), (25, -100, 1), (-20, -128, .8), (-60, -140, .55), (-95, -148, .28)]
def rake(w, h, R, n=3, gap=.17, th=9): return crescent(w, h, w * .16, h * .52, w * .60, h * .40, DOWNCUT[:7], th, R, twin=tuple((i - (n - 1) / 2) * gap for i in range(n)))
def shock(R, w=236, h=108, spikes=15, S=('#5e3f2c', '#8c6240', '#c09a63'), n=9, tall=30, crack=None):
    """땅을 내려친 고리. spikes = 둘레에 솟는 것 수(0 = 고리만), S = 그 색"""
    fr = []; N = noise(h, w, 6); sp = [(k * 2 * np.pi / max(1, spikes) + rg.uniform(-.12, .12), rg.uniform(.75, 1.25)) for k in range(spikes)]; ck = [(k * 2 * np.pi / 9 + rg.uniform(-.2, .2), rg.uniform(.6, 1)) for k in range(9)]
    for i in range(n):
        t = (i + .6) / n; f = Cv(w, h); cx, cy = w / 2, h * .685; e = 1 - (1 - t) ** 2.4; R_ = 14 + (w / 2 - 26) * e; r = np.hypot((f.x - cx), (f.y - cy) / .33); T = 15 * (1 - t) ** .8 + 1.5
        if crack and t < .85:
            for a, L in ck:
                p = (cx, cy)
                for q in range(4): a2 = a + .35 * np.sin(q * 2.1 + a * 5); z = (p[0] + 21 * L * np.cos(a2) * min(1, e * 1.3), p[1] + 21 * L * .33 * np.sin(a2) * min(1, e * 1.3)); m, _ = f.line(p, z, 4 * (1 - t) + 1, 3 * (1 - t) + .6); f.put(m, INK); m, _ = f.line(p, z, 2 * (1 - t), 1.4 * (1 - t)); f.put(m, crack); p = z
        for lo, hi, c in ((-1, 1, R[0]), (-.6, .75, R[1]), (-.3, .5, R[2]), (-.1, .25, R[3])): f.put((r > R_ + T * lo) & (r < R_ + T * hi) & (N > t * .9 - .15), c)
        f.put((np.abs(r - R_ * .55) < T * .28) & (N > t * 1.05), R[1])
        for a, s in sorted(sp, key=lambda q: np.sin(q[0])):
            x, y = cx + R_ * .93 * np.cos(a), cy + R_ * .93 * .33 * np.sin(a); g = np.sin(np.pi * cl(t * 1.15)) ** .8 * tall * s; lean = np.cos(a) * 9; v = (y + 3 - f.y) / (g + .01); wd = (8.5 * s) * (1 - cl(v)); m = (v > 0) & (v < 1) & (np.abs(f.x - x - lean * v) < wd)
            if g > 4: f.put(m, S[0]); f.put(m & (f.x < x + lean * v - wd * .15), S[1]); f.put(m & (f.x < x + lean * v - wd * .55), S[2])
        fr.append(f.ink())
    return fr
def cone(R, w=120, h=136, n=7, waves=3, spread=44, jag=2.4, jn=9):
    """앞으로 퍼지는 겹겹의 물결(포효·음파·숨결)"""
    fr = []; N = noise(h, w, 4)
    for i in range(n):
        f = Cv(w, h); cx, cy = 6, h / 2; an = np.degrees(np.arctan2(f.y - cy, f.x - cx))
        for k in range(waves):
            t = (i - k * .9 + .8) / n
            if t <= 0 or t >= 1: continue
            R_ = 14 + (w - 22) * t; r = np.hypot(f.x - cx, f.y - cy) + jag * np.sin(np.radians(an * jn) + k); T = 8 * (1 - t) + 2; on = (np.abs(an) < spread - 8 * t) & (N > t * .85 - .1)
            for lo, hi, c in ((-1, 1, R[0]), (-.55, .7, R[1]), (-.2, .4, R[2])): f.put(on & (r > R_ + T * lo) & (r < R_ + T * hi), c)
        fr.append(f.ink())
    return fr
def rings(R, s=110, n=7, waves=2, flat=1.0):
    """과녁에서 울리는 고리"""
    fr = []; h = int(s * flat) + 8; N = noise(h, s, 4)
    for i in range(n):
        f = Cv(s, h)
        for k in range(waves):
            t = (i - k * 2.2 + 1) / n
            if t <= 0 or t >= 1: continue
            R_ = 6 + (s / 2 - 10) * t; r = np.hypot(f.x - s / 2, (f.y - h / 2) / flat); T = 4 * (1 - t) + 1.2
            for lo, hi, c in ((-1, 1, R[0]), (-.6, .7, R[1]), (-.2, .4, R[3])): f.put((r > R_ + T * lo) & (r < R_ + T * hi) & (N > t * .8 - .2), c)
        fr.append(f.ink())
    return fr
def burst(R, s=100, n=6, rays=12):
    """별 모양으로 터짐"""
    fr = []; A = [(k * 2 * np.pi / rays + rg.uniform(-.12, .12), rg.uniform(.65, 1.1)) for k in range(rays)]
    for i in range(n):
        t = (i + .5) / n; f = Cv(s, s); c = s / 2
        for a, L in A:
            r0, r1 = (s * .40) * max(0, t * 1.5 - .5) * L, s * .46 * min(1, t * 2.2) * L
            if r1 - r0 < 2: continue
            for w_, col in ((9, R[1]), (5.5, R[2]), (2.6, R[-1])): m, _ = f.line((c + r0 * np.cos(a), c + r0 * np.sin(a)), (c + r1 * np.cos(a), c + r1 * np.sin(a)), w_ * (1 - t * .75), .8); f.put(m, col)
        q = s * .17 * (1 - t) ** .7 * (1 if t < .5 else 1 - (t - .5) * 2); an = np.arctan2(f.y - c, f.x - c); d = np.hypot(f.x - c, f.y - c) / (.72 + .55 * np.abs(np.cos(an * rays / 4 + .5)) ** 5 + .16 * np.cos(an * 3 + 1))      # 둥근 점 대신 뾰족한 번쩍임
        if q > 1: f.put(d < q * 1.25, R[2]); f.put(d < q, R[-1])
        fr.append(f.ink())
    return fr
def gust(R, w=190, h=120, n=8, seed=3):
    """바람: 앞으로 쓸고 가는 굽은 줄기들과 끝의 말린 꼬리"""
    g = np.random.default_rng(seed); L = [(g.uniform(.12, .88), g.uniform(0, .35), g.uniform(.45, .8), g.uniform(-1, 1), g.uniform(4.5, 8.5)) for _ in range(8)]; fr = []
    for i in range(n):
        t = (i + .7) / n; f = Cv(w, h)
        for y0, d, ln, cv, th in L:
            hd = cl((t - d) / (1 - d) * 1.5, 0, 1.5); tl = max(0, hd - ln)
            if hd <= 0.03 or tl >= 1: continue
            P = [(8 + (w - 40) * s, h * y0 + 16 * cv * np.sin(s * 2.6) + (h * .5 - h * y0) * .10 * s) for s in np.linspace(tl, min(hd, 1), 16)]
            if hd >= 1: x, y = P[-1]; z = 1 if cv > 0 else -1; P += [(x + 11 * np.sin(q), y - z * 9 * (1 - np.cos(q))) for q in np.linspace(.3, 4.2 * min(1, (hd - 1) * 3 + .2), 8)]
            for c, k in ((R[1], 1), (R[2], .62), (R[-1], .28)):
                for a, (p, q) in enumerate(zip(P, P[1:])): s = a / len(P); wd = th * k * np.sin(np.pi * cl(s * .92 + .06)) ** .6 * (1 - cl((t - .7) / .3) * .6); m, _ = f.line(p, q, wd, wd); f.put(m, c)
        fr.append(f.ink())
    return fr
def pillar(R, w=96, h=132, n=9, style='spike', core=None, seed=1, count=3):
    """땅에서 솟는 것. style: spike 송곳(얼음·그림자·수정) · bone 뼈 · flame 불기둥·독기 · claw 휘어 오르는 발톱"""
    g = np.random.default_rng(seed); up = ([.25, .8, 1.12, 1.02, 1, 1, .85, .5, .2] + [.1] * 9)[:n]; cx, cy = w / 2, h - 14; fr = []; N = noise(h * 2, w, 7); V = [(0, 1, 1, 0)] + [((-1) ** k * w * (.15 + .09 * (k // 2)) + g.uniform(-2, 2), g.uniform(.52, .74), .72, (-1) ** k * g.uniform(5, 12)) for k in range(1, count)]
    for i in range(n):
        f = Cv(w, h); G = up[i]; m = (((f.x - cx) / (w * .40 * min(1, G + .2))) ** 2 + ((f.y - cy) / 7.5) ** 2) < 1; f.put(m, INK); f.put(m & (((f.x - cx) / (w * .32 * min(1, G + .2))) ** 2 + ((f.y - cy) / 5) ** 2 < 1), R[0])
        for x, k, wk, ln in sorted(V, key=lambda q: -abs(q[0])):
            L = (h - 24) * k * G; e = 1 - ((f.x - cx) / (w * .40)) ** 2; v = (cy - 2 + 7 * np.sqrt(np.maximum(0, e)) - 3 * abs(x) / (w * .3) - f.y) / (L + .01)
            if style == 'flame':
                X = f.x - cx - x - ln * v - 5 * np.sin(v * 6 + i * 1.3 + x); wd = w * .17 * wk * (1 - cl(v) ** 1.6) * (1.05 + .25 * np.sin(v * 11 - i * 2 + x)); q = N[(np.arange(h * ZF)[:, None] + i * 9 * ZF) % (2 * h * ZF), np.arange(w * ZF)[None]]; m = (v > 0) & (v < 1) & (np.abs(X) < wd) & (q > cl(v - .55) * 1.6)
                f.put(m, R[1]); f.put(m & (np.abs(X) < wd * .68), R[2]); f.put(m & (np.abs(X) < wd * .36) & (v < .8), R[-1])
            elif style == 'claw':
                X = f.x - cx - x - (1 if x <= 0 else -1) * 16 * v ** 2; wd = w * .11 * wk * (1 - cl(v)) ** .6; m = (v > 0) & (v < 1) & (np.abs(X) < wd); f.put(m, R[1]); f.put(m & (X < wd * .2), R[2]); f.put(m & (X < -wd * .35), R[-1])
            elif style == 'bone':
                X = f.x - cx - x - ln * v; wd = w * .075 * wk * (1 - .45 * cl(v)) + 2.6 * wk * np.exp(-((v - .06) / .07) ** 2); m = (v > 0) & (v < .86) & (np.abs(X) < wd); m |= (v >= .84) & (v < 1) & (np.abs(X) < w * .062 * wk * (1 - (v - .84) / .16)); f.put(m, R[1]); f.put(m & (X < wd * .25), R[2]); f.put(m & (X < -wd * .3), R[-1])
            else:
                st = np.floor(v * 3.2 + .17 * abs(x) % 1); X = f.x - cx - x - ln * v; wd = w * .13 * wk * (1 - cl(v)) ** .85; m = (v > 0) & (v < 1) & (np.abs(X) < wd); f.put(m, R[1]); f.put(m & (X < wd * .1), R[2]); f.put(m & (X < -wd * .45), R[-1]); f.put(m & (np.abs(X - wd * .1) < .7) & (v < .8), core or R[0])
        if i:
            for k in range(9): a = np.pi * (k + .5) / 9; px, py = cx + w * .37 * min(1, G + .25) * np.cos(a), cy + 1 + 6 * np.sin(a); s = (2.6 + 2.4 * ((k * 7) % 3) / 2) * min(1, G + .35); m = (np.abs(f.x - px) * .8 + np.abs(f.y - py)) < s; f.put(m, R[1]); f.put(m & (f.x + f.y < px + py - s * .3), R[2])
        if 0 < i < 6:
            for k in range(8): a = k * .8 + .3; t = i / 6; px, py = cx + (8 + w * .42 * t) * np.cos(a), cy - 4 - h * .5 * t * abs(np.sin(a * 1.7)) + h * .45 * t * t; s = 3.4 * (1 - t * .6); f.put((np.abs(f.x - px) + np.abs(f.y - py)) < s, R[2])
        fr.append(f.ink())
    return fr
def puff(R, w=112, h=72, n=8, ink=None, rise=34, seed=5):
    """먼지·안개·연기 뭉치"""
    g = np.random.default_rng(seed); B = [(g.uniform(-1, 1), g.uniform(.2, 1), g.uniform(5, 10)) for _ in range(15)]; fr = []
    for i in range(n):
        t = (i + .5) / n; f = Cv(w, h); m0 = np.zeros(f.x.shape, bool); L = np.zeros(f.x.shape); k = w / 112
        for bx, by, br in B: x = w / 2 + bx * (12 + 44 * t ** .55) * k; y = h - 8 - by * rise * t ** .6; r = br * k * (.55 + 1.1 * t ** .5) * (1 - cl((t - .55) / .45) * .85); d = np.hypot(f.x - x, f.y - y); m0 |= d < r; L = np.maximum(L, (d < r) * (1 - (np.hypot(f.x - x + r * .3, f.y - y + r * .4)) / (r * 1.5)))
        N = noise(h, w, 5); m0 &= N > (t - .5) * 1.25; f.put(m0, R[0]); f.put(m0 & (L > .30), R[1]); f.put(m0 & (L > .58), R[2]); fr.append(f.ink(ink or INK))
    return fr
def bolt(R, w=70, h=170, n=6, seed=2):
    """내리꽂히는 번개"""
    g = np.random.default_rng(seed); fr = []
    for i in range(n):
        f = Cv(w, h); P = [(w / 2, 0)]
        for k in range(9): P.append((w / 2 + g.uniform(-13, 13) * (1 - k / 11), (k + 1) * (h - 12) / 9))
        P[-1] = (w / 2, h - 10); life = [1, 1, .8, 1, .55, .28][i % 6]; far = [.55, 1, 1, 1, 1, 1][i % 6]; P = P[:int(len(P) * far) + 1]; br = [(P[3], (P[3][0] + 18, P[3][1] + 26)), (P[5 if len(P) > 5 else 2], (P[5 if len(P) > 5 else 2][0] - 18, P[5 if len(P) > 5 else 2][1] + 24))]
        for c, wd in ((R[1], 11), (R[2], 6.5), (R[-1], 3)):
            for p, q in list(zip(P, P[1:])): m, _ = f.line(p, q, wd * life, wd * life); f.put(m, c)
            for p, q in br: m, _ = f.line(p, q, wd * life * .55, .8); f.put(m, c)
        fr.append(f.ink())
    return fr
def flash(R, w=330, h=70, n=8, tilt=-7):
    """일섬: 화면을 가르는 한 줄. 번쩍 → 가늘어지며 갈라짐"""
    fr = []; q = np.radians(tilt)
    for i in range(n):
        f = Cv(w, h); X = (f.x - w / 2) * np.cos(q) + (f.y - h / 2) * np.sin(q); Y = -(f.x - w / 2) * np.sin(q) + (f.y - h / 2) * np.cos(q); L = w * .49 * min(1, .35 + i * .45); u = X / L; T = [7, 11, 9, 6, 4, 2.6, 1.6, .9][i % 8]; gap = max(0, i - 4) * 1.5
        for k, c in ((1, R[1]), (.66, R[2]), (.34, R[-1])): f.put((np.abs(u) < 1) & (np.abs(np.abs(Y) - gap) < T * k * np.sqrt(np.maximum(0, 1 - np.abs(u) ** 1.6))), c)
        for k in range(10): x = ((k * 61 % 100) / 50 - 1) * L * .9; s = 1 if k % 2 else -1; d = 4 + i * 2.6 * (.5 + (k * 29 % 10) / 10); m = (np.abs(X - x) * .35 + np.abs(Y - s * d)) < 2.6 * (1 - i / n); f.put(m & (i > 0), R[2])
        fr.append(f.ink(R[0]) if i < 4 else f)      # 가늘어진 뒤에는 바깥선 없이(점선처럼 보이지 않게)
    return fr
def boom(R, w=150, h=150, n=10, smoke=('#2a2024', '#453a3c', '#6b5c58'), seed=4, flat=1.0, up=26):
    """불덩이 폭발: 뭉게뭉게 부풀며 하얀 속 → 노랑 → 주황 → 검은 연기로 식음. R = 어두운 색 … 흰 색(5개)"""
    g = np.random.default_rng(seed); B = [(0, 0, 1.0)] + [(np.cos(a) * r, np.sin(a) * r * .8, q) for a, r, q in zip(g.uniform(0, 2 * np.pi, 13), g.uniform(.45, 1, 13), g.uniform(.38, .72, 13))]; N = noise(h, w, 9) * .6 + noise(h, w, 4) * .4; fr = []; SP = [(g.uniform(0, 2 * np.pi), g.uniform(.7, 1.25), g.uniform(1.6, 3.6)) for _ in range(16)]
    for i in range(n):
        f = Cv(w, h); t = (i + .7) / n; e = 1 - (1 - t) ** 2.6; S = min(w, h) * .27 * (.45 + .75 * e); cx, cy = w / 2, h * .56 - up * t ** 1.4; v = np.full(f.x.shape, -9.); lit = np.zeros(f.x.shape)
        for bx, by, q in B:
            x, y, r = cx + bx * S * 1.05, cy + by * S * flat, S * q * (1.0 if t < .5 else 1 - (t - .5) * .7); d = np.hypot(f.x - x, (f.y - y) / (.6 + .4 * flat)) / r; z = 1 - d + (N - .5) * .55; lit = np.where(z > v, -(f.x - x) / r * .5 - (f.y - y) / r * .8, lit); v = np.maximum(v, z)
        m = (v > 0) & (N > (t - .62) * 2.2); hot = v * 1.15 + 1.12 - t * 2.1 + lit * .16 + (N - .5) * .5
        for th_, c in ((-9, smoke[0]), (-.42, smoke[1]), (-.16 + .3 * t, smoke[2] if t > .55 else R[0]), (.05, R[0]), (.26, R[1]), (.52, R[2]), (.84, R[3]), (1.22, R[4])): f.put(m & (hot > th_), c)
        for a, L, s in SP:
            q = S * (.6 + 1.5 * e * L); x, y = cx + np.cos(a) * q, cy + np.sin(a) * q * .8 + 26 * t * t; s2 = s * (1 - t) ** .7
            if s2 > .7: k, _ = f.line((x, y), (x - np.cos(a) * 9 * (1 - t), y - np.sin(a) * 8 * (1 - t)), s2 * 2, .8); f.put(k, R[2]); f.put((np.abs(f.x - x) + np.abs(f.y - y)) < s2 * .8, R[4])
        fr.append(f.ink())
    return fr
def wavecut(R, w=120, h=170, n=5):
    """날아가는 검기: 앞이 볼록한 초승달과 뒤로 흩날리는 빛줄기(되풀이)"""
    g = np.random.default_rng(3); L = [(g.uniform(-.8, .8), g.uniform(0, 1), g.uniform(14, 44)) for _ in range(16)]; fr = []
    for i in range(n):
        f = Cv(w, h); cy = h / 2; v = (f.y - cy) / (h * .46); ed = w - 12 - 46 * v * v; th = 25 * np.sqrt(np.maximum(0, 1 - v * v)) ** 1.1 * (1 + .06 * np.sin(v * 9 + i * 2)); d = ed - f.x; on = (np.abs(v) < 1) & (d > 0)
        for y, t0, ln in L: t = (t0 + i / n) % 1; y1 = cy + y * h * .46; x0 = w - 14 - 46 * y * y - 20 - t * 46; m, _ = f.line((x0, y1), (x0 - ln * (1 - t * .5), y1), 3.2 * (1 - t), .5); f.put(m, R[1] if t > .4 else R[2])
        for lo, hi, c in ((0, 1.0, R[0]), (0, .82, R[1]), (0, .55, R[2]), (.0, .28, R[3])): f.put(on & (d < th * hi) & (th > 1), c)
        f.put(on & (d < th * .1) & (th > 4), R[4]); fr.append(f.ink())
    return fr
