"""네발 맹수의 동작 — 시간마다 자세를 냄(그림은 없음). 열쇠 자세 사이는 부드러운 곡선, 발은 바닥에 박힌 채 몸만 움직임.
꼬리·귀는 몸보다 늦게 따라옴(follow). 자세 값의 뜻은 quad.py"""
import numpy as np
from scipy.interpolate import PchipInterpolator
TAU = 2 * np.pi; sin, cos = np.sin, np.cos
VEC = {'neck': 3, 'head': 3, 'fn': 4, 'ff': 4, 'hn': 4, 'hf': 4, 'tail': 8}
def keys(K):
    """[(초, {값})…] → t마다 자세. 안 적은 값은 앞뒤 열쇠 사이를 그대로 지나감"""
    ch = {}
    for t, d in K:
        for k, v in d.items():
            v = np.ravel(v).astype(float) if k in VEC else np.array([v], float)
            if k in VEC: v = np.r_[v, np.zeros(VEC[k] - len(v))]
            ch.setdefault(k, []).append((t, v))
    f = {}
    for k, L in ch.items():
        if L[0][0] > K[0][0]: L.insert(0, (K[0][0], L[0][1] * 0))
        if L[-1][0] < K[-1][0]: L.append((K[-1][0], L[-1][1] * 0))
        f[k] = PchipInterpolator([a for a, _ in L], np.stack([b for _, b in L])) if len(L) > 1 else (lambda t, v=L[0][1]: v)
    def at(t):
        t = min(max(t, K[0][0]), K[-1][0]); o = {}
        for k, g in f.items(): v = g(t); o[k] = (v.reshape(4, 2).tolist() if k == 'tail' else v.tolist()) if k in VEC else float(v[0])
        return o
    return at
def follow(at, lag=.035, gain=1.0):
    """꼬리·귀가 몸의 움직임을 늦게 따라오게: 마디마다 조금씩 더 늦은 때의 몸 빠르기로 휨"""
    def g(t):
        o = at(t); T = [list(x) for x in o.get('tail', [[0, 0]] * 4)]; e = .012
        for i in range(4):
            s = t - lag * (i + .6); a, b = at(s - e), at(s + e); d = lambda k, j=None: ((b.get(k, 0) if j is None else b.get(k, [0] * 4)[j]) - (a.get(k, 0) if j is None else a.get(k, [0] * 4)[j])) / (2 * e)
            T[i][0] += np.clip(gain * (-.055 * d('y') + .02 * d('x') - .05 * d('pitch')), -34, 34); T[i][1] += np.clip(gain * (-.05 * d('yaw') - .14 * d('side')), -30, 30)
        o['tail'] = T; o['ear'] = o.get('ear', 0) + float(np.clip(.05 * ((at(t + e).get('x', 0) - at(t - e).get('x', 0)) / (2 * e)), 0, 22)); return o
    return g
def foot(ph, duty, fwd, back, lift, curl, roll=32):
    """발 하나의 한 바퀴: 디딤(뒤로 고르게) → 뒤꿈치 들림 → 접어서 앞으로. ph 0 = 닿는 순간"""
    ph %= 1
    if ph < duty: k = ph / duty; r = max(0, (k - .68) / .32); return [fwd - (fwd + back) * k, 0, roll * r * r]
    k = (ph - duty) / (1 - duty); e = k - sin(TAU * k) / TAU * .82
    return [-back + (fwd + back) * e, lift * sin(np.pi * k ** .82) ** 1.15, roll + (curl - roll) * min(1, k / .3) if k < .3 else curl * (1 - ((k - .3) / .7)) ** 1.1 - 10 * sin(np.pi * k) * (k > .6)]

def idle(t):      # t 0~1 한 바퀴
    b = sin(TAU * t); c = sin(TAU * t - .9); tw = np.exp(-((t - .62) / .035) ** 2)
    return dict(y=.55 * b - .4, sq=.5 + .5 * b, neck=[1.4 * c, 0, 0], head=[-1.2 * sin(TAU * t - 1.4), 0, 0], ear=26 * tw, tail=[[2 * sin(TAU * t - 1), 5 * sin(TAU * t - .4)], [2.5 * sin(TAU * t - 1.7), 7 * sin(TAU * t - 1.2)], [3 * sin(TAU * t - 2.4), 8 * sin(TAU * t - 2)], [4 * sin(TAU * t - 3.1), 9 * sin(TAU * t - 2.8)]])
def trot(t):      # 늑대의 잰걸음: 대각선 두 발이 함께
    F = lambda p: foot(t + p, .54, 11, 12, 9.5, 62); H = lambda p: foot(t + p, .56, 12, 12, 7, 46); w = TAU * t; b = cos(2 * w - .9)
    return dict(y=-1.6 - 1.5 * b, pitch=1.2 * sin(2 * w + .3), roll=1.4 * sin(w), side=2.5 * sin(w + .4), yaw=0, bend=1.5 * sin(2 * w), neck=[-9 + 2 * sin(2 * w + .9), 0, 0], head=[8 - 2.4 * sin(2 * w + .5), 0, 1.5 * sin(w)], ear=8 + 5 * sin(2 * w - .5),
                fn=F(0), hf=H(.02), ff=F(.5), hn=H(.52), tail=[[-10 + 4 * sin(2 * w - .6), 6 * sin(w - .6)], [4 * sin(2 * w - 1.4), 8 * sin(w - 1.3)], [5 * sin(2 * w - 2.2), 9 * sin(w - 2)], [6 * sin(2 * w - 3), 10 * sin(w - 2.7)]])
def gallop(t):    # 전력 질주: 뒷발 차고 몸을 쭉 폄 → 앞발 딛고 → 몸을 동그랗게 모음
    F = lambda p: foot(t - p, .3, 17, 17, 14, 80, 44); H = lambda p: foot(t - p, .3, 21, 17, 9, 50, 46); w = TAU * t
    return dict(x=2 * sin(w), y=-1.5 + 3.4 * sin(w - .75) + 1.2 * sin(2 * w), pitch=7.5 * sin(w - .5), bend=20 * cos(w - .35), neck=[-24 - 9 * sin(w - .7), 0, 0], head=[20 + 3 * sin(w - 1), 0, 0], jaw=16 + 5 * sin(w), ear=52, mad=.7,
                hn=H(.0), hf=H(.12), fn=F(.44), ff=F(.56), tail=[[-46 + 12 * sin(w - 1), 0], [9 * sin(w - 1.8), 3], [11 * sin(w - 2.6), -3], [12 * sin(w - 3.4), 0]])
UP = [-46, 0, -8, 0, 4, 0, 10, 0]     # 꼬리 세움
snap2 = follow(keys([     # 기본 공격: 낮게 도사림 → 왼쪽 콱 → 오른쪽 콱
    (0, {}), (.11, dict(x=-6, y=-6, pitch=-9, bend=6, neck=[-20], head=[20], ear=42, mad=1, jaw=13, tail=UP)),
    (.21, dict(x=-10, y=-9, pitch=-13, bend=10, neck=[-24], head=[27], ear=48, mad=1, jaw=20, fn=[0, 0], ff=[0, 0], hn=[0, 0], hf=[0, 0], tail=UP)),
    (.29, dict(x=8, y=3, pitch=9, bend=-7, neck=[2, 0, -8], head=[5, 8, -10], jaw=54, fn=[14, 12, 24], ff=[17, 15, 30], hn=[0, 0, 30], hf=[0, 0, 26])),
    (.335, dict(x=18, y=-3, pitch=-5, bend=-3, neck=[-13, 0, 10], head=[-4, -4, 14], jaw=5, fn=[21, 0], ff=[24, 0], hn=[2, 0, 44], hf=[2, 0, 40])),
    (.40, dict(x=18, y=-5, pitch=-6, neck=[-13, 0, 10], head=[-5, -5, 15], jaw=4, fn=[21, 0], ff=[24, 0])),
    (.485, dict(x=12, y=0, pitch=4, bend=2, neck=[14, 0, 0], head=[8, 24, -26], jaw=56, fn=[21, 0], ff=[24, 0], hn=[2, 0, 10], hf=[2, 0, 10])),
    (.545, dict(x=23, y=-5, pitch=-7, bend=-3, neck=[-17, 0, -8], head=[-6, 22, -24], jaw=4, mad=1, fn=[21, 0], ff=[24, 0], hn=[2, 0, 46], hf=[4, 0, 42], ear=48, tail=UP)),
    (.63, dict(x=20, y=-5, pitch=-6, neck=[-14], head=[4, 12, -10], jaw=12, mad=1, fn=[21, 0], ff=[24, 0], hn=[2, 0, 24], hf=[4, 0, 20])),
    (.74, dict(x=5, y=3, pitch=5, neck=[2], head=[4], jaw=8, mad=.8, ear=20, fn=[8, 8, 20], ff=[8, 5, 14], hn=[0, 0, 4], hf=[0, 0, 4])), (.86, dict(y=-2, fn=[0, 0], ff=[0, 0], hn=[0, 0], hf=[0, 0])), (.94, {})]))
pounce = follow(keys([    # 강타: 웅크림 → 높이 덮침 → 물고 세차게 흔듦
    (0, {}), (.12, dict(x=-7, y=-10, pitch=-5, bend=12, neck=[-22], head=[24], ear=40, mad=1, jaw=8, tail=UP)),
    (.24, dict(x=-12, y=-14, pitch=-8, bend=18, neck=[-26], head=[31], ear=50, mad=1, jaw=16, fn=[0, 0], ff=[0, 0], hn=[0, 0], hf=[0, 0], tail=UP)),
    (.315, dict(x=6, y=11, pitch=32, bend=-8, neck=[-4], head=[-8], jaw=40, fn=[12, 30, 40], ff=[16, 34, 40], hn=[0, 0, 55], hf=[0, 0, 52])),
    (.39, dict(x=24, y=27, pitch=10, bend=-13, neck=[2], head=[2], jaw=64, fn=[37, 35, 10], ff=[42, 37, 6], hn=[2, 21, 80], hf=[0, 25, 84], ear=54)),
    (.455, dict(x=33, y=6, pitch=-15, bend=-4, neck=[-14], head=[-2], jaw=26, fn=[38, 3, -6], ff=[42, 0], hn=[18, 18, 60], hf=[16, 22, 66])),
    (.475, dict(x=34, y=1, pitch=-16, bend=0, neck=[-18], head=[-6], jaw=10, fn=[38, 0], ff=[42, 0], hn=[22, 14, 54], hf=[20, 18, 58])),
    (.56, dict(x=33, y=-9, pitch=-7, bend=12, side=-9, neck=[-14, 16, 16], head=[2, 26, 30], jaw=12, fn=[38, 0], ff=[42, 0], hn=[27, 0, 8], hf=[27, 0, 10])),
    (.635, dict(x=33, y=-8, pitch=-7, bend=8, side=10, neck=[-14, -12, -16], head=[2, -14, -32], jaw=10, fn=[38, 0], ff=[42, 0], hn=[27, 0], hf=[27, 0])),
    (.71, dict(x=32, y=-9, pitch=-7, bend=8, side=-10, neck=[-14, 18, 16], head=[2, 27, 32], jaw=12, fn=[38, 0], ff=[42, 0], hn=[27, 0], hf=[27, 0])),
    (.785, dict(x=32, y=-7, pitch=-6, bend=6, side=9, neck=[-12, -9, -14], head=[2, -12, -26], jaw=10, mad=1, ear=50, fn=[38, 0], ff=[42, 0], hn=[27, 0], hf=[27, 0], tail=UP)),
    (.87, dict(x=28, y=-6, pitch=0, bend=4, side=0, neck=[4], head=[8], jaw=34, mad=1, fn=[36, 0], ff=[38, 0], hn=[25, 0, 14], hf=[25, 0, 10])),
    (.98, dict(x=10, y=6, pitch=2, bend=-2, neck=[0], head=[2], jaw=10, mad=.7, ear=20, fn=[16, 9, 24], ff=[18, 11, 28], hn=[10, 8, 30], hf=[10, 6, 26])), (1.08, dict(x=1, y=-5, pitch=-2, bend=5, jaw=3, fn=[1, 0], ff=[1, 0], hn=[1, 0], hf=[1, 0])), (1.2, {})]))
HOWL = dict(pitch=9, neck=[24], jaw=34, eye=1, ear=52, mad=0, tail=[-20, 0, 0, 0, 4, 0, 6, 0])
howl = follow(keys([      # 속성 공격: 하늘에 대고 울부짖음 → 그대로 덮쳐 물어 던짐
    (0, {}), (.08, dict(y=-6, pitch=-5, bend=6, neck=[-22], head=[-6], eye=1, ear=30, sq=.6, fn=[0, 0], ff=[0, 0])),
    (.17, dict(x=-4, y=-1, head=[50], sq=1.5, **HOWL)), (.23, dict(x=-4.6, y=-.4, head=[54, 0, 3], sq=1.2, **{**HOWL, 'jaw': 40})), (.29, dict(x=-4, y=-1, head=[51, 0, -3], sq=.9, **HOWL)), (.35, dict(x=-5, y=-3, head=[50], sq=.4, **HOWL, fn=[0, 0], ff=[0, 0], hn=[0, 0], hf=[0, 0])),
    (.41, dict(x=-6, y=-7, pitch=-2, bend=8, neck=[-6], head=[14], jaw=48, eye=0, mad=1, sq=0, fn=[0, 0, 10], ff=[0, 0, 10], hn=[0, 0], hf=[0, 0], tail=UP)),
    (.465, dict(x=14, y=7, pitch=10, bend=-10, neck=[-6], head=[6, 14, -16], jaw=60, fn=[24, 16, 20], ff=[27, 19, 20], hn=[2, 0, 52], hf=[2, 0, 50])),
    (.50, dict(x=25, y=0, pitch=-6, bend=-5, neck=[-14, 0, -8], head=[-4, 16, -20], jaw=8, eye=0, mad=1, ear=50, fn=[29, 0], ff=[33, 0], hn=[8, 6, 60], hf=[6, 8, 60])),
    (.585, dict(x=25, y=-7, pitch=-8, bend=8, side=-7, neck=[-18, 14, 14], head=[0, 24, 28], jaw=10, fn=[29, 0], ff=[33, 0], hn=[17, 0], hf=[17, 0])),
    (.68, dict(x=23, y=2, pitch=9, bend=0, side=11, neck=[20, -16, -14], head=[16, -24, -30], jaw=12, eye=0, mad=1, fn=[29, 0, 12], ff=[33, 0, 12], hn=[17, 0], hf=[17, 0], tail=UP)),
    (.78, dict(x=20, y=0, pitch=5, side=4, neck=[10, -4, -4], head=[10, -8, -8], jaw=36, mad=.9, ear=30, fn=[26, 0], ff=[30, 0], hn=[16, 0], hf=[16, 0])),
    (.9, dict(x=7, y=5, pitch=2, jaw=8, mad=.6, fn=[10, 9, 24], ff=[12, 7, 20], hn=[6, 6, 24], hf=[6, 4, 20])), (1.0, dict(y=-4, bend=4, fn=[0, 0], ff=[0, 0], hn=[0, 0], hf=[0, 0])), (1.1, {})]))
flinch = follow(keys([(0, dict(x=-3, pitch=4, neck=[8], head=[10], eye=.6, ear=30)), (.04, dict(x=-8, y=-2, pitch=7, bend=6, side=6, neck=[16, 0, 8], head=[16, -16, 16], jaw=26, eye=1, ear=54, fn=[-1, 5, 16], ff=[-2, 3, 10], tail=[14, 0, 8, 0, 6, 0, 0, 0])), (.1, dict(x=-10, y=-5, pitch=2, bend=9, neck=[4, 0, 4], head=[2, -8, 8], jaw=14, eye=1, ear=50, fn=[-5, 0], ff=[-5, 0])), (.2, dict(x=-4, y=-3, pitch=-1, eye=.5, ear=20, fn=[-2, 0], ff=[-2, 0])), (.27, {})]))
rear = follow(keys([(0, dict(x=-4, y=1, pitch=8, neck=[12], head=[16], eye=1, jaw=20, ear=40)), (.07, dict(x=-12, y=4, pitch=24, bend=-6, neck=[18, 0, 8], head=[24, -14, 16], jaw=44, eye=1, ear=56, fn=[-4, 21, 30], ff=[2, 17, 20], hn=[0, 0], hf=[0, 0])),
    (.16, dict(x=-17, y=2, pitch=34, bend=0, neck=[4, 0, 4], head=[10, -10, 10], jaw=36, eye=1, ear=50, fn=[-8, 33, 50], ff=[2, 30, 44], hn=[-2, 0], hf=[-8, 4, 10])), (.26, dict(x=-13, y=-4, pitch=8, bend=8, neck=[-12], head=[-4], jaw=16, eye=.9, fn=[-8, 6, 0], ff=[-5, 3, 0], hn=[-6, 0], hf=[-8, 0])),
    (.33, dict(x=-10, y=-11, pitch=-9, bend=13, neck=[-22], head=[8, 0, 6], jaw=12, eye=.8, ear=44, fn=[-6, 0], ff=[-4, 0], hn=[-6, 0], hf=[-6, 0])), (.45, dict(x=-3, y=-3, pitch=-2, bend=3, neck=[-6], head=[6], eye=0, mad=.6, ear=16, fn=[-2, 0], ff=[-1, 0], hn=[-2, 0], hf=[-1, 0])), (.54, {})]))
LIE = dict(x=2, y=-22, pitch=-1, bend=2, neck=[-46, -6, 0], head=[38, -10, 6], eye=1, ear=28, fn=[20, 0, 0, 3], ff=[13, 0, 0, -2], hn=[8, 0, 0, 6], hf=[6, 0, 0, -4])
drop = follow(keys([(0, dict(x=-3, pitch=4, neck=[8], head=[8, 0, 6], eye=.7, ear=30)), (.08, dict(x=-7, y=-1, pitch=9, bend=-4, neck=[18], head=[24, -10, 14], jaw=34, eye=1, ear=52, fn=[-2, 7, 20], ff=[-2, 3, 10])),
    (.2, dict(x=-3, y=-9, pitch=-10, bend=8, neck=[-8], head=[-4, 0, 10], jaw=16, eye=1, fn=[2, 0, 10], ff=[1, 0], hn=[0, 0], hf=[0, 0])), (.33, dict(x=2, y=-15, pitch=-13, bend=8, neck=[-22], head=[12, 0, 8], jaw=10, eye=1, fn=[12, 0], ff=[8, 0], hn=[4, 0, 10], hf=[3, 0, 10], tail=[-30, 0, -10, 0, 0, 0, 0, 0])),
    (.42, dict(LIE, y=-21, pitch=-5, neck=[-36], head=[26, 0, 8], jaw=8, tail=[-54, 0, -14, 0, 4, 0, 10, 0])), (.5, dict(LIE, y=-19, pitch=-3, neck=[-38, -4, 0], head=[44, -6, 2], jaw=12, tail=[-40, 0, -10, 0, 10, 0, 14, 0])), (.6, dict(LIE, jaw=0, tail=[-8, 0, 6, 0, 16, 0, 20, 0])), (.72, dict(LIE, jaw=0, tail=[-20, 0, 6, 0, 18, 0, 24, 0])), (.8, dict(LIE, jaw=0, tail=[-19, 0, 6, 0, 18, 0, 24, 0]))]))
# 이름: (자세 함수, 장마다 초, 닿는 장, 멈칫 초). 한 바퀴 도는 것은 장 수와 한 장의 초
LOOP = {'idle': (idle, 16, .0833), 'walk': (trot, 16, .05), 'run': (gallop, 12, .0333)}
u = 1 / 60
CLIPS = {'a1': (snap2, [3*u, 3*u, 3*u, 4*u, 2*u, 2*u, 4*u, 2*u, 3*u, 2*u, 2*u, 5*u, 4*u, 3*u, 3*u, 3*u, 3*u, 3*u], .335, .10), 'a2': (pounce, [3*u, 3*u, 4*u, 4*u, 2*u, 2*u, 2*u, 2*u, 2*u, 2*u, 2*u, 3*u, 2*u, 2*u, 2*u, 2*u, 2*u, 2*u, 2*u, 2*u, 3*u, 3*u, 3*u, 3*u, 3*u, 4*u, 4*u], .475, .13),
         'el': (howl, [3*u, 2*u, 3*u, 3*u, 3*u, 3*u, 3*u, 3*u, 2*u, 2*u, 2*u, 3*u, 2*u, 3*u, 3*u, 2*u, 3*u, 3*u, 3*u, 4*u, 4*u, 4*u], .50, .13), 'hit': (flinch, [2*u, 2*u, 2*u, 3*u, 3*u, 3*u], None, 0),
         'stagger': (rear, [2*u, 2*u, 3*u, 3*u, 3*u, 3*u, 3*u, 3*u, 4*u, 4*u], None, 0), 'down': (drop, [2*u] * 3 + [3*u] * 13, None, 0)}
def frames(name):
    """장마다 (자세, 초), 닿는 장 번호"""
    if name in LOOP: f, n, d = LOOP[name]; return [(f(i / n), d) for i in range(n)], None
    f, du, hit, _ = CLIPS[name]; s = np.r_[0, np.cumsum(du)[:-1]]; h = None if hit is None else int(np.abs(s - hit).argmin()); at = s + np.array(du) * .35
    if h is not None: at[h] = hit
    return [(f(t), d) for t, d in zip(at, du)], h
