"""원거리 공격의 투사체 그림(캐릭터와 같은 촘촘한 도트): 매끈한 그림을 그려 칸마다 정해진 색으로 옮기고 두 칸 외곽선을 두름.
쓰는 법: python3 tools/alive/proj.py → public/assets/fx/shots.png(가로 6장 × 종류마다 한 줄) + src/scenes/shotRows.js. 모두 오른쪽으로 날아가는 그림"""
import json, math, os, sys; import numpy as np, cairocffi as C, cv2
from PIL import Image
R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); W, H, N, S = 96, 64, 6, 8; INK = (0x29, 0x1a, 0x1f); TAU = 2 * math.pi; sin, cos = math.sin, math.cos
hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))
def cell(draw, pal, k):
    sf = C.ImageSurface(C.FORMAT_ARGB32, W * S, H * S); c = C.Context(sf); c.scale(S, S); c.translate(W / 2, H / 2); draw(c, k / N); a = np.frombuffer(sf.get_data(), np.uint8).reshape(H * S, W * S, 4).astype(np.float32); al = a[..., 3] / 255
    rgb = np.where(al[..., None] > .01, a[..., 2::-1] / np.maximum(al, .01)[..., None], 0); P = np.array([hx(p) for p in pal], np.float32); lab = lambda x: cv2.cvtColor(np.clip(x, 0, 255).astype(np.float32).reshape(1, -1, 3) / 255, cv2.COLOR_RGB2LAB)[0]
    g = lambda x: cv2.resize(x, (W, H), interpolation=cv2.INTER_AREA); av = g(al); col = g(rgb * al[..., None]) / np.maximum(av, .01)[..., None]; d = ((lab(col)[:, None] - lab(P)[None]) ** 2).sum(-1).argmin(1).reshape(H, W); on = av > .5
    n, lb, st, _ = cv2.connectedComponentsWithStats(on.astype(np.uint8), connectivity=8)
    for i in range(1, n):
        if st[i, 4] < 6: on[lb == i] = 0
    ker = np.zeros((5, 5), np.uint8); ker[[0, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 4], [2, 1, 2, 3, 0, 1, 2, 3, 4, 1, 2, 3, 2]] = 1; rim = cv2.dilate(on.astype(np.uint8), ker) > 0; o = np.zeros((H, W, 4), np.uint8); o[rim] = (*INK, 255); o[on, :3] = P[d][on].astype(np.uint8); return o
def fill(c, col, pts=None, close=True):
    if pts is not None:
        c.move_to(*pts[0]); n = len(pts)      # 점들을 지나는 매끈한 곡선
        for i in range(n if close else n - 1):
            p0, p1, p2, p3 = pts[(i - 1) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]; c.curve_to(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, *p2)
    c.set_source_rgb(*[v / 255 for v in hx(col)]); c.fill()
def poly(c, col, pts): c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]; c.close_path(); c.set_source_rgb(*[v / 255 for v in hx(col)]); c.fill()
def oval(c, col, x, y, rx, ry, a=0): c.save(); c.translate(x, y); c.rotate(a); c.scale(rx, ry); c.arc(0, 0, 1, 0, TAU); c.restore(); c.set_source_rgb(*[v / 255 for v in hx(col)]); c.fill()
def line(c, col, w, *pts): c.set_line_cap(C.LINE_CAP_ROUND); c.set_line_join(C.LINE_JOIN_ROUND); c.set_line_width(w); c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]; c.set_source_rgb(*[v / 255 for v in hx(col)]); c.stroke()
# ── 불덩이: 앞은 둥글고 뒤로 혀가 넘실거림. 네 겹(바깥 → 속불)
def flame(P):
    def d(c, t):
        for i, (k, L, col) in enumerate([(1, 1, P[0]), (.8, .82, P[1]), (.58, .62, P[2]), (.34, .4, P[3])]):
            r = 17 * k; x0 = 20 - 3 * i * .4; T = []
            for j, (yy, ln) in enumerate([(-13, 26), (-4, 44), (5, 36), (13, 22)]):
                w = sin(TAU * (t + j * .27)); T += [(x0 - 10 - ln * L * (1 + .16 * w), (yy + 3.4 * w) * (.55 + .45 * k)), (x0 - 8 - ln * .32 * L, (yy + 4.6) * (.6 + .4 * k) * (.9 if j < 3 else 1))]
            fill(c, col, [(x0 + r, 0), (x0 + r * .72, -r * .72), (x0, -r), *T[:-1], (x0, r), (x0 + r * .72, r * .72)])
        for j, (x, y) in enumerate([(-30, -16), (-36, 9), (-24, 20)]):
            q = (t + j * .37) % 1; oval(c, P[1], x - 10 * q, y - 5 * q, 3.4 * (1 - q) + .6, 3 * (1 - q) + .6)
    return d, P
# ── 깃털: 오른쪽이 뾰족한 끝
def feather(dark, mid, lite, tip, quill):
    def d(c, t):
        a = .05 * sin(TAU * t); c.rotate(a); up = [(38, -1), (30, -8), (16, -13), (0, -14), (-16, -11), (-26, -5), (-30, 0)]; dn = [(-28, 4), (-16, 9), (0, 11), (16, 9), (30, 5)]
        fill(c, mid, up + dn); fill(c, dark, [(38, 0), (16, 1), (-10, 2), (-30, 1), *dn]); fill(c, lite, [(34, -3), (22, -9), (6, -11.5), (-8, -10.5), (6, -6), (22, -4)])
        c.save(); [c.move_to(38, -1) if i == 0 else None for i in range(1)]; fill(c, tip, [(40, -1), (30, -8), (22, -10.5), (19, -3), (20, 2), (24, 7), (31, 4)]); c.restore()
        for x, s in ((-4, -1), (-15, -1), (8, 1), (-9, 1)): poly(c, dark if s < 0 else INKS, [(x, .5), (x - 9, s * 13.5), (x - 4.5, s * 14)])      # 갈라진 깃가지
        line(c, quill, 2.6, (-43, 3), (-26, 1.5), (0, 0), (28, -1.5)); line(c, lite, 1.1, (-40, 2.2), (-22, .7), (6, -.6))
    return d, [dark, mid, lite, tip, quill, INKS]
INKS = '291a1f'
def bolt(P):
    def d(c, t):
        s = 1 if int(t * N) % 2 else -1; j = [0, 1.6, -1.2, .8, -1.8, 1][int(t * N) % N]
        A = [(44, 0), (14, -9 * s + j), (17, -2 * s), (-8, -13 * s - j), (-4, -4 * s), (-42, -8 * s), (-12, 5 * s + j), (-15, -1 * s), (8, 9 * s - j), (5, 3 * s)]; poly(c, P[0], A)
        c.save(); c.scale(.8, .62); poly(c, P[1], A); c.restore(); c.save(); c.scale(.62, .3); poly(c, P[2], A); c.restore()
        for x, y in ((24, -16 * s), (-22, 15 * s), (2, 19 * s)): poly(c, P[1], [(x + 8, y), (x, y - 3), (x - 8, y + 1), (x, y + 3)])
    return d, P
def peach(c, t):
    oval(c, 'e8674a', 1, 2, 19, 18); oval(c, 'f58d68', 0, -1, 17.5, 15.5); oval(c, 'ffb98c', -5, -6, 10, 8); oval(c, 'ffe0bd', -8, -9, 4.6, 3.2, -.5); line(c, 'b84436', 2.2, (3, -15), (7, -6), (7, 5), (3, 15)); fill(c, '4f9a3a', [(1, -15), (-8, -25), (-22, -25), (-15, -17), (-5, -13)]); line(c, '9ed35c', 1.6, (-1, -16), (-10, -21), (-18, -23)); line(c, '6a3d22', 3, (2, -15), (4, -22))
def carrot(c, t):
    w = 2 * sin(TAU * t)
    for a, l in ((-.5, 20), (.05, 25), (.55, 19)): fill(c, '3f8f3a', [(-16, 0), (-24, -l * a * .5 - 5), (-18 - l, -l * a + w), (-24, -l * a * .5 + 4)]); line(c, '8fd05a', 1.5, (-18, 0), (-16 - l * .8, -l * a * .8 + w))
    fill(c, 'd9641e', [(42, 1), (18, -8), (-4, -12), (-17, -9), (-19, 1), (-16, 10), (-3, 12), (18, 9)]); fill(c, 'f58a2c', [(40, 0), (18, -7), (-4, -11), (-16, -8), (-17, 1), (-2, 5), (20, 4)]); fill(c, 'ffc067', [(26, -3), (10, -8), (-6, -9), (-12, -6), (2, -4)])
    for x, y0, y1 in ((-6, -10, -4), (6, 1, 8), (16, -7, -2)): line(c, 'b04c14', 1.8, (x, y0), (x + 1, y1))
def moon(c, t):
    oval(c, 'd9a93a', 0, 0, 21, 21); oval(c, 'ffd968', -1, -1, 19.5, 19.5); oval(c, 'fff3b8', -4, -4, 14, 14); oval(c, 'fffbe6', -7, -7, 6, 5)
    for x, y, r in ((7, 6, 4.4), (-4, 11, 3), (10, -7, 2.8)): oval(c, 'e6bb55', x, y, r, r * .9)
    for j in range(4): a = TAU * (t + j) / 4; q = 28 + 2 * sin(TAU * (t + j * .3)); x, y = q * cos(a) * 1.15, q * sin(a) * .86; poly(c, 'fff3b8', [(x + 4, y), (x, y + 1.4), (x - 4, y), (x, y - 1.4)]); poly(c, 'fff3b8', [(x, y + 4), (x + 1.4, y), (x, y - 4), (x - 1.4, y)])
def note(P, two=False):
    def d(c, t):
        c.rotate(.13 * sin(TAU * t)); x = -4 if two else -2
        heads = [(x - 8, 14)] + ([(x + 20, 10)] if two else []); top = [(x + 1, -18), (x + 29, -22)]
        for i, (a, b) in enumerate(heads): oval(c, P[0], a, b, 11, 8.4, -.38); oval(c, P[1], a - 1, b - 1.4, 9, 6.2, -.38); oval(c, P[2], a - 3.4, b - 3.4, 3.8, 2.2, -.38); line(c, P[0], 4.4, (a + 9, b - 2), top[i] if two else (x + 1, -20)); line(c, P[1], 1.8, (a + 8.4, b - 3), (top[i][0] - .6, top[i][1] + 1))
        if two: poly(c, P[0], [(x - 1, -23), (x + 31, -27), (x + 31, -17), (x - 1, -13)]); poly(c, P[1], [(x + 1, -21), (x + 29, -24.6), (x + 29, -21), (x + 1, -17)])
        else: fill(c, P[0], [(x - 1, -23), (x + 8, -14), (x + 22, -9), (x + 20, 3), (x + 14, -5), (x + 2, -9)]); fill(c, P[1], [(x + 1, -18), (x + 9, -11), (x + 19, -7), (x + 14, -7.4), (x + 3, -11)])
    return d, P
def arcs(P):
    def d(c, t):      # 울음소리: 앞으로 커지는 소리결 셋
        c.set_line_cap(C.LINE_CAP_ROUND)
        for j in range(3):
            q = ((t + j) / 3); r = 9 + 25 * q; x = -22 + 30 * q
            for col, w in ((P[0], 7.4 - 2 * q), (P[1], 4.6 - 1.4 * q), (P[2], 1.7)): c.set_line_width(w); c.save(); c.translate(x, 0); c.scale(.62, 1); c.arc(0, 0, r, -.95, .95); c.restore(); c.set_source_rgb(*[v / 255 for v in hx(col)]); c.stroke()
    return d, P
def wave(P):
    def d(c, t):      # 초승달 칼바람
        w = 1.5 * sin(TAU * t); M = lambda a, b, k: [(30 * k + a, 0), (22 * k + a, -14 * k), (6 * k + a, -25 * k), (-14 * k + a, -29 * k - w), (b, -15 * k), (b + 6, 0), (b, 15 * k), (-14 * k + a, 29 * k + w), (6 * k + a, 25 * k), (22 * k + a, 14 * k)]
        fill(c, P[0], M(2, 2, 1)); fill(c, P[1], M(3, 9, .86)); fill(c, P[2], M(6, 17, .66))
        for j, y in enumerate((-13, 1, 14)): q = (t + j * .4) % 1; line(c, P[1], 2.6 * (1 - q) + .5, (-12 - 18 * q, y), (-24 - 20 * q, y * 1.08))
    return d, P
def leaf(c, t):
    c.rotate(.1 * sin(TAU * t)); fill(c, '2f7a34', [(40, 0), (22, -13), (0, -16), (-20, -10), (-32, 1), (-18, 11), (2, 14), (24, 9)]); fill(c, '56b14a', [(38, -1), (22, -11.5), (0, -14), (-19, -8.5), (-29, 0), (0, 1), (24, 1)]); fill(c, 'a4e06a', [(28, -5), (14, -10), (-4, -11), (-14, -7), (4, -5)]); line(c, '1f5228', 2, (-42, 4), (-28, 1), (0, 1), (34, -.5))
    for x in (-14, 0, 14): line(c, '1f5228', 1.4, (x, .6), (x + 9, -8)); line(c, '1f5228', 1.4, (x, 1), (x + 9, 7.6))
def drop(c, t):
    w = 2 * sin(TAU * t); fill(c, '1f6fb8', [(24, 0), (18, -13), (4, -18), (-12, -13), (-40, -2 + w), (-12, 12), (4, 18), (18, 13)]); fill(c, '3fb0ea', [(22, -1), (16, -12), (4, -16), (-10, -11), (-32, -2 + w), (-10, 7), (6, 10), (18, 7)]); fill(c, 'a6ebff', [(14, -7), (4, -12), (-8, -8), (-14, -4), (0, -3)]); oval(c, 'f4feff', 9, -8, 3.6, 2.6, .6)
    for j, (x, y) in enumerate(((-30, -14), (-34, 12))): q = (t + j * .5) % 1; oval(c, '3fb0ea', x - 8 * q, y, 3.6 * (1 - .6 * q), 3.6 * (1 - .6 * q))
def rock(c, t):
    A = [(23, -2), (17, -16), (2, -21), (-15, -16), (-23, -2), (-17, 14), (-1, 20), (16, 15)]; poly(c, '5f5348', A); poly(c, '8f8070', [(23, -2), (17, -16), (2, -21), (-15, -16), (-23, -2), (-8, 3), (10, 1)]); poly(c, 'bdb09a', [(15, -15), (2, -19.5), (-13, -15), (-6, -7), (8, -8)]); poly(c, '463c35', [(16, 15), (23, -2), (10, 1), (6, 18)]); line(c, '463c35', 2, (-8, 3), (-12, 14)); line(c, '463c35', 1.8, (-6, -7), (-8, 3))
def star(c, t):
    a0 = TAU * t / 5; Q = lambda r, k: [((r if i % 2 == 0 else r * k) * cos(a0 + i * TAU / 10), (r if i % 2 == 0 else r * k) * sin(a0 + i * TAU / 10)) for i in range(10)]; poly(c, 'e0932a', Q(26, .5)); poly(c, 'ffd84d', Q(22.5, .5)); poly(c, 'fff6bd', Q(14, .55))
def cheese(c, t):
    poly(c, 'd99a26', [(-24, 8), (26, 2), (26, 16), (-24, 18)]); poly(c, 'ffcf4a', [(-24, 8), (26, 2), (14, -18), (-6, -16)]); poly(c, 'ffe894', [(-19, 4), (6, 1), (8, -14), (-5, -13)]); oval(c, 'c27f1c', 10, -6, 4.4, 3.6); oval(c, 'c27f1c', -8, 0, 3.4, 2.6); oval(c, 'b06f16', 4, 11, 4, 3)
# ── 졸개들이 쏘는 것(2026-12-25)
def cone(c, t):      # 솔방울: 비늘을 뒤에서부터 겹겹이
    c.rotate(.06 * sin(TAU * t)); fill(c, '5a3520', [(24, 0), (17, -13), (0, -18), (-17, -14), (-24, 0), (-17, 14), (0, 18), (17, 13)]); line(c, '5a3520', 4.4, (-22, 0), (-33, -3)); fill(c, '4f9a3a', [(-26, -2), (-36, -15), (-30, -4), (-41, -1), (-30, 2)])
    for i, x in enumerate((19, 9, -2, -13)):
        h = (8, 14.5, 17, 14)[i]; m = (2, 3, 3, 3)[i]
        for j in range(m): y = -h + (2 * h) * (j + .5) / m; r = h / m * 1.15; fill(c, '8a5830', [(x + 6, y), (x + 1, y - r), (x - 6, y - r * .8), (x - 8, y), (x - 6, y + r * .8), (x + 1, y + r)]); fill(c, 'c48a4c', [(x + 5, y - 1), (x + 1, y - r * .75), (x - 4, y - r * .5), (x - 1, y - .5)]); oval(c, 'f0c987', x + 2.4, y - r * .3, 1.7, 1.3)
def needle(c, t):      # 가시 세 가닥
    for j, (x, y) in enumerate(((2, -13), (12, 1), (-2, 14))): w = 1.2 * sin(TAU * (t + j / 3)); poly(c, '3f7a38', [(x + 30, y + w * .3), (x - 14, y - 5), (x - 22, y - 1 + w), (x - 14, y + 5)]); poly(c, '9fdc6a', [(x + 27, y - .4), (x - 12, y - 3.6), (x - 18, y - 1), (x - 6, y - .6)]); poly(c, 'fff6d0', [(x + 31, y), (x + 17, y - 1.8), (x + 17, y + 1.8)]); line(c, 'bfe59a', 1.6, (x - 27 - 4 * ((t + j * .4) % 1), y), (x - 34 - 6 * ((t + j * .4) % 1), y))
def potion(c, t):      # 부글거리는 독병
    s = 2.4 * sin(TAU * t); oval(c, '3b2a57', 0, 5, 19.5, 17.5); oval(c, 'b9e8e0', 0, 5, 18, 16); fill(c, '4f9a2e', [(-17, 4 + s * .6), (-6, 1 - s * .4), (6, 3 + s * .4), (17, 1 - s * .6), (14, 14), (5, 20), (-5, 20), (-14, 14)]); fill(c, '9be34a', [(-14, 6 + s * .6), (-4, 4 - s * .4), (8, 6 + s * .4), (4, 13), (-8, 14)])
    poly(c, 'b9e8e0', [(-6, -10), (6, -10), (5, -21), (-5, -21)]); poly(c, 'f3fffb', [(-3.6, -9), (-.6, -9), (-1, -20), (-3.4, -20)]); poly(c, '8a5830', [(-7, -20), (7, -20), (5.6, -28), (-5.6, -28)]); poly(c, 'c48a4c', [(-5, -21), (1, -21), (0, -27), (-4.4, -27)]); oval(c, 'f3fffb', -10, -1, 3.4, 5.6, .5); oval(c, 'e9ffc0', 5, 10 - 5 * (t % 1), 2.4, 2.4); oval(c, 'e9ffc0', -5, 13 - 6 * ((t + .5) % 1), 1.8, 1.8)
def hexorb(c, t):      # 마법 구슬: 둘레를 도는 별 둘
    a = TAU * t; oval(c, '4b2a86', 4, 0, 21, 20); oval(c, '7f4fd0', 4, 0, 18.5, 17.5); oval(c, 'c79bff', 0, -3, 12, 11); oval(c, 'fdf4ff', -3, -6, 5.4, 4.4)
    for j in range(3): b = a + j * TAU / 3; fill(c, 'c79bff', [(4 + 16 * cos(b), 15 * sin(b)), (4 + 12 * cos(b + .5), 11 * sin(b + .5)), (4 + 7 * cos(b + .9), 7 * sin(b + .9)), (4 + 13 * cos(b + .35), 13 * sin(b + .35))])
    for j in range(2): b = a + j * math.pi; x, y = 4 + 29 * cos(b), 21 * sin(b); poly(c, 'ffe27a', [(x + 6, y), (x + 1.6, y + 1.6), (x, y + 6), (x - 1.6, y + 1.6), (x - 6, y), (x - 1.6, y - 1.6), (x, y - 6), (x + 1.6, y - 1.6)])
    for j in range(3): q = (t + j / 3) % 1; oval(c, '7f4fd0', -22 - 18 * q, (-9, 3, 12)[j], 4 * (1 - q) + .5, 3.6 * (1 - q) + .5)
def pollen(c, t):      # 홀림 꽃가루: 분홍 꽃 한 송이와 반짝이
    c.save(); c.rotate(TAU * t / 5)
    for k, col, r in ((1, 'a63f8f', 11.5), (.86, 'f08ad0', 9.6)):
        for i in range(5): a = i * TAU / 5; oval(c, col, 13 * cos(a), 13 * sin(a), r, 8.4 * k, a)
    for i in range(5): a = i * TAU / 5; oval(c, 'ffd0ee', 14 * cos(a) - 1, 14 * sin(a) - 1, 5, 3.2, a)
    c.restore(); oval(c, 'e0932a', 0, 0, 7.4, 7.4); oval(c, 'ffe27a', -1, -1, 5.6, 5.6)
    for j, (x, y) in enumerate(((-28, -12), (-34, 6), (-25, 19), (29, -15))): q = (t + j * .29) % 1; r = 4.6 * (1 - q) + 1; x -= 8 * q; poly(c, 'ffd0ee', [(x + r, y), (x, y + r), (x - r, y), (x, y - r)])
GOLD, GREEN = ['b86c12', 'ffc832', 'fff3b0'], ['2f8a34', '7fdc55', 'e9ffc0']
ROWS = {'foxfire': flame(['1c8a94', '35cdbd', 'a6fbe0', 'f8fffb']), 'violet': flame(['7a3fb8', 'c46bea', 'ffb6e6', 'fffaf2']), 'sunfire': flame(['b5531a', 'f5a323', 'ffe37a', 'fffdf0']), 'fire': flame(['b3261e', 'f0641e', 'ffc23c', 'fff8d8']), 'dusk': flame(['3a2f78', '6f5bd0', 'b8a8ff', 'fbf8ff']),
        'crow': feather('1f2238', '3a4166', '7684b8', '2a2e4c', '8d93ab'), 'eagle': feather('6a3d1e', '9c6431', 'd9a35c', 'f6efe0', '4a2a18'), 'bolt': bolt(['c98a12', 'ffd93b', 'fffbe0']), 'peach': (peach, ['e8674a', 'f58d68', 'ffb98c', 'ffe0bd', 'b84436', '4f9a3a', '9ed35c', '6a3d22']), 'carrot': (carrot, ['d9641e', 'f58a2c', 'ffc067', 'b04c14', '3f8f3a', '8fd05a']),
        'moon': (moon, ['d9a93a', 'ffd968', 'fff3b8', 'fffbe6', 'e6bb55']), 'note': note(GOLD), 'duet': note(GREEN, True), 'song': arcs(GOLD), 'chirp': arcs(GREEN), 'slash': wave(['c7781a', 'ffcf45', 'fff8d2']), 'gale': wave(['2f8f7a', '7be0b8', 'effff5']), 'leaf': (leaf, ['2f7a34', '56b14a', 'a4e06a', '1f5228']),
        'water': (drop, ['1f6fb8', '3fb0ea', 'a6ebff', 'f4feff']), 'rock': (rock, ['5f5348', '8f8070', 'bdb09a', '463c35']), 'star': (star, ['e0932a', 'ffd84d', 'fff6bd']), 'cheese': (cheese, ['d99a26', 'ffcf4a', 'ffe894', 'c27f1c', 'b06f16']),
        'cone': (cone, ['5a3520', '8a5830', 'c48a4c', 'f0c987', '4f9a3a']), 'needle': (needle, ['3f7a38', '9fdc6a', 'fff6d0', 'bfe59a']), 'potion': (potion, ['3b2a57', 'b9e8e0', '4f9a2e', '9be34a', 'f3fffb', '8a5830', 'c48a4c', 'e9ffc0']), 'hex': (hexorb, ['4b2a86', '7f4fd0', 'c79bff', 'fdf4ff', 'ffe27a']), 'pollen': (pollen, ['a63f8f', 'f08ad0', 'ffd0ee', 'e0932a', 'ffe27a']), 'sonic': arcs(['5a3a9a', 'a77bea', 'f3e6ff']),
        'venom': (drop, ['2c7a2a', '6cc93a', 'd2ff7a', 'fbffe0']), 'pearl': (hexorb, ['0f6a72', '27b6b0', 'a6f7e6', 'fbffff', 'ffd84d'])}
if __name__ == '__main__':
    A = np.concatenate([np.concatenate([cell(d, P, k) for k in range(N)], 1) for d, P in ROWS.values()]); Image.fromarray(A).save(os.path.join(R, 'public/assets/fx/shots.png')); print(A.shape)
    open(os.path.join(R, 'src/scenes/shotRows.js'), 'w').write(f"// tools/alive/proj.py가 만든 투사체 그림의 줄 차례(가로 {N}장, 한 칸 {W}×{H})\nexport const SHOT_ROWS = {json.dumps(list(ROWS))}, SHOT_N = {N}, SHOT_W = {W}, SHOT_H = {H};\n".replace('"', "'"))
