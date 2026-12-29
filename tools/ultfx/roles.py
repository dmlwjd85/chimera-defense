"""역할 박자(내려찍기·휩쓸기·힘 모으기·구원) 이펙트 도트 → public/assets/fx/ult/roles.webp + src/scenes/roleFxMeta.js
쓰는 법: python3 tools/ultfx/roles.py [한눈에 볼 그림.jpg]   (연출은 src/scenes/roleActs.js, 규칙은 src/logic/roleBeats.js)"""
import os, sys, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
from kit import *
from make import pack as _pack, SETS, GOLD, FIRE, LEAF, EARTH, MOON
kit.rg = np.random.default_rng(29)
pi, sin, cos, hyp = np.pi, np.sin, np.cos, np.hypot
RED = ('#4e0f1c', '#a81f2c', '#e8483a', '#ffb060', '#fff3c8'); VIO = ('#2a1250', '#5c2aa8', '#a052ee', '#e2a8ff', '#ffffff'); ROSE = ('#6e2030', '#d8486a', '#ff8fa4', '#ffd6cc', '#ffffff')
SAND = ('#5a3a22', '#96683a', '#cf9c56', '#f2d08a', '#fff4cc'); BLUE = ('#16305e', '#2c66b4', '#5cb0f0', '#c2ecff', '#ffffff')
FL = .36      # 바닥에 눕힌 비율
def floor(f, cx, cy): X, Y = f.x - cx, (f.y - cy) / FL; return X, Y, hyp(X, Y), np.arctan2(Y, X)
def turn(a, b): return np.abs((a - b + pi) % (2 * pi) - pi)
def aim(n=8, w=150, h=64):
    """노린 자리: 톱니 고리가 돌고 발톱 넷이 안으로 조여 듦"""
    fr = []; cx, cy = w / 2, h / 2 + 1
    for i in range(n):
        f = Cv(w, h); X, Y, r, a = floor(f, cx, cy); p = i / n; R = 64 + 3 * sin(2 * pi * p); saw = 5 * np.abs(((a + p * pi / 4) * 12 / pi) % 2 - 1)
        for d, c in ((8, RED[0]), (5.4, RED[1]), (3, RED[2]), (1.1, RED[3])): f.put(np.abs(r - R - saw + 3) < d, c)
        f.put((np.abs(r - R * .66) < 3.4) & (((a - p * pi / 3) * 9 / pi) % 2 < 1.25), RED[1]); f.put((np.abs(r - R * .66) < 1.4) & (((a - p * pi / 3) * 9 / pi) % 2 < 1.15), RED[3])
        for k in range(4):
            b = pi / 4 + k * pi / 2; q = 6 * (.5 + .5 * cos(2 * pi * p)); U = X * cos(b) + Y * sin(b) - 14 - q; V = -X * sin(b) + Y * cos(b); L = 34; m = (U > 0) & (U < L) & (np.abs(V) < 12 * (U / L) ** .8); f.put(m, RED[1]); f.put(m & (np.abs(V) < 7.5 * (U / L) ** .8), RED[2]); f.put(m & (np.abs(V) < 2.6 * (U / L) ** .8), RED[4])
        fr.append(f.ink())
    return fr
def crest(n=8, w=50, h=58):
    """막아 설 탱커 머리 위의 방패"""
    fr = []; cx = w / 2
    for i in range(n):
        f = Cv(w, h); p = i / n; X = np.abs(f.x - cx); v = (f.y - 7) / 44
        half = lambda g: np.where(v < .5, 19 - g, (19 - g) * np.sqrt(np.maximum(0, 1 - ((v - .5) / (.5 - g / 60)) ** 2))) - 2.2 * np.maximum(0, .16 - v) / .16 * (X < 19)
        for g, c in ((0, GOLD[1]), (1.6, GOLD[3]), (3.6, GOLD[1]), (5, BLUE[1]), (8, BLUE[2])): f.put((v > g / 46) & (v < 1 - g / 60) & (X < half(g)), c)
        f.put((v > .12) & (v < .9) & (X < half(5)) & (f.x > cx), BLUE[1]); f.put((v > .16) & (v < .8) & (X < half(9)) & (f.x > cx), '#4a92da')
        an = np.arctan2(f.y - 26, f.x - cx) + pi / 2; d = hyp(f.x - cx, f.y - 26); st = 9.5 * (1 - .34 * (turn(an * 5 / 2 / pi * pi, 0) / pi)) if False else 5.2 + 5.6 * np.abs(cos(an * 2.5)) ** 3
        f.put(d < st + 1.4, GOLD[1]); f.put(d < st, GOLD[3]); f.put((d < st - 2.4), GOLD[4])
        s = (f.x - cx) + (f.y - 28) * .6 - (-46 + 92 * p); f.put((np.abs(s) < 3.2) & (v > .05) & (v < .93) & (X < half(2)), '#ffffff'); f.put((np.abs(s + 7) < 1.2) & (v > .05) & (v < .93) & (X < half(2)), BLUE[3])
        fr.append(f.ink())
    return fr
def vortex(n=10, s=116):
    """힘 모으기: 보랏빛 구슬로 빨려 드는 소용돌이"""
    g = np.random.default_rng(4); SP = [(g.uniform(0, 2 * pi), g.uniform(0, 1), g.uniform(2.6, 5)) for _ in range(20)]; fr = []; c = s / 2
    for i in range(n):
        f = Cv(s, s); p = i / n; X, Y = f.x - c, f.y - c; r = hyp(X, Y); a = np.arctan2(Y, X); sw = np.sin(a * 3 + r * .15 + 2 * pi * p); w1 = np.clip((r - 14) / 40, 0, 1)
        on = (r < 54) & (r > 13); f.put(on & (sw > .30 + .5 * w1), VIO[0]); f.put(on & (sw > .46 + .46 * w1), VIO[1]); f.put(on & (sw > .68 + .3 * w1), VIO[2]); f.put(on & (sw > .9 + .1 * w1) & (r < 44), VIO[3])
        for a0, t0, q in SP:
            t = (t0 + p) % 1; R = 54 * (1 - t) + 10; b = a0 - 2.6 * t; x, y = c + R * cos(b), c + R * sin(b); f.put((np.abs(f.x - x) + np.abs(f.y - y)) < q * (.5 + .6 * t), VIO[2]); f.put((np.abs(f.x - x) + np.abs(f.y - y)) < q * .5 * (.5 + .6 * t), VIO[4])
        k = 1 + .08 * sin(4 * pi * p); wob = 1.4 * np.sin(a * 5 - 4 * pi * p)
        for R, col in ((20, VIO[0]), (18, VIO[1]), (14.5, VIO[2]), (10, VIO[3]), (5.5, VIO[4])): f.put(r < R * k + wob, col)
        f.put(hyp(X + 6, Y + 7) < 3, VIO[4]); fr.append(f.ink(VIO[0]))
    return fr
def spline(P, n=40):
    P = np.array([P[0]] + list(P) + [P[-1]], float); o = []
    for k in range(1, len(P) - 2):
        a, b, c, d = P[k - 1:k + 3]
        for u in np.linspace(0, 1, max(2, n // (len(P) - 3)), endpoint=False): o.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(o + [P[-2]])
def surge(n=8, w=176, h=132):
    """휩쓸기: 왼쪽으로 덮쳐 오는 모래 물결. 등은 길게 흐르고 마루는 앞으로 말려 떨어짐"""
    g = np.random.default_rng(6); GR = [(g.uniform(0, 1), g.uniform(0, 1), g.uniform(1.8, 4.4), g.uniform(.6, 1.4)) for _ in range(40)]; fr = []; m = 34
    for i in range(n):
        f = Cv(w, h); p = i / n; q = 2 * pi * p; b = 2.4 * sin(q); d = 2 * cos(q)
        out = spline([(172, 122), (146, 96), (124, 62 + d), (98, 30 + b), (66, 12 + b), (36, 14 - b), (15, 30 + d), (8, 52 + b)], m); inn = spline([(24, 122), (42, 104), (56, 80), (58, 56 + d), (48, 42 + b), (32, 40), (20, 44 + d), (9, 54 + b)], m); L = len(out); K = 17
        f.put(f.poly([tuple(z) for z in out] + [tuple(z) for z in inn[::-1]]), SAND[1])
        for k in range(K + 1):
            u = k / K; C = out * (1 - u) + inn[np.linspace(0, len(inn) - 1, L).astype(int)] * u
            for s in range(L - 1):
                ph = (s / L * 1.5 + u * 2.1 - p + .16 * sin(s * .5 + k)) % 1; c = SAND[3] if ph > .80 else SAND[2] if ph > .46 else SAND[0] if ph < .09 and u > .35 else None
                if u > .8 and s / L > .25: c = SAND[0] if ph < .3 else SAND[1]          # 말린 안쪽은 그늘
                if c: z, _ = f.line(C[s], C[s + 1], 4.4, 4.4); f.put(z, c)
        for s in range(int(L * .42), L - 1): z, _ = f.line(out[s], out[s + 1], 6.4, 6.4); f.put(z, SAND[4]); z, _ = f.line(out[s] + (2, 3), out[s + 1] + (2, 3), 2.4, 2.4); f.put(z, SAND[3])
        for k in range(9):          # 마루 끝에서 튀는 발톱 같은 물보라
            s = int(L * (.60 + .044 * k)); x, y = out[min(L - 1, s)]; a = pi * (1.42 - .085 * k) + .12 * sin(q + k); r = 10 + 5 * sin(q + k * 1.9); e = (x + r * cos(a), y + r * sin(a) * -1 if False else y + r * sin(a)); z, _ = f.line((x, y), e, 8, 2); f.put(z, SAND[4]); f.put(hyp(f.x - e[0], f.y - e[1]) < 2.2 + (k % 3) * .7, SAND[4])
        for k in range(15): x = 10 + k * 11.4 + 3 * sin(q + k); r = 7.5 + 3.5 * sin(q * 1 + k * 2.3); f.put(hyp(f.x - x, (f.y - 121) * 1.25) < r, SAND[2]); f.put(hyp(f.x - x + 2, (f.y - 119) * 1.25) < r * .6, SAND[3])
        for gx, gy, r, sp_ in GR:
            x = 4 + ((gx + p) % 1) * (w - 10); y = 8 + gy * (h - 24) - 10 * sin(pi * ((gx + p) % 1)); f.put((np.abs(f.x - x) + np.abs(f.y - y)) < r, SAND[3]); f.put((np.abs(f.x - x) + np.abs(f.y - y)) < r * .45, SAND[4])
        f.cut(f.y > h - 5); fr.append(f.ink(SAND[0]))
    return fr
def leaf(f, x, y, q, a, R, gold=False):
    X, Y = (f.x - x) * cos(a) + (f.y - y) * sin(a), -(f.x - x) * sin(a) + (f.y - y) * cos(a); m = (np.abs(X) < q) & (np.abs(Y) < q * .46 * (1 - (X / q) ** 2)); f.put(m, R[2]); f.put(m & (Y < 0), R[3]); f.put(m & (np.abs(Y) < .7), R[4])
def bloom(n=13, w=230, h=96):
    """다 함께 회복: 바닥에 피어나는 꽃 마법진"""
    fr = []; cx, cy = w / 2, h / 2 + 4; N = noise(h, w, 5)
    for i in range(n):
        f = Cv(w, h); t = (i + .7) / n; e = 1 - (1 - t) ** 2.6; X, Y, r, a = floor(f, cx, cy); R = 18 + 88 * e; life = 1 if t < .6 else 1 - (t - .6) / .4; keep = N > (1 - life) * 1.05 - .02; th = 1.5 + 6.5 * life
        pet = R * (.62 + .30 * np.abs(cos(a * 4 + e * 1.1)) ** .7); f.put((r < pet) & (r > pet - 3 - 11 * life) & keep, LEAF[1]); f.put((r < pet - 1.4) & (r > pet - 1.6 - 7 * life) & keep, LEAF[2]); f.put((r < pet - 2.4) & (r > pet - 2.6 - 2.6 * life) & keep, LEAF[3])
        for lo, hi, c in ((-1, 1, LEAF[0]), (-.72, .8, LEAF[1]), (-.4, .55, LEAF[2]), (-.12, .22, GOLD[3])): f.put((r > R + th * lo) & (r < R + th * hi) & keep, c)
        f.put((np.abs(r - R * .36) < 1.2 + 2 * life) & keep, GOLD[2]); f.put((np.abs(r - R * .36) < .6 + .8 * life) & keep, GOLD[4])
        for k in range(12):
            b = k * pi / 6 + e * 1.4; q = R * (.92 + .08 * (k % 2)); up_ = 26 * sin(pi * min(1, t * 1.15)) * (.6 + .4 * (k % 3) / 2); x, y = cx + q * cos(b), cy + q * sin(b) * FL - up_
            if life > .12: leaf(f, x, y, 5.6 * (.5 + .6 * life), b + t * 5, LEAF if k % 3 else GOLD)
        fr.append(f.ink(LEAF[0]))
    return fr
def lift(n=11, w=74, h=124):
    """한 마리마다: 발밑에서 올라오는 빛줄기, 잎, 십자"""
    g = np.random.default_rng(8); L = [(g.uniform(-1, 1), g.uniform(0, .4), g.uniform(30, 58), g.uniform(5.5, 10)) for _ in range(12)]; P = [(g.uniform(-.8, .8), g.uniform(0, .45), k) for k in range(8)]; fr = []; cx = w / 2
    for i in range(n):
        f = Cv(w, h); t = (i + .6) / n; X, Y, r, a = floor(f, cx, h - 14); R = 12 + 22 * min(1, t * 2); lf = 1 if t < .55 else 1 - (t - .55) / .45
        for d, c in ((5 * lf, LEAF[1]), (3 * lf, LEAF[2]), (1.2 * lf, LEAF[4])): f.put(np.abs(r - R) < d, c)
        for x, d0, ln, wd in L:
            q = (t - d0) / .6
            if q <= 0 or q >= 1: continue
            y1 = h - 16 + 9 * np.sqrt(max(0, 1 - x * x)) * .4 - q * (h - 34); y0 = min(h - 12, y1 + ln * sin(pi * q)); xx = cx + x * 26; W = wd * sin(pi * q)
            for c, k in ((LEAF[1], 1), (LEAF[2], .68), (LEAF[4], .3)): m, _ = f.line((xx, y1), (xx, y0), .6, W * k); f.put(m, c)
        for x, d0, k in P:
            q = (t - d0) / .55
            if q <= 0 or q >= 1: continue
            xx, yy, s = cx + x * 28 + 4 * sin(q * 7 + k), h - 22 - q * (h - 44), 5.5 * sin(pi * min(1, q * 1.3)) ** .5
            if k % 2: leaf(f, xx, yy, s + 1, q * 6 + k, LEAF)
            else:
                for g_, c in ((1.6, LEAF[1]), (0, '#ffffff')): f.put((np.abs(f.x - xx) < s * .36 + g_ * .5) & (np.abs(f.y - yy) < s + g_), c); f.put((np.abs(f.y - yy) < s * .36 + g_ * .5) & (np.abs(f.x - xx) < s + g_), c)
        fr.append(f.ink(LEAF[0]))
    return fr
def wound(n=6, w=44, h=38):
    """상처: 보랏빛 발톱 자국이 욱신거림"""
    fr = []
    for i in range(n):
        f = Cv(w, h); q = .5 + .5 * sin(2 * pi * i / n)
        for k in range(3):
            x = 10 + k * 10; a, b = (x + 7, 5 + 2 * (k != 1)), (x - 4, h - 7 - 3 * (k != 1)); m0 = None
            for c, wd in ((RED[0], 8.5), (VIO[1], 6 + q), (VIO[2], 3.6 + q), (VIO[3], 1.2 + 1.4 * q)):
                m, u = f.line(a, b, wd, wd); s = np.sin(pi * np.clip(u, 0, 1)) ** .7; d = hyp(f.x - a[0] - u * (b[0] - a[0]), f.y - a[1] - u * (b[1] - a[1])); f.put(d < wd / 2 * s, c)
        fr.append(f.ink())
    return fr
def peril(n=8, w=112, h=48):
    """위태로운 친구의 발밑: 두근거리는 붉은 고리"""
    fr = []; cx, cy = w / 2, h / 2
    for i in range(n):
        f = Cv(w, h); X, Y, r, a = floor(f, cx, cy); p = i / n; k = max(np.exp(-((p - .12) / .08) ** 2), .7 * np.exp(-((p - .42) / .08) ** 2)); R = 36 + 9 * k; T = 3.4 + 4 * k
        for d, c in ((T, RED[0]), (T * .72, RED[1]), (T * .42, RED[2]), (T * .16 + .3, RED[3])): f.put(np.abs(r - R) < d, c)
        for j in range(8): b = j * pi / 4 + .2; x, y = cx + (R + 7 + 4 * k) * cos(b), cy + (R + 7 + 4 * k) * sin(b) * FL; f.put((np.abs(f.x - x) + np.abs(f.y - y) * 1.5) < 2.6 + 1.6 * k, RED[2])
        fr.append(f.ink())
    return fr
def heart(f, x, y, s, R):
    X, Y = (f.x - x) / s, -(f.y - y) / s; m = lambda k: ((X / k) ** 2 + (Y / k) ** 2 - 1) ** 3 - (X / k) ** 2 * (Y / k) ** 3 < 0; f.put(m(1.2), R[1]); f.put(m(1.0), R[2]); f.put(m(1.0) & (hyp(X + .42, Y - .42) < .3), R[4])
def save(n=14, w=120, h=172):
    """구원: 하늘에서 내린 금빛 기둥 안에 큰 하트"""
    fr = []; cx = w / 2; g = np.random.default_rng(11); S = [(g.uniform(-1, 1), g.uniform(0, 1), g.uniform(2, 4.6)) for _ in range(18)]; N = noise(h, w, 6)
    for i in range(n):
        f = Cv(w, h); t = (i + .5) / n; op = min(1, t * 5) * (1 if t < .55 else max(0, 1 - (t - .55) / .45)); X, Y, r, a = floor(f, cx, h - 20); wd = 30 * op * (1 + .05 * np.sin(f.y * .2 + i * 1.7)); top = min(1, t * 6); on = (f.y < h - 18) & (f.y > (h - 18) * (1 - top)) & (N > (t - .6) * 1.6)
        for k, c in ((1, GOLD[2]), (.8, GOLD[3]), (.5, GOLD[4])): f.put(on & (np.abs(f.x - cx) < wd * k), c)
        for k in range(4): b = (k * 17 + i * 3) % 50 - 25; f.put(on & (np.abs(f.x - cx - b * op) < 1.2) & (np.abs(b * op) < wd), GOLD[2])
        R = 20 + 30 * min(1, t * 1.8); T = 7 * op
        for d, c in ((T, GOLD[1]), (T * .66, GOLD[2]), (T * .3, GOLD[4])): f.put(np.abs(r - R) < d, c)
        if .1 < t: z = min(1, (t - .1) * 5); q = 17 * (1.25 - .25 * min(1, (t - .1) * 7)) * z * (1 if t < .75 else max(.05, 1 - (t - .75) * 4)); heart(f, cx, h * .47 - 14 * t, q, ROSE)
        for x, t0, q in S:
            u = (t0 + t * 1.3) % 1; s_ = q * sin(pi * u) * op
            if s_ > .8: px, py = cx + x * 50, h - 24 - u * (h - 50); f.put((np.abs(f.x - px) + np.abs(f.y - py)) < s_, GOLD[3]); f.put((np.abs(f.x - px) + np.abs(f.y - py)) < s_ * .45, GOLD[4])
        fr.append(f.ink(GOLD[0]))
    return fr
def halo(n=8, w=128, h=54):
    """누르면 좋은 친구: 별이 도는 금빛 고리"""
    fr = []; cx, cy = w / 2, h / 2
    for i in range(n):
        f = Cv(w, h); X, Y, r, a = floor(f, cx, cy); p = i / n; R = 49 + 3 * sin(2 * pi * p)
        for d, c in ((5.4, GOLD[0]), (4, GOLD[1]), (2.6, GOLD[2]), (1, GOLD[4])): f.put(np.abs(r - R) < d, c)
        for k in range(6):
            b = k * pi / 3 + p * pi / 3; x, y = cx + R * cos(b), cy + R * sin(b) * FL; q = 7.5 if k % 2 else 5; an = np.abs(f.x - x), np.abs(f.y - y); m = lambda z: (an[0] ** .62 + an[1] ** .62) < z ** .62; f.put(m(q + 2), GOLD[1]); f.put(m(q), GOLD[4])
        fr.append(f.ink())
    return fr
def hand(n=6, w=40, h=46):
    """여기를 눌러요"""
    fr = []
    for i in range(n):
        f = Cv(w, h); q = [0, 1, 3, 6, 5, 2][i % 6]; x, y = 15, 8 + q; S, D = '#fff6e0', '#e6c49a'
        if q >= 5:
            for k in range(5): b = -pi * (k + .5) / 5 - .1; m, _ = f.line((x + 7 * cos(b), y + 1 + 7 * sin(b)), (x + 12 * cos(b), y + 1 + 12 * sin(b)), 2.6, 1); f.put(m, GOLD[3])
        rr = lambda x0, y0, x1, y1, r0: (hyp(np.maximum(0, np.maximum(x0 + r0 - f.x, f.x - x1 + r0)), np.maximum(0, np.maximum(y0 + r0 - f.y, f.y - y1 + r0))) < r0)
        f.put(rr(x - 3.6, y, x + 3.6, y + 22, 3.5), S)
        for k in range(3): f.put(rr(x + 3.4 + k * 5.6, y + 10 + k * 1.4, x + 9 + k * 5.6, y + 24, 2.8), S); f.put(rr(x + 3.2 + k * 5.6, y + 13 + k * 1.4, x + 4.3 + k * 5.6, y + 21, .5), D)
        f.put(rr(x - 8.6, y + 14, x - 2, y + 26, 3), S); f.put(rr(x - 6, y + 17, x + 20, y + 32, 6), S); f.put(rr(x - 3, y + 28, x + 18, y + 32, 2), D); f.put(rr(x + 1, y + 2, x + 2.4, y + 7, .7), '#ffffff'); fr.append(f.ink('#3a2418'))
    return fr
def beat(n=8, w=60, h=60):
    """박동 구슬 대신 쓰는 끊기 표: 엇갈린 칼 두 자루"""
    fr = []
    for i in range(n):
        f = Cv(w, h); p = i / n; k = 2 * sin(2 * pi * p); c = w / 2
        for s in (-1, 1):
            a, b = (c - s * (17 + k), h - 15), (c + s * (17 + k), 10); hx, hy = c - s * (11 + k), h - 21
            m, _ = f.line((hx, hy), b, 9, 4); f.put(m, '#8d9ab8'); m, _ = f.line((hx, hy), b, 5.6, 1.8); f.put(m, '#dfe9ff'); m, _ = f.line((hx - s, hy - 1), b, 1.8, .6); f.put(m, '#ffffff')
            m, _ = f.line(a, (hx, hy), 5.4, 5.4); f.put(m, '#8a4a22'); d = (cos(pi / 4 * s), sin(pi / 4)); m, _ = f.line((hx - 7, hy - 7 * s), (hx + 7, hy + 7 * s), 4.6, 4.6); f.put(m, GOLD[2]); f.put(hyp(f.x - a[0], f.y - a[1]) < 3.6, GOLD[3])
        fr.append(f.ink())
    return fr
MY = {'aim': (aim(), 70, 1, .5, .5), 'crest': (crest(), 110, 1, .5, .5), 'vortex': (vortex(), 55, 1, .5, .5), 'surge': (surge(), 60, 1, .42, .93), 'bloom': (bloom(), 62, 0, .5, .54), 'lift': (lift(), 60, 0, .5, .89),
      'wound': (wound(), 110, 1, .5, .5), 'peril': (peril(), 105, 1, .5, .5), 'save': (save(), 62, 0, .5, .88), 'halo': (halo(), 90, 1, .5, .5), 'hand': (hand(), 90, 1, .38, .2), 'swords': (beat(), 100, 1, .5, .5),
      'vboom': (boom(VIO, w=190, h=190, n=11, smoke=('#1c1030', '#3a2458', '#66488c')), 58, 0, .5, .62), 'vshock': (shock(VIO, w=250, h=112, spikes=0, n=9), 52, 0, .5, .685)}
if __name__ == '__main__':
    SETS.update(MY); im, M = _pack(list(MY)); p = os.path.join(ROOT, 'public', 'assets', 'fx', 'ult', 'roles.webp'); im.save(p, lossless=True, quality=100, method=6); print(im.size, os.path.getsize(p) // 1024, 'kB')
    open(os.path.join(ROOT, 'src', 'scenes', 'roleFxMeta.js'), 'w').write('// tools/ultfx/roles.py가 씀(손으로 고치지 않음): 역할 박자 이펙트(public/assets/fx/ult/roles.webp)의 칸. 뜻은 ultFxMeta.js와 같음\nexport const ROLE_FX = ' + json.dumps({'roles': M}, separators=(',', ':')) + ';\n')
    if len(sys.argv) > 1:
        o = Image.new('RGBA', (1900, 2600), (196, 150, 92, 255)); X = Y = 0
        for n_, m in M.items():
            X = 0; hh = max(q[3] for q in m['at'])
            for x, y, w, h, *_ in m['at']:
                f = im.crop((x, y, x + w, y + h))
                if X + w > 1900: break
                o.alpha_composite(f, (X, Y + 3)); X += w + 6
            Y += hh + 8
        o.convert('RGB').crop((0, 0, 1900, Y)).save(sys.argv[1], quality=92)
