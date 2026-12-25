"""보상 카드의 큰 그림(2026-12-25 "먹이 이미지 너무 별로야, 유물도 더 화려하게"): 먹이 = 금접시 위 통구이, 유물 = 날개 달린 자수정 노리개"""
import math, sys, numpy as np; from PIL import Image; from ink import Ico; from scipy.ndimage import gaussian_filter as gf
P = lambda x, y, r, a: (x + r * math.cos(math.radians(a)), y + r * math.sin(math.radians(a)))
def grain(s, m, seed, sx, sy, amp, rot=0):
    """결 무늬: 길쭉한 얼룩을 밝기에 얹음"""
    n = gf(np.random.default_rng(seed).normal(size=(s.N, s.N)), (sy * s.k, sx * s.k)); n /= np.abs(n).max()
    if rot: n = np.asarray(Image.fromarray(n.astype(np.float32)).rotate(rot, Image.BILINEAR))
    s.T[m] += amp * n[m]
def glint(s, x, y, r, b=.95): s.fill(s.star(x, y, r, 4, .2), 'gold', 3, b, .1, seam=0)
def leaf(s, x, y, a, l, w, ramp='leaf', b=.58):
    u, v = math.cos(math.radians(a)), math.sin(math.radians(a)); q = lambda p, k: (x + u * p - v * k, y + v * p + u * k); m = s.fill(s.path(['S', q(0, 0), q(l * .3, -w), q(l * .72, -w * .55), q(l, 0), q(l, 0), q(l * .72, w * .55), q(l * .3, w)]), ramp, 3, b, .9, 0, .1, sh=.8); s.tone(s.path([q(0, 0), q(l * .9, 0)], False, .9) & m, .16); [s.tone(s.path([q(l * k, 0), q(l * (k + .16), d * w * .7)], False, .7) & m, .1) for k in (.25, .45, .62) for d in (-1, 1)]
def food(s):
    """꿀 바른 통다리구이: 노릇한 껍질, 뼈 손잡이에 붉은 리본, 곁잎과 산딸기, 모락모락 김"""
    # 김
    for p in (['S', (20, 21), (16, 15), (21, 10), (17, 3)], ['S', (29, 13), (26, 8), (30, 2)]): m = s.fill(s.path(p, False, 2.6), 'snow', 1.6, .74, .4, seam=0)
    # 뒤에 깔린 잎
    for x, y, a, l, w in ((44, 16, -72, 17, 5), (50, 20, -40, 19, 5.4), (52, 30, -8, 13, 4.6), (33, 18, -112, 15, 4.4), (50, 42, 44, 17, 5), (42, 44, 78, 18, 5), (52, 38, 18, 13, 4.4)): leaf(s, x, y, a, l, w, 'leaf', .54)
    # 뼈: 손잡이 + 두 갈래 끝
    m = s.fill(s.path([(23, 42), (8.6, 56.4)], False, 5.4) | s.circ(5.4, 53.6, 4.6) | s.circ(11, 59.4, 4.5), 'bone', 4, .70, .9, 0, .3); s.tone(s.path([(14, 53), (19, 48)], False, 1) & m, -.12); s.tone(s.circ(8.6, 56.8, 1.5), -.16)
    # 몸: 물방울 모양 통다리
    B = ['S', (19.6, 46.6), (17.6, 40.6), (20.6, 30), (26, 19), (35.4, 11), (47, 10), (55.6, 17), (58.4, 28.6), (55, 41), (45.6, 49.6), (34, 51), (25.4, 48.6)]
    m = s.fill(s.path(B), 'roast', 19, .60, .74, .05, 0, sh=1.6); grain(s, m, 5, 3.4, 2.6, .11); grain(s, m, 9, .9, .9, .07)
    # 바삭하게 탄 가장자리(아래 오른쪽)와 되비친 빛
    d = m & ~s.path(['S'] + [((x - 38) * .90 + 36.8, (y - 30) * .90 + 28.6) for x, y in B[1:]]); s.tone(d, -.12); s.tone(s.path(['S', (31, 48.6), (43, 47), (52, 39.6), (55.4, 30)], False, 1.6) & m, .17)
    # 껍질 결: 뼈 쪽으로 모이는 주름
    for q in (['S', (22, 44), (26, 36), (33, 30)], ['S', (25, 46.6), (32, 40.6), (41, 38)], ['S', (30, 48.4), (38, 45.4), (46, 44)]): g = s.path(q, False, 1.5) & m; s.tone(g, -.17); s.tone(np.roll(g, (-int(1.2 * s.k), -int(1.2 * s.k)), (0, 1)) & m & ~g, .12)
    # 후추·깨알
    z = np.random.default_rng(12); [s.tone(s.circ(z.uniform(28, 54), z.uniform(16, 44), .8), -.24, on=m) for _ in range(15)]; [s.tone(s.circ(z.uniform(28, 52), z.uniform(15, 42), .8, 1.2, z.uniform(0, 180)), .26, on=m) for _ in range(12)]
    # 꿀 윤기: 굵은 빛 한 줄 + 하얀 심
    s.tone(s.path(['S', (24.6, 31), (28.4, 23), (35.4, 16.4), (44, 14.4)], False, 5.2) & m, .20); s.tone(s.path(['S', (27, 27.6), (31, 21.6), (37, 17.2)], False, 2.6) & m, .24); s.tone(s.circ(43.6, 15.6, 2.2, 1.2, -8) & m, .3); s.tone(s.circ(52.4, 21, 1.6, 2.8, -24) & m, .2)
    # 붉은 리본
    s.fill(s.path([(15.4, 41.4), (24.6, 50.6)], False, 5.6), 'red', 2.6, .54, .9, 0, .2, sh=.8)
    for q in ([(19.6, 46), (10, 38.4), (7.6, 44.6)], [(19.6, 46), (27.4, 55.4), (21.4, 57.6)]): s.fill(s.path(['S'] + q), 'red', 2.4, .60, .9, 0, .2)
    s.fill(s.path([(18.6, 47), (13.6, 50.4), (15, 46.6)]) | s.path([(18.6, 47), (15.6, 52.4), (19.4, 50.6)]), 'red', 1.4, .44, .6); s.fill(s.circ(19.8, 46.2, 2.7), 'gold', 2.4, .68, .9, 0, .5)
    # 산딸기
    for x, y, r in ((54.6, 48.6, 3.6), (59, 43.8, 3), (49.4, 53.6, 3)): s.fill(s.circ(x, y, r), 'red', r, .56, .95, 0, .5); s.fill(s.star(x, y - r * .8, r * .7, 5, .4), 'leaf', 1, .66, .4, seam=0)
    glint(s, 25.4, 16.4, 4.6); glint(s, 57.8, 11.6, 3.6); glint(s, 34, 34.6, 2.6)
def gemfacet(s, x, y, rx, ry, ramp='purple'):
    """브릴리언트로 깎은 타원 보석"""
    n = 12; O = [P(0, 0, 1, a) for a in np.arange(n) * 360 / n - 90]; S_ = lambda k, dx=0, dy=0: [(x + a * rx * k + dx, y + b * ry * k + dy) for a, b in O]; m = s.fill(s.path(S_(1)), ramp, 3, .50, .0); o, mid, inn = S_(1), S_(.74), S_(.44)
    M2 = [((mid[i][0] + mid[(i + 1) % n][0]) / 2, (mid[i][1] + mid[(i + 1) % n][1]) / 2) for i in range(n)]
    for i in range(n):
        a = math.radians(i * 30 - 90); L = -.5 * math.cos(a) - .82 * math.sin(a); b = math.radians(i * 30 - 75); L2 = -.5 * math.cos(b) - .82 * math.sin(b)
        s.tone(s.path([o[i], mid[i - 1] if 0 else M2[i - 1], mid[i], M2[i]]) & m, .30 * L + (.06 if i % 2 else -.02)); s.tone(s.path([o[i], o[(i + 1) % n], M2[i]]) & m, .20 * L2 - .05); s.tone(s.path([M2[i - 1], mid[i], M2[i], inn[i]]) & m, .13 * L - (.08 if i % 2 else 0)); s.tone(s.path([inn[i], inn[(i + 1) % n], M2[i]]) & m, .1 * L2 + .05)
    s.tone(s.path(inn), .14); s.tone(s.path([inn[9], inn[10], inn[11], inn[0], (x - rx * .05, y + ry * .02)]), .22); s.tone(s.path([inn[3], inn[4], inn[5], inn[6], (x, y)]), -.10); s.tone(s.path(['S', (x - rx * .55, y + ry * .62), (x, y + ry * .84), (x + rx * .55, y + ry * .62)], False, 1.6) & m, .24); s.fill(s.circ(x - rx * .40, y - ry * .44, 1.7, 2.5, 35), 'snow', 1, .95, 0, seam=0); s.fill(s.circ(x - rx * .16, y - ry * .62, .9), 'snow', 1, .9, 0, seam=0); return m
def relic(s):
    # 등 뒤 햇살
    for i in range(16): a = i * 22.5; l = 30 if i % 2 == 0 else 24; s.fill(s.path([P(32, 27, 12, a - 5), P(32, 27, l, a), P(32, 27, 12, a + 5)]), 'gold', 1.6, .74 if i % 2 == 0 else .60, .6)
    # 금 날개: 위로 휘어 오르는 깃 다섯씩, 아래 깃부터 겹침
    for d in (-1, 1):
        for a, l, w, b, c in ((52, 15, 2.5, .44, 3), (32, 20, 2.8, .52, 5), (12, 24.5, 3, .58, 7), (-9, 27, 3.1, .64, 9), (-31, 28, 3.1, .72, 11)):
            u, v = math.cos(math.radians(a)), math.sin(math.radians(a)); q = lambda p, k: (32 + d * (u * (p + 9) - v * k), 30 + v * (p + 9) + u * k - c * (p / l) ** 2 * .62); m = s.fill(s.path(['S', q(0, -w * .8), q(l * .45, -w), q(l * .8, -w * .8), q(l, 0), q(l, 0), q(l * .82, w * .9), q(l * .45, w), q(0, w * .8)]), 'gold', 2.2, b, .95, 0, .25, sh=.8); s.tone(s.path(['S'] + [q(l * k, 0) for k in (.05, .35, .65, .95)], False, .7) & m, -.18); [s.tone(s.path([q(l * k, .3), q(l * (k + .10), w)], False, .5) & m, -.13) for k in (.36, .5, .64, .78)]
        x = 32 + d * 13.6; s.fill(s.circ(x, 30, 3.4), 'gold', 3, .66, .95, 0, .3); s.fill(s.circ(x, 30, 1.9), 'jade', 1.8, .62, .9, 0, .5)
    # 붉은 술(노리개)
    for x, y1 in ((25.6, 59), (32, 62.6), (38.4, 59)):
        s.fill(s.path([(x, 44), (x, 51)], False, 1.7), 'red', .9, .6, .6); m = s.fill(s.path(['S', (x - 1.8, 52), (x + 1.8, 52), (x + 3, y1), (x, y1 + 1), (x - 3, y1)]), 'red', 3, .56, .9, .1); [s.tone(s.path([(x + k, 53), (x + k * 1.7, y1)], False, .6) & m, -.16) for k in (-1, 0, 1)]; s.fill(s.box(x - 2.2, 49.6, 4.4, 3, 1), 'gold', 1.4, .68, .8, 0, .3)
    # 물림: 꽃잎 모양 금테 + 진주
    [s.fill(s.circ(*P(32, 29, 14.6, a), 4.2), 'gold', 3, .60, .95, 0, .25) for a in range(0, 360, 30)]; s.fill(s.circ(32, 29, 15.4, 16.2), 'gold', 3.4, .60, .95, 0, .3); s.tone(s.ring(32, 29, 13.4, .9, 14.2), -.24); [s.fill(s.circ(*P(32, 29, 16.4, a + 15), 1.35), 'snow', 1.3, .78, .7, 0, .4) for a in range(0, 360, 30)]
    s.fill(s.circ(32, 29, 12.5, 13.3), 'ink', 2, .2, .2, seam=0); gemfacet(s, 32, 29, 11.9, 12.7)
    # 왕관 장식과 루비, 아래 비취 방울
    s.fill(s.path([(24, 13.6), (22.6, 6), (27.4, 9.6), (32, 2), (36.6, 9.6), (41.4, 6), (40, 13.6)]), 'gold', 2.6, .66, .95, 0, .3, sh=.8); [s.fill(s.circ(x, y, 1.35), 'snow', 1.2, .78, .7, 0, .4) for x, y in ((22.6, 5.6), (41.4, 5.6))]; s.fill(s.circ(32, 2.9, 1.7), 'red', 1.5, .6, .9, 0, .5); s.fill(s.path([(32, 7.4), (34.6, 10.4), (32, 13.4), (29.4, 10.4)]), 'red', 1.4, .60, .7, 0, .4); s.fill(s.drop(32, 46.2, 3.4), 'jade', 3, .62, .9, 0, .5)
    glint(s, 15, 12, 4.4); glint(s, 50.4, 44, 3.8); glint(s, 41.6, 20.4, 3.4)
if __name__ == '__main__':
    import os; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
    for f, n in ((food, 'icon-meat'), (relic, 'icon-gem')): s = Ico(92); f(s); Image.fromarray(s.out()).save(f'{ROOT}/public/assets/ui/{n}.png', optimize=True)
    W = Image.new('RGB', (1240, 480), (54, 40, 74)); x = 10
    for f in (food, relic): s = Ico(92); f(s); a = Image.fromarray(s.out()); b = a.resize((460, 460), 0); W.paste(b, (x, 10), b); W.paste(a, (x + 480, 20), a); s = Ico(42); f(s); c = Image.fromarray(s.out()); W.paste(c, (x + 500, 140), c); x += 610
    W.save('/tmp/bs/hero.png')
