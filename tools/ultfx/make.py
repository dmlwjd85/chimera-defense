"""영물·키메라 시그니처 필살기 이펙트 도트 → public/assets/fx/ult.webp + src/scenes/ultFxMeta.js
쓰는 법: python3 tools/ultfx/make.py   (연출은 src/scenes/ultActs.js)"""
import os, sys, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from PIL import Image
pi, sin, cos = np.pi, np.sin, np.cos
GOLD = ('#7a3d12', '#c8741c', '#f2b53a', '#ffe58a', '#fffbe0'); FIRE = ('#6e1a14', '#c23a1c', '#f27a28', '#ffc24a', '#fff4c4'); SKY = ('#1c3a7a', '#2f78c8', '#62c4f4', '#c4f2ff', '#ffffff')
SEA = ('#12405e', '#1f86a4', '#4cd0d0', '#b4f6ea', '#ffffff'); FOX = ('#5a1c66', '#b8379c', '#f070b8', '#ffb8d8', '#fff2f8'); MOON = ('#2c2c6c', '#5a5cc0', '#9aa4f0', '#dce2ff', '#ffffff'); BLOOD = ('#4a0f1c', '#a01c2c', '#e8483c', '#ffa070', '#fff0d8')
EARTH = ('#3e2a20', '#6e4c34', '#a87c50', '#d8b484', '#f4e2ba'); HONEY = ('#6a3a0c', '#c07a14', '#f2b226', '#ffe070', '#fffbd0'); LEAF = ('#1e4a2c', '#3c8a44', '#7cc85a', '#c8f08a', '#fbffe0'); STONE = ('#2e2a34', '#57525f', '#8b8794', '#bdbac4', '#ecebf0')
def ell(f, cx, cy, rx, ry): return ((f.x - cx) / rx) ** 2 + ((f.y - cy) / ry) ** 2
def sun(n=4, s=216):
    fr = []; c = s / 2
    for i in range(n):
        f = Cv(s, s); r = np.hypot(f.x - c, f.y - c); a = np.arctan2(f.y - c, f.x - c)
        for k in range(16):
            b = k * pi / 8 + i * pi / 8 / n; L = 100 if k % 2 == 0 else 82; d = np.abs((a - b + pi) % (2 * pi) - pi); w = (L - r) / L * (.30 if k % 2 == 0 else .22)
            f.put((d < w) & (r < L), GOLD[1]); f.put((d < w * .66) & (r < L - 7), GOLD[2]); f.put((d < w * .3) & (r < L - 18), GOLD[3])
        for R_, col in ((62, GOLD[1]), (58, GOLD[2]), (50, GOLD[3])): f.put(r < R_, col)
        f.put(((f.x - c + 12) ** 2 + (f.y - c + 14) ** 2 < 27 ** 2), GOLD[4]); f.put((r < 58) & (r > 50) & (f.x + f.y > 2 * c + 40), GOLD[1]); fr.append(f.ink('#7a3d12'))
    return fr
def moon(s=190):
    f = Cv(s, s); c = s / 2; r = np.hypot(f.x - c, f.y - c); f.put(r < 88, '#b9b4d8'); f.put(r < 86, '#e6e2f6'); f.put((r < 86) & (np.hypot(f.x - c + 16, f.y - c + 18) < 80), '#fbf8ff')
    for x, y, q in ((-26, 20, 17), (26, -20, 13), (34, 28, 19), (-4, -44, 10), (-44, -16, 9), (2, 52, 8), (54, -2, 7)):
        d = np.hypot(f.x - c - x, f.y - c - y); f.put((d < q) & (r < 86), '#cfc9e8'); f.put((d < q) & (np.hypot(f.x - c - x - 3, f.y - c - y - 3) > q * .86) & (r < 86), '#b3acd2')
    return [f.ink('#6a63a0')]
def tornado(R, w=190, h=270, n=8, seed=3):
    g = np.random.default_rng(seed); B = [(g.uniform(0, 1), g.uniform(0, 2 * pi), g.uniform(.6, 1.1)) for _ in range(26)]; fr = []
    for i in range(n):
        f = Cv(w, h); p = 2 * pi * i / n; cx = w / 2; v = (h - 12 - f.y) / (h - 46); rad = 16 + 66 * np.clip(v, 0, 1) ** 1.25; X = f.x - cx - 9 * sin(v * 5 + p); on = (v > 0) & (v < 1) & (np.abs(X) < rad)
        u = np.clip(X / rad, -1, 1); th = np.arcsin(u); q = v ** .8 * 40 + th * .9 + 1.5 * np.cos(th); s1, s2 = np.sin(q - p), np.sin(q * .5 + 1.7 - p); sh = .55 * u - .15      # 감아 도는 띠: 앞으로 볼록하게 휨
        f.put(on, R[1]); f.put(on & (s1 > -.25 + sh * .6), R[2]); f.put(on & (s1 > .55 + sh * .5), R[3]); f.put(on & (s1 > .86 + np.abs(u) * .1) & (u < .55), R[4]); f.put(on & (s1 < -.72) & (s2 < .4), R[0]); f.cut(on & (s2 < -.86) & (s1 < -.3) & (v > .2))
        e = np.hypot((f.x - cx - 9 * sin(5 + p)) / 83, (f.y - 34) / 15); a = np.arctan2(f.y - 34, (f.x - cx - 9 * sin(5 + p)) / 5.5)      # 벌어진 아가리: 밝은 테두리, 안은 어둡고 감겨 드는 줄
        f.put(e < 1, R[3]); f.put((e < 1) & (np.sin(a * 2 - p) > .3), R[4]); f.put(e < .84, R[1]); f.put((e < .8) & (np.sin(a * 2 + e * 9 - p) > .35), R[2]); f.put(e < .36, R[0])
        for b, a, k in B:
            y = h - 14 - b * (h - 56); rr = (16 + 66 * b ** 1.25) * 1.18 * k + 7; q = a + p * (1 if k > .8 else 2); x = cx + 9 * sin(b * 5 + p) + rr * cos(q)
            if sin(q) > -.2: f.put(np.hypot(f.x - x, (f.y - y) * 1.3) < 4.6 * k, R[2]); f.put(np.hypot(f.x - x + 1, (f.y - y + 1) * 1.3) < 2.6 * k, R[4])
        fr.append(f.ink(R[0]))
    return fr
def orb(R, w=50, h=70, n=6):
    """여우불 한 송이"""
    fr = []
    for i in range(n):
        f = Cv(w, h); p = 2 * pi * i / n; cx, cy = w / 2, h - 19
        for c, z in ((R[1], 1), (R[2], .77), (R[3], .54), (R[4], .3)):
            y0 = cy + (1 - z) * 3; m = np.hypot(f.x - cx, f.y - y0) < 15.5 * z; v = (y0 - f.y) / (46 * z)
            for dx, ln, wd, ph in ((0, 1, 13, 0), (-7, .62, 7, 2), (7.5, .7, 7, 4)):
                if z < .5 and dx: continue
                u = v / ln; X = f.x - cx - dx * z - 6.5 * z * np.sin(u * 3.2 - p + ph) * np.clip(u, 0, 1); m |= (u > 0) & (u < 1) & (np.abs(X) < wd * z * (1 - np.clip(u, 0, 1)) ** .75)
            f.put(m, c)
        fr.append(f.ink(R[0]))
    return fr
def beam(R, w=96, h=118, n=4):
    """빛줄기 몸통(옆으로 이어 붙임)"""
    fr = []
    for i in range(n):
        f = Cv(w, h); p = 2 * pi * i / n; q = 2 * pi * f.x / w; c = h / 2; e = np.abs(f.y - c); j = 4 * np.sin(q * 2 + p) + 2.5 * np.sin(q * 5 - 2 * p)
        for col, r in ((R[1], 46), (R[2], 36), (R[3], 25), (R[4], 14)): f.put(e < r + j * r / 46, col)
        f.put((np.abs(np.sin(q * 1.5 + (f.y - c) * .09 - p)) > .965) & (e < 34) & (e > 12), R[4]); fr.append(f.a and f if False else f)
    return fr
def beamhead(R, w=150, h=170, n=4):
    fr = []; g = np.random.default_rng(2); A = [(k * 2 * pi / 14 + g.uniform(-.1, .1), g.uniform(.7, 1.1)) for k in range(14)]
    for i in range(n):
        f = Cv(w, h); cx, cy = w / 2, h / 2; r = np.hypot(f.x - cx, f.y - cy); z = 1 + .07 * (i % 2)
        for a, L in A:
            for col, wd in ((R[1], 12), (R[2], 7), (R[4], 3)): f.put(f.line((cx, cy), (cx + 72 * L * z * cos(a + i * .2), cy + 78 * L * z * sin(a + i * .2)), wd, .8)[0], col)
        for col, q in ((R[1], 50), (R[2], 44), (R[3], 35), (R[4], 24)): f.put(r < q * z + 3 * np.sin(np.arctan2(f.y - cy, f.x - cx) * 9 + i * 1.6), col)
        fr.append(f.ink(R[0]))
    return fr
def hole(w=204, h=80, n=6):
    """달빛 테두리의 구멍: 점점 벌어짐"""
    fr = []
    for i in range(n):
        f = Cv(w, h); k = (.25, .7, 1.12, 1, 1.02, 1)[i]; cx, cy = w / 2, h / 2; e = ell(f, cx, cy, 76 * k, 27 * k); a = np.arctan2((f.y - cy) / 27, (f.x - cx) / 76); j = .06 * np.sin(a * 13) + .04 * np.sin(a * 7 + 1)
        f.put(e < 1.16 + j, MOON[1]); f.put(e < 1.06 + j, MOON[3]); f.put(e < .92 + j * .5, MOON[1]); f.put(e < .84, '#17132e'); f.put((e < .84) & (f.y > cy + 5 * k) & (e > .5), '#2a2352'); fr.append(f.ink('#1c1838'))
    return fr
def goo(w=196, h=76, n=6):
    fr = []
    for i in range(n):
        f = Cv(w, h); k = (.3, .8, 1.1, .97, 1.02, 1)[i]; cx, cy = w / 2, h / 2 + 4; a = np.arctan2((f.y - cy) / 23, (f.x - cx) / 72); m = ell(f, cx, cy, 72 * k, 23 * k) < 1 + .13 * np.sin(5 * a + 1 + .3 * i) + .08 * np.sin(3 * a + .4) + .05 * np.sin(8 * a - .4 * i)      # 울퉁불퉁 번진 꿀 웅덩이
        f.put(m, HONEY[1]); q = np.roll(m, 6, 0) & np.roll(m, -3, 0); f.put(q & m, HONEY[2]); f.put(ell(f, cx - 14, cy - 5, 34 * k, 8 * k) < 1, HONEY[3]); f.put(ell(f, cx - 26, cy - 8, 12 * k, 3 * k) < 1, HONEY[4])
        for b in range(4): x = cx + (b - 1.5) * 26 * k; y = cy + 4 * sin(b * 2.1); r = 5 + b % 2 * 2; f.put(np.hypot(f.x - x, (f.y - y) * 1.4) < r, HONEY[1]); f.put(np.hypot(f.x - x + 1, (f.y - y + 1) * 1.4) < r - 1.6, HONEY[3])
        f.cut(~m); fr.append(f.ink(HONEY[0]))
    return fr
def gooball(s=40, n=4):
    fr = []
    for i in range(n):
        f = Cv(s + 18, s); a = i * pi / 2; cx, cy = s / 2 + 14, s / 2; e = ell(f, cx, cy, 14 + 2 * sin(a), 14 - 2 * sin(a)); m = e < 1; t = f.line((cx, cy), (6, cy + 4 * sin(a)), 20, 3)[0]; f.put(m | t, HONEY[1]); f.put(e < .72, HONEY[2]); f.put(ell(f, cx - 3, cy - 4, 7, 5) < 1, HONEY[3]); f.put(ell(f, cx - 5, cy - 6, 2.6, 2) < 1, HONEY[4]); fr.append(f.ink(HONEY[0]))
    return fr
def rampart(w=128, h=214):
    """황금 방패 벽 한 짝: 양 뿔을 새긴 큰 방패"""
    f = Cv(w, h); c = w / 2; sh = f.poly([(8, 20), (c, 6), (w - 8, 20), (w - 8, 128), (c + 34, 178), (c, 206), (c - 34, 178), (8, 128)]); f.put(sh, GOLD[1]); i1 = f.poly([(16, 28), (c, 15), (w - 16, 28), (w - 16, 125), (c + 30, 171), (c, 195), (c - 30, 171), (16, 125)]); f.put(i1, GOLD[2]); i2 = f.poly([(26, 38), (c, 27), (w - 26, 38), (w - 26, 121), (c + 24, 160), (c, 180), (c - 24, 160), (26, 121)]); f.put(i2, '#a8541a'); f.put(i2 & (f.x < c), '#bf6a20'); f.put(i2 & (np.abs(f.x + f.y - 118) < 13), '#d98a30'); f.put(i2 & (np.abs(f.x + f.y - 146) < 4), '#d98a30')
    f.put(sh & ~i1 & (f.x + f.y * .3 < 40), GOLD[3]); f.put(i1 & ~i2 & (f.x < 26) & (f.y < 124), GOLD[4]); f.put(i1 & ~i2 & (f.y < 40) & (f.x < c), GOLD[3]); f.put(sh & (f.x > w - 14) & (f.y > 20), GOLD[0])
    for sg in (-1, 1):      # 말린 뿔
        P = [(c + sg * (8 + 30 * (1 - q * .35) * sin(q * 4.4 + .1)), 104 - 30 * (1 - q * .4) * cos(q * 4.4 + .1) + 6) for q in np.linspace(0, 1, 22)]
        for col, k in ((GOLD[0], 1.35), (GOLD[3], 1), (GOLD[4], .42)):
            for j, (p, q) in enumerate(zip(P, P[1:])): wd = 15 * (1 - j / 25) * k; f.put(f.line(p, q, wd, wd * .97)[0], col)
        for j in range(3, 20, 3): x, y = P[j]; f.put(np.hypot(f.x - x, f.y - y) < 1.7, GOLD[1])
    m = f.poly([(c - 13, 92), (c + 13, 92), (c + 10, 128), (c, 144), (c - 10, 128)]); f.put(m, GOLD[3]); f.put(m & (f.x > c + 3), GOLD[2]); f.put(np.hypot(f.x - c + 5, f.y - 108) < 2.4, GOLD[0]); f.put(np.hypot(f.x - c - 5, f.y - 108) < 2.4, GOLD[0]); f.put(np.hypot(f.x - c, f.y - 58) < 8, '#2f78c8'); f.put(np.hypot(f.x - c + 2, f.y - 56) < 4, '#c4f2ff')
    for x, y in ((21, 33), (w - 21, 33), (21, 122), (w - 21, 122), (c, 187)): f.put(np.hypot(f.x - x, f.y - y) < 4, GOLD[0]); f.put(np.hypot(f.x - x + .7, f.y - y + .7) < 2.7, GOLD[4])
    return [f.ink()]
def spear(w=44, h=214):
    f = Cv(w, h); c = w / 2; f.put(np.abs(f.x - c) < 3.6, '#6e3d1e'); f.put((f.x > c - 3.6) & (f.x < c - .6), '#a8683a'); f.put((np.abs(f.x - c) < 3.6) & (f.y % 26 < 4), '#4a2814'); f.cut(f.y < 56)
    hd = f.poly([(c, 2), (c + 13, 38), (c + 5, 56), (c - 5, 56), (c - 13, 38)]); f.put(hd, '#c98a34'); f.put(hd & (f.x < c), '#ffdf8c'); f.put(hd & (np.abs(f.x - c) < 1.3), '#fffbe0'); f.put(hd & (f.x > c + 5), '#8a5a1e'); b = (np.abs(f.x - c) < 6.5) & (f.y > 54) & (f.y < 66); f.put(b, '#c23a1c'); f.put(b & (f.x < c), '#f2683c')
    for k in range(5): f.put(f.line((c - 5 + k * 2.6, 64), (c - 9 + k * 4.6, 84 + (k % 2) * 5), 3.4, 1.4)[0], '#e8483c' if k % 2 else '#c23a1c')
    return [f.ink()]
def flag(w=170, h=240, n=6):
    fr = []
    for i in range(n):
        f = Cv(w, h); p = 2 * pi * i / n; X = f.x - 26; wv = 7 * np.sin(X * .055 - p) * np.clip(X / 60, 0, 1); y0, y1 = 24 + wv, 112 + wv * 1.25 - X * .05; end = 132 + 6 * np.sin(f.y * .06 + p); notch = 22 * (1 - np.abs((f.y - 68 - wv) / 44)); m = (X > 0) & (X < end - notch) & (f.y > y0) & (f.y < y1); sh = np.cos(X * .055 - p) * np.clip(X / 60, 0, 1)
        f.put(m, '#2f9a6a'); f.put(m & (sh > .25), '#46c284'); f.put(m & (sh < -.45), '#1f7050'); f.put(m & ((f.y < y0 + 8) | (f.y > y1 - 8)), '#f2b53a'); f.put(m & ((f.y < y0 + 3.5) | ((f.y > y1 - 8) & (f.y < y1 - 5))), '#ffe58a')
        nx, ny = 26 + 58, 74 + 7 * sin(58 * .055 - p); g_ = (ell(f, nx - 13, ny + 16, 11, 8) < 1) | (ell(f, nx + 19, ny + 10, 11, 8) < 1) | ((np.abs(f.x - nx + 4) < 2.8) & (f.y < ny + 16) & (f.y > ny - 24)) | ((np.abs(f.x - nx - 28) < 2.8) & (f.y < ny + 10) & (f.y > ny - 30)) | ((f.x > nx - 7) & (f.x < nx + 31) & (np.abs(f.y - ny + 24 + (f.x - nx) * .18) < 6)); f.put(g_ & m, '#fffbe0')
        f.put(np.abs(f.x - 22) < 5, '#6e3d1e'); f.put((f.x > 17) & (f.x < 21.5), '#b87840'); f.cut((f.y < 12) & (np.abs(f.x - 22) < 9)); f.put(np.hypot(f.x - 22, f.y - 11) < 9, GOLD[2]); f.put(np.hypot(f.x - 20, f.y - 9) < 5, GOLD[4]); fr.append(f.ink())
    return fr
def note():
    o = []
    for k, (a, b) in enumerate((('#ff8fb6', '#ffd8e6'), ('#62c4f4', '#d8f6ff'), ('#ffd84d', '#fff8d0'))):
        f = Cv(40, 46); c = 14; d = (ell(f, c, 34, 10, 7.6) < 1) | ((np.abs(f.x - c - 8) < 2.4) & (f.y < 34) & (f.y > 6))
        d |= f.poly([(20, 6), (34, 13), (33, 24), (30, 18), (20, 15)]) if k != 1 else (ell(f, c + 18, 30, 8, 6.4) < 1) | ((np.abs(f.x - c - 23.6) < 2.4) & (f.y < 30) & (f.y > 4)) | f.poly([(20, 6), (40, 3), (40, 11), (20, 14)])
        f.put(d, a); f.put(d & (f.x + f.y < 40) & (f.y > 26), b); f.put(d & (f.y < 13) & (f.x < 26), b); o.append(f.ink())
    return o
def feather(cols, w=52, h=26, n=4):
    fr = []
    for i in range(n):
        f = Cv(w, h); b = 5 * sin(i * pi / 2); y = 13 + b * np.sin(f.x / w * pi) - b * .5; wd = 8.5 * np.sin(np.clip((f.x - 6) / 42, 0, 1) * pi) ** .6; m = (np.abs(f.y - y) < wd) & (f.x > 6); f.put(m, cols[1]); f.put(m & (f.y < y), cols[2]); f.put(m & (np.sin(f.x * 1.1 + (f.y - y) * 1.2) > .86), cols[0]); f.put((np.abs(f.y - y) < 1.1) & (f.x > 2) & (f.x < 44), cols[3]); fr.append(f.ink(INK))
    return fr
def cross(n=2):
    o = []
    for a, b, c in (('#3fbf62', '#a8f29a', '#f4ffe8'), ('#f2b53a', '#ffe58a', '#fffbe0')): f = Cv(32, 32); m = ((np.abs(f.x - 16) < 4.6) & (np.abs(f.y - 16) < 12.5)) | ((np.abs(f.y - 16) < 4.6) & (np.abs(f.x - 16) < 12.5)); f.put(m, a); f.put(m & (f.x + f.y < 34), b); f.put(m & (f.x + f.y < 24), c); o.append(f.ink())
    return o
def coin(n=6):
    fr = []
    for i in range(n): f = Cv(36, 36); k = abs(cos(pi * i / n)); r = max(2.4, 13.5 * k); e = ell(f, 18, 18, r, 13.5); f.put(e < 1, GOLD[1]); f.put(e < .78, GOLD[3]); f.put((e < .78) & (f.x > 18 + r * .3), GOLD[2]); f.put((np.abs(f.x - 18) < r * .22) & (np.abs(f.y - 18) < 5), GOLD[1]); f.put(ell(f, 18 - r * .4, 12, r * .2 + .5, 3) < 1, GOLD[4]); fr.append(f.ink())
    return fr
def mark():
    """화남 표시 · 느낌표 · 빙글 별"""
    f = Cv(44, 44); m = np.zeros(f.x.shape, bool)
    for a in range(4):
        q = a * pi / 2; X, Y = (f.x - 22) * cos(q) - (f.y - 22) * sin(q), (f.x - 22) * sin(q) + (f.y - 22) * cos(q); r = np.hypot(X - 17, Y - 17); m |= (r > 9.5) & (r < 15.5) & (X < 17) & (Y < 17) & (X > 2.6) & (Y > 2.6)
    f.put(m, '#e8283c'); f.put(m & (f.y < 20), '#ff6a5a'); g = Cv(44, 44); b = g.poly([(15, 4), (29, 4), (25, 28), (19, 28)]) | (np.hypot(g.x - 22, g.y - 35) < 4.6); g.put(b, '#ff7a28'); g.put(b & (g.x < 21), '#ffd84d'); s = Cv(44, 44); a = np.arctan2(s.y - 23, s.x - 22) + pi / 2; r = np.hypot(s.x - 22, s.y - 23); z = np.abs((a / (2 * pi / 5) + .5) % 1 - .5) * 2; e = r < 18 - 9.5 * z ** .8; s.put(e, GOLD[2]); s.put(e & (s.x + s.y < 44), GOLD[3]); s.put(r < 4, GOLD[4])
    return [f.ink(), g.ink(), s.ink()]
def confetti():
    o = []; g = np.random.default_rng(5)
    for c, d in (('#ff8fb6', '#c84a7c'), ('#62c4f4', '#2f78c8'), ('#ffd84d', '#c8741c'), ('#7cc85a', '#3c8a44')): f = Cv(18, 18); q = g.uniform(0, 3); m = f.poly([(9 + 7 * cos(q), 9 + 7 * sin(q)), (9 + 5 * cos(q + 1.1), 9 + 5 * sin(q + 1.1)), (9 + 7 * cos(q + pi), 9 + 7 * sin(q + pi)), (9 + 5 * cos(q + 1.1 + pi), 9 + 5 * sin(q + 1.1 + pi))]); f.put(m, c); f.put(m & (f.x > 9), d); o.append(f.ink())
    return o
def thunder(R, w=130, h=330, n=6, seed=2):
    """굵은 벼락: 갈라지는 가지와 하얀 심"""
    g = np.random.default_rng(seed); fr = []
    for i in range(n):
        f = Cv(w, h); c = w / 2; P = [(c + g.uniform(-16, 16), -4)]
        for k in range(8): P.append((c + (g.uniform(10, 24) * (1 if (k + i) % 2 else -1)) * (1 - k / 9), (k + 1) * (h - 14) / 8 + g.uniform(-6, 6)))
        P[-1] = (c, h - 10); life = (1.25, 1.1, .85, 1.05, .6, .3)[i]; P = P[:(6, 9, 9, 9, 9, 9)[i]]; br = []
        for j in (2, 4, 5):
            if j < len(P): sg = 1 if (j + i) % 2 else -1; a = P[j]; b = (a[0] + sg * g.uniform(16, 26), a[1] + g.uniform(20, 34)); br += [(a, b, 1), (b, (b[0] + sg * g.uniform(4, 16), b[1] + g.uniform(18, 30)), .6)]
        for col, wd in ((R[1], 21), (R[2], 14), (R[3], 8.5), (R[4], 4.5)):
            for p, q in zip(P, P[1:]): f.put(f.line(p, q, wd * life, wd * life)[0], col)
            for p, q, z in br: f.put(f.line(p, q, wd * life * .5 * z, wd * life * .2 * z)[0], col)
        fr.append(f.ink(R[0]))
    return fr
def dome(R, w=250, h=150, n=4):
    """감싸는 보호막(반구)"""
    fr = []
    for i in range(n):
        f = Cv(w, h); e = ell(f, w / 2, h - 6, 116, 132); up = f.y < h - 6; a = np.arctan2(h - 6 - f.y, f.x - w / 2); f.put(up & (e < 1) & (e > .93), R[2]); f.put(up & (e < .985) & (e > .95), R[4]); f.put(up & (e < .93) & (e > .895) & (np.sin(a * 22 + i * 1.6) > .2), R[3]); f.put(up & (e < .84) & (e > .80) & (a > 1.9) & (a < 2.5), R[4]); f.put(up & (e < .78) & (e > .755) & (a > 1.95) & (a < 2.3), R[4]); fr.append(f)
    return fr
SETS = {      # 이름: (장들, 한 장 시간(ms), 되풀이, 기준점 x, y)
    'roar': (cone(GOLD, w=190, h=196, n=9, waves=3, spread=40, jag=3), 55, 0, .03, .5), 'bark': (cone(BLOOD, w=170, h=176, n=8, waves=2, spread=36, jag=5, jn=13), 48, 0, .03, .5),
    'shock': (shock(EARTH[1:] , w=300, h=136, spikes=17, tall=40, n=9), 52, 0, .5, .685), 'splash': (shock(SEA[1:], w=300, h=150, spikes=19, S=(SEA[1], SEA[2], SEA[3]), tall=58, n=9), 55, 0, .5, .685), 'gring': (shock(GOLD[1:], w=300, h=130, spikes=0, n=8), 48, 0, .5, .685),
    'burst': (burst(GOLD, s=150, n=6, rays=13), 45, 0, .5, .5), 'bburst': (burst(SKY, s=150, n=6, rays=11), 45, 0, .5, .5), 'mburst': (burst(MOON, s=170, n=6, rays=9), 45, 0, .5, .5), 'pburst': (burst(FOX, s=150, n=6, rays=12), 45, 0, .5, .5),
    'bolt': (thunder(SKY, seed=2), 46, 0, .5, .965), 'bolt2': (thunder(SKY, seed=9), 46, 0, .5, .965), 'slash': (crescent(230, 170, 60, 88, 150, 74, DOWNCUT, 26, MOON), 38, 0, .5, .5), 'claw': (rake(300, 240, BLOOD, n=3, gap=.20, th=17), 45, 0, .5, .5),
    'dust': (puff(EARTH[2:], w=150, h=92, n=8), 60, 0, .5, .9), 'poof': (puff(('#8d86a8', '#d6d0e6', '#ffffff'), w=150, h=130, n=8, rise=62), 55, 0, .5, .8), 'gust': (gust(SKY, w=240, h=140, n=8), 45, 0, .0, .5), 'flame': (pillar(FIRE, w=96, h=150, n=10, style='flame'), 65, 0, .5, .91), 'fflame': (pillar(FOX, w=96, h=150, n=10, style='flame', seed=4), 65, 0, .5, .91),
    'cut': (flash(MOON, w=520, h=70, n=8, tilt=0), 34, 0, .5, .5), 'boom': (boom(FIRE, w=190, h=190, n=10), 55, 0, .5, .62),
    'sun': (sun(), 110, 1, .5, .5), 'moon': (moon(), 100, 1, .5, .5), 'tornado': (tornado(FOX), 55, 1, .5, .955), 'seaspout': (tornado(SEA, seed=8), 55, 1, .5, .955), 'orb': (orb(FOX), 70, 1, .5, .62), 'beam': (beam(FIRE), 50, 1, 0, .5), 'beamhead': (beamhead(FIRE), 50, 1, .5, .5),
    'hole': (hole(), 50, 0, .5, .5), 'goo': (goo(), 50, 0, .5, .56), 'gooball': (gooball(), 70, 1, .5, .5), 'rampart': (rampart(), 100, 1, .5, .955), 'spear': (spear(), 100, 1, .5, .98), 'flag': (flag(), 80, 1, .13, .985), 'dome': (dome(GOLD), 90, 1, .5, .955), 'gdome': (dome(LEAF), 90, 1, .5, .955),
    'note': (note(), 100, 1, .5, .5), 'feather': (feather(('#c8741c', '#f2b53a', '#ffe58a', '#fffbe0')), 90, 1, .5, .5), 'cross': (cross(), 100, 1, .5, .5), 'coin': (coin(), 60, 1, .5, .5), 'mark': (mark(), 100, 1, .5, .5), 'paper': (confetti(), 100, 1, .5, .5)}
# 그림은 필살기 종류마다 한 장(그 동물이 덱에 있을 때만 불러옴). base = 모두 같이 쓰는 것
GROUPS = {'base': 'dust burst shock gust mark poof gring', 'taunt': 'roar dome', 'bark': 'bark dome cross', 'wall': 'rampart dome', 'spears': 'spear', 'quake': 'splash coin', 'roar': 'roar claw', 'slash': 'moon slash cut mburst', 'thunder': 'bolt bolt2 bburst', 'beam': 'sun beam beamhead flame boom', 'whirl': 'tornado orb pburst fflame', 'gaze': 'seaspout splash', 'pit': 'moon hole mburst', 'sticky': 'goo gooball', 'dawn': 'sun feather cross gdome', 'flag': 'flag note paper gdome'}
def pack(names, W=2048):
    it = []; cells = []
    for n in names:
        fr, ms, loop, ax, ay = SETS[n]; fr = [f.a for f in fr]; H_, W_ = fr[0].shape[:2]; at = []
        for j, a in enumerate(fr):
            ys, xs = np.nonzero(a[..., 3]); x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
            if n == 'beam': x0, x1 = 0, W_
            at.append([0, 0, int(x1 - x0), int(y1 - y0), int(round(x0 - ax * W_)), int(round(y0 - ay * H_))]); cells.append((n, j, a[y0:y1, x0:x1]))
        it.append((n, ms, loop, at))
    M = {n: dict(ms=ms, **({'loop': 1} if loop else {}), at=at) for n, ms, loop, at in it}; sh = []      # 줄마다 남는 자리에 끼워 넣음
    for n, j, a in sorted(cells, key=lambda c: -c[2].shape[0]):
        h, w = a.shape[:2]; r = next((r for r in sh if r[2] + w + 2 <= W and h <= r[1]), None)
        if r is None: r = [sh[-1][0] + sh[-1][1] + 2 if sh else 0, h, 0]; sh.append(r)
        M[n]['at'][j][:2] = [int(r[2]), int(r[0])]; r[2] += w + 2
    im = np.zeros((sh[-1][0] + sh[-1][1], max(r[2] for r in sh), 4), np.uint8)
    for n, j, a in cells: x, y = M[n]['at'][j][:2]; im[y:y + a.shape[0], x:x + a.shape[1]] = a
    return Image.fromarray(im), M
if __name__ == '__main__':
    A = {}; d = os.path.join(ROOT, 'public', 'assets', 'fx', 'ult'); os.makedirs(d, exist_ok=True); tot = 0; look = []
    for g, L in GROUPS.items():
        im, M = pack(L.split()); p = os.path.join(d, g + '.webp'); im.save(p, lossless=True, quality=100, method=6); A[g] = M; tot += os.path.getsize(p); print(g, im.size, os.path.getsize(p) // 1024, 'kB'); look.append((im, M))
    open(os.path.join(ROOT, 'src', 'scenes', 'ultFxMeta.js'), 'w').write('// tools/ultfx/make.py가 씀(손으로 고치지 않음): 필살기 이펙트 그림(public/assets/fx/ult/<묶음>.webp)의 칸.\n// at = 장마다 [왼쪽, 위, 너비, 높이, 기준점에서 왼쪽 위까지 x, y], ms = 한 장 시간, loop = 되풀이\nexport const ULT_FX = ' + json.dumps(A, separators=(',', ':')) + ';\n'); print(tot // 1024, 'kB')
    if len(sys.argv) > 1:      # 한눈에 보기
        o = Image.new('RGBA', (2400, 176 * 30), (70, 96, 84, 255)); X = Y = 0; seen = set()
        for im, M in look:
            for n, m in M.items():
                if n in seen or (len(sys.argv) > 2 and n not in sys.argv[2:]): continue
                seen.add(n)
                for x, y, w, h, *_ in m['at']:
                    f = im.crop((x, y, x + w, y + h)); k = min(1, 170 / h); f = f.resize((max(1, int(w * k)), max(1, int(h * k))))
                    if X + f.width > 2400: X = 0; Y += 176
                    o.alpha_composite(f, (X, Y + 3)); X += f.width + 6
        o.convert('RGB').crop((0, 0, 2400, Y + 176)).save(sys.argv[1], quality=88)
