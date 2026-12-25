"""아이콘 그림 1: 재화·전투·속성·화면 단추. 함수 이름 = 그림 이름, ICON = {이모지: 함수}. 좌표는 64칸(둘레 2칸은 비움)"""
import math
from ink import Ico
D = {}
def ico(*chs):
    def w(f):
        for c in chs: D[c] = f
        return f
    return w
P = lambda x, y, r, a: (x + r * math.cos(math.radians(a)), y + r * math.sin(math.radians(a)))
# ── 재화 ──
def coin(s, x, y, r, ry=None, mark=True):
    ry = ry or r; s.fill(s.circ(x, y + 2.2, r, ry), 'gold', 3, .30, .3); s.fill(s.circ(x, y, r, ry), 'gold', 3, .62, .6, .1, .3); s.tone(s.ring(x, y, r * .72, r * .13, ry * .72), -.2)
    if mark: s.tone(s.box(x - r * .22, y - ry * .22, r * .44, ry * .44, .5), -.34); s.tone(s.path([(x - r * .8, y + ry * .1), (x - r * .2, y - ry * .8), (x + r * .1, y - ry * .8), (x - r * .6, y + ry * .5)]) & s.circ(x, y, r * .94, ry * .94), .13)
@ico('💰')
def pouch(s):
    s.fill(s.path(['S', (32, 58), (12, 56), (6, 44), (12, 30), (24, 22), (40, 22), (52, 30), (58, 44), (52, 56)]), 'leather', 15, .54, .75, .16)
    for a, b, c in ((20, 28, 15), (30, 27, 29), (43, 27, 48)): s.tone(s.path(['S', (a + 4, b - 3), (a, b + 8), (c, b + 17)], False, 1.6), -.16)
    s.fill(s.path(['S', (18, 9), (26, 12), (32, 6), (39, 12), (47, 9), (42, 20), (32, 22), (22, 20)]), 'leather', 6, .62, .7); s.fill(s.box(19, 18, 26, 6, 3), 'gold', 3, .6, .6, 0, .3)
    coin(s, 34, 42, 11)
@ico('🪙')
def onecoin(s): coin(s, 32, 31, 26)
def coins(s):
    for x, y in ((20, 52), (20, 46), (20, 40), (20, 34), (44, 54), (44, 48), (44, 42), (32, 57), (32, 51)): coin(s, x, y, 14, 6.5, False)
    s.tone(s.circ(20, 34, 7, 3), -.2); s.tone(s.circ(44, 42, 7, 3), -.2); s.tone(s.circ(32, 51, 7, 3), -.2); coin(s, 36, 17, 13)
@ico('💎')
def diamond(s):
    a, b, t, y = 6, 58, 12, 26; s.fill(s.path([(18, t), (46, t), (b, y), (32, 58), (a, y)]), 'sky', 4, .52, .3)
    F = [([(18, t), (32, t), (24, y), (a, y)], .24), ([(32, t), (46, t), (40, y), (24, y)], .10), ([(46, t), (b, y), (40, y)], -.10), ([(a, y), (24, y), (32, 58)], .02), ([(24, y), (40, y), (32, 58)], .16), ([(40, y), (b, y), (32, 58)], -.2)]
    for p, d in F: s.tone(s.path(p), d)
    s.tone(s.path([(20, 15), (28, 15), (22, 22), (14, 22)]), .3)
def gem(s, ramp, sh='obl', x=32, y=32, r=24):
    pts = {'obl': [(-.62, -1), (.62, -1), (1, -.55), (1, .55), (.62, 1), (-.62, 1), (-1, .55), (-1, -.55)], 'hex': [(0, -1.1), (.86, -.5), (.86, .5), (0, 1.1), (-.86, .5), (-.86, -.5)], 'loz': [(0, -1.15), (.8, 0), (0, 1.15), (-.8, 0)]}[sh]; o = [(x + a * r, y + b * r) for a, b in pts]; i = [(x + a * r * .56, y + b * r * .56) for a, b in pts]; s.fill(s.path(o), ramp, 3, .5, .1)
    n = len(o)
    for k in range(n): p = [o[k], o[(k + 1) % n], i[(k + 1) % n], i[k]]; mx, my = sum(q[0] for q in p) / 4 - x, sum(q[1] for q in p) / 4 - y; l = math.hypot(mx, my); s.tone(s.path(p), .34 * (-.55 * mx / l - .8 * my / l))
    s.tone(s.path(i), .12); s.tone(s.path([i[0], ((i[0][0] + i[1][0]) / 2, (i[0][1] + i[1][1]) / 2), (x - r * .1, y + r * .1), i[-1]]), .16); s.tone(s.circ(x - r * .28, y - r * .3, r * .1), .35)
@ico('💠')
def essence(s): gem(s, 'sky', 'loz', 32, 32, 26); s.tone(s.path([(32, 18), (42, 32), (32, 46), (22, 32)]), .2)
def relic(s):
    """유물 카드: 놋쇠 물림에 박힌 자수정 목걸이"""
    for i in range(7): x = 10 + i * 1.7; s.fill(s.circ(14 + i * 1.6, 5 + i * 2.6, 2.1), 'gold', 2, .6, .6, seam=0); s.fill(s.circ(50 - i * 1.6, 5 + i * 2.6, 2.1), 'gold', 2, .6, .6, seam=0)
    s.fill(s.path(['S', (32, 62), (16, 54), (11, 40), (18, 27), (32, 21), (46, 27), (53, 40), (48, 54)]), 'gold', 5, .6, .8, .1, .3)
    for a in range(0, 360, 45): s.fill(s.circ(*P(32, 41, 18.4, a + 22), 2.6), 'gold', 2.4, .68, .8, 0, .4)
    s.fill(s.circ(32, 22, 5.5), 'gold', 4, .66, .8, 0, .4); s.fill(s.circ(32, 22, 2.2), 'red', 2, .6, .7, 0, .5)
    m = s.fill(s.circ(32, 41, 14, 15), 'purple', 14, .5, .6); s.tone(s.path([(32, 28), (42, 34), (42, 48), (32, 55), (22, 48), (22, 34)]) & m, .08); s.tone(s.path([(32, 28), (22, 34), (26, 37), (32, 33)]), .22); s.tone(s.path([(32, 28), (42, 34), (38, 37), (32, 33)]), .1); s.tone(s.path([(42, 48), (32, 55), (32, 50), (38, 45)]), -.14); s.tone(s.path(['S', (22, 46), (28, 53), (38, 52), (34, 49), (27, 47)]) & m, .14); s.tone(s.circ(26.5, 35, 2.2, 3.4, 30), .5)
D['relic'] = relic; D['coins'] = coins
@ico('🍖')
def meat(s):
    for (x, y) in ((50, 6.5), (57.5, 14)): s.fill(s.circ(x, y, 5.6), 'bone', 5, .66, .7)
    for (x, y) in ((6.5, 49), (14, 57)): s.fill(s.circ(x, y, 5.6), 'bone', 5, .62, .7)
    s.fill(s.path([(47, 11), (53, 17), (17, 53), (11, 47)]), 'bone', 4, .62, .7, seam=0)
    m = s.fill(s.path(['S', (43, 13), (51, 21), (53, 32), (46, 45), (33, 53), (20, 50), (13, 43), (12, 33), (19, 20), (32, 12)]), 'meat', 15, .56, .78, .06, .3, sh=2)
    # 잘린 단면
    f = s.fill(s.circ(22, 41, 11, 13.5, 45), 'flesh', 3, .56, .4, on=m); s.tone(s.ring(22, 41, 9.4, 2.2) & s.circ(22, 41, 11, 13.5, 45), .22); s.fill(s.circ(20.5, 42.5, 4.4), 'bone', 4, .66, .6); s.tone(s.circ(20.5, 42.5, 1.8), -.3)
    for p in ([(27, 32), (31, 36)], [(14, 40), (15, 47)], [(26, 47), (29, 43)]): s.tone(s.path(p, False, 1.6), .16)
    # 구운 자국·윤기
    for p in ([(30, 18), (39, 27)], [(37, 15), (47, 25)], [(37, 34), (44, 41)]): s.tone(s.path(p, False, 2.4), -.17)
    s.tone(s.path(['S', (26, 19), (33, 15), (37, 16), (30, 20), (25, 25)]), .22)
@ico('🥚')
def egg(s): m = s.fill(s.path(['S', (32, 5), (44, 14), (52, 34), (46, 52), (32, 59), (18, 52), (12, 34), (20, 14)]), 'bone', 22, .6, .8, .05, .2); [s.tone(s.circ(x, y, r) & m, -.17) for x, y, r in ((24, 24, 3), (38, 18, 2.2), (42, 36, 3.6), (28, 42, 2.6), (20, 38, 1.8), (36, 52, 2))]
# ── 무기·방패 ──
@ico('🛡')
def shield(s):
    o = ['S', (32, 60), (17, 50), (8, 34), (7, 14), (18, 11), (32, 5), (46, 11), (57, 14), (56, 34), (47, 50)]; s.fill(s.path(o), 'gold', 4, .6, .8, .1, .2); i = [((x - 32) * .78 + 32, (y - 32) * .78 + 32) if x != 'S' else 'S' for x, y in [q if q != 'S' else ('S', 'S') for q in o]]; i[0] = 'S'
    m = s.fill(s.path(i), 'blue', 14, .5, .6, .1); s.tone(s.path([(32, 0), (32, 64), (64, 64), (64, 0)]) & m, -.13); s.fill(s.path([(29, 11), (35, 11), (35, 54), (29, 54)]), 'gold', 2, .62, .6, on=m, seam=0); s.fill(s.path([(8, 26), (56, 26), (56, 32), (8, 32)]), 'gold', 2, .62, .6, on=m, seam=0); s.fill(s.circ(32, 29, 7.4), 'gold', 5, .62, .8, 0, .4); s.fill(s.circ(32, 29, 3.4), 'red', 3, .6, .8, 0, .5)
def sword(s, x0, y0, x1, y1, w=8, blade='steel', hilt='gold', grip='leather'):
    dx, dy = x1 - x0, y1 - y0; l = math.hypot(dx, dy); u, v = dx / l, dy / l; q = lambda a, b: (x0 + u * a - v * b, y0 + v * a + u * b)   # a = 손잡이 끝에서 칼끝으로, b = 옆
    s.fill(s.path([q(4, 0), q(17, 0)], False, 4.6), grip, 2.4, .56, .7); s.fill(s.circ(*q(2.6, 0), 3.8), hilt, 3.4, .62, .8, 0, .3)
    s.fill(s.path([q(18, -w / 2), q(l - w * .9, -w / 2), q(l, 0), q(l - w * .9, w / 2), q(18, w / 2)]), blade, 2.6, .66, .5); side = -1 if (u * .66 - v * -.48) > 0 else 1; s.tone(s.path([q(18, 0), q(l, 0), q(l - w * .9, -w / 2), q(18, -w / 2)]), .10 if v < 0 else -.1); s.tone(s.path([q(18, 0), q(l, 0), q(l - w * .9, w / 2), q(18, w / 2)]), -.18 if v < 0 else .1); s.tone(s.path([q(20, 0), q(l - 10, 0)], False, 1.1), .2)
    s.fill(s.path([q(17, -w * 1.05), q(17, w * 1.05)], False, 5), hilt, 2.6, .62, .8, 0, .3)
@ico('⚔')
def swords(s): sword(s, 55, 57, 8, 6); sword(s, 9, 57, 56, 6)
@ico('🗡')
def dagger(s): sword(s, 11, 54, 55, 8, 10, 'steel', 'gold', 'red')
@ico('🏹')
def bow(s):
    s.fill(s.path([(16, 8), (56, 48)], False, 1.6), 'bone', 1, .75, 0, seam=0); s.fill(s.path(['S', (13, 5), (32, 5), (50, 14), (59, 32), (59, 51)], False, 6), 'wood', 3, .62, .9, 0, .2); s.fill(s.path(['S', (42, 10), (50, 14), (54, 22)], False, 7.6), 'red', 3.4, .56, .8)
    for x, y in ((14, 6), (58, 50)): s.fill(s.circ(x, y, 3.4), 'gold', 3, .64, .8)
    s.fill(s.path([(9, 55), (46, 18)], False, 3), 'leather', 1.6, .66, .6); s.fill(s.path([(54, 10), (51, 22), (42, 13)]), 'steel', 2.4, .7, .6); s.fill(s.path([(5, 51), (14, 42), (19, 45), (10, 54)]), 'red', 2, .62, .6); s.fill(s.path([(13, 59), (22, 50), (19, 45), (10, 54)]), 'red', 2, .46, .6)
@ico('🎯')
def target(s):
    s.fill(s.circ(30, 34, 26), 'red', 5, .52, .7)
    for r, c, b in ((19.5, 'snow', .74), (13, 'red', .52), (6.6, 'snow', .78)): s.fill(s.circ(30, 34, r), c, 2, b, .2, .2, seam=0)
    s.fill(s.circ(30, 34, 3), 'red', 2, .5, .2, seam=0); s.fill(s.path([(31, 33), (52, 12)], False, 3.4), 'wood', 2, .62, .8); s.fill(s.path([(49, 15), (50, 6), (57, 2), (56, 8), (62, 7), (58, 14)]), 'gold', 2, .64, .7)
@ico('🔨')
def hammer(s): s.fill(s.path([(12, 58), (40, 24)], False, 7), 'wood', 3.4, .56, .9); s.fill(s.path([(24, 12), (36, 4), (58, 26), (50, 38)]), 'steel', 6, .56, .9, 0, .2); s.fill(s.path([(24, 12), (36, 4), (41, 9), (29, 17)]), 'iron', 3, .62, .8); s.fill(s.path([(45, 33), (53, 21), (58, 26), (50, 38)]), 'iron', 3, .52, .8)
@ico('💥')
def boom(s): s.fill(s.star(32, 32, 30, 9, .62, -80), 'fire', 5, .34, .5); s.fill(s.star(32, 32, 23, 9, .6, -70), 'fire', 6, .60, .4, seam=0); s.fill(s.star(32, 32, 14, 7, .6, -90), 'fire', 6, .86, .3, seam=0)
@ico('⚡')
def bolt(s): s.fill(s.path([(38, 3), (12, 36), (28, 36), (20, 61), (52, 25), (35, 25), (46, 3)]), 'gold', 4, .64, .7, .1, .2); s.tone(s.path([(38, 5), (16, 34), (22, 34), (41, 7)]), .18)
@ico('💪')
def arm(s):
    s.fill(s.path(['S', (10, 60), (6, 46), (10, 34), (22, 28), (34, 27), (34, 18), (28, 14), (28, 6), (38, 3), (49, 7), (52, 18), (52, 36), (56, 46), (50, 58), (34, 62)]), 'skin', 11, .56, .9, .08, .15); s.tone(s.path(['S', (14, 42), (22, 32), (33, 32), (40, 40)], False, 2), -.2); s.tone(s.path(['S', (34, 27), (38, 34), (44, 36)], False, 2), -.2)
    for y in (8, 12.5): s.tone(s.path([(29, y), (37, y)], False, 1.6), -.22)
    s.fill(s.path([(5, 50), (17, 60), (10, 64), (2, 60)]), 'red', 4, .5, .6)
@ico('👊')
def fist(s):
    s.fill(s.box(8, 14, 46, 40, 12), 'skin', 12, .56, .9, .1, .1)
    for i in range(3): s.tone(s.path([(20 + i * 11, 14), (20 + i * 11, 34)], False, 2), -.24)
    s.fill(s.path(['S', (8, 36), (24, 34), (34, 40), (30, 47), (10, 48)]), 'skin', 6, .62, .8)
@ico('🩸', '💧')
def water(s): s.fill(s.drop(32, 37, 21), 'blue', 17, .5, .75, 0, .4); s.tone(s.path(['S', (20, 40), (22, 50), (30, 54)], False, 3), .22)
def blood(s): s.fill(s.drop(32, 37, 21), 'red', 17, .5, .75, 0, .4); s.tone(s.path(['S', (20, 40), (22, 50), (30, 54)], False, 3), .18)
D['🩸'] = blood
@ico('💦')
def splash(s): s.fill(s.drop(20, 40, 13), 'sky', 11, .56, .7, 0, .4); s.fill(s.drop(44, 26, 13), 'blue', 11, .54, .7, 0, .4); s.fill(s.drop(47, 53, 7), 'sky', 6, .6, .7, 0, .4)
@ico('🔥')
def fire(s):
    s.fill(s.path(['S', (32, 62), (14, 56), (8, 42), (14, 28), (19, 33), (24, 18), (33, 3), (38, 16), (47, 26), (50, 21), (56, 36), (55, 48), (47, 59)]), 'fire', 10, .40, .55, -.12); s.fill(s.path(['S', (32, 60), (20, 54), (17, 43), (24, 34), (30, 22), (36, 32), (44, 40), (46, 50), (41, 58)]), 'fire', 8, .66, .3, -.12, seam=0); s.fill(s.path(['S', (32, 59), (25, 54), (26, 45), (32, 37), (38, 46), (38, 55)]), 'fire', 6, .9, .2, seam=0)
@ico('🌪', '💨')
def wind(s):
    for p, w in ((['S', (5, 24), (30, 24), (44, 23), (48, 14), (40, 8), (33, 13)], 6), (['S', (3, 36), (40, 36), (56, 36), (60, 26), (52, 21)], 6), (['S', (9, 48), (30, 48), (40, 50), (40, 58), (32, 59)], 5.4)): s.fill(s.path(p, False, w), 'sky', 3, .72, .7)
def tornado(s):
    for i, (x, y, w) in enumerate(((32, 10, 27), (34, 21, 22), (31, 31, 17), (34, 41, 12), (32, 50, 8), (30, 57, 4))): s.fill(s.circ(x, y, w, 5.6), 'stone', 5, .66 - .02 * i, .8)
D['🌪'] = tornado
@ico('🌬')
def gust(s): wind(s)
@ico('❄', '🧊')
def snowf(s):
    for a in range(0, 180, 60):
        p, q = P(32, 32, 27, a + 30), P(32, 32, -27, a + 30); s.fill(s.path([p, q], False, 5.4), 'sky', 3, .74, .6, seam=0)
    for a in range(0, 360, 60):
        for d in (-32, 32): c = P(32, 32, 15, a + 30); s.fill(s.path([c, P(*c, 10, a + 30 + d * 1.5)], False, 4.2), 'sky', 2.4, .78, .6, seam=0)
    s.fill(s.circ(32, 32, 6), 'sky', 5, .86, .5, seam=0)
def ice(s): s.fill(s.box(8, 10, 48, 46, 8), 'sky', 8, .6, .8, .1, .2); s.tone(s.path([(16, 18), (30, 16), (16, 32)]), .2); s.tone(s.path([(48, 26), (50, 48), (30, 50)]), -.12)
D['🧊'] = ice
@ico('☀', '🌞')
def sun(s):
    s.fill(s.star(32, 32, 30, 10, .68, 0), 'fire', 4, .6, .5); s.fill(s.circ(32, 32, 17), 'gold', 14, .7, .6, 0, .2)
@ico('🌙', '☾')
def moon(s): s.fill(s.circ(30, 32, 27) & ~s.circ(42, 24, 22), 'gold', 9, .66, .7, .1, .1); s.fill(s.star(48, 22, 8, 4, .36), 'gold', 3, .86, .3)
@ico('🌕')
def full(s): m = s.fill(s.circ(32, 32, 27), 'gold', 22, .68, .5); [s.tone(s.circ(x, y, r) & m, -.12) for x, y, r in ((24, 22, 6), (42, 30, 7), (28, 44, 5), (46, 46, 4), (16, 34, 3))]
@ico('🌑')
def newm(s): m = s.fill(s.circ(32, 32, 27), 'ink', 22, .5, .6); [s.tone(s.circ(x, y, r) & m, -.1) for x, y, r in ((24, 22, 6), (42, 30, 7), (28, 44, 5), (46, 46, 4))]
def cloud(s, y=0, ramp='snow', b=.66): s.fill(s._m(lambda c: [c.arc(x, yy + y, r, 0, 7) or c.fill() for x, yy, r in ((18, 38, 13), (32, 27, 16), (47, 36, 13))]) | s.box(8, 34 + y, 50, 17, 8), ramp, 11, b, .8, .12)
@ico('☁')
def cloudi(s): cloud(s, 2)
@ico('🌧', '🌦')
def rain(s):
    cloud(s, -9, 'stone', .62); [s.fill(s.path([(x, 47), (x - 5, 60)], False, 4.4), 'blue', 2.2, .66, .6) for x in (20, 34, 48)]
@ico('⛈')
def storm(s): cloud(s, -9, 'iron', .6); s.fill(s.path([(36, 36), (22, 50), (31, 50), (26, 63), (44, 46), (35, 46), (42, 36)]), 'gold', 3, .7, .6)
@ico('🌫')
def fog(s): [s.fill(s.box(x, y, w, 7, 3.5), 'snow', 3.4, .6, .8) for x, y, w in ((12, 8, 40), (4, 20, 50), (14, 32, 46), (6, 44, 44), (18, 56, 30))]
@ico('🌈')
def rainbow(s):
    for i, c in enumerate(('red', 'fire', 'gold', 'leaf', 'blue', 'purple')): s.fill(s.circ(32, 48, 30 - i * 3.7) & (s.Y < 49), c, 3, .62, .3, seam=0)
    s.cut(s.circ(32, 48, 8) & (s.Y < 49)); [s.fill(s._m(lambda c: [c.arc(a + d, b, r, 0, 7) or c.fill() for a, b, r in ((-6, 50, 7), (2, 46, 7), (8, 51, 6))]), 'snow', 6, .74, .7) for d in (10, 52)]
# ── 별·표시 ──
@ico('⭐', '★')
def star(s): s.fill(s.star(32, 34, 30, 5, .5), 'gold', 8, .62, .9, .1, .25)
@ico('🌟')
def gstar(s): s.fill(s.star(32, 32, 31, 8, .5), 'fire', 3, .5, .4); s.fill(s.star(32, 34, 24, 5, .52), 'gold', 7, .74, .8, 0, .3)
@ico('✨')
def spark(s): s.fill(s.star(26, 34, 25, 4, .3), 'gold', 6, .74, .7, 0, .2); s.fill(s.star(50, 15, 13, 4, .32), 'gold', 4, .82, .5); s.fill(s.star(52, 51, 10, 4, .32), 'gold', 3, .72, .5)
@ico('💫')
def dizzy(s): s.fill(s.path(['S', (12, 52), (30, 50), (46, 40), (50, 26)], False, 4), 'fire', 2, .6, .5); s.fill(s.path(['S', (8, 40), (24, 39), (34, 32), (38, 22)], False, 3.6), 'gold', 2, .6, .5); s.fill(s.star(45, 18, 17, 5, .5), 'gold', 5, .7, .8, 0, .2)
@ico('🏆')
def cup(s):
    for x in (12, 52): s.fill(s.ring(x, 19, 8, 4.6, 9), 'gold', 2.4, .5, .8)
    s.fill(s.path(['S', (13, 6), (51, 6), (50, 24), (42, 37), (32, 41), (22, 37), (14, 24)]), 'gold', 14, .58, .95, .05, .35); s.fill(s.path([(28, 38), (36, 38), (38, 48), (26, 48)]), 'gold', 4, .5, .8); s.fill(s.box(17, 48, 30, 11, 2), 'wood', 3, .56, .7); s.fill(s.box(25, 51, 14, 5, 1), 'gold', 2, .64, .5); s.fill(s.box(11, 4, 42, 6, 3), 'gold', 3, .72, .7); s.fill(s.star(32, 22, 9, 5, .48), 'gold', 3, .84, .5)
@ico('👑')
def crown(s):
    s.fill(s.path([(6, 18), (19, 32), (32, 8), (45, 32), (58, 18), (53, 52), (11, 52)]), 'gold', 6, .6, .9, .1, .25); s.fill(s.box(9, 46, 46, 10, 3), 'gold', 3, .66, .8, 0, .2)
    for x, y, c in ((6, 16, 'red'), (32, 7, 'blue'), (58, 16, 'red')): s.fill(s.circ(x if 6 < x < 58 else (7 if x < 9 else 57), y, 4.4), c, 4, .6, .8, 0, .5)
    for x, c in ((19, 'jade'), (32, 'red'), (45, 'jade')): s.fill(s.circ(x, 51, 3.2), c, 3, .6, .8, 0, .4)
    s.fill(s.path([(32, 26), (37, 34), (32, 42), (27, 34)]), 'red', 3, .56, .8, 0, .3)
def medal(s, c, n):
    s.fill(s.path([(14, 3), (28, 3), (38, 26), (26, 30)]), 'blue', 3, .56, .6); s.fill(s.path([(50, 3), (36, 3), (26, 26), (38, 30)]), 'red', 3, .56, .6); s.fill(s.circ(32, 42, 19), c, 5, .6, .9, .1, .25); s.tone(s.ring(32, 42, 14, 2), -.18); s.tone(s.text(n, 32, 42, 20), -.36)
D['🥇'] = lambda s: medal(s, 'gold', '1'); D['🥈'] = lambda s: medal(s, 'steel', '2'); D['🥉'] = lambda s: medal(s, 'leather', '3')
@ico('🏅')
def medal0(s): medal(s, 'gold', '1'); s.fill(s.star(32, 42, 12, 5, .48), 'gold', 4, .8, .7)
def heart(s, c): s.fill(s.heart(32, 33, 28), c, 14, .54, .85, .06, .4); s.tone(s.circ(19, 21, 4.4, 6, 35), .24)
for ch, c in (('❤', 'red'), ('💗', 'pink'), ('💚', 'leaf'), ('💜', 'purple')): D[ch] = lambda s, c=c: heart(s, c)
@ico('⚠')
def warn(s): s.fill(s.path([(32, 4), (61, 57), (3, 57)], True), 'gold', 5, .6, .8, .05, .1); s.fill(s.path([(28.5, 22), (35.5, 22), (34, 42), (30, 42)]), 'ink', 2, .3, .2, seam=0); s.fill(s.circ(32, 49, 3.4), 'ink', 2, .3, .2, seam=0)
def mark(s, ch, c): s.fill(s.circ(32, 32, 28), c, 7, .52, .9, .1, .2); s.fill(s.text(ch, 32, 32, 40), 'snow', 3, .86, .3, seam=1)
D['❓'] = lambda s: mark(s, '?', 'red'); D['❔'] = lambda s: mark(s, '?', 'stone'); D['❗'] = lambda s: mark(s, '!', 'red')
@ico('👍')
def up(s):
    s.fill(s.box(4, 28, 13, 31, 3), 'blue', 4, .54, .7); s.fill(s.path(['S', (18, 30), (26, 24), (31, 12), (32, 3), (41, 5), (42, 16), (38, 25), (54, 25), (60, 31), (56, 38), (57, 44), (53, 49), (52, 56), (44, 59), (26, 58), (18, 54)]), 'skin', 8, .6, .8, .1, .1)
    for y in (36, 45, 53): s.tone(s.path([(43, y), (55, y - 1)], False, 1.7), -.2)
D['👎'] = lambda s: (up(s), [setattr(s, k, getattr(s, k)[::-1].copy()) for k in ('P', 'T')])
@ico('✋', '🤚')
def hand(s):
    for x, y, l in ((15, 17, 30), (25, 6, 40), (35, 4, 40), (45, 10, 34)): s.fill(s.box(x - 4.6, y, 9.2, l, 4.6), 'skin', 4.6, .62, .8)
    s.fill(s.path(['S', (10, 34), (28, 30), (48, 32), (50, 48), (42, 59), (26, 61), (14, 54)]), 'skin', 10, .6, .7, .1, seam=0); s.fill(s.path(['S', (44, 46), (52, 34), (59, 32), (58, 42), (49, 56), (42, 58)]), 'skin', 5, .62, .8); s.tone(s.path(['S', (18, 44), (30, 42), (42, 46)], False, 1.6), -.16)
@ico('👆')
def point(s):
    s.fill(s.box(17, 2, 13, 44, 6.4), 'skin', 6, .66, .8)
    for x, y in ((30, 27), (40, 29), (49, 33)): s.fill(s.box(x, y, 10.5, 17, 5), 'skin', 5, .62, .8)
    s.fill(s.path(['S', (17, 40), (30, 38), (58, 40), (57, 52), (46, 61), (26, 61), (14, 50)]), 'skin', 9, .6, .7, .08, seam=0); s.fill(s.path(['S', (5, 32), (12, 32), (22, 44), (34, 46), (34, 53), (20, 54), (9, 45)]), 'skin', 5, .66, .8)
@ico('💡')
def bulb(s): s.fill(s.path(['S', (32, 3), (48, 9), (53, 24), (46, 36), (41, 46), (23, 46), (18, 36), (11, 24), (16, 9)]), 'gold', 17, .76, .6, 0, .25); s.fill(s.path(['S', (25, 28), (29, 34), (32, 28), (35, 34), (39, 28)], False, 2.4), 'fire', 1, .5, .2, seam=0); s.fill(s.box(22, 45, 20, 6, 2), 'steel', 3, .62, .8); s.fill(s.box(23, 51, 18, 5, 2), 'steel', 3, .5, .8); s.fill(s.box(27, 56, 10, 5, 2), 'iron', 2, .5, .6)
@ico('🔒', '🔓')
def lock(s): s.fill(s.ring(32, 24, 14, 7, 16) & (s.Y < 34) | s.box(14.5, 24, 7, 12, 0) | s.box(42.5, 24, 7, 12, 0), 'steel', 3.5, .62, .9); s.fill(s.box(9, 29, 46, 31, 6), 'gold', 7, .58, .85, .1, .2); s.tone(s.box(13, 33, 38, 23, 3) & ~s.box(15, 35, 34, 19, 2), -.12); s.fill(s.circ(32, 42, 5.4) | s.path([(30, 43), (34, 43), (36, 54), (28, 54)]), 'ink', 2, .2, .1, seam=0)
def unlock(s): lock(s); s.cut((s.Y < 28.5) & (s.X > 40))
D['🔓'] = unlock
@ico('🔑')
def key(s): s.fill(s.path([(26, 38), (56, 8)], False, 6.6), 'gold', 3.3, .62, .9, 0, .2); s.fill(s.path([(46, 18), (54, 26)], False, 6), 'gold', 3, .56, .8); s.fill(s.path([(52, 12), (60, 20)], False, 6), 'gold', 3, .56, .8); s.fill(s.circ(19, 45, 15.5), 'gold', 6, .6, .9, 0, .25); s.cut(s.circ(16.5, 47.5, 5.6))
@ico('🎁')
def gift(s): s.fill(s.box(8, 28, 48, 32, 3), 'red', 6, .5, .7, .1); s.fill(s.box(4, 18, 56, 13, 3), 'red', 4, .6, .7); s.fill(s.box(27, 18, 10, 42, 1), 'gold', 3, .64, .6); s.fill(s.path(['S', (31, 18), (14, 16), (10, 7), (18, 3), (28, 9)]), 'gold', 4, .62, .8); s.fill(s.path(['S', (33, 18), (50, 16), (54, 7), (46, 3), (36, 9)]), 'gold', 4, .6, .8); s.fill(s.circ(32, 16, 5), 'gold', 4, .72, .7)
@ico('📖', '📗', '📕', '📘', '📙')
def book(s, c='leather'):
    s.fill(s.path([(3, 14), (61, 14), (61, 56), (3, 56)]), c, 4, .5, .7); s.fill(s.path(['S', (32, 16), (20, 10), (7, 11), (7, 11), (7, 50), (7, 50), (20, 49), (32, 54)]), 'paper', 9, .74, .6); s.fill(s.path(['S', (32, 16), (44, 10), (57, 11), (57, 11), (57, 50), (57, 50), (44, 49), (32, 54)]), 'paper', 9, .66, .6)
    for y in (20, 27, 34, 41): s.tone(s.path([(12, y - 1), (27, y + 2)], False, 1.6), -.3); s.tone(s.path([(37, y + 2), (52, y - 1)], False, 1.6), -.3)
    s.fill(s.path([(44, 10), (51, 10), (51, 28), (47.5, 24), (44, 28)]), 'red', 2, .54, .5)
def closed(s, c): s.fill(s.path([(12, 8), (52, 5), (56, 54), (16, 60)]), 'paper', 3, .7, .5); s.fill(s.path([(8, 7), (48, 3), (52, 50), (12, 56)]), c, 5, .56, .7, .1); s.tone(s.path([(8, 7), (15, 6), (19, 55), (12, 56)]), -.16); s.fill(s.star(34, 28, 10, 5, .5), 'gold', 3, .7, .7)
for ch, c in (('📗', 'leaf'), ('📕', 'red'), ('📘', 'blue'), ('📙', 'fire'), ('📓', 'ink')): D[ch] = lambda s, c=c: closed(s, c)
@ico('📜')
def scroll(s):
    s.fill(s.path(['S', (14, 10), (52, 10), (50, 32), (52, 52), (14, 52), (16, 32)]), 'paper', 7, .66, .6, .1)
    for y in (21, 28, 35, 42): s.tone(s.path([(22, y), (44, y)], False, 1.8), -.32)
    for y in (9, 53): s.fill(s.box(8, y - 5, 48, 10, 5), 'paper', 5, .6, .8); [s.fill(s.circ(x, y, 4), 'wood', 3, .56, .8) for x in (8, 56)]
@ico('🏠', '🏡')
def house(s):
    s.fill(s.box(12, 28, 40, 31, 1), 'paper', 5, .66, .5, .14); s.fill(s.box(42, 8, 8, 16, 1), 'stone', 3, .56, .7); s.fill(s.path([(32, 3), (62, 30), (56, 36), (32, 15), (8, 36), (2, 30)]), 'red', 4, .58, .9); s.fill(s.path([(32, 15), (52, 32), (12, 32)]), 'paper', 4, .56, .4, seam=0); s.fill(s.box(25, 39, 14, 20, 2), 'wood', 3, .54, .8); s.fill(s.circ(36, 50, 1.6), 'gold', 1, .8, .2); s.fill(s.circ(32, 27, 4.4), 'blue', 3, .6, .6)
@ico('🔄', '🔁')
def cyc(s):
    for f in (0, 180):
        p = [P(32, 32, 21, a + f) for a in range(200, 331, 10)]; s.fill(s.path(p, False, 8), 'jade', 4, .62, .85); a = 338 + f; c = P(32, 32, 21, a); s.fill(s.path([P(*c, 14, a + 92), P(*c, 12, a - 26), P(*c, 12, a + 206)]), 'jade', 4, .66, .8)
@ico('⏳', '⏱', '🕒')
def hour(s):
    s.fill(s.path(['S', (14, 9), (50, 9), (48, 22), (36, 32), (48, 42), (50, 55), (14, 55), (16, 42), (28, 32), (16, 22)]), 'sky', 8, .66, .6); s.fill(s.path([(19, 18), (45, 18), (34, 31), (30, 31)]), 'gold', 3, .64, .5, seam=0); s.fill(s.path(['S', (32, 40), (45, 53), (19, 53)]), 'gold', 4, .64, .6, seam=0); [s.fill(s.box(9, y, 46, 8, 3), 'wood', 4, .56, .9) for y in (3, 53)]
def clock(s):
    s.fill(s.box(27, 2, 10, 9, 2), 'gold', 3, .56, .8); s.fill(s.circ(32, 36, 25), 'gold', 5, .58, .9, .1, .2); s.fill(s.circ(32, 36, 18.5), 'paper', 4, .78, .4); [s.tone(s.path([P(32, 36, 16.5, a), P(32, 36, 13, a)], False, 2), -.5) for a in range(0, 360, 90)]; s.fill(s.path([(32, 24), (32, 36), (41, 41)], False, 3.2), 'red', 1.6, .5, .4, seam=0)
D['⏱'] = clock; D['🕒'] = clock
