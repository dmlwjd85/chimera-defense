"""앉은 자세(개구리·메뚜기·앉은 키메라)의 걷기·달리기: 움츠렸다 폴짝 뛰어 나아감"""
import numpy as np
sin, cos, TAU = np.sin, np.cos, 2 * np.pi
def hop(t, h=15, s=9):
    t %= 1; T = [[6 * sin(TAU * t - .5 * i), 5 * sin(TAU * t - .7 * i)] for i in range(4)]
    if t < .3: k = sin(np.pi * t / .3); return dict(y=-9 * k, sq=-3 * k, pitch=-3 * k, tail=T, fn=[0, 0], ff=[0, 0], hn=[0, 0], hf=[0, 0], **{'as': 10 * k})
    k = (t - .3) / .7; a = sin(np.pi * k); f = [s * sin(TAU * k) * .4, h * a, 34 * a]; return dict(y=h * a, sq=2.2 * a, pitch=9 * cos(np.pi * k) * a, jaw=0, tail=T, fn=[f[0] + 3 * a, h * a, 26 * a], ff=[f[0] + 4 * a, h * a + 1.5 * a, 26 * a], hn=[-6 * a, h * a - 3 * a, 48 * a], hf=[-5 * a, h * a - 2 * a, 48 * a], **{'as': -16 * a})
LOOP = {'walk': (lambda t: hop(t, 13), 16, .042), 'run': (lambda t: hop(t, 22, 14), 14, .03)}
