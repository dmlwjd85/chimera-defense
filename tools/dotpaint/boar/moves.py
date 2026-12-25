"""우람멧돼지의 동작 — 크고 거칠고 사납게(2026-12-25 사용자). 시간마다 자세를 냄. 자세 값의 뜻은 puppet.py
실제 멧돼지: 고개를 땅에 붙였다 엄니로 퍼 올리기 · 앞발로 땅 긁기 · 온몸으로 들이받기 · 물고 뒤흔들기"""
import numpy as np
from scipy.interpolate import PchipInterpolator
TAU = 2 * np.pi; sin, cos = np.sin, np.cos
VEC = {'neck': 3, 'head': 3, 'reach': 3, 'fn': 3, 'ff': 3, 'hn': 3, 'hf': 3, 'tail': 3, 'cape': 3, 'drape': 3}
def keys(K):
    ch = {}
    for t, d in K:
        for k, v in d.items(): v = np.ravel(v).astype(float); ch.setdefault(k, []).append((t, np.r_[v, np.zeros(VEC.get(k, 1) - len(v))]))
    f = {}
    for k, L in ch.items():
        if L[0][0] > K[0][0]: L.insert(0, (K[0][0], L[0][1] * 0))
        if L[-1][0] < K[-1][0]: L.append((K[-1][0], L[-1][1] * 0))
        f[k] = PchipInterpolator([a for a, _ in L], np.stack([b for _, b in L])) if len(L) > 1 else (lambda t, v=L[0][1]: v)
    def at(t): t = min(max(t, K[0][0]), K[-1][0]); return {k: (g(t).tolist() if k in VEC else float(g(t)[0])) for k, g in f.items()}
    return at
def follow(at, gain=1., loop=0):
    """꼬리·망토·덩굴·갈기는 몸보다 늦게 따라옴: 조금 전의 빠르기로 휨"""
    def g(t):
        o = at(t); e = .012; q = lambda s: at(s % loop) if loop else at(s)
        def vel(s): a, b = q(s - e), q(s + e); return [(b.get(k, 0) - a.get(k, 0)) / (2 * e) for k in ('x', 'y', 'pitch', 'yaw')]
        ad = lambda k, v, m: o.__setitem__(k, [float(np.clip(x + y, -m, m)) for x, y in zip((list(o.get(k, [0, 0, 0])) + [0, 0, 0])[:3], v)])
        L = [vel(t - d) for d in (.03, .065, .10)]; r = [gain * (-.10 * a[0] + .11 * a[1] - .05 * a[2]) for a in L]      # 앞으로 가면 망토가 뒤로 들림
        ad('cape', [r[0] * .6, r[1] * .7, r[2] * .9], 46); ad('tail', [r[0] * .8, r[1] * 1.2, 0], 60); s = [gain * (.10 * a[0] + .05 * a[3] - .04 * a[2]) for a in L]; ad('drape', [s[0], s[2] * 1.2, 0], 48)
        o['mane'] = o.get('mane', 0) + float(np.clip(.035 * L[0][0] - .02 * L[0][2], -9, 9)); o['ear'] = o.get('ear', 0) + float(np.clip(.06 * abs(L[0][0]), 0, 18)); return o
    return g
def foot(ph, duty, fwd, back, lift, curl):
    ph %= 1
    if ph < duty: k = ph / duty; r = max(0, (k - .7) / .3); return [fwd - (fwd + back) * k, 0, 26 * r * r]
    k = (ph - duty) / (1 - duty); e = k - sin(TAU * k) / TAU * .8; return [-back + (fwd + back) * e, lift * sin(np.pi * k ** .85) ** 1.1, 26 + (curl - 26) * min(1, k / .3) if k < .3 else curl * (1 - (k - .3) / .7)]
def idle(t):      # 씩씩거림: 등이 크게 오르내리고, 숨을 내뿜을 때 이를 드러냄
    w = TAU * t; b = sin(w); c = sin(w - .8); ex = max(0, -cos(w - .5)) ** 2
    return dict(y=1.3 * b - 1, sq=1.6 * b, bend=1.6 * b, neck=[-1.6 * c, 0], head=[1.4 * c, 0], reach=[0, .8 * c], jaw=11 * ex, mane=4 * c + 1, tail=[10 * sin(w - .6), 16 * sin(w - 1.5)], cape=[3 * c, 5 * sin(w - 1.5), 8 * sin(w - 2.2)], drape=[2.5 * c, 5 * sin(w - 1.6)], ear=9 * np.exp(-((t - .6) / .04) ** 2))
def walk(t):      # 쿵쿵 걷기: 어깨를 번갈아 던지듯 내딛고 머리를 휘저음
    w = TAU * t; f = lambda p: foot(t + p, .58, 13, 13, 11, 46); h = lambda p: foot(t + p, .6, 13, 12, 8, 34)
    return dict(y=-1.2 - 2.0 * cos(2 * w - .5), pitch=2.4 * sin(2 * w + .5), yaw=4 * sin(w + .3), bend=2 * sin(2 * w), neck=[-5 + 4 * sin(2 * w + 1.1), 3 * sin(w)], head=[5 - 3.4 * sin(2 * w + .7), 3 * sin(w - .5)], jaw=6 + 4 * sin(2 * w), hn=h(0), fn=f(.75), hf=h(.5), ff=f(.25), mane=4 * sin(2 * w - .6), tail=[12 * sin(w), 18 * sin(w - 1)],
                cape=[-6 + 4 * sin(2 * w - .6), 7 * sin(2 * w - 1.3), 10 * sin(2 * w - 2)], drape=[-4 + 6 * sin(2 * w - .8), 10 * sin(2 * w - 1.6)], ear=8 + 6 * sin(2 * w))
def run(t):       # 전력 돌진: 머리를 낮게 겨누고 등을 접었다 폄
    w = TAU * t; f = lambda p: foot(t - p, .3, 20, 18, 14, 62); h = lambda p: foot(t - p, .3, 22, 18, 12, 52)
    return dict(x=3 * sin(w), y=2.5 + 5 * sin(w - .7), pitch=-3 + 9 * sin(w - .5), bend=10 * cos(w - .3), neck=[-15 - 6 * sin(w - .6), 0], head=[6 + 4 * sin(w - 1), 0], reach=[5, -2], jaw=18 + 8 * sin(w), hn=h(0), hf=h(.12), fn=f(.46), ff=f(.58), mane=-9 + 4 * sin(w - 1), ear=34,
                tail=[34 + 14 * sin(w - 1), 20 * sin(w - 2)], cape=[26 + 8 * sin(w - .8), 12 * sin(w - 1.5), 16 * sin(w - 2.2)], drape=[-24 + 8 * sin(w - 1), -16 + 12 * sin(w - 2)])
def push(t):      # 힘겨루기: 이마를 박고 버티며 한 발씩 밀어냄
    w = TAU * t; f = lambda p: foot(t + p, .66, 6, 10, 6, 40); h = lambda p: foot(t + p, .66, 2, 14, 5, 44)
    return dict(x=8 + 1.6 * sin(2 * w), y=-5 - 1.2 * cos(2 * w), pitch=-7 + 1.6 * sin(2 * w), bend=-4, yaw=3 * sin(w), neck=[-11 + 2 * sin(2 * w), 0], head=[2 + 2 * sin(2 * w + 1), 3 * sin(w)], reach=[6, -2], jaw=9 + 5 * sin(2 * w), hn=h(0), hf=h(.5), fn=f(.25), ff=f(.75), mane=9 + 3 * sin(2 * w), ear=30, tail=[22 + 8 * sin(w), 14 * sin(w - 1)], cape=[5, 5 * sin(2 * w - 1), 7 * sin(2 * w - 2)], drape=[4 * sin(2 * w), 7 * sin(2 * w - 1)])
Z4 = dict(fn=[0, 0], ff=[0, 0], hn=[0, 0], hf=[0, 0])
gore = follow(keys([      # 단일 「엄니 올려치기」: 땅에 코를 박을 듯 도사림 → 튀어 나가며 엄니로 퍼 올림 → 하늘로 치켜든 채 멈칫
    (0, {}), (.09, dict(x=-9, y=-6, pitch=-5, neck=[-15], head=[-2], jaw=4, mane=10, ear=26, yaw=-3)), (.20, dict(x=-17, y=-8, pitch=-8, bend=-5, neck=[-20, -4], head=[-4, -4], reach=[0, -3], jaw=8, mane=17, ear=38, yaw=-6, **Z4)),
    (.255, dict(x=-6, y=-6, pitch=-9, neck=[-23], head=[-6], reach=[7, -4], jaw=14, fn=[8, 7, 24], ff=[12, 9, 26], hn=[0, 0, 20], hf=[2, 0, 16])),
    (.305, dict(x=20, y=0, pitch=2, bend=6, neck=[2], head=[8], reach=[11, 0], jaw=24, zoom=.06, yaw=4, fn=[22, 5, 10], ff=[27, 8, 14], hn=[2, 0, 40], hf=[4, 0, 36])),
    (.345, dict(x=29, y=9, pitch=19, bend=12, neck=[24], head=[15], reach=[9, 7], jaw=29, zoom=.10, yaw=8, mane=-14, fn=[27, 11, 30], ff=[33, 19, 34], hn=[6, 0, 44], hf=[8, 0, 40])),
    (.45, dict(x=31, y=12, pitch=25, bend=12, neck=[29], head=[17], reach=[6, 8], jaw=26, zoom=.09, yaw=7, mane=-10, fn=[25, 17, 40], ff=[33, 27, 42], hn=[10, 0, 40], hf=[12, 0, 34])),
    (.56, dict(x=27, y=1, pitch=8, bend=2, neck=[8], head=[4], reach=[3, 0], jaw=16, zoom=.05, fn=[26, 0], ff=[30, 2], hn=[13, 0, 14], hf=[15, 0, 10])), (.63, dict(x=25, y=-6, pitch=-4, bend=-4, neck=[-8], head=[2], jaw=9, zoom=.03, mane=9, ear=20, yaw=0, fn=[26, 0], ff=[30, 0], hn=[14, 0], hf=[16, 0])),
    (.76, dict(x=10, y=3, pitch=2, jaw=5, zoom=0, fn=[12, 9, 26], ff=[13, 8, 24], hn=[8, 7, 24], hf=[8, 6, 22])), (.88, dict(x=-1, y=-4, pitch=-2, neck=[-3], **Z4)), (.98, {})]))
rip = follow(keys([       # 단일 「좌우로 찢기」: 옆으로 크게 젖혔다 후려 긋고 → 되받아 더 크게
    (0, {}), (.08, dict(x=-6, y=-4, yaw=-10, neck=[-6, -10], head=[0, -10], jaw=8, mane=9, ear=24)), (.17, dict(x=-10, y=-6, yaw=-19, pitch=-4, neck=[-9, -16], head=[-2, -16], jaw=16, mane=14, ear=36, **Z4)),
    (.235, dict(x=14, y=-2, yaw=-2, pitch=0, neck=[-8, 0], head=[2, 0], reach=[9, 0], jaw=26, zoom=.07, fn=[16, 6, 18], ff=[20, 8, 20], hn=[0, 0, 30], hf=[2, 0, 26])),
    (.275, dict(x=23, y=-3, yaw=17, pitch=-3, neck=[-6, 12], head=[-3, 14], reach=[9, 1], jaw=22, zoom=.10, mane=-8, fn=[24, 0], ff=[28, 0], hn=[4, 0, 30], hf=[7, 0, 26])),
    (.36, dict(x=22, y=-5, yaw=22, pitch=-6, neck=[-10, 14], head=[-6, 16], reach=[4, -1], jaw=14, zoom=.07, fn=[24, 0], ff=[28, 0], hn=[9, 0, 12], hf=[12, 0, 10])),
    (.42, dict(x=20, y=-6, yaw=23, pitch=-7, neck=[-13, 15], head=[-7, 16], jaw=18, mane=12, zoom=.05)),
    (.475, dict(x=32, y=1, yaw=2, pitch=4, neck=[2, 0], head=[4, 0], reach=[10, 2], jaw=28, zoom=.10, fn=[26, 3, 12], ff=[34, 9, 20], hn=[12, 0, 34], hf=[14, 0, 30])),
    (.515, dict(x=37, y=6, yaw=-14, pitch=13, bend=7, neck=[17, -10], head=[10, -12], reach=[9, 5], jaw=26, zoom=.13, mane=-12, fn=[31, 7, 24], ff=[40, 15, 30], hn=[15, 0, 40], hf=[17, 0, 36])),
    (.62, dict(x=36, y=7, yaw=-19, pitch=16, bend=6, neck=[19, -14], head=[11, -15], reach=[5, 5], jaw=20, zoom=.10, fn=[31, 9, 28], ff=[40, 16, 32], hn=[18, 0, 30], hf=[20, 0, 26])),
    (.72, dict(x=30, y=-6, yaw=-3, pitch=-4, bend=-3, neck=[-7], head=[1], reach=[1, 0], jaw=8, zoom=.03, mane=8, fn=[31, 0], ff=[36, 0], hn=[18, 0], hf=[20, 0])), (.86, dict(x=11, y=3, pitch=2, yaw=0, jaw=4, zoom=0, fn=[13, 9, 26], ff=[15, 8, 24], hn=[9, 7, 24], hf=[9, 6, 22])), (.98, dict(x=-1, y=-4, pitch=-2, **Z4)), (1.08, {})]))
toss = follow(keys([      # 단일 「물어 던지기」: 입을 쩍 벌리고 덮쳐 덥석 → 물고 좌우로 뒤흔듦 → 온몸을 젖혀 내던짐
    (0, {}), (.10, dict(x=-10, y=-5, pitch=6, bend=4, neck=[10], head=[6], jaw=20, mane=12, ear=30)), (.19, dict(x=-14, y=-3, pitch=10, bend=7, neck=[16], head=[8], jaw=33, mane=15, ear=40, **Z4)),
    (.26, dict(x=14, y=4, pitch=4, neck=[0], head=[-2], reach=[10, 1], jaw=36, zoom=.08, fn=[18, 13, 24], ff=[23, 16, 26], hn=[0, 0, 42], hf=[2, 0, 38])),
    (.30, dict(x=29, y=-4, pitch=-7, bend=-4, neck=[-14], head=[-7], reach=[11, -2], jaw=10, zoom=.12, fn=[27, 0], ff=[32, 0], hn=[4, 0, 44], hf=[7, 0, 40])), (.34, dict(x=30, y=-6, pitch=-8, neck=[-16], head=[-8], reach=[8, -2], jaw=5, zoom=.10)),
    (.41, dict(x=28, y=-5, yaw=18, pitch=-5, neck=[-10, 12], head=[-4, 15], jaw=6, zoom=.08, hn=[10, 0, 16], hf=[13, 0, 12])), (.49, dict(x=29, y=-6, yaw=-19, pitch=-5, neck=[-10, -13], head=[-4, -16], jaw=6)), (.57, dict(x=28, y=-5, yaw=19, pitch=-5, neck=[-12, 13], head=[-5, 16], jaw=6, zoom=.07)),
    (.645, dict(x=22, y=-8, yaw=4, pitch=-10, bend=-6, neck=[-20, 0], head=[-8, 0], reach=[2, -3], jaw=6, mane=16, zoom=.04, fn=[27, 0], ff=[32, 0], hn=[12, 0], hf=[15, 0])),
    (.715, dict(x=27, y=12, yaw=0, pitch=29, bend=12, neck=[28], head=[15], reach=[7, 9], jaw=30, zoom=.11, mane=-16, fn=[24, 20, 40], ff=[31, 28, 42], hn=[14, 0, 42], hf=[17, 0, 38])),
    (.83, dict(x=25, y=14, pitch=33, bend=11, neck=[30], head=[16], reach=[4, 8], jaw=30, zoom=.08, mane=-10, fn=[21, 27, 48], ff=[29, 35, 48], hn=[15, 0, 36], hf=[18, 0, 32])),
    (.94, dict(x=22, y=-6, pitch=-4, bend=-4, neck=[-8], head=[2], reach=[0, 0], jaw=10, zoom=.02, mane=8, fn=[24, 0], ff=[28, 0], hn=[14, 0], hf=[16, 0])), (1.08, dict(x=8, y=3, pitch=2, jaw=4, zoom=0, fn=[10, 9, 26], ff=[11, 8, 24], hn=[7, 7, 24], hf=[7, 6, 22])), (1.19, dict(x=-1, y=-4, pitch=-2, **Z4)), (1.28, {})]))
UPR = dict(bend=12, neck=[15], reach=[2, 4], mane=16, ear=36, hn=[-2, 0], hf=[0, 0])
stomp = follow(keys([     # 범위 「앞발 내려찍기」: 벌떡 일어섰다 두 발로 쿵
    (0, {}), (.09, dict(x=-5, y=-7, pitch=-7, bend=-5, neck=[-10], head=[2], jaw=5, mane=8, **Z4)), (.21, dict(x=-9, y=10, pitch=31, head=[-8], jaw=24, zoom=.05, fn=[6, 43, 34], ff=[10, 38, 20], **UPR)), (.31, dict(x=-10, y=11, pitch=35, head=[-6], jaw=29, zoom=.06, fn=[4, 48, 42], ff=[9, 46, 28], **UPR)),
    (.365, dict(x=2, y=8, pitch=18, bend=4, neck=[2], head=[-6], jaw=28, zoom=.09, fn=[14, 28, 6], ff=[18, 27, 2], hn=[0, 0, 26], hf=[2, 0, 22])),
    (.40, dict(x=14, y=-7, pitch=-9, bend=-8, neck=[-15], head=[-3], reach=[5, -3], jaw=19, zoom=.12, mane=-10, fn=[15, 0], ff=[18, 0], hn=[2, 6, 40], hf=[4, 7, 36])), (.46, dict(x=14, y=-8, pitch=-7, bend=-6, neck=[-15], head=[0], reach=[3, -3], jaw=13, zoom=.08, hn=[4, 0, 20], hf=[6, 0, 16])),
    (.55, dict(x=13, y=-3, pitch=-2, bend=2, neck=[-4], head=[4], reach=[1, 0], jaw=17, zoom=.04, mane=8, fn=[15, 0], ff=[18, 0], hn=[6, 0], hf=[8, 0])), (.70, dict(x=5, y=2, pitch=2, jaw=6, zoom=0, fn=[7, 7, 22], ff=[7, 6, 20], hn=[4, 5, 20], hf=[4, 4, 18])), (.82, dict(x=-1, y=-3, **Z4)), (.92, {})]))
sweep = follow(keys([     # 범위 「엄니 휩쓸기」: 몸을 낮게 틀었다가 온몸으로 크게 쓸어 버림
    (0, {}), (.10, dict(x=-8, y=-6, yaw=14, pitch=-5, neck=[-10, 10], head=[-2, 12], jaw=8, mane=12, ear=26)), (.21, dict(x=-14, y=-8, yaw=25, pitch=-8, neck=[-14, 16], head=[-4, 17], jaw=14, mane=16, ear=38, **Z4)),
    (.27, dict(x=8, y=-7, yaw=10, pitch=-7, neck=[-15, 6], head=[-4, 8], reach=[10, -3], jaw=22, zoom=.10, fn=[13, 0, 8], ff=[14, 4, 14], hn=[0, 0, 30], hf=[2, 0, 26])), (.31, dict(x=24, y=-6, yaw=-8, pitch=-5, neck=[-12, -6], head=[-2, -6], reach=[12, -2], jaw=26, zoom=.13, fn=[25, 0], ff=[27, 0], hn=[4, 0, 36], hf=[6, 0, 32])),
    (.36, dict(x=30, y=-4, yaw=-22, pitch=0, neck=[-5, -15], head=[2, -17], reach=[8, 0], jaw=24, zoom=.10, mane=-10)), (.46, dict(x=29, y=-5, yaw=-26, pitch=2, neck=[-3, -17], head=[4, -18], reach=[3, 0], jaw=18, zoom=.07, hn=[12, 0, 14], hf=[14, 0, 10])),
    (.58, dict(x=24, y=-6, yaw=-8, pitch=-3, neck=[-7, -4], head=[2, -4], reach=[0, 0], jaw=8, zoom=.02, mane=8, fn=[25, 0], ff=[27, 0], hn=[13, 0], hf=[15, 0])), (.72, dict(x=9, y=3, yaw=0, jaw=4, zoom=0, fn=[11, 9, 26], ff=[12, 8, 24], hn=[7, 7, 24], hf=[7, 6, 22])), (.84, dict(x=-1, y=-4, **Z4)), (.94, {})]))
SCR = dict(y=-5, pitch=-6, bend=-3, neck=[-15], head=[-2], mane=14, ear=34)
def _charge():            # 범위(한 줄) 「가시 돌진」: 앞발로 땅을 두 번 긁고 → 몸을 뒤로 당겼다 → 내달려 온몸으로 들이받음
    A = keys([(0, {}), (.07, dict(x=-6, jaw=8, fn=[6, 9, 20], **SCR)), (.13, dict(x=-8, jaw=10, fn=[7, 1, 0], **SCR)), (.19, dict(x=-8, jaw=6, fn=[-12, 0, 24], **SCR)), (.25, dict(x=-9, jaw=12, fn=[7, 8, 20], **SCR)), (.30, dict(x=-9, jaw=12, fn=[8, 1, 0], **SCR)), (.36, dict(x=-10, jaw=8, fn=[-12, 0, 26], **SCR)),
        (.44, dict(x=-20, y=-8, pitch=-8, bend=-6, neck=[-19], head=[-3], mane=18, ear=42, jaw=12, **Z4)), (.50, dict(x=-4, y=-4, pitch=-7, neck=[-20], head=[-2], reach=[8, -3], mane=0, ear=44, jaw=20, zoom=.04, fn=[10, 13, 26], ff=[14, 16, 30], hn=[-4, 0, 46], hf=[-2, 0, 42])),
        (.555, dict(x=16, y=4, pitch=3, bend=-4, neck=[-16], head=[0], reach=[11, -1], jaw=26, zoom=.09, mane=-12, fn=[32, 10, 4], ff=[36, 13, 6], hn=[-6, 10, 62], hf=[-4, 13, 62])), (.605, dict(x=32, y=-4, pitch=-8, bend=6, neck=[-16], head=[2], reach=[12, -2], jaw=22, zoom=.15, mane=-14, ear=46, fn=[34, 0], ff=[38, 0], hn=[10, 8, 40], hf=[14, 10, 44])),
        (.66, dict(x=38, y=0, pitch=5, bend=9, neck=[-2], head=[8], reach=[10, 1], jaw=26, zoom=.14, fn=[37, 0, 10], ff=[42, 3, 14], hn=[18, 0, 34], hf=[22, 0, 30])), (.76, dict(x=37, y=3, pitch=9, bend=7, neck=[8], head=[8], reach=[6, 2], jaw=22, zoom=.10, mane=4, fn=[36, 2, 14], ff=[41, 6, 18], hn=[22, 0, 20], hf=[25, 0, 16])),
        (.88, dict(x=30, y=-6, pitch=-4, bend=-3, neck=[-8], head=[2], reach=[0, 0], jaw=10, zoom=.03, mane=9, ear=24, fn=[32, 0], ff=[36, 0], hn=[20, 0], hf=[22, 0])), (1.02, dict(x=11, y=3, pitch=2, jaw=5, zoom=0, fn=[13, 9, 26], ff=[15, 8, 24], hn=[9, 7, 24], hf=[9, 6, 22])), (1.13, dict(x=-1, y=-4, pitch=-2, **Z4)), (1.23, {})])
    return A
charge = follow(_charge())
quake = follow(keys([     # 범위(뒷줄) 「대지 쪼개기」: 한껏 일어서서 포효 → 온 무게로 내려찍고 튕겨 오름
    (0, {}), (.10, dict(x=-6, y=-8, pitch=-9, bend=-6, neck=[-14], head=[2], jaw=5, mane=10, **Z4)), (.22, dict(x=-12, y=11, pitch=36, head=[-4], jaw=26, zoom=.07, fn=[5, 48, 40], ff=[9, 46, 26], **UPR)), (.30, dict(x=-13, y=12, pitch=40, head=[-2, 5], jaw=35, zoom=.09, fn=[3, 52, 46], ff=[8, 53, 34], **UPR)), (.36, dict(x=-13, y=12, pitch=39, head=[-4, -5], jaw=33, zoom=.09, fn=[4, 51, 44], ff=[9, 52, 32], **UPR)), (.42, dict(x=-12, y=13, pitch=41, head=[-2, 3], jaw=36, zoom=.10, fn=[3, 54, 46], ff=[8, 55, 34], **UPR)),
    (.475, dict(x=6, y=14, pitch=18, bend=2, neck=[2], head=[-8], jaw=33, zoom=.13, fn=[18, 30, 4], ff=[23, 30, 0], hn=[0, 8, 50], hf=[2, 9, 46])), (.51, dict(x=20, y=-8, pitch=-11, bend=-9, neck=[-17], head=[-3], reach=[5, -3], jaw=20, zoom=.17, mane=-14, fn=[20, 0], ff=[24, 0], hn=[4, 11, 52], hf=[6, 13, 50])),
    (.56, dict(x=20, y=-8, pitch=-8, bend=-6, neck=[-15], head=[0], reach=[3, -3], jaw=14, zoom=.10, hn=[8, 2, 28], hf=[10, 3, 26])), (.66, dict(x=19, y=2, pitch=3, bend=5, neck=[6], head=[6], reach=[2, 2], jaw=31, zoom=.07, mane=12, ear=34, fn=[20, 0], ff=[24, 0], hn=[11, 0], hf=[13, 0])), (.80, dict(x=18, y=-1, pitch=2, bend=3, neck=[4], head=[4], jaw=26, zoom=.04, mane=9, fn=[20, 0], ff=[24, 0], hn=[11, 0], hf=[13, 0])),
    (.95, dict(x=7, y=3, pitch=2, jaw=6, zoom=0, fn=[9, 9, 26], ff=[10, 8, 24], hn=[6, 7, 24], hf=[6, 6, 22])), (1.07, dict(x=-1, y=-4, pitch=-2, **Z4)), (1.17, {})]))
def _roar():              # 범위(흩어진 자리) 「가시 덩굴 포효」: 숨을 들이켰다가 온몸을 떨며 울부짖음 → 땅에서 덩굴이 솟음
    K = [(0, {}), (.12, dict(x=-7, y=-7, pitch=-7, bend=-6, neck=[-17], head=[-5], sq=-1, jaw=2, mane=6, ear=20, **Z4)), (.27, dict(x=-9, y=-8, pitch=-9, bend=-7, neck=[-20], head=[-7], sq=-2, jaw=2, mane=10, ear=30))]
    for i, t in enumerate(np.arange(.36, .98, .055)): s = 1 if i % 2 else -1; K.append((round(float(t), 3), dict(x=7 + 1.2 * s, y=3 + .8 * s, pitch=9 + 1.4 * s, bend=8, yaw=3 * s, neck=[15 + 2 * s, 4 * s], head=[9, 5 * s], reach=[6, 5], sq=3, jaw=37 - 3 * (i % 2), mane=20 - 5 * (i % 2), ear=44, zoom=.09, fn=[6, 0], ff=[8, 0], hn=[0, 0], hf=[0, 0])))
    return keys(K + [(1.10, dict(x=4, y=-5, pitch=-3, neck=[-6], head=[0], jaw=12, zoom=.02, mane=8, ear=16, fn=[6, 0], ff=[8, 0])), (1.22, dict(x=0, y=0, jaw=4, fn=[2, 5, 16], ff=[2, 4, 14])), (1.32, {})])
roar = follow(_roar(), gain=.8)
flinch = follow(keys([(0, dict(x=-5, pitch=5, neck=[8, -6], head=[6, -8], eye=1, jaw=16, ear=24)), (.05, dict(x=-14, y=1, pitch=11, bend=7, yaw=-11, neck=[17, -10], head=[10, -13], eye=1, jaw=26, ear=44, mane=-14, fn=[-5, 9, 26], ff=[-4, 6, 20], **{k: [-3, 0] for k in ('hn', 'hf')})), (.12, dict(x=-15, y=-6, pitch=-3, bend=-4, yaw=-4, neck=[-5], head=[2, -4], eye=1, jaw=12, ear=30, fn=[-11, 0], ff=[-11, 0], hn=[-6, 0], hf=[-6, 0])), (.22, dict(x=-6, y=-4, jaw=9, eye=0, fn=[-5, 0], ff=[-5, 0], hn=[-3, 0], hf=[-3, 0])), (.3, {})]))
stagger = follow(keys([   # 크게 끊겼을 때: 앞발이 들리며 젖혀졌다가 주저앉아 머리를 흔듦
    (0, dict(x=-6, y=3, pitch=9, neck=[12], head=[8], eye=1, jaw=26, ear=34)), (.08, dict(x=-20, y=10, pitch=27, bend=8, yaw=-10, neck=[22, -8], head=[14, -10], eye=1, jaw=34, ear=48, mane=-16, fn=[-12, 34, 40], ff=[-6, 30, 34], hn=[-8, 0], hf=[-6, 0])), (.19, dict(x=-27, y=6, pitch=24, bend=4, yaw=-6, neck=[14], head=[10], eye=1, jaw=28, fn=[-18, 26, 40], ff=[-12, 22, 34], hn=[-16, 0], hf=[-14, 0])),
    (.30, dict(x=-25, y=-8, pitch=-7, bend=-6, yaw=0, neck=[-18], head=[-4], eye=1, jaw=10, ear=30, mane=6, fn=[-20, 0], ff=[-16, 0], hn=[-18, 0], hf=[-16, 0])), (.42, dict(x=-24, y=-7, yaw=8, pitch=-5, neck=[-14, 9], head=[-2, 12], eye=1, jaw=9)), (.54, dict(x=-23, y=-7, yaw=-8, pitch=-5, neck=[-14, -9], head=[-2, -12], eye=1, jaw=9)), (.66, dict(x=-20, y=-6, yaw=5, pitch=-4, neck=[-11, 5], head=[0, 7], eye=1, jaw=9, fn=[-20, 0], ff=[-16, 0], hn=[-18, 0], hf=[-16, 0])), (.80, dict(x=-8, y=2, yaw=0, eye=0, jaw=14, fn=[-8, 7, 20], ff=[-7, 6, 18], hn=[-7, 5, 18], hf=[-6, 4, 16])), (.92, {})]))
drop = follow(keys([      # 쓰러짐: 앞무릎이 꺾이며 턱을 땅에 찧고 옆으로 무너짐
    (0, dict(x=-6, y=2, pitch=8, neck=[12], head=[10], eye=1, jaw=26, ear=30)), (.10, dict(x=-14, y=9, pitch=24, bend=8, yaw=-8, neck=[22], head=[15], eye=1, jaw=36, ear=48, mane=-14, fn=[-8, 28, 40], ff=[-4, 25, 36], hn=[-4, 0], hf=[-3, 0])), (.24, dict(x=-15, y=7, pitch=20, bend=5, yaw=-4, neck=[18], head=[10], eye=1, jaw=30, fn=[-6, 20, 40], ff=[-3, 18, 36], hn=[-6, 0], hf=[-4, 0])),
    (.35, dict(x=-6, y=-8, pitch=-9, bend=-6, yaw=2, neck=[-18], head=[-2], eye=1, jaw=16, zoom=.03, mane=4, fn=[8, 0, 20], ff=[12, 0, 20], hn=[-8, 0, 10], hf=[-6, 0, 10])), (.42, dict(x=-3, y=-14, pitch=-10, bend=-4, neck=[-17], head=[2], eye=1, jaw=5, fn=[20, 0, 40], ff=[18, 0, 40], hn=[-12, 0, 30], hf=[-10, 0, 30], tail=[30, 20])), (.50, dict(x=-2, y=-11, pitch=-8, neck=[-13], head=[4], eye=1, jaw=10, fn=[20, 0, 40], ff=[18, 0, 40], hn=[-14, 0, 40], hf=[-12, 0, 40])),
    (.60, dict(x=-2, y=-17, pitch=-9, bend=-3, neck=[-17], head=[5], eye=1, jaw=4, ear=20, mane=-12, fn=[22, 0, 50], ff=[20, 0, 50], hn=[-16, 0, 50], hf=[-14, 0, 50], tail=[-20, -20])), (.78, dict(x=-2, y=-18, pitch=-9, bend=-3, neck=[-17], head=[4], eye=1, jaw=0, ear=26, mane=-16, fn=[22, 0, 50], ff=[20, 0, 50], hn=[-16, 0, 50], hf=[-14, 0, 50], tail=[-26, -26])), (.9, dict(x=-2, y=-18, pitch=-9, bend=-3, neck=[-17], head=[4], eye=1, jaw=0, ear=26, mane=-16, fn=[22, 0, 50], ff=[20, 0, 50], hn=[-16, 0, 50], hf=[-14, 0, 50], tail=[-26, -26]))]), gain=.7)
u = 1 / 60
LOOP = {'idle': (idle, 14, .09), 'move': (walk, 14, .052), 'run': (run, 10, .034), 'push': (push, 12, .06)}
# (자세, 장마다 초(60분의 몇), 닿는 때들, 멈칫 초)
CLIPS = {'gore': (gore, [3, 3, 3, 3, 3, 2, 2, 2, 4, 3, 3, 3, 3, 4, 4, 4, 4, 4], [.345], .12), 'rip': (rip, [3, 3, 3, 3, 2, 2, 3, 3, 3, 3, 2, 2, 4, 3, 3, 3, 4, 4, 4, 4], [.275, .515], .08), 'toss': (toss, [3, 3, 3, 3, 2, 2, 2, 4, 4, 5, 5, 4, 4, 3, 3, 4, 4, 4, 4, 4, 4], [.30, .715], .09),
         'stomp': (stomp, [3, 3, 3, 3, 4, 3, 2, 2, 3, 4, 4, 4, 4, 4, 4, 4], [.40], .12), 'sweep': (sweep, [3, 3, 3, 3, 3, 2, 2, 2, 3, 4, 4, 4, 4, 4, 4, 4], [.31], .11), 'charge': (charge, [4, 4, 4, 4, 4, 4, 3, 3, 2, 2, 2, 3, 4, 4, 4, 4, 5, 5, 5], [.605], .13),
         'quake': (quake, [3, 3, 3, 3, 3, 3, 3, 4, 3, 2, 2, 3, 4, 5, 5, 5, 5, 5, 5], [.51], .15), 'roar': (roar, [4, 4, 5, 4, 3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 4, 5, 5, 5], [.415], .10), 'hit': (flinch, [2, 3, 3, 4, 4], None, 0), 'stagger': (stagger, [3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 5, 5, 5], None, 0), 'down': (drop, [3, 3, 4, 4, 3, 3, 2, 3, 3, 4, 5, 6, 6], None, 0)}
def frames(n):
    """동작 이름 → 장마다 (자세, 초), 닿는 장 번호들"""
    if n in LOOP: f, k, d = LOOP[n]; return [(f(i / k), d) for i in range(k)], None
    f, du, hit, _ = CLIPS[n]; du = np.array(du) * u; s = np.r_[0, np.cumsum(du)[:-1]]; at = s + du * .4; h = None
    if hit: h = [int(np.abs(s - x).argmin()) for x in hit]; at = at.copy(); at[h] = hit
    return [(f(float(t)), float(d)) for t, d in zip(at, du)], h
