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
            v = np.ravel(v).astype(float) if k in VEC else np.array([v - (k == 'zoom')], float)      # zoom은 1에서 벗어난 만큼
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
def aim(K, D):
    """armn·armf(앞발을 어깨에서 [앞으로, 위로, 발끝 숙임, 옆으로]만큼 떨어진 곳에) → fn·ff(선 자리에서 옮긴 양). 몸을 세우고 팔을 휘두르는 동작을 쓰기 쉽게"""
    from quad import pose
    base = keys([(t, {k: v for k, v in d.items() if k[:3] != 'arm'}) for t, d in K]); o = []; S = D['fore']
    for t, d in K:
        d = dict(d)
        for k, z in (('n', 1), ('f', -1)):
            if 'arm' + k in d: a = [*d.pop('arm' + k), 0, 0][:4]; q = (pose(D, base(t))['chest'] @ np.r_[S['top'][:2], S['top'][2] * z, 1])[:3]; x = q[0] + a[0]; d['f' + k] = [x - S['foot'][0] - S['stag'] * (z < 0), q[1] + a[1] - .083 * x, a[2], a[3]]
        o.append((t, d))
    return o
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
    return dict(y=1.0 * b - .8, sq=.6 + 1.1 * b, neck=[2.2 * c, 0, 0], head=[-2 * c, 0, 0], ear=30 * tw, tail=[[3 * sin(TAU * t - 1), 8 * sin(TAU * t - .4)], [4 * sin(TAU * t - 1.7), 11 * sin(TAU * t - 1.2)], [5 * sin(TAU * t - 2.4), 13 * sin(TAU * t - 2)], [6 * sin(TAU * t - 3.1), 15 * sin(TAU * t - 2.8)]])
def trot(t):      # 늑대의 잰걸음: 대각선 두 발이 함께, 통통 튀며 발을 높이 듦
    F = lambda p: foot(t + p, .5, 15, 13, 11.5, 72); H = lambda p: foot(t + p, .52, 15, 15, 10, 58); w = TAU * t; b = cos(2 * w - .9)
    return dict(y=-1.4 - 2.6 * b, pitch=1.2 * sin(2 * w + .3), roll=.6 * sin(w), side=2 * sin(w + .4), bend=2 * sin(2 * w), neck=[-6 + 2 * sin(2 * w + .9), 0, 0], head=[6 - 2 * sin(2 * w + .5), 0, 0], ear=9 + 9 * sin(2 * w - .5),
                fn=F(0), hf=H(.02), ff=F(.5), hn=H(.52), tail=[[-16 + 7 * sin(2 * w - .6), 8 * sin(w - .6)], [7 * sin(2 * w - 1.4), 10 * sin(w - 1.3)], [9 * sin(2 * w - 2.2), 12 * sin(w - 2)], [10 * sin(2 * w - 3), 13 * sin(w - 2.7)]])
def gallop(t):    # 전력 질주: 뒷발 차고 몸을 쭉 펴 날아감 → 앞발 딛고 → 몸을 동그랗게 모음
    F = lambda p: foot(t - p, .27, 22, 20, 18, 92, 52); H = lambda p: foot(t - p, .28, 27, 21, 13, 62, 58); w = TAU * t
    return dict(x=3 * sin(w), y=.5 + 6 * sin(w - .75) + 2 * sin(2 * w), pitch=13 * sin(w - .5), bend=32 * cos(w - .35), neck=[-22 - 14 * sin(w - .7), 0, 0], head=[20 + 5 * sin(w - 1), 0, 0], jaw=26 + 12 * sin(w), ear=52, mad=.8,
                hn=H(.0), hf=H(.11), fn=F(.45), ff=F(.56), tail=[[-52 + 18 * sin(w - 1), 0], [14 * sin(w - 1.8), 4], [17 * sin(w - 2.6), -4], [18 * sin(w - 3.4), 0]])
UP = [-58, 0, -10, 0, 6, 0, 14, 0]     # 꼬리 세움
snap2 = follow(keys([     # 기본 공격: 바닥에 붙을 듯 도사림 → 튀어 나가 콱 → 고개를 젖혔다 더 크게 콱
    (0, {}), (.10, dict(x=-10, y=-9, pitch=-13, bend=10, neck=[-18], head=[24], ear=42, mad=1, jaw=16, tail=UP)),
    (.215, dict(x=-18, y=-13, pitch=-19, bend=16, neck=[-22], head=[34], ear=50, mad=1, jaw=22, fn=[0, 0], ff=[0, 0], hn=[0, 0], hf=[0, 0], tail=UP)),
    (.285, dict(x=14, y=8, pitch=13, bend=-14, neck=[0, 0, -8], head=[2, 4, -12], jaw=62, zoom=1.06, fn=[26, 20, 24], ff=[30, 24, 30], hn=[0, 0, 56], hf=[2, 0, 52])),
    (.335, dict(x=30, y=-4, pitch=-8, bend=-6, neck=[-16, 0, 12], head=[-4, -4, 18], jaw=5, zoom=1.1, fn=[33, 0], ff=[37, 0], hn=[6, 4, 66], hf=[8, 2, 62])),
    (.40, dict(x=31, y=-7, pitch=-9, bend=0, neck=[-16, 0, 12], head=[-6, -5, 20], jaw=5, zoom=1.09, fn=[33, 0], ff=[37, 0], hn=[12, 0, 40], hf=[14, 0, 40])),
    (.485, dict(x=18, y=4, pitch=13, bend=8, neck=[16, 0, 0], head=[0, 5, -22], jaw=66, zoom=1.07, fn=[33, 0, 8], ff=[37, 0, 8], hn=[12, 0, 8], hf=[14, 0, 8])),
    (.545, dict(x=39, y=-9, pitch=-14, bend=-4, neck=[-24, 0, -10], head=[-6, 8, -26], jaw=5, mad=1, zoom=1.16, fn=[34, 0], ff=[39, 0], hn=[13, 2, 66], hf=[16, 0, 60], ear=50, tail=UP)),
    (.63, dict(x=36, y=-10, pitch=-10, bend=6, neck=[-18], head=[6, 4, -12], jaw=17, mad=1, zoom=1.1, fn=[34, 0], ff=[39, 0], hn=[14, 0, 24], hf=[17, 0, 20])),
    (.76, dict(x=10, y=11, pitch=9, bend=-6, neck=[4], head=[4], jaw=18, mad=.9, ear=20, zoom=1, fn=[14, 17, 34], ff=[15, 13, 28], hn=[6, 9, 34], hf=[5, 7, 30])), (.87, dict(x=-2, y=-7, pitch=-5, bend=8, jaw=0, fn=[0, 0], ff=[0, 0], hn=[0, 0], hf=[0, 0])), (.97, {})]))
pounce = follow(keys([    # 강타: 납작 웅크려 엉덩이를 씰룩 → 머리 위로 솟구쳐 내리꽂힘 → 물고 온몸을 채찍처럼 흔듦 → 뜯어 올림
    (0, {}), (.10, dict(x=-12, y=-13, pitch=-6, bend=16, side=4, neck=[-20], head=[26], ear=40, mad=1, jaw=12, tail=UP)),
    (.17, dict(x=-17, y=-14, pitch=-8, bend=22, side=-7, neck=[-24], head=[33], ear=50, mad=1, jaw=18)), (.245, dict(x=-20, y=-15, pitch=-10, bend=25, side=5, neck=[-26], head=[37], ear=52, mad=1, jaw=20, zoom=1, fn=[0, 0], ff=[0, 0], hn=[0, 0], hf=[0, 0], tail=UP)),
    (.315, dict(x=2, y=26, pitch=44, bend=-14, side=0, neck=[-2], head=[-12], jaw=44, zoom=1.08, fn=[12, 48, 40], ff=[16, 52, 40], hn=[0, 3, 74], hf=[0, 0, 70])),
    (.39, dict(x=24, y=46, pitch=16, bend=-20, neck=[6], head=[2], jaw=72, zoom=1.16, fn=[40, 60, 4], ff=[46, 62, 0], hn=[4, 40, 92], hf=[0, 45, 96], ear=54)),
    (.45, dict(x=36, y=17, pitch=-26, bend=-8, neck=[-10], head=[0], jaw=52, zoom=1.17, fn=[44, 14, -8], ff=[48, 9, 0], hn=[-2, 52, 100], hf=[-6, 58, 104])),
    (.475, dict(x=39, y=0, pitch=-28, bend=0, neck=[-20], head=[-4], jaw=10, zoom=1.18, fn=[44, 0], ff=[48, 0], hn=[2, 40, 96], hf=[-3, 46, 100], tail=[-40, 0, -8, 0, 0, 0, 6, 0])),
    (.515, dict(y=-6, bend=9, hn=[24, 9, 60], hf=[14, 14, 70])), (.56, dict(x=38, y=-14, pitch=-8, yaw=8, bend=18, side=-15, neck=[-16, 10, 20], head=[4, 8, 34], jaw=13, zoom=1.12, fn=[44, 0], ff=[48, 0], hn=[36, 0, 12], hf=[27, 4, 20])),
    (.635, dict(x=39, y=-10, pitch=-6, yaw=-9, bend=8, side=16, neck=[-8, -12, -20], head=[4, -10, -36], jaw=12, fn=[42, 0], ff=[50, 0], hn=[27, 5, 20], hf=[36, 0, 6])),
    (.71, dict(x=37, y=-14, pitch=-9, yaw=9, bend=14, side=-16, neck=[-18, 12, 20], head=[4, 8, 36], jaw=13, fn=[44, 0], ff=[48, 0], hn=[36, 0, 10], hf=[27, 5, 20])),
    (.785, dict(x=38, y=-9, pitch=-5, yaw=-9, bend=6, side=15, neck=[-6, -11, -18], head=[6, -10, -32], jaw=12, zoom=1.12, mad=1, ear=50, fn=[42, 0], ff=[50, 0], hn=[28, 4, 16], hf=[36, 0], tail=UP)),
    (.88, dict(x=28, y=7, pitch=30, yaw=0, bend=-10, side=0, neck=[20], head=[14, 0, 8], jaw=16, zoom=1.08, mad=1, fn=[34, 24, 30], ff=[38, 20, 24], hn=[32, 0], hf=[32, 0], tail=UP)),
    (.97, dict(x=22, y=2, pitch=14, bend=2, neck=[10], head=[12], jaw=52, zoom=1.02, mad=1, ear=30, fn=[30, 5, 10], ff=[32, 3, 8], hn=[28, 0], hf=[28, 0])),
    (1.08, dict(x=6, y=9, pitch=2, bend=-4, neck=[0], head=[2], jaw=12, mad=.8, ear=20, zoom=1, fn=[10, 13, 30], ff=[12, 15, 34], hn=[8, 12, 36], hf=[8, 9, 30])), (1.18, dict(x=-1, y=-8, pitch=-4, bend=9, jaw=0, fn=[0, 0], ff=[0, 0], hn=[0, 0], hf=[0, 0])), (1.3, {})]), gain=.55)
HOWL = dict(loose=44, pitch=22, bend=-8, neck=[20], jaw=52, eye=1, ear=52, mad=0, tail=[-34, 0, -4, 0, 6, 0, 10, 0], hn=[0, 0], hf=[0, 0])
howl = follow(keys([      # 속성 공격: 몸을 말았다가 앞발을 들고 하늘에 울부짖음 → 그대로 날아가 물어 휘두름
    (0, {}), (.08, dict(x=2, y=-13, pitch=-12, bend=18, neck=[-24], head=[-8], eye=1, ear=30, sq=1, fn=[0, 0], ff=[0, 0])),
    (.165, dict(x=-8, y=3, head=[30], sq=2.6, zoom=1.05, **HOWL, fn=[-2, 13, 40], ff=[2, 10, 34])), (.215, dict(x=-9, y=4, head=[34, 0, 4], sq=2.2, **{**HOWL, 'jaw': 60}, fn=[-2, 15, 46], ff=[2, 12, 40])), (.265, dict(x=-8, y=3, head=[30, 0, -4], sq=1.8, **HOWL, fn=[-2, 14, 42], ff=[2, 11, 36])),
    (.315, dict(x=-9, y=3, head=[33, 0, 3], sq=1.2, zoom=1.05, **{**HOWL, 'jaw': 58}, fn=[-2, 13, 40], ff=[2, 10, 34])),
    (.39, dict(x=-15, y=-14, pitch=-8, bend=20, neck=[-20], head=[32], jaw=24, eye=0, mad=1, sq=0, zoom=1, fn=[0, 0, 0], ff=[0, 0, 0], hn=[0, 0], hf=[0, 0], tail=UP)),
    (.455, dict(x=16, y=23, pitch=16, bend=-16, neck=[-2], head=[2, 5, -14], jaw=70, zoom=1.12, fn=[32, 34, 14], ff=[36, 37, 10], hn=[0, 14, 80], hf=[0, 18, 84])),
    (.50, dict(x=36, y=0, pitch=-16, bend=-4, neck=[-16, 0, -8], head=[-4, 7, -24], jaw=8, eye=0, mad=1, ear=50, zoom=1.16, fn=[41, 0], ff=[45, 0], hn=[2, 22, 86], hf=[-2, 27, 90])),
    (.545, dict(y=-7, bend=8, hn=[20, 5, 50], hf=[10, 9, 60])), (.59, dict(x=36, y=-14, pitch=-10, yaw=8, bend=18, side=-14, neck=[-20, 12, 18], head=[2, 8, 34], jaw=12, zoom=1.1, fn=[41, 0], ff=[45, 0], hn=[32, 0, 8], hf=[24, 4, 16])),
    (.69, dict(x=31, y=8, pitch=24, yaw=-10, bend=-6, side=16, neck=[22, -12, -16], head=[14, -10, -34], jaw=14, zoom=1.08, eye=0, mad=1, fn=[36, 18, 30], ff=[40, 14, 24], hn=[28, 0], hf=[28, 0], tail=UP)),
    (.79, dict(x=26, y=0, pitch=8, yaw=0, side=4, neck=[12, 0, -4], head=[12, 0, -8], jaw=56, mad=1, ear=30, zoom=1.02, fn=[33, 0], ff=[36, 0], hn=[25, 0], hf=[25, 0])),
    (.92, dict(x=8, y=9, pitch=3, jaw=12, mad=.8, zoom=1, fn=[12, 14, 30], ff=[14, 11, 26], hn=[8, 11, 32], hf=[8, 8, 28])), (1.03, dict(x=-1, y=-8, bend=9, pitch=-3, fn=[0, 0], ff=[0, 0], hn=[0, 0], hf=[0, 0])), (1.14, {})]))
flinch = follow(keys([(0, dict(x=-6, pitch=8, neck=[12], head=[12, 0, 10], eye=1, ear=30, jaw=30)), (.045, dict(x=-17, y=2, pitch=15, bend=12, side=12, neck=[22, 0, 14], head=[14, -10, 28], jaw=44, eye=1, loose=12, ear=54, fn=[-6, 14, 34], ff=[-6, 9, 24], hn=[-3, 0], hf=[-3, 0], tail=[24, 0, 14, 0, 10, 0, 0, 0])),
    (.12, dict(x=-19, y=-10, pitch=-4, bend=18, side=4, neck=[-6, 0, 6], head=[4, -6, 14], jaw=17, eye=1, ear=50, fn=[-13, 0], ff=[-13, 0], hn=[-6, 0], hf=[-6, 0])), (.22, dict(x=-7, y=-7, pitch=-4, bend=8, eye=.5, ear=20, mad=.5, fn=[-5, 0], ff=[-5, 0], hn=[-2, 0], hf=[-2, 0])), (.3, {})]))
rear = follow(keys([(0, dict(x=-8, y=4, pitch=14, neck=[16], head=[16, 0, 8], eye=1, jaw=40, ear=40)), (.06, dict(x=-20, y=15, pitch=38, bend=-10, neck=[20, 0, 10], head=[18, -8, 22], jaw=60, eye=1, loose=16, ear=56, fn=[-6, 38, 40], ff=[2, 32, 30], hn=[-8, 6, 34], hf=[-6, 9, 40])),
    (.15, dict(x=-31, y=15, pitch=56, bend=4, neck=[0, 0, 6], head=[6, -8, 14], jaw=50, eye=1, loose=14, ear=50, fn=[-20, 58, 60], ff=[-8, 54, 54], hn=[-20, 10, 20], hf=[-16, 13, 26])), (.24, dict(x=-33, y=-5, pitch=30, bend=18, neck=[-12], head=[0], jaw=26, eye=1, fn=[-24, 26, 20], ff=[-16, 20, 16], hn=[-24, 0], hf=[-22, 0])),
    (.31, dict(x=-28, y=-17, pitch=-10, bend=22, neck=[-24], head=[12, 0, 8], jaw=16, eye=1, ear=44, fn=[-19, 0], ff=[-16, 0], hn=[-24, 0], hf=[-22, 0])), (.38, dict(x=-23, y=-11, pitch=-8, bend=14, neck=[-14, 0, 14], head=[8, 0, 20], eye=1, jaw=10, fn=[-19, 0], ff=[-16, 0], hn=[-20, 0], hf=[-18, 0])), (.45, dict(x=-18, y=-10, pitch=-6, bend=10, neck=[-12, 0, -14], head=[10, 0, -20], eye=.5, mad=.6, jaw=10, fn=[-16, 0], ff=[-14, 0], hn=[-14, 0], hf=[-12, 0])),
    (.55, dict(x=-6, y=3, pitch=3, mad=.8, eye=0, jaw=16, ear=16, fn=[-6, 8, 20], ff=[-4, 6, 16], hn=[-5, 6, 20], hf=[-3, 4, 16])), (.62, dict(y=-4)), (.68, {})]))
LIE = dict(x=0, y=-22, pitch=-8, bend=-5, neck=[-26, 0, 0], head=[32, 0, 4], eye=1, ear=28, fn=[25, 0, 0, 2], ff=[19, 0, 0, -2], hn=[-28, 0, 66, 4], hf=[-22, 0, 66, -2])
drop = follow(keys([(0, dict(x=-6, y=2, pitch=10, neck=[12], head=[10, 0, 10], eye=1, ear=30, jaw=36)), (.08, dict(x=-15, y=16, pitch=30, bend=-8, neck=[18], head=[20, -8, 20], jaw=58, eye=1, loose=12, ear=54, fn=[-8, 34, 40], ff=[-4, 28, 34], hn=[-6, 10, 40], hf=[-4, 13, 46])),
    (.18, dict(x=-12, y=11, pitch=6, bend=8, neck=[4], head=[6, 0, 14], jaw=40, eye=1, fn=[4, 22, 30], ff=[4, 26, 34], hn=[-4, 14, 40], hf=[-2, 17, 44], tail=[-60, 0, -14, 0, 6, 0, 16, 0])), (.27, dict(x=-6, y=-18, pitch=-20, bend=14, neck=[-20], head=[6, 0, 10], jaw=26, eye=1, fn=[14, 0], ff=[10, 0], hn=[2, 6, 40], hf=[2, 8, 44], tail=[-70, 0, -20, 0, 0, 0, 10, 0])),
    (.33, dict(LIE, x=-2, y=-21, pitch=-10, neck=[-30], head=[24, 0, 8], jaw=20, hn=[-14, 2, 60, 4], hf=[-10, 3, 60, -2], tail=[-76, 0, -24, 0, 4, 0, 16, 0])), (.42, dict(LIE, x=-1, y=-12, pitch=-5, neck=[-16, -2, 0], head=[34, -2, 4], jaw=26, hn=[-24, 7, 74, 4], hf=[-18, 9, 74, -2], tail=[-56, 0, -16, 0, 12, 0, 22, 0])), (.51, dict(LIE, jaw=12, tail=[-10, 0, 8, 0, 18, 0, 24, 0])),
    (.58, dict(LIE, y=-19.5, neck=[-21, 0, 0], jaw=8, tail=[-26, 0, 6, 0, 16, 0, 22, 0])), (.66, dict(LIE, jaw=0, tail=[-14, 0, 6, 0, 18, 0, 24, 0])), (.74, dict(LIE, jaw=0, tail=[-20, 0, 6, 0, 18, 0, 24, 0])), (.82, dict(LIE, jaw=0, tail=[-19, 0, 6, 0, 18, 0, 24, 0]))]))
# 이름: (자세 함수, 장마다 초, 닿는 장, 멈칫 초). 한 바퀴 도는 것은 장 수와 한 장의 초
LOOP = {'idle': (idle, 16, .0833), 'walk': (trot, 16, .05), 'run': (gallop, 12, .0333)}
u = 1 / 60
CLIPS = {'a1': (snap2, [2*u, 3*u, 3*u, 5*u, 2*u, 2*u, 2*u, 3*u, 3*u, 2*u, 2*u, 2*u, 2*u, 5*u, 4*u, 3*u, 3*u, 3*u, 3*u, 3*u, 3*u], .335, .11), 'a2': (pounce, [2*u, 3*u, 3*u, 3*u, 3*u, 2*u, 2*u, 2*u, 2*u, 2*u, 2*u, 2*u, 3*u] + [2*u] * 9 + [3*u] * 10, .475, .14),
         'el': (howl, [2*u, 3*u, 2*u, 2*u, 3*u, 3*u, 3*u, 3*u, 2*u, 2*u, 2*u, 2*u, 3*u, 2*u, 3*u, 2*u, 2*u, 3*u, 3*u] + [3*u] * 9, .50, .14), 'hit': (flinch, [2*u, 2*u, 3*u, 3*u, 3*u, 4*u], None, 0),
         'stagger': (rear, [2*u, 2*u, 2*u] + [3*u] * 11, None, 0), 'down': (drop, [2*u] * 4 + [3*u] * 14, None, 0)}
def framer(LOOP, CLIPS):
    """동작 이름 → 장마다 (자세, 초), 닿는 장 번호"""
    def frames(name):
        if name in LOOP: f, n, d = LOOP[name]; return [(f(i / n), d) for i in range(n)], None
        f, du, hit, _ = CLIPS[name]; s = np.r_[0, np.cumsum(du)[:-1]]; h = None if hit is None else int(np.abs(s - hit).argmin()); at = s + np.array(du) * .35
        if h is not None: at[h] = hit
        return [(f(t), d) for t, d in zip(at, du)], h
    return frames
frames = framer(LOOP, CLIPS)
