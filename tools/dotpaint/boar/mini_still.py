"""덤불멧돼지(미니보스) 새 도트 — 우람멧돼지의 사촌이라 뼈대와 털결은 같은 그림에서 물려받고, 밤색 털·낙엽 덤불을 진 등·보랏빛 눈과 이마의 무늬로 다시 그림(예전 초상 enemy-miniboss의 생김새).
BOAR=mini DOT_Z=1.2 로 쓰면 parts·puppet·moves가 이 시안으로 움직임. 좌표 = 카드 px(boar_still과 같음)"""
import os, sys, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'boss'))
from boar_still import *; import boar_still as S0_
from kit import *
# ---- 털·코·눈 색을 바꿈(색 번호는 그대로)
NEW = {O: '#291a1f', DK: '#170d0c', F1: '#3f241d', F2: '#5f3726', F3: '#87502f', F4: '#c08a56', PD: '#3b2a18', PL: '#d08aff', V1: '#24401c', V2: '#4c7a2a', V3: '#93bd48', I1: '#c9a878', I2: '#fbeecb', SN: '#b9655c', RD: '#3c1466', RE: '#9b35f2', S0: '#7d3f3c', S2: '#e39c8a', HOT: '#e6b4ff', V0: '#16240f', P0: '#241a12'}
OLD = list(PAL)
def cook(c):
    """중간색은 새 두 색의 가운데로"""
    if c in OLD[:21]: return NEW[OLD.index(c)]
    a_, b_ = MID[c]; p, q = hexrgb(cook(a_)), hexrgb(cook(b_)); return '#%02x%02x%02x' % tuple((x + y + 1) // 2 for x, y in zip(p, q))
ck = [cook(c) for c in OLD]; MID.update({n: tuple(cook(x) for x in MID[c]) for n, c in zip(ck, OLD) if c in MID and n not in ck[:21]})
PAL[:] = ck; assert g.pal is PAL
add = lambda *C: [PAL.append(c) or len(PAL) - 1 for c in C]
A0, A1, A2, A3, A4 = add('#4a1c12', '#8a3518', '#c8601e', '#ee9a3a', '#ffd27a'); G0, G1, G2, G3, G4 = add('#132313', '#27501f', '#44802a', '#79b13c', '#c0df76')
# ---- 등에 진 덤불: 낙엽과 풀잎을 뒤에서 앞으로 겹겹이
al_ = np.ones_like(g.own, bool); rn = np.random.default_rng(12)
def leaf(x, y, L, deg, C, own, wide=.42, bend=.12):
    """뾰족한 잎 하나: 밝은 쪽 반·어두운 쪽 반·잎맥"""
    q = np.radians(deg); u, v = np.array([np.cos(q), np.sin(q)]), np.array([-np.sin(q), np.cos(q)]); P = lambda t, w: tuple(np.array((x, y)) + u * L * t + v * L * (w + bend * np.sin(np.pi * t)))
    hi, lo = [P(0, 0), P(.25, -wide * .8), P(.55, -wide * .62), P(1, 0)], [P(0, 0), P(.25, wide * .8), P(.55, wide * .62), P(1, 0)]
    if v @ (-.5, -.8) > 0: hi, lo = lo, hi
    k = g.stamp(hi[:-1] + [P(1, 0)] + lo[-2:0:-1], C[1], None, .5, False); e = binary_dilation(k) & ~k; g.k[e] = O; g.own[k | e] = own
    m = g.stamp(hi, C[3], None, .5, False, k); m2 = g.stamp([P(.12, 0), hi[1], P(.42, -wide * .75 if hi[1] == P(.25, -wide * .8) else wide * .75)], C[4], None, .5, False, k) if L > 17 else 0; g.k[k & (streak(g, int(x * 7 + y) % 99, 3.5, None, .8) > .45) & ~m] = C[2]; g.rib([P(0, 0), P(.5, 0), P(.92, 0)], .9, .5, (C[0], C[0], C[0]), k); return k
def maple(x, y, r, deg, C, own):
    """단풍잎: 다섯 갈래"""
    pts = []; 
    for i, (a_, R_) in enumerate(((-150, .62), (-118, .34), (-92, .92), (-66, .42), (-36, 1.05), (-12, .46), (0, 1.25), (12, .46), (36, 1.05), (66, .42), (92, .92), (118, .34), (150, .62), (180, .30))): q = np.radians(a_ + deg); pts.append((x + r * R_ * np.cos(q), y + r * R_ * np.sin(q)))
    k = g.stamp(pts, C[2], None, .45, False); e = binary_dilation(k) & ~k; g.k[e] = O; g.own[k | e] = own; s = (g.X - g.at([(x, y)])[0][0]) * -.5 + (g.Y - g.at([(x, y)])[0][1]) * -.85; g.k[k & (s > r / CELL * .22)] = C[3]; g.k[k & (s > r / CELL * .62)] = C[4]; g.k[k & (s < -r / CELL * .35)] = C[1]
    for a_, R_ in ((-92, .7), (-36, .85), (0, 1.0), (36, .85), (92, .7), (180, .5)): q = np.radians(a_ + deg); g.rib([(x, y), (x + r * R_ * .5 * np.cos(q), y + r * R_ * .5 * np.sin(q)), (x + r * R_ * np.cos(q), y + r * R_ * np.sin(q))], .8, .5, (C[0], C[0], C[0]), k)
    return k
MOUTH, = add('#6b1a20'); GR, AU = (G0, G1, G2, G3, G4), (A0, A1, A2, A3, A4)
line = lambda P_, u: np.array([np.interp(u, np.linspace(0, 1, len(P_)), [p[i] for p in P_]) for i in (0, 1)])
TOP, LOW = [(66, 296), (92, 248), (118, 202), (140, 162), (170, 132), (204, 112), (232, 106)], [(96, 338), (128, 312), (160, 286), (194, 262), (222, 238), (240, 208), (244, 166)]
B0 = g.own.copy(); g.own[:] = np.where(B0 == CAPE_, FUR_, B0); LCAPE, LBODY = 7, 8
for x, y, L, d in ((150, 150, 44, 236), (178, 126, 50, 250), (128, 186, 40, 222), (206, 112, 42, 262)):      # 덤불에서 삐져나온 잔가지와 어린잎
    q = np.radians(d); tip = np.array((x + L * np.cos(q), y + L * np.sin(q))); mid_ = np.array((x, y)) * .5 + tip * .5 + (4, -3); k = g.rib([(x, y), tuple(mid_), tuple(tip)], 4.6 / CELL * 1.6, 1.6, (F4, F3, F2), al_); g.own[k] = LBODY; e = binary_dilation(k) & ~k & (g.k < 0); g.k[e] = O; g.own[e] = LBODY
    for t, o_ in ((.45, 55), (.66, -50), (.98, 8)): z = np.array((x, y)) * (1 - t) + tip * t + ((4, -3) if t < .9 else (0, 0)); leaf(*z, 17, d + o_, GR, LBODY, .40)
n_ = 10
for i in range(n_):
    s = i / (n_ - 1); m_ = 6 if i % 2 else 5
    for j in rn.permutation(m_):
        t = (j + (.5 if i % 2 else .15)) / m_; c = line(TOP, s) * (1 - t) + line(LOW, s) * t + rn.uniform(-5, 5, 2); d = 218 - 78 * t + rn.uniform(-20, 20) + 14 * (s > .7); C_ = AU if rn.random() < (.62 if (i // 2 + j) % 3 else .25) else GR; leaf(*c, rn.uniform(27, 37), d, C_, LCAPE if s < .40 else LBODY, rn.uniform(.36, .46), rn.uniform(-.14, .14))
for x, y, r, d, C_, w in ((104, 262, 14, 170, AU, LCAPE), (134, 204, 16, 205, AU, LCAPE), (163, 158, 18, 232, AU, LBODY), (206, 142, 15, 250, AU, LBODY), (196, 206, 17, 150, AU, LBODY), (150, 262, 13, 120, AU, LCAPE), (226, 186, 12, 100, GR, LBODY)): maple(x, y, r, d, C_, w)
for x, y, L, d, C_ in ((262, 262, 20, 100, GR), (276, 296, 18, 70, AU), (262, 322, 17, 120, GR), (300, 322, 15, 60, GR)): leaf(x, y, L, d, C_, VINE_, .42)      # 가슴에 걸린 잎
# ---- 이마의 보랏빛 무늬
KR = g.k.copy(); fa = (g.own != LBODY) & (g.own != LCAPE) & (g.k >= 0)
for w, c in ((5.4, RD), (3.0, RE), (1.3, PL)):
    for P_ in ([(345, 146), (344, 160), (346, 176)], [(345, 154), (354, 150), (358, 157), (352, 163)], [(345, 164), (335, 161), (331, 169), (337, 174)]): g.rib(P_, w / 1.6, w / 2.0, (c, c, c), fa)
RUNE = binary_dilation(KR != g.k); BUSH, CAPEX = np.isin(g.own, (LBODY, LCAPE)), g.own == LCAPE
lb, n = label(g.k >= 0, np.ones((3, 3))); c = np.bincount(lb.ravel()); c[0] = 0; g.k[c[lb] < c.max()] = -1; inn = (g.k == O) & (g.k >= 0); edge = g.outline(O); g.own[g.k < 0] = -1; BUSH &= g.k >= 0; CAPEX &= g.k >= 0
assert len(PAL) <= 64, len(PAL)
if __name__ == '__main__': im = g.image(); print(g.w, g.h, im.getbbox(), len(PAL)); view(im, 5).save('/tmp/bs/st0.png')
