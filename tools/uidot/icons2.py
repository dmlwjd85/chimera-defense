"""아이콘 그림 2: 동물·얼굴·자연·물건"""
import math
from icons1 import P, sword, coin, closed, warn, cloud, D as D1
D = {}
def ico(*chs):
    def w(f):
        for c in chs: D[c] = f
        return f
    return w
# ── 얼굴 ──
def eye(s, x, y, r=3.4): s.fill(s.circ(x, y, r, r * 1.2), 'ink', 2, .22, .1, seam=0); s.tone(s.circ(x - r * .3, y - r * .4, r * .42), .75)
def beast(s, ramp, ear='round', muz='bone', inner='pink', nose=True, y=34, cheeks=None, ey=32):
    E = {'round': lambda x: s.circ(x, 15, 9), 'cat': lambda x: s.path([(x - 10, 26), (x + (-7 if x < 32 else 7), 4), (x + 10, 18)]), 'long': lambda x: s.circ(x, 14, 6.4, 14, -8 if x < 32 else 8), 'flop': lambda x: s.circ(x + (-4 if x < 32 else 4), 26, 7.4, 13, 14 if x < 32 else -14)}[ear]
    xs = (22, 42) if ear == 'long' else (15, 49)
    if ear != 'flop': [s.fill(E(x), ramp, 6, .52, .8) for x in xs]; [s.fill({'round': lambda x: s.circ(x, 16, 4.6), 'cat': lambda x: s.path([(x - 5, 23), (x + (-4 if x < 32 else 4), 11), (x + 5, 19)]), 'long': lambda x: s.circ(x, 15, 3, 10, -8 if x < 32 else 8)}[ear](x), inner, 3, .5, .4, seam=0) for x in xs]
    m = s.fill(s.circ(32, y + 2, 25, 22.5), ramp, 18, .56, .85, .06)
    if cheeks: s.fill((s.circ(17, y + 11, 12, 10) | s.circ(47, y + 11, 12, 10)) & m, cheeks, 8, .66, .5, seam=0)
    if ear == 'flop': [s.fill(E(x), ramp, 6, .4, .8) for x in xs]
    if muz: s.fill(s.circ(32, y + 11, 11.5, 9), muz, 8, .66, .6, seam=0)
    [eye(s, x, ey) for x in (22, 42)]
    if nose: s.fill(s.path(['S', (27, y + 5), (37, y + 5), (32, y + 11)]), 'ink', 3, .34, .7, 0, .3, seam=0); s.tone(s.path(['S', (26, y + 15), (32, y + 13), (38, y + 15)], False, 1.6) | s.path([(32, y + 10), (32, y + 14)], False, 1.6), -.45)
    return m
@ico('🐻')
def bear(s): beast(s, 'leather', 'round', 'bone', 'skin')
@ico('🐯')
def tiger(s):
    m = beast(s, 'fire', 'round', 'snow', 'pink', cheeks='snow'); [s.fill(s.path(p) & m, 'ink', 2, .3, .3, seam=0) for p in ([(30, 12), (34, 12), (32, 24)], [(21, 14), (26, 13), (26, 22)], [(43, 14), (38, 13), (38, 22)], [(6, 34), (16, 36), (6, 38)], [(58, 34), (48, 36), (58, 38)], [(7, 43), (15, 43), (8, 47)], [(57, 43), (49, 43), (56, 47)])]
@ico('🐺')
def wolf(s): beast(s, 'stone', 'cat', 'snow', 'ink', cheeks='snow')
@ico('🦊')
def fox(s): beast(s, 'fire', 'cat', 'snow', 'ink', cheeks='snow')
@ico('🐰')
def rabbit(s): beast(s, 'snow', 'long', 'snow', 'pink'); s.fill(s.circ(32, 40, 3, 2.2), 'pink', 2, .5, .4, seam=0)
@ico('🐶')
def dog(s): beast(s, 'skin', 'flop', 'bone')
@ico('🐭')
def mouse(s): beast(s, 'stone', 'round', 'snow')
@ico('🐒')
def monkey(s): beast(s, 'wood', 'round', None, 'skin', False); s.fill(s.circ(32, 40, 17, 14) | s.circ(24, 30, 8) | s.circ(40, 30, 8), 'skin', 9, .64, .6, seam=0); [eye(s, x, 31) for x in (24, 40)]; s.tone(s.path(['S', (23, 44), (32, 48), (41, 44)], False, 2), -.4); s.tone(s.circ(29.5, 38, 1.4) | s.circ(34.5, 38, 1.4), -.35)
@ico('🐿')
def squir(s): beast(s, 'leather', 'cat', 'bone', 'skin')
@ico('🐗')
def boar(s): beast(s, 'wood', 'cat', None, 'pink', False); s.fill(s.circ(32, 45, 11, 8), 'pink', 6, .46, .7); s.tone(s.circ(28, 45, 2, 3) | s.circ(36, 45, 2, 3), -.35); [s.fill(s.path(['S', (x, 48), (x + d * 7, 44), (x + d * 6, 34), (x + d * 2, 42)]), 'bone', 3, .74, .6) for x, d in ((21, -1), (43, 1))]
@ico('🐏')
def ram(s):
    s.fill(s.path([(18, 20), (46, 20), (40, 56), (32, 61), (24, 56)]), 'bone', 10, .56, .8); [eye(s, x, 33, 2.6) for x in (24, 40)]; s.tone(s.path([(28, 52), (32, 55), (36, 52)], False, 2), -.4)
    for d in (-1, 1): s.fill(s.path(['S'] + [(32 + d * (18 + (15 - i * 1.0) * math.cos(math.radians(-150 + i * 42))), 26 + (15 - i * 1.0) * math.sin(math.radians(-150 + i * 42))) for i in range(10)], False, 7.4), 'gold', 4, .54, .9)
@ico('🦬')
def bison(s):
    [s.fill(s.path(['S', (32 + d * 16, 22), (32 + d * 28, 20), (32 + d * 27, 6), (32 + d * 23, 13), (32 + d * 14, 14)]), 'bone', 3, .66, .7) for d in (-1, 1)]; s.fill(s.circ(32, 24, 21, 17), 'wood', 12, .44, .9); s.fill(s.path(['S', (15, 26), (32, 20), (49, 26), (44, 48), (32, 60), (20, 48)]), 'wood', 12, .56, .8); [eye(s, x, 33, 2.8) for x in (22, 42)]; s.fill(s.circ(32, 48, 9, 6), 'ink', 5, .5, .7, seam=0)
@ico('🐸')
def frog(s): [s.fill(s.circ(x, 17, 11), 'leaf', 9, .6, .8) for x in (17, 47)]; s.fill(s.circ(32, 38, 28, 21), 'leaf', 16, .58, .85, .05); s.fill(s.circ(32, 46, 20, 11), 'slime', 8, .82, .3, seam=0); [(s.fill(s.circ(x, 17, 7), 'snow', 5, .76, .4, seam=0), eye(s, x, 18, 3.6)) for x in (17, 47)]; s.tone(s.path(['S', (14, 38), (32, 45), (50, 38)], False, 2.2), -.5); s.tone(s.circ(28, 32, 1.4) | s.circ(36, 32, 1.4), -.35)
@ico('🐜')
def ant(s):
    [s.fill(s.path([(a, 34), (b, c), (b + e, 58)], False, 3), 'ink', 1.4, .5, .5) for a, b, c, e in ((24, 14, 40, -4), (32, 30, 46, -4), (38, 48, 40, 5))]; s.fill(s.circ(15, 32, 12, 9.5), 'red', 9, .46, .9, 0, .2); s.fill(s.circ(32, 32, 7.6, 6.6), 'red', 6, .46, .9); s.fill(s.circ(48, 25, 10.5, 9.6), 'red', 8, .5, .9, 0, .2); eye(s, 51, 24, 2.6); [s.fill(s.path(['S', (50, 17), (a, 9), (a + 5, 4)], False, 2.6), 'ink', 1.4, .5, .5) for a in (47, 56)]
def bird(s, body, beak='gold', comb=None, y=0):
    if comb: s.fill(s.circ(26, 10, 5) | s.circ(34, 8, 6) | s.circ(41, 12, 5), comb, 4, .54, .8)
    s.fill(s.circ(30, 32, 23, 24), body, 16, .56, .85, .06); s.fill(s.path([(48, 26), (63, 34), (48, 41)]), beak, 4, .62, .8); eye(s, 39, 27, 3.8)
    if comb: s.fill(s.drop(50, 47, 5), comb, 4, .5, .8)
@ico('🐓')
def cock(s): bird(s, 'paper', 'gold', 'red')
@ico('🦅')
def eagle(s): bird(s, 'snow', 'gold'); s.tone(s.path([(31, 19), (47, 24)], False, 3), -.4); s.fill(s.path(['S', (7, 40), (20, 50), (36, 50), (50, 46), (44, 60), (12, 60)]), 'wood', 6, .5, .8)
@ico('🐣', '🐥', '🐤')
def chick(s): s.fill(s.circ(32, 27, 21), 'gold', 15, .66, .7); [eye(s, x, 25, 3.2) for x in (23, 41)]; s.fill(s.path([(26, 30), (38, 30), (32, 37)]), 'fire', 3, .6, .7); s.fill(s.path([(8, 36), (16, 43), (24, 36), (32, 43), (40, 36), (48, 43), (56, 36), (54, 52), (42, 61), (22, 61), (10, 52)]), 'bone', 14, .6, .8)
@ico('🐍')
def snake(s): s.fill(s.path(['S', (50, 58), (16, 58), (8, 48), (20, 40), (44, 42), (54, 34), (44, 26), (30, 26), (24, 18), (32, 9)], False, 10), 'leaf', 5, .56, .9); s.fill(s.circ(36, 11, 11, 8), 'leaf', 7, .62, .8); eye(s, 39, 9, 2.4); s.fill(s.path([(46, 12), (55, 13), (60, 9)], False, 2), 'red', 1, .56, .3); s.fill(s.path([(55, 13), (60, 17)], False, 2), 'red', 1, .56, .3)
@ico('🦇')
def bat(s): [s.fill(s.path([(32, 30), (32 + d * 10, 18), (32 + d * 30, 14), (32 + d * 27, 40), (32 + d * 20, 34), (32 + d * 14, 44), (32 + d * 8, 38)]), 'purple', 5, .42, .9) for d in (-1, 1)]; s.fill(s.path([(23, 24), (24, 9), (30, 17), (34, 17), (40, 9), (41, 24), (39, 46), (32, 54), (25, 46)]), 'purple', 8, .54, .8); [s.fill(s.circ(x, 27, 2.6), 'gold', 2, .8, .2, seam=0) for x in (28, 36)]
@ico('🐟')
def fish(s): s.fill(s.path([(46, 32), (62, 17), (59, 32), (62, 48)]), 'blue', 5, .48, .8); s.fill(s.path(['S', (4, 33), (18, 18), (36, 17), (50, 32), (36, 48), (18, 47)]), 'blue', 13, .58, .8, 0, .2); eye(s, 16, 29, 3.2); s.tone(s.path(['S', (26, 21), (30, 32), (26, 44)], False, 2), -.2); [s.tone(s.path(['S', (x, 25), (x + 3, 31), (x, 37)], False, 1.6), .18) for x in (34, 40)]
@ico('🐢')
def turtle(s): s.fill(s.circ(52, 38, 9, 8), 'slime', 7, .6, .8); eye(s, 55, 36, 2.2); [s.fill(s.circ(x, 52, 6, 7), 'slime', 5, .52, .8) for x in (18, 42)]; m = s.fill(s.circ(29, 38, 24, 22) & (s.Y < 48), 'leaf', 16, .54, .9, 0, .2); [s.tone(s.path(p, False, 2) & m, -.22) for p in ([(20, 20), (24, 33), (14, 46)], [(38, 20), (34, 33), (44, 46)], [(24, 33), (34, 33)])]
@ico('🦋')
def bfly(s): [s.fill(s.circ(32 + d * 16, 21, 14, 15, d * 24), 'blue', 9, .6, .8) for d in (-1, 1)]; [s.fill(s.circ(32 + d * 12, 45, 10, 11, d * -20), 'purple', 7, .56, .8) for d in (-1, 1)]; [s.tone(s.circ(32 + d * 18, 19, 5), .2) for d in (-1, 1)]; s.fill(s.circ(32, 33, 3.4, 18), 'ink', 3, .46, .6)
@ico('🐞')
def lady(s): s.fill(s.circ(32, 15, 13, 10), 'ink', 8, .46, .8); m = s.fill(s.circ(32, 37, 25, 23), 'red', 16, .54, .9, 0, .3); s.tone(s.path([(32, 14), (32, 60)], False, 2.4) & m, -.5); [s.tone(s.circ(x, y, 4.4) & m, -.55) for x, y in ((21, 28), (43, 28), (17, 43), (47, 43), (26, 51), (38, 51))]
@ico('🦀')
def crab(s): [s.fill(s.path([(18 + 0 * d, 40), (32 + d * 26, 44 + k), (32 + d * 27, 52 + k)], False, 3.6), 'red', 2, .46, .7) for d in (-1, 1) for k in (0, 7)]; [s.fill(s.circ(32 + d * 23, 20, 9) & ~s.path([(32 + d * 23, 20), (32 + d * 18, 8), (32 + d * 28, 8)]), 'red', 6, .56, .8) for d in (-1, 1)]; s.fill(s.circ(32, 42, 21, 15), 'red', 12, .56, .9, 0, .2); [eye(s, x, 35, 3) for x in (25, 39)]
@ico('🐾')
def paw(s): s.fill(s.path(['S', (32, 30), (45, 40), (49, 52), (40, 58), (32, 55), (24, 58), (15, 52), (19, 40)]), 'leather', 9, .56, .9, 0, .15); [s.fill(s.circ(x, y, 6.6, 8.6, r), 'leather', 6, .58, .9, 0, .15) for x, y, r in ((9, 32, -20), (22, 15, -8), (42, 15, 8), (55, 32, 20))]
@ico('🦴')
def bone(s): [s.fill(s.circ(x, y, 8.4), 'bone', 7, .64, .75) for x, y in ((45, 9), (55, 19), (9, 45), (19, 55))]; s.fill(s.path([(47, 17), (17, 47)], False, 11), 'bone', 5.5, .64, .8, seam=0)
@ico('🦷')
def tooth(s): s.fill(s.path(['S', (32, 13), (45, 6), (56, 14), (54, 32), (48, 46), (44, 60), (37, 56), (32, 42), (27, 56), (20, 60), (16, 46), (10, 32), (8, 14), (19, 6)]), 'bone', 11, .7, .7, .05, .15)
@ico('🪶')
def feather(s): m = s.fill(s.path(['S', (57, 5), (60, 20), (50, 38), (34, 50), (20, 52), (14, 44), (20, 28), (36, 12)]), 'leather', 9, .58, .8); s.tone(s.path([(60, 10), (54, 6), (44, 10), (52, 26)]) & m, .3); s.fill(s.path(['S', (52, 12), (30, 36), (6, 60)], False, 3), 'bone', 1.5, .76, .5, seam=0); [s.tone(s.path(p, False, 1.6) & m, -.25) for p in ([(38, 28), (24, 28)], [(32, 36), (18, 38)], [(42, 24), (54, 26)], [(34, 34), (46, 40)])]
@ico('🪽')
def wing(s): [s.fill(s.path(['S', (56, y0), (30, y0 + 1), (x, y1), (x + 10, y1 + 7), (40, y0 + 14), (56, y0 + 12)]), 'snow', 6, .6 + .05 * i, .8) for i, (x, y0, y1) in enumerate(((22, 40, 50), (12, 30, 38), (6, 19, 24), (6, 8, 8)))]
@ico('🎈')
def balloon(s): s.fill(s.circ(32, 26, 20, 23), 'red', 16, .56, .8, 0, .4)
def face(s, ramp='gold', eyes='dot', mouth='smile', brow=0, tear=0, extra=None):
    s.fill(s.circ(32, 32, 28), ramp, 18, .64, .75, .06, .15); K = lambda m: s.fill(m, 'ink', 1.6, .24, .2, seam=0); Q = lambda p, w=3.2: K(s.path(p, False, w))
    if eyes == 'dot': [eye(s, x, 27, 4) for x in (21, 43)]
    elif eyes == 'happy': [Q(['S', (x - 6, 28), (x, 22), (x + 6, 28)]) for x in (21, 43)]
    elif eyes == 'shut': [Q([(x - d * 6, 21), (x + d * 5, 26), (x - d * 6, 31)]) for x, d in ((20, 1), (44, -1))]
    elif eyes == 'x': [(Q([(x - 5, 22), (x + 5, 32)]), Q([(x + 5, 22), (x - 5, 32)])) for x in (21, 43)]
    elif eyes == 'wide': [(s.fill(s.circ(x, 26, 7.4), 'snow', 4, .8, .3, seam=0), eye(s, x, 27, 2.6)) for x in (21, 43)]
    elif eyes == 'cool': s.fill(s.box(8, 20, 22, 13, 5) | s.box(34, 20, 22, 13, 5) | s.box(26, 21, 12, 4, 1), 'ink', 5, .42, .9, 0, .3)
    if brow: [Q([(x - d * 7, 17 - 3 * brow), (x + d * 6, 17 + 3 * brow)]) for x, d in ((20, 1), (44, -1))]
    if mouth == 'smile': Q(['S', (18, 40), (32, 49), (46, 40)])
    elif mouth == 'grin': K(s.path(['S', (16, 38), (48, 38), (42, 51), (32, 54), (22, 51)])); s.fill(s.box(20, 38, 24, 5, 1), 'snow', 1, .86, .1, seam=0)
    elif mouth == 'flat': Q([(22, 44), (42, 44)])
    elif mouth == 'sad': Q(['S', (20, 48), (32, 41), (44, 48)])
    elif mouth == 'o': K(s.circ(32, 45, 6.5, 8.5))
    elif mouth == 'wavy': Q(['S', (17, 45), (22, 42), (27, 46), (32, 42), (37, 46), (42, 42), (47, 45)])
    elif mouth == 'yum': Q(['S', (18, 39), (32, 47), (46, 39)]); s.fill(s.circ(42, 47, 5, 6), 'red', 4, .62, .6, seam=0)
    if tear: s.fill(s.drop(50, 40, 6), 'blue', 5, .62, .7)
    if extra: extra(s)
D['😊'] = lambda s: face(s, eyes='happy'); D['😆'] = lambda s: face(s, eyes='shut', mouth='grin'); D['😎'] = lambda s: face(s, eyes='cool'); D['😋'] = lambda s: face(s, eyes='happy', mouth='yum'); D['😣'] = lambda s: face(s, eyes='shut', mouth='wavy'); D['😖'] = D['😣']; D['😱'] = lambda s: face(s, 'sky', 'wide', 'o'); D['😨'] = lambda s: face(s, 'sky', 'wide', 'sad'); D['😵'] = lambda s: face(s, eyes='x', mouth='o'); D['🤔'] = lambda s: face(s, eyes='dot', mouth='flat', brow=-.5); D['🥱'] = lambda s: face(s, eyes='happy', mouth='o', tear=1); D['😡'] = lambda s: face(s, 'red', 'dot', 'sad', 1); D['😤'] = lambda s: face(s, 'gold', 'shut', 'flat', 1); D['🤕'] = lambda s: face(s, mouth='sad', extra=lambda s: s.fill(s.path([(4, 20), (44, 2), (54, 10), (6, 32)]) & s.circ(32, 32, 28.5), 'bone', 4, .74, .4))
D['😴'] = lambda s: face(s, eyes='happy', mouth='o')
@ico('🫠')
def melt(s): s.fill(s.path(['S', (2, 60), (6, 53), (12, 48), (10, 28), (20, 10), (36, 6), (50, 14), (54, 32), (52, 48), (60, 54), (62, 60)]), 'slime', 13, .58, .85, .06, .2); [eye(s, x, 30, 3.8) for x in (23, 41)]; s.tone(s.path(['S', (22, 43), (32, 47), (42, 41)], False, 2.6), -.55); s.tone(s.circ(22, 17, 4.6, 3, -30), .3)
def devil(s, r='purple'): [s.fill(s.path(['S', (32 + d * 12, 14), (32 + d * 26, 3), (32 + d * 25, 22)]), r, 4, .5, .8) for d in (-1, 1)]; face(s, r, 'dot', 'grin', 1)
D['😈'] = devil; D['👿'] = lambda s: ([s.fill(s.path(['S', (32 + d * 12, 14), (32 + d * 26, 3), (32 + d * 25, 22)]), 'purple', 4, .5, .8) for d in (-1, 1)], face(s, 'purple', 'dot', 'sad', 1))
@ico('👹')
def oni(s): [s.fill(s.path(['S', (32 + d * 12, 16), (32 + d * 18, 2), (32 + d * 26, 14)]), 'bone', 4, .66, .8) for d in (-1, 1)]; face(s, 'red', 'wide', None, 1); s.fill(s.path(['S', (14, 40), (50, 40), (44, 53), (32, 56), (20, 53)]), 'ink', 3, .3, .3); [s.fill(s.path([(x - 4, 40), (x + 4, 40), (x, 50)]), 'bone', 2, .8, .4, seam=0) for x in (21, 43)]
@ico('💀', '☠')
def skull(s): s.fill(s.path(['S', (32, 4), (50, 10), (58, 27), (53, 42), (45, 47), (44, 59), (20, 59), (19, 47), (11, 42), (6, 27), (14, 10)]), 'bone', 15, .64, .8, .06, .15); [s.fill(s.circ(x, 31, 7.4, 8), 'ink', 3, .26, .3, seam=0) for x in (21, 43)]; s.fill(s.path([(32, 38), (36, 46), (28, 46)]), 'ink', 2, .26, .2, seam=0); [s.tone(s.path([(x, 51), (x, 60)], False, 1.8), -.45) for x in (26, 32, 38)]
@ico('👻')
def ghost(s): s.fill(s.path(['S', (32, 3), (50, 11), (56, 30), (57, 58), (57, 58), (47, 52), (40, 60), (32, 52), (24, 60), (17, 52), (7, 58), (7, 58), (8, 30), (14, 11)]), 'snow', 14, .72, .7, .06); [eye(s, x, 27, 4) for x in (23, 41)]; s.fill(s.circ(32, 39, 5, 6), 'ink', 2, .3, .2, seam=0)
@ico('🧟')
def zombie(s): face(s, 'slime', 'wide', 'wavy')
@ico('🗿')
def moai(s): s.fill(s.path(['S', (18, 8), (44, 5), (50, 24), (47, 34), (50, 48), (44, 60), (20, 60), (14, 40)]), 'stone', 11, .54, .9); s.tone(s.path([(20, 22), (48, 20)], False, 5), -.3); s.fill(s.path(['S', (34, 22), (42, 24), (46, 38), (32, 39)]), 'stone', 5, .64, .8); s.tone(s.path([(28, 48), (46, 47)], False, 3), -.3)
# ── 자연 ──
def leafs(s, x, y, a, l, w, ramp='leaf'): u, v = math.cos(math.radians(a)), math.sin(math.radians(a)); q = lambda p, b: (x + u * p - v * b, y + v * p + u * b); m = s.fill(s.path(['S', q(0, 0), q(l * .4, -w), q(l * .85, -w * .5), q(l, 0), q(l * .85, w * .5), q(l * .4, w)]), ramp, 6, .58, .8); s.tone(s.path([q(0, 0), q(l * .9, 0)], False, 1.6), -.2); return m
@ico('🌱')
def sprout(s): s.fill(s.path(['S', (32, 60), (33, 44), (32, 32)], False, 5), 'leaf', 2.4, .5, .7); leafs(s, 32, 34, 205, 27, 11); leafs(s, 32, 32, -38, 30, 12); s.fill(s.path(['S', (12, 60), (32, 52), (52, 60)]), 'earth', 6, .5, .7)
@ico('🌿')
def herb(s): s.fill(s.path(['S', (12, 60), (26, 40), (46, 10)], False, 4), 'leaf', 2, .5, .7); [leafs(s, x, y, a, l, 7) for x, y, a, l in ((20, 48, 200, 17), (22, 46, 20, 20), (29, 36, 190, 20), (30, 34, 14, 22), (37, 24, 185, 18), (38, 22, 5, 18), (45, 12, -60, 14))]
@ico('🌳')
def tree(s): s.fill(s.path([(27, 38), (37, 38), (41, 61), (23, 61)]), 'wood', 5, .54, .9); s.fill(s._m(lambda c: [c.arc(x, y, r, 0, 7) or c.fill() for x, y, r in ((18, 30, 14), (46, 30, 14), (32, 19, 16), (32, 34, 14))]), 'leaf', 13, .56, .9, .1); [s.tone(s.circ(x, y, 5, 3), .14) for x, y in ((24, 14), (14, 26), (40, 24))]
@ico('🌸')
def flower(s): [s.fill(s.circ(*P(32, 32, 17, a), 12.5, 11, a), 'pink', 8, .66, .7) for a in range(-90, 270, 72)]; s.fill(s.circ(32, 32, 7.4), 'gold', 5, .66, .7); [s.tone(s.path([P(32, 32, 9, a), P(32, 32, 16, a)], False, 1.6), -.22) for a in range(-90, 270, 72)]
@ico('🍁', '🍂')
def maple(s): s.fill(s.path([(32, 3), (39, 15), (48, 11), (46, 24), (61, 24), (54, 36), (58, 42), (38, 46), (34, 48), (34, 62), (30, 62), (30, 48), (26, 46), (6, 42), (10, 36), (3, 24), (18, 24), (16, 11), (25, 15)]), 'fire', 6, .5, .8, .1); [s.tone(s.path([(32, 46), q], False, 1.6), .2) for q in ((32, 14), (50, 28), (14, 28))]
@ico('🍄')
def mush(s): s.fill(s.path(['S', (22, 34), (42, 34), (45, 56), (32, 61), (19, 56)]), 'bone', 9, .64, .7); m = s.fill(s.path(['S', (4, 36), (8, 18), (32, 4), (56, 18), (60, 36), (32, 41)]), 'red', 13, .54, .9, .05, .2); [s.fill(s.circ(x, y, r, r * .85) & m, 'snow', 3, .74, .4, seam=0) for x, y, r in ((22, 18, 6), (42, 16, 4.6), (48, 30, 5), (30, 32, 4.4), (12, 30, 3.6))]
@ico('🌵')
def cactus(s): s.fill(s.path([(48, 40), (54, 36), (54, 22)], False, 8), 'leaf', 4, .5, .9); s.fill(s.path([(16, 44), (10, 40), (10, 28)], False, 8), 'leaf', 4, .54, .9); s.fill(s.box(9, 40, 14, 8, 4) | s.box(42, 36, 14, 8, 4), 'leaf', 4, .5, .8, seam=0); s.fill(s.box(22, 5, 20, 55, 10), 'leaf', 9, .56, .9); [s.tone(s.path([(x, 10), (x, 58)], False, 1.6), -.16) for x in (28, 36)]; s.fill(s.circ(32, 6, 5), 'pink', 4, .66, .6)
@ico('🌰')
def chestnut(s): s.fill(s.path(['S', (32, 5), (40, 14), (56, 24), (58, 42), (48, 52), (32, 54), (16, 52), (6, 42), (8, 24), (24, 14)]), 'leather', 14, .52, .9, 0, .35); s.fill(s.path(['S', (7, 42), (32, 38), (57, 42), (50, 55), (32, 59), (14, 55)]), 'paper', 6, .56, .7, seam=0)
@ico('🥥')
def coconut(s): s.fill(s.circ(32, 33, 27), 'wood', 16, .5, .9); [s.fill(s.circ(x, y, 4, 4.8), 'ink', 2, .26, .3, seam=0) for x, y in ((24, 22), (40, 22), (32, 34))]
@ico('🍑')
def peach(s): s.fill(s.path(['S', (32, 14), (48, 11), (60, 26), (56, 44), (42, 57), (32, 61), (22, 57), (8, 44), (4, 26), (16, 11)]), 'pink', 17, .62, .75, 0, .2); s.tone(s.path(['S', (32, 14), (38, 30), (34, 56)], False, 2.2), -.2); s.tone(s.circ(46, 36, 11, 15), .04); leafs(s, 32, 15, -28, 26, 8); leafs(s, 32, 15, 205, 20, 7)
@ico('🍙')
def onigiri(s): s.fill(s.path(['S', (32, 5), (42, 12), (59, 46), (53, 58), (11, 58), (5, 46), (22, 12)]), 'snow', 12, .74, .7); s.fill(s.box(21, 40, 22, 19, 1), 'jade', 3, .18, .4)
@ico('🌾')
def wheat(s): s.fill(s.path(['S', (20, 61), (28, 40), (44, 12)], False, 3), 'gold', 1.6, .5, .5); [leafs(s, 24 + i * 5, 46 - i * 8, a, 15, 5, 'gold') for i in range(4) for a in (-110, 10)]; leafs(s, 43, 13, -60, 14, 5, 'gold')
@ico('🌊')
def wave(s): s.fill(s.path(['S', (3, 60), (3, 40), (14, 18), (36, 8), (54, 16), (58, 28), (50, 24), (42, 27), (40, 36), (48, 46), (61, 50), (61, 60)]), 'blue', 12, .5, .8); s.fill(s.path(['S', (14, 20), (36, 9), (54, 17), (58, 28), (49, 21), (38, 19), (26, 24)]), 'snow', 4, .78, .5, seam=0); s.tone(s.path(['S', (10, 52), (16, 34), (30, 26)], False, 3), .2); s.tone(s.path(['S', (22, 56), (26, 42), (34, 36)], False, 3), .18)
@ico('⛰', '🏔')
def mount(s): s.fill(s.path([(2, 58), (22, 18), (34, 40), (44, 24), (62, 58)]), 'stone', 8, .52, .9, .1); s.tone(s.path([(22, 18), (34, 40), (28, 58), (20, 58), (24, 38)]), -.16); s.fill(s.path([(22, 17), (31, 34), (25, 30), (21, 36), (17, 29), (13, 34)]), 'snow', 3, .8, .4, seam=0)
@ico('🌋')
def volcano(s): s.fill(s.path([(3, 60), (22, 26), (42, 26), (61, 60)]), 'stone', 8, .46, .9, .1); s.fill(s.path(['S', (22, 24), (32, 28), (42, 24), (46, 42), (40, 38), (36, 52), (31, 38), (26, 46), (23, 36)]), 'fire', 4, .6, .6, seam=0); s.fill(s._m(lambda c: [c.arc(x, y, r, 0, 7) or c.fill() for x, y, r in ((24, 12, 7), (34, 8, 7), (42, 14, 6))]), 'iron', 6, .6, .8); [s.fill(s.circ(x, y, 2.6), 'fire', 2, .74, .4) for x, y in ((14, 18), (52, 20), (33, 20))]
@ico('🏜')
def desert(s): s.fill(s.circ(46, 16, 10), 'fire', 8, .66, .5); s.fill(s.path(['S', (2, 60), (6, 42), (24, 32), (44, 42), (62, 38), (62, 60)]), 'gold', 10, .6, .7, .1); s.tone(s.path(['S', (24, 32), (30, 44), (22, 60), (44, 60), (40, 42)]), -.14)
@ico('🪨')
def rock(s): s.fill(s.path([(6, 48), (10, 28), (24, 12), (42, 9), (56, 24), (61, 44), (52, 57), (16, 58)]), 'stone', 10, .5, .9, .06); s.tone(s.path([(24, 12), (42, 9), (38, 24), (20, 27)]), .16); s.tone(s.path([(38, 24), (56, 24), (61, 44), (42, 46)]), -.13); s.tone(s.path([(20, 27), (24, 46)], False, 1.6) | s.path([(38, 24), (42, 46)], False, 1.6), -.16)
@ico('🕳')
def hole(s): s.fill(s.circ(32, 38, 28, 15), 'earth', 5, .5, .6); s.fill(s.circ(32, 39, 22, 11), 'black', 6, .3, .3, seam=0)
@ico('☄')
def comet(s): s.fill(s.path([(62, 2), (44, 48), (14, 18)]), 'fire', 8, .54, .6); s.fill(s.path([(56, 8), (40, 44), (20, 24)]), 'fire', 6, .76, .4, seam=0); s.fill(s.circ(22, 42, 18), 'earth', 12, .56, .9); [s.tone(s.circ(x, y, 3.4), -.16) for x, y in ((16, 38), (28, 46), (20, 52))]
@ico('🌍', '🌏', '🌎', '🌐')
def globe(s): s.fill(s.path(['S'] + [P(32, 28, 27.5, a) for a in range(-60, 121, 20)], False, 4), 'gold', 2, .58, .8); m = s.fill(s.circ(30, 28, 22), 'blue', 18, .56, .75, 0, .2); [s.fill(s.path(['S'] + p) & m, 'leaf', 6, .6, .6, seam=0) for p in ([(12, 16), (24, 9), (30, 14), (26, 24), (18, 27), (20, 36), (12, 34)], [(34, 14), (44, 14), (50, 24), (44, 30), (40, 42), (33, 38), (31, 26)])]; s.fill(s.box(30, 53, 6, 5, 1), 'gold', 2, .5, .6); s.fill(s.box(18, 57, 28, 5, 2.5), 'wood', 2.4, .6, .8)
# ── 물건 ──
@ico('🧬')
def dna(s):
    n = 40; A = [(32 + 17 * math.sin(i / n * 2.1 * math.pi + .3), 4 + 56 * i / n) for i in range(n + 1)]; B = [(64 - x, y) for x, y in A]
    for i in range(3, n, 5):
        if abs(A[i][0] - 32) > 6: s.fill(s.path([A[i], B[i]], False, 3.6), ('gold', 'leaf', 'fire', 'sky')[i // 5 % 4], 1.8, .62, .6, seam=0)
    s.fill(s.path(['S'] + B[::4], False, 7), 'pink', 3.6, .56, .9); s.fill(s.path(['S'] + A[::4], False, 7), 'blue', 3.6, .58, .9)
    for a, b in ((9, 21), ): s.fill(s.path(['S'] + B[a:b:3], False, 7), 'pink', 3.6, .56, .9)
@ico('📣', '📢')
def mega(s): s.fill(s.path([(20, 40), (30, 40), (33, 58), (24, 58)]), 'red', 3, .46, .8); s.fill(s.path([(8, 24), (50, 6), (50, 52), (8, 42)]), 'red', 9, .56, .9, .1, .1); s.fill(s.circ(50, 29, 7, 24), 'gold', 5, .62, .8); s.fill(s.circ(50, 29, 3.4, 17), 'red', 3, .28, .4, seam=0); s.fill(s.box(4, 24, 8, 18, 3), 'gold', 3, .6, .8)
@ico('🧿')
def amulet(s): s.fill(s.circ(32, 32, 28), 'blue', 14, .44, .8, 0, .3); s.fill(s.circ(32, 32, 18), 'snow', 6, .76, .4, seam=0); s.fill(s.circ(32, 32, 11.5), 'sky', 5, .56, .4, seam=0); s.fill(s.circ(32, 32, 5.4), 'ink', 2, .22, .2, seam=0)
@ico('🧪', '⚗')
def potion(s): s.fill(s.box(25, 4, 14, 22, 2), 'sky', 5, .66, .8); m = s.fill(s.circ(32, 40, 21), 'sky', 14, .66, .7, 0, .3); s.fill(s.circ(32, 40, 17.4) & (s.Y > 34), 'leaf', 12, .62, .7, 0, .2, seam=0); s.tone(s.circ(32, 35, 16, 3), .2); [s.fill(s.circ(x, y, r), 'slime', 2, .84, .4, seam=0) for x, y, r in ((26, 45, 3), (38, 48, 2.2), (35, 41, 1.8))]; s.fill(s.box(24, 2, 16, 8, 2), 'wood', 3, .62, .8); s.tone(s.circ(21, 32, 3, 6, 30), .3)
@ico('🔮')
def orb(s): s.fill(s.path(['S', (12, 58), (18, 48), (46, 48), (52, 58), (32, 62)]), 'gold', 5, .54, .9); s.fill(s.circ(32, 29, 25), 'purple', 20, .54, .75, 0, .35); s.tone(s.path(['S', (18, 36), (28, 28), (38, 34), (46, 26)], False, 4), .16); s.fill(s.star(38, 38, 6, 4, .34), 'gold', 2, .86, .2, seam=0)
def flag(s, c): s.fill(s.path(['S', (17, 7), (32, 4), (44, 11), (59, 7), (59, 7), (56, 22), (59, 37), (59, 37), (44, 41), (32, 34), (17, 37)]), c, 8, .58, .9); s.tone(s.path(['S', (32, 4), (36, 20), (32, 34), (44, 41), (46, 24), (44, 11)]), -.14); s.fill(s.box(11, 4, 6, 57, 3), 'wood', 2.6, .56, .9); s.fill(s.circ(14, 5, 4.4), 'gold', 3, .64, .8)
D['🏳'] = lambda s: flag(s, 'snow'); D['🚩'] = lambda s: flag(s, 'red')
@ico('⛓', '🔗')
def chain(s): [s.fill(s.path(['S'] + [(x + 9 * math.cos(math.radians(a)) * .7071 - 13 * math.sin(math.radians(a)) * -.7071, y + 9 * math.cos(math.radians(a)) * .7071 + 13 * math.sin(math.radians(a)) * .7071 * -1) for a in range(0, 360, 30)], True, 6), 'steel', 3, .5, .9) for x, y in ((17, 47), (47, 17), (32, 32))]
@ico('🩹')
def bandaid(s): m = s.fill(s.path([(13, 51), (51, 13)], False, 21), 'skin', 6, .64, .7); q = s.path([(24, 40), (40, 24)], False, 21, 0); s.fill(q & m, 'bone', 4, .7, .4); [s.tone(s.circ(x, y, 1.5), -.35) for x, y in ((32, 32), (26, 32), (32, 38), (38, 32), (32, 26))]
@ico('🛒')
def cart(s): s.fill(s.path([(3, 9), (13, 9), (22, 44), (54, 44)], False, 4.6), 'steel', 2.2, .56, .8); m = s.fill(s.path([(14, 15), (60, 15), (54, 38), (21, 38)]), 'gold', 5, .6, .8, .1); [s.tone(s.path([(x, 16), (x * .84 + 6, 37)], False, 1.8) & m, -.24) for x in (25, 35, 45, 54)]; s.tone(s.path([(16, 26), (58, 26)], False, 1.8) & m, -.24); [s.fill(s.circ(x, 54, 5.6), 'iron', 4, .5, .9) for x in (26, 49)]
@ico('💾')
def disk(s): s.fill(s.path([(6, 6), (50, 6), (58, 14), (58, 58), (6, 58)]), 'blue', 5, .52, .8, .08); s.fill(s.box(17, 6, 27, 18, 1), 'steel', 3, .66, .7); s.fill(s.box(34, 9, 6, 12, 1), 'ink', 1, .36, .2, seam=0); s.fill(s.box(13, 33, 38, 25, 1), 'paper', 3, .76, .4); [s.tone(s.path([(18, y), (46, y)], False, 1.8), -.3) for y in (40, 47)]
@ico('🎺', '📯')
def trumpet(s): s.fill(s.path(['S', (6, 44), (24, 36), (40, 28)], False, 6), 'gold', 3, .56, .9); s.fill(s.path(['S', (34, 28), (46, 18), (52, 6), (62, 30), (50, 32), (40, 38)]), 'gold', 7, .6, .9, 0, .25); s.fill(s.ring(24, 42, 9, 4.6, 7), 'gold', 2.2, .54, .8); [s.fill(s.box(x, 22, 5, 14, 2), 'gold', 2, .66, .7) for x in (18, 26)]; s.fill(s.circ(6, 45, 4), 'gold', 3, .6, .8)
@ico('🏮')
def lantern(s): s.fill(s.path([(32, 2), (32, 10)], False, 3), 'gold', 1.4, .56, .5); m = s.fill(s.circ(32, 31, 24, 19), 'red', 15, .58, .85, 0, .2); [s.tone(s.ring(32, 31, r, 1.8, 19) & m, -.2) for r in (8, 17)]; s.fill(s.circ(32, 31, 7, 11), 'fire', 6, .82, .3, seam=0); [s.fill(s.box(20, y, 24, 6, 2), 'gold', 3, .6, .8) for y in (8, 48)]; s.fill(s.path([(32, 54), (32, 63)], False, 5), 'gold', 2, .6, .6)
def speaker(s, on=True):
    s.fill(s.path([(4, 23), (15, 23), (31, 8), (31, 56), (15, 41), (4, 41)]), 'steel', 6, .58, .9, .08)
    if on: [s.fill(s.path(['S'] + [P(28, 32, r, a) for a in range(-42, 43, 14)], False, 4.6), 'gold', 2.2, .64, .7) for r in (13, 22, 31)]
    else: [s.fill(s.path([(40, 32 - 10 * d), (59, 32 + 10 * d)], False, 6), 'red', 3, .56, .8) for d in (1, -1)]
D['🔊'] = speaker; D['🔇'] = lambda s: speaker(s, False)
@ico('📡')
def dish(s): s.fill(s.path([(18, 60), (30, 38), (42, 60)]), 'iron', 4, .5, .8); s.fill(s.path(['S', (8, 12), (16, 34), (34, 48), (52, 48), (38, 38), (22, 26)]), 'steel', 7, .6, .9); s.fill(s.circ(31, 30, 26, 9, 42), 'snow', 7, .66, .7); s.fill(s.path([(31, 30), (48, 14)], False, 3), 'iron', 1.6, .5, .6); s.fill(s.circ(49, 13, 5), 'red', 4, .6, .8, 0, .4)
@ico('🎉', '🎊')
def party(s): s.fill(s.path([(5, 60), (20, 24), (41, 45)]), 'gold', 8, .6, .9); [s.tone(s.path([(14 + i * 6, 40 - i * 3), (24 + i * 5, 52 - i * 2)], False, 3), -.24) for i in range(2)]; s.fill(s.circ(30.5, 34.5, 15, 5, 45), 'fire', 4, .4, .4, seam=0); [s.fill(s.circ(x, y, 3.4), c, 3, .62, .7) for x, y, c in ((28, 10, 'red'), (46, 8, 'jade'), (58, 22, 'pink'), (56, 42, 'blue'), (40, 20, 'purple'))]; s.fill(s.path(['S', (36, 28), (46, 28), (48, 18), (58, 12)], False, 3.4), 'pink', 1.6, .64, .6); s.fill(s.star(50, 32, 6, 5, .5), 'gold', 2, .76, .5)
@ico('🎵', '🎶', '♪', '♬')
def note(s): s.fill(s.path([(23, 9), (56, 3), (56, 15), (23, 21)]), 'gold', 4, .62, .8); [s.fill(s.box(x, y, 5.4, h, 1), 'gold', 2.6, .58, .8, seam=0) for x, y, h in ((22, 10, 40), (51, 5, 38))]; [s.fill(s.circ(x, y, 10, 7.6, -18), 'gold', 6, .6, .9, 0, .3) for x, y in ((18, 51), (47, 44))]
@ico('🧩')
def puzzle(s): s.fill((s.box(6, 18, 40, 40, 3) | s.circ(26, 13, 8) | s.circ(51, 38, 8)) & ~s.circ(26, 57, 7) & ~s.circ(7, 38, 7), 'leaf', 6, .56, .9)
@ico('📍', '📌')
def pin(s): s.fill(s.circ(32, 58, 9, 3.4), 'ink', 2, .3, .2, seam=0); s.fill(s.path(['S', (32, 60), (24, 44), (12, 30), (14, 12), (32, 3), (50, 12), (52, 30), (40, 44)]), 'red', 13, .54, .85, 0, .3); s.fill(s.circ(32, 23, 8.4), 'snow', 5, .76, .5)
@ico('📋')
def clip(s): s.fill(s.box(9, 8, 46, 53, 3), 'wood', 4, .54, .8); s.fill(s.box(14, 14, 36, 42, 1), 'paper', 3, .76, .4); [s.tone(s.path([(20, y), (44, y)], False, 2), -.34) for y in (26, 34, 42, 49)]; s.fill(s.box(20, 4, 24, 13, 4), 'steel', 4, .6, .9)
@ico('📝', '📄')
def memo(s): s.fill(s.path([(8, 5), (44, 5), (54, 15), (54, 60), (8, 60)]), 'paper', 3, .74, .5); s.fill(s.path([(44, 5), (54, 15), (44, 15)]), 'paper', 2, .5, .4); [s.tone(s.path([(15, y), (46, y)], False, 2), -.34) for y in (24, 32, 40, 48)]; s.fill(s.path([(28, 50), (54, 24)], False, 7), 'gold', 3, .6, .9); s.fill(s.path([(22, 57), (25, 46), (32, 53)]), 'bone', 2, .6, .5)
@ico('✏')
def pencil(s): s.fill(s.path([(16, 48), (52, 12)], False, 12, 0), 'gold', 5, .6, .95); s.fill(s.path([(4, 60), (11, 42), (22, 53)]), 'bone', 4, .64, .7); s.fill(s.path([(4, 60), (6.5, 53), (11, 57.5)]), 'ink', 2, .3, .3, seam=0); s.fill(s.path([(48, 8), (54, 3), (61, 10), (56, 16)]), 'pink', 3, .6, .7)
@ico('📊')
def chart(s): s.fill(s.box(4, 5, 56, 54, 4), 'paper', 4, .72, .5); [s.fill(s.box(x, y, 10, 52 - y, 1), c, 3, .58, .8) for x, y, c in ((12, 32, 'blue'), (27, 16, 'red'), (42, 24, 'leaf'))]
@ico('🗑')
def trash(s): s.fill(s.path([(12, 18), (52, 18), (48, 61), (16, 61)]), 'steel', 7, .54, .9, .08); [s.tone(s.path([(x, 25), (32 + (x - 32) * .86, 54)], False, 2.4), -.22) for x in (22, 32, 42)]; s.fill(s.box(7, 10, 50, 9, 3), 'steel', 4, .64, .8); s.fill(s.box(24, 4, 16, 8, 3), 'steel', 3, .56, .7)
@ico('🎒')
def bag(s): s.fill(s.ring(32, 12, 9, 4.4), 'leather', 2, .5, .7); s.fill(s.path(['S', (12, 58), (9, 34), (16, 14), (32, 9), (48, 14), (55, 34), (52, 58), (32, 61)]), 'red', 13, .52, .85, .06); s.fill(s.box(16, 36, 32, 22, 5), 'red', 5, .6, .8); s.fill(s.box(16, 35, 32, 6, 2), 'leather', 2, .5, .6); s.fill(s.box(28, 34, 8, 11, 2), 'gold', 3, .64, .8)
@ico('💢')
def anger(s): [s.fill(s.path(['S', P(32, 32, 27, a - 24), P(32, 32, 12, a - 14), P(32, 32, 12, a + 14), P(32, 32, 27, a + 24)], False, 7), 'red', 3.4, .56, .8) for a in (45, 135, 225, 315)]
@ico('🪤')
def trap(s): s.fill(s.path([(4, 44), (46, 30), (61, 46), (18, 61)]), 'wood', 5, .56, .8); s.fill(s.path([(18, 48), (24, 20), (44, 14), (48, 40)], False, 4), 'steel', 2, .6, .8); s.fill(s.path([(26, 50), (36, 40), (42, 48)]), 'gold', 4, .68, .7)
@ico('👢')
def boot(s): s.fill(s.path(['S', (18, 6), (42, 6), (41, 30), (44, 38), (58, 44), (61, 54), (56, 57), (16, 57), (13, 50), (17, 34)]), 'leather', 9, .56, .95, .06, .1); s.fill(s.path(['S', (13, 55), (60, 53), (61, 58), (58, 61), (15, 61)]), 'wood', 3, .42, .7); s.fill(s.path(['S', (15, 4), (45, 4), (45, 14), (15, 14)]), 'gold', 4, .64, .9, 0, .2); [s.tone(s.path([(22, y), (38, y + 2)], False, 2), -.2) for y in (22, 29)]; s.fill(s.path(['S', (17, 22), (6, 14), (2, 20), (7, 26), (3, 30), (10, 34), (18, 32)]), 'snow', 3, .74, .7)
def arrow(s, rot, c='jade'):
    q = [(32, 4), (56, 30), (42, 30), (42, 60), (22, 60), (22, 30), (8, 30)]
    for _ in range(rot): q = [(64 - y, x) for x, y in q]
    s.fill(s.path(q), c, 6, .58, .9, .06, .1)
D['⬆'] = lambda s: arrow(s, 0); D['➡'] = lambda s: arrow(s, 1); D['⬇'] = lambda s: arrow(s, 2); D['⬅'] = lambda s: arrow(s, 3)
def plus(s, c, v=True): s.fill(s.box(6, 23, 52, 18, 4) | (s.box(23, 6, 18, 52, 4) if v else s.box(6, 23, 5, 5, 1)), c, 7, .6, .9, .06, .1)
D['➕'] = lambda s: plus(s, 'leaf'); D['✚'] = lambda s: plus(s, 'leaf'); D['➖'] = lambda s: plus(s, 'red', False)
@ico('⚖')
def scale(s): s.fill(s.box(29.5, 8, 5, 48, 2), 'gold', 2.4, .56, .9); s.fill(s.box(18, 54, 28, 7, 3), 'gold', 3, .56, .8); s.fill(s.path([(8, 14), (56, 14)], False, 4.4), 'gold', 2, .64, .8); [(s.fill(s.path([(x, 14), (x - 8, 36), (x + 8, 36)], True, 1.6), 'gold', 1, .5, .3), s.fill(s.path(['S', (x - 11, 35), (x + 11, 35), (x + 6, 44), (x - 6, 44)]), 'gold', 4, .62, .8)) for x in (13, 51)]; s.fill(s.circ(32, 7, 4.6), 'red', 3, .58, .8, 0, .4)
@ico('👤', '👥')
def user(s): s.fill(s.path(['S', (6, 61), (10, 44), (22, 37), (42, 37), (54, 44), (58, 61)]), 'blue', 11, .54, .85); s.fill(s.circ(32, 21, 15.5, 17), 'skin', 12, .62, .75); s.fill(s.path(['S', (16, 22), (18, 8), (32, 2), (46, 8), (48, 22), (40, 14), (26, 14)]), 'wood', 6, .5, .9)
@ico('📱', '📲', '📳')
def phone(s): s.fill(s.box(15, 2, 34, 60, 6), 'iron', 5, .5, .9); s.fill(s.box(19, 9, 26, 42, 1), 'blue', 3, .62, .4, .2, seam=0); s.tone(s.path([(19, 9), (34, 9), (19, 34)]), .16); s.fill(s.circ(32, 56, 2.6), 'steel', 2, .7, .4, seam=0)
@ico('🫧')
def bubble(s): [(s.fill(s.circ(x, y, r), 'sky', r * .8, .7, .7, 0, .3), s.tone(s.circ(x, y, r * .62), .1)) for x, y, r in ((24, 38, 20), (47, 18, 13), (52, 48, 8))]
@ico('🗺')
def mapi(s): s.fill(s.path([(3, 12), (22, 6), (42, 13), (61, 7), (61, 52), (42, 58), (22, 51), (3, 57)]), 'paper', 4, .7, .6); s.tone(s.path([(22, 6), (42, 13), (42, 58), (22, 51)]), -.12); [s.fill(s.path(['S'] + p), 'leaf', 4, .6, .5, seam=0) for p in ([(8, 18), (18, 14), (26, 20), (20, 32), (10, 30)], [(38, 34), (52, 28), (56, 42), (46, 50), (36, 46)])]; [s.fill(s.path([(x, y), (x + 4, y + d)], False, 2.6), 'red', 1.2, .5, .3, seam=0) for x, y, d in ((22, 38, 2), (29, 38, -4), (35, 30, -5), (41, 21, -3))]; s.fill(s.path([(46, 12), (54, 20)], False, 4) | s.path([(54, 12), (46, 20)], False, 4), 'red', 2, .54, .6, seam=0)
@ico('🏺')
def jar(s): [s.fill(s.ring(32 + d * 16, 24, 8, 4, 9), 'fire', 2, .4, .7) for d in (-1, 1)]; m = s.fill(s.path(['S', (22, 5), (42, 5), (39, 14), (50, 26), (50, 42), (40, 60), (24, 60), (14, 42), (14, 26), (25, 14)]), 'leather', 13, .58, .9, 0, .15); s.fill(s.box(8, 28, 48, 9, 0) & m, 'gold', 3, .62, .6, seam=0)
@ico('🎓')
def grad(s): s.fill(s.path(['S', (14, 34), (50, 34), (48, 50), (32, 56), (16, 50)]), 'ink', 8, .5, .8); s.fill(s.path([(32, 8), (62, 24), (32, 40), (2, 24)]), 'ink', 6, .62, .8); s.fill(s.path([(32, 24), (54, 30), (54, 46)], False, 2.6), 'gold', 1.4, .66, .5); s.fill(s.path([(50, 44), (58, 44), (57, 57), (51, 57)]), 'gold', 3, .6, .7)
@ico('📅')
def cal(s): s.fill(s.box(5, 9, 54, 51, 4), 'paper', 4, .74, .5); s.fill(s.box(5, 9, 54, 15, 4), 'red', 4, .54, .7); [s.fill(s.box(x, 4, 6, 12, 3), 'steel', 2.6, .6, .8) for x in (15, 43)]; [s.tone(s.box(x, y, 8, 7, 1), -.3 if (x, y) != (28, 41) else -.5) for x in (12, 28, 44) for y in (30, 41)]
@ico('🧱')
def brick(s): [s.fill(s.box(x, y, w, 16, 2), 'fire', 5, .4, .8) for x, y, w in ((4, 6, 34), (40, 6, 20), (4, 24, 18), (24, 24, 36), (4, 42, 34), (40, 42, 20))]
@ico('🎲')
def dice(s): s.fill(s.path([(32, 3), (58, 17), (32, 31), (6, 17)]), 'snow', 4, .8, .4); s.fill(s.path([(6, 17), (32, 31), (32, 61), (6, 46)]), 'snow', 4, .62, .4, seam=0); s.fill(s.path([(58, 17), (32, 31), (32, 61), (58, 46)]), 'snow', 4, .42, .4, seam=0); [s.fill(s.circ(x, y, r, q), 'red' if (x, y) == (32, 17) else 'ink', 2, .4, .3, seam=0) for x, y, r, q in ((32, 17, 6, 3.6), (13, 28, 3, 4), (25, 46, 3, 4), (19, 37, 3, 4), (40, 36, 3, 4), (51, 42, 3, 4))]
@ico('🔧')
def wrench(s): s.fill(s.path([(14, 50), (42, 22)], False, 11), 'steel', 5, .56, .9); s.fill(s.circ(46, 18, 15) & ~s.path([(46, 18), (54, -4), (68, 10)]), 'steel', 5, .6, .9); s.cut(s.circ(15, 49, 3.4))
@ico('⚙', '🛠')
def gear(s): s.fill(s._m(lambda c: [(c.save(), c.translate(32, 32), c.rotate(math.radians(a)), c.rectangle(-7, -30, 14, 60), c.fill(), c.restore()) for a in range(0, 180, 45)]) | s.circ(32, 32, 22), 'steel', 6, .56, .9, .05); s.tone(s.ring(32, 32, 15, 2.4), -.18); s.cut(s.circ(32, 32, 7.6))
for ch, c in (('🟪', 'purple'), ('🟥', 'red')): D[ch] = lambda s, c=c: s.fill(s.box(6, 6, 52, 52, 7), c, 8, .56, .8, 0, .2)
for ch, c in (('🟢', 'leaf'), ('⚪', 'snow'), ('🔴', 'red'), ('🔵', 'blue'), ('🟡', 'gold')): D[ch] = lambda s, c=c: s.fill(s.circ(32, 32, 26), c, 18, .56, .85, 0, .35)
@ico('📸', '📷')
def cam(s): s.fill(s.box(20, 9, 24, 12, 4), 'iron', 4, .56, .8); s.fill(s.box(4, 16, 56, 41, 6), 'iron', 7, .5, .85, .06); s.fill(s.box(4, 25, 56, 9, 0), 'red', 3, .5, .4, seam=0); s.fill(s.circ(32, 37, 16), 'steel', 4, .64, .9); s.fill(s.circ(32, 37, 11), 'blue', 9, .42, .8, 0, .5); s.fill(s.box(46, 19, 8, 5, 1), 'gold', 2, .74, .4)
@ico('📚')
def books(s): [s.fill(s.box(x, y, w, 15, 3), c, 5, .56, .85) or 0 for x, y, w, c in ()]; [(s.fill(s.box(x, y, w, 16, 3), c, 5, .54, .85), s.fill(s.box(x + w - 9, y + 3.4, 9, 9.4, 1), 'paper', 2, .74, .4, seam=0), s.tone(s.box(x + 7, y, 3, 16, 0), .2)) for x, y, w, c in ((6, 44, 52, 'blue'), (10, 27, 46, 'red'), (5, 10, 48, 'leaf'))]
@ico('🧶')
def yarn(s): m = s.fill(s.circ(31, 32, 26), 'pink', 17, .54, .85); [s.tone(s.path(['S'] + p, False, 2) & m, -.2) for p in ([(8, 26), (28, 18), (50, 14)], [(6, 36), (30, 28), (56, 26)], [(12, 48), (34, 40), (56, 38)], [(20, 8), (16, 30), (22, 56)], [(34, 6), (30, 30), (36, 58)])]; s.fill(s.path(['S', (48, 52), (56, 58), (62, 54)], False, 3.4), 'pink', 1.6, .54, .6)
@ico('🎨')
def palette(s): s.fill(s.path(['S', (34, 5), (56, 14), (61, 32), (52, 42), (40, 42), (40, 54), (28, 59), (8, 48), (3, 28), (14, 11)]), 'wood', 8, .68, .8); [s.fill(s.circ(x, y, 5.4), c, 4, .58, .8, 0, .3) for x, y, c in ((18, 24, 'red'), (32, 15, 'gold'), (47, 21, 'leaf'), (16, 40, 'blue'))]; s.cut(s.circ(29, 47, 4.4))
@ico('🔔')
def bell(s): s.fill(s.circ(32, 7, 5), 'gold', 3, .56, .8); s.fill(s.circ(32, 55, 7), 'gold', 5, .46, .9); s.fill(s.path(['S', (32, 7), (46, 14), (50, 34), (58, 48), (58, 48), (32, 52), (6, 48), (6, 48), (14, 34), (18, 14)]), 'gold', 14, .58, .9, .05, .35); s.tone(s.path(['S', (12, 41), (32, 44), (52, 41)], False, 2.4), -.2)
@ico('🥁', '🪘')
def drum(s): [s.fill(s.path([(a, 2), (b, 20)], False, 4), 'wood', 2, .62, .8) for a, b in ((10, 26), (54, 38))]; m = s.fill(s.path([(5, 24), (59, 24), (56, 50), (32, 59), (8, 50)]), 'red', 13, .5, .85); [s.fill(s.path(p, False, 3), 'gold', 1.4, .62, .6, on=m, seam=0) for p in ([(8, 28), (20, 52)], [(20, 52), (32, 30)], [(32, 30), (44, 52)], [(44, 52), (56, 28)])]; s.fill(s.circ(32, 23, 28, 9.4), 'gold', 3, .56, .8); s.fill(s.circ(32, 22, 23, 6.4), 'bone', 4, .74, .5, seam=0)
@ico('☂', '🌂')
def umb(s): s.fill(s.path(['S', (32, 26), (32, 52), (38, 59), (44, 52)], False, 4), 'wood', 2, .56, .8); m = s.fill(s.circ(32, 32, 28) & (s.Y < 32), 'red', 13, .54, .9); [s.tone(s.ring(32, 32, r, 1.8, 28) & m, -.2) for r in (10,)]
def hand_to(s, rot): D1['👆'](s); [setattr(s, k, __import__('numpy').rot90(getattr(s, k), rot).copy()) for k in ('P', 'T')]
D['👇'] = lambda s: hand_to(s, 2); D['👉'] = lambda s: hand_to(s, 3)
@ico('👀')
def eyes(s): [(s.fill(s.circ(x, 32, 13, 21), 'snow', 9, .74, .5), s.fill(s.circ(x + 3, 35, 6, 9), 'ink', 3, .26, .3, 0, 0, seam=0), s.tone(s.circ(x + 1, 30, 2.4), .7)) for x in (17, 47)]
def man(s, p, c='blue'): [s.fill(s.path(['S'] + q if len(q) > 2 else q, False, 7), k, 3.4, .56, .8) for q, k in p]
@ico('🏃')
def run(s): man(s, [([(32, 38), (24, 48), (10, 54)], 'ink'), ([(32, 38), (44, 46), (40, 60)], 'ink'), ([(34, 22), (20, 26), (14, 36)], 'skin')]); s.fill(s.path([(36, 20), (32, 38)], False, 12), 'red', 5, .54, .8); man(s, [([(38, 22), (46, 32), (56, 28)], 'skin')]); s.fill(s.circ(42, 10, 8), 'skin', 6, .64, .7)
@ico('🏋')
def lift(s): s.fill(s.path([(6, 14), (58, 14)], False, 3.6), 'steel', 1.8, .6, .7); [s.fill(s.box(x, 3, 7, 22, 2), 'iron', 3, .5, .9) for x in (5, 52)]; man(s, [([(24, 32), (18, 24), (20, 14)], 'skin'), ([(40, 32), (46, 24), (44, 14)], 'skin'), ([(28, 48), (20, 60)], 'ink'), ([(36, 48), (44, 60)], 'ink')]); s.fill(s.path([(32, 34), (32, 46)], False, 15), 'red', 6, .54, .8); s.fill(s.circ(32, 23, 7.4), 'skin', 6, .64, .7)
def btn(s, f): s.fill(s.box(5, 5, 54, 54, 9), 'blue', 7, .52, .85, .08); s.fill(f, 'snow', 3, .82, .4)
D['⏸'] = lambda s: btn(s, s.box(19, 17, 9, 30, 2) | s.box(36, 17, 9, 30, 2)); D['⏭'] = lambda s: btn(s, s.path([(14, 17), (29, 32), (14, 47)]) | s.path([(28, 17), (43, 32), (28, 47)]) | s.box(44, 17, 6, 30, 1)); D['🔀'] = lambda s: btn(s, s.path([(12, 20), (24, 20), (38, 44), (48, 44)], False, 5) | s.path([(12, 44), (24, 44), (38, 20), (48, 20)], False, 5) | s.path([(45, 12), (56, 20), (45, 28)]) | s.path([(45, 36), (56, 44), (45, 52)]))
@ico('♾', '∞')
def inf(s): s.fill(s.path(['S'] + [(32 + 23 * math.cos(t) / (1 + math.sin(t) ** 2), 32 + 27 * math.sin(t) * math.cos(t) / (1 + math.sin(t) ** 2)) for t in [i * math.pi / 12 for i in range(24)]], True, 9), 'purple', 4.4, .58, .9, 0, .2)
D['👋'] = D1['✋']
@ico('🤝')
def shake(s): s.fill(s.path([(0, 18), (12, 14), (18, 38), (4, 44)]), 'blue', 4, .52, .7); s.fill(s.path([(64, 18), (52, 14), (46, 38), (60, 44)]), 'red', 4, .52, .7); s.fill(s.path(['S', (14, 18), (30, 16), (44, 26), (50, 40), (40, 50), (28, 46), (16, 36)]), 'skin', 8, .6, .8); s.fill(s.path(['S', (50, 18), (36, 15), (24, 24), (28, 31), (38, 28), (48, 36)]), 'skin', 6, .66, .8); [s.tone(s.path(p, False, 1.8), -.24) for p in ([(30, 38), (36, 46)], [(36, 34), (43, 42)], [(24, 40), (29, 46)])]
@ico('🙏')
def pray(s): s.fill(s.path(['S', (31, 5), (24, 24), (14, 40), (10, 58), (24, 60), (31, 48)]), 'skin', 7, .64, .8); s.fill(s.path(['S', (33, 5), (40, 24), (50, 40), (54, 58), (40, 60), (33, 48)]), 'skin', 7, .54, .8); s.fill(s.path([(8, 50), (24, 54), (22, 63), (4, 60)]), 'blue', 3, .54, .7); s.fill(s.path([(56, 50), (40, 54), (42, 63), (60, 60)]), 'blue', 3, .46, .7)
@ico('⚽')
def ball(s): m = s.fill(s.circ(32, 32, 27), 'snow', 18, .7, .7); s.fill(s.star(32, 32, 11, 5, .81), 'ink', 3, .4, .5, seam=0); [s.fill(s.circ(*P(32, 32, 26, a), 8) & m, 'ink', 3, .36, .5, seam=0) for a in range(-90, 270, 72)]; [s.tone(s.path([P(32, 32, 11, a), P(32, 32, 19, a)], False, 2), -.4) for a in range(-90, 270, 72)]
@ico('💤')
def zzz(s): [s.fill(s.path([(x, y), (x + w, y), (x, y + w), (x + w, y + w)], False, t), 'blue', 2.6, .62, .8) for x, y, w, t in ((8, 30, 24, 8), (38, 12, 16, 6))]
@ico('🧺')
def basket(s): s.fill(s.ring(32, 28, 22, 5, 22) & (s.Y < 30), 'wood', 2.4, .56, .8); m = s.fill(s.path([(5, 28), (59, 28), (51, 59), (13, 59)]), 'wood', 8, .58, .9); [s.tone(s.path([(4, y), (60, y)], False, 2) & m, -.2) for y in (38, 48)]; [s.tone(s.path([(x, 28), (32 + (x - 32) * .8, 60)], False, 2) & m, -.2) for x in (18, 32, 46)]; s.fill(s.box(3, 25, 58, 8, 3), 'wood', 3.4, .64, .8)
@ico('🍽')
def plate(s): s.fill(s.circ(32, 34, 19), 'snow', 4, .74, .7); s.tone(s.ring(32, 34, 11, 2), -.16); s.fill(s.box(4, 8, 6, 50, 3), 'steel', 2.6, .62, .8); s.fill(s.box(1, 6, 12, 14, 3), 'steel', 3, .62, .8); s.fill(s.path(['S', (54, 6), (62, 14), (60, 34), (54, 36)]), 'steel', 3, .66, .8); s.fill(s.box(54, 30, 6, 28, 3), 'steel', 2.6, .6, .8)
@ico('🔍', '🔎')
def lens(s): s.fill(s.path([(40, 40), (57, 57)], False, 10), 'wood', 4.6, .56, .9); s.fill(s.circ(25, 25, 21), 'gold', 4, .6, .9, 0, .2); s.fill(s.circ(25, 25, 15), 'sky', 10, .7, .6, 0, .2); s.tone(s.path(['S', (15, 24), (18, 16), (26, 13)], False, 3.4), .24)
@ico('⌨')
def keyb(s): s.fill(s.box(3, 16, 58, 34, 5), 'steel', 5, .56, .8); [s.fill(s.box(x, y, 6.4, 6.4, 1.4), 'snow', 2, .76, .6) for y in (21, 30) for x in (8, 17, 26, 35, 44, 52)]; s.fill(s.box(17, 39, 30, 6.4, 1.4), 'snow', 2, .76, .6)
@ico('🎭')
def masks(s): s.fill(s.path(['S', (24, 22), (60, 18), (58, 46), (44, 61), (28, 48)]), 'blue', 9, .5, .8); s.fill(s.path(['S', (4, 6), (42, 6), (42, 30), (24, 48), (6, 30)]), 'gold', 9, .64, .8); [s.fill(s.path(['S', (x - 5, 20), (x, 15), (x + 5, 20)], False, 3.6), 'ink', 1, .26, .2, seam=0) for x in (15, 32)]; s.fill(s.path(['S', (13, 28), (34, 28), (24, 38)]), 'ink', 2, .28, .2, seam=0)
@ico('☕', '🍵')
def cupt(s): s.fill(s.ring(50, 34, 8, 4.6), 'snow', 2.2, .6, .8); s.fill(s.path(['S', (6, 22), (50, 22), (46, 48), (28, 58), (10, 48)]), 'jade', 12, .6, .85, 0, .2); s.fill(s.circ(28, 22, 22, 6.6), 'jade', 3, .74, .6); s.fill(s.circ(28, 22, 17, 4), 'leaf', 3, .5, .3, seam=0); [s.fill(s.path(['S', (x, 13), (x + 3, 8), (x, 3)], False, 3), 'snow', 1.4, .74, .4) for x in (20, 32)]
@ico('🪝')
def hook(s): s.fill(s.path(['S', (34, 14), (36, 36), (30, 54), (14, 52), (10, 38)], False, 6.6), 'steel', 3, .58, .9); s.fill(s.path([(4, 42), (10, 28), (18, 40)]), 'steel', 3, .64, .8); s.fill(s.ring(34, 9, 6, 4), 'steel', 2, .6, .8)
@ico('🧂')
def salt(s): s.fill(s.path([(16, 20), (48, 20), (54, 60), (10, 60)]), 'sky', 8, .68, .8); s.fill(s.path([(17, 34), (47, 34), (51, 57), (13, 57)]), 'snow', 4, .8, .4, seam=0); s.fill(s.path(['S', (14, 22), (18, 6), (46, 6), (50, 22)]), 'steel', 6, .6, .9); [s.tone(s.circ(x, 11, 1.7), -.45) for x in (25, 32, 39)]
@ico('🎟', '🎫')
def ticket(s): s.fill(s.path([(2, 38), (44, 6), (62, 28), (20, 60)]) & ~s.circ(24, 21, 4) & ~s.circ(41, 45, 4), 'pink', 4, .6, .7); s.fill(s.star(34, 31, 11, 5, .5), 'gold', 3, .72, .7)
@ico('☯')
def yin(s): m = s.fill(s.circ(32, 32, 27), 'snow', 6, .76, .5); s.fill(((s.X > 32) | s.circ(32, 45.5, 13.5)) & ~s.circ(32, 18.5, 13.5) & m, 'ink', 5, .36, .4, seam=0); s.fill(s.circ(32, 18.5, 4), 'ink', 2, .36, .2, seam=0); s.fill(s.circ(32, 45.5, 4), 'snow', 2, .8, .2, seam=0)
@ico('🎴', '🃏')
def card(s): s.fill(s.path([(6, 14), (30, 5), (46, 48), (22, 58)]), 'red', 4, .46, .7); s.fill(s.box(20, 6, 36, 53, 4), 'paper', 4, .76, .5); s.fill(s.box(24, 10, 28, 45, 2), 'red', 2, .5, .5); s.fill(s.circ(38, 26, 9), 'gold', 6, .74, .4, seam=0); s.fill(s.path(['S', (24, 46), (32, 36), (40, 42), (52, 34), (52, 55), (24, 55)]) & s.box(24, 10, 28, 45, 2), 'leaf', 4, .5, .5, seam=0)
@ico('🏰')
def castle(s): s.fill(s.box(12, 28, 40, 32, 1), 'stone', 5, .56, .7); [(s.fill(s.box(x, 18, 15, 42, 1), 'stone', 5, .6, .85), s.fill(s.path([(x - 3, 20), (x + 7.5, 3), (x + 18, 20)]), 'red', 5, .54, .9)) for x in (4, 45)]; [s.fill(s.box(x, 22, 6, 8, 0), 'stone', 2, .64, .6) for x in (22, 30, 38)]; s.fill(s.path(['S', (24, 60), (24, 46), (32, 40), (40, 46), (40, 60)]), 'wood', 3, .4, .7); [s.fill(s.box(x, 28, 5, 9, 2), 'gold', 1, .76, .3, seam=0) for x in (9, 50)]
@ico('🪵')
def log(s): s.fill(s.box(4, 20, 52, 27, 12), 'wood', 11, .5, .9); [s.tone(s.path([(18, y), (46, y + 1)], False, 1.8), -.16) for y in (28, 36, 42)]; s.fill(s.circ(14, 33.5, 11, 13.5), 'paper', 3, .62, .6); [s.tone(s.ring(14, 33.5, r, 1.6, r * 1.2), -.24) for r in (3, 7)]
@ico('🔬')
def micro(s): s.fill(s.box(10, 54, 44, 7, 3), 'iron', 3, .54, .8); s.fill(s.path(['S', (36, 22), (52, 30), (52, 46), (40, 55)], False, 7), 'iron', 3.4, .54, .9); s.fill(s.path([(22, 8), (36, 34)], False, 12), 'steel', 6, .6, .9); s.fill(s.box(14, 42, 26, 5, 2), 'iron', 2, .56, .7); s.fill(s.path([(18, 3), (22, 10)], False, 9), 'iron', 4, .5, .8)
@ico('⛲')
def fount(s): s.fill(s.path(['S', (16, 26), (22, 10), (32, 16), (42, 10), (48, 26)], False, 4), 'sky', 2, .76, .5); s.fill(s.box(28, 18, 8, 36, 2), 'stone', 4, .6, .8); s.fill(s.path(['S', (14, 28), (50, 28), (42, 38), (22, 38)]), 'stone', 5, .6, .8); s.fill(s.circ(32, 28, 16, 4), 'blue', 3, .7, .4, seam=0); s.fill(s.path(['S', (3, 46), (61, 46), (54, 61), (10, 61)]), 'stone', 7, .56, .8); s.fill(s.circ(32, 46, 26, 5.4), 'blue', 3, .66, .4, seam=0)
@ico('👝')
def purse(s): s.fill(s.path(['S', (12, 24), (52, 24), (60, 48), (48, 59), (16, 59), (4, 48)]), 'purple', 13, .54, .85, 0, .15); s.fill(s.path([(10, 24), (54, 24)], False, 6), 'gold', 3, .62, .8); [s.fill(s.circ(x, 17, 5), 'gold', 4, .66, .8, 0, .3) for x in (27, 37)]
@ico('🕯')
def candle(s): s.fill(s.circ(32, 56, 22, 6), 'gold', 4, .54, .8); s.fill(s.box(23, 26, 18, 30, 3), 'bone', 8, .7, .8); s.fill(s.path(['S', (23, 28), (41, 28), (40, 36), (36, 32), (32, 42), (28, 33), (24, 37)]), 'bone', 4, .8, .6, seam=0); s.fill(s.drop(32, 15, 8), 'fire', 6, .7, .4); s.fill(s.drop(32, 18, 4), 'fire', 3, .92, .2, seam=0)
@ico('✂')
def sciss(s): [s.fill(s.path([(32 + d * -14, 4), (32 + d * 10, 42)], False, 7), 'steel', 3, .62, .9) for d in (1, -1)]; [s.fill(s.ring(32 + d * 14, 50, 8, 5), 'red', 2.4, .54, .8) for d in (1, -1)]; s.fill(s.circ(32, 32, 3), 'iron', 2, .5, .6)
@ico('👅')
def tongue(s): s.fill(s.path(['S', (6, 14), (32, 20), (58, 14), (52, 30), (32, 34), (12, 30)]), 'red', 6, .5, .7); s.fill(s.path(['S', (16, 22), (48, 22), (47, 48), (32, 60), (17, 48)]), 'pink', 11, .58, .8, 0, .2); s.tone(s.path([(32, 24), (32, 48)], False, 2), -.24)
@ico('🍮')
def pudding(s): s.fill(s.circ(32, 54, 28, 7), 'snow', 4, .72, .6); s.fill(s.path(['S', (17, 16), (47, 16), (54, 52), (32, 57), (10, 52)]), 'gold', 11, .64, .8); s.fill(s.path(['S', (16, 14), (48, 14), (51, 28), (45, 32), (40, 27), (33, 34), (26, 28), (18, 32), (13, 27)]), 'leather', 6, .56, .8, 0, .2, seam=0)
@ico('🧫')
def petri(s): s.fill(s.circ(32, 38, 28, 17), 'sky', 4, .6, .7); s.fill(s.circ(32, 34, 28, 17), 'sky', 4, .72, .7); s.fill(s.circ(32, 34, 23, 13), 'pink', 4, .72, .4, seam=0); [s.fill(s.circ(x, y, r, r * .7), c, 2, .54, .6, seam=0) for x, y, r, c in ((22, 32, 6, 'leaf'), (40, 38, 5, 'purple'), (38, 27, 3.4, 'leaf'))]
@ico('🎻')
def violin(s): s.fill(s.path([(38, 26), (56, 8)], False, 6), 'ink', 3, .5, .8); s.fill(s.path(['S', (40, 20), (44, 30), (38, 38), (36, 52), (20, 60), (6, 48), (8, 32), (22, 28), (30, 22)]), 'leather', 9, .6, .9, 0, .2); s.tone(s.circ(18, 40, 1.8, 6, 45) | s.circ(28, 48, 1.8, 6, 45), -.4); s.fill(s.path([(8, 62), (60, 26)], False, 2), 'bone', 1, .7, .4)
@ico('🌀')
def swirl(s): s.fill(s.path(['S'] + [(32 + (3 + i * 1.32) * math.cos(i * .58), 32 + (3 + i * 1.32) * math.sin(i * .58)) for i in range(20)], False, 6.4), 'blue', 3.2, .6, .9)
@ico('🚪')
def door(s): s.fill(s.box(10, 2, 44, 60, 2), 'stone', 4, .56, .8); s.fill(s.box(15, 7, 34, 55, 1), 'wood', 4, .56, .7); [s.tone(s.box(x, y, 12, 19, 1), -.16) for x in (18, 34) for y in (12, 37)]; s.fill(s.circ(44, 35, 3), 'gold', 2, .7, .7)
@ico('☆')
def estar(s): s.fill(s.star(32, 34, 30, 5, .5), 'iron', 5, .40, -.5)
@ico('♥')
def hrt(s): D1['❤'](s)
@ico('🏝', '🏖')
def isle(s): s.fill(s.circ(32, 54, 29, 7), 'blue', 4, .6, .5); s.fill(s.circ(32, 50, 21, 8) , 'gold', 6, .68, .6); s.fill(s.path(['S', (30, 48), (32, 34), (38, 20)], False, 5), 'wood', 2.4, .56, .8); [leafs(s, 38, 19, a, 21, 6) for a in (160, 205, -20, 25, -70)]
@ico('😶')
def blank(s): face(s, mouth=None)

# ── 이모지가 없는 화면 단추 그림(개인용 문자 자리) ──
def corners(s, inn):
    for sx in (0, 1):
        for sy in (0, 1):
            q = [(5, 25), (5, 5), (25, 5)] if not inn else [(8, 26), (26, 26), (26, 8)]; q = [((64 - x) if sx else x, (64 - y) if sy else y) for x, y in q]; s.fill(s.path(q, False, 8.4, 0), 'gold', 4, .62, .9, 0, .2)
D['\ue001'] = lambda s: corners(s, False); D['\ue002'] = lambda s: corners(s, True); D['\ue003'] = D['🎵']
D['\ue004'] = lambda s: (D['🎵'](s), s.fill(s.path([(8, 8), (57, 57)], False, 8), 'red', 4, .54, .9))
D['\ue005'] = lambda s: s.fill(s.star(32, 32, 30, 4, .26), 'gold', 8, .84, .4, 0, .2)
# ── 덱 대결 중계석(2026-12-26) ──
@ico('🦉')
def owl(s):
    [s.fill(s.path([(x - 6, 22), (x + (-5 if x < 32 else 5), 4), (x + 9, 16)]), 'leather', 6, .5, .8) for x in (16, 48)]
    m = s.fill(s.circ(32, 36, 25, 23), 'leather', 18, .56, .85, .06); s.fill(s.circ(32, 48, 15, 13) & m, 'bone', 8, .62, .5, seam=0)
    for x in (21, 43): s.fill(s.circ(x, 31, 12.4), 'bone', 8, .72, .6); s.fill(s.circ(x, 31, 8.4), 'gold', 6, .66, .5, seam=0); s.fill(s.circ(x, 31.6, 4.6, 5.2), 'ink', 2, .2, .1, seam=0); s.tone(s.circ(x - 1.8, 29.2, 1.7), .8)
    s.fill(s.path([(27.5, 36), (36.5, 36), (32, 46)]), 'fire', 5, .6, .9)
@ico('🚫')
def ban_(s):
    r = s.circ(32, 32, 28) & ~s.circ(32, 32, 19.5); s.fill(r, 'red', 8, .58, .9); s.fill(s.path([(15, 15), (49, 49)], False, 8.6), 'red', 6, .58, .9)
@ico('↩')
def back_(s): s.fill(s.path(['S', (20, 22), (42, 22), (52, 34), (42, 48), (26, 50)], False, 9), 'leaf', 7, .62, .9); s.fill(s.path([(6, 22), (26, 7), (26, 37)]), 'leaf', 7, .62, .9)
@ico('👁')
def eye_(s):
    m = s.fill(s.path(['S', (4, 32), (18, 17), (32, 13), (46, 17), (60, 32), (46, 47), (32, 51), (18, 47), (4, 32)]), 'snow', 12, .74, .6); s.fill(s.circ(32, 32, 14) & m, 'blue', 8, .52, .8); s.fill(s.circ(32, 32, 6.6), 'ink', 3, .2, .1, seam=0); s.tone(s.circ(28, 27, 3.4), .85)
