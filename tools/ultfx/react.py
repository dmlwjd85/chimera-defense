"""이어치기 자연 반응 이펙트 도트 → public/assets/fx/ult/react.webp + src/scenes/reactFxMeta.js
쓰는 법: python3 tools/ultfx/react.py [한눈에 볼 그림.jpg]   (연출은 src/scenes/relayStage.js, 규칙은 src/logic/relay.js)
 속성 여덟의 물보라(e_*): 자국을 남기거나 만날 때 적에게서 솟음 · 갈래 여섯의 큰 그림(x_*): 색이 곧 뜻(폭발 주황 · 번짐 자홍 · 멈춤 노랑 · 깨짐 얼음 · 되살림 초록 · 휩쓸림 하늘) · 갈래 표(i_*)"""
import os, sys, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
from kit import *
from make import pack as _pack, SETS, GOLD, FIRE, LEAF, EARTH, MOON, SKY, SEA
kit.rg = np.random.default_rng(41)
pi, sin, cos, hyp = np.pi, np.sin, np.cos, np.hypot
PINK = ('#5a123c', '#b0246e', '#f04a94', '#ffa0c4', '#fff0f6'); ICE = ('#1a3c66', '#3a86c4', '#7cd0f4', '#cdf4ff', '#ffffff'); VIO = ('#2a1250', '#5c2aa8', '#a052ee', '#e2a8ff', '#ffffff'); BOLT = ('#6a4a08', '#d89a18', '#ffd83a', '#fff39a', '#ffffff')
def drop(f, x, y, s, R):
    if s < .9: return
    d = hyp(f.x - x, (f.y - y) * .92); f.put(d < s, R[1]); f.put(d < s * .7, R[2]); f.put(hyp(f.x - x + s * .25, f.y - y + s * .3) < s * .34, R[4])
def star4(f, x, y, s, c0, c1):
    a, b = np.abs(f.x - x), np.abs(f.y - y); f.put((a ** .6 + b ** .6) < (s + 1.6) ** .6, c0); f.put((a ** .6 + b ** .6) < s ** .6, c1)
def water(n=9, w=168, h=150):
    """물: 왕관처럼 튀어 오르는 굵은 물보라"""
    g = np.random.default_rng(5); J = [(k * 2 * pi / 9 + g.uniform(-.14, .14), g.uniform(.7, 1.12), g.uniform(.85, 1.2)) for k in range(9)]; fr = []; cx, cy = w / 2, h - 28
    for i in range(n):
        f = Cv(w, h); t = (i + .7) / n; up = sin(pi * min(1, t * 1.12)) ** .8; R = 14 + 46 * (1 - (1 - t) ** 2); r = hyp(f.x - cx, (f.y - cy) / .34); T = 9 * (1 - t) + 1.5
        for lo, hi, c in ((-1, 1, SEA[1]), (-.6, .7, SEA[2]), (-.2, .4, SEA[4])): f.put((r > R + T * lo) & (r < R + T * hi), c)
        def jet(bx, by, a, L, k_):
            H_ = 88 * L * up
            if H_ < 5: return
            P = [(bx + cos(a) * (30 * q ** 1.7) * (.6 + t), by - H_ * sin(q * pi * .62) / sin(pi * .62) if q > .8 else by - H_ * q / .8) for q in np.linspace(0, 1, 9)]
            for c, k in ((SEA[1], 1), (SEA[2], .7), (SEA[4], .26)):
                for z, (p, q) in enumerate(zip(P, P[1:])): wd = (19 - 11 * z / 8) * (1 - t * .55) * k * k_; f.put(f.line((p[0] - (0 if k > .5 else 2), p[1]), (q[0] - (0 if k > .5 else 2), q[1]), wd, wd * .94)[0], c)
            drop(f, P[-1][0], P[-1][1], 7.4 * L * (1 - t * .3), SEA)
        for a, L, k_ in sorted(J, key=lambda q: sin(q[0])):
            if sin(a) > 0 and t < .7 and a == max(J, key=lambda q: sin(q[0]))[0]: jet(cx, cy, pi / 2, 1.25, 1.5)
            bx, by = cx + R * .74 * cos(a), cy + R * .74 * sin(a) * .34; jet(bx, by, a, L, k_); H_ = 88 * L * up; drop(f, bx + cos(a) * (22 + 44 * t), by - H_ * 1.16 - 6 + 46 * t * t, 4.8 * L * (1 - t * .45), SEA)
        fr.append(f.ink(SEA[0]))
    return fr
def wind(n=9, w=166, h=130):
    """바람: 몸을 감아 도는 세 겹 회오리"""
    fr = []; cx, cy = w / 2, h / 2 + 4
    for i in range(n):
        f = Cv(w, h); t = (i + .6) / n; lf = 1 if t < .55 else 1 - (t - .55) / .45
        for k, (R, y0, th, ph) in enumerate(((66, 26, 11, 0), (54, 0, 12, 2.1), (40, -26, 10, 4.2))):
            R2 = R * (.45 + .6 * min(1, t * 1.8)); X, Y = f.x - cx, (f.y - cy - y0 * (.5 + .6 * t)) / .36; r = hyp(X, Y); a = np.arctan2(Y, X); u = ((a - ph - t * 9) / (2 * pi)) % 1; on = u < .72; wd = th * lf * np.sin(pi * np.clip(u / .72, 0, 1)) ** .7
            for q, c in ((1, SKY[1]), (.66, SKY[2]), (.3, SKY[4])): f.put(on & (np.abs(r - R2) < wd * q * 1.25), c)
        for k in range(9): b = k * .7 + t * 8; q = 48 + 26 * t + (k % 3) * 8; x, y = cx + q * cos(b), cy + q * .5 * sin(b) - 20 * t; s = 3.6 * lf; f.put((np.abs(f.x - x) + np.abs(f.y - y)) < s, SKY[3])
        fr.append(f.ink(SKY[0]))
    return fr
def light(n=9, s=168):
    """빛: 가운데서 뻗는 긴 빛살과 도는 별"""
    fr = []; c = s / 2
    for i in range(n):
        f = Cv(s, s); t = (i + .5) / n; op = min(1, t * 3.4) * (1 if t < .5 else max(0, 1 - (t - .5) * 2)); a = np.arctan2(f.y - c, f.x - c); r = hyp(f.x - c, f.y - c)
        for k in range(12):
            b = k * pi / 6 + .5 * t; L = (82 if k % 3 == 0 else 62 if k % 2 else 50) * (.5 + .6 * min(1, t * 2)); d = np.abs((a - b + pi) % (2 * pi) - pi); wd = (L - r) / L * (.25 if k % 3 == 0 else .17) * op
            f.put((d < wd) & (r < L), GOLD[1]); f.put((d < wd * .66) & (r < L - 5), GOLD[2]); f.put((d < wd * .32) & (r < L - 12), GOLD[4])
        for q, col in ((25, GOLD[1]), (21, GOLD[2]), (16, GOLD[3]), (10, GOLD[4])): f.put(r < q * op, col)
        for k in range(5): b = k * 2 * pi / 5 - t * 2.4; q = 34 + 44 * t; star4(f, c + q * cos(b), c + q * sin(b), 7 * op, GOLD[2], GOLD[4])
        fr.append(f.ink(GOLD[0]))
    return fr
def moonfx(n=9, s=156):
    """달: 큰 초승달이 떠올라 은빛 가루를 뿌림"""
    g = np.random.default_rng(9); S = [(g.uniform(0, 2 * pi), g.uniform(.4, 1.1), g.uniform(3, 6.5)) for _ in range(14)]; fr = []; c = s / 2
    for i in range(n):
        f = Cv(s, s); t = (i + .6) / n; op = min(1, t * 3.2) * (1 if t < .6 else max(0, 1 - (t - .6) / .4)); q = -.5 + 1.1 * t; X, Y = f.x - c, f.y - c + 6 * t; X, Y = X * cos(q) + Y * sin(q), -X * sin(q) + Y * cos(q); R = 50 * (.5 + .5 * min(1, t * 3)); d0, d1 = hyp(X, Y), hyp(X - R * .42, Y + R * .1)
        for g_, col in ((3, MOON[1]), (0, MOON[2]), (-3.4, MOON[3]), (-8, MOON[4])): f.put((d0 < (R + g_) * op ** .3) & (d1 > (R * .86 - g_ * 1.5)) & (op > .12), col)
        for a, L, z in S: q2 = R * (.5 + 1.0 * t * L) + 16 * L; star4(f, c + q2 * cos(a), c + q2 * sin(a) - 10 * t, z * op * (.55 + .45 * sin(t * 12 + a * 3)), MOON[1], MOON[4])
        fr.append(f.ink(MOON[0]))
    return fr
def thunder(n=8, w=150, h=214):
    """번개: 굵은 벼락 한 줄과 곁가지, 바닥에 튀는 불꽃"""
    g = np.random.default_rng(12); fr = []; cx, by = w / 2, h - 24
    for i in range(n):
        f = Cv(w, h); lf = (1, 1, .85, 1, .7, .45, .26, .12)[i]; P = [(cx + g.uniform(-16, 16) * (1 - k / 11), k * by / 9) for k in range(10)]; P[-1] = (cx, by); br = [(P[2], (P[2][0] + 34, P[2][1] + 40)), (P[4], (P[4][0] - 38, P[4][1] + 44)), (P[6], (P[6][0] + 30, P[6][1] + 26))]
        for c, wd in ((BOLT[1], 17), (BOLT[2], 11), (BOLT[4], 5)):
            for p, q in zip(P, P[1:]): f.put(f.line(p, q, wd * lf, wd * lf)[0], c)
            for p, q in br: f.put(f.line(p, q, wd * lf * .55, .8)[0], c)
        r = hyp(f.x - cx, (f.y - by) / .34); R = 16 + 9 * i; T = 7 * lf + .8
        for lo, hi, c in ((-1, 1, BOLT[1]), (-.6, .7, BOLT[2]), (-.2, .4, BOLT[4])): f.put((r > R + T * lo) & (r < R + T * hi), c)
        for k in range(8): a = pi * (k + .5) / 8 + g.uniform(-.1, .1); L = (24 + 34 * i / n) * g.uniform(.7, 1.1); f.put(f.line((cx + 9 * cos(a), by - 5 * sin(a)), (cx + L * cos(a), by - L * .8 * sin(a)), 5 * lf, .7)[0], BOLT[3])
        fr.append(f.ink(BOLT[0]))
    return fr
def shatter(n=10, s=190):
    """깨짐: 얼음 껍질에 금이 가고 조각이 사방으로 튐"""
    g = np.random.default_rng(3); C = [(k * 2 * pi / 15 + g.uniform(-.16, .16), g.uniform(.6, 1.15), g.uniform(17, 33), g.uniform(-3, 3), g.uniform(.55, .95)) for k in range(15)]; fr = []; c = s / 2
    for i in range(n):
        f = Cv(s, s); t = i / (n - 1); r = hyp(f.x - c, f.y - c); a = np.arctan2(f.y - c, f.x - c)
        if i < 2:
            hexa = r * np.cos(((a + pi / 6) % (pi / 3)) - pi / 6); R = 50 - 3 * i; f.put(hexa < R, ICE[1]); f.put(hexa < R - 5, ICE[2]); f.put((hexa < R - 5) & (f.x + f.y < 2 * c - 14), ICE[3])
            for k in range(7):
                p = (c, c)
                for z in range(3): b = k * 2 * pi / 7 + .4 * sin(z * 2.3 + k); q = (p[0] + 18 * cos(b), p[1] + 18 * sin(b)); f.put(f.line(p, q, 4.6 - z, 3.4 - z)[0], ICE[0]); f.put(f.line(p, q, 2 - z * .4, 1.4)[0], ICE[4]); p = q
        else:
            u = (i - 1) / (n - 2); e = 1 - (1 - u) ** 2.2
            if i < 5: R = 30 + 50 * e; T = 9 * (1 - u); f.put(np.abs(r - R) < T, ICE[2]); f.put(np.abs(r - R) < T * .4, ICE[4])
            for b, L, z, sp, asp in C:
                q = (18 + 70 * e) * L; x, y = c + q * cos(b), c + q * sin(b) + 26 * u * u; k = z * (1 - u * .78); an = b + sp * u * 1.6
                if k < 2: continue
                P = [(x + k * cos(an), y + k * sin(an)), (x + k * .62 * cos(an + 2.2), y + k * .62 * sin(an + 2.2)), (x + k * asp * cos(an - 2.0), y + k * asp * sin(an - 2.0))]; m = f.poly(P); f.put(m, ICE[2]); f.put(m & ((f.x - x) * cos(an + 1.6) + (f.y - y) * sin(an + 1.6) > 0), ICE[3]); f.put(m & (hyp(f.x - P[0][0], f.y - P[0][1]) < k * .5), ICE[4])
        fr.append(f.ink(ICE[0]))
    return fr
def dizzy(n=10, w=136, h=64):
    """멈춤: 머리 위를 빙글빙글 도는 별 고리(되풀이)"""
    fr = []; cx, cy = w / 2, h / 2
    for i in range(n):
        f = Cv(w, h); p = i / n; X, Y = f.x - cx, (f.y - cy) / .32; r = hyp(X, Y); a = np.arctan2(Y, X); f.put((np.abs(r - 50) < 2.6) & (((a - p * 2 * pi / 5) * 10 / pi) % 2 < 1.3), GOLD[2])
        for k in sorted(range(5), key=lambda k: sin(k * 2 * pi / 5 + p * 2 * pi / 5)):
            b = k * 2 * pi / 5 + p * 2 * pi / 5; x, y = cx + 50 * cos(b), cy + 50 * .32 * sin(b); s = 10 + 3 * sin(b); an = np.arctan2(f.y - y, f.x - x) + pi / 2 + p; d = hyp(f.x - x, f.y - y); z = s * (.52 + .48 * np.abs(np.cos(an * 2.5)) ** 2.4); f.put(d < z + 1.8, GOLD[1]); f.put(d < z, GOLD[3]); f.put(d < z * .5, GOLD[4])
        fr.append(f.ink())
    return fr
def lockup(n=9, s=170):
    """멈춤이 걸리는 순간: 노란 고리 셋이 조여 들며 철컥"""
    fr = []; c = s / 2
    for i in range(n):
        f = Cv(s, s); t = (i + .5) / n; r = hyp(f.x - c, f.y - c); a = np.arctan2(f.y - c, f.x - c)
        for k in range(3):
            u = t * 1.5 - k * .16
            if u <= 0 or u >= 1.12: continue
            R = 78 - 44 * min(1, u) ** .6; T = 6 * (1 - max(0, u - .6) * 1.9); saw = 4 * np.abs(((a + (1 if k % 2 else -1) * u * 2.2) * 6 / pi) % 2 - 1); on = np.abs(r - R - saw)
            for q, col in ((1, BOLT[1]), (.66, BOLT[2]), (.26, BOLT[4])): f.put(on < T * q, col)
        if t > .45: z = 1 - (t - .45) / .55; [star4(f, c + (36 + 60 * (1 - z)) * cos(k * pi / 4 + .2), c + (36 + 60 * (1 - z)) * sin(k * pi / 4 + .2), 8 * z, BOLT[1], BOLT[4]) for k in range(8)]
        fr.append(f.ink(BOLT[0]))
    return fr
def web(n=9, w=250, h=120):
    """번짐: 바닥을 기어 퍼지는 자홍 갈래 불길"""
    g = np.random.default_rng(21); A = [(k * 2 * pi / 13 + g.uniform(-.14, .14), g.uniform(.72, 1.08), g.uniform(0, 6)) for k in range(13)]; fr = []; cx, cy = w / 2, h * .62
    for i in range(n):
        f = Cv(w, h); t = (i + .7) / n; e = 1 - (1 - t) ** 2.2; lf = 1 if t < .55 else 1 - (t - .55) / .45
        for a, L, ph in sorted(A, key=lambda q: sin(q[0])):
            P = [(cx, cy)]
            for z in range(1, 6): q = 112 * L * e * z / 5; b = a + .16 * sin(z * 2.4 + ph); P.append((cx + q * cos(b), cy + q * sin(b) * .36))
            for c, k in ((PINK[1], 1), (PINK[2], .66), (PINK[4], .28)):
                for z, (p, q) in enumerate(zip(P, P[1:])): f.put(f.line(p, q, 10 * lf * k * (1 - z * .12), 10 * lf * k * (.88 - z * .12))[0], c)
            x, y = P[-1]; H_ = 30 * lf * (.7 + .3 * sin(i * 2 + ph)); v = (y + 3 - f.y) / (H_ + .01); wd = 10 * lf * (1 - cl(v)) ** .8; X = f.x - x - 3 * np.sin(v * 5 + i + ph); m = (v > 0) & (v < 1)
            for c, k in ((PINK[1], 1), (PINK[2], .66), (PINK[4], .3)): f.put(m & (np.abs(X) < wd * k), c)
        fr.append(f.ink(PINK[0]))
    return fr
def sweep(n=9, w=230, h=170):
    """휩쓸림: 오른쪽으로 밀어붙이는 겹친 바람 초승달과 흩날리는 줄기"""
    g = np.random.default_rng(8); L = [(g.uniform(.06, .94), g.uniform(0, .5), g.uniform(26, 62), g.uniform(2.6, 5)) for _ in range(16)]; fr = []; cy = h / 2
    for i in range(n):
        f = Cv(w, h); t = (i + .6) / n; lf = 1 if t < .6 else 1 - (t - .6) / .4
        for y, d0, ln, th in L:
            u = (t - d0 * .5) * 1.5
            if 0 < u < 1.2: x1 = 10 + (w - 20) * min(1, u); f.put(f.line((x1 - ln * (1 - u * .4), y * h), (x1, y * h), .8, th * lf)[0], SKY[2])
        for k in range(3):
            u = t * 1.35 - k * .15
            if u <= 0: continue
            v = (f.y - cy) / (h * (.30 + .17 * min(1, u))); ed = 26 + (w - 62) * min(1, u) ** .8 - 40 * v * v - k * 14; T = (22 - 5 * k) * np.sqrt(np.maximum(0, 1 - v * v)) * lf; d = ed - f.x
            for lo, hi, c in ((0, 1, SKY[1]), (0, .68, SKY[2]), (0, .36, SKY[3]), (0, .15, SKY[4])): f.put((np.abs(v) < 1) & (d > 0) & (d < T * hi) & (T > .8), c)
        fr.append(f.ink(SKY[0]))
    return fr
def hum(n=9, s=170):
    """공명: 겹겹이 울려 퍼지는 금빛 물결"""
    fr = []; c = s / 2
    for i in range(n):
        f = Cv(s, s); r = hyp(f.x - c, f.y - c); a = np.arctan2(f.y - c, f.x - c)
        for k in range(3):
            t = (i - k * 1.7 + 1) / (n - 2)
            if t <= 0 or t >= 1: continue
            R = 8 + 72 * t + 2.4 * np.sin(a * 8 + k * 2 + i); T = 6 * (1 - t) + 1.2
            for q, col in ((1, GOLD[1]), (.64, GOLD[2]), (.26, GOLD[4])): f.put(np.abs(r - R) < T * q, col)
        fr.append(f.ink(GOLD[0]))
    return fr
# ---- 갈래 표(26×26 점): 색과 모양이 곧 뜻 ----
def icon(k):
    f = Cv(30, 30); c = 15; r = hyp(f.x - c, f.y - c); a = np.arctan2(f.y - c, f.x - c)
    if k == 'burst':
        for q, col in ((1, FIRE[1]), (.76, FIRE[2]), (.5, FIRE[3]), (.27, FIRE[4])): f.put(r < 13.5 * q * (.62 + .38 * np.abs(np.cos(a * 4)) ** 1.6), col)
    if k == 'spread':
        for x, y, s in ((8, 21, 1), (22, 21, 1), (15, 9, 1)):
            for q, col in ((1, PINK[1]), (.7, PINK[2]), (.34, PINK[4])): f.put(hyp(f.x - x, f.y - y) < 5.4 * q, col)
        for p, q in (((15, 9), (8, 21)), ((15, 9), (22, 21)), ((8, 21), (22, 21))): f.put(f.line(p, q, 2.6, 2.6)[0] & (f.a[..., 3] == 0), PINK[2])
    if k == 'stun':
        for q, col in ((13, BOLT[1]), (11, BOLT[2]), (6.8, '#3a2458')): f.put((r < q) if q > 7 else (r < 0), col)
        th = (a + pi) / (2 * pi); sp = np.abs(((r - th * 5.2) % 5.2) - 2.6) < 1.25; f.put(sp & (r < 10), BOLT[0]); f.put((r < 11) & ~sp & (f.x + f.y < 26), BOLT[3])
    if k == 'break':
        sh = f.poly([(4, 5), (15, 2), (26, 5), (25, 16), (15, 28), (5, 16)]); f.put(sh, ICE[1]); f.put(sh & (f.x < 15), ICE[2]); f.put(f.poly([(7, 7), (14, 5), (14, 11), (8, 14)]), ICE[3])
        for p, q in (((16, 1), (12, 10)), ((12, 10), (18, 15)), ((18, 15), (13, 28))): f.cut(f.line(p, q, 3.4, 3.4)[0])
    if k == 'heal':
        X, Y = (f.x - 15) / 10.5, -(f.y - 14.5) / 10.5; h_ = ((X ** 2 + Y ** 2 - 1) ** 3 - X ** 2 * Y ** 3) < 0; f.put(h_, LEAF[1]); X, Y = X * 1.22, Y * 1.22; h2 = ((X ** 2 + Y ** 2 - 1) ** 3 - X ** 2 * Y ** 3) < 0; f.put(h2, LEAF[2]); f.put(((np.abs(f.x - 15) < 2) & (np.abs(f.y - 14) < 5.4)) | ((np.abs(f.y - 14) < 2) & (np.abs(f.x - 15) < 5.4)), LEAF[4])
    if k == 'push':
        for y, x1, col in ((9, 24, SKY[2]), (15.5, 27, SKY[3]), (22, 22, SKY[2])):
            f.put(f.line((4, y), (x1 - 4, y), 3.6, 3.6)[0], SKY[1]); f.put(f.line((4, y - .4), (x1 - 4, y - .4), 1.8, 1.8)[0], col); f.put(f.poly([(x1 - 6, y - 5), (x1 + 1, y), (x1 - 6, y + 5)]), col)
    if k == 'same':
        for R, col in ((13, GOLD[1]), (11.4, GOLD[2]), (8.6, '#3a2458'), (6.4, GOLD[2]), (3.4, GOLD[4])): f.put(r < R, col) if R != 8.6 else f.cut(r < R)
    return [f.ink()]
FAMS = ('burst', 'spread', 'stun', 'break', 'heal', 'push', 'same')
MY = {'e_fire': (pillar(FIRE, w=128, h=158, n=10, style='flame', seed=4, count=5), 58, 0, .5, .91), 'e_water': (water(), 58, 0, .5, .81), 'e_wind': (wind(), 55, 0, .5, .53), 'e_earth': (pillar(EARTH, w=140, h=134, n=9, style='spike', seed=6, count=5), 62, 0, .5, .9),
      'e_thunder': (thunder(), 52, 0, .5, .89), 'e_moon': (moonfx(), 60, 0, .5, .5), 'e_light': (light(), 58, 0, .5, .5), 'e_grass': (pillar(LEAF, w=140, h=140, n=10, style='claw', seed=9, count=5), 60, 0, .5, .9),
      'x_burst': (boom(FIRE, w=236, h=236, n=12, seed=6), 52, 0, .5, .58), 'x_spread': (web(), 58, 0, .5, .62), 'x_stun': (lockup(), 55, 0, .5, .5), 'x_dizzy': (dizzy(), 70, 1, .5, .5), 'x_break': (shatter(), 52, 0, .5, .5), 'x_push': (sweep(), 55, 0, .5, .5), 'x_same': (hum(), 60, 0, .5, .5),
      **{'i_' + k: (icon(k), 100, 1, .5, .5) for k in FAMS}}
if __name__ == '__main__':
    SETS.update(MY); im, M = _pack(list(MY)); p = os.path.join(ROOT, 'public', 'assets', 'fx', 'ult', 'react.webp'); im.save(p, lossless=True, quality=100, method=6); print(im.size, os.path.getsize(p) // 1024, 'kB')
    open(os.path.join(ROOT, 'src', 'scenes', 'reactFxMeta.js'), 'w').write('// tools/ultfx/react.py가 씀(손으로 고치지 않음): 이어치기 자연 반응 이펙트(public/assets/fx/ult/react.webp)의 칸. 뜻은 ultFxMeta.js와 같음\nexport const REACT_FX = ' + json.dumps({'react': M}, separators=(',', ':')) + ';\n')
    if len(sys.argv) > 1:
        o = Image.new('RGBA', (2100, 3600), (92, 120, 84, 255)); X = Y = 0
        for n_, m in M.items():
            X = 0; hh = max(q[3] for q in m['at'])
            for x, y, w, h, *_ in m['at']:
                f = im.crop((x, y, x + w, y + h))
                if X + w > 2100: break
                o.alpha_composite(f, (X, Y + 3)); X += w + 6
            Y += hh + 8
        o.convert('RGB').crop((0, 0, 2100, Y)).save(sys.argv[1], quality=92)
