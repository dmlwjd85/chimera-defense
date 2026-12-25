"""보스 공격 이펙트 도트(칸마다 색을 정해 찍음, 흐림 없음). 보스마다 한 장에 모아 public/assets/fx/bossart/<보스>.png, 칸 정보는 src/scenes/bossFxMeta.js
R = 어두운 색 … 밝은 색(4~5개). 모양은 여기, 어떤 색·크기로 쓸지는 <보스>_fx.py"""
import os, json, re, numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')
H = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)); INK = '#291a1f'; cl = lambda x, a=0, b=1: np.clip(x, a, b); rg = np.random.default_rng(7)
ZF = 2      # 이펙트 도트 촘촘하기: 길이·굵기는 큰 칸(1) 그대로, 실제로는 가로세로 2배 잘게 찍음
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
def fangs(s, tooth, R, big=(1,), n=3):
    """위아래 이빨이 맞물림"""
    fr = []
    for i, (g, life) in enumerate(((34, 1), (20, 1), (3, 1), (0, 1), (2, .8), (6, .45))):
        f = Cv(s, int(s * 1.42)); cy = int(s * 1.42) / 2; k_ = s / 96
        W_ = 40 * k_; u = (f.x - s / 2) / W_; lf = life ** .5
        for sg in (-1, 1):
            gy = lambda q: cy + sg * (g + 25 * lf - 13 * q * q) * k_      # 잇몸 줄: 가운데가 깊은 활
            for j in sorted(range(-n, n + 1), key=lambda j: -abs(j)):
                q = j / n * .84; x = s / 2 + q * W_; L = (27 if abs(j) in big else 17 if abs(j) != n else 11) * lf * k_; b = gy(q) + sg * 2 * k_; v = (f.y - b) / (-sg * L); wd = (7.4 if abs(j) in big else 5.6) * 3 / n * k_ * np.sqrt(np.maximum(0, 1 - cl(v) ** 1.5)); X = f.x - x + q * 7 * k_ * cl(v) ** 2; m = (v > -.1) & (v < 1) & (np.abs(X) < wd); f.put(m, tooth[0]); f.put(m & (X > wd * .25), tooth[1]); f.put(m & (X < -wd * .35) & (v > .2) & (v < .75), R[-1])
            d = (f.y - gy(u)) * sg; m = (np.abs(u) < 1) & (d > -1.5 * k_) & (d < 9 * k_ * lf * np.sqrt(np.maximum(0, 1 - u ** 4))); f.put(m, R[1]); f.put(m & (d > 4 * k_ * lf * (1 - u ** 2)), R[0])
        if i in (2, 3):
            for k in range(10): a = k * np.pi / 5 + .3; r0, r1 = (10, 26) if i == 2 else (26, 40); m, _ = f.line((s / 2 + r0 * np.cos(a), cy + r0 * np.sin(a) * .7), (s / 2 + r1 * np.cos(a), cy + r1 * np.sin(a) * .7), 4, 1); f.put(m, R[-1] if k % 2 else R[2])
        fr.append(f.ink())
    return fr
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
def cells(rows_list, cmap, scale=1):
    """글자로 그린 작은 그림(날아가는 것). rows_list = 장마다 줄들"""
    fr = []
    for rows in rows_list:
        h, w = len(rows), max(map(len, rows)); f = Cv(w * scale + 2, h * scale + 2)
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch in cmap: f.a[(1 + j * scale) * ZF:(1 + (j + 1) * scale) * ZF, (1 + i * scale) * ZF:(1 + (i + 1) * scale) * ZF] = (*H(cmap[ch]), 255)
        fr.append(f)
    return fr
def turn(fr, times): return [f for f in fr for _ in range(times)]
META = os.path.join(ROOT, 'src', 'scenes', 'bossFxMeta.js')
class pal8:
    """색 + 비침(8단계)을 한 팔레트(256색 이하)로 담아 작은 PNG로. 넘치면 그냥 RGBA"""
    def __init__(s, A): s.A = A
    def save(s, path):
        A = s.A.copy(); q = np.round(A[..., 3] / 255 * 8).astype(int); A[..., 3] = np.where(q >= 8, 255, q * 32); A[A[..., 3] == 0] = 0; k = (A[..., 0].astype(np.int64) << 24) | (A[..., 1].astype(np.int64) << 16) | (A[..., 2].astype(np.int64) << 8) | A[..., 3]; cs, ix = np.unique(k, return_inverse=True)
        if len(cs) > 256: Image.fromarray(A).save(path, compress_level=9); return
        im = Image.fromarray(ix.reshape(k.shape).astype(np.uint8), 'P'); im.putpalette([int(v) for c in cs for v in (c >> 24 & 255, c >> 16 & 255, c >> 8 & 255)]); im.save(path, transparency=bytes(int(c & 255) for c in cs))
def save(boss, sets, ms):
    """sets {이름: 장들}, ms {이름: 한 장 시간}. 한 그림에 줄마다 한 이펙트"""
    B_, meta = [], {}
    for k, fr in sets.items():
        meta[k] = [fr[0].w, fr[0].h, ms.get(k, 50), []]
        for i, f in enumerate(fr):      # 빈 둘레를 잘라 담음
            ys, xs = np.nonzero(f.a[..., 3]); b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1) if len(xs) else (0, 0, 1, 1); B_.append((k, i, b, f.a[b[1]:b[3], b[0]:b[2]])); meta[k][3].append(None)
    W, x, y, row = 2048, 0, 0, 0; put = []
    for k, i, b, a in sorted(B_, key=lambda q: -q[3].shape[0]):
        h, w = a.shape[:2]
        if x + w > W: x, y, row = 0, y + row + 1, 0
        put.append((x, y, a)); meta[k][3][i] = [int(v) for v in (x, y, w, h, b[0], b[1])]; x += w + 1; row = max(row, h)
    A = np.zeros((y + row, W, 4), np.uint8)
    for x, y, a in put: A[y:y + a.shape[0], x:x + a.shape[1]] = a
    o = Image.fromarray(A); d = os.path.join(ROOT, 'public', 'assets', 'fx', 'bossart'); os.makedirs(d, exist_ok=True); pal8(A).save(os.path.join(d, boss + '.png')); s = open(META).read() if os.path.exists(META) else 'export default {}\n'
    J = json.loads(s[s.index('{'):s.rindex('}') + 1]); J[boss] = meta; body = ',\n'.join('  "%s": {\n%s\n  }' % (b, ',\n'.join('    "%s": %s' % (k, json.dumps(v, separators=(',', ':'))) for k, v in m.items())) for b, m in sorted(J.items())); open(META, 'w').write('// 보스 이펙트 그림의 칸 정보 [너비, 높이, 한 장 ms, 장마다 [x, y, 너비, 높이, 왼쪽 빈칸, 위 빈칸](그림 칸)] — 그림은 2배 잘게 찍음(너비·높이는 큰 칸). tools/dotpaint/boss/fxkit.py가 씀(손으로 고치지 않음)\nexport default {\n' + body + '\n};\n'); print(boss, o.size, {k: len(v) for k, v in sets.items()}); return o
def pierce(R, w=210, h=84, n=7):
    """내지른 찌르기: 앞으로 뻗는 창 모양 빛과 뚫고 나간 자리의 고리"""
    fr = []; cy = h / 2
    for i in range(n):
        f = Cv(w, h); t = i / (n - 1); hd = w * min(1, .45 + t * 1.6) - 6; tl = (w - 6) * cl((t - .22) / .85) ** 1.2; T = 15 * (1 - t) ** .7 + 1
        for k, c in ((1, R[1]), (.62, R[2]), (.28, R[-1])):
            u = (f.x - tl) / (hd - tl + 1e-6); wd = T * k * np.where(u < .82, cl(u / .82) ** .6, 1 - ((u - .82) / .18) ** 1.4 * 1); f.put((u > 0) & (u < 1) & (np.abs(f.y - cy) < wd), c)
        for x0, d in ((.55, 0), (.78, .1)):
            q = cl((t - d - .08) / .75)
            if 0 < q < 1: r = np.hypot((f.x - w * x0) / .38, f.y - cy); r0 = 8 + 32 * q ** .6; th = 5 * (1 - q) + .8; f.put((r > r0 - th) & (r < r0 + th * .5), R[1]); f.put((r > r0 - th * .5) & (r < r0), R[-1])
        for k in range(8): a = (k % 2 * 2 - 1); x = tl + (hd - tl) * ((k * 37 % 100) / 100); y = cy + a * (T + 5 + 20 * t * ((k * 53 % 10) / 10)); m, _ = f.line((x - 18 * (1 - t), y), (x + 4, y), .6, 2.4 * (1 - t) + .4); f.put(m, R[2])
        fr.append(f.ink())
    return fr
def flash(R, w=330, h=70, n=8, tilt=-7):
    """일섬: 화면을 가르는 한 줄. 번쩍 → 가늘어지며 갈라짐"""
    fr = []; q = np.radians(tilt)
    for i in range(n):
        f = Cv(w, h); X = (f.x - w / 2) * np.cos(q) + (f.y - h / 2) * np.sin(q); Y = -(f.x - w / 2) * np.sin(q) + (f.y - h / 2) * np.cos(q); L = w * .49 * min(1, .35 + i * .45); u = X / L; T = [7, 11, 9, 6, 4, 2.6, 1.6, .9][i % 8]; gap = max(0, i - 4) * 1.5
        for k, c in ((1, R[1]), (.66, R[2]), (.34, R[-1])): f.put((np.abs(u) < 1) & (np.abs(np.abs(Y) - gap) < T * k * np.sqrt(np.maximum(0, 1 - np.abs(u) ** 1.6))), c)
        for k in range(10): x = ((k * 61 % 100) / 50 - 1) * L * .9; s = 1 if k % 2 else -1; d = 4 + i * 2.6 * (.5 + (k * 29 % 10) / 10); m = (np.abs(X - x) * .35 + np.abs(Y - s * d)) < 2.6 * (1 - i / n); f.put(m & (i > 0), R[2])
        fr.append(f.ink())
    return fr
def soldier(n=6, bone=('#5f4a42', '#c9b08e', '#f0e3c4'), arm='#3d314c', eye='#ff5a2c'):
    """창 들고 내달리는 해골 병사(되풀이 달리기)"""
    fr = []; w, h = 62, 50; D_, B_, L_ = bone
    for i in range(n):
        f = Cv(w, h); a = 2 * np.pi * i / n; y0 = 2.2 * abs(np.sin(a)); X = lambda x, y: (x, y - y0); hip, neck = X(22, 30), X(27, 18); seg = lambda p, q, wd, c: f.put(f.line(p, q, wd, wd)[0], c)
        def leg(ph, c): s, k = np.sin(ph), np.cos(ph); kn = (hip[0] + 6 + 5 * s, hip[1] + 7 - 2.5 * max(0, k)); ft = (hip[0] + 11 * s - 2.5 * max(0, k), min(h - 3, 46 - 7 * max(0, k))); seg(hip, kn, 3, c); seg(kn, ft, 2.6, c); seg(ft, (ft[0] + 4, ft[1]), 2.4, c)
        leg(a + np.pi, D_); seg(X(26, 21), X(33, 25), 2.6, D_); seg(hip, neck, 3, D_)
        for k in range(3): seg((neck[0] - 5 + k * -.6, neck[1] + 3 + k * 3), (neck[0] + 4 - k, neck[1] + 4 + k * 3), 1.6, B_)
        f.put(((f.x - neck[0] + 2) / 6.4) ** 2 + ((f.y - neck[1] - 1) / 3.6) ** 2 < 1, arm); leg(a, B_); m = ((f.x - 30) / 6.6) ** 2 + ((f.y - 11 + y0) / 6) ** 2 < 1; f.put(m, B_); f.put(m & (f.y < 10 - y0) & (f.x < 31), L_); f.put((np.abs(f.x - 33) < 3) & (np.abs(f.y - 17 + y0) < 2), B_); f.put((np.abs(f.x - 31.5) < 1.6) & (np.abs(f.y - 11.5 + y0) < 1.6), D_); f.put((np.abs(f.x - 35) < 1.1) & (np.abs(f.y - 11.5 + y0) < 1.6), D_); f.put((np.abs(f.x - 32) < .8) & (np.abs(f.y - 11.5 + y0) < .8), eye); f.put((np.abs(f.x - 35.5) < .6) & (np.abs(f.y - 11.5 + y0) < .8), eye); f.put((f.y < 8.5 - y0) & (((f.x - 29.5) / 7.4) ** 2 + ((f.y - 10 + y0) / 6.6) ** 2 < 1), arm); seg(X(29, 2), X(29, 6), 1.8, arm)
        seg(X(12, 28), X(50, 21.5), 1.7, '#6b4a34'); f.put(f.poly([X(48, 18.5), X(60, 19.8), X(49, 25)]), B_); f.put(f.poly([X(49, 20), X(58, 20), X(50, 21.8)]), L_); seg(X(25, 21), X(28, 27), 2.6, B_); seg(X(28, 27), X(34, 24.5), 2.4, B_); fr.append(f.ink())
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
def jet(R, w=230, h=130, n=12, smoke=('#2a2024', '#4a3e3e'), life=(.35, .7, 1, 1, 1, 1, 1, 1, 1, .8, .5, .22)):
    """입에서 뿜는 불줄기(왼쪽 가운데에서 오른쪽으로): 불결이 앞으로 흐르며 부풂"""
    N1, N2 = noise(h, w * 3, 13), noise(h, w * 3, 6); fr = []; cy = h / 2
    for i in range(n):
        f = Cv(w, h); L = life[i % len(life)]; u = f.x / w; sh = lambda N, k: np.take_along_axis(N, ((f.x + (n - i) * k) * ZF).astype(int) % (w * 3 * ZF), 1); q = .55 * sh(N1, 19) + .45 * sh(N2, 24); far = min(1, L * 1.25); W_ = (5 + (h * .46) * cl(u * 1.25) ** .75) * (.55 + .45 * L); Y = f.y - cy - 5 * np.sin(u * 9 - i * 1.2) * u; d = np.abs(Y) / W_; T = (1.12 - d * 1.05 - cl((u - far + .42) / .42) ** 1.4 * 1.35) + (q - .5) * 1.3; m = (T > .12) & (u < far + .02) & (f.x > 2)
        for th_, c in ((.12, smoke[0]), (.20, R[0]), (.32, R[1]), (.50, R[2]), (.74, R[3]), (.98, R[4])): f.put(m & (T > th_), c)
        fr.append(f.ink())
    return fr
def meteor(R, rock=('#1a1216', '#3a2c30', '#5e4c4a', '#8f7866'), w=104, h=52, n=4, r=15, seed=9):
    """불꼬리를 단 바윗덩이(오른쪽으로 날아감 — 날릴 때 방향으로 돌림)"""
    g = np.random.default_rng(seed); N = noise(h, w * 2, 6); fr = []; x0, y0 = w - r - 6, h / 2; F_ = g.uniform(-r, r, (9, 2)); SH = g.normal(size=9) * .22
    for i in range(n):
        f = Cv(w, h); a = i * np.pi / 2 / n * 1.0; q = np.take_along_axis(N, ((f.x + (n - i) * 14) * ZF).astype(int) % (w * 2 * ZF), 1); u = cl((x0 + 4 - f.x) / (x0 - 2)); d = np.abs(f.y - y0 - 3 * np.sin(f.x * .12 + i * 1.6) * u) / ((r + 6) * (1 - u) ** .7 + .01); T = 1.15 - d * .95 - u * .55 + (q - .5) * 1.1; m = ((f.x < x0) | (np.hypot(f.x - x0, f.y - y0) < r + 4 + 3 * q)) & (T > .1) & (u < 1)
        for th_, c in ((.1, R[0]), (.26, R[1]), (.46, R[2]), (.72, R[3]), (1.0, R[4])): f.put(m & (T > th_), c)
        X, Y = f.x - x0, f.y - y0; Xr, Yr = X * np.cos(a) + Y * np.sin(a), -X * np.sin(a) + Y * np.cos(a); an = np.arctan2(Yr, Xr); rr = r * (1 + .10 * np.sin(an * 3 + 1) + .06 * np.sin(an * 5)); b = np.hypot(X, Y) < rr; j = ((Xr[..., None] - F_[:, 0]) ** 2 + (Yr[..., None] - F_[:, 1]) ** 2); o = np.sort(j, -1); j = j.argmin(-1); L_ = -X / r * .35 - Y / r * .8 + SH[j]
        for th_, c in ((-9, rock[0]), (-.45, rock[1]), (.05, rock[2]), (.48, rock[3])): f.put(b & (L_ > th_), c)
        cr = b & (np.sqrt(o[..., 1]) - np.sqrt(o[..., 0]) < 1.7); f.put(cr, R[1]); f.put(cr & (np.sqrt(o[..., 1]) - np.sqrt(o[..., 0]) < .9), R[3]); f.put((np.hypot(X, Y) < rr) & (np.hypot(X, Y) > rr - 2) & (X > 0), R[2]); fr.append(f.ink())
    return fr
def fissure(R, w=300, h=64, n=10, seed=6, deep='#120a0c', side=('#2a1c1e', '#4a3634')):
    """땅이 가로로 쩍 벌어진 틈. 속에서 빛이 새고, 다시 닫힘"""
    g = np.random.default_rng(seed); K = 13; X = np.linspace(8, w - 8, K); Y = h / 2 + np.r_[0, g.uniform(-9, 9, K - 2), 0]; W_ = np.sin(np.pi * np.linspace(0, 1, K)) ** .7 * g.uniform(.7, 1.2, K); op = [.25, .7, 1.1, 1, 1, 1, .95, .7, .4, .15]; N = noise(h, w, 6); fr = []; BR = [(int(g.integers(2, K - 2)), g.choice([-1, 1]), g.uniform(12, 28)) for _ in range(7)]
    for i in range(n):
        f = Cv(w, h); o = op[i % 10]; far = min(1, .4 + i * .35); yc = np.interp(f.x, X, Y); wd = np.interp(f.x, X, W_) * 11 * o; on = (np.abs(f.x - w / 2) < (w / 2 - 8) * far); d = f.y - yc
        for j, s, L in BR: [f.put(f.line((X[j], Y[j]), (X[j] + s * L * .8 * o, Y[j] + s * L * .42 * o), k, .7)[0] & on, c) for k, c in ((5 * o, side[0]), (2.6 * o, R[1]), (1.2 * o, R[3]))]
        f.put(on & (d > -wd - 3) & (d < wd + 3.5), side[0]); f.put(on & (d > -wd - 3) & (d < -wd), side[1]); f.put(on & (np.abs(d) < wd), R[0]); z = d / (wd + .01) + (N - .5) * .9
        for th_, c in ((-.45, R[1]), (-.1, R[2]), (.3, R[3]), (.68, R[4])): f.put(on & (np.abs(d) < wd) & (z > th_), c)
        fr.append(f.ink(deep))
    return fr
def fount(R, w=150, h=190, n=12, loop=True, seed=8, rock=('#1a1216', '#5e4c4a'), dens=54, side=.42):
    """치솟는 용암: 가운데 불기둥과 포물선으로 튀는 방울(되풀이)"""
    g = np.random.default_rng(seed); P = [(g.uniform(0, 1), g.uniform(-1, 1), g.uniform(.6, 1.1), g.uniform(2, 5.5), g.random() < .28) for _ in range(dens)]; N = noise(h * 2, w, 8); fr = []; cx, by = w / 2, h - 8
    for i in range(n):
        f = Cv(w, h); q = N[(np.arange(h * ZF)[:, None] + i * (h * 2 * ZF // n)) % (2 * h * ZF), np.arange(w * ZF)[None]]; v = (by - f.y) / (h * .72); X = f.x - cx - 4 * np.sin(v * 7 - i * 2 * np.pi / n * 2); wd = w * (.085 + .05 * cl(v)) * (1 - cl(v) ** 3) + 1; T = 1.2 - np.abs(X) / wd * .8 - cl(v) * .55 + (q - .5) * 1.0; m = (v > 0) & (v < 1) & (T > .3)
        for th_, c in ((.3, R[0]), (.42, R[1]), (.58, R[2]), (.82, R[3]), (1.08, R[4])): f.put(m & (T > th_), c)
        for t0, vx, vy, s, rk in P:
            t = (t0 + i / n) % 1; y = by - h * (3.5 * vy * t * (1 - t) * .95 + .02); x = cx + vx * w * side * t * 1.15; dy = -(3.5 * vy * (1 - 2 * t)); L = np.hypot(vx, dy) + .1; s2 = s * (1 - .45 * t); a = f.line((x, y), (x - vx / L * s2 * 2.4, y - dy / L * s2 * 2.4), s2 * 1.9, s2 * .5)[0]; f.put(a, R[1]); b = f.line((x, y), (x - vx / L * s2 * 1.4, y - dy / L * s2 * 1.4), s2 * 1.2, s2 * .4)[0]; f.put(b, R[2] if t > .6 else R[3])
            if rk: d = (np.abs(f.x - x) + np.abs(f.y - y)) < s2 * 1.1; f.put(d, rock[0]); f.put(d & (f.x + f.y < x + y - s2 * .2), rock[1])
        f.cut(f.y > by + 5); fr.append(f.ink())
    return fr
def ball(R, r=20, n=6):
    """굴러 나는 쇠공·돌공: 빛은 늘 왼쪽 위, 새긴 띠와 점이 돎"""
    fr = []; w = r * 2 + 8
    for i in range(n):
        f = Cv(w, w); X, Y = (f.x - w / 2) / r, (f.y - w / 2) / r; d = np.hypot(X, Y); m = d < 1; z = np.sqrt(np.maximum(0, 1 - d * d)); L = -X * .5 - Y * .62 + z * .6 + .10 * np.sin(X * 23 + 3 * Y) * np.sin(Y * 19)
        for th_, c in ((-9, R[0]), (-.12, R[1]), (.32, R[2]), (.72, R[3]), (.97, R[4])): f.put(m & (L > th_), c)
        a = i * np.pi / n; u = X * np.cos(a) + Y * np.sin(a); v = -X * np.sin(a) + Y * np.cos(a); b = m & (np.abs(v - .34 * z) < .055); f.put(b, R[0]); f.put(m & (np.abs(v + .34 * z) < .055), R[0]); f.put(m & (d > .86) & (L < .1), R[1]); fr.append(f.ink())
    return fr
def bubbles(R, w=130, h=120, n=12, seed=3, count=17):
    """부글부글: 웅덩이에서 방울이 부풀어 떠오르다 터짐"""
    g = np.random.default_rng(seed); cy = h - 14; B = [(g.uniform(-1, 1), g.uniform(0, .55), g.uniform(4, 12), g.uniform(.5, 1.15), g.uniform(-6, 6)) for _ in range(count)]; fr = []
    for i in range(n):
        f = Cv(w, h); t = (i + .5) / n; s = min(1, t * 4) * (1 if t < .7 else 1 - (t - .7) / .32); e = ((f.x - w / 2) / (w * .44 * s + .1)) ** 2 + ((f.y - cy) / (9 * s + .1)) ** 2; wob = .10 * np.sin(f.x * .5 + i * 1.7); f.put(e < 1 + wob, R[0]); f.put(e < .74 + wob, R[1]); f.put((np.abs(e - .5 + wob) < .06) & (f.y < cy + 3), R[2])
        for bx, t0, r, sp, dr in sorted(B, key=lambda b: b[2]):
            q = (t - t0) / .45
            if q <= 0 or q >= 1.18: continue
            x = w / 2 + bx * w * .38 + dr * q; y = cy - 2 - (q ** 1.35) * h * .62 * sp; k = r * min(1, .35 + q * 1.3)
            if q < .9:
                d = np.hypot(f.x - x, f.y - y); f.put(d < k, R[1]); f.put(d < k - 1.6, R[2]); f.put((d < k - 1.6) & (np.hypot(f.x - x - k * .2, f.y - y - k * .25) < k * .72), R[1] if k > 6 else R[2]); f.put(np.hypot(f.x - x + k * .36, f.y - y + k * .4) < k * .27, R[4]); f.put((d < k - 1.8) & (d > k - 3.2) & (f.x > x) & (f.y > y), R[3])
            else:
                for j in range(7): a = j * 2 * np.pi / 7 + bx; z = k * (.8 + (q - .9) * 4); f.put((np.abs(f.x - x - np.cos(a) * z) + np.abs(f.y - y - np.sin(a) * z)) < 2.2 * (1.2 - q) * 4, R[3])
        fr.append(f.ink(R[0]))
    return fr
def shroom(cap, stem, spore, w=140, h=140, n=13, seed=5):
    """독버섯: 쑥 자라 갓이 부풀었다가 펑 터지며 홀씨를 뿌림. cap 갓 색(어두움→밝음 4), stem 대 색 3, spore 홀씨 색 4"""
    g = np.random.default_rng(seed); up = [.18, .6, 1.12, .96, 1, 1.0, 1.06, .98, 1.16]; gy = h - 12; M = [(0, 1), (-30, .6), (31, .7)]; SP = [(g.uniform(.1, np.pi - .1), g.uniform(.5, 1.2), g.uniform(1.2, 3)) for _ in range(46)]; N = noise(h, w, 6); fr = []
    for i in range(n):
        f = Cv(w, h); f.put(dsc_(f, w / 2, gy, w * .34, 7), '#1b2a1a')
        if i < 9:
            for dx, k in sorted(M, key=lambda q: q[1]):
                s = up[max(0, i - (dx != 0))] * k; x, H_ = w / 2 + dx, 62 * s; lean = dx * .12 * s; cy = gy - H_; u = cl((gy - f.y) / (H_ + .1)); X = f.x - x - lean * u; wd = (7.5 - 2.4 * u + 2.5 * (u < .12)) * k * min(1.1, s / k + .1); m = (f.y > cy) & (f.y < gy + 2) & (np.abs(X) < wd); f.put(m, stem[1]); f.put(m & (X > wd * .25), stem[0]); f.put(m & (X < -wd * .4), stem[2]); f.put(m & (np.abs(u - .55) < .045), stem[0])
                r = 27 * k * s / k ** .0 * (1.08 if i in (6, 8) else 1) * (1 if s < 1.1 else 1.08); X = (f.x - x - lean) / (r + .01); Y = (f.y - cy) / (r * .86 + .01); m = (X * X + Y * Y < 1) & (Y < .12 + .16 * (1 - X * X)); und = m & (Y > -.02 - .10 * (1 - X * X)) & (np.abs(X) < .93); L = -X * .45 - Y * .8
                for th_, c in ((-9, cap[0]), (.05, cap[1]), (.42, cap[2]), (.78, cap[3])): f.put(m & (L > th_), c)
                f.put(und, stem[1]); f.put(und & (np.sin(X * 26) > .1), stem[0])
                for a, b, q in ((-.42, -.5, .15), (.1, -.74, .13), (.46, -.42, .17), (-.1, -.3, .12), (-.74, -.2, .1), (.75, -.14, .09)): z = ((X - a) / q) ** 2 + ((Y - b) / (q * .85)) ** 2 < 1; f.put(z & m & ~und, spore[3]); f.put(z & m & ~und & (X > a + q * .2), spore[2])
        else:
            t = (i - 8) / (n - 8.0)
            for a, L_, s in SP: q = 74 * L_ * (1 - (1 - t) ** 2.2); x, y = w / 2 + np.cos(a) * q * 1.0, gy - 42 - np.sin(a) * q * .8 + 30 * t * t; f.put(np.hypot(f.x - x, f.y - y) < s * (1.25 - t), spore[2] if s > 2 else spore[3])
            d = np.hypot((f.x - w / 2) / 1.2, f.y - gy + 40 + 8 * t); r = 20 + 34 * t; m = (d < r + 9 * (N - .5) * 2) & (N > t * 1.05 - .12); f.put(m, spore[0]); f.put(m & (d < r * .8) & (N > .34 + t * .5), spore[1]); f.put(m & (d < r * .55) & (N > .5 + t * .4), spore[2])
        fr.append(f.ink('#101a12'))
    return fr
dsc_ = lambda f, x, y, r, ry=None: ((f.x - x) / (r + .01)) ** 2 + ((f.y - y) / ((ry or r) + .01)) ** 2 < 1
def grasp(R, w=170, h=210, n=14, style='mud', pool=('#16261c', '#2c4a30', '#5c8a48'), seed=6):
    """땅·늪에서 솟는 커다란 손: 앞 4장 = 손끝만 꿈틀(예고), 다음 = 쑥 솟아 움켜쥠, 끝 = 끌고 내려감. R = 어두움 → 밝음 5. style mud(진흙·이끼) · bone(뼈)"""
    g = np.random.default_rng(seed); N = noise(h, w, 5); N2 = noise(h, w, 11); fr = []; cx, gy = w / 2, h - 18; rise = [.20, .26, .22, .28, .62, 1.0, 1.04, 1, 1, .98, .84, .6, .34, .12]; grip = [.1, .3, .15, .35, 0, -.12, .35, 1, 1.06, 1, 1, 1, 1, 1]; bone = style == 'bone'
    for i in range(n):
        f = Cv(w, h); H_ = rise[i] * (h - 78); G = grip[i]; sw = 4 * np.sin(i * 1.4); dep = np.full(f.x.shape, -1.); col = np.zeros(f.x.shape, int)
        def seg(p, q, w0, w1, z=0., knob=0):
            d = np.subtract(q, p); L = np.hypot(*d) + 1e-6; m, u = f.line(p, q, w0, w1); s = ((f.x - p[0]) * -d[1] + (f.y - p[1]) * d[0]) / L; wd = (w0 + (w1 - w0) * u) / 2
            if knob: m |= (np.hypot(f.x - p[0], f.y - p[1]) < w0 * knob / 2) | (np.hypot(f.x - q[0], f.y - q[1]) < w1 * knob / 2)
            nx, ny = -d[1] / L, d[0] / L; lt = (s / (wd + .01)) * (nx * -.6 + ny * -.7) + (.18 if bone else 0); lt = lt + (N - .5) * (.35 if bone else .5) + (N2 - .5) * (.2 if bone else .35); c = np.digitize(lt, [-.62, -.18, .30, .72]) if not bone else np.digitize(lt, [-.55, -.1, .25, .62]); e = m & ~f.line(p, q, max(.5, w0 - 3), max(.5, w1 - 3))[0]; c = np.where(e & (lt < -.1), 0, c); k = m & (dep <= z); dep[k] = z; col[k] = c[k] + 1
        base = (cx + sw * .3, gy + 12); wr = (cx + sw + 6, gy - H_ * .55); pm = (cx + sw + 2, gy - H_ * .80)
        if bone: seg(base, (wr[0] - 5, wr[1]), 13, 10, 0, 1.25); seg((base[0] + 12, base[1]), (wr[0] + 7, wr[1]), 11, 8, .1, 1.25); [seg((wr[0] + dx * .6, wr[1] - 2), (pm[0] + dx, pm[1] - 3), 8.5, 7.5, .2 + abs(dx) * .001, 1.2) for dx in (-16, -6, 5, 15)]
        else: seg(base, wr, 50, 34, 0); seg(wr, pm, 34, 46, .1); seg((pm[0] - 12, pm[1]), (pm[0] + 13, pm[1] + 2), 34, 32, .15)
        for k, (dx, a0, L) in enumerate(((-25, -58, .78), (-15, -20, 1.0), (-2, -3, 1.08), (11, 14, 1.0), (22, 34, .82))):
            thumb = k == 0; p = (pm[0] + dx, pm[1] + (10 if thumb else -12)); a = np.radians(a0 * (1 - .35 * max(0, G)) + sw); wd = (7.6 if bone else 14) * (1.05 if thumb else 1); z = .3 + .05 * k
            for j, ln in enumerate((27, 21, 17)):
                a2 = a + (1 if thumb else -1 if dx < 0 else 1) * 0 + np.radians(G * (46 + 26 * j)) * (1 if dx < 3 or thumb else -1) * (1.0 if not thumb else 1.1); l = ln * L * min(1, .5 + rise[i] * .6) * (1 - .30 * max(0, G) * (j < 1)); q = (p[0] + np.sin(a2) * l, p[1] - np.cos(a2) * l); w1 = wd * (.82 if j < 2 else (.45 if bone else .30)); seg(p, q, wd, w1, z + .01 * j, 1.28 if bone else 0); p, wd, a = q, w1, a2 if j else a
        on = (dep >= 0) & (f.y < gy + 3 * np.sqrt(np.maximum(0, 1 - ((f.x - cx) / 46) ** 2)))
        for c in range(5): f.put(on & (col == c + 1), R[c])
        if not bone:
            moss = on & (N2 > .68) & (col > 1); f.put(moss, '#3f6a2c'); f.put(moss & (N > .55), '#6e9a3a')
            for k in range(7): x = cx + (k - 3) * 11 + sw; y0 = gy - H_ * (.5 + .06 * ((k * 5) % 7)); L = 12 + 9 * ((k * 3) % 4) / 3 + 5 * np.sin(i * 1.1 + k); z = f.line((x, y0), (x + 1.5 * np.sin(i + k), min(gy, y0 + L * min(1, rise[i]))), 3, 1.2)[0]; f.put(z & (f.y < gy) & on, R[1])
        s = min(1, .55 + .5 * rise[i]); rm = ((f.x - cx) / (62 * s)) ** 2 + ((f.y - gy - 3) / (12 * s)) ** 2 + .12 * np.sin(np.arctan2(f.y - gy, f.x - cx) * 7 + i * 1.3); front = f.y > gy + 1 - 0 * f.x
        back = Cv(w, h); f.put((rm < 1) & ~on, pool[0]); f.put((rm < 1) & front, pool[0]); f.put((rm < .8) & ((np.abs(np.sin(rm * 11 - i * .9)) > .86)) & (front | ~on), pool[2]); f.put((rm < .92) & (rm > .74) & (front | ~on), pool[1])
        if 4 <= i <= 6 or i >= 10:
            for k in range(11): a = np.pi * (k + .5) / 11; t = [.3, .65, 1][i - 4] if i <= 6 else (i - 9) / 5; x = cx + np.cos(a) * (40 + 30 * t); y = gy - np.sin(a * 2.3 + 1) ** 2 * 44 * t * (1.3 - t) - 4; f.put((np.abs(f.x - x) + np.abs(f.y - y)) < 3.6 * (1.15 - t * .7), pool[2] if k % 2 else pool[1])
        f.cut(f.y > gy + 15); fr.append(f.ink('#0c1410'))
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
def moonfall(R, w=120, h=120, n=9):
    """그믐달이 차오르듯 나타났다가 번쩍임: 아래가 날인 초승달"""
    fr = []; A = [.3, .7, 1, 1, 1, 1, 1.06, 1.1, .9]
    for i in range(n):
        f = Cv(w, h); s = A[i]; cx, cy = w / 2, h * .46; r = 44 * s; d = np.hypot(f.x - cx, f.y - cy); d2 = np.hypot(f.x - cx, f.y - cy + 24 * s); k = min(1, .35 + i * .16); m = (d < r) & (d2 > r * (1.02 + .12 * (1 - k))); lt = (f.y - cy) / r
        if i in (6, 7):
            for a in np.linspace(.15, np.pi - .15, 9): q, _ = f.line((cx + r * np.cos(a), cy + r * np.sin(a)), (cx + (r + 16) * np.cos(a), cy + (r + 16) * np.sin(a)), 4, .8); f.put(q, R[3])
        f.put(m, R[1]); f.put(m & (d > r * .80), R[2]); f.put(m & (d > r * .90), R[3]); f.put(m & (d > r * .955) | m & (i in (6, 7)) & (d > r * .8), R[4]); f.put(m & (d2 < r * 1.08), R[0])
        for a, b, q in ((-14, 30, 3), (10, 34, 4), (24, 24, 2.4)): f.put(m & (np.hypot(f.x - cx - a * s, f.y - cy - b * s) < q * s), R[1]); 
        fr.append(f.ink())
    return fr
def sprites(ims, pad=2):
    """이미 찍은 도트 그림(RGBA)을 이펙트 장으로"""
    fr = []; w = max(im.width for im in ims) // ZF + pad; h = max(im.height for im in ims) // ZF + pad
    for im in ims: f = Cv(w, h); x, y = (w * ZF - im.width) // 2, (h * ZF - im.height) // 2; f.a[y:y + im.height, x:x + im.width] = np.asarray(im); fr.append(f)
    return fr
def portal(R, w=130, h=150, n=12, seed=4, rock=('#1a1220', '#3a2c48', '#6a5480')):
    """허공에 열리는 작은 차원문: 갈라진 틈이 벌어져 소용돌이치다 닫힘"""
    op = [.12, .45, .85, 1.08, 1, 1, 1, 1, 1, .8, .4, .1]; g = np.random.default_rng(seed); SH = [(a, g.uniform(.9, 1.25), g.uniform(6, 13)) for a in np.linspace(0, 2 * np.pi, 13, endpoint=False) + g.uniform(-.15, .15, 13)]; fr = []
    for i in range(n):
        f = Cv(w, h); o = op[i]; cx, cy = w / 2, h / 2; rx, ry = w * .33 * o, h * .40 * min(1, .5 + .5 * o); X, Y = (f.x - cx) / (rx + .01), (f.y - cy) / ry; r = np.hypot(X, Y); an = np.arctan2(Y, X)
        for a, k, s in SH: x, y = cx + np.cos(a) * (rx + 3) * 1.02, cy + np.sin(a) * (ry + 3) * 1.02; s = s * min(1, .3 + o); m = f.poly([(x - s * .5 * np.sin(a), y + s * .5 * np.cos(a)), (x + np.cos(a) * s * k, y + np.sin(a) * s * k), (x + s * .5 * np.sin(a), y - s * .5 * np.cos(a))]); f.put(m, rock[1]); f.put(m & (f.y < y), rock[2])
        e = r + .05 * np.sin(an * 9 + i * 1.5); f.put(e < 1.12, R[1]); f.put(e < 1.03, R[2]); f.put(e < .94, R[1]); sw = np.sin(an * 3 + r * 9 - i * 1.25); f.put(e < .86, R[0]); f.put((e < .86) & (sw > .15), R[1]); f.put((e < .82) & (sw > .72), R[2]); f.put(e < .22, '#0c0414'); f.put((np.abs(e - 1.06) < .035), R[3]); fr.append(f.ink('#0c0414'))
    return fr
def links(f, P, R, s=5.2, off=0.):
    """줄 P를 따라 놓인 쇠사슬 고리(번갈아 정면·옆면)"""
    P = np.array(P, float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; q = np.arange(off % (2 * s), d[-1], s * 1.55)
    for k, u in enumerate(q):
        x, y = np.interp(u, d, P[:, 0]), np.interp(u, d, P[:, 1]); x2, y2 = np.interp(u + 1, d, P[:, 0]), np.interp(u + 1, d, P[:, 1]); a = np.arctan2(y2 - y, x2 - x); X, Y = (f.x - x) * np.cos(a) + (f.y - y) * np.sin(a), -(f.x - x) * np.sin(a) + (f.y - y) * np.cos(a)
        if k % 2: m = (np.abs(X) < s * .95) & (np.abs(Y) < s * .26); f.put(m, R[1]); f.put(m & (Y < 0), R[2])
        else: e = np.hypot(X / (s * 1.05), Y / (s * .66)); m = (e < 1) & (e > .46); f.put(m, R[1]); f.put(m & (Y < -s * .1), R[2]); f.put(m & (Y > s * .38), R[0])
def chainsweep(R, C, w=270, h=250, n=9):
    """앞을 크게 휩쓰는 쇠사슬과 가시 철퇴. R = 쇠 색 3, C = 지나간 자리의 빛"""
    fr = []; A = [-58, -38, -10, 20, 42, 54, 60, 64, 67]
    for i in range(n):
        f = Cv(w, h); a = np.radians(A[i]); L = w * .84 * [.7, .92, 1, 1, .96, .86, .7, .5, .32][i]; cx, cy = 10, h * .48; P = [(cx + L * t * np.cos(a - .55 * (1 - t) * (1 if i < 5 else .3)), cy + L * t * np.sin(a - .55 * (1 - t) * (1 if i < 5 else .3)) * .62) for t in np.linspace(0, 1, 26)]; X, Y = f.x - cx, (f.y - cy) / .62; r, an = np.hypot(X, Y), np.degrees(np.arctan2(Y, X)); a0 = A[max(0, i - 3)]; u = cl((an - a0) / (A[i] - a0 + .01)); on = (an > a0) & (an < A[i]) & (r < L * 1.02)
        for lo, c in ((.70, C[0]), (.80, C[1]), (.90, C[2])):
            if i < 7: f.put(on & (r > L * (1 - (1 - lo) * u ** 1.3)), c)
        links(f, P, R); x, y = P[-1]; s = 13; [f.put(f.poly([(x + np.cos(b - .32) * s * .7, y + np.sin(b - .32) * s * .7), (x + np.cos(b) * s * 1.6, y + np.sin(b) * s * 1.6), (x + np.cos(b + .32) * s * .7, y + np.sin(b + .32) * s * .7)]), R[2] if np.sin(b) < 0 else R[1]) for b in np.arange(8) * np.pi / 4 + i * .5]; f.put(np.hypot(f.x - x, f.y - y) < s, R[0]); f.put(np.hypot(f.x - x + 2, f.y - y + 2.5) < s * .75, R[1]); f.put(np.hypot(f.x - x + 4, f.y - y + 5) < s * .34, R[2]); fr.append(f.ink())
    return fr
def chainshot(R, w=210, h=60, n=10):
    """곧게 쏘아져 팽팽해졌다가 거두어지는 쇠사슬(왼쪽 끝에서 오른쪽으로, 끝에 갈고리)"""
    fr = []; E = [.3, .72, 1, 1, 1, 1, 1, .8, .45, .15]
    for i in range(n):
        f = Cv(w, h); L = (w - 24) * E[i]; am = [7, 6, 3, 1.5, -1.5, 1, 0, 5, 8, 6][i]; P = [(6 + L * t, h / 2 + am * np.sin(t * 7 + i * 1.9) * np.sin(np.pi * t)) for t in np.linspace(0, 1, 40)]; links(f, P, R, 5.0, i * 4); x, y = P[-1]
        for sg in (-1, 1): q = [(x, y), (x + 14, y + sg * 10), (x + 18, y + sg * 5), (x + 9, y + sg * 2)]; f.put(f.poly(q), R[1]); f.put(f.poly([(x, y), (x + 14, y + sg * 10), (x + 9, y + sg * 4)]), R[2])
        f.put(np.hypot(f.x - x - 1, f.y - y) < 4.6, R[2]); fr.append(f.ink())
    return fr
def column(S, G, w=110, h=210, n=14, seed=7):
    """허공에 뜬 부러진 돌기둥(앞 4장 = 떠서 흔들림), 떨어져 산산이 부서짐(뒤 10장). S = 돌 색 5, G = 글자 빛 3"""
    g = np.random.default_rng(seed); N = noise(h, w, 5); N2 = noise(h, w, 13); fr = []; FR = [(g.uniform(-1, 1), g.uniform(.15, 1), g.uniform(5, 15), g.uniform(0, 6.3), g.uniform(.4, 1.3)) for _ in range(30)]
    for i in range(n):
        f = Cv(w, h); gy = h - 14
        if i < 6:
            sink = 0 if i < 5 else 16; tl = [-.05, 0, .05, 0, .02, .07][i]; cy = h * .47 + sink; X0 = f.x - w / 2; Y0 = f.y - cy; X, Y = X0 * np.cos(tl) + Y0 * np.sin(tl), -X0 * np.sin(tl) + Y0 * np.cos(tl); R_ = 25; top, bot = -h * .40 + 6 * np.sin(X * .33 + 1) + 5 * (N - .5) * 2, h * .40 + 7 * np.sin(X * .27) + 8 * (N - .5) * 2; m = (np.abs(X) < R_) & (Y > top) & (Y < bot); v = .50 - .42 * X / R_ + .22 * np.cos(X * np.pi / 4.6) + (N - .5) * .35 + (N2 - .5) * .3
            for lo, c in zip((-9, .22, .42, .62, .86), S): f.put(m & (v > lo), c)
            for y0 in (-h * .36, h * .33): b = (np.abs(X) < R_ + 7) & (np.abs(Y - y0) < 8) & (Y > top - 3) & (Y < bot + 3); f.put(b, S[2]); f.put(b & (Y < y0 - 2), S[3]); f.put(b & (X < -R_ * .4) & (Y < y0 - 2), S[4]); f.put(b & (Y > y0 + 4), S[1])
            for a, b_, c_ in (((8, -40), (14, -10), 2), ((14, -10), (4, 18), 1.6), ((-12, 24), (-4, 52), 1.6)): q = np.radians(np.degrees(tl)); f.put(f.line((w / 2 + a[0], cy + a[1]), (w / 2 + b_[0], cy + b_[1]), c_, 1)[0] & m, S[0])
            for y0, k in ((-26, 0), (2, 1), (30, 2)): z = ((np.abs(X) < 1.5) & (np.abs(Y - y0) < 9)) | ((np.abs(np.abs(X) - (Y - y0 + 7) * .8) < 1.6) & (Y > y0 - 8) & (Y < y0 + 1)) if k != 1 else ((np.abs(np.abs(X) + np.abs(Y - y0) - 8) < 1.7)); f.put(z & m, G[1 if (i + k) % 3 else 2])
        t = (i - 4) / 9.
        if i >= 5:
            e = 1 - (1 - t) ** 2.2
            for bx, sp, s, ph, up_ in FR: x = w / 2 + bx * (16 + 38 * e); y = gy - 4 - up_ * 74 * t * (1.25 - t) * 1.6 - (1 - t) * 26 * sp; s2 = s * (1.1 - .75 * t); a = ph + t * 5 * bx; P = [(x + np.cos(a + k * 2 * np.pi / 5) * s2 * (1 if k % 2 else .75), y + np.sin(a + k * 2 * np.pi / 5) * s2 * .85) for k in range(5)]; m = f.poly(P); f.put(m, S[1]); f.put(m & (f.y < y) & (f.x < x + 2), S[3]); f.put(m & (f.y < y) & (f.x >= x + 2), S[2])
            for k in range(12): b = np.pi * (k + .5) / 12; x, y = w / 2 + np.cos(b) * (18 + 34 * e), gy - 3 + 5 * np.sin(b); r = (6 + 9 * np.sin(k * 2.1) ** 2) * (1 - t) ** .5 * min(1, t * 5); m = (np.hypot(f.x - x, (f.y - y + r * .4) * 1.15) < r) & (N > t * .85 - .15); f.put(m, '#7d6c8a'); f.put(m & (f.y < y - r * .45), '#b3a3bd')
        f.cut(f.y > gy + 9); fr.append(f.ink())
    return fr
def facets(f, P, R, lx=-.55, ly=-.8, seed=0, N=None):
    """모난 돌·수정 덩이: 가운데로 모이는 면마다 빛을 다르게(빛은 왼쪽 위)"""
    P = [np.array(p, float) for p in P]; c = np.mean(P, 0) + (1.5, 1.5); m = f.poly([tuple(p) for p in P]); f.put(m, R[1])
    for a, b in zip(P, P[1:] + P[:1]):
        n = np.array(((a + b) / 2 - c)); n /= np.hypot(*n) + 1e-6; v = .5 - .0 + .5 * (n[0] * lx + n[1] * ly); q = f.poly([tuple(a), tuple(b), tuple(c + n * 1.5)]) & m; i = int(cl(v * len(R), 0, len(R) - 1)); f.put(q, R[i])
        if N is not None: f.put(q & (N > .66), R[max(0, i - 1)]); f.put(q & (N < .24), R[min(len(R) - 1, i + 1)])
    return m
def lump(S, C=None, r=24, n=8, seed=3):
    """던진 바윗덩이(구르며 남). S = 돌 색 5, C = 박힌 수정 색 4"""
    g = np.random.default_rng(seed); w = int(r * 2.9); K = [(a, g.uniform(.82, 1.12)) for a in np.arange(9) * 2 * np.pi / 9 + g.uniform(-.12, .12, 9)]; N = noise(w, w, 4); fr = []; X_ = [(.7, 1.0), (2.9, .85), (4.6, 1.05)]
    for i in range(n):
        f = Cv(w, w); t = i * 2 * np.pi / n; c = w / 2
        for a0, l in (X_ if C else ()):
            a = a0 + t; d = np.array((np.cos(a), np.sin(a))); p = np.array((-d[1], d[0])); b = c + d * r * .72; tip = b + d * r * .62 * l; m = f.poly([tuple(b - p * r * .2), tuple(b + d * r * .34 * l - p * r * .22), tuple(tip), tuple(b + d * r * .30 * l + p * r * .2), tuple(b + p * r * .18)]); f.put(m, C[1]); f.put(m & (((f.x - b[0]) * p[0] + (f.y - b[1]) * p[1]) * np.sign(p[0] * -.5 + p[1] * -.85) > 0), C[3]); f.put(m & (np.abs((f.x - b[0]) * p[0] + (f.y - b[1]) * p[1]) < .8), C[2])
        facets(f, [(c + np.cos(a + t) * r * k, c + np.sin(a + t) * r * k) for a, k in K], S, N=N); q = f.poly([(c - 1.5 + np.cos(a + t + .3) * r * k * .50, c - 2 + np.sin(a + t + .3) * r * k * .46) for a, k in K[::2]]); f.put(q, S[3]); f.put(q & (N > .62), S[2]); f.put(q & (f.y < c - 5) & (N < .5), S[4])
        for a0, q0, q1 in ((.4, .45, .9), (2.2, .5, .95), (3.9, .4, .85)): f.put(f.line((c + np.cos(a0 + t) * r * q0, c + np.sin(a0 + t) * r * q0), (c + np.cos(a0 + t + .35) * r * q1, c + np.sin(a0 + t + .35) * r * q1), 1.6, .8)[0], S[0])
        fr.append(f.ink())
    return fr
def clawpit(C, F, E, w=170, h=170, n=14, seed=5):
    """발밑 땅이 꺼지고 두더지 앞발의 커다란 수정 발톱이 솟아 움켜쥐고 들어감. 앞 4장 = 흙이 들썩(예고). C = 수정 색 5, F = 털 색 4, E = 흙 색 4"""
    g = np.random.default_rng(seed); N = noise(h, w, 5); fr = []; cx, gy = w / 2, h - 24; up = [.10, .16, .12, .2, .75, 1.08, 1.02, 1, .98, .92, .7, .42, .18, .04]; gr = [0, 0, 0, 0, -.25, -.1, .55, 1, 1, 1, .95, .9, .9, .9]; D = [(g.uniform(-1, 1), g.uniform(.35, 1), g.uniform(3, 8)) for _ in range(22)]
    for i in range(n):
        f = Cv(w, h); U, G = up[i], gr[i]; s = min(1, .42 + .14 * i) if i < 4 else 1. if i < 11 else (1, .9, .7)[i - 11]; e = ((f.x - cx) / (62 * s)) ** 2 + ((f.y - gy) / (15 * s)) ** 2 + .16 * np.sin(np.arctan2(f.y - gy, f.x - cx) * 9 + 1); f.put(e < 1.32, E[1]); f.put((e < 1.32) & (f.y < gy - 4 * s), E[2]); f.put(e < 1, '#160d0c'); f.put((e < 1) & (e > .74) & (f.y < gy), E[0]); wob = 1.6 * np.sin(i * 2.3)
        on = np.zeros(f.x.shape, bool); gyF = gy + 14 * s * np.sqrt(np.maximum(0, 1 - ((f.x - cx) / (60 * s)) ** 2))
        if U > .08:
            py = gy + 26 - 40 * U; m = (((f.x - cx - wob) / 40) ** 2 + ((f.y - py) / 26) ** 2 < 1) & (f.y < gyF); v = -(f.x - cx) / 60 - (f.y - py) / 34 + (N - .5) * .9; f.put(m, F[0]); f.put(m & (v > -.3), F[1]); f.put(m & (v > .15), F[2]); f.put(m & (v > .62), F[3]); on |= m
            for k, (dx, ln, wd) in enumerate(((-30, .80, 12), (30, .80, 12), (0, 1.0, 14.5))):
                sg = -1 if dx < 0 else 1 if dx > 0 else 0; P = []; L = 92 * ln * U; a = np.radians(sg * 24 * (1 - .4 * G))
                for q in np.linspace(0, 1, 14): P.append((cx + wob + dx + np.sin(a) * L * q - sg * G * 40 * q ** 2 - (0 if sg else G * 12 * q * q), py - 12 - np.cos(a) * L * q + G * 16 * q ** 2.4))
                for j, (p, r) in enumerate(zip(P, P[1:])):
                    w0, w1 = [wd * (1 - ((j + d) / 13.) ** 1.9) + 1 for d in (0, 1)]; m, u = f.line(p, r, w0 * 2, w1 * 2); m &= f.y < gyF; d_ = np.subtract(r, p); L_ = np.hypot(*d_) + 1e-6; s_ = ((f.x - p[0]) * -d_[1] + (f.y - p[1]) * d_[0]) / L_; wh = w0 + (w1 - w0) * u; f.put(m, C[1]); f.put(m & (s_ < -wh * .1), C[2] if sg <= 0 else C[0]); f.put(m & (s_ > wh * .1) & (s_ < wh * .55), C[3]); f.put(m & (np.abs(s_ - wh * .28) < wh * .16), C[4]); on |= m
        f.put((e < 1.32) & (e > 1) & (f.y > gy + 2) & ~(on & (f.y < gyF)), E[2]); f.put((e < 1.32) & (e > 1.18) & (f.y > gy + 2), E[1])
        t = i / 4. if i < 4 else (i - 3) / 7.
        for vx, vy, r in D:
            if t > 1: break
            k = .25 if i < 4 else 1; x, y = cx + vx * (46 + 40 * t * k), gy - 4 - vy * 150 * k * t * (1.08 - t); q = r * (1 - .6 * t) * (.6 if i < 4 else 1); facets(f, [(x + np.cos(b) * q, y + np.sin(b) * q * .9) for b in np.arange(5) * 1.257 + vx * 9 + i * .5], E)
        f.cut(f.y > h - 3); fr.append(f.ink())
    return fr
def minecart(C, WD=('#2c1a16', '#4e2f22', '#7a4a30', '#a86c42', '#d0935c'), IR=('#211c26', '#3e3844', '#686270', '#9a94a0', '#d4d0d6'), w=190, h=150, n=6, seed=2):
    """수정을 가득 실은 폭주 광차(오른쪽으로 달림, 되풀이): 나무 판자·쇠테·징, 앞에 등불, 바퀴에서 불똥"""
    g = np.random.default_rng(seed); N = noise(h, w, 5); fr = []; SH = [(g.uniform(-52, 50), g.uniform(26, 52), g.uniform(-22, 22), g.uniform(7, 12)) for _ in range(13)]
    for i in range(n):
        f = Cv(w, h); b = 2.2 * np.sin(i * 2 * np.pi / 3) - 1; t = np.radians(2.4 * np.sin(i * 2 * np.pi / 3 + 1)); ox, oy = w / 2 - 4, h - 42; T = lambda x, y: (ox + x * np.cos(t) - y * np.sin(t), oy + b + x * np.sin(t) + y * np.cos(t)); q = lambda *P: f.poly([T(*p) for p in P]); X = (f.x - ox) * np.cos(t) + (f.y - oy - b) * np.sin(t); Y = -(f.x - ox) * np.sin(t) + (f.y - oy - b) * np.cos(t)
        for cx_, L, tl, wd in sorted(SH, key=lambda v: -v[1]):      # 실린 수정
            a = np.radians(tl + cx_ * .35); d = np.array((np.sin(a), -np.cos(a))); p = np.array((d[1], -d[0])) * -1; B0 = np.array((cx_, -40.)); tip = B0 + d * L; e = [B0 - p * wd, B0 + d * L * .62 - p * wd, tip, B0 + d * L * .7 + p * wd * .9, B0 + p * wd]; m = q(*e); f.put(m, C[2]); f.put(q(e[0], e[1], tip, B0 + d * L * .55 - p * wd * .15, B0 - p * wd * .2), C[4 if p[0] > 0 else 1]); f.put(q(B0 + p * wd * .35, B0 + d * L * .6 + p * wd * .35, tip, e[3], e[4]), C[1 if p[0] > 0 else 4]); f.put(f.line(T(*(B0 - p * wd * .15)), T(*tip), 1.4, .8)[0] & m, C[3]); en = f.poly([T(*z) for z in e]); f.put(en & ~f.poly([T(*(np.mean(e, 0) + (np.array(z) - np.mean(e, 0)) * .9)) for z in e]), C[0])
        bd = q((-70, -44), (70, -44), (56, 8), (-56, 8)); v = .62 - (Y + 44) / 120 + (N - .5) * .5 + .12 * np.sin(X * .9 + 3 * N); pl = np.floor((Y + 44) / 13); v = v + .10 * np.sin(pl * 2.4)
        for lo, c in zip((-9, .22, .42, .62, .82), WD): f.put(bd & (v > lo), c)
        f.put(bd & (np.abs((Y + 44) % 13 - 12.2) < .9), WD[0])
        for x0, x1 in ((-46, -36), (-5, 5), (36, 46)):
            k = 1 - .2 * 0; m = q((x0 * 1.06, -44), (x1 * 1.06, -44), (x1 * .86, 8), (x0 * .86, 8)); f.put(m, IR[2]); f.put(m & (X < (x0 + x1) / 2 * (1.06 - .2 * (Y + 44) / 52) - 2), IR[3]); f.put(m & (X > (x0 + x1) / 2 * (1.06 - .2 * (Y + 44) / 52) + 3), IR[1])
            for y in (-36, -18, 0): xc = (x0 + x1) / 2 * (1.06 - .2 * (y + 44) / 52); z = np.hypot(X - xc, Y - y); f.put(z < 2.8, IR[0]); f.put(z < 2, IR[4])
        for y0, y1, xw in ((-51, -41, 75), (3, 13, 62)): m = q((-xw, y0), (xw, y0), (xw, y1), (-xw, y1)); f.put(m, IR[2]); f.put(m & (Y < y0 + 3.4), IR[3]); f.put(m & (Y < y0 + 1.6), IR[4]); f.put(m & (Y > y1 - 2.6), IR[1])
        gx, gy_ = 80, -28; m = np.hypot(X - gx, Y - gy_) < 11; f.put(q((62, -34), (78, -34), (78, -22), (60, -22)), IR[1]); f.put(m, IR[1]); f.put(np.hypot(X - gx, Y - gy_) < 8.4, '#e8922a'); f.put(np.hypot(X - gx, Y - gy_) < 6.4, '#ffd25a'); f.put(np.hypot(X - gx - 1, Y - gy_ + 1) < 3.6, '#fffbe0')
        for wx in (-38, 40):      # 바퀴
            x, y = ox + wx, h - 22; r = np.hypot(f.x - x, f.y - y); an = np.arctan2(f.y - y, f.x - x); f.put(r < 17, IR[0]); f.put(r < 15.4, IR[2]); f.put((r < 15.4) & (f.x + f.y < x + y - 6), IR[3]); f.put(r < 11, '#17131b'); sp = np.abs(((an - i * 2 * np.pi / 5 / n * 2) % (2 * np.pi / 5)) - np.pi / 5) * r; f.put((r < 11.5) & (sp < 2.1), IR[2]); f.put(r < 4.6, IR[3]); f.put(r < 2.2, IR[0])
            for k in range(5): a = np.radians(180 + 8 + 11 * k + 6 * np.sin(i * 2.1 + k)); L0 = 17 + 5 * ((i + k) % 3); L1 = L0 + 9 + 5 * ((i * 2 + k) % 3); f.put(f.line((x - 6 + np.cos(a) * L0, y + 14 + np.sin(a) * L0 * .8), (x - 6 + np.cos(a) * L1, y + 14 + np.sin(a) * L1 * .8), 2.4, 1)[0], '#ffd25a' if (k + i) % 2 else '#ff9a3a')
        fr.append(f.ink())
    return fr
def rail(WD=('#2c1a16', '#4e2f22', '#7a4a30', '#a86c42'), IR=('#211c26', '#3e3844', '#686270', '#b4aeba'), w=240, h=30):
    """땅 위로 드러나는 선로 한 토막(이어 놓음)"""
    f = Cv(w, h)
    for k in range(8): x = 8 + k * 30; m = f.poly([(x, 4), (x + 13, 4), (x + 9, 27), (x - 5, 27)]); f.put(m, WD[1]); f.put(m & (f.y < 8), WD[3]); f.put(m & (f.y >= 8) & (np.sin(f.x * 1.7 + f.y * .4) > .2), WD[2])
    for y, k in ((7, 1), (20, 1.4)): f.put((np.abs(f.y - y) < 2.2 * k), IR[2]); f.put((f.y > y - 2.2 * k) & (f.y < y - .8 * k), IR[3]); f.put((f.y > y + .9 * k) & (f.y < y + 2.2 * k), IR[1])
    return [f.ink()]
