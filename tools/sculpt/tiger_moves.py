"""성체 호랑이의 동작. 실제 호랑이: 어깨를 굴리며 낮게 걷기(네 발이 차례로) · 뒷발로 서서 앞발 번갈아 후려치기 · 웅크렸다 덮쳐 목덜미 물기 · 우뚝 서서 포효.
도구(열쇠 자세 · 꼬리 따라오기 · 발 궤적)는 moves.py, 자세 값의 뜻은 quad.py. claw 1 = 발톱을 세움"""
import numpy as np
from moves import keys, aim, follow, foot, framer, TAU, sin, cos
from tiger import D
def idle(t):      # 무겁게 숨 쉬며 꼬리 끝만 느리게 휘저음
    b = sin(TAU * t); c = sin(TAU * t - .9); tw = np.exp(-((t - .62) / .035) ** 2)
    return dict(y=.9 * b - .7, sq=.7 + 1.3 * b, neck=[2 * c, 0, 0], head=[-1.8 * c, 0, 0], ear=26 * tw, tail=[[2 * sin(TAU * t - 1), 6 * sin(TAU * t - .4)], [4 * sin(TAU * t - 1.7), 9 * sin(TAU * t - 1.2)], [7 * sin(TAU * t - 2.4), 12 * sin(TAU * t - 2)], [12 * sin(TAU * t - 3.1), 16 * sin(TAU * t - 2.8)]])
def walk(t):      # 어슬렁: 뒷발 → 같은 쪽 앞발 → 반대 뒷발 → 반대 앞발. 머리를 낮추고 어깨를 번갈아 밀어 올림
    F = lambda p: foot(t + p, .58, 15, 14, 12, 66); H = lambda p: foot(t + p, .6, 15, 14, 9, 52); w = TAU * t
    return dict(y=-2.2 - 1.7 * cos(2 * w - .6), pitch=-2 + 1.6 * sin(2 * w + .3), roll=1.6 * sin(w + .6), side=3.2 * sin(w + .4), bend=1.6 * sin(2 * w), neck=[-11 + 3 * sin(2 * w + .9), 0, 0], head=[11 - 3 * sin(2 * w + .5), 0, 0], ear=5 + 5 * sin(2 * w - .5),
                hn=H(0), fn=F(.75), hf=H(.5), ff=F(.25), tail=[[-8 + 4 * sin(2 * w - .6), 9 * sin(w - .6)], [-4 + 5 * sin(2 * w - 1.4), 12 * sin(w - 1.3)], [6 * sin(2 * w - 2.2), 15 * sin(w - 2)], [14 + 9 * sin(2 * w - 3), 18 * sin(w - 2.7)]])
def gallop(t):    # 전력 질주: 등을 활처럼 접었다 쭉 펴며 날아감
    F = lambda p: foot(t - p, .28, 25, 21, 13, 70, 48); H = lambda p: foot(t - p, .28, 29, 23, 12, 60, 56); w = TAU * t
    return dict(x=3 * sin(w), y=2.5 + 6.5 * sin(w - .75) + 2 * sin(2 * w), pitch=14 * sin(w - .5), bend=36 * cos(w - .35), neck=[-20 - 14 * sin(w - .7), 0, 0], head=[18 + 5 * sin(w - 1), 0, 0], jaw=20 + 14 * sin(w), ear=46, mad=.8,
                hn=H(.0), hf=H(.10), fn=F(.45), ff=F(.55), tail=[[-62 + 18 * sin(w - 1), 0], [10 + 14 * sin(w - 1.8), 4], [6 + 17 * sin(w - 2.6), -4], [16 + 18 * sin(w - 3.4), 0]])
UP = [-96, 0, 6, 0, 16, 0, 34, 0]      # 꼬리 세움
LOWT = [-40, 0, 6, 0, 14, 0, 30, 0]     # 꼬리를 뒤로 뻗음
swipe = follow(keys(aim([     # 기본 공격: 도사림 → 벌떡 서며 앞발을 젖혔다 후려치기 → 반대 앞발로 더 크게 → 네 발로 쿵
    (0, {}), (.09, dict(x=-9, y=-8, pitch=-7, bend=12, neck=[-14], head=[16], ear=34, mad=1, jaw=14, tail=LOWT, claw=0)),
    (.17, dict(x=-13, y=-11, pitch=-9, bend=18, neck=[-18], head=[22], ear=44, mad=1, jaw=20, fn=[0, 0], ff=[0, 0], hn=[0, 0], hf=[0, 0], tail=UP)),
    (.27, dict(x=-6, y=10, pitch=54, bend=-12, side=-16, neck=[-38], head=[-4], jaw=62, zoom=1.06, claw=1, armn=[3, -20, 44, 10], armf=[22, -2, 6], hn=[0, 0, 4], hf=[2, 0, 4])),
    (.335, dict(x=13, y=9, pitch=44, bend=-2, side=16, neck=[-34], head=[0], jaw=58, zoom=1.1, claw=1, armn=[29, 6, -8, 6], armf=[19, 4, 0], hn=[2, 0, 30], hf=[4, 0, 26])),
    (.385, dict(x=16, y=8, pitch=42, side=18, neck=[-34], head=[0], jaw=44, armn=[21, -16, 40, 6], armf=[18, 14, -10], hn=[4, 0, 22], hf=[6, 0, 20])),
    (.455, dict(x=8, y=13, pitch=60, bend=-14, side=12, neck=[-42], head=[-4], jaw=64, zoom=1.08, claw=1, armn=[13, -18, 44, 8], armf=[16, 20, -20], hn=[6, 0, 8], hf=[8, 0, 8])),
    (.53, dict(x=28, y=7, pitch=36, bend=0, side=-18, neck=[-32], head=[4], jaw=60, mad=1, zoom=1.15, claw=1, armn=[0, -20, 40, 9], armf=[29, 6, -6], hn=[8, 0, 38], hf=[10, 0, 32], ear=48, tail=UP)),
    (.585, dict(x=31, y=0, pitch=14, bend=8, side=-14, neck=[-20], head=[4], jaw=42, zoom=1.13, claw=1, armn=[20, -16, 10, 4], armf=[22, -16, 36], hn=[10, 0, 34], hf=[13, 0, 30])),
    (.645, dict(x=31, y=-12, pitch=-9, bend=14, side=0, neck=[-18], head=[16], jaw=18, mad=1, zoom=1.08, claw=1, fn=[31, 0], ff=[27, 0], hn=[12, 0, 18], hf=[15, 0, 14], tail=UP)),
    (.73, dict(x=27, y=-6, pitch=-4, bend=6, neck=[-10], head=[10], jaw=16, mad=1, ear=24, zoom=1.03, claw=.6, fn=[31, 0], ff=[27, 0], hn=[12, 0], hf=[15, 0], tail=LOWT)),
    (.85, dict(x=9, y=5, pitch=3, bend=-4, jaw=8, mad=.8, ear=12, zoom=1, claw=0, fn=[11, 13, 30], ff=[10, 10, 24], hn=[6, 8, 30], hf=[5, 6, 26])), (.95, dict(x=-1, y=-6, pitch=-3, bend=6, jaw=0, fn=[0, 0], ff=[0, 0], hn=[0, 0], hf=[0, 0])), (1.06, {})], D)), gain=.6)
pounce = follow(keys(aim([    # 강타: 배를 깔고 엉덩이를 씰룩 → 두 앞발을 벌려 덮침 → 목덜미를 물고 좌우로 뒤흔듦 → 으르렁 물러남
    (0, {}), (.10, dict(x=-10, y=-13, pitch=-5, bend=14, side=4, neck=[-16], head=[20], ear=36, mad=1, jaw=10, tail=LOWT)),
    (.17, dict(x=-15, y=-15, pitch=-7, bend=20, side=-8, neck=[-20], head=[26], ear=46, mad=1, jaw=16)), (.245, dict(x=-19, y=-16, pitch=-9, bend=24, side=6, neck=[-22], head=[30], ear=48, mad=1, jaw=18, zoom=1, claw=0, fn=[0, 0], ff=[0, 0], hn=[0, 0], hf=[0, 0], tail=UP)),
    (.315, dict(x=0, y=22, pitch=46, bend=-16, side=0, neck=[-32], head=[2], jaw=48, zoom=1.08, claw=1, armn=[18, 0, 0, 9], armf=[21, 13, -14], hn=[0, 2, 70], hf=[0, 0, 66])),
    (.39, dict(x=22, y=42, pitch=20, bend=-22, neck=[0], head=[0], jaw=66, zoom=1.16, claw=1, armn=[27, 1, -10, 9], armf=[25, 13, -14], hn=[2, 34, 92], hf=[-2, 40, 96], ear=50)),
    (.45, dict(x=36, y=16, pitch=-22, bend=-10, neck=[-10], head=[4], jaw=62, zoom=1.17, claw=1, fn=[42, 18, -14], ff=[44, 14, -10], hn=[-4, 48, 100], hf=[-8, 54, 104])),
    (.475, dict(x=39, y=1, pitch=-24, bend=-2, neck=[-18], head=[0], jaw=18, zoom=1.18, claw=1, fn=[42, 0], ff=[44, 0], hn=[0, 38, 96], hf=[-5, 44, 100], tail=[-70, 0, 0, 0, 6, 0, 16, 0])),
    (.515, dict(y=-6, bend=8, hn=[22, 9, 60], hf=[12, 14, 70])), (.565, dict(x=38, y=-14, pitch=-8, yaw=8, bend=16, side=-15, neck=[-14, 10, 18], head=[6, 8, 28], jaw=16, zoom=1.12, fn=[42, 0], ff=[44, 0], hn=[34, 0, 12], hf=[24, 4, 20])),
    (.65, dict(x=39, y=-9, pitch=-5, yaw=-9, bend=6, side=16, neck=[-6, -12, -18], head=[6, -10, -30], jaw=16, fn=[40, 0], ff=[46, 0], hn=[25, 5, 20], hf=[33, 0, 6])),
    (.735, dict(x=37, y=-14, pitch=-8, yaw=9, bend=14, side=-16, neck=[-16, 12, 18], head=[6, 8, 30], jaw=16, fn=[42, 0], ff=[44, 0], hn=[34, 0, 10], hf=[24, 5, 20])),
    (.82, dict(x=37, y=-8, pitch=-3, yaw=-8, bend=4, side=13, neck=[-4, -10, -14], head=[8, -8, -24], jaw=18, zoom=1.1, mad=1, claw=1, ear=48, fn=[40, 0], ff=[46, 0], hn=[26, 4, 16], hf=[33, 0], tail=UP)),
    (.92, dict(x=26, y=8, pitch=34, yaw=0, bend=-12, side=0, neck=[-22], head=[12, 0, 6], jaw=64, zoom=1.08, mad=1, claw=1, armn=[17, -12, 14, 8], armf=[22, -3, 4], hn=[29, 0], hf=[29, 0], tail=UP)),
    (1.02, dict(x=22, y=2, pitch=10, bend=4, neck=[-4], head=[10], jaw=58, zoom=1.03, mad=1, ear=30, claw=.4, fn=[27, 4, 10], ff=[28, 2, 8], hn=[25, 0], hf=[25, 0])),
    (1.14, dict(x=6, y=6, pitch=2, bend=-4, neck=[0], head=[2], jaw=12, mad=.8, ear=16, zoom=1, claw=0, fn=[10, 13, 30], ff=[11, 14, 32], hn=[8, 10, 34], hf=[8, 8, 28])), (1.25, dict(x=-1, y=-7, pitch=-3, bend=7, jaw=0, fn=[0, 0], ff=[0, 0], hn=[0, 0], hf=[0, 0])), (1.37, {})], D)), gain=.5)
ROAR = dict(pitch=62, bend=-14, neck=[-44], jaw=64, mad=.8, ear=50, claw=1, zoom=1.1, hn=[-2, 0], hf=[0, 0], tail=[-50, 0, 0, 0, 10, 0, 24, 0])
roar = follow(keys(aim([      # 속성 공격: 우뚝 서서 두 앞발을 벌리고 포효 → 온몸으로 내려찍기
    (0, {}), (.08, dict(x=-4, y=-13, pitch=-10, bend=18, neck=[-22], head=[14], ear=40, mad=1, jaw=8, fn=[0, 0], ff=[0, 0])),
    (.17, dict(x=-6, y=11, head=[2], sq=2.4, side=-8, **ROAR, armn=[17, -6, 14, 9], armf=[23, 10, -8])), (.225, dict(x=-7, y=12, head=[8, 0, 4], sq=2.8, side=-10, **{**ROAR, 'pitch': 65}, armn=[14, -9, 20, 10], armf=[25, 13, -14])), (.28, dict(x=-6, y=11, head=[0, 0, -4], sq=2.2, side=-7, **ROAR, armn=[17, -6, 14, 9], armf=[23, 10, -8])),
    (.335, dict(x=-7, y=12, head=[8, 0, 4], sq=2.6, side=-10, **{**ROAR, 'pitch': 66}, armn=[14, -9, 20, 10], armf=[25, 13, -14])),
    (.40, dict(x=0, y=14, pitch=68, bend=-18, side=0, neck=[-44], head=[2], jaw=60, mad=1, sq=1, zoom=1.1, claw=1, armn=[21, 9, -10, 9], armf=[19, 21, -24], hn=[-2, 0, 20], hf=[0, 0, 20])),
    (.46, dict(x=22, y=16, pitch=28, bend=-8, neck=[-28], head=[4], jaw=62, zoom=1.16, claw=1, armn=[27, 4, -6, 7], armf=[26, 9, -8], hn=[2, 4, 70], hf=[4, 2, 66])),
    (.50, dict(x=35, y=-2, pitch=-16, bend=8, neck=[-20], head=[8], jaw=30, mad=1, ear=50, sq=0, zoom=1.18, claw=1, fn=[40, 0], ff=[37, 0], hn=[6, 16, 80], hf=[2, 20, 84], tail=UP)),
    (.55, dict(x=36, y=-15, pitch=-14, bend=18, neck=[-22], head=[20], jaw=20, zoom=1.12, fn=[40, 0], ff=[37, 0], hn=[16, 2, 40], hf=[12, 5, 48])),
    (.63, dict(x=34, y=-10, pitch=-4, bend=6, side=6, neck=[-8, 0, 6], head=[8, 0, 12], jaw=60, mad=1, zoom=1.09, claw=1, ear=44, fn=[40, 0], ff=[37, 0], hn=[25, 0], hf=[24, 0], tail=UP)),
    (.72, dict(x=32, y=-7, pitch=0, bend=2, side=-6, neck=[-4, 0, -6], head=[6, 0, -10], jaw=64, mad=1, zoom=1.06, claw=1, fn=[40, 0], ff=[37, 0], hn=[25, 0], hf=[24, 0])),
    (.81, dict(x=30, y=-5, pitch=2, side=2, neck=[-2], head=[4], jaw=50, mad=1, ear=30, zoom=1.03, claw=.4, fn=[36, 0], ff=[33, 0], hn=[24, 0], hf=[23, 0], tail=LOWT)),
    (.94, dict(x=9, y=6, pitch=3, side=0, jaw=12, mad=.8, zoom=1, claw=0, fn=[13, 14, 30], ff=[12, 11, 26], hn=[8, 9, 32], hf=[8, 7, 28])), (1.04, dict(x=-1, y=-7, bend=7, pitch=-3, fn=[0, 0], ff=[0, 0], hn=[0, 0], hf=[0, 0])), (1.15, {})], D)), gain=.5)
from moves import flinch, rear, drop
LOOP = {'idle': (idle, 16, .0833), 'walk': (walk, 16, .05), 'run': (gallop, 12, .0333)}
u = 1 / 60
CLIPS = {'a1': (swipe, [2*u, 3*u, 3*u, 3*u, 3*u, 2*u, 2*u, 2*u, 3*u, 2*u, 2*u, 2*u, 2*u, 3*u, 3*u, 3*u] + [3*u] * 8, .335, .11),
         'a2': (pounce, [2*u, 3*u, 3*u, 3*u, 3*u, 2*u, 2*u, 2*u, 2*u, 2*u, 2*u, 2*u, 3*u] + [2*u] * 12 + [3*u] * 10, .475, .14),
         'el': (roar, [2*u, 3*u, 2*u, 2*u, 3*u, 3*u, 3*u, 3*u, 2*u, 2*u, 2*u, 2*u, 3*u, 2*u, 3*u, 3*u] + [3*u] * 11, .50, .14), 'hit': (flinch, [2*u, 2*u, 3*u, 3*u, 3*u, 4*u], None, 0),
         'stagger': (rear, [2*u, 2*u, 2*u] + [3*u] * 11, None, 0), 'down': (drop, [2*u] * 4 + [3*u] * 14, None, 0)}
frames = framer(LOOP, CLIPS)
