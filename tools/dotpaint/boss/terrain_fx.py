"""지형 필살기 그림: 스테이지 배경의 지형지물이 무기가 됨(2026-12-25 "보스마다 지형지물과 어울리는 필살기 하나씩").
한 필살기 = 시트 하나 public/assets/fx/bossart/ter_<이름>.png. python3 terrain_fx.py [이름…]"""
import sys; from fxkit import *
G5 = ['#1d463c', '#2c6a42', '#4c9142', '#83bd46', '#c6e26c']; BK = ['#4a2c22', '#7a4a32', '#a86f45', '#d19a62']
dsc = lambda f, x, y, r, ry=None: ((f.x - x) / r) ** 2 + ((f.y - y) / (ry or r)) ** 2 < 1
def tree(angles, w=340, h=248, bx=240):
    """숲 어귀 배경의 둥근 활엽수 한 그루. 각도마다 잎 하나하나를 다시 찍음(빛은 늘 위에서). 왼쪽으로 넘어짐"""
    g = np.random.default_rng(4); by = h - 14; fr = []
    BL = [(118, -48, 30), (112, 46, 30), (140, -66, 27), (138, 62, 28), (150, 0, 40), (166, -44, 32), (168, 42, 32), (190, -18, 32), (188, 24, 30), (128, 4, 32)]; LV = []
    for k, (hh, v, r) in enumerate(BL):
        for _ in range(int(r * r * .15)): a, q = g.uniform(0, 2 * np.pi), np.sqrt(g.uniform(0, 1)); LV.append((k, hh + r * q * np.sin(a), v + r * q * np.cos(a), q, a, g.uniform(3, 5), g.uniform(-.14, .14)))
    for n, deg in enumerate(angles):
        f = Cv(w, h); a = np.radians(deg); T = lambda hh, v: (bx - np.sin(a) * hh + np.cos(a) * v, by - np.cos(a) * hh - np.sin(a) * v); squash = deg > 84
        def P(hh, v, r=0):      # 넘어진 뒤에는 땅에 눌려 옆으로 퍼짐
            x, y = T(hh, v); over = y - (by + 5 - r * .8)
            return (x, y) if over < 0 or not r else (x + v * .12, by + 5 - r * .8)
        # 뿌리 구덩이와 뜯긴 뿌리
        for k in range(7): u = (k - 3) / 3; q = [T(0, u * 13), T(-6 - 5 * abs(u), u * 22), T(-9 - 4 * (k % 3) - (6 if deg > 20 else 0), u * 30 + 3 * np.sin(k * 2.3))]; [f.put(f.line(p, r, 6 - j * 2.4, 3.4 - j * 1.8)[0], BK[1 if k % 2 else 0]) for j, (p, r) in enumerate(zip(q, q[1:]))]
        for (h0, v0, h1, v1, w0, w1) in ((0, 0, 60, 2, 30, 21), (60, 2, 128, 0, 21, 14), (72, 0, 124, -40, 11, 5), (84, 2, 128, 40, 11, 5), (108, 0, 160, 10, 9, 4)):
            p, r = T(h0, v0), T(h1, v1); m, u = f.line(p, r, w0, w1); f.put(m, BK[1]); d = np.subtract(r, p); nx, ny = -d[1], d[0]; L = np.hypot(nx, ny); sgn = 1 if (nx * -.5 + ny * -.86) > 0 else -1; s = ((f.x - p[0]) * nx + (f.y - p[1]) * ny) / L * sgn; wd = (w0 + (w1 - w0) * u) / 2; f.put(m & (s > wd * .2), BK[2]); f.put(m & (s > wd * .62), BK[3]); f.put(m & (s < -wd * .55), BK[0])
            if w0 > 15: t_ = ((f.x - p[0]) * d[0] + (f.y - p[1]) * d[1]) / L; f.put(m & (np.abs(np.sin(s * 1.15 + 1.4 * np.sin(t_ * .16))) < .22) & (np.sin(t_ * .5 + s) > -.3), BK[0])
        order = sorted(range(len(BL)), key=lambda k: -T(BL[k][0], BL[k][1])[1] - (30 if k in (4,) else 0))[::-1]; light = np.array([-.42, -.9]); C0 = P(152, 0)
        for k in order:
            hh, v, r = BL[k]; cx, cy = P(hh, v, r); tx, ty = T(hh, v); f.put(dsc(f, cx, cy, r + 2, (r + 2) * (.86 if squash else 1)) & (f.y < by + 3), G5[0])
            for kk, lh, lv, q, an, lr, nz in sorted((l for l in LV if l[0] == k), key=lambda l: -T(l[1], l[2])[1]):
                x, y = T(lh, lv); x += cx - tx; y = cy + (y - ty) * (.86 if squash else 1); nx, ny = (x - cx) / r, (y - cy) / r; gx, gy = (x - C0[0]) / 95, (y - C0[1]) / 70; L = .50 + .36 * (nx * light[0] + ny * light[1]) + .34 * (gx * light[0] + gy * light[1]) + nz; t = int(cl(L * 5, 0, 4)); t = max(t, 1 if q < .82 else 0); m = dsc(f, x, y, lr, lr * .86); f.put(m, G5[t])
                if t: f.put(m & (f.y > y + lr * .3), G5[t - 1])
        f.cut(f.y > by + 8); fr.append(f.ink())
    return fr
def leaves(w=170, h=96, n=9, R=G5, seed=2, count=46):
    """부딪혀 흩날리는 잎"""
    g = np.random.default_rng(seed); L = [(g.uniform(-1, 1), g.uniform(.3, 1), g.uniform(2.4, 4.6), g.uniform(0, 6), g.integers(1, 5)) for _ in range(count)]; fr = []
    for i in range(n):
        f = Cv(w, h); t = (i + .6) / n
        for vx, vy, r, ph, c in L: x = w / 2 + vx * w * .5 * t ** .6 + 4 * np.sin(ph + i); y = h - 8 - vy * h * 1.5 * t * (1 - t * .72); r_ = r * (1 - cl((t - .65) / .35)); a = ph + i * .9; X, Y = (f.x - x) * np.cos(a) + (f.y - y) * np.sin(a), -(f.x - x) * np.sin(a) + (f.y - y) * np.cos(a); m = (np.abs(X) / (r_ + .01) + np.abs(Y) / (r_ * .5 + .01)) < 1; f.put(m, R[c]); f.put(m & (Y > 0), R[c - 1])
        fr.append(f.ink())
    return fr
def wave(w=200, h=128, n=8, R=('#12302e', '#1f4f48', '#357a66', '#64a987', '#b4dcb4', '#f4fbe6')):
    """습지 물이 일어선 흙탕 파도. 오른쪽으로 말리며 나아감(되풀이)"""
    fr = []; N = noise(h, w, 7); g = np.random.default_rng(6); FO = [(g.uniform(0, 1), g.uniform(-5, 5), g.uniform(3, 7.5), g.uniform(0, 6.3)) for _ in range(40)]
    for i in range(n):
        f = Cv(w, h); p = 2 * np.pi * i / n; b = 3 * np.sin(p); crest = [(0, h - 12), (22, h - 26), (48, h - 50 + b), (76, h - 82 + b), (104, h - 106 + b), (132, h - 116 + b), (158, h - 110 + b), (176, h - 94 + b), (184, h - 74 + b)]; lip = [(178, h - 66 + b), (170, h - 78 + b), (156, h - 88 + b), (140, h - 86 + b), (128, h - 72), (122, h - 50), (128, h - 28), (146, h - 14), (174, h - 7), (190, h - 2)]
        from kit import spline
        c_, l_ = spline(crest, 8), spline(lip, 8); m = f.poly([tuple(q) for q in c_] + [tuple(q) for q in l_] + [(0, h - 2)]); cx, cy = 150, h - 62 + b; r = np.hypot((f.x - cx) * .92, (f.y - cy)); an = np.arctan2(f.y - cy, f.x - cx); s = np.sin(r * .34 + an - p) + .55 * np.sin(r * .8 + an * 3 - 2 * p) + (N - .5) * 1.1
        f.put(m, R[2]); f.put(m & (s > .35), R[3]); f.put(m & (s > 1.05), R[4]); f.put(m & (s < -.55), R[1]); f.put(m & (s < -1.15) | (m & (f.x > 116) & (f.y > h - 84 + b) & (r < 34)), R[1]); f.put(m & (f.x > 120) & (r < 26) & (f.y > cy - 12), R[0])
        for q0, line, k in ((0, c_, 1), (1, l_[-26:], .8)):
            for u, d, rr, ph in FO: j = int(((u + (i / n) * (.12 if q0 == 0 else .3)) % 1) * (len(line) - 1)); x, y = line[j]; rr = rr * k * (.45 + .55 * j / len(line)) * (1 + .22 * np.sin(p + ph)); f.put(dsc(f, x + d * .6, y + d * .5 - 1, rr), R[4]); f.put(dsc(f, x + d * .6 - rr * .2, y + d * .5 - 1 - rr * .25, rr * .68), R[5])
        for (x, y, L, a) in ((70, h - 40, 22, .5), (96, h - 66, 26, .9), (50, h - 22, 18, .2)):      # 휩쓸린 갈대
            y += 3 * np.sin(p + x); e = (x + L * np.cos(a), y - L * np.sin(a)); f.put(f.line((x, y), e, 2, 1.4)[0], '#7f8f3c'); f.put(f.line(((x + e[0]) / 2, (y + e[1]) / 2), e, 4, 3.4)[0], '#6b4226')
        for x, y in ((112, h - 36), (34, h - 14)): y += 2 * np.cos(p + x); q = dsc(f, x, y, 9, 3.6); f.put(q, '#4c8f3c'); f.put(q & (f.y < y - .6), '#83bd46'); f.put(q & (np.abs(f.x - x - (f.y - y)) < 1) & (f.y > y), R[1])
        fr.append(f.ink('#0f2524'))
    return fr
def splash(R, w=110, h=100, n=8, seed=3):
    """물·흙탕이 튀어 오름"""
    g = np.random.default_rng(seed); J = [(g.uniform(-1, 1), g.uniform(.5, 1), g.uniform(9, 15)) for _ in range(8)]; D = [(g.uniform(-1, 1), g.uniform(.5, 1.1), g.uniform(1.6, 3.4)) for _ in range(18)]; fr = []; cy = h - 10
    for i in range(n):
        f = Cv(w, h); t = (i + .7) / n; up = np.sin(np.pi * min(1, t * 1.05)) ** .8
        for q, wd, c in ((w * .2 + w * .28 * t, 6 * (1 - t) + 1, R[3]), (w * .14 + w * .2 * t, 4 * (1 - t) + .6, R[4])): e = np.hypot(f.x - w / 2, (f.y - cy) * 3.2); f.put(np.abs(e - q) < wd, c)
        for vx, vy, r in J:
            Q = [(w / 2 + vx * w * (.13 + .30 * s * t ** .5), cy - vy * h * .80 * up * np.sin(np.pi * .5 * s) ** .9 + max(0, t - .5) * 26 * s * s, r * (1.05 - .62 * s) * (1 - t * .55)) for s in np.linspace(0, 1, 12)]
            for c, k, d in ((R[2], 1, 0), (R[3], .74, .8), (R[4], .46, 1.6), (R[-1], .24, 2.2)):
                for s, (x, y, q) in enumerate(Q): f.put(dsc(f, x - d * .4, y - d * .5, max(.8, q * k * (1 + .22 * np.sin(s * 1.9 + i + r)))) & (f.y < cy + 1), c)
            x, y, q = Q[-1]; f.put(dsc(f, x, y, q * 1.25), R[4]); f.put(dsc(f, x - .8, y - .9, q * .8), R[-1])
        for vx, vy, r in D: x, y = w / 2 + vx * w * .47 * t ** .7, cy - vy * h * 1.7 * t * (1.05 - t); r_ = r * (1 - t * .5); f.put(dsc(f, x, y, r_), R[3]); f.put(dsc(f, x - .5, y - .5, r_ * .5), R[-1])
        fr.append(f.ink(R[0]))
    return fr
SAND = ['#7a4a26', '#a86a32', '#cf9445', '#eabf6e', '#fbe6ae']
def twister(w=150, h=200, n=8, R=SAND, junk=True):
    """돌개바람: 겹겹이 도는 모래 기둥, 뼈와 돌이 휩쓸려 돎(되풀이)"""
    g = np.random.default_rng(8); fr = []; A_ = noise(h, 128, 6); k_ = np.arange(64 * ZF) / 64 / ZF; N = A_[:, 64 * ZF:] * (1 - k_) + A_[:, :64 * ZF] * k_; O_ = [(g.uniform(.12, .92), g.uniform(0, 1), k % 3) for k in range(11)]
    for i in range(n):
        f = Cv(w, h); p = i / n; v = (h - 14 - f.y) / (h - 26); xc = w / 2 + 9 * np.sin(v * 5.2 - 2 * np.pi * p) * (.3 + v); W = 9 + 52 * cl(v) ** 1.25 + 3 * np.sin(v * 21 - 4 * np.pi * p); u = (f.x - xc) / W; on = (np.abs(u) < 1) & (v > -.02) & (v < 1); th = np.arcsin(cl(u, -1, 1)) / np.pi + .5
        q = N[np.clip((f.y * ZF).astype(int), 0, h * ZF - 1), (((th * 32 - p * 64) % 64) * ZF).astype(int)]; s = np.sin(v * 40 + th * 5 - 2 * np.pi * p * 2) * .5 + (q - .5) * 2.2 - .5 * u * u + .25 * (-u)
        def junk_(front):
            for hh, ph, k in O_:
                a = 2 * np.pi * (ph + p); z = np.sin(a)
                if (z > 0) != front: continue
                y = h - 14 - hh * (h - 26); x = w / 2 + 9 * np.sin(hh * 5.2 - 2 * np.pi * p) * (.3 + hh) + np.cos(a) * (15 + 58 * hh ** 1.25); r = 3.4 + 2 * (k == 0)
                if k == 1: e = (x + 6 * np.cos(a * 2), y + 6 * np.sin(a * 2)); f.put(f.line((x, y), e, 2.6, 2.6)[0], '#f0e3c4'); [f.put(dsc(f, *c, 2.4), '#f0e3c4') for c in ((x, y), e)]
                else: m = (np.abs(f.x - x) + np.abs(f.y - y) * 1.2) < r; f.put(m, '#6b4a34'); f.put(m & (f.y < y), '#a87a52')
        junk_(False); e_ = on & (q > (np.abs(u) - .72) * 2.4) & (q > (v - .84) * 4)
        for lo, c in ((-9, R[0]), (-.75, R[1]), (-.2, R[2]), (.35, R[3]), (.95, R[4])): f.put(e_ & (s > lo), c)
        junk_(True)
        for k in range(9): a = 2 * np.pi * (k / 9 + p); r = 7 + 3 * np.sin(k * 2.1 + 2 * np.pi * p); x, y = w / 2 + 26 * np.cos(a), h - 12 + 4 * np.sin(a); f.put(dsc(f, x, y, r, r * .7), R[2]); f.put(dsc(f, x - 1, y - 2, r * .66, r * .42), R[3])
        fr.append(f.ink('#5f3a20'))
    return fr
def gulp(s=96, n=9):
    """달을 삼키는 그림자 아가리: 벌어졌다 다물리고 검은 원만 남아 보랏빛 테가 돎"""
    A_ = fangs(int(s * .72), ('#22183a', '#130c20'), ['#130c20', '#4a2496', '#8a4cf0', '#c08aff', '#8a4cf0'], (1, 3), 4); H_ = int(s * 1.1); fr = []
    for i in range(n):
        f = Cv(s, H_); r = np.hypot(f.x - s / 2, f.y - H_ / 2); a = np.arctan2(f.y - H_ / 2, f.x - s / 2)
        if i >= 3: k = 1.24 + .07 * np.sin(a * 11 - i * 1.7) + .06 * np.sin(a * 7 + i * 1.3); f.put(r < 19 * k, '#4a2496'); f.put(r < 19 * (k * .5 + .58), '#8a4cf0'); f.put(r < 19.5, '#0c0716')
        if i < 6: b = A_[min(i, 5)].a; y0 = (f.a.shape[0] - b.shape[0]) // 2; x0 = (f.a.shape[1] - b.shape[1]) // 2; m = b[..., 3] > 0; f.a[y0:y0 + b.shape[0], x0:x0 + b.shape[1]][m] = b[m]
        fr.append(f)
    return fr
ICE = ['#16365f', '#3a7fc4', '#7cc4f2', '#c3ecff', '#ffffff']; WATER = ('#0f2f57', '#1d5c9a', '#3f8fd0', '#86c6ee', '#cdeeff', '#ffffff')
def crack(w=260, h=104, n=9, R=ICE):
    """얼음판이 갈라지는 금: 한가운데서 사방으로 뻗음(납작하게)"""
    g = np.random.default_rng(12); L = []
    for k in range(13):
        a = k * 2 * np.pi / 13 + g.uniform(-.16, .16); P = [(0., 0.)]; r = 0
        for j in range(9): r += g.uniform(9, 17); q = a + g.uniform(-.26, .26); P.append((r * np.cos(q), r * np.sin(q)))
        L.append((P, 1)); j = int(g.integers(2, 6)); b = a + g.choice([-1, 1]) * g.uniform(.5, .9); L.append(([P[j], (P[j][0] + 20 * np.cos(b), P[j][1] + 20 * np.sin(b)), (P[j][0] + 38 * np.cos(b + .2), P[j][1] + 38 * np.sin(b + .2))], .6))
    fr = []
    for i in range(n):
        f = Cv(w, h); t = (i + 1) / n; T = lambda p: (w / 2 + p[0], h / 2 + p[1] * .37)
        for dy, c, k in ((1.2, R[0], 1.7), (0, R[1], 1.0), (-.9, R[4], .55)):
            for P, wd in L:
                m = max(1, int(np.ceil((len(P) - 1) * min(1, t * 1.15 * (1 if wd == 1 else .9)))))
                for j, (p, q) in enumerate(zip(P[:m], P[1:m + 1])): a, b = T(p), T(q); f.put(f.line((a[0], a[1] + dy), (b[0], b[1] + dy), max(.7, 3.2 * k * wd * (1 - j / 11) * (.6 + .6 * t)), max(.7, 3 * k * wd * (1 - (j + 1) / 11) * (.6 + .6 * t)))[0], c)
        if t > .5:
            for r, wd in ((34, 1), (66, .7)): e = np.hypot(f.x - w / 2, (f.y - h / 2) / .37) + 5 * np.sin(np.arctan2(f.y - h / 2, f.x - w / 2) * 7); f.put(np.abs(e - r * t) < 1.6, R[3])
        fr.append(f)
    return fr
def slabs(w=150, h=150, n=11, R=ICE, pool=None, band=False):
    """갈라진 얼음판이 벌떡 일어섰다 물속으로 잠김"""
    pool = pool or WATER
    up = [.25, .75, 1.1, 1.02, 1, 1, .92, .7, .42, .2, .06]; fr = []; cy = h - 16; PL = [(-26, 58, 40, -62, .9), (28, 66, 38, 58, 1), (0, 84, 46, -8, 1.05), (-44, 36, 26, -74, .8), (48, 38, 26, 72, .8)]; g = np.random.default_rng(4)
    for i in range(n):
        f = Cv(w, h); u = up[i]; f.put(dsc(f, w / 2, cy, w * .44 * min(1, u + .35), 11), pool[0]); f.put(dsc(f, w / 2, cy - 1, w * .40 * min(1, u + .35), 8), pool[1])
        for x, L, wd, tilt, k in sorted(PL, key=lambda q: -abs(q[0]) + (30 if q[3] == -8 else 0)):
            a = np.radians(tilt * (.25 + .55 * min(1, u))); L_ = L * u * k; ax, ay = np.sin(a), -np.cos(a); nx, ny = np.cos(a), np.sin(a) * .5; b = (w / 2 + x * (.6 + .3 * min(1, u)), cy + 3 - abs(x) * .04); Pt = lambda s, v: (b[0] + ax * L_ * s + nx * wd / 2 * v, b[1] + ay * L_ * s + ny * wd / 2 * v); jag = [(1, -1), (.93, -.55), (1.06, -.2), (.95, .25), (1.09, .6), (.98, 1)]; top = [Pt(s, v) for s, v in jag]; face = [Pt(0, -1), *top, Pt(0, 1)]; th = 7 if tilt > 0 else -7
            f.put(f.poly([(px + th, py + 2) for px, py in face]), R[0]); f.put(f.poly([(px + th * .85, py + 1.5) for px, py in face]), R[1]); m = f.poly(face); f.put(m, R[2]); f.put(m & f.poly([Pt(0, -1), Pt(1.1, -1), Pt(1.1, -.1), Pt(0, .35)]), R[3])
            if band: s_ = ((f.x - b[0]) * ax + (f.y - b[1]) * ay) + 2.2 * np.sin(f.x * .35 + x); f.put(m & (np.abs((s_ / 15) % 1 - .3) < .22), R[1]); f.put(m & (np.abs((s_ / 15) % 1 - .62) < .06), R[4])      # 지층 무늬
            for s0, v0, s1, v1 in ((.2, -.7, .8, -.2), (.35, .1, .95, .55), (.1, .3, .5, .8)): f.put(m & f.line(Pt(s0, v0), Pt(s1, v1), 1.8, 1.2)[0], R[4])
            [f.put(f.line(p, q, 2, 2)[0], R[4]) for p, q in zip(top, top[1:])]
        for k in range(12): a = np.pi * k / 11; x, y = w / 2 + w * .43 * min(1, u + .3) * np.cos(a), cy + 1 + 7 * np.sin(a); r = 5 + 2.5 * np.sin(k * 2.4 + i); f.put(dsc(f, x, y, r, r * .7), pool[3]); f.put(dsc(f, x - 1, y - 1.4, r * .62, r * .42), pool[5])
        f.cut(f.y > cy + 13); fr.append(f.ink(R[0]))
    return fr
VT = ['#2a1250', '#7a3ae0', '#c79bff', '#ffffff']; ST = ['#23282c', '#3f484c', '#647074', '#8e9a98', '#4f6a3a']
def tomb(w=80, h=104, n=12, seed=3):
    """폭풍의 묘지: 이끼 낀 묘비가 땅을 밀고 올라와 글자가 보랏빛으로 타오르다 쩍 갈라져 가라앉음"""
    up = [.2, .55, .9, 1.04, 1, 1, 1, 1, .98, .7, .35, .1]; g = np.random.default_rng(seed); N = noise(h, w, 5); fr = []; gy = h - 12
    for i in range(n):
        f = Cv(w, h); u = up[i]; H_ = 74 * u; top = gy - H_; cx = w / 2; tl = .05 * np.sin(i * 2.2) * (i < 3); X = f.x - cx - tl * (gy - f.y); Y = f.y - top; W_ = 24
        f.put(dsc(f, cx, gy, 33 * min(1, u + .3), 7.5), '#1b1714'); arch = lambda dx, r: (np.abs(X - dx) < r) & (Y > r * .92) | (np.hypot(X - dx, (Y - r * .92) / .92) < r); on = f.y < gy + 2
        f.put(arch(6, W_) & on, ST[0]); f.put(arch(4.5, W_) & on, ST[1]); m = arch(0, W_) & on; f.put(m, ST[2]); f.put(m & (N > .62), ST[1]); f.put(m & (X + .4 * Y < -9) & (N > .3), ST[3]); f.put(arch(0, W_) & ~arch(0, W_ - 2.2) & on & (X < 6), ST[3]); f.put(m & ~arch(0, W_ - 6) & arch(0, W_ - 4.6), ST[1])
        f.put(m & (N + (Y - 50) / 60 > 1.0), ST[4]); f.put(m & (Y < 9) & (N > .48), ST[4])
        lit = 2 <= i <= 9; c1, c2 = (VT[2], VT[1]) if lit else (ST[0], ST[0])
        for p, q in (((0, 14), (0, 38)), ((-8, 21), (8, 21)), ((-10, 48), (10, 48)), ((-10, 55), (6, 55))): a = (np.abs(X - (p[0] + q[0]) / 2) < abs(q[0] - p[0]) / 2 + 1.5) & (Y > min(p[1], q[1]) - 1.5) & (Y < max(p[1], q[1]) + 1.5); b = (np.abs(X - (p[0] + q[0]) / 2) < abs(q[0] - p[0]) / 2 + .6) & (Y > min(p[1], q[1]) - .6) & (Y < max(p[1], q[1]) + .6); f.put(a & m, c2); f.put(b & m, c1 if not (4 <= i <= 6) else VT[3])
        if i >= 6: z = np.abs(X - 5 * np.sin(Y * .16) - 2) < .6 + (i - 6) * .5; f.put(z & m, '#120c18')
        for k in range(12): a = np.pi * k / 11; x, y = cx + 33 * min(1, u + .3) * np.cos(a), gy + 1 + 6 * np.sin(a); r = 3.4 + 2.2 * ((k * 7) % 3) / 2; q = (np.abs(f.x - x) * .8 + np.abs(f.y - y)) < r; f.put(q, '#4a3a2c'); f.put(q & (f.y < y - .5), '#6e5840')
        f.cut(f.y > gy + 10); fr.append(f.ink('#14100e'))
    return fr
def flow(R, w=300, h=240, n=11):
    """화산 비탈을 타고 내려오는 용암 줄기들: 앞 8장 = 흘러내림, 뒤 3장 = 다 내려와 일렁임"""
    g = np.random.default_rng(12); N1 = noise(h * 3, w, 9); fr = []; L = []
    for k, (x1, wd, sp) in enumerate(((-118, 7, .82), (-58, 9, 1.0), (4, 11, 1.12), (64, 8, .95), (122, 7, .8), (-88, 4.5, .7), (92, 4.5, .66))):
        P = [(w / 2 + (k % 3 - 1) * 3., 0.)]
        for j in range(1, 13): u = j / 12; P.append((w / 2 + x1 * u ** 1.25 + g.uniform(-9, 9) * u ** .5, (h - 12) * u * (1 if k < 5 else .8)))
        L.append((P, wd, sp))
    for i in range(n):
        f = Cv(w, h); t = min(1, (i + 1) / 8); q = np.take_along_axis(N1, ((f.y + (n - i) * 17) * ZF).astype(int) % (h * 3 * ZF), 0)
        for kk, c in ((1.9, R[0]), (1.15, R[1]), (.72, R[2]), (.36, R[3]), (.15, R[4])):
            for P, wd, sp in L:
                far = min(1, t * sp * 1.05)
                for j, (p, z) in enumerate(zip(P, P[1:])):
                    u = (j + 1) / 12
                    if u > far + .04: break
                    m, _ = f.line(p, z, wd * kk * (.45 + .75 * u), wd * kk * (.45 + .75 * (u + .08))); f.put(m & (q > (.0 if kk > 1 else .16 + .22 * (1 - kk))), c)
                if t < 1 and kk < 1.5: j = min(12, int(far * 12)); f.put(dsc(f, P[j][0], P[j][1] + 1, wd * kk * .9 + 1, wd * kk * .8 + 1), c)
        fr.append(f)
    return fr
LAVA = ['#6a1a10', '#d8421a', '#ff8022', '#ffc446', '#fff6cf']
RUBY = ['#3a0412', '#7c0c1e', '#c81e2c', '#f4504a', '#ffb09a', '#fff2e4']
def gem(f, b, a, L, w, R, tip=.30):
    """육각 수정 하나: b 밑자리, a 기운 각(도), L 길이, w 굵기. 왼 면·가운데 면·오른 면·꼭대기 두 면"""
    q = np.radians(a); u = np.array((np.sin(q), -np.cos(q))); v = np.array((np.cos(q), np.sin(q))); P = lambda s, t: tuple(np.array(b, float) + u * L * s + v * w * t); e = 1 - tip; m = f.poly([P(0, -.5), P(e, -.5), P(1, -.06), P(e - .05, .5), P(0, .5)]); f.put(m, R[2])
    f.put(m & f.poly([P(0, -.5), P(e, -.5), P(e - .06, -.14), P(0, -.14)]), R[3]); f.put(m & f.poly([P(0, .20), P(e - .10, .20), P(e - .05, .5), P(0, .5)]), R[1]); f.put(m & f.poly([P(e, -.5), P(1, -.06), P(e - .06, -.14)]), R[4]); f.put(m & f.poly([P(e - .06, -.14), P(1, -.06), P(e - .10, .20)]), R[3]); f.put(m & f.poly([P(e - .10, .20), P(1, -.06), P(e - .05, .5)]), R[2])
    for s0, t0, s1, t1, c in ((0, -.14, e - .06, -.14, R[4]), (e - .06, -.14, 1, -.06, R[5]), (.12, -.34, .55, -.34, R[5]), (.2, .02, .42, .02, R[3]), (.5, .06, .62, .06, R[4])): f.put(m & f.line(P(s0, t0), P(s1, t1), 1.3, 1.1)[0], c)
    return m
def crystals(R=RUBY, w=170, h=180, n=14, seed=5, ground=('#1a0d10', '#33191a', '#5a2c26')):
    """땅을 뚫고 솟는 붉은 수정 기둥들: 솟구쳐 빛나다가 산산이 깨짐"""
    g = np.random.default_rng(seed); up = [.22, .78, 1.10, 1.0, 1, 1, 1, 1]; K = [(0, 2, 138, 34)] + [(s * (13 + 15 * k + g.uniform(-3, 3)), s * (12 + 13 * k + g.uniform(-3, 3)), 112 - 27 * k + g.uniform(-8, 8), 27 - 5 * k) for k in range(3) for s in (-1, 1)]; cx, cy = w / 2, h - 18; fr = []; SH = [(g.uniform(-1, 1), g.uniform(.1, 1), g.uniform(5, 13), g.uniform(0, 360), g.uniform(-60, 60)) for _ in range(34)]
    for i in range(n):
        f = Cv(w, h); u = up[i] if i < 8 else 0; o = min(1, .4 + i * .3); f.put(dsc(f, cx, cy, w * .40 * o, 9), ground[0]); f.put(dsc(f, cx, cy - 1, w * .34 * o, 6), R[1] if i < 9 else ground[1])
        if u:
            for x, a, L, wd in sorted(K, key=lambda q: -abs(q[0])): gem(f, (cx + x, cy + 4 - abs(x) * .10), a, L * u, wd, R if i != 7 else [R[3], R[3], R[4], R[5], R[5], '#ffffff'])
        else:
            t = (i - 7) / (n - 7)
            for vx, hh, r, a0, sp in SH:
                x = cx + vx * w * (.12 + .42 * t ** .6); y = cy - hh * 118 - 26 * t + 120 * t * t * (.6 + .5 * hh); L = r * (1.7 - 1.1 * t)
                if y < cy + 6: gem(f, (x, y), a0 + sp * t * 3, L * 1.5, L * .72, R, .45)
        for k in range(13): a = np.pi * k / 12; x, y = cx + w * .40 * o * np.cos(a), cy + 1 + 7 * np.sin(a); r = 4.4 + 2.4 * np.sin(k * 2.4 + 1); q = (np.abs(f.x - x) * .8 + np.abs(f.y - y)) < r; f.put(q, ground[1]); f.put(q & (f.y < y - .4), ground[2])
        f.cut(f.y > cy + 13); fr.append(f.ink('#1c0509'))
    return fr
def shards(R=RUBY, r=26, n=8):
    """떨어지는 수정 조각(구르며 남)"""
    fr = []
    for i in range(n): f = Cv(r * 2 + 6, r * 2 + 6); q = np.radians(45 * i); c = r + 3; gem(f, (c - np.sin(q) * r * .9, c + np.cos(q) * r * .9), 45 * i, r * 1.8, r * .78, R, .42); fr.append(f.ink('#1c0509'))
    return fr
def pulse(R, s=220, n=9):
    """심장이 뛸 때 번지는 빛 고리(가운데는 밝게 터졌다 사그라듦)"""
    fr = []; N = noise(s, s, 6)
    for i in range(n):
        f = Cv(s, s); t = (i + .6) / n; r = np.hypot(f.x - s / 2, f.y - s / 2); a = np.arctan2(f.y - s / 2, f.x - s / 2); w_ = 2.2 * np.sin(a * 9 + 1) + 1.6 * np.sin(a * 5); R_ = 18 + (s / 2 - 26) * t ** .7 + w_; T = 11 * (1 - t) + 1.4
        for lo, hi, c in ((-1.5, 1, R[1]), (-.9, .75, R[2]), (-.4, .5, R[3]), (-.1, .3, R[5])): f.put((r > R_ + T * lo) & (r < R_ + T * hi) & (N > t * 1.0 - .38), c)
        for k in range(18): q = 2 * np.pi * (k + .3 * (k % 3)) / 18; d0, d1 = R_.mean() * .55 + 6, R_.mean() * (.80 + .16 * (k % 2)); f.put(f.line((s / 2 + d0 * np.cos(q), s / 2 + d0 * np.sin(q)), (s / 2 + d1 * np.cos(q), s / 2 + d1 * np.sin(q)), .8, 2.2 * (1 - t) + .5)[0] & (N > t * .9 - .2), R[4])
        fr.append(f)
    return fr
HOT = ['#5a1210', '#d8361c', '#ff8a3a', '#ffd890', '#ffffff']
SETS = {
    'treefall': lambda: (dict(tree=tree([-2, 2, -3, 4, 12, 26, 46, 68, 86, 90]), leaves=leaves(), dust=puff(['#a08a66', '#c9b58a', '#efe2ba'], ink='#7a6446')), dict(tree=60, leaves=62, dust=60)),
    'flood': lambda: (dict(wave=wave(), splash=splash(('#12302e', '#1f4f48', '#357a66', '#64a987', '#b4dcb4', '#f4fbe6'))), dict(wave=80, splash=58)),
    'maw': lambda: (dict(gulp=gulp()), dict(gulp=90)),
    'lakebreak': lambda: (dict(crack=crack(), slab=slabs(), splash=splash(WATER)), dict(crack=60, slab=66, splash=58)),
    'thunder': lambda: (dict(tomb=tomb(), bolt=bolt(VT, 96, 260, 6) + bolt(VT, 96, 260, 6, 5)[1:], hit=burst(VT, 120, 6, 14), ring=shock(VT, 200, 92, 0, crack=VT[1])), dict(tomb=70, bolt=46, hit=42, ring=50)),
    'sandstorm': lambda: (dict(twister=twister(), sand=puff(SAND[1:4], ink=SAND[0], rise=46, w=130, h=84)), dict(twister=60, sand=58)),
    'volcano': lambda: (dict(flow=flow(LAVA), fount=fount(LAVA, 150, 170, 12, dens=54), meteor=meteor(LAVA, w=128, h=62, r=18), boom=boom(LAVA, 170, 170, 10, seed=11), ring=shock(LAVA, 250, 112, 0, crack=LAVA[2]), smoke=puff(['#2a2024', '#4a3e3e', '#74645e'], ink='#160f12', rise=50)), dict(flow=110, fount=62, meteor=60, boom=50, ring=52, smoke=62)),
    'grasp': lambda: (dict(hand=grasp(['#121a12', '#26331e', '#435229', '#6d7c3c', '#a3ad5e']), splash=splash(('#12261a', '#24482a', '#3f7a3a', '#74b04c', '#c4e47a', '#f4fbd6')), hit=burst(['#143418', '#2f8a2a', '#7ee03c', '#d8ff8a', '#fbffe6'], 120, 6, 14)), dict(hand=70, splash=58, hit=42)),
    'graves': lambda: (dict(hand=grasp(['#2c2622', '#6c5d50', '#a89880', '#d8ccb0', '#f6f0dc'], style='bone', pool=('#1a1512', '#3a2e26', '#5e4c3c')), dust=puff(['#2c2422', '#4a3e38', '#74645a'], ink='#14100e', rise=40), hit=burst(['#2b3a80', '#6478d0', '#a8baf6', '#eaf0ff', '#ffffff'], 120, 6, 14)), dict(hand=70, dust=58, hit=42)),
    'pillars': lambda: (dict(col=column(('#241b33', '#3f3254', '#62517c', '#8d7aa8', '#c0aed4'), ('#6a22c0', '#c86cff', '#fae8ff')), dust=puff(['#3a2f4c', '#6a5a80', '#a595b8'], ink='#1a1226', rise=46), hit=burst(['#371160', '#8a2be0', '#d27bff', '#f8e2ff', '#ffffff'], 120, 6, 14), ring=shock(['#371160', '#8a2be0', '#d27bff', '#f8e2ff'], 220, 100, 0, crack='#d27bff')), dict(col=62, dust=58, hit=42, ring=50)),
    'cart': lambda: (dict(cart=minecart(['#123a5a', '#1d5f95', '#2e83c4', '#5cbbe4', '#e6ffff']), rail=rail(), boom=boom(['#1d5f95', '#2e83c4', '#5cbbe4', '#9beaf8', '#ffffff'], 140, 130, 9, smoke=('#2a1a14', '#5a3a28', '#8a5e3c')), shard=leaves(170, 120, 9, ['#123a5a', '#1d5f95', '#2e83c4', '#5cbbe4', '#e6ffff'], 5, 30), dust=puff(['#5a3a28', '#8a5e3c', '#c79a68'], ink='#2a1a14', rise=46), hit=burst(['#6a4a1c', '#e8922a', '#ffd25a', '#fff2b8', '#ffffff'], 120, 6, 14)), dict(cart=45, rail=100, boom=48, shard=46, dust=58, hit=42)),
    'heartbeat': lambda: (dict(pulse=pulse(RUBY), vein=fissure(LAVA, 300, 64, 10), crystal=crystals(), boom=boom(['#7c0c1e', '#c81e2c', '#ff7a5a', '#ffd0b0', '#ffffff'], 150, 150, 9, smoke=('#1a0d10', '#33191a', '#5a2c26')), ring=shock(['#7c0c1e', '#d8361c', '#ff8a5a', '#ffe0c0'], 230, 104, 0, crack='#ff8022'), hit=burst(['#7c0c1e', '#d8361c', '#ff8a5a', '#ffe0c0', '#ffffff'], 120, 6, 14)), dict(pulse=58, vein=54, crystal=66, boom=46, ring=52, hit=42)),
    'rend': lambda: (dict(pulse=pulse(['#7c0c1e', '#d8361c', '#ff8a5a', '#ffd0a0', '#fff2e0', '#ffffff']), cleft=flash(HOT, 460, 110, 9, -13), shard=shards(), crystal=crystals(), vein=fissure(HOT, 300, 64, 10, seed=9), boom=boom(HOT, 160, 160, 9, smoke=('#1a0d10', '#33191a', '#5a2c26')), hit=burst(HOT, 124, 6, 16)), dict(pulse=58, cleft=52, shard=54, crystal=62, vein=54, boom=46, hit=42)),
}
if __name__ == '__main__':
    for k in sys.argv[1:] or SETS:
        im = save('ter_' + k, *SETS[k]()).convert('RGBA'); b = Image.new('RGBA', im.size, (120, 150, 112, 255)); b.paste(im, (0, 0), im); b.convert('RGB').save(f'/tmp/bs/ter_{k}.png')
