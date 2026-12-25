"""동물 필살기 이펙트(2026-12-26 "너무 도형이다. 판타지 동화풍 마법 실감나게 · 95점 기준"): 종마다 한 장 → public/assets/fx/bossart/ult_<종>.webp + bossFxMeta.js
  불·물·빛·연기는 흐름을 계산해 그림(../magic/spells.py), 절굿공이·방패·깃발·여의봉 같은 물건은 손으로 그려 마법 빛을 입힘(enchant). 장면 순서는 src/scenes/animalUlts.js
  python3 tools/dotpaint/ult/ults.py [종…]"""
import os, sys, math, json; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE, '..', 'magic'), os.path.join(HERE, '..', '..', 'uidot')]
import numpy as np; from PIL import Image; from ink import Ico
# ── 큰 물건(ink.py로 빛을 받게 그림) ──
def pil(s): return Image.fromarray(s.out())
def spin(im, n, k=360): b = max(im.size); c = Image.new('RGBA', (int(b * 1.42),) * 2); c.paste(im, ((c.width - im.width) // 2, (c.height - im.height) // 2)); return [c.rotate(-k * i / n, Image.NEAREST) for i in range(n)]
def pestle(S=210):
    """달토끼 절굿공이: 가운데가 잘록한 나무 공이, 양 끝에 놋쇠 띠"""
    s = Ico(S); s.fill(s.path(['S', (24, 2), (40, 2), (42, 16), (36, 28), (36, 34), (43, 46), (43, 61), (21, 61), (21, 46), (28, 34), (28, 28), (22, 16)]), 'wood', 10, .62, .95, 0, .2); [s.tone(s.path(['S', (x, 4), (x + d, 26), (x, 60)], False, .9), -.13) for x, d in ((28, 2), (33, 0), (37, -2))]
    for y in (10, 50): s.fill(s.path(['S', (20, y), (32, y + 1.8), (44, y), (44, y + 5), (32, y + 7), (20, y + 5)]), 'gold', 3, .62, .9, 0, .3)
    s.fill(s.heart(32, 21, 4.4), 'red', 3, .56, .8, 0, .4); return s
def mortar(S=150):
    s = Ico(S); s.fill(s.path(['S', (8, 22), (56, 22), (50, 40), (40, 46), (46, 60), (18, 60), (24, 46), (14, 40)]), 'stone', 12, .58, .95, .05, .1); s.fill(s.circ(32, 21, 25, 8), 'stone', 4, .7, .8); s.fill(s.circ(32, 21.6, 20, 5.6), 'snow', 5, .84, .5, seam=0); s.tone(s.path(['S', (12, 33), (32, 39), (52, 33)], False, 2.2), -.16); return s
def ramshield(S=190):
    """황금 방패: 말린 뿔 두 개와 산양 얼굴이 돋을새김"""
    s = Ico(S); o = lambda k: ['S', (32, 32 + 30 * k), (32 - 18 * k, 32 + 20 * k), (32 - 26 * k, 32 + 2 * k), (32 - 25 * k, 32 - 21 * k), (32 - 12 * k, 32 - 24 * k), (32, 32 - 30 * k), (32 + 12 * k, 32 - 24 * k), (32 + 25 * k, 32 - 21 * k), (32 + 26 * k, 32 + 2 * k), (32 + 18 * k, 32 + 20 * k)]
    s.fill(s.path(o(1)), 'gold', 3.4, .62, .9, .05, .25); m = s.fill(s.path(o(.86)), 'brass', 9, .46, .8, .06); s.tone(s.path(o(.80)) & ~s.path(o(.76)), .16); [s.fill(s.circ(32 + 23.4 * math.cos(a), 31 + 25 * math.sin(a), 1.5), 'gold', 1.4, .74, .8, 0, .4) for a in np.linspace(.3, 2 * math.pi + .3, 14, endpoint=False)]
    for d in (-1, 1): s.fill(s.path(['S'] + [(32 + d * (12 + (11 - i * .82) * math.cos(math.radians(-160 + i * 40))), 24 + (11 - i * .82) * math.sin(math.radians(-160 + i * 40))) for i in range(11)], False, 5.2), 'gold', 3, .60, .95, 0, .25, sh=1)
    s.fill(s.path(['S', (24, 22), (40, 22), (38, 40), (35, 50), (29, 50), (26, 40)]), 'gold', 6, .66, .9, 0, .25, sh=1); [s.fill(s.path([(32 + d * 7, 29), (32 + d * 2.6, 31.4), (32 + d * 6, 32.6)]), 'red', 1, .62, .3) for d in (-1, 1)]; s.tone(s.path([(29.5, 45), (32, 47), (34.5, 45)], False, 1.1), -.3); return s
def flag(S=230, ph=0.):
    """축제 깃발: 분홍·초록 천이 펄럭이고 끝에 금방울"""
    s = Ico(S); W = lambda x, y: (x, y + 2.6 * math.sin(x * .16 + ph) * (x - 14) / 40); top = [W(x, 7) for x in range(14, 61, 4)]; bot = [W(x, 35) for x in range(60, 13, -4)]; tail = [W(52, 21)]
    m = s.fill(s.path(['S'] + top + tail + bot), 'pink', 9, .6, .9); s.fill(s.path(['S'] + [W(x, 15.5) for x in range(14, 60, 4)] + [W(x, 26.5) for x in range(58, 13, -4)]), 'leaf', 6, .66, .8, on=m, seam=0); [s.tone(s.path(['S', W(x, 6), W(x + 1.5, 21), W(x, 36)], False, 3), .12 if k % 2 else -.12, on=m) for k, x in enumerate((20, 27, 34, 41, 48))]
    x, y = W(33, 21); s.fill(s.circ(x - 2, y + 4.6, 4.4, 3.4, -18), 'gold', 3, .7, .8, 0, .3); s.fill(s.box(x + .6, y - 8.6, 2.2, 13, .6), 'gold', 1, .66, .6); s.fill(s.path([(x + 1, y - 8.6), (x + 9, y - 5), (x + 9, y - 1), (x + 1, y - 4.4)]), 'gold', 1.4, .7, .6)
    s.fill(s.box(11, 3, 4.4, 60, 2), 'wood', 2, .6, .95, 0, .2); s.fill(s.circ(13.2, 3.6, 3.4), 'gold', 3, .66, .9, 0, .4); return s
def staff(L=430, T=40):
    """여의봉: 붉은 옻칠 몸에 양 끝 금 테와 구름 무늬"""
    from scipy.ndimage import gaussian_filter as gf; import ink; h, w = T, L; y, x = np.mgrid[0:h, 0:w] + .5; r = np.where((x < 58) | (x > w - 58), h * .46, h * .38); v = (y - h / 2) / r; on = (np.abs(v) < 1) & (x > 3) & (x < w - 3); lam = .60 - .44 * v - .1 * v * v + .34 * np.exp(-((v + .52) / .13) ** 2); im = np.zeros((h, w, 4), np.uint8); RG, RR = ink.R['gold'], ink.R['red']; gold = (x < 58) | (x > w - 58); b = np.zeros_like(on)
    for c in (10, 48, w - 48, w - 10): b |= np.abs(x - c) < 4
    lam = lam + .1 * b - .16 * ((np.abs(np.abs(x - 29) - 13) < 1.4) | (np.abs(np.abs(x - w + 29) - 13) < 1.4)); mk = (np.sin(x * .16) * 4 + h / 2 - y); cloud = (~gold) & (np.abs(mk) < 1.5); i = np.clip((lam * 8).astype(int), 0, 7); im[on & gold, :3] = RG[i[on & gold]]; im[on & ~gold, :3] = RR[np.clip(i, 0, 6)[on & ~gold]]; im[on & cloud, :3] = RG[np.clip(i + 1, 2, 7)[on & cloud]]; im[on, 3] = 255; p = np.pad(on, 1); o = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~on; im[o] = (*H(INK), 255); return Image.fromarray(im)
def paw(S=230, ramp='leather'):
    """곰의 큰 앞발(위에서 내려침): 발톱이 아래"""
    s = Ico(S); [s.fill(s.path(['S', (x - 3, 47), (x + 3, 47), (x + 2 + d, 55), (x + d * 2, 62.5), (x - 2 + d * .5, 55)]), 'bone', 3, .72, .9, 0, .3) for x, d in ((13, -1), (25, -.4), (39, .4), (51, 1))]; s.fill(s.path(['S', (14, 0), (50, 0), (56, 18), (59, 34), (50, 46), (32, 48), (14, 46), (5, 34), (8, 18)]), ramp, 16, .54, .95, 0, .1); [s.fill(s.circ(x, y, 7.4, 8), ramp, 7, .60, .95, 0, .1) for x, y in ((12, 42), (25, 46), (39, 46), (52, 42))]
    z = np.random.default_rng(3); [s.tone(s.path([(x, y), (x + dx, y + 5)], False, 1), d) for x, y, dx, d in ((z.uniform(12, 52), z.uniform(1, 34), z.uniform(-1.4, 1.4), z.choice([-.12, .11])) for _ in range(46))]; return s
def peel(S=92):
    """바나나 껍질 덫: 네 갈래로 벌어진 노란 껍질 + 갈색 꼭지"""
    s = Ico(S); 
    for P_ in (['S', (30, 22), (18, 26), (6, 42), (3, 52), (14, 47), (26, 38), (33, 30)], ['S', (34, 22), (46, 26), (58, 42), (61, 52), (50, 47), (38, 38), (31, 30)]): s.fill(s.path(P_), 'gold', 7, .66, .9, 0, .25)
    for P_ in (['S', (29, 24), (22, 36), (17, 54), (20, 61), (28, 54), (33, 40), (34, 28)], ['S', (32, 24), (32, 38), (37, 56), (44, 61), (47, 53), (42, 38), (37, 25)]): s.fill(s.path(P_), 'gold', 7, .76, .9, 0, .3, sh=1)
    for a in (((27, 32), (22, 50)), ((36, 34), (42, 53)), ((14, 42), (24, 32)), ((50, 42), (40, 32))): s.tone(s.path(list(a), False, 1.3), -.16)
    s.fill(s.path(['S', (28, 26), (29, 14), (27, 8), (36, 7), (35, 14), (37, 26)]), 'gold', 5, .68, .9, 0, .2, sh=1); s.fill(s.path([(27, 9), (28, 4), (35, 3.6), (36.4, 8.4)]), 'wood', 3, .5, .8); return s

from spells import *; import ink; INK = '#291a1f'
ROOT = os.path.join(HERE, '..', '..', '..'); META = os.path.join(ROOT, 'src', 'scenes', 'bossFxMeta.js')
def pil(s): return Image.fromarray(s.out()) if hasattr(s, 'out') else s
STONE = ((.22, .20, .30), (.56, .54, .64), (.95, .94, .98)); MOSS = ((.10, .22, .26), (.30, .62, .48), (.86, 1., .74))
def build(k):
    """이름 = (장들, 한 장 ms, 화면 배율). 배율 z = 그림 한 칸이 화면 몇 px인지"""
    R, S = RAMP[k], SPARK[k]; A = {}
    A['rune'] = (rune(R, S, k, 300, 120, 13), 66, 1.5); A['aura'] = (aura(R, S, 180, 300, 10), 56, 1.4); A['hit'] = (boom(R, S, 150, 150, 10, stars=30, smoke=.3), 40, 1.35); WH = Ramp((0, '#8a8a9a'), (.3, '#d8d8e0'), (.6, '#ffffff'), (1, '#ffffff')); A['mark'] = (rune(WH, WH, k, 176, 74, 11, disc_=.35), 62, 1.); A['ring'] = (ringwall(R, S, 260, 116, 10, tall=26, motes=24), 44, 1.5)
    quake = lambda rocks=34, w=440, h=196, tall=62, **q: (ringwall(R, S, w, h, 13, tall=tall, rocks=rocks, **q), 46, 1.6); crack = lambda: (fissure(R, S, 500, 128, 12), 56, 1.6); dust = lambda col=EARTH, w=230, z=1.5, R_=None: (cloud(col, w, int(w * .62), 12, S=S, glow=R_), 54, z); blast = lambda w=230, z=1.45, **q: (boom(R, S, w, w, 13, **q), 44, z); dome = lambda: (bubble(R, S, 170, 156, 15), 74, 1.); heal = lambda p, r=None: (bless(RAMP[r or k], SPARK[r or k], 150, 200, 15, petals=p), 62, 1.2)
    if k == 'bear': A.update(wave=(roar(R, S, 340, 370, 11), 46, 1.6), quake=quake(44), crack=crack(), paw=(enchant(pil(paw()), R, S, 34, 5, body=.94, veins=.9, aura_=1.5, rim=1.2, top=120), 60, 1.15), dome=(bubble(RAMP['bighorn'], SPARK['bighorn'], 170, 156, 15), 74, 1.), dust=dust())
    if k == 'bison': A.update(quake=quake(50), burst=blast(), crack=crack(), dust=dust())
    if k == 'dog': A.update(bite=(jaws(R, S, 260, 260, 11), 44, 1.35), blast=blast(), flame=(blaze(R, S, 210, 270, 12), 52, 1.35), heal=heal('heart', 'rooster'), dome=dome())
    if k == 'ant': A.update(spear=(vines(R, S, 230, 320, 15), 56, 1.25), quake=quake(28, 320, 148, 44), crack=crack(), dust=dust(w=190, z=1.4))
    if k == 'frog': A.update(splash=(ringwall(R, S, 480, 290, 13, tall=128, water=True, motes=120), 48, 1.7), geyser=(blaze(R, S, 180, 300, 13, seed=8, wide=.15, lift=.60, once=True), 48, 1.5), heal=heal('leaf'))
    if k == 'tiger': A.update(claw=(ribbon(R, S, 430, 390, arc(52, 196, 236, 152, -88, 64), 11, 12, 1, twin=(-70, -23, 23, 70), motes=80), 42, 1.55), bolt=(bolt(RAMP['eagle'], SPARK['eagle'], 180, 430), 44, 1.25), wave=(roar(R, S, 300, 330, 10), 46, 1.5), blast=blast())
    if k == 'fox': A.update(flame=(blaze(R, S, 230, 300, 13), 52, 1.45), orb=(wisp(R, S, 150, 76, 8), 50, 1.3))
    if k == 'snake': A.update(eye=(serpent_eye(R, S, 440, 294), 60, 1.4), ray=(beam(R, S, 420, 96, 11, TH=(2, 4, 28, 38, 41, 39, 35, 28, 18, 8, 3)), 46, 1.5), stone=(ringwall(R, S, 210, 106, 11, tall=40, rocks=26, rock=STONE), 60, 1.35), mist=dust(MOSS, 240, 1.6), crackle=(boom(RAMP['snake'], SPARK['snake'], 160, 160, 12, power=.7, smoke=.9), 50, 1.3))
    if k == 'rabbit': gold = [('#a87a1c', '#ffe27a'), ('#6a4ad0', '#c8b0ff'), ('#a84a9a', '#ffc0ee')]; A.update(moon=(moon(400), 60, 1.15), pestle=(enchant(pil(pestle()), R, S, 34, 5, aura_=1.3), 60, 1.), quake=quake(0, 440, 196, 70), star=(firework(gold, 210, 210, 14, k=110), 46, 1.35), dust=dust(MIST, 230, 1.5), heal=heal('star'))
    if k == 'rooster': A.update(sun=(sun(R, S, 420, 3), 130, 1.6), column=(aura(R, S, 180, 300, 10, seed=9, power=1.1), 54, 1.3), wave=(dawn(R, S, 210, 360, 6), 50, 1.5), heal=heal('heart'), feather=(feather(R, 66, 10), 80, 1.))
    if k == 'crow': A.update(beam=(beam(R, S, 740, 150, 11, TH=(2, 4, 42, 58, 62, 60, 55, 46, 30, 14, 5)), 48, 1.5), blast=blast(), eye=(sun(R, S, 330, 4, True), 90, 1.1), feather=(feather(C((0, '#2a1050'), (.4, '#6a3ab0'), (.75, '#d8b0ff'), (1, '#ffffff')), 66, 10), 80, 1.))
    if k == 'wolf': A.update(slash=(ribbon(R, S, 330, 270, arc(66, 170, 214, 124, -100, 34), 10, 20, 2), 40, 1.45), down=(ribbon(R, S, 370, 370, arc(96, 250, 196, 200, -96, 50), 11, 26, 5, motes=90), 42, 1.5), blast=blast(), wave=(roar(R, S, 260, 290, 10), 44, 1.4), moon=(moon(330, ('#30409a', '#7a9af0', '#e4f0ff', '#ffffff')), 60, 1.15))
    if k == 'eagle': A.update(bolt=(bolt(R, S, 190, 450), 44, 1.3), blast=blast(210), quake=quake(0, 330, 150, 40), gust=(gust(R, S, 400, 236, 12), 48, 1.6), feather=(feather(C((0, '#5a3a20'), (.4, '#c89048'), (.75, '#fff0c0'), (1, '#ffffff')), 66, 10), 80, 1.))
    if k == 'bighorn': A.update(shield=(enchant(pil(ramshield()), R, S, 34, 5, aura_=1.3, veins=.35), 70, 1.), quake=quake(30, 340, 156, 46), wave=(dawn(R, S, 200, 330, 6), 50, 1.4), shine=(ribbon(R, S, 300, 130, lambda u: (24 + 252 * u, 104 - 78 * u), 9, 9, 3, motes=30), 40, 1.3), dome=dome(), dust=dust(w=200))
    if k == 'grasshopper': C_ = [('#a81c7a', '#ff8ad0'), ('#a87a10', '#ffe06a'), ('#1c6ac8', '#8ad8ff'), ('#1c8a4a', '#8aff9a')]; A.update(flag=([enchant(pil(flag(200, i * math.pi / 4)), R, S, 30, 1, aura_=1.1, veins=.2, seed=3)[0] for i in range(8)], 80, 1.05), song=(song(R, C_[:3], 450, 180, 14), 56, 1.5), fire=(firework(C_, 230, 230, 14, k=120), 54, 1.5), fire2=(firework([('#a81c5a', '#ff8ab8'), ('#a86a10', '#ffd86a')], 220, 220, 14, 8, 90, heart=True), 54, 1.4), heal=heal('leaf'), quake=quake(0, 320, 146, 34))
    if k == 'monkey': A.update(staff=(enchant(staff(), R, S, 30, 4, aura_=1.4, veins=.4), 60, 1.), quake=quake(46), crack=crack(), blast=blast(), smoke=dust(MIST, 210, 1.45), peel=(enchant(pil(peel()), R, S, 16, 1, aura_=.8, veins=.0), 60, 1.))
    return pack('ult_' + k, A)
ANC = dict(rune=lambda w, h: (.5, .5 + 8 / h), mark=lambda w, h: (.5, .5 + 8 / h), aura=lambda w, h: (.5, 1 - 16 / h), column=lambda w, h: (.5, 1 - 16 / h), crack=lambda w, h: (.5, 1 - 42 / h), dust=lambda w, h: (.5, 1 - 20 / h), smoke=lambda w, h: (.5, 1 - 20 / h), mist=lambda w, h: (.5, 1 - 20 / h), dome=lambda w, h: (.5, 1 - 30 / h), heal=lambda w, h: (.5, 1 - 28 / h), spear=lambda w, h: (.5, 1 - 24 / h), flame=lambda w, h: (.5, 1 - 28 / h), geyser=lambda w, h: (.5, 1 - 28 / h), bolt=lambda w, h: (.5, 1 - 24 / h), beam=lambda w, h: (26 / w, .5), ray=lambda w, h: (26 / w, .5), staff=lambda w, h: (40 / w, .5), **{k: (lambda w, h: (.5, 1 - ((w * .5 - 30) * .33 + 14) / h)) for k in ('ring', 'quake', 'splash', 'stone')}, **{k: (lambda w, h: (.5, 1 - 36 / h)) for k in ('paw', 'pestle', 'shield', 'flag', 'peel')})
def pack(name, A):
    """빈 둘레를 잘라 한 장에 담음(너비 2048). 칸 정보 [너비/2, 높이/2, ms, 칸들, 배율, 놓는 점]"""
    B, meta = [], {}
    for k, (fr, ms, z) in A.items():
        an = (14 / fr[0].W, .5) if k == 'wave' and name[4:] in ('bear', 'tiger', 'wolf') else ANC[k](fr[0].W, fr[0].H) if k in ANC else (.5, .5); meta[k] = [fr[0].W / 2, fr[0].H / 2, ms, [], z, round(an[0], 3), round(an[1], 3)]
        for i, f in enumerate(fr): a = f.a; ys, xs = np.nonzero(a[..., 3] > 8); b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1) if len(xs) else (0, 0, 2, 2); B.append((k, i, b, a[b[1]:b[3], b[0]:b[2]])); meta[k][3].append(None)
    W = 2048; free = [[0, 0, W]]; put = []      # 스카이라인 채우기
    for k, i, b, a in sorted(B, key=lambda q: (-q[3].shape[0], -q[3].shape[1])):
        h, w = a.shape[0] + 2, a.shape[1] + 2; best = None
        for j in range(len(free)):
            x, y, left = free[j][0], 0, w; m = j
            if x + w > W: break
            while left > 0: y = max(y, free[m][1]); left -= free[m][2]; m += 1
            if best is None or y < best[0]: best = (y, x)
        y, x = best; put.append((x, y, a)); meta[k][3][i] = [int(v) for v in (x, y, a.shape[1], a.shape[0], b[0], b[1])]; nf = []
        for fx, fy, fw in free: 
            if fx + fw <= x or fx >= x + w: nf.append([fx, fy, fw]); continue
            if fx < x: nf.append([fx, fy, x - fx])
            if fx + fw > x + w: nf.append([x + w, fy, fx + fw - x - w])
        nf.append([x, y + h, w]); nf.sort(); free = nf
    HT = max(y + a.shape[0] for _, y, a in put); assert HT <= 4096, (name, HT); O = np.zeros((HT, W, 4), np.uint8)
    for x, y, a in put: O[y:y + a.shape[0], x:x + a.shape[1]] = a
    p = os.path.join(ROOT, 'public', 'assets', 'fx', 'bossart', name + '.webp'); Image.fromarray(O).save(p, quality=66, alpha_quality=55, method=6); s = open(META).read(); J = json.loads(s[s.index('{'):s.rindex('}') + 1]); J[name] = meta; N = lambda v: json.dumps([int(q) if isinstance(q, float) and q == int(q) else q for q in v], separators=(',', ':'))
    body = ',\n'.join('  "%s": {\n%s\n  }' % (b, ',\n'.join('    "%s": %s' % (k, N(v)) for k, v in m.items())) for b, m in sorted(J.items())); open(META, 'w').write('// 보스·필살기 이펙트 그림의 칸 정보 [너비, 높이, 한 장 ms, 장마다 [x, y, 너비, 높이, 왼쪽 빈칸, 위 빈칸](그림 칸), 배율, 놓는 점 x, y(없으면 1, .5, .5)] — 너비·높이는 큰 칸(그림 2칸). tools/dotpaint/boss/fxkit.py·ult/ults.py가 씀(손으로 고치지 않음)\nexport default {\n' + body + '\n};\n'); print(name, O.shape[:2], os.path.getsize(p) // 1024, 'KB', {k: len(v[3]) for k, v in meta.items()}, flush=True)
if __name__ == '__main__':
    import warnings; warnings.filterwarnings('ignore')
    for k in (sys.argv[1:] or RAMP): build(k)
